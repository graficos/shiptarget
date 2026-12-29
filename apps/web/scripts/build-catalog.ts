/**
 * Builds the versioned site catalog from the live API or, when unavailable,
 * from the pinned data packages. Output is generated and ignored by git.
 */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { compileSnapshot } from "../../../packages/core/src/compile.ts";
import type { FeatureRecord, Snapshot } from "../../../packages/core/src/types.ts";
import { topicForFeature } from "../app/lib/topics.ts";
import {
  mdnSearchUrl,
  type CatalogAlias,
  type CatalogFeature,
  type SiteCatalog,
} from "../app/lib/catalog.ts";

const API_CATALOG = "https://shiptarget.graficos.net/api/catalog";
const HERE = dirname(fileURLToPath(import.meta.url));
const DATA_DIR = resolve(HERE, "../app/data");
const PUBLIC_DIR = resolve(HERE, "../public");
const CATALOG_FILE = resolve(DATA_DIR, "catalog.json");
const PUBLIC_CATALOG_FILE = resolve(PUBLIC_DIR, "catalog.json");
const REDIRECTS_FILE = resolve(DATA_DIR, "redirects.json");
const args = new Set(process.argv.slice(2));

interface CatalogApiResponse {
  snapshot: { hash: string; publishedAt: string };
  features: Array<
    Omit<FeatureRecord, "group" | "compatFeatures" | "webFeaturesId" | "caniuse"> & {
      group?: string[];
    }
  >;
  aliases: Record<string, CatalogAlias>;
}

function toFeature(
  record: FeatureRecord | CatalogApiResponse["features"][number],
  fallbackMdnUrls?: Map<string, string>,
): CatalogFeature {
  const groups = "group" in record && Array.isArray(record.group) ? record.group : [];
  return {
    id: record.id,
    name: record.name,
    description: record.description,
    mdnUrl: record.mdnUrl ?? fallbackMdnUrls?.get(record.id) ?? mdnSearchUrl(record.name),
    baseline: record.baseline,
    support: record.support,
    spec: record.spec ?? [],
    groups,
    topic: topicForFeature({ group: groups, spec: record.spec }),
    ...(record.discouraged ? { discouraged: true } : {}),
  };
}

function localMdnUrls(): Map<string, string> {
  const snapshot: Snapshot = compileSnapshot({});
  return new Map(
    Object.entries(snapshot.features).map(([id, feature]) => [
      id,
      feature.mdnUrl ?? mdnSearchUrl(feature.name),
    ]),
  );
}

async function fromApi(): Promise<SiteCatalog | null> {
  try {
    const response = await fetch(API_CATALOG, { signal: AbortSignal.timeout(4000) });
    if (!response.ok) return null;
    const payload = (await response.json()) as CatalogApiResponse;
    if (
      !payload.snapshot?.hash ||
      !Array.isArray(payload.features) ||
      payload.features.length === 0
    ) {
      return null;
    }
    const fallbackMdnUrls = payload.features.some((feature) => !feature.mdnUrl)
      ? localMdnUrls()
      : undefined;
    return {
      snapshot: {
        hash: payload.snapshot.hash,
        publishedAt: payload.snapshot.publishedAt,
        source: "api",
      },
      features: payload.features.map((feature) => toFeature(feature, fallbackMdnUrls)),
      aliases: payload.aliases ?? {},
    };
  } catch {
    return null;
  }
}

function fromLocal(): SiteCatalog {
  const snapshot: Snapshot = compileSnapshot({});
  const features = Object.values(snapshot.features).map((feature) => toFeature(feature));
  const aliases: Record<string, CatalogAlias> = {};
  for (const [id, alias] of Object.entries(snapshot.aliases)) {
    aliases[id] = { kind: alias.kind, targets: alias.targets };
  }
  const hash = createHash("sha256")
    .update(JSON.stringify({ features: snapshot.features, aliases: snapshot.aliases }))
    .digest("hex")
    .slice(0, 16);
  let publishedAt = new Date().toISOString();
  try {
    const readiness = JSON.parse(readFileSync(resolve(DATA_DIR, "readiness.json"), "utf8")) as {
      meta?: { publishedAt?: string };
    };
    if (readiness.meta?.publishedAt) publishedAt = readiness.meta.publishedAt;
  } catch {
    // Keep the build time when the sample readiness data is absent.
  }
  return { snapshot: { hash, publishedAt, source: "local" }, features, aliases };
}

function validate(catalog: SiteCatalog): void {
  const ids = new Set<string>();
  for (const feature of catalog.features) {
    if (ids.has(feature.id)) throw new Error(`Duplicate feature ID: ${feature.id}`);
    ids.add(feature.id);
    if (!feature.name || !feature.description) {
      throw new Error(`Feature ${feature.id} is missing a name or description`);
    }
  }
  for (const [alias, entry] of Object.entries(catalog.aliases)) {
    if (ids.has(alias)) throw new Error(`Alias ${alias} collides with a feature ID`);
    for (const target of entry.targets) {
      if (!ids.has(target)) throw new Error(`Alias ${alias} points to unknown feature ${target}`);
    }
  }
}

const catalog = args.has("--force-local")
  ? null
  : args.has("--if-missing") && existsSync(CATALOG_FILE)
    ? null
    : await fromApi();
const result = catalog ?? fromLocal();
validate(result);

const redirects: Record<string, string> = {};
for (const [alias, entry] of Object.entries(result.aliases)) {
  if (entry.kind === "moved" && entry.targets.length === 1) redirects[alias] = entry.targets[0]!;
}

mkdirSync(DATA_DIR, { recursive: true });
mkdirSync(PUBLIC_DIR, { recursive: true });
const serialized = `${JSON.stringify(result)}\n`;
writeFileSync(CATALOG_FILE, serialized);
writeFileSync(PUBLIC_CATALOG_FILE, serialized);
writeFileSync(REDIRECTS_FILE, `${JSON.stringify(redirects, null, 2)}\n`);

console.log(
  `Catalog ${result.snapshot.hash.slice(0, 12)} (${result.snapshot.source}): ${result.features.length} features, ${Object.keys(result.aliases).length} aliases`,
);
