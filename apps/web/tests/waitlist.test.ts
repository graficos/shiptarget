import { expect, test } from "vite-plus/test";
import { fetchWaitlistConfig, submitWaitlist } from "../app/lib/waitlist.ts";

test("fetchWaitlistConfig returns the public site key or null", async () => {
  const okFetch = (async () =>
    new Response(JSON.stringify({ siteKey: "site-key" }), { status: 200 })) as typeof fetch;
  expect(await fetchWaitlistConfig(okFetch)).toBe("site-key");

  const disabledFetch = (async () =>
    new Response(JSON.stringify({ siteKey: null }), { status: 200 })) as typeof fetch;
  expect(await fetchWaitlistConfig(disabledFetch)).toBeNull();

  const errorFetch = (async () => new Response("{}", { status: 503 })) as typeof fetch;
  expect(await fetchWaitlistConfig(errorFetch)).toBeNull();

  const offlineFetch = (async () => {
    throw new TypeError("network unavailable");
  }) as typeof fetch;
  expect(await fetchWaitlistConfig(offlineFetch)).toBeNull();
});

test("submitWaitlist posts the signup and reports success or failure", async () => {
  const calls: Array<{ input: RequestInfo | URL; init?: RequestInit }> = [];
  const okFetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    calls.push({ input, init });
    return new Response(JSON.stringify({ ok: true }), { status: 201 });
  }) as typeof fetch;

  const signup = {
    email: "ada@example.com",
    company: "Example Co",
    consent: true,
    turnstileToken: "token",
  };
  expect(await submitWaitlist(signup, okFetch)).toBe(true);
  expect(calls).toHaveLength(1);
  expect(calls[0]?.input).toBe("/api/waitlist");
  expect(calls[0]?.init?.method).toBe("POST");
  expect(calls[0]?.init?.headers).toEqual({ "content-type": "application/json" });
  expect(calls[0]?.init?.body).toBe(JSON.stringify(signup));

  const errorFetch = (async () => new Response("{}", { status: 500 })) as typeof fetch;
  expect(await submitWaitlist(signup, errorFetch)).toBe(false);

  const offlineFetch = (async () => {
    throw new TypeError("network unavailable");
  }) as typeof fetch;
  expect(await submitWaitlist(signup, offlineFetch)).toBe(false);
});
