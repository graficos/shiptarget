import { existsSync, readdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { getAllVersions } from "baseline-browser-mapping";
import {
  SUPPORT_BROWSERS,
  SNAPSHOT_SCHEMA_VERSION,
  type BrowserRelease,
  type EngineInfo,
  type FeatureAlias,
  type FeatureBaseline,
  type FeatureRecord,
  type ResolverInfo,
  type Snapshot,
  type SourceInfo,
  type SupportBrowser,
} from "./types.ts";
import { mergeRumUsage, parseRumUsage, type RumMergeResult } from "./rum.ts";
import { roundPct, normalizeVersion } from "./versions.ts";

const require = createRequire(import.meta.url);

const RELEASE_BROWSERS = [
  "chrome",
  "chrome_android",
  "edge",
  "firefox",
  "firefox_android",
  "safari",
  "safari_ios",
  "opera",
  "opera_android",
  "samsunginternet_android",
  "webview_android",
] as const;

const ENGINE_BROWSERS = [
  "opera",
  "opera_android",
  "samsunginternet_android",
  "webview_android",
] as const;

function fail(message: string): never {
  throw new Error(`Snapshot compile failed: ${message}`);
}

function resolvePackageEntry(name: string): string {
  try {
    return require.resolve(name);
  } catch {
    return fileURLToPath(import.meta.resolve(name));
  }
}

function packageDir(name: string): { dir: string; json: Record<string, unknown> } {
  let current = dirname(resolvePackageEntry(name));
  for (let depth = 0; depth < 8; depth++) {
    const candidate = join(current, "package.json");
    if (existsSync(candidate)) {
      const json = JSON.parse(readFileSync(candidate, "utf8")) as Record<string, unknown>;
      if (json.name === name) return { dir: current, json };
    }
    const parent = dirname(current);
    if (parent === current) break;
    current = parent;
  }
  return fail(`could not locate package.json for ${name}`);
}

function readJson(path: string, label: string): Record<string, unknown> {
  let value: unknown;
  try {
    value = JSON.parse(readFileSync(path, "utf8"));
  } catch (error) {
    fail(`${label} is not valid JSON: ${error instanceof Error ? error.message : String(error)}`);
  }
  if (!value || typeof value !== "object" || Array.isArray(value))
    fail(`${label} must be an object`);
  return value as Record<string, unknown>;
}

function asStringArray(value: unknown, label: string): string[] {
  if (value === undefined) return [];
  if (typeof value === "string") return [value];
  if (Array.isArray(value) && value.every((entry) => typeof entry === "string")) return [...value];
  return fail(`${label} must be a string or string array`);
}

function objectAt(value: unknown, label: string): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value))
    fail(`${label} must be an object`);
  return value as Record<string, unknown>;
}

interface WebFeaturesData {
  features: Record<string, Record<string, unknown>>;
}

interface BcdData {
  browsers: Record<string, { releases?: Record<string, Record<string, unknown>> }>;
  [key: string]: unknown;
}

interface CaniuseLite {
  agents: Record<string, { usage_global: Record<string, number> }>;
  region: (packed: unknown) => Record<string, Record<string, number | null>>;
}

interface BaselineVersion {
  browser: string;
  version: string;
  engine?: string;
  engine_version?: string;
}

function compatFor(bcd: BcdData, key: string): Record<string, unknown> | undefined {
  let current: unknown = bcd;
  for (const part of key.split(".")) {
    if (!current || typeof current !== "object") return undefined;
    current = (current as Record<string, unknown>)[part];
  }
  const compat = (current as { __compat?: unknown } | undefined)?.__compat;
  return compat && typeof compat === "object" ? (compat as Record<string, unknown>) : undefined;
}

function mdnTokens(value: string): string[] {
  return value
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean)
    .map((token) => token.replace(/s$/, ""));
}

