import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { expect, test, vi } from "vite-plus/test";
import { MemorySnapshotStore } from "@graficos/herald";
import type { Snapshot } from "@graficos/shiptarget-core";
import { handleRequest } from "../src/app.ts";
import { D1WaitlistStore, type WaitlistDatabase } from "../src/store.ts";

const BASE = "https://shiptarget.test";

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

function request(db: WaitlistDatabase | undefined, init?: RequestInit): Promise<Response> {
  return handleRequest(new Request(`${BASE}/api/waitlist`, init), {
    store: new MemorySnapshotStore<Snapshot>(),
    siteUrl: BASE,
    ...(db ? { waitlist: new D1WaitlistStore(db) } : {}),
  });
}

function signup(body: unknown): RequestInit {
  return {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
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

test("waitlist signup rejects invalid payloads without writing rows", async () => {
  const { db, sqlite } = makeWaitlistDatabase();
  const invalid: Array<[unknown, string]> = [
    [{ email: "not-an-email", company: "Acme", consent: true }, "email"],
    [{ email: "ada@example.com", company: "   ", consent: true }, "company"],
    [{ email: "ada@example.com", company: "Acme", consent: false }, "consent"],
    [{ email: 42, company: "Acme", consent: "yes" }, "email"],
  ];
  for (const [body, field] of invalid) {
    const response = await request(db, signup(body));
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
