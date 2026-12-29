export interface WaitlistSignup {
  email: string;
  company: string;
  consent: boolean;
  turnstileToken: string;
}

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
): Promise<boolean> {
  try {
    const response = await fetchImpl("/api/waitlist", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(signup),
    });
    return response.ok;
  } catch {
    return false;
  }
}