function mdnUrlForFeature(id: string, compatFeatures: string[], bcd: BcdData): string | undefined {
  const normalizedId = id.toLowerCase().replace(/[^a-z0-9]/g, "");
  const singularId = normalizedId.replace(/s$/, "");
  const idTokens = new Set(mdnTokens(id));
  let best:
    | { url: string; score: number; fragment: boolean; depth: number; key: string }
    | undefined;

  for (const key of compatFeatures) {
    const url = compatFor(bcd, key)?.mdn_url;
    if (typeof url !== "string") continue;
    const parts = key.split(".");
    const leaf = parts[parts.length - 1]!;
    const leafNormalized = leaf.toLowerCase().replace(/[^a-z0-9]/g, "");
    const tokens = [...new Set(mdnTokens(leaf))];
    const overlap = tokens.filter((token) => idTokens.has(token)).length;
    const extra = tokens.length - overlap;
    const exact = leafNormalized === normalizedId || leafNormalized === singularId;
    // Prefer the feature's own page over member pages and deep subkeys.
    const score = exact ? 1000 : overlap * 10 - extra * 5 - (parts.length - 2) * 3;
    const fragment = url.includes("#");
    const depth = url.split("#")[0]!.split("/").length;
    if (
      !best ||
      score > best.score ||
      (score === best.score &&
        (fragment !== best.fragment
          ? !fragment
          : depth !== best.depth
            ? depth < best.depth
            : key < best.key))
    ) {
      best = { url, score, fragment, depth, key };
    }
  }
  return best?.url;
}

function mdnSearchUrl(name: string): string {
  return `https://developer.mozilla.org/en-US/search?q=${encodeURIComponent(name)}`;
}

function compileFeatures(
  data: WebFeaturesData,
  bcd: BcdData,
): {
  features: Record<string, FeatureRecord>;
  aliases: Record<string, FeatureAlias>;
} {
  const features: Record<string, FeatureRecord> = {};
  const aliases: Record<string, FeatureAlias> = {};

  for (const [id, raw] of Object.entries(data.features)) {
    const kind = raw.kind;
    if (kind === "moved") {
      if (typeof raw.redirect_target !== "string")
        fail(`moved feature ${id} has no redirect_target`);
      aliases[id] = { kind: "moved", targets: [raw.redirect_target] };
      continue;
    }
    if (kind === "split") {
      const targets = asStringArray(raw.redirect_targets, `${id}.redirect_targets`);
      if (targets.length < 2) fail(`split feature ${id} needs at least two redirect_targets`);
      aliases[id] = { kind: "split", targets };
      continue;
    }
    if (kind !== "feature") fail(`feature ${id} has unsupported kind: ${String(kind)}`);

    const status = objectAt(raw.status, `${id}.status`);
    const rawSupport = objectAt(status.support, `${id}.status.support`);
    const support: Partial<Record<SupportBrowser, string>> = {};
    for (const browser of SUPPORT_BROWSERS) {
      const version = rawSupport[browser];
      if (typeof version === "string" && version.trim() !== "") support[browser] = version;
    }
    const baselineStatus = status.baseline;
    const baseline: FeatureBaseline =
      baselineStatus === "high"
        ? {
            status: "widely",
            ...(typeof status.baseline_low_date === "string"
              ? { lowDate: status.baseline_low_date }
              : {}),
            ...(typeof status.baseline_high_date === "string"
              ? { highDate: status.baseline_high_date }
              : {}),
          }
        : baselineStatus === "low"
          ? {
              status: "newly",
              ...(typeof status.baseline_low_date === "string"
                ? { lowDate: status.baseline_low_date }
                : {}),
            }
          : { status: "limited" };
    if (typeof raw.name !== "string" || raw.name.trim() === "") fail(`feature ${id} has no name`);
    const compatFeatures = asStringArray(raw.compat_features, `${id}.compat_features`);
    features[id] = {
      id,
      webFeaturesId: id,
      name: raw.name,
      description: typeof raw.description === "string" ? raw.description : "",
      mdnUrl: mdnUrlForFeature(id, compatFeatures, bcd) ?? mdnSearchUrl(raw.name),
      spec: asStringArray(raw.spec, `${id}.spec`),
      baseline,
      support,
      compatFeatures,
      ...(Array.isArray(raw.caniuse) || typeof raw.caniuse === "string"
        ? { caniuse: asStringArray(raw.caniuse, `${id}.caniuse`) }
        : {}),
      ...(raw.group === undefined ? {} : { group: asStringArray(raw.group, `${id}.group`) }),
      ...(raw.snapshot === undefined
        ? {}
        : { snapshot: asStringArray(raw.snapshot, `${id}.snapshot`) }),
      ...(raw.discouraged === undefined ? {} : { discouraged: true }),
    };
  }

  for (const [id, alias] of Object.entries(aliases)) {
    for (const target of alias.targets) {
      if (!features[target]) fail(`alias ${id} points to missing feature ${target}`);
    }
  }
  if (Object.keys(features).length === 0) fail("web-features returned no features");
  return { features, aliases };
}

