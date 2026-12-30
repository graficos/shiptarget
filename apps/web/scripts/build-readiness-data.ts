/**
 * Regenerates src/data/readiness.json for the homepage demo.
 * Reads the live hybrid usage slices + metadata from shiptarget.graficos.net and
 * resolves the three preset targets with the pinned core engine packages.
 *
 * Usage: node apps/web/scripts/build-readiness-data.ts [--usage <saved-json>] [--meta <saved-json>]
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { compileSnapshot } from "../../../packages/core/src/compile.ts";
import { mdnSearchUrl } from "../app/lib/catalog.ts";
import { evaluateFeature } from "../../../packages/core/src/evaluate.ts";
import { resolveTargets } from "../../../packages/core/src/policy.ts";
import type { Snapshot, Watch } from "../../../packages/core/src/types.ts";

interface MetaResponse {
  snapshot: { publishedAt: string };
  stats: {
    rumDate?: string;
    featureCount: number;
    regionCount: number;
    usageCells: number;
    usageTotalGlobalPct: number;
  };
  resolver: Snapshot["resolver"];
}

interface UsageResponse {
  usage: Snapshot["usage"];
}

const HERE = dirname(fileURLToPath(import.meta.url));
const API_ORIGIN = "https://shiptarget.graficos.net";
const CURATED: Array<[string, string]> = [
  ["has", "Style a parent based on what's inside it."],
  ["container-queries", "Let a component respond to its own container's size."],
  ["subgrid", "Let a nested grid line up with its parent's tracks."],
  ["dialog", "Native modal and non-modal dialogs, no library needed."],
  ["color-mix", "Mix two colors right in CSS."],
  ["nesting", "Write nested selectors in plain CSS."],
  ["view-transitions", "Animate between page states with one API."],
  ["popover", "Top-layer overlays with light-dismiss and no positioning library."],
  ["anchor-positioning", "Pin a tooltip or menu to another element in CSS."],
  ["scope", "Keep component styles scoped without a naming convention."],
  ["scroll-driven-animations", "Tie animation progress to scroll position."],
  ["field-sizing", "Let form fields grow to fit what's typed."],
];
const QUERIES = [
  {
    id: "widely",
    q: "baseline widely available",
    short: "Widely available",
    hint: "The broad safety net: every core browser that has had a feature for 30 months.",
  },
  {
    id: "newly",
    q: "baseline newly available",
    short: "Newly available",
    hint: "Only the newest core browser versions. This gives a much smaller target audience coverage.",
  },
  {
    id: "2025",
    q: "baseline 2025",
    short: "2025 baseline",
    hint: "Core browser versions that reached Baseline during 2025.",
  },
];
const REGIONS = [
  { id: "global", label: "Global" },
  { id: "US", label: "United States" },
  { id: "DE", label: "Germany" },
  { id: "JP", label: "Japan" },
];
const DEVICES = [
  { id: "all", label: "All devices" },
  { id: "mobile", label: "Mobile" },
  { id: "desktop", label: "Desktop" },
];

function option(name: string): string | undefined {
  const index = process.argv.indexOf(`--${name}`);
  return index === -1 ? undefined : process.argv[index + 1];
}

async function loadJson<T>(path: string | undefined, url: string): Promise<T> {
  if (path) return JSON.parse(readFileSync(resolve(path), "utf8")) as T;
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url} returned ${response.status}`);
  return (await response.json()) as T;
}

const meta = await loadJson<MetaResponse>(option("meta"), `${API_ORIGIN}/api/meta`);
const usage = await loadJson<UsageResponse>(option("usage"), `${API_ORIGIN}/api/usage`);
const snapshot = compileSnapshot({});
const liveRegions = usage.usage.regions;

const queries = QUERIES.map((query) => {
  const resolved = resolveTargets(query.q);
  if (!resolved.ok)
    throw new Error(`Could not resolve ${query.q}: ${JSON.stringify(resolved.errors)}`);
  return { ...query, targets: resolved.targets };
});

const features = CURATED.map(([id, blurb]) => {
  const feature = snapshot.features[id];
  if (!feature) throw new Error(`Missing feature ${id}`);
  const baseline = feature.baseline;
  return {
    id,
    name: feature.name,
    blurb,
    mdnUrl: feature.mdnUrl ?? mdnSearchUrl(feature.name),
    baseline: {
      status: baseline.status,
      date: baseline.status === "widely" ? baseline.highDate : baseline.lowDate,
    },
    support: feature.support,
  };
});

const slices: Record<string, unknown> = {};
for (const region of REGIONS) {
  for (const device of DEVICES) {
    const agents = liveRegions[region.id]?.devices?.[device.id];
    if (!agents) throw new Error(`Missing usage slice ${region.id}/${device.id}`);
    slices[`${region.id}/${device.id}`] = agents;
  }
}

const output = {
  meta: {
    publishedAt: meta.snapshot.publishedAt,
    rumDate: meta.stats.rumDate ?? null,
    featureCount: meta.stats.featureCount,
    regionCount: meta.stats.regionCount,
    usageCells: meta.stats.usageCells,
    usageTotalGlobalPct: meta.stats.usageTotalGlobalPct,
    resolver: meta.resolver,
  },
  apiOrigin: API_ORIGIN,
  queries,
  regions: REGIONS,
  devices: DEVICES,
  usage: slices,
  engines: snapshot.engines,
  features,
};

const destination = resolve(HERE, "../app/data/readiness.json");
mkdirSync(dirname(destination), { recursive: true });
writeFileSync(destination, `${JSON.stringify(output)}\n`);
console.log(
  `Wrote ${destination}: ${queries.length} targets, ${features.length} features, ${Object.keys(slices).length} slices, publishedAt=${output.meta.publishedAt}`,
);

// Expected values from the production engine, used by tests/readiness.test.ts.
const liveSnapshot: Snapshot = { ...snapshot, usage: usage.usage };
const expected: Record<string, unknown> = {};
for (const query of queries) {
  for (const region of REGIONS) {
    for (const device of DEVICES) {
      const watch: Watch = {
        q: query.q,
        region: region.id,
        device: device.id,
        features: [],
        browsers: [],
        cadence: "instant",
        format: "json",
      };
      for (const feature of features) {
        const result = evaluateFeature(liveSnapshot, feature.id, watch);
        expected[`${query.id}|${region.id}|${device.id}|${feature.id}`] = {
          ready: result.ready,
          targetCoveragePct: result.targetCoveragePct,
          nativeCoveragePct: result.nativeCoveragePct,
          totalUsagePct: result.totalUsagePct,
          unattributedSharePct: result.unattributedSharePct,
          blockers: result.blockers.map((blocker) => ({
            agent: blocker.agent,
            ...(blocker.requiredVersion ? { requiredVersion: blocker.requiredVersion } : {}),
            reason: blocker.reason,
            sharePct: blocker.sharePct,
            versions: blocker.versions,
          })),
        };
      }
    }
  }
}
const fixture = resolve(HERE, "../tests/fixtures/evaluations.json");
mkdirSync(dirname(fixture), { recursive: true });
writeFileSync(fixture, `${JSON.stringify(expected)}\n`);
console.log(`Wrote ${fixture}: ${Object.keys(expected).length} engine evaluations`);
