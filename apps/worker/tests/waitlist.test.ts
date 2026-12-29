import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { expect, test, vi } from "vite-plus/test";
import { MemorySnapshotStore } from "@graficos/herald";
import type { Snapshot } from "@graficos/shiptarget-core";
import { handleRequest, type HandlerOptions, type TurnstileOptions } from "../src/app.ts";
import type { WaitlistEmailConfig } from "../src/email.ts";
import { D1WaitlistStore, type WaitlistDatabase } from "../src/store.ts";
import { hashEmail } from "../src/tokens.ts";

const BASE = "https://shiptarget.test";
const TURNSTILE_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";
const RESEND_URL = "https://api.resend.com/emails";
const PASS_RESULT = { success: true, action: "waitlist", hostname: "shiptarget.test" };
const NOW = "2027-01-01T00:00:00.000Z";

interface FetchCall {
  input: RequestInfo | URL;
  init?: RequestInit;
}

function makeWaitlistDatabase(): { db: WaitlistDatabase; sqlite: DatabaseSync } {
  const sqlite = new DatabaseSync(":memory:");
  sqlite.exec(
    readFileSync(resolve(import.meta.dirname, "../migrations/0001_waitlist.sql"), "utf8"),
  );
  sqlite.exec(
    readFileSync(
      resolve(import.meta.dirname, "../migrations/0002_waitlist_compliance.sql"),
      "utf8",
    ),
  );
  const db: WaitlistDatabase = {
    prepare(query) {
      const statement = sqlite.prepare(query);
      return {
        bind(...values) {
          return {
            async run() {
              const result = statement.run(...(values as Array<string | number | null>));
              return {
                meta: {
                  changes: Number(result.changes),
                  last_row_id: Number(result.lastInsertRowid),
                },
              };
            },
            async first<T = unknown>() {
              const row = statement.get(...(values as Array<string | number | null>));
              return (row ?? null) as T | null;
            },
          };
        },
      };
    },
  };
  return { db, sqlite };
}

function mockFetch(result: unknown, status = 200, calls?: FetchCall[]): typeof fetch {
  return (async (input: RequestInfo | URL, init?: RequestInit) => {
    calls?.push({ input, init });
    return new Response(JSON.stringify(result), { status });
  }) as typeof fetch;
}

function passTurnstile(calls?: FetchCall[]): TurnstileOptions {
  return {
    secret: "test-secret",
    siteKey: "test-site-key",
    fetch: mockFetch(PASS_RESULT, 200, calls),
  };
}

