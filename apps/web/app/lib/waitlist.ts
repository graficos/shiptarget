export interface WaitlistSignup {
  email: string;
  company: string;
  consent: boolean;
  turnstileToken: string;
}

export type WaitlistSubmitResult = { ok: true; pending: boolean } | { ok: false; message: string };

const SUBMIT_ERROR =
  "We could not save your waitlist request. Check your connection and try again.";

export async function fetchWaitlistConfig(fetchImpl: typeof fetch = fetch): Promise<string | null> {
  try {
    const response = await fetchImpl("/api/waitlist/config");
    if (!response.ok) return null;
    const payload = (await response.json()) as { siteKey?: unknown };
    return typeof payload.siteKey === "string" && payload.siteKey !== "" ? payload.siteKey : null;
  } catch {
    return null;
  }
}

export async function submitWaitlist(
  signup: WaitlistSignup,
  fetchImpl: typeof fetch = fetch,
): Promise<WaitlistSubmitResult> {
  try {
    const response = await fetchImpl("/api/waitlist", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(signup),
    });
    let payload: unknown = null;
    try {
      payload = await response.json();
    } catch {
      payload = null;
    }
    if (!response.ok) {
      const message =
        typeof payload === "object" &&
        payload !== null &&
        "error" in payload &&
        typeof payload.error === "string"
          ? payload.error
          : SUBMIT_ERROR;
      return { ok: false, message };
    }
    const pending =
      typeof payload === "object" &&
      payload !== null &&
      "pending" in payload &&
      typeof payload.pending === "boolean"
        ? payload.pending
        : true;
    return { ok: true, pending };
  } catch {
    return { ok: false, message: SUBMIT_ERROR };
  }
}

async function postWaitlistToken(
  path: string,
  token: string,
  fetchImpl: typeof fetch = fetch,
): Promise<boolean> {
  try {
    const response = await fetchImpl(path, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ token }),
    });
    return response.ok;
  } catch {
    return false;
  }
}

export function confirmWaitlist(token: string, fetchImpl: typeof fetch = fetch): Promise<boolean> {
  return postWaitlistToken("/api/waitlist/confirm", token, fetchImpl);
}

export function unsubscribeWaitlist(
  token: string,
  fetchImpl: typeof fetch = fetch,
): Promise<boolean> {
  return postWaitlistToken("/api/waitlist/unsubscribe", token, fetchImpl);
}
