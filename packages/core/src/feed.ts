import type { SnapshotEnvelope, SnapshotRef } from "@graficos/herald";
import { BROWSER_LABELS } from "./agents.ts";
import {
  evaluatePreparedFeature,
  isFeatureReady,
  prepareEvaluation,
  type PreparedEvaluation,
} from "./evaluate.ts";
import type {
  Cadence,
  ChangeEvent,
  DeriveResult,
  FeatureEvaluation,
  FeatureRecord,
  Snapshot,
  SupportBrowser,
  Watch,
} from "./types.ts";
import { compareVersions, normalizeSupportVersion } from "./versions.ts";

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

function byPublishTime<T extends SnapshotRef>(left: T, right: T): number {
  return (
    Date.parse(left.publishedAt) - Date.parse(right.publishedAt) ||
    left.key.localeCompare(right.key)
  );
}

/** Only the snapshots a feed window needs: the latest two for instant, boundary + trailing week for weekly. */
export function selectFeedRefs(refs: SnapshotRef[], cadence: Cadence): SnapshotRef[] {
  const sorted = [...refs].sort(byPublishTime);
  if (sorted.length <= 1) return sorted;
  const latest = sorted[sorted.length - 1]!;
  if (cadence === "instant") return sorted.slice(-2);
  const windowStart = Date.parse(latest.publishedAt) - WEEK_MS;
  let boundary = 0;
  for (let index = 0; index < sorted.length - 1; index++) {
    if (Date.parse(sorted[index]!.publishedAt) <= windowStart) boundary = index;
  }
  return sorted.slice(boundary);
}

function weeklyBoundary(timeline: SnapshotEnvelope<Snapshot>[]): number {
  const latest = timeline[timeline.length - 1]!;
  const windowStart = Date.parse(latest.publishedAt) - WEEK_MS;
  let boundary = 0;
  for (let index = 0; index < timeline.length - 1; index++) {
    if (Date.parse(timeline[index]!.publishedAt) <= windowStart) boundary = index;
  }
  return boundary;
}

function supportAdded(
  previous: string | undefined,
  current: string | undefined,
): { added: boolean; version?: string } {
  if (current === undefined) return { added: false };
  const currentVersion = normalizeSupportVersion(current);
  if (previous === undefined) return { added: true, version: currentVersion };
  const previousVersion = normalizeSupportVersion(previous);
  return compareVersions(currentVersion, previousVersion) < 0
    ? { added: true, version: currentVersion }
    : { added: false };
}

function blockerText(evaluation: FeatureEvaluation): string {
  if (evaluation.blockers.length === 0) return "none";
  return evaluation.blockers
    .map((blocker) => {
      const requirement =
        blocker.reason === "below-min-version"
          ? `needs ${blocker.via ? `${BROWSER_LABELS[blocker.via]} ` : ""}>= ${blocker.requiredVersion}`
          : blocker.reason === "not-supported"
            ? "not supported"
            : "no compatibility data";
      return `${blocker.agent} (${requirement}; ${blocker.sharePct}% of audience)`;
    })
    .join("; ");
}

function coverageText(evaluation: FeatureEvaluation): string {
  return `${evaluation.nativeCoveragePct}% native coverage in ${evaluation.region}/${evaluation.device}; ${evaluation.targetCoveragePct}% of the audience is inside the target set`;
}

function readyEvent(
  watch: Watch,
  feature: FeatureRecord,
  evaluation: FeatureEvaluation,
  envelope: SnapshotEnvelope<Snapshot>,
  prepared: PreparedEvaluation,
): ChangeEvent {
  return {
    id: `ready:${feature.id}:${prepared.criteriaHash}:${envelope.contentHash}`,
    type: "ready",
    featureId: feature.id,
    featureName: feature.name,
    snapshotId: envelope.contentHash,
    publishedAt: envelope.publishedAt,
    title: `"${feature.name}" is now ready`,
    summary: `"${feature.name}" now meets ${watch.q} for ${watch.region}/${watch.device}: ${coverageText(evaluation)}.${
      watch.minCoverage === undefined ? "" : ` Coverage threshold: ${watch.minCoverage}%.`
    } No blocking target runtimes.`,
    tags: ["ready", feature.baseline.status],
    data: {
      type: "ready",
      featureId: feature.id,
      featureName: feature.name,
      q: watch.q,
      region: watch.region,
      device: watch.device,
      ...(watch.minCoverage === undefined ? {} : { minCoverage: watch.minCoverage }),
      targetCoveragePct: evaluation.targetCoveragePct,
      nativeCoveragePct: evaluation.nativeCoveragePct,
      baseline: feature.baseline.status,
      blockers: evaluation.blockers,
    },
  };
}

