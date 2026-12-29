import type {
  EngineInfo,
  FeatureDef,
  QueryDef,
  ReadinessData,
  Target,
  UsageAgents,
} from "../data/types.ts";

const EPSILON = 1e-9;
const API_PATH = "/api/feed";

export type SupportBrowser =
  | "chrome"
  | "chrome_android"
  | "edge"
  | "firefox"
  | "firefox_android"
  | "safari"
  | "safari_ios";

export type BlockReason = "below-min-version" | "not-supported" | "no-data";

export const BROWSER_LABELS: Record<SupportBrowser, string> = {
  chrome: "Chrome",
  chrome_android: "Chrome Android",
  edge: "Edge",
  firefox: "Firefox",
  firefox_android: "Firefox Android",
  safari: "Safari",
  safari_ios: "Safari iOS",
};

const AGENT_LABELS: Record<string, string> = {
  chrome: "Chrome",
  and_chr: "Chrome Android",
  edge: "Edge",
  firefox: "Firefox",
  and_ff: "Firefox Android",
  safari: "Safari",
  ios_saf: "Safari iOS",
};

const AGENT_TO_SUPPORT_BROWSER: Record<string, SupportBrowser> = {
  chrome: "chrome",
  and_chr: "chrome_android",
  edge: "edge",
  firefox: "firefox",
  and_ff: "firefox_android",
  safari: "safari",
  ios_saf: "safari_ios",
};

const AGENT_TO_ENGINE_BROWSER: Record<string, string> = {
  opera: "opera",
  op_mob: "opera_android",
  samsung: "samsunginternet_android",
  android: "webview_android",
};

const ENGINE_TO_SUPPORT_BROWSER: Record<string, SupportBrowser> = {
  Blink: "chrome",
  Gecko: "firefox",
  WebKit: "safari",
};

const FAMILIES: Array<{ id: string; label: string; agents: string[] }> = [
  { id: "chrome", label: "Chrome", agents: ["chrome", "and_chr"] },
  { id: "edge", label: "Edge", agents: ["edge"] },
  { id: "firefox", label: "Firefox", agents: ["firefox", "and_ff"] },
  { id: "safari", label: "Safari", agents: ["safari", "ios_saf"] },
];

export interface EngineTable {
  [browser: string]: Record<string, EngineInfo>;
}

export interface BlockingRuntime {
  agent: string;
  versions: string[];
  sharePct: number;
  reason: BlockReason;
  requiredVersion?: string;
  via?: SupportBrowser;
}

export interface Evaluation {
  ready: boolean;
  supportedByTarget: boolean;
  meetsCoverageBar: boolean;
  minCoverage?: number;
  targetCoveragePct: number;
  nativeCoveragePct: number;
  totalUsagePct: number;
  unattributedSharePct: number;
  blockers: BlockingRuntime[];
  targetVersionCount: number;
}

export interface TargetGroup {
  id: string;
  label: string;
  count: number;
  items: Array<{ browser: string; versions: string[] }>;
}

export function agentLabel(agent: string): string {
  return AGENT_LABELS[agent] ?? agent;
}

const versionCache = new Map<string, string>();
const lowerBoundCache = new Map<string, string>();
const supportVersionCache = new Map<string, string>();
const numericPartsCache = new Map<string, number[]>();

export function normalizeVersion(version: string): string {
  const cached = versionCache.get(version);
  if (cached !== undefined) return cached;
  const value = version.trim();
  let result: string;
  if (value.includes("-")) {
    result = value
      .split("-")
      .map((part) => normalizeVersion(part))
      .join("-");
  } else if (!/^\d+(\.\d+)*$/.test(value)) {
    result = value.toLowerCase();
  } else {
    const parts = value.split(".").map(Number);
    while (parts.length > 1 && parts[parts.length - 1] === 0) parts.pop();
    result = parts.join(".");
  }
  versionCache.set(version, result);
  return result;
}

export function lowerBoundVersion(version: string): string {
  const cached = lowerBoundCache.get(version);
  if (cached !== undefined) return cached;
  const result = normalizeVersion(version).split("-")[0]!;
  lowerBoundCache.set(version, result);
  return result;
}

export function normalizeSupportVersion(version: string): string {
  const cached = supportVersionCache.get(version);
  if (cached !== undefined) return cached;
  const result = normalizeVersion(version.replace(/^≤\s*/, ""));
  supportVersionCache.set(version, result);
  return result;
}

function numericParts(version: string): number[] {
  const cached = numericPartsCache.get(version);
  if (cached !== undefined) return cached;
  const result = lowerBoundVersion(version)
    .split(".")
    .map((part) => (/^\d+$/.test(part) ? Number(part) : Number.NaN));
  numericPartsCache.set(version, result);
  return result;
}

export function compareVersions(left: string, right: string): number {
  const a = numericParts(left);
  const b = numericParts(right);
  if (a.some(Number.isNaN) || b.some(Number.isNaN)) {
    return lowerBoundVersion(left).localeCompare(lowerBoundVersion(right));
  }
  const length = Math.max(a.length, b.length);
  for (let index = 0; index < length; index++) {
    const difference = (a[index] ?? 0) - (b[index] ?? 0);
    if (difference !== 0) return difference;
  }
  return 0;
}

