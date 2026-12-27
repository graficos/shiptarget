import { canonicalJson } from "@graficos/herald";
import browserslist from "browserslist";
import { BROWSER_AGENTS } from "./agents.ts";
import {
  SUPPORT_BROWSERS,
  type Cadence,
  type FieldError,
  type ResolvedTarget,
  type Snapshot,
  type SupportBrowser,
  type Watch,
  type WatchParseResult,
} from "./types.ts";
import { normalizeVersion } from "./versions.ts";

const DEFAULT_QUERY = "baseline widely available";
const PARAM_ORDER = [
  "q",
  "minCoverage",
  "region",
  "device",
  "features",
  "browsers",
  "cadence",
  "format",
] as const;
const ALLOWED_PARAMS = new Set<string>(PARAM_ORDER);
const CADENCES = new Set<Cadence>(["instant", "weekly"]);
const FORMATS = new Set(["rss", "atom", "json"]);

export function normalizeRegion(value: string): string {
  const trimmed = value.trim();
  if (trimmed.toLowerCase() === "global") return "global";
  if (trimmed.toLowerCase().startsWith("alt-")) return trimmed.toLowerCase();
  return trimmed.toUpperCase();
}

function splitList(value: string): string[] {
  return [
    ...new Set(
      value
        .split(",")
        .map((entry) => entry.trim())
        .filter(Boolean),
    ),
  ];
}

function readParams(input: URLSearchParams | Record<string, string | null | undefined>): {
  raw: Record<string, string>;
  errors: FieldError[];
} {
  const raw: Record<string, string> = {};
  const errors: FieldError[] = [];
  const entries: Array<[string, string | null | undefined]> =
    input instanceof URLSearchParams ? [...input.entries()] : Object.entries(input);
  for (const [key, value] of entries) {
    if (!ALLOWED_PARAMS.has(key)) {
      errors.push({ field: key, message: `Unknown parameter: ${key}` });
      continue;
    }
    if (key in raw) {
      errors.push({ field: key, message: `Duplicate parameter: ${key}` });
      continue;
    }
    raw[key] = value ?? "";
  }
  return { raw, errors };
}

export function parseWatchParams(
  input: URLSearchParams | Record<string, string | null | undefined>,
): WatchParseResult {
  const { raw, errors } = readParams(input);

  const q = raw.q === undefined ? DEFAULT_QUERY : raw.q.trim();
  if (q === "") errors.push({ field: "q", message: "q must be a non-empty Browserslist query" });

  let minCoverage: number | undefined;
  if (raw.minCoverage !== undefined) {
    const value = raw.minCoverage.trim();
    const parsed = Number(value);
    if (value === "" || !Number.isFinite(parsed) || parsed < 0 || parsed > 100) {
      errors.push({ field: "minCoverage", message: "minCoverage must be a number from 0 to 100" });
    } else {
      minCoverage = parsed;
    }
  }

  const region = normalizeRegion(raw.region ?? "global");
  if (region === "") errors.push({ field: "region", message: "region must not be empty" });

  const device = (raw.device ?? "all").trim().toLowerCase();
  if (device === "") errors.push({ field: "device", message: "device must not be empty" });

  const features = raw.features === undefined ? [] : splitList(raw.features);

  const browsers: SupportBrowser[] = [];
  for (const candidate of raw.browsers === undefined ? [] : splitList(raw.browsers)) {
    if (!(SUPPORT_BROWSERS as readonly string[]).includes(candidate)) {
      errors.push({
        field: "browsers",
        message: `Unknown browser: ${candidate}. Use: ${SUPPORT_BROWSERS.join(", ")}`,
      });
    } else {
      browsers.push(candidate as SupportBrowser);
    }
  }

  const cadence = (raw.cadence ?? "instant").trim().toLowerCase() as Cadence;
  if (!CADENCES.has(cadence)) {
    errors.push({ field: "cadence", message: "cadence must be instant or weekly" });
  }

  const format = (raw.format ?? "rss").trim().toLowerCase();
  if (!FORMATS.has(format)) {
    errors.push({ field: "format", message: "format must be rss, atom or json" });
  }

  if (errors.length > 0) return { ok: false, errors };
  return {
    ok: true,
    errors: [],
    watch: {
      q,
      ...(minCoverage === undefined ? {} : { minCoverage }),
      region,
      device,
      features,
      browsers,
      cadence,
      format: format as Watch["format"],
    },
  };
}

