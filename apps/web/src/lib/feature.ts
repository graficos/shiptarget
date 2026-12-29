import type { ReadinessData } from "../data/types.ts";

/** Shape of the JSON served by GET /api/features/<id> on the feed Worker. */
export interface FeaturePayload {
  id: string;
  name: string;
  description?: string;
  baseline: { status: "widely" | "newly" | "limited"; lowDate?: string; highDate?: string };
  support: Array<{ browser: string; label: string; version: string | null }>;
}

/** What the feature page renders: one feature, a disambiguation list, or a state. */
export type FeatureResult =
  | { kind: "feature"; feature: FeaturePayload }
  | { kind: "matches"; matches: Array<{ id: string; name: string }> }
  | { kind: "not-found" }
  | { kind: "unavailable" };

const BROWSER_ICONS: Record<string, string> = {
  chrome: "/browsers/chrome.svg",
  chrome_android: "/browsers/chrome.svg",
  edge: "/browsers/edge.svg",
  firefox: "/browsers/firefox.svg",
  firefox_android: "/browsers/firefox.svg",
  safari: "/browsers/safari.svg",
  safari_ios: "/browsers/safari.svg",
};

export function browserIcon(browser: string): string | undefined {
  return BROWSER_ICONS[browser];
}

export function apiFeatureUrl(data: ReadinessData, id: string): string {
  return `${data.apiOrigin}/api/features/${encodeURIComponent(id)}`;
}

export function parseFeatureResponse(status: number, payload: unknown): FeatureResult {
  if (status === 404) return { kind: "not-found" };
  if (status !== 200 || typeof payload !== "object" || payload === null) {
    return { kind: "unavailable" };
  }
  const body = payload as Record<string, unknown>;
  if (
    Array.isArray(body.matches) &&
    body.matches.every(
      (entry) =>
        typeof entry === "object" &&
        entry !== null &&
        typeof (entry as { id?: unknown }).id === "string" &&
        typeof (entry as { name?: unknown }).name === "string",
    )
  ) {
    return { kind: "matches", matches: body.matches as Array<{ id: string; name: string }> };
  }
  const { id, name, description, baseline, support } = body;
  if (
    typeof id !== "string" ||
    typeof name !== "string" ||
    typeof baseline !== "object" ||
    baseline === null ||
    !Array.isArray(support)
  ) {
    return { kind: "unavailable" };
  }
  return {
    kind: "feature",
    feature: {
      id,
      name,
      ...(typeof description === "string" ? { description } : {}),
      baseline: baseline as FeaturePayload["baseline"],
      support: support as FeaturePayload["support"],
    },
  };
}
