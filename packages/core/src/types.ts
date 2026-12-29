import type { FeedFormat } from "@graficos/herald";

export const SNAPSHOT_SCHEMA_VERSION = 1;

export const SUPPORT_BROWSERS = [
  "chrome",
  "chrome_android",
  "edge",
  "firefox",
  "firefox_android",
  "safari",
  "safari_ios",
] as const;

export type SupportBrowser = (typeof SUPPORT_BROWSERS)[number];

export interface SourceInfo {
  id: string;
  name: string;
  version: string;
  url: string;
  license: string;
  licenseUrl?: string;
  attribution: string;
  notes?: string;
  usageLicense?: string;
  usageLicenseUrl?: string;
  usageAttribution?: string;
  usageLicenseNotes?: string;
}

export interface ResolverInfo {
  browserslist: string;
  baselineBrowserMapping: string;
  caniuseLite: string;
  webFeatures: string;
  browserCompatData: string;
}

export interface EngineInfo {
  engine: string;
  engineVersion: string;
}

export interface BrowserRelease {
  version: string;
  releaseDate?: string;
  engine?: string;
  engineVersion?: string;
  status?: string;
}

export interface FeatureBaseline {
  status: "widely" | "newly" | "limited";
  lowDate?: string;
  highDate?: string;
}

export interface FeatureRecord {
  /** Stable public feature key. Defaults to the current web-features ID. */
  id: string;
  webFeaturesId: string;
  name: string;
  description: string;
  /** MDN Web Docs page for the feature, or an MDN search URL when no page is linked. */
  mdnUrl?: string;
  spec: string[];
  baseline: FeatureBaseline;
  /** First fully-supporting version per Baseline core browser. Missing key = not supported. */
  support: Partial<Record<SupportBrowser, string>>;
  compatFeatures: string[];
  caniuse?: string[];
  group?: string[];
  snapshot?: string[];
  discouraged?: boolean;
}

export interface FeatureAlias {
  kind: "moved" | "split";
  targets: string[];
}

export interface UsageRegion {
  devices: Record<string, Record<string, Record<string, number>>>;
}

export interface SnapshotStats {
  featureCount: number;
  aliasCount: number;
  regionCount: number;
  usageCells: number;
  usageTotalGlobalPct: number;
  rumDate?: string;
  rumCountryCount?: number;
  rumUnmappedSharePct?: number;
  deviceSliceCount?: number;
}

export interface Snapshot {
  schemaVersion: number;
  features: Record<string, FeatureRecord>;
  aliases: Record<string, FeatureAlias>;
  usage: { regions: Record<string, UsageRegion> };
  /** Engine equivalents for downstream browsers, keyed by baseline-browser-mapping browser name. */
  engines: Record<string, Record<string, EngineInfo>>;
  browserReleases: Record<string, BrowserRelease[]>;
  sources: SourceInfo[];
  resolver: ResolverInfo;
  stats: SnapshotStats;
}

export type Cadence = "instant" | "weekly";

export interface Watch {
  q: string;
  minCoverage?: number;
  region: string;
  device: string;
  features: string[];
  browsers: SupportBrowser[];
  cadence: Cadence;
  format: FeedFormat;
}

export interface FieldError {
  field: string;
  message: string;
}

export interface ResolvedTarget {
  agent: string;
  version: string;
}

export type WatchParseResult =
  | { ok: true; watch: Watch; errors: [] }
  | { ok: false; errors: FieldError[] };

export type DeriveResult =
  | {
      ok: true;
      events: ChangeEvent[];
      criteriaHash: string;
      resolvedFeatureIds: string[];
      errors: [];
    }
  | { ok: false; errors: FieldError[] };

export type BlockReason = "below-min-version" | "not-supported" | "no-data";

export interface BlockingRuntime {
  agent: string;
  versions: string[];
  /** Share of the selected audience currently on these blocking versions. */
  sharePct: number;
  reason: BlockReason;
  requiredVersion?: string;
  /** Compatibility browser whose support threshold was used (for engine-mapped agents). */
  via?: SupportBrowser;
}

export interface TargetEvaluation {
  targets: ResolvedTarget[];
  targetCoveragePct: number;
  minCoverage?: number;
  region: string;
  device: string;
  totalUsagePct: number;
  unattributedSharePct: number;
  criteriaHash: string;
}

export interface FeatureEvaluation extends TargetEvaluation {
  featureId: string;
  name: string;
  ready: boolean;
  nativeCoveragePct: number;
  blockers: BlockingRuntime[];
}

export type ChangeEventType = "ready" | "unblocked";

export interface ChangeEvent {
  id: string;
  type: ChangeEventType;
  featureId: string;
  featureName: string;
  snapshotId: string;
  publishedAt: string;
  title: string;
  summary: string;
  tags: string[];
  browser?: SupportBrowser;
  supportVersion?: string;
  data: Record<string, unknown>;
}