export function roundPct(value: number): number {
  return Math.round(value * 100) / 100;
}

interface SupportCheck {
  supported: boolean;
  reason?: BlockReason;
  requiredVersion?: string;
  via?: SupportBrowser;
}

function directCheck(feature: FeatureDef, browser: SupportBrowser, version: string): SupportCheck {
  const raw = feature.support[browser];
  if (raw === undefined) return { supported: false, reason: "not-supported", via: browser };
  const requiredVersion = normalizeSupportVersion(raw);
  if (compareVersions(lowerBoundVersion(version), requiredVersion) >= 0) {
    return { supported: true };
  }
  return { supported: false, reason: "below-min-version", requiredVersion, via: browser };
}

function checkSupport(
  feature: FeatureDef,
  engines: EngineTable,
  agent: string,
  version: string,
): SupportCheck {
  const direct = AGENT_TO_SUPPORT_BROWSER[agent];
  if (direct) return directCheck(feature, direct, version);
  const engineBrowser = AGENT_TO_ENGINE_BROWSER[agent];
  if (!engineBrowser) return { supported: false, reason: "no-data" };
  const engine = engines[engineBrowser]?.[normalizeVersion(version)];
  if (!engine) return { supported: false, reason: "no-data" };
  const browser = ENGINE_TO_SUPPORT_BROWSER[engine.engine];
  if (!browser) return { supported: false, reason: "no-data" };
  return directCheck(feature, browser, engine.engineVersion);
}

function usageTotals(agents: UsageAgents): { totalUsagePct: number; unattributedSharePct: number } {
  let total = 0;
  for (const versions of Object.values(agents)) {
    for (const share of Object.values(versions)) {
      if (Number.isFinite(share) && share > 0) total += share;
    }
  }
  return { totalUsagePct: total, unattributedSharePct: Math.max(0, 100 - total) };
}

function targetSetFor(targets: Target[]): Set<string> {
  return new Set(targets.map((target) => `${target.agent} ${target.version}`));
}

function targetCoverage(usage: UsageAgents, targetSet: Set<string>): number {
  let share = 0;
  for (const [agent, versions] of Object.entries(usage)) {
    for (const [version, value] of Object.entries(versions)) {
      if (targetSet.has(`${agent} ${version}`)) share += value;
    }
  }
  return share;
}

function collectBlockers(
  feature: FeatureDef,
  engines: EngineTable,
  usage: UsageAgents,
  targets: Target[],
): BlockingRuntime[] {
  const groups = new Map<string, BlockingRuntime & { versionSet: Set<string> }>();
  for (const target of targets) {
    const check = checkSupport(feature, engines, target.agent, target.version);
    if (check.supported) continue;
    const key = [
      target.agent,
      check.reason ?? "no-data",
      check.requiredVersion ?? "",
      check.via ?? "",
    ].join("|");
    let group = groups.get(key);
    if (!group) {
      group = {
        agent: target.agent,
        versions: [],
        versionSet: new Set<string>(),
        sharePct: 0,
        reason: check.reason ?? "no-data",
        ...(check.requiredVersion ? { requiredVersion: check.requiredVersion } : {}),
        ...(check.via ? { via: check.via } : {}),
      };
      groups.set(key, group);
    }
    if (!group.versionSet.has(target.version)) {
      group.versionSet.add(target.version);
      group.versions.push(target.version);
      group.sharePct += usage[target.agent]?.[target.version] ?? 0;
    }
  }
  return [...groups.values()]
    .map(({ versionSet: _versionSet, ...blocker }) => ({
      ...blocker,
      versions: blocker.versions.sort((left, right) => compareVersions(right, left)),
      sharePct: roundPct(blocker.sharePct),
    }))
    .sort(
      (left, right) =>
        left.agent.localeCompare(right.agent) ||
        left.reason.localeCompare(right.reason) ||
        (left.requiredVersion ?? "").localeCompare(right.requiredVersion ?? ""),
    );
}

function nativeCoverage(feature: FeatureDef, engines: EngineTable, usage: UsageAgents): number {
  let share = 0;
  for (const [agent, versions] of Object.entries(usage)) {
    for (const [version, value] of Object.entries(versions)) {
      if (checkSupport(feature, engines, agent, version).supported) share += value;
    }
  }
  return share;
}

/**
 * Browser-side twin of packages/core/src/evaluate.ts for the pre-resolved preset
 * targets shipped in readiness.json. tests/readiness.test.ts checks all 432
 * query x region x device x feature answers against the real engine.
 */
