import { readinessData } from "../data/readiness.ts";
import type { FeatureDef } from "../data/types.ts";
import { loadSiteCatalog } from "./catalog-data.ts";
import type { SiteCatalog } from "./catalog.ts";

export function inspectorFeaturesFromCatalog(catalog: SiteCatalog): FeatureDef[] {
  const curated = new Map(readinessData.features.map((feature) => [feature.id, feature]));
  const features = catalog.features.map((feature): FeatureDef => {
    const existing = curated.get(feature.id);
    if (existing) return existing;
    const date =
      feature.baseline.status === "widely" ? feature.baseline.highDate : feature.baseline.lowDate;
    return {
      id: feature.id,
      name: feature.name,
      blurb: feature.description,
      mdnUrl: feature.mdnUrl,
      baseline: {
        status: feature.baseline.status,
        ...(date ? { date } : {}),
      },
      support: feature.support,
    };
  });
  const ids = new Set(features.map((feature) => feature.id));
  for (const feature of readinessData.features) {
    if (!ids.has(feature.id)) features.push(feature);
  }
  return features;
}

let featuresPromise: Promise<FeatureDef[]> | null = null;

export function loadInspectorFeatures(): Promise<FeatureDef[]> {
  if (!featuresPromise) {
    featuresPromise = loadSiteCatalog().then(inspectorFeaturesFromCatalog);
    featuresPromise.catch(() => {
      featuresPromise = null;
    });
  }
  return featuresPromise;
}
