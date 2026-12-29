import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { expect, test, vi } from "vite-plus/test";
import { MemorySnapshotStore } from "@graficos/herald";
import type { Snapshot } from "@graficos/shiptarget-core";
import { handleRequest, type HandlerOptions, type TurnstileOptions } from "../src/app.ts";
import { D1WaitlistStore, type WaitlistDatabase } from "../src/store.ts";

const BASE = "https://shiptarget.test";
const TURNSTILE_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";
const PASS_RESULT = { success: true, action: "waitlist", hostname: "shiptarget.test" };

function makeWaitlistDatabase(): { db: WaitlistDatabase; sqlite: DatabaseSync } {
  const sqlite = new DatabaseSync(":memory:");
  sqlite.exec(
    readFileSync(resolve(import.meta.dirname, "../migrations/0001_waitlist.sql"), "utf8"),
  );
  const db: WaitlistDatabase = {
    prepare(query) {
      const statement = sqlite.prepare(query);
      return {
        bind(...values) {
          return {
            async run() {
              statement.run(...(values as Array<string | number | null>));
            },
          };
        },
      };
    },
  };
  return { db, sqlite };
}

function turnstileFetch(
  result: unknown = PASS_RESULT,
  status = 200,
  calls?: Array<{ input: RequestInfo | URL; init?: RequestInit }>,
): typeof fetch {
  return (async (input: RequestInfo | URL, init?: RequestInit) => {
    calls?.push({ input, init });
    return new Response(JSON.stringify(result), { status });
  }) as typeof fetch;
}

function passTurnstile(
  calls?: Array<{ input: RequestInfo | URL; init?: RequestInit }>,
): TurnstileOptions {
  return {
    secret: "test-secret",
    siteKey: "test-site-key",
    fetch: turnstileFetch(PASS_RESULT, 200, calls),
  };
}

function call(
  path: string,
  init: RequestInit | undefined,
  options: Partial<HandlerOptions> & { db?: WaitlistDatabase } = {},
): Promise<Response> {
  const { db, ...overrides } = options;
  return handleRequest(new Request(`${BASE}${path}`, init), {
    store: new MemorySnapshotStore<Snapshot>(),
    siteUrl: BASE,
    ...(db ? { waitlist: new D1WaitlistStore(db) } : {}),
    turnstile: passTurnstile(),
    ...overrides,
  });
}

function request(
  db: WaitlistDatabase | undefined,
  init?: RequestInit,
  overrides: Partial<HandlerOptions> = {},
): Promise<Response> {
  return call("/api/waitlist", init, { ...(db ? { db } : {}), ...overrides });
}

function signup(body: Record<string, unknown>): RequestInit {
  return {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ turnstileToken: "test-token", ...body }),
  };
}

test("waitlist signup stores a normalized record in D1 and ignores duplicate emails", async () => {
  const { db, sqlite } = makeWaitlistDatabase();
  const response = await request(
    db,
    signup({ email: "  Ada@Example.COM ", company: "  Example Co  ", consent: true }),
  );
  expect(response.status).toBe(201);
  expect(response.headers.get("cache-control")).toBe("no-store");
  expect(await response.json()).toEqual({ ok: true });

  const select = sqlite.prepare("SELECT email, company, consent, created_at FROM waitlist_signups");
  const rows = select.all() as Array<Record<string, unknown>>;
  expect(rows).toHaveLength(1);
  expect(rows[0]).toMatchObject({
    email: "ada@example.com",
    company: "Example Co",
    consent: 1,
  });
  expect(rows[0]?.created_at).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);

  const duplicate = await request(
    db,
    signup({ email: "ADA@example.com", company: "Other Co", consent: true }),
  );
  expect(duplicate.status).toBe(201);
  const after = select.all() as Array<Record<string, unknown>>;
  expect(after).toHaveLength(1);
  expect(after[0]).toMatchObject({ email: "ada@example.com", company: "Example Co" });
  sqlite.close();
});

test("waitlist signup verifies the Turnstile token with siteverify", async () => {
  const { db, sqlite } = makeWaitlistDatabase();
  const calls: Array<{ input: RequestInfo | URL; init?: RequestInit }> = [];
  const response = await request(
    db,
    {
      ...signup({ email: "ada@example.com", company: "Example Co", consent: true }),
      headers: { "content-type": "application/json", "cf-connecting-ip": "203.0.113.5" },
    },
    { turnstile: passTurnstile(calls) },
  );
  expect(response.status).toBe(201);
  expect(calls).toHaveLength(1);
  expect(calls[0]?.input).toBe(TURNSTILE_URL);
  expect(calls[0]?.init?.method).toBe("POST");
  expect(calls[0]?.init?.headers).toEqual({
    "content-type": "application/x-www-form-urlencoded",
  });
  const body = calls[0]?.init?.body;
  expect(body).toBeInstanceOf(URLSearchParams);
  expect((body as URLSearchParams).get("secret")).toBe("test-secret");
  expect((body as URLSearchParams).get("response")).toBe("test-token");
  expect((body as URLSearchParams).get("remoteip")).toBe("203.0.113.5");
  sqlite.close();
});