function compileReleases(bcd: BcdData): Record<string, BrowserRelease[]> {
  const releases: Record<string, BrowserRelease[]> = {};
  for (const browser of RELEASE_BROWSERS) {
    const rawReleases = bcd.browsers[browser]?.releases;
    if (!rawReleases) fail(`BCD is missing releases for ${browser}`);
    releases[browser] = Object.entries(rawReleases)
      .map(([version, release]) => ({
        version,
        ...(typeof release.release_date === "string" ? { releaseDate: release.release_date } : {}),
        ...(typeof release.engine === "string" ? { engine: release.engine } : {}),
        ...(typeof release.engine_version === "string"
          ? { engineVersion: release.engine_version }
          : {}),
        ...(typeof release.status === "string" ? { status: release.status } : {}),
      }))
      .sort((left, right) => (left.releaseDate ?? "").localeCompare(right.releaseDate ?? ""));
  }
  return releases;
}

function compileEngines(): Record<string, Record<string, EngineInfo>> {
  const versions = getAllVersions({
    includeDownstreamBrowsers: true,
  }) as unknown as BaselineVersion[];
  const engines: Record<string, Record<string, EngineInfo>> = {};
  for (const browser of ENGINE_BROWSERS) engines[browser] = {};
  for (const entry of versions) {
    if (!ENGINE_BROWSERS.includes(entry.browser as (typeof ENGINE_BROWSERS)[number])) continue;
    if (!entry.engine || !entry.engine_version) continue;
    engines[entry.browser]![normalizeVersion(entry.version)] = {
      engine: entry.engine,
      engineVersion: String(entry.engine_version),
    };
  }
  for (const browser of ENGINE_BROWSERS) {
    if (Object.keys(engines[browser]!).length === 0)
      fail(`no engine versions found for ${browser}`);
  }
  return engines;
}

function compactUsage(
  source: Record<string, Record<string, number | null>>,
): Record<string, Record<string, number>> {
  const result: Record<string, Record<string, number>> = {};
  for (const [agent, versions] of Object.entries(source)) {
    const clean: Record<string, number> = {};
    for (const [rawVersion, rawShare] of Object.entries(versions)) {
      if (typeof rawShare !== "number" || !Number.isFinite(rawShare) || rawShare <= 0) continue;
      const version = normalizeVersion(rawVersion);
      const share = Math.round((clean[version] ?? 0) * 1e5 + rawShare * 1e5) / 1e5;
      if (share > 0) clean[version] = share;
    }
    if (Object.keys(clean).length > 0) result[agent] = clean;
  }
  return result;
}

function compileUsage(caniuse: CaniuseLite, caniuseDir: string): Snapshot["usage"] {
  const globalAgents: Record<string, Record<string, number | null>> = {};
  for (const [agent, data] of Object.entries(caniuse.agents)) {
    globalAgents[agent] = data.usage_global;
  }
  const regions: Snapshot["usage"]["regions"] = {
    global: { devices: { all: compactUsage(globalAgents) } },
  };

  const regionsDir = join(caniuseDir, "data", "regions");
  const files = readdirSync(regionsDir)
    .filter((file) => file.endsWith(".js"))
    .sort();
  if (files.length < 200) fail(`expected at least 200 caniuse regions, found ${files.length}`);
  for (const file of files) {
    const key = basename(file, ".js");
    const packed = require(join(regionsDir, file)) as unknown;
    const unpacked = caniuse.region(packed);
    const agents = compactUsage(unpacked);
    if (Object.keys(agents).length > 0) regions[key] = { devices: { all: agents } };
  }
  return { regions };
}

function usageCellCount(usage: Snapshot["usage"]): number {
  let cells = 0;
  for (const region of Object.values(usage.regions)) {
    for (const agents of Object.values(region.devices)) {
      for (const versions of Object.values(agents)) cells += Object.keys(versions).length;
    }
  }
  return cells;
}

function globalUsageTotal(usage: Snapshot["usage"]): number {
  let total = 0;
  for (const versions of Object.values(usage.regions.global!.devices.all!)) {
    for (const share of Object.values(versions)) total += share;
  }
  return total;
}

export interface CompileSnapshotOptions {
  rumUsageFile?: string;
}

const CANIUSE_USAGE_NOTES =
  "Usage shares for all slices are derived from Statcounter Global Stats via caniuse and adapted for ShipTarget: version keys normalized, null and zero shares removed, region files unpacked into compact maps, shares rounded to 5 decimal places, agent names kept as published. RUM Archive device slices are merged separately in regions[global+top].devices.mobile/desktop/tablet; no slice mixes sources. The combined adapted usage dataset is published at /api/usage under CC-BY-SA-4.0; CC-BY-SA-3.0 source terms apply to the caniuse-derived portion and CC-BY-SA-4.0 terms apply to the combined dataset.";

