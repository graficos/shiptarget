import { mkdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { createSnapshotEnvelope } from "@graficos/herald";
import { compileSnapshot } from "../packages/core/src/compile.ts";
import {
  SNAPSHOT_SCHEMA_VERSION,
  type FeatureRecord,
  type Snapshot,
  type SupportBrowser,
} from "../packages/core/src/types.ts";

const DAY_MS = 24 * 60 * 60 * 1000;
const DEMO_FEATURES = ["subgrid", "anchor-positioning", "has"] as const;

function option(name: string): string | undefined {
  const index = process.argv.indexOf(`--${name}`);
  return index === -1 ? undefined : process.argv[index + 1];
}

function withoutSupport(feature: FeatureRecord, browsers: SupportBrowser[]): FeatureRecord {
  const support = { ...feature.support };
  for (const browser of browsers) delete support[browser];
  return { ...feature, support };
}

function demoSnapshot(base: Snapshot, unready: readonly string[]): Snapshot {
  const features = { ...base.features };
  for (const id of unready) {
    const feature = features[id];
    if (!feature) throw new Error(`Demo feature missing from snapshot: ${id}`);
    features[id] = withoutSupport(feature, ["safari", "safari_ios", "firefox", "firefox_android"]);
  }
  return { ...base, features };
}

const latestAt = new Date(option("published-at") ?? new Date().toISOString());
if (Number.isNaN(latestAt.getTime())) {
  console.error("--published-at must be an ISO date");
  process.exit(1);
}
const outDir = resolve(process.cwd(), option("out") ?? "data/demo");
const real = compileSnapshot();

// Synthetic history: real snapshot at the end, earlier states with three known
// features rolled back. Only for local/demo evidence; never publish as real history.
const states: Array<{ at: Date; snapshot: Snapshot; label: string }> = [
  {
    at: new Date(latestAt.getTime() - 10 * DAY_MS),
    snapshot: demoSnapshot(real, DEMO_FEATURES),
    label: "10 days ago",
  },
  {
    at: new Date(latestAt.getTime() - 4 * DAY_MS),
    snapshot: demoSnapshot(real, ["subgrid", "anchor-positioning"]),
    label: "4 days ago",
  },
  { at: latestAt, snapshot: real, label: "latest (real snapshot)" },
];

const files: Array<{ key: string; publishedAt: string; contentHash: string }> = [];
for (const state of states) {
  const envelope = await createSnapshotEnvelope(state.snapshot, {
    schemaVersion: SNAPSHOT_SCHEMA_VERSION,
    publishedAt: state.at.toISOString(),
  });
  const file = join(outDir, envelope.key);
  mkdirSync(join(outDir, "snapshots", `v${SNAPSHOT_SCHEMA_VERSION}`), { recursive: true });
  writeFileSync(file, `${JSON.stringify(envelope)}\n`);
  files.push({
    key: envelope.key,
    publishedAt: envelope.publishedAt,
    contentHash: envelope.contentHash,
  });
  console.log(`${state.label}: ${envelope.key}`);
}

const manifest = {
  demo: true,
  note: "Synthetic history from the real compiled snapshot. The latest snapshot is unmodified; earlier ones roll back support for three features.",
  generatedAt: new Date().toISOString(),
  features: DEMO_FEATURES,
  files,
};
writeFileSync(join(outDir, "manifest.json"), `${JSON.stringify(manifest, null, 2)}\n`);
console.log(`wrote ${files.length} demo snapshots to ${outDir}`);
