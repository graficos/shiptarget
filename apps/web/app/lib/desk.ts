import { computed, reactive, shallowRef, watch } from "vue";
import { readinessData } from "../data/readiness.ts";
import type { FeatureDef, QueryDef } from "../data/types.ts";
import {
  evaluateReadiness,
  usageFor,
  type Cadence,
  type Evaluation,
  type FeedFormat,
  type SupportBrowser,
  type WatchState,
} from "./readiness.ts";

export type FeatureFilter = "all" | "ready" | "fallback";

const defaults = {
  queryId: "widely",
  featureId: "",
  region: "global",
  device: "all",
  minCoverage: 0,
  filter: "all" as FeatureFilter,
  browser: "" as "" | SupportBrowser,
  cadence: "weekly" as Cadence,
  format: "atom" as FeedFormat,
};

/** Single source of truth shared by the readiness desk, feed composer and math sheet. */
export const desk = reactive({ ...defaults });

/** Starts with the curated features and expands once the full catalog is loaded. */
export const deskFeatures = shallowRef<FeatureDef[]>(readinessData.features);

export function setDeskFeatures(features: FeatureDef[]): void {
  deskFeatures.value = features;
  cachedEvaluationKey = "";
}

export const currentQuery = computed<QueryDef>(
  () =>
    readinessData.queries.find((entry) => entry.id === desk.queryId) ?? readinessData.queries[0]!,
);

export const currentFeature = computed<FeatureDef | undefined>(() =>
  deskFeatures.value.find((entry) => entry.id === desk.featureId),
);

export const currentRegion = computed(
  () =>
    readinessData.regions.find((entry) => entry.id === desk.region) ?? readinessData.regions[0]!,
);

export const currentDevice = computed(
  () =>
    readinessData.devices.find((entry) => entry.id === desk.device) ?? readinessData.devices[0]!,
);

export const currentUsage = computed(() => usageFor(readinessData, desk.region, desk.device));

export const minCoverageValue = computed<number | undefined>(() =>
  desk.minCoverage > 0 ? desk.minCoverage : undefined,
);

let cachedEvaluationKey = "";
const evaluationCache = new Map<string, Evaluation>();

export function evaluationFor(feature: FeatureDef): Evaluation {
  const query = currentQuery.value;
  const usage = currentUsage.value;
  const minCoverage = minCoverageValue.value;
  const key = `${query.id}|${desk.region}|${desk.device}|${minCoverage ?? ""}`;
  if (key !== cachedEvaluationKey) {
    cachedEvaluationKey = key;
    evaluationCache.clear();
  }
  let result = evaluationCache.get(feature.id);
  if (!result) {
    result = evaluateReadiness(feature, query, usage, readinessData.engines, minCoverage);
    evaluationCache.set(feature.id, result);
  }
  return result;
}

export const evaluation = computed<Evaluation | undefined>(() => {
  const feature = currentFeature.value;
  return feature ? evaluationFor(feature) : undefined;
});

export const readyCount = computed(() => {
  let count = 0;
  for (const feature of deskFeatures.value) {
    if (evaluationFor(feature).ready) count += 1;
  }
  return count;
});

export const fallbackCount = computed(() => deskFeatures.value.length - readyCount.value);

export const visibleFeatures = computed<FeatureDef[]>(() => {
  if (desk.filter === "all") return deskFeatures.value;
  return deskFeatures.value.filter((feature) => {
    const result = evaluationFor(feature);
    return desk.filter === "ready" ? result.ready : !result.ready;
  });
});

export function setFilter(filter: FeatureFilter): void {
  desk.filter = filter;
  const visible = visibleFeatures.value;
  if (
    desk.featureId &&
    visible.length > 0 &&
    !visible.some((feature) => feature.id === desk.featureId)
  ) {
    desk.featureId = visible[0]!.id;
  }
}

watch([visibleFeatures, () => desk.filter], ([visible, filter]) => {
  if (filter === "all") return;
  const count = filter === "ready" ? readyCount.value : fallbackCount.value;
  if (count === 0) {
    desk.filter = "all";
    return;
  }
  if (
    desk.featureId &&
    visible.length > 0 &&
    !visible.some((feature) => feature.id === desk.featureId)
  ) {
    desk.featureId = visible[0]!.id;
  }
});

export const watchState = computed<WatchState>(() => ({
  queryId: desk.queryId,
  featureId: desk.featureId,
  region: desk.region,
  device: desk.device,
  minCoverage: desk.minCoverage,
  browser: desk.browser,
  cadence: desk.cadence,
  format: desk.format,
}));