function resendConfig(calls?: FetchCall[], status = 200): WaitlistEmailConfig {
  return {
    apiKey: "re_test",
    from: "ShipTarget <waitlist@test>",
    replyTo: "paul@test",
    fetch: mockFetch({ id: "email-1" }, status, calls),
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
    waitlistEmail: resendConfig(),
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

function postJson(_path: string, body: Record<string, unknown>): RequestInit {
  return {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  };
}

function bodyText(init: RequestInit | undefined): string {
  return typeof init?.body === "string" ? init.body : "";
}

function tokenFromEmail(html: string, path: string): string {
  const match = html.match(new RegExp(`${path}\\?token=([a-f0-9]{64})`));
  if (!match?.[1]) throw new Error(`Missing ${path} token in email`);
  return match[1];
}

async function signupAndCapture(
  db: WaitlistDatabase,
  sqlite: DatabaseSync,
  email: string,
  company = "Example Co",
): Promise<{ html: string; text: string; emailCalls: FetchCall[] }> {
  const emailCalls: FetchCall[] = [];
  const response = await request(db, signup({ email, company, consent: true }), {
    waitlistEmail: resendConfig(emailCalls),
  });
  expect(response.status).toBe(201);
  const emailBody = JSON.parse(bodyText(emailCalls[0]?.init)) as {
    html: string;
    text: string;
  };
  const sent = sqlite
    .prepare("SELECT email FROM waitlist_signups WHERE email = ?")
    .get(email.toLowerCase());
  expect(sent).toBeDefined();
  return { html: emailBody.html, text: emailBody.text, emailCalls };
}

test("waitlist signup stores a pending record with hashed tokens and sends confirmation email", async () => {
  const { db, sqlite } = makeWaitlistDatabase();
  const emailCalls: FetchCall[] = [];
  const before = Date.now();
  const response = await request(
    db,
    signup({ email: "  Ada@Example.COM ", company: "  Example Co  ", consent: true }),
    { waitlistEmail: resendConfig(emailCalls) },
  );
  expect(response.status).toBe(201);
  expect(response.headers.get("cache-control")).toBe("no-store");
  expect(await response.json()).toEqual({ ok: true, pending: true });

  const row = sqlite
    .prepare(
      "SELECT email, company, consent, status, confirm_token_hash, unsubscribe_token_hash, confirm_expires_at, confirmed_at, last_email_at FROM waitlist_signups",
    )
    .get() as Record<string, unknown>;
  expect(row).toMatchObject({
    email: "ada@example.com",
    company: "Example Co",
    consent: 1,
    status: "pending",
    confirmed_at: null,
  });
  expect(row.confirm_token_hash).toMatch(/^[0-9a-f]{64}$/);
  expect(row.unsubscribe_token_hash).toMatch(/^[0-9a-f]{64}$/);
  expect(row.confirm_token_hash).not.toBe(row.unsubscribe_token_hash);
  const expiresAt = Date.parse(String(row.confirm_expires_at));
  expect(expiresAt - before).toBeGreaterThan(7 * 24 * 60 * 60 * 1000 - 60_000);
  expect(expiresAt - before).toBeLessThan(7 * 24 * 60 * 60 * 1000 + 60_000);
  expect(String(row.last_email_at)).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);

  expect(emailCalls).toHaveLength(1);
  expect(emailCalls[0]?.input).toBe(RESEND_URL);
  expect(emailCalls[0]?.init?.method).toBe("POST");
  expect(emailCalls[0]?.init?.headers).toEqual({
    "content-type": "application/json",
    authorization: "Bearer re_test",
  });
  const emailBody = JSON.parse(bodyText(emailCalls[0]?.init)) as Record<string, unknown>;
  expect(emailBody).toMatchObject({
    from: "ShipTarget <waitlist@test>",
    to: "ada@example.com",
    reply_to: "paul@test",
    subject: "Confirm your ShipTarget waitlist email",
  });
  const html = String(emailBody.html);
  const text = String(emailBody.text);
  expect(html).toContain(`${BASE}/waitlist/confirm?token=`);
  expect(html).toContain(`${BASE}/waitlist/unsubscribe?token=`);
  expect(html).toContain(`${BASE}/privacy`);
  expect(text).toContain("expires in 7 days");
  expect(emailBody.headers).toMatchObject({
    "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
  });
  expect(String((emailBody.headers as Record<string, string>)["List-Unsubscribe"])).toContain(
    `${BASE}/api/waitlist/unsubscribe?token=`,
  );
  sqlite.close();
});

test("waitlist signup verifies the Turnstile token before storing or emailing", async () => {
  const { db, sqlite } = makeWaitlistDatabase();
  const turnstileCalls: FetchCall[] = [];
  const emailCalls: FetchCall[] = [];
  const response = await request(
    db,
    {
      ...signup({ email: "ada@example.com", company: "Example Co", consent: true }),
      headers: { "content-type": "application/json", "cf-connecting-ip": "203.0.113.5" },
    },
    {
      turnstile: passTurnstile(turnstileCalls),
      waitlistEmail: resendConfig(emailCalls),
    },
  );
  expect(response.status).toBe(201);
  expect(turnstileCalls).toHaveLength(1);
  expect(turnstileCalls[0]?.input).toBe(TURNSTILE_URL);
  expect(turnstileCalls[0]?.init?.method).toBe("POST");
  expect(turnstileCalls[0]?.init?.headers).toEqual({
    "content-type": "application/x-www-form-urlencoded",
  });
  const body = turnstileCalls[0]?.init?.body;
  expect(body).toBeInstanceOf(URLSearchParams);
  expect((body as URLSearchParams).get("secret")).toBe("test-secret");
  expect((body as URLSearchParams).get("response")).toBe("test-token");
  expect((body as URLSearchParams).get("remoteip")).toBe("203.0.113.5");
  expect(emailCalls).toHaveLength(1);
  sqlite.close();
});

test("waitlist signup rejects invalid payloads without writing rows or sending email", async () => {
  const { db, sqlite } = makeWaitlistDatabase();
  const emailCalls: FetchCall[] = [];
  const invalid: Array<[unknown, string]> = [
    [{ email: "not-an-email", company: "Acme", consent: true }, "email"],
    [{ email: "ada@example.com", company: "   ", consent: true }, "company"],
    [{ email: "ada@example.com", company: "Acme", consent: false }, "consent"],
    [{ email: 42, company: "Acme", consent: "yes" }, "email"],
  ];
  for (const [body, field] of invalid) {
    const response = await request(db, signup(body as Record<string, unknown>), {
      waitlistEmail: resendConfig(emailCalls),
    });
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
  expect(emailCalls).toHaveLength(0);
  sqlite.close();
});

test("waitlist signup rejects missing, oversized or failed Turnstile checks without writing rows", async () => {
  const { db, sqlite } = makeWaitlistDatabase();
  const base = { email: "ada@example.com", company: "Acme", consent: true };
  const emailCalls: FetchCall[] = [];
  const cases: Array<[string, RequestInit, Partial<HandlerOptions>]> = [
    ["missing token", signup({ ...base, turnstileToken: "" }), {}],
    ["oversized token", signup({ ...base, turnstileToken: "x".repeat(2049) }), {}],
    [
      "unsuccessful verification",
      signup(base),
      { turnstile: { ...passTurnstile(), fetch: mockFetch({ success: false }) } },
    ],
    [
      "wrong action",
      signup(base),
      {
        turnstile: {
          ...passTurnstile(),
          fetch: mockFetch({ success: true, action: "signup", hostname: "shiptarget.test" }),
        },
      },
    ],
    [
      "wrong hostname",
      signup(base),
      {
        turnstile: {
          ...passTurnstile(),
          fetch: mockFetch({ success: true, action: "waitlist", hostname: "evil.test" }),
        },
      },
    ],
    [
      "siteverify http error",
      signup(base),
      { turnstile: { ...passTurnstile(), fetch: mockFetch(PASS_RESULT, 500) } },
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
    const response = await request(db, init, {
      waitlistEmail: resendConfig(emailCalls),
      ...overrides,
    });
    expect(response.status, label).toBe(403);
    expect(response.headers.get("cache-control"), label).toBe("no-store");
    expect(await response.json(), label).toEqual({ error: "Verification failed", errors: [] });
  }

  const count = sqlite.prepare("SELECT COUNT(*) AS count FROM waitlist_signups").get() as {
    count: number;
  };
  expect(count.count).toBe(0);
  expect(emailCalls).toHaveLength(0);
  sqlite.close();
});

test("waitlist email confirmation activates a pending signup once and rejects expired links", async () => {
  const { db, sqlite } = makeWaitlistDatabase();
  const first = await signupAndCapture(db, sqlite, "ada@example.com");
  const confirmToken = tokenFromEmail(first.html, "/waitlist/confirm");
  const confirm = await call(
    "/api/waitlist/confirm",
    postJson("/api/waitlist/confirm", { token: confirmToken }),
    { db },
  );
  expect(confirm.status).toBe(200);
  expect(confirm.headers.get("cache-control")).toBe("no-store");
  expect(await confirm.json()).toEqual({ ok: true });
  const row = sqlite
    .prepare(
      "SELECT status, confirmed_at, confirm_token_hash, confirm_expires_at FROM waitlist_signups WHERE email = ?",
    )
    .get("ada@example.com") as Record<string, unknown>;
  expect(row.status).toBe("confirmed");
  expect(String(row.confirmed_at)).toMatch(/^\d{4}-\d{2}-\d{2}T/);
  expect(row.confirm_token_hash).toBeNull();
  expect(row.confirm_expires_at).toBeNull();

  const reuse = await call(
    "/api/waitlist/confirm",
    postJson("/api/waitlist/confirm", { token: confirmToken }),
    { db },
  );
  expect(reuse.status).toBe(404);
  const missing = await call("/api/waitlist/confirm", postJson("/api/waitlist/confirm", {}), {
    db,
  });
  expect(missing.status).toBe(400);
  const wrongMethod = await call("/api/waitlist/confirm", { method: "GET" }, { db });
  expect(wrongMethod.status).toBe(405);
  expect(wrongMethod.headers.get("allow")).toBe("POST");

  const second = await signupAndCapture(db, sqlite, "expired@example.com");
  const expiredToken = tokenFromEmail(second.html, "/waitlist/confirm");
  sqlite
    .prepare("UPDATE waitlist_signups SET confirm_expires_at = ? WHERE email = ?")
    .run("2000-01-01T00:00:00.000Z", "expired@example.com");
  const expired = await call(
    "/api/waitlist/confirm",
    postJson("/api/waitlist/confirm", { token: expiredToken }),
    { db },
  );
  expect(expired.status).toBe(404);
  sqlite.close();
});

test("waitlist unsubscribe deletes the row, records suppression and blocks resubmission", async () => {
  const { db, sqlite } = makeWaitlistDatabase();
  const first = await signupAndCapture(db, sqlite, "ada@example.com");
  const unsubscribeToken = tokenFromEmail(first.html, "/waitlist/unsubscribe");
  const response = await call(
    "/api/waitlist/unsubscribe",
    postJson("/api/waitlist/unsubscribe", { token: unsubscribeToken }),
    { db },
  );
  expect(response.status).toBe(200);
  expect(response.headers.get("cache-control")).toBe("no-store");
  expect(await response.json()).toEqual({ ok: true });

  const remaining = sqlite.prepare("SELECT COUNT(*) AS count FROM waitlist_signups").get() as {
    count: number;
  };
  expect(remaining.count).toBe(0);
  const suppression = sqlite
    .prepare("SELECT email_hash, unsubscribed_at FROM waitlist_suppressions")
    .get() as Record<string, unknown>;
  expect(suppression.email_hash).toBe(await hashEmail("ada@example.com"));
  expect(String(suppression.unsubscribed_at)).toMatch(/^\d{4}-\d{2}-\d{2}T/);

  const emailCalls: FetchCall[] = [];
  const again = await request(
    db,
    signup({ email: "ada@example.com", company: "Example Co", consent: true }),
    {
      waitlistEmail: resendConfig(emailCalls),
    },
  );
  expect(again.status).toBe(409);
  expect(emailCalls).toHaveLength(0);
  const after = sqlite.prepare("SELECT COUNT(*) AS count FROM waitlist_signups").get() as {
    count: number;
  };
  expect(after.count).toBe(0);

  const second = await signupAndCapture(db, sqlite, "grace@example.com");
  const secondToken = tokenFromEmail(second.html, "/waitlist/unsubscribe");
  const oneClick = await call(
    `/api/waitlist/unsubscribe?token=${secondToken}`,
    {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: "List-Unsubscribe=One-Click",
    },
    { db },
  );
  expect(oneClick.status).toBe(200);
  const suppressCount = sqlite
    .prepare("SELECT COUNT(*) AS count FROM waitlist_suppressions")
    .get() as { count: number };
  expect(suppressCount.count).toBe(2);

  const invalid = await call(
    "/api/waitlist/unsubscribe",
    postJson("/api/waitlist/unsubscribe", { token: "nope" }),
    { db },
  );
  expect(invalid.status).toBe(404);
  const wrongMethod = await call("/api/waitlist/unsubscribe", { method: "GET" }, { db });
  expect(wrongMethod.status).toBe(405);
  expect(wrongMethod.headers.get("allow")).toBe("POST");
  sqlite.close();
});

test("waitlist signup handles already-confirmed addresses, email failures and storage failures", async () => {
  const { db, sqlite } = makeWaitlistDatabase();
  const first = await signupAndCapture(db, sqlite, "ada@example.com");
  const confirmToken = tokenFromEmail(first.html, "/waitlist/confirm");
  const confirm = await call(
    "/api/waitlist/confirm",
    postJson("/api/waitlist/confirm", { token: confirmToken }),
    { db },
  );
  expect(confirm.status).toBe(200);

  const emailCalls: FetchCall[] = [];
  const already = await request(
    db,
    signup({ email: "ada@example.com", company: "Other Co", consent: true }),
    {
      waitlistEmail: resendConfig(emailCalls),
    },
  );
  expect(already.status).toBe(201);
  expect(await already.json()).toEqual({ ok: true, pending: false });
  expect(emailCalls).toHaveLength(0);
  const existing = sqlite
    .prepare("SELECT status, company FROM waitlist_signups WHERE email = ?")
    .get("ada@example.com") as Record<string, unknown>;
  expect(existing).toEqual({ status: "confirmed", company: "Example Co" });

  const failingEmail = await request(
    db,
    signup({ email: "fail@example.com", company: "Acme", consent: true }),
    {
      waitlistEmail: resendConfig([], 500),
    },
  );
  expect(failingEmail.status).toBe(502);
  expect(await failingEmail.json()).toEqual({
    error: "Could not send the confirmation email",
    errors: [],
  });
  const failRow = sqlite
    .prepare("SELECT COUNT(*) AS count FROM waitlist_signups WHERE email = ?")
    .get("fail@example.com") as { count: number };
  expect(failRow.count).toBe(0);

  const failingDb: WaitlistDatabase = {
    prepare: () => ({
      bind: () => ({
        run: async () => {
          throw new Error("D1 unavailable");
        },
        first: async () => null,
      }),
    }),
  };
  const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
  try {
    const failed = await request(
      failingDb,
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

test("waitlist config endpoint returns the site key only when the full flow is configured", async () => {
  const { db, sqlite } = makeWaitlistDatabase();
  const configured = await call("/api/waitlist/config", undefined, { db });
  expect(configured.status).toBe(200);
  expect(configured.headers.get("cache-control")).toBe("no-store");
  expect(await configured.json()).toEqual({ siteKey: "test-site-key" });

  const missingStore = await call("/api/waitlist/config", undefined);
  expect(await missingStore.json()).toEqual({ siteKey: null });

  const missingEmail = await call("/api/waitlist/config", undefined, {
    db,
    waitlistEmail: { apiKey: "re_test", from: "" },
  });
  expect(await missingEmail.json()).toEqual({ siteKey: null });

  const missingTurnstile = await call("/api/waitlist/config", undefined, {
    db,
    turnstile: { secret: "test-secret" },
  });
  expect(await missingTurnstile.json()).toEqual({ siteKey: null });

  const wrongMethod = await call("/api/waitlist/config", { method: "POST" }, { db });
  expect(wrongMethod.status).toBe(405);
  expect(wrongMethod.headers.get("allow")).toBe("GET");
  sqlite.close();
});

test("waitlist cleanup deletes expired pending rows and entries past retention while keeping suppression", async () => {
  const { db, sqlite } = makeWaitlistDatabase();
  const insert = sqlite.prepare(
    `INSERT INTO waitlist_signups
      (email, company, consent, status, confirm_token_hash, unsubscribe_token_hash, confirm_expires_at, confirmed_at, last_email_at, created_at)
     VALUES (?, 'Co', 1, ?, ?, ?, ?, ?, ?, ?)`,
  );
  insert.run(
    "expired@example.com",
    "pending",
    "confirm-1",
    "unsub-1",
    "2026-12-01T00:00:00.000Z",
    null,
    null,
    "2026-11-24T00:00:00.000Z",
  );
  insert.run(
    "active@example.com",
    "pending",
    "confirm-2",
    "unsub-2",
    "2027-01-05T00:00:00.000Z",
    null,
    null,
    "2027-01-01T00:00:00.000Z",
  );
  insert.run(
    "legacy@example.com",
    "pending",
    null,
    null,
    null,
    null,
    null,
    "2026-12-29T12:11:50.968Z",
  );
  insert.run(
    "old-confirmed@example.com",
    "confirmed",
    null,
    null,
    null,
    "2025-12-01T00:00:00.000Z",
    "2025-12-20T00:00:00.000Z",
    "2025-12-01T00:00:00.000Z",
  );
  insert.run(
    "recent-confirmed@example.com",
    "confirmed",
    null,
    null,
    null,
    "2026-06-01T00:00:00.000Z",
    "2026-06-01T00:00:00.000Z",
    "2026-05-01T00:00:00.000Z",
  );
  sqlite
    .prepare("INSERT INTO waitlist_suppressions (email_hash, unsubscribed_at) VALUES (?, ?)")
    .run("keep-me", "2026-01-01T00:00:00.000Z");

  const result = await new D1WaitlistStore(db).cleanup(NOW);
  expect(result).toEqual({ pending: 2, confirmed: 1 });
  const emails = (
    sqlite.prepare("SELECT email FROM waitlist_signups ORDER BY email").all() as Array<{
      email: string;
    }>
  ).map((row) => row.email);
  expect(emails).toEqual(["active@example.com", "recent-confirmed@example.com"]);
  const suppression = sqlite
    .prepare("SELECT COUNT(*) AS count FROM waitlist_suppressions")
    .get() as { count: number };
  expect(suppression.count).toBe(1);
  sqlite.close();
});

test("waitlist endpoints handle missing storage and wrong methods", async () => {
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

  const missingEmail = await request(
    db,
    signup({ email: "a@b.co", company: "Acme", consent: true }),
    { waitlistEmail: { apiKey: "re_test", from: "" } },
  );
  expect(missingEmail.status).toBe(503);

  const missingStoreConfirm = await call(
    "/api/waitlist/confirm",
    postJson("/api/waitlist/confirm", { token: "abc" }),
  );
  expect(missingStoreConfirm.status).toBe(503);
  const missingStoreUnsubscribe = await call(
    "/api/waitlist/unsubscribe",
    postJson("/api/waitlist/unsubscribe", { token: "abc" }),
  );
  expect(missingStoreUnsubscribe.status).toBe(503);
  sqlite.close();
});