export function evaluateReadiness(
  feature: FeatureDef,
  query: QueryDef,
  usage: UsageAgents,
  engines: EngineTable,
  minCoverage?: number,
): Evaluation {
  const totals = usageTotals(usage);
  const targets = targetSetFor(query.targets);
  const targetRaw = targetCoverage(usage, targets);
  const nativeRaw = nativeCoverage(feature, engines, usage);
  const blockers = collectBlockers(feature, engines, usage, query.targets);
  const supportedByTarget = blockers.length === 0;
  const meetsCoverageBar = minCoverage === undefined || nativeRaw + EPSILON >= minCoverage;
  return {
    ready: supportedByTarget && meetsCoverageBar,
    supportedByTarget,
    meetsCoverageBar,
    ...(minCoverage === undefined ? {} : { minCoverage }),
    targetCoveragePct: roundPct(targetRaw),
    nativeCoveragePct: roundPct(nativeRaw),
    totalUsagePct: roundPct(totals.totalUsagePct),
    unattributedSharePct: roundPct(totals.unattributedSharePct),
    blockers,
    targetVersionCount: targets.size,
  };
}

export function groupTargets(targets: Target[]): TargetGroup[] {
  return FAMILIES.map((family) => {
    const items = family.agents
      .map((agent) => ({
        browser: agentLabel(agent),
        versions: targets
          .filter((target) => target.agent === agent)
          .map((target) => target.version),
      }))
      .filter((item) => item.versions.length > 0);
    return {
      id: family.id,
      label: family.label,
      count: items.reduce((sum, item) => sum + item.versions.length, 0),
      items,
    };
  }).filter((group) => group.count > 0);
}

export function versionRange(versions: string[]): string {
  if (versions.length === 0) return "";
  if (versions.length === 1) return versions[0]!;
  return `${versions[0]}–${versions[versions.length - 1]}`;
}

export function groupSummary(group: TargetGroup): string {
  const [first, ...rest] = group.items;
  if (!first) return group.label;
  const mainRange = versionRange(first.versions);
  if (rest.length > 0 && rest.every((item) => versionRange(item.versions) === mainRange)) {
    return `${[first.browser, ...rest.map((item) => item.browser)].join(" + ")} ${mainRange}`;
  }
  const main = `${first.browser} ${mainRange}`;
  const extra = rest
    .map((item) =>
      item.versions.length === 1
        ? `${item.browser} ${item.versions[0]}`
        : versionRange(item.versions) === mainRange
          ? `${item.browser} ${mainRange}`
          : `${item.browser} (${item.versions.length})`,
    )
    .join(", ");
  return extra ? `${main} + ${extra}` : main;
}

export function sliceKey(region: string, device: string): string {
  return `${region}/${device}`;
}

export function usageFor(data: ReadinessData, region: string, device: string): UsageAgents {
  const slice = data.usage[sliceKey(region, device)];
  if (!slice) throw new RangeError(`No usage slice for ${region}/${device}`);
  return slice;
}

export type FeedFormat = "rss" | "atom" | "json";
export type Cadence = "instant" | "weekly";

export interface WatchState {
  queryId: string;
  featureId: string;
  region: string;
  device: string;
  /** 0 means no coverage bar. */
  minCoverage: number;
  browser: "" | SupportBrowser;
  cadence: Cadence;
  format: FeedFormat;
}

/**
 * Canonical query order from packages/core/src/policy.ts watchSearchParams.
 * `format` is optional so the JSON response can reuse the same watch.
 */
export function feedParams(
  data: ReadinessData,
  state: WatchState,
  formatOverride?: FeedFormat,
): URLSearchParams {
  const query = data.queries.find((entry) => entry.id === state.queryId) ?? data.queries[0]!;
  const params = new URLSearchParams();
  params.set("q", query.q);
  if (state.minCoverage > 0) params.set("minCoverage", String(state.minCoverage));
  params.set("region", state.region);
  params.set("device", state.device);
  if (state.featureId) params.set("features", state.featureId);
  if (state.browser) params.set("browsers", state.browser);
  params.set("cadence", state.cadence);
  params.set("format", formatOverride ?? state.format);
  return params;
}

export function feedUrl(
  data: ReadinessData,
  state: WatchState,
  formatOverride?: FeedFormat,
): string {
  return `${data.apiOrigin}${API_PATH}?${feedParams(data, state, formatOverride).toString()}`;
}

export function featureUrl(featureId: string): string {
  return `/features/${encodeURIComponent(featureId)}`;
}

export function formatPct(value: number, digits = 1): string {
  return `${value.toFixed(digits)}%`;
}

function parseDate(value: string): Date {
  return new Date(/^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T00:00:00Z` : value);
}

export function formatDate(
  value: string | undefined,
  options: Intl.DateTimeFormatOptions = {},
): string {
  if (!value) return "date unknown";
  const date = parseDate(value);
  if (Number.isNaN(date.getTime())) return "date unknown";
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
    ...options,
  }).format(date);
}

export function baselineLabel(feature: FeatureDef): string {
  if (feature.baseline.status === "widely") return "Baseline widely available";
  if (feature.baseline.status === "newly") return "Baseline newly available";
  return "Limited availability";
}

export function baselineShort(feature: FeatureDef): string {
  if (feature.baseline.status === "widely") return "Widely available";
  if (feature.baseline.status === "newly") return "Newly available";
  return "Limited";
}

export { AGENT_LABELS };