const COMBINED_USAGE_ATTRIBUTION =
  "Statcounter Global Stats (https://gs.statcounter.com/), caniuse.com (https://caniuse.com/), RUM Archive (https://rumarchive.com/) and Cloudflare RUM / Cloudflare BEACON (https://developers.cloudflare.com/web-analytics/)";

const COMBINED_LICENSE_NOTES =
  "The combined adapted usage dataset is published under CC-BY-SA-4.0. CC-BY-SA-3.0 source terms apply to the caniuse-lite/Statcounter-derived all slices; CC-BY-SA-4.0 source terms apply to the RUM Archive device slices and the combined dataset.";

const RUM_USAGE_CHANGES =
  "Device slices (mobile, desktop, tablet) for global and top 50 countries are aggregated from Cloudflare BEACON page-load rows: beacons summed by country, device, user-agent family and version; shares = mapped agent/version beacons / all beacons in the region+device slice * 100 (unmapped families and versions remain unattributed, no renormalisation); user-agent families mapped to caniuse-compatible agents with version keys normalized; shares rounded to 5 decimal places; top 50 countries by beacons restricted to caniuse region keys; no source mixing. Published at /api/usage under CC-BY-SA-4.0.";

/**
 * Compile the installed upstream data packages into one deterministic snapshot payload.
 * Node-only: runs in sync jobs, never in the Worker.
 */