test("waitlist signup rejects invalid payloads without writing rows", async () => {
  const { db, sqlite } = makeWaitlistDatabase();
  const invalid: Array<[unknown, string]> = [
    [{ email: "not-an-email", company: "Acme", consent: true }, "email"],
    [{ email: "ada@example.com", company: "   ", consent: true }, "company"],
    [{ email: "ada@example.com", company: "Acme", consent: false }, "consent"],
    [{ email: 42, company: "Acme", consent: "yes" }, "email"],
  ];
  for (const [body, field] of invalid) {
    const response = await request(db, signup(body as Record<string, unknown>));
    expect(response.status, field).toBe(400);
    expect(response.headers.get("cache-control"), field).toBe("no-store");
    const payload = (await response.json()) as { errors: Array<{ field: string }> };
    expect(
      payload.errors.some((error) => error.field === field),
      field,
    ).toBe(true);
  }

  const malformed = await request(db, { method: "POST", body: "{" });
  expect(malformed.status).toBe(400);
  const tooLarge = await request(
    db,
    signup({ email: "ada@example.com", company: "x".repeat(5000), consent: true }),
  );
  expect(tooLarge.status).toBe(413);

  const count = sqlite.prepare("SELECT COUNT(*) AS count FROM waitlist_signups").get() as {
    count: number;
  };
  expect(count.count).toBe(0);
  sqlite.close();
});

test("waitlist signup rejects missing, oversized or failed Turnstile checks without writing rows", async () => {
  const { db, sqlite } = makeWaitlistDatabase();
  const base = { email: "ada@example.com", company: "Acme", consent: true };
  const cases: Array<[string, RequestInit, Partial<HandlerOptions>]> = [
    ["missing token", signup({ ...base, turnstileToken: "" }), {}],
    ["oversized token", signup({ ...base, turnstileToken: "x".repeat(2049) }), {}],
    [
      "unsuccessful verification",
      signup(base),
      { turnstile: { ...passTurnstile(), fetch: turnstileFetch({ success: false }) } },
    ],
    [
      "wrong action",
      signup(base),
      {
        turnstile: {
          ...passTurnstile(),
          fetch: turnstileFetch({ success: true, action: "signup", hostname: "shiptarget.test" }),
        },
      },
    ],
    [
      "wrong hostname",
      signup(base),
      {
        turnstile: {
          ...passTurnstile(),
          fetch: turnstileFetch({ success: true, action: "waitlist", hostname: "evil.test" }),
        },
      },
    ],
    [
      "siteverify http error",
      signup(base),
      { turnstile: { ...passTurnstile(), fetch: turnstileFetch(PASS_RESULT, 500) } },
    ],
    [
      "siteverify network error",
      signup(base),
      {
        turnstile: {
          ...passTurnstile(),
          fetch: (async () => {
            throw new TypeError("network unavailable");
          }) as typeof fetch,
        },
      },
    ],
  ];

  for (const [label, init, overrides] of cases) {
    const response = await request(db, init, overrides);
    expect(response.status, label).toBe(403);
    expect(response.headers.get("cache-control"), label).toBe("no-store");
    expect(await response.json(), label).toEqual({ error: "Verification failed", errors: [] });
  }

  const count = sqlite.prepare("SELECT COUNT(*) AS count FROM waitlist_signups").get() as {
    count: number;
  };
  expect(count.count).toBe(0);
  sqlite.close();
});

test("waitlist config endpoint returns the site key only when Turnstile is configured", async () => {
  const configured = await call("/api/waitlist/config", undefined);
  expect(configured.status).toBe(200);
  expect(configured.headers.get("cache-control")).toBe("no-store");
  expect(await configured.json()).toEqual({ siteKey: "test-site-key" });

  const missingSecret = await call("/api/waitlist/config", undefined, {
    turnstile: { siteKey: "test-site-key" },
  });
  expect(await missingSecret.json()).toEqual({ siteKey: null });

  const unconfigured = await call("/api/waitlist/config", undefined, { turnstile: {} });
  expect(await unconfigured.json()).toEqual({ siteKey: null });

  const wrongMethod = await call("/api/waitlist/config", { method: "POST" });
  expect(wrongMethod.status).toBe(405);
  expect(wrongMethod.headers.get("allow")).toBe("GET");
});

test("waitlist endpoint handles wrong methods, missing binding and storage failures", async () => {
  const { db, sqlite } = makeWaitlistDatabase();
  const get = await request(db, { method: "GET" });
  expect(get.status).toBe(405);
  expect(get.headers.get("allow")).toBe("POST");

  const missing = await request(
    undefined,
    signup({ email: "a@b.co", company: "Acme", consent: true }),
  );
  expect(missing.status).toBe(503);

  const missingTurnstile = await request(
    db,
    signup({ email: "a@b.co", company: "Acme", consent: true }),
    { turnstile: {} },
  );
  expect(missingTurnstile.status).toBe(503);

  const failing: WaitlistDatabase = {
    prepare: () => ({
      bind: () => ({
        run: async () => {
          throw new Error("D1 unavailable");
        },
      }),
    }),
  };
  const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
  try {
    const failed = await request(
      failing,
      signup({ email: "ada@example.com", company: "Acme", consent: true }),
    );
    expect(failed.status).toBe(500);
    expect(await failed.json()).toEqual({
      error: "Could not save your waitlist signup",
      errors: [],
    });
  } finally {
    errorSpy.mockRestore();
  }
  sqlite.close();
});
