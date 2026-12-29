import type { FeatureDef, ReadinessData } from "../data/types.ts";
import type { Cadence, FeedFormat, SupportBrowser } from "./readiness.ts";

/**
 * Small, local parser for the Beta "notify me when..." field. It maps plain
 * phrases to the watch settings the feed API accepts. It is not an LLM and only
 * knows the features, regions and devices passed in from the snapshot.
 */
export interface ParsedWatch {
  queryId?: string;
  featureId?: string;
  region?: string;
  device?: string;
  minCoverage?: number;
  browser?: SupportBrowser;
  cadence?: Cadence;
  format?: FeedFormat;
  recognized: string[];
  notes: string[];
}

const FEATURE_ALIASES: Record<string, string[]> = {
  has: [":has", "has()"],
  "container-queries": ["container queries (size)", "container queries", "container query"],
  "color-mix": ["color-mix()", "color-mix", "color mix"],
};

const BROWSER_ALIASES: Array<[SupportBrowser, RegExp]> = [
  ["safari_ios", /\b(?:safari\s+ios|ios\s+safari|ios|iphone|ipad)\b/i],
  ["chrome_android", /\b(?:chrome\s+android|android\s+chrome)\b/i],
  ["firefox_android", /\b(?:firefox\s+android|android\s+firefox)\b/i],
  ["safari", /\bsafari\b/i],
  ["chrome", /\bchrome\b/i],
  ["firefox", /\bfirefox\b/i],
  ["edge", /\bedge\b/i],
];

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function mentions(text: string, phrase: string): boolean {
  const pattern = escapeRegExp(phrase.toLowerCase()).replace(/\s+/g, "\\s+");
  return new RegExp(`(^|[^a-z0-9])${pattern}(?=$|[^a-z0-9])`, "i").test(text);
}

function detectFeature(text: string, features: FeatureDef[]): string | undefined {
  const candidates: Array<{ id: string; alias: string }> = [];
  for (const feature of features) {
    const aliases = new Set<string>([
      feature.id.replace(/-/g, " "),
      feature.name,
      ...(FEATURE_ALIASES[feature.id] ?? []),
    ]);
    for (const alias of aliases) {
      const clean = alias.trim();
      if (clean.length > 0) candidates.push({ id: feature.id, alias: clean });
    }
  }
  // Special-case the very short :has() id so prose "has" never matches it.
  const filtered = candidates.filter(({ id }) => id !== "has");
  filtered.sort((left, right) => right.alias.length - left.alias.length);
  for (const candidate of filtered) {
    if (mentions(text, candidate.alias)) return candidate.id;
  }
  if (/:has\b|has\(\)/i.test(text)) return "has";
  return undefined;
}

function detectQuery(text: string): string | undefined {
  if (/\bbaseline\s+newly\s+available\b|\bnewly\s+available\b|\bnewly\b/i.test(text))
    return "newly";
  if (/\bbaseline\s+widely\s+available\b|\bwidely\s+available\b|\bwidely\b/i.test(text))
    return "widely";
  if (/\bbaseline\s+2025\b|\b2025\s+baseline\b/i.test(text)) return "2025";
  return undefined;
}

function detectRegion(text: string, data: ReadinessData): string | undefined {
  for (const region of data.regions) {
    if (mentions(text, region.label)) return region.id;
  }
  if (/\b(?:global|worldwide)\b/i.test(text)) return "global";
  if (/\b(?:united states|usa|u\.s\.)\b|\b(?:in|for|from)\s+(?:the\s+)?us\b/i.test(text))
    return "US";
  if (/\bgermany\b/i.test(text)) return "DE";
  if (/\bjapan\b/i.test(text)) return "JP";
  return undefined;
}

function detectDevice(text: string): string | undefined {
  if (/\ball\s+devices\b|\beverywhere\b/i.test(text)) return "all";
  if (/\b(?:mobile|phones?)\b/i.test(text)) return "mobile";
  if (/\b(?:desktop|laptops?)\b/i.test(text)) return "desktop";
  return undefined;
}

function detectCoverage(text: string): number | undefined {
  const match = text.match(/(\d{1,3})\s*(?:%|percent\b)/i);
  if (!match) return undefined;
  const value = Number(match[1]);
  if (!Number.isFinite(value) || value <= 0 || value > 100) return undefined;
  return Math.round(value);
}

export function parseWatchText(
  input: string,
  data: ReadinessData,
  features: FeatureDef[] = data.features,
): ParsedWatch {
  const text = input.trim();
  const recognized: string[] = [];
  const notes: string[] = [];
  const parsed: ParsedWatch = { recognized, notes };
  if (text === "") return parsed;

  const featureId = detectFeature(text, features);
  if (featureId) {
    parsed.featureId = featureId;
    recognized.push(
      `feature: ${features.find((entry) => entry.id === featureId)?.name ?? featureId}`,
    );
  }

  const queryId = detectQuery(text);
  if (queryId) {
    parsed.queryId = queryId;
    recognized.push(`target: ${data.queries.find((entry) => entry.id === queryId)?.q ?? queryId}`);
  }

  const region = detectRegion(text, data);
  if (region) {
    parsed.region = region;
    recognized.push(
      `region: ${data.regions.find((entry) => entry.id === region)?.label ?? region}`,
    );
  }

  const device = detectDevice(text);
  if (device) {
    parsed.device = device;
    recognized.push(
      `device: ${data.devices.find((entry) => entry.id === device)?.label ?? device}`,
    );
  }

  const coverage = detectCoverage(text);
  if (coverage !== undefined) {
    parsed.minCoverage = coverage;
    recognized.push(`coverage bar: ${coverage}%`);
  }

  for (const [browser, pattern] of BROWSER_ALIASES) {
    if (pattern.test(text)) {
      parsed.browser = browser;
      recognized.push(`browser: ${browser.replace(/_/g, " ")}`);
      break;
    }
  }

  if (/\binstant(?:ly)?\b|\bimmediate(?:ly)?\b|\bas\s+soon\s+as\b/i.test(text)) {
    parsed.cadence = "instant";
  } else if (/\bweekly\b|\beach\s+week\b|\bonce\s+a\s+week\b/i.test(text)) {
    parsed.cadence = "weekly";
  }
  if (parsed.cadence) recognized.push(`cadence: ${parsed.cadence}`);

  if (/\brss\b/i.test(text)) parsed.format = "rss";
  else if (/\batom\b/i.test(text)) parsed.format = "atom";
  else if (/\bjson(?:\s+feed)?\b/i.test(text)) parsed.format = "json";
  if (parsed.format) recognized.push(`format: ${parsed.format.toUpperCase()}`);

  if (/\btablets?\b/i.test(text)) {
    notes.push("Tablet slices are not in this Beta. It includes all, mobile and desktop slices.");
  }
  if (!parsed.featureId && !parsed.queryId && recognized.length === 0) {
    notes.push("Could not find a feature or Baseline target. Try one of the sample requests.");
  }

  return parsed;
}
