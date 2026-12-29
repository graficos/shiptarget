export interface WaitlistSignup {
  email: string;
  company: string;
  consent: boolean;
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
