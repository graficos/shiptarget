export interface WaitlistEmailConfig {
  apiKey: string;
  from: string;
  replyTo?: string;
  fetch?: typeof fetch;
}

export interface WaitlistEmail {
  to: string;
  subject: string;
  html: string;
  text: string;
  headers?: Record<string, string>;
}

export async function sendWaitlistEmail(
  config: WaitlistEmailConfig,
  message: WaitlistEmail,
): Promise<void> {
  const fetchImpl = config.fetch ?? fetch;
  const response = await fetchImpl("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${config.apiKey}`,
    },
    signal: AbortSignal.timeout(10_000),
    body: JSON.stringify({
      from: config.from,
      to: message.to,
      subject: message.subject,
      html: message.html,
      text: message.text,
      ...(config.replyTo ? { reply_to: config.replyTo } : {}),
      ...(message.headers ? { headers: message.headers } : {}),
    }),
  });
  if (!response.ok) {
    throw new Error(`Resend send failed: ${response.status}`);
  }
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export function buildWaitlistConfirmationEmail(input: {
  siteUrl: string;
  to: string;
  confirmToken: string;
  unsubscribeToken: string;
}): WaitlistEmail {
  const site = input.siteUrl.replace(/\/+$/, "");
  const confirmUrl = `${site}/waitlist/confirm?token=${encodeURIComponent(input.confirmToken)}`;
  const unsubscribeUrl = `${site}/waitlist/unsubscribe?token=${encodeURIComponent(input.unsubscribeToken)}`;
  const unsubscribeApiUrl = `${site}/api/waitlist/unsubscribe?token=${encodeURIComponent(input.unsubscribeToken)}`;
  const privacyUrl = `${site}/privacy`;
  return {
    to: input.to,
    subject: "Confirm your ShipTarget waitlist email",
    text: [
      "Confirm that you want to join the ShipTarget waitlist:",
      confirmUrl,
      "",
      "This link expires in 7 days. If you did not request this, ignore this email and you will not be added.",
      "",
      `Unsubscribe or delete your request: ${unsubscribeUrl}`,
      `Privacy notice: ${privacyUrl}`,
    ].join("\n"),
    html: [
      "<p>Confirm that you want to join the ShipTarget waitlist.</p>",
      `<p><a href="${escapeHtml(confirmUrl)}">Confirm your email address</a></p>`,
      "<p>This link expires in 7 days. If you did not request this, ignore this email and you will not be added.</p>",
      `<p><a href="${escapeHtml(unsubscribeUrl)}">Unsubscribe or delete your request</a> · <a href="${escapeHtml(privacyUrl)}">Privacy notice</a></p>`,
    ].join(""),
    headers: {
      "List-Unsubscribe": `<${unsubscribeApiUrl}>`,
      "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
    },
  };
}