function unblockedEvent(
  watch: Watch,
  feature: FeatureRecord,
  evaluation: FeatureEvaluation,
  envelope: SnapshotEnvelope<Snapshot>,
  prepared: PreparedEvaluation,
  browser: SupportBrowser,
  supportVersion: string,
): ChangeEvent {
  const label = BROWSER_LABELS[browser];
  return {
    id: `unblocked:${feature.id}:${browser}:${supportVersion}:${prepared.criteriaHash}:${envelope.contentHash}`,
    type: "unblocked",
    featureId: feature.id,
    featureName: feature.name,
    snapshotId: envelope.contentHash,
    publishedAt: envelope.publishedAt,
    title: `${label} ${supportVersion} adds support for "${feature.name}"`,
    summary: `${label} ${supportVersion} adds support for "${feature.name}". ${
      evaluation.ready
        ? `It is now ready for ${watch.q}.`
        : `It is still blocked for ${watch.q}: ${blockerText(evaluation)}.`
    } ${coverageText(evaluation)}.`,
    tags: ["unblocked", browser],
    browser,
    supportVersion,
    data: {
      type: "unblocked",
      featureId: feature.id,
      featureName: feature.name,
      browser,
      supportVersion,
      q: watch.q,
      region: watch.region,
      device: watch.device,
      ...(watch.minCoverage === undefined ? {} : { minCoverage: watch.minCoverage }),
      targetCoveragePct: evaluation.targetCoveragePct,
      nativeCoveragePct: evaluation.nativeCoveragePct,
      baseline: feature.baseline.status,
      blockers: evaluation.blockers,
    },
  };
}

/**
 * Derive feed events from snapshot history. The caller may pass full history or
 * just the window from selectFeedRefs; both yield the same events.
 */
export function deriveFeedEvents(
  snapshots: SnapshotEnvelope<Snapshot>[],
  watch: Watch,
): DeriveResult {
  if (snapshots.length === 0)
    return { ok: false, errors: [{ field: "snapshot", message: "No snapshots available" }] };
  const timeline = [...snapshots].sort(byPublishTime);
  const latest = timeline[timeline.length - 1]!;
  const latestResult = prepareEvaluation(latest.payload, watch);
  if (!latestResult.ok) return { ok: false, errors: latestResult.errors };
  const latestPrepared = latestResult.prepared;

  if (timeline.length < 2) {
    return {
      ok: true,
      events: [],
      criteriaHash: latestPrepared.criteriaHash,
      resolvedFeatureIds: latestPrepared.featureIds,
      errors: [],
    };
  }

  const boundary = watch.cadence === "instant" ? timeline.length - 2 : weeklyBoundary(timeline);
  const preparedByIndex = new Map<number, PreparedEvaluation>();
  for (let index = boundary; index < timeline.length; index++) {
    const result = prepareEvaluation(timeline[index]!.payload, watch);
    if (result.ok) preparedByIndex.set(index, result.prepared);
  }

  const events = new Map<string, ChangeEvent>();
  const readiness = new Map<number, Map<string, boolean>>();
  const readyAt = (index: number, featureId: string): boolean => {
    let cache = readiness.get(index);
    if (!cache) {
      cache = new Map();
      readiness.set(index, cache);
    }
    const cached = cache.get(featureId);
    if (cached !== undefined) return cached;
    const feature = timeline[index]!.payload.features[featureId];
    const prepared = preparedByIndex.get(index);
    const value = Boolean(
      feature && prepared && isFeatureReady(timeline[index]!.payload, feature, prepared),
    );
    cache.set(featureId, value);
    return value;
  };

  for (const featureId of latestPrepared.featureIds) {
    for (let index = boundary + 1; index < timeline.length; index++) {
      const previous = timeline[index - 1]!;
      const current = timeline[index]!;
      const previousFeature = previous.payload.features[featureId];
      const currentFeature = current.payload.features[featureId];
      // New or renamed catalogue entries are not transitions; both snapshots must know the feature.
      if (!previousFeature || !currentFeature) continue;
      const prepared = preparedByIndex.get(index);
      const previousPrepared = preparedByIndex.get(index - 1);
      if (!prepared || !previousPrepared) continue;

      let currentEvaluation: FeatureEvaluation | undefined;
      const evaluation = () => {
        currentEvaluation ??= evaluatePreparedFeature(current.payload, currentFeature, prepared);
        return currentEvaluation;
      };

      if (!readyAt(index - 1, featureId) && readyAt(index, featureId)) {
        const event = readyEvent(watch, currentFeature, evaluation(), current, prepared);
        events.set(event.id, event);
      }

      for (const browser of watch.browsers) {
        const added = supportAdded(
          previousFeature.support[browser],
          currentFeature.support[browser],
        );
        if (!added.added || !added.version) continue;
        const event = unblockedEvent(
          watch,
          currentFeature,
          evaluation(),
          current,
          prepared,
          browser,
          added.version,
        );
        events.set(event.id, event);
      }
    }
  }

  return {
    ok: true,
    events: [...events.values()].sort(
      (left, right) =>
        Date.parse(right.publishedAt) - Date.parse(left.publishedAt) ||
        left.id.localeCompare(right.id),
    ),
    criteriaHash: latestPrepared.criteriaHash,
    resolvedFeatureIds: latestPrepared.featureIds,
    errors: [],
  };
}