export function compileSnapshot(options: CompileSnapshotOptions = {}): Snapshot {
  const webFeaturesPkg = packageDir("web-features");
  const bcdPkg = packageDir("@mdn/browser-compat-data");
  const caniusePkg = packageDir("caniuse-lite");
  const baselinePkg = packageDir("baseline-browser-mapping");

  const webFeatures = readJson(
    join(webFeaturesPkg.dir, "data.json"),
    "web-features data.json",
  ) as unknown as WebFeaturesData;
  const bcd = readJson(
    join(bcdPkg.dir, "data.json"),
    "browser-compat-data data.json",
  ) as unknown as BcdData;
  const caniuse = require(caniusePkg.dir) as CaniuseLite;
  if (!caniuse || typeof caniuse !== "object" || typeof caniuse.region !== "function") {
    fail("caniuse-lite did not expose its expected API");
  }
  if (!webFeatures || typeof webFeatures !== "object" || !webFeatures.features)
    fail("web-features data.json has no features");
  if (!bcd || typeof bcd !== "object" || !bcd.browsers) fail("BCD data.json has no browsers");

  const { features, aliases } = compileFeatures(webFeatures, bcd);
  const releases = compileReleases(bcd);
  const engines = compileEngines();
  let usage = compileUsage(caniuse, caniusePkg.dir);
  const totalGlobal = globalUsageTotal(usage);
  if (!(totalGlobal > 50 && totalGlobal <= 101))
    fail(`global usage sums to an implausible ${totalGlobal}%`);

  const rumUsageFile = options.rumUsageFile ?? process.env.RUM_USAGE_FILE?.trim();
  let rumMerge: RumMergeResult | undefined;
  let rumSchemaVersion: string | undefined;
  if (rumUsageFile) {
    const raw = readJson(rumUsageFile, `RUM usage file ${rumUsageFile}`);
    try {
      const contract = parseRumUsage(raw);
      rumSchemaVersion = contract.schemaVersion;
      rumMerge = mergeRumUsage(usage, contract);
    } catch (error) {
      fail(error instanceof Error ? error.message : String(error));
    }
    usage = rumMerge!.usage;
    const topUnmapped = rumMerge!.topUnmappedFamilies
      .slice(0, 5)
      .map((entry) => `${entry.family} ${entry.sharePct}%`)
      .join(", ");
    console.log(
      `rum usage: date=${rumMerge!.stats.rumDate} countries=${rumMerge!.stats.rumCountryCount} slices=${rumMerge!.stats.deviceSliceCount} unmappedGlobal=${rumMerge!.stats.rumUnmappedSharePct}% topUnmapped=${topUnmapped || "none"}`,
    );
  }

  const version = (entry: { json: Record<string, unknown> }) =>
    typeof entry.json.version === "string" ? entry.json.version : "unknown";
  const caniuseSource: SourceInfo = rumMerge
    ? {
        id: "caniuse-lite",
        name: "caniuse-lite",
        version: version(caniusePkg),
        url: "https://github.com/browserslist/caniuse-lite",
        license: "CC-BY-4.0",
        licenseUrl: "https://creativecommons.org/licenses/by/4.0/",
        attribution: "caniuse.com (https://caniuse.com/), Alexis Deveria",
        notes: CANIUSE_USAGE_NOTES,
        usageLicense: "CC-BY-SA-4.0",
        usageLicenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
        usageAttribution: COMBINED_USAGE_ATTRIBUTION,
        usageLicenseNotes: COMBINED_LICENSE_NOTES,
      }
    : {
        id: "caniuse-lite",
        name: "caniuse-lite",
        version: version(caniusePkg),
        url: "https://github.com/browserslist/caniuse-lite",
        license: "CC-BY-4.0",
        licenseUrl: "https://creativecommons.org/licenses/by/4.0/",
        attribution: "caniuse.com (https://caniuse.com/), Alexis Deveria",
        notes:
          "Usage shares are derived from Statcounter Global Stats via caniuse and adapted for ShipTarget: version keys normalized, null and zero shares removed, region files unpacked into compact maps, shares rounded to 5 decimal places, agent names kept as published. The adapted usage dataset is published at /api/usage under CC-BY-SA-3.0.",
        usageLicense: "CC-BY-SA-3.0",
        usageLicenseUrl: "https://creativecommons.org/licenses/by-sa/3.0/",
        usageAttribution:
          "Statcounter Global Stats (https://gs.statcounter.com/) and caniuse.com (https://caniuse.com/)",
      };

  const sources: SourceInfo[] = [
    {
      id: "web-features",
      name: "web-features",
      version: version(webFeaturesPkg),
      url: "https://github.com/web-platform-dx/web-features",
      license: "Apache-2.0",
      licenseUrl: "https://www.apache.org/licenses/LICENSE-2.0",
      attribution:
        "web-features, W3C WebDX Community Group (https://github.com/web-platform-dx/web-features)",
    },
    {
      id: "browser-compat-data",
      name: "MDN browser-compat-data",
      version: version(bcdPkg),
      url: "https://github.com/mdn/browser-compat-data",
      license: "CC0-1.0",
      licenseUrl: "https://creativecommons.org/publicdomain/zero/1.0/",
      attribution: "MDN browser-compat-data contributors",
      notes: "Browser release dates and compatibility keys.",
    },
    caniuseSource,
    ...(rumMerge
      ? [
          {
            id: "rum-archive",
            name: "RUM Archive (Cloudflare BEACON)",
            version: rumMerge.stats.rumDate!,
            url: "https://rumarchive.com/",
            license: "CC-BY-SA-4.0",
            licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
            attribution:
              "RUM Archive (https://rumarchive.com/) and Cloudflare RUM / Cloudflare BEACON (https://developers.cloudflare.com/web-analytics/)",
            notes: `Cloudflare BEACON schema ${rumSchemaVersion ?? "unknown"}. ${RUM_USAGE_CHANGES}`,
            usageLicense: "CC-BY-SA-4.0",
            usageLicenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
            usageAttribution:
              "RUM Archive (https://rumarchive.com/) and Cloudflare RUM / Cloudflare BEACON (https://developers.cloudflare.com/web-analytics/)",
          } satisfies SourceInfo,
        ]
      : []),
    {
      id: "baseline-browser-mapping",
      name: "baseline-browser-mapping",
      version: version(baselinePkg),
      url: "https://github.com/web-platform-dx/baseline-browser-mapping",
      license: "Apache-2.0",
      licenseUrl: "https://www.apache.org/licenses/LICENSE-2.0",
      attribution:
        "baseline-browser-mapping, W3C WebDX Community Group (https://github.com/web-platform-dx/baseline-browser-mapping)",
      notes: "Engine versions for downstream browsers.",
    },
  ];

  const resolver: ResolverInfo = {
    browserslist: version(packageDir("browserslist")),
    baselineBrowserMapping: version(baselinePkg),
    caniuseLite: version(caniusePkg),
    webFeatures: version(webFeaturesPkg),
    browserCompatData: version(bcdPkg),
  };

  return {
    schemaVersion: SNAPSHOT_SCHEMA_VERSION,
    features,
    aliases,
    usage,
    engines,
    browserReleases: releases,
    sources,
    resolver,
    stats: {
      featureCount: Object.keys(features).length,
      aliasCount: Object.keys(aliases).length,
      regionCount: Object.keys(usage.regions).length,
      usageCells: usageCellCount(usage),
      usageTotalGlobalPct: roundPct(totalGlobal),
      ...(rumMerge ? rumMerge.stats : {}),
    },
  };
}