/** Deterministic query string for canonical URLs, cache keys and feed self links. */
export function watchSearchParams(watch: Watch): URLSearchParams {
  const params = new URLSearchParams();
  params.set("q", watch.q);
  if (watch.minCoverage !== undefined) params.set("minCoverage", String(watch.minCoverage));
  params.set("region", watch.region);
  params.set("device", watch.device);
  if (watch.features.length > 0) params.set("features", watch.features.join(","));
  if (watch.browsers.length > 0) params.set("browsers", watch.browsers.join(","));
  params.set("cadence", watch.cadence);
  params.set("format", watch.format);
  return params;
}

export type ResolveTargetsResult =
  | { ok: true; targets: ResolvedTarget[]; errors: [] }
  | { ok: false; errors: FieldError[] };

/** Resolve any browser-targeting Browserslist query, including Baseline syntax. */
export function resolveTargets(query: string): ResolveTargetsResult {
  const trimmed = query.trim();
  if (trimmed === "")
    return { ok: false, errors: [{ field: "q", message: "q must not be empty" }] };

  let resolved: string[];
  try {
    resolved = browserslist(trimmed);
  } catch (error) {
    return {
      ok: false,
      errors: [
        {
          field: "q",
          message: error instanceof Error ? error.message : "Invalid Browserslist query",
        },
      ],
    };
  }

  const errors: FieldError[] = [];
  const seen = new Set<string>();
  const targets: ResolvedTarget[] = [];
  for (const entry of resolved) {
    const space = entry.indexOf(" ");
    const agent = space === -1 ? entry : entry.slice(0, space);
    const version = space === -1 ? "" : entry.slice(space + 1).trim();
    if (!BROWSER_AGENTS.has(agent)) {
      errors.push({
        field: "q",
        message: `Target "${entry}" is not a web browser. Node and similar non-browser runtimes are not supported.`,
      });
      continue;
    }
    if (version === "") {
      errors.push({ field: "q", message: `Could not parse resolved target "${entry}"` });
      continue;
    }
    const normalized = { agent, version: normalizeVersion(version) };
    const key = `${normalized.agent} ${normalized.version}`;
    if (seen.has(key)) continue;
    seen.add(key);
    targets.push(normalized);
  }
  if (errors.length > 0) return { ok: false, errors };

  targets.sort(
    (left, right) =>
      left.agent.localeCompare(right.agent) || left.version.localeCompare(right.version),
  );
  return { ok: true, targets, errors: [] };
}

function fnv1a(text: string): string {
  let hash = 0x811c9dc5;
  for (let index = 0; index < text.length; index++) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, "0");
}

/** Hash of the effective criteria. Resolver updates that keep the same targets keep the same hash. */
export function criteriaHash(watch: Watch, targets: ResolvedTarget[]): string {
  const material = canonicalJson({
    targets: targets.map((target) => `${target.agent} ${target.version}`),
    minCoverage: watch.minCoverage ?? null,
    region: watch.region,
    device: watch.device,
  });
  return fnv1a(material);
}

/** Resolve a feature ID or alias to the canonical feature IDs it refers to. */
export function resolveFeatureIds(snapshot: Snapshot, id: string): string[] {
  if (snapshot.features[id]) return [id];
  const alias = snapshot.aliases[id];
  if (!alias) return [];
  const ids = alias.targets.flatMap((target) => resolveFeatureIds(snapshot, target));
  return [...new Set(ids)];
}

export function resolveSingleFeatureId(snapshot: Snapshot, id: string): string {
  const ids = resolveFeatureIds(snapshot, id);
  if (ids.length === 0) throw new RangeError(`Unknown feature: ${id}`);
  if (ids.length > 1)
    throw new RangeError(`Feature "${id}" was split. Choose one of: ${ids.join(", ")}`);
  return ids[0]!;
}

export function listFeatureIds(snapshot: Snapshot, requested: string[]): string[] {
  if (requested.length === 0) return Object.keys(snapshot.features).sort();
  return [...new Set(requested.flatMap((id) => resolveFeatureIds(snapshot, id)))].sort();
}

/** Validate a watch against snapshot contents (query syntax, region, device, feature watchlist). */
export function validateWatchAgainstSnapshot(snapshot: Snapshot, watch: Watch): FieldError[] {
  const errors: FieldError[] = [];
  const resolved = resolveTargets(watch.q);
  if (!resolved.ok) errors.push(...resolved.errors);

  const region = snapshot.usage.regions[watch.region];
  if (!region) {
    errors.push({ field: "region", message: `Unknown region: ${watch.region}` });
  } else if (!(watch.device in region.devices)) {
    errors.push({
      field: "device",
      message: `Unknown device "${watch.device}" for region ${watch.region}. Available: ${Object.keys(region.devices).join(", ")}`,
    });
  }

  for (const id of watch.features) {
    if (resolveFeatureIds(snapshot, id).length === 0) {
      errors.push({ field: "features", message: `Unknown feature: ${id}` });
    }
  }
  return errors;
}
