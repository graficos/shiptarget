import type { SnapshotEnvelope } from "@graficos/herald";
import { createSnapshotEnvelope } from "@graficos/herald";
import { resolveTargets } from "../src/policy.ts";
import {
  SNAPSHOT_SCHEMA_VERSION,
  type FeatureAlias,
  type FeatureRecord,
  type Snapshot,
  type SupportBrowser,
  type Watch,
} from "../src/types.ts";

export function fullSupport(
  overrides: Partial<Record<SupportBrowser, string | undefined>> = {},
): FeatureRecord["support"] {
  const base: Record<SupportBrowser, string> = {
    chrome: "1",
    chrome_android: "1",
    edge: "1",
    firefox: "1",
    firefox_android: "1",
    safari: "1",
    safari_ios: "1",
  };
  const result: Partial<Record<SupportBrowser, string>> = { ...base };
  for (const [browser, version] of Object.entries(overrides) as Array<
    [SupportBrowser, string | undefined]
  >) {
    if (version === undefined) delete result[browser];
    else result[browser] = version;
  }
  return result;
}

export function makeFeature(id: string, overrides: Partial<FeatureRecord> = {}): FeatureRecord {
  return {
    id,
    webFeaturesId: id,
    name: id.charAt(0).toUpperCase() + id.slice(1),
    description: `${id} feature`,
    spec: [],
    baseline: { status: "widely" },
    support: fullSupport(),
    compatFeatures: [],
    ...overrides,
  };
}

export function makeSnapshot(input: {
  features: FeatureRecord[];
  aliases?: Record<string, FeatureAlias>;
  usage?: Snapshot["usage"];
  engines?: Snapshot["engines"];
}): Snapshot {
  const features = Object.fromEntries(input.features.map((feature) => [feature.id, feature]));
  const usage = input.usage ?? {
    regions: { global: { devices: { all: { chrome: { "100": 100 } } } } },
  };
  let usageCells = 0;
  for (const region of Object.values(usage.regions)) {
    for (const agents of Object.values(region.devices)) {
      for (const versions of Object.values(agents)) usageCells += Object.keys(versions).length;
    }
  }
  return {
    schemaVersion: SNAPSHOT_SCHEMA_VERSION,
    features,
    aliases: input.aliases ?? {},
    usage,
    engines: input.engines ?? {},
    browserReleases: {},
    sources: [
      {
        id: "fixture",
        name: "Fixture",
        version: "1",
        url: "https://example.test",
        license: "CC0-1.0",
        attribution: "Fixture data",
      },
    ],
    resolver: {
      browserslist: "fixture",
      baselineBrowserMapping: "fixture",
      caniuseLite: "fixture",
      webFeatures: "fixture",
      browserCompatData: "fixture",
    },
    stats: {
      featureCount: input.features.length,
      aliasCount: Object.keys(input.aliases ?? {}).length,
      regionCount: Object.keys(usage.regions).length,
      usageCells,
      usageTotalGlobalPct: 100,
    },
  };
}

export async function envelope(
  snapshot: Snapshot,
  publishedAt: string,
): Promise<SnapshotEnvelope<Snapshot>> {
  return createSnapshotEnvelope(snapshot, { schemaVersion: SNAPSHOT_SCHEMA_VERSION, publishedAt });
}

/** Targets and usage for the real "baseline newly available" query. */
export function baselineFixture(): {
  targets: Record<string, string>;
  usage: Snapshot["usage"];
  readySupport: FeatureRecord["support"];
  blockedSupport: FeatureRecord["support"];
} {
  const resolved = resolveTargets("baseline newly available");
  if (!resolved.ok) throw new Error("baseline newly available did not resolve");
  const targets = Object.fromEntries(
    resolved.targets.map((target) => [target.agent, target.version]),
  );
  const agents: Record<string, Record<string, number>> = {
    chrome: { [targets.chrome!]: 40 },
    and_chr: { [targets.and_chr!]: 5 },
    edge: { [targets.edge!]: 5 },
    firefox: { [targets.firefox!]: 10 },
    and_ff: { [targets.and_ff!]: 1 },
    safari: { [targets.safari!]: 25, "1": 4 },
    ios_saf: { [targets.ios_saf!]: 10 },
  };
  return {
    targets,
    usage: { regions: { global: { devices: { all: agents } } } },
    readySupport: fullSupport({
      safari: targets.safari!,
      safari_ios: targets.ios_saf!,
    }),
    blockedSupport: fullSupport({
      safari: undefined,
      safari_ios: undefined,
    }),
  };
}

export function makeWatch(overrides: Partial<Watch> = {}): Watch {
  return {
    q: "baseline newly available",
    region: "global",
    device: "all",
    features: [],
    browsers: [],
    cadence: "instant",
    format: "json",
    ...overrides,
  };
}
