import { expect, test } from "vite-plus/test";
import {
  confirmWaitlist,
  fetchWaitlistConfig,
  submitWaitlist,
  unsubscribeWaitlist,
} from "../app/lib/waitlist.ts";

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

test("submitWaitlist posts the signup and reports pending or error results", async () => {
  const calls: Array<{ input: RequestInfo | URL; init?: RequestInit }> = [];
  const pendingFetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    calls.push({ input, init });
    return new Response(JSON.stringify({ ok: true, pending: true }), { status: 201 });
  }) as typeof fetch;

  const signup = {
    email: "ada@example.com",
    company: "Example Co",
    consent: true,
    turnstileToken: "token",
  };
  expect(await submitWaitlist(signup, pendingFetch)).toEqual({ ok: true, pending: true });
  expect(calls).toHaveLength(1);
  expect(calls[0]?.input).toBe("/api/waitlist");
  expect(calls[0]?.init?.method).toBe("POST");
  expect(calls[0]?.init?.headers).toEqual({ "content-type": "application/json" });
  expect(calls[0]?.init?.body).toBe(JSON.stringify(signup));

  const confirmedFetch = (async () =>
    new Response(JSON.stringify({ ok: true, pending: false }), { status: 201 })) as typeof fetch;
  expect(await submitWaitlist(signup, confirmedFetch)).toEqual({ ok: true, pending: false });

  const errorFetch = (async () =>
    new Response(JSON.stringify({ error: "This email address has unsubscribed" }), {
      status: 409,
    })) as typeof fetch;
  expect(await submitWaitlist(signup, errorFetch)).toEqual({
    ok: false,
    message: "This email address has unsubscribed",
  });

  const offlineFetch = (async () => {
    throw new TypeError("network unavailable");
  }) as typeof fetch;
  expect(await submitWaitlist(signup, offlineFetch)).toEqual({
    ok: false,
    message: "We could not save your waitlist request. Check your connection and try again.",
  });
});

test("confirmWaitlist and unsubscribeWaitlist post tokens and report success", async () => {
  const calls: Array<{ input: RequestInfo | URL; init?: RequestInit }> = [];
  const okFetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    calls.push({ input, init });
    return new Response(JSON.stringify({ ok: true }), { status: 200 });
  }) as typeof fetch;

  expect(await confirmWaitlist("confirm-token", okFetch)).toBe(true);
  expect(calls[0]?.input).toBe("/api/waitlist/confirm");
  expect(calls[0]?.init?.method).toBe("POST");
  expect(calls[0]?.init?.body).toBe(JSON.stringify({ token: "confirm-token" }));

  expect(await unsubscribeWaitlist("unsubscribe-token", okFetch)).toBe(true);
  expect(calls[1]?.input).toBe("/api/waitlist/unsubscribe");
  expect(calls[1]?.init?.method).toBe("POST");
  expect(calls[1]?.init?.body).toBe(JSON.stringify({ token: "unsubscribe-token" }));

  const errorFetch = (async () => new Response("{}", { status: 404 })) as typeof fetch;
  expect(await confirmWaitlist("bad", errorFetch)).toBe(false);
  expect(await unsubscribeWaitlist("bad", errorFetch)).toBe(false);

  const offlineFetch = (async () => {
    throw new TypeError("network unavailable");
  }) as typeof fetch;
  expect(await confirmWaitlist("token", offlineFetch)).toBe(false);
  expect(await unsubscribeWaitlist("token", offlineFetch)).toBe(false);
});
