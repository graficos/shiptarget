import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { createSnapshotEnvelope } from "@graficos/herald";
import { compileSnapshot } from "../packages/core/src/compile.ts";
import { SNAPSHOT_SCHEMA_VERSION } from "../packages/core/src/types.ts";

function option(name: string): string | undefined {
  const index = process.argv.indexOf(`--${name}`);
  return index === -1 ? undefined : process.argv[index + 1];
}

const publishedAt = option("published-at") ?? new Date().toISOString();
const outDir = resolve(process.cwd(), option("out") ?? "data/out");
const rumFile = option("rum-file") ?? process.env.RUM_USAGE_FILE;

try {
  const startedAt = performance.now();
  const snapshot = compileSnapshot(rumFile ? { rumUsageFile: rumFile } : {});
  const envelope = await createSnapshotEnvelope(snapshot, {
    schemaVersion: SNAPSHOT_SCHEMA_VERSION,
    publishedAt,
  });
  const body = `${JSON.stringify(envelope)}\n`;
  const file = join(outDir, envelope.key);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, body);
  const manifest = {
    schemaVersion: envelope.schemaVersion,
    key: envelope.key,
    contentHash: envelope.contentHash,
    publishedAt: envelope.publishedAt,
    bytes: Buffer.byteLength(body),
    stats: snapshot.stats,
    resolver: snapshot.resolver,
    sources: snapshot.sources,
  };
  writeFileSync(join(outDir, "manifest.json"), `${JSON.stringify(manifest, null, 2)}\n`);
  const elapsed = Math.round(performance.now() - startedAt);
  console.log(`snapshot: ${envelope.key}`);
  console.log(`contentHash: ${envelope.contentHash}`);
  console.log(`publishedAt: ${envelope.publishedAt}`);
  console.log(
    `features=${snapshot.stats.featureCount} aliases=${snapshot.stats.aliasCount} regions=${snapshot.stats.regionCount} usageCells=${snapshot.stats.usageCells} globalUsage=${snapshot.stats.usageTotalGlobalPct}%`,
  );
  console.log(`bytes=${Buffer.byteLength(body)} elapsedMs=${elapsed}`);
  console.log(
    `sources: ${snapshot.sources.map((source) => `${source.id}@${source.version} (${source.license})`).join(", ")}`,
  );
  console.log(`wrote: ${file}`);
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
}
