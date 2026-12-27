import {
  AGENT_TO_ENGINE_BROWSER,
  AGENT_TO_SUPPORT_BROWSER,
  ENGINE_TO_SUPPORT_BROWSER,
} from "./agents.ts";
import {
  criteriaHash,
  listFeatureIds,
  resolveSingleFeatureId,
  resolveTargets,
  validateWatchAgainstSnapshot,
} from "./policy.ts";
import type {
  BlockReason,
  BlockingRuntime,
  FeatureEvaluation,
  FeatureRecord,
  FieldError,
  ResolvedTarget,
  Snapshot,
  SupportBrowser,
  TargetEvaluation,
  Watch,
} from "./types.ts";
import {
  compareVersions,
  lowerBoundVersion,
  normalizeSupportVersion,
  normalizeVersion,
  roundPct,
} from "./versions.ts";

const EPSILON = 1e-9;

export interface UsageSlice {
  agents: Record<string, Record<string, number>>;
  totalUsagePct: number;
  unattributedSharePct: number;
}

export interface PreparedEvaluation {
  watch: Watch;
  targets: ResolvedTarget[];
  targetSet: Set<string>;
  criteriaHash: string;
  usage: UsageSlice;
  featureIds: string[];
  targetCoverageRaw: number;
}

export type PrepareResult =
  | { ok: true; prepared: PreparedEvaluation; errors: [] }
  | { ok: false; errors: FieldError[] };

export interface SupportCheck {
  supported: boolean;
  reason?: BlockReason;
  requiredVersion?: string;
  via?: SupportBrowser;
}

export function usageTotals(agents: Record<string, Record<string, number>>): UsageSlice {
  let totalUsagePct = 0;
  for (const versions of Object.values(agents)) {
    for (const share of Object.values(versions)) {
      if (Number.isFinite(share) && share > 0) totalUsagePct += share;
    }
  }
  return {
    agents,
    totalUsagePct,
    unattributedSharePct: Math.max(0, 100 - totalUsagePct),
  };
}

function targetCoverage(usage: UsageSlice, targetSet: Set<string>): number {
  let share = 0;
  for (const [agent, versions] of Object.entries(usage.agents)) {
    for (const [version, value] of Object.entries(versions)) {
      if (targetSet.has(`${agent} ${version}`)) share += value;
    }
  }
  return share;
}

export function prepareEvaluation(snapshot: Snapshot, watch: Watch): PrepareResult {
  const errors = validateWatchAgainstSnapshot(snapshot, watch);
  if (errors.length > 0) return { ok: false, errors };

  const resolved = resolveTargets(watch.q);
  if (!resolved.ok) return { ok: false, errors: resolved.errors };

  const agents = snapshot.usage.regions[watch.region]!.devices[watch.device]!;
  const usage = usageTotals(agents);
  const targetSet = new Set(resolved.targets.map((target) => `${target.agent} ${target.version}`));
  return {
    ok: true,
    errors: [],
    prepared: {
      watch,
      targets: resolved.targets,
      targetSet,
      criteriaHash: criteriaHash(watch, resolved.targets),
      usage,
      featureIds: listFeatureIds(snapshot, watch.features),
      targetCoverageRaw: targetCoverage(usage, targetSet),
    },
  };
}

function directCheck(
  feature: FeatureRecord,
  browser: SupportBrowser,
  version: string,
): SupportCheck {
  const raw = feature.support[browser];
  if (raw === undefined) return { supported: false, reason: "not-supported", via: browser };
  const requiredVersion = normalizeSupportVersion(raw);
  if (compareVersions(lowerBoundVersion(version), requiredVersion) >= 0) return { supported: true };
  return { supported: false, reason: "below-min-version", requiredVersion, via: browser };
}

/**
 * Decide whether one browser version supports a feature.
 * Core browsers use web-features support directly. Known downstream browsers
 * (Opera, Samsung Internet, Android WebView, Opera Mobile) use their rendering
 * engine version against the matching core browser. Everything else fails closed.
 */
export function checkSupport(
  snapshot: Snapshot,
  feature: FeatureRecord,
  agent: string,
  version: string,
): SupportCheck {
  const direct = AGENT_TO_SUPPORT_BROWSER[agent];
  if (direct) return directCheck(feature, direct, version);

  const engineBrowser = AGENT_TO_ENGINE_BROWSER[agent];
  if (!engineBrowser) return { supported: false, reason: "no-data" };
  const engine = snapshot.engines[engineBrowser]?.[normalizeVersion(version)];
  if (!engine) return { supported: false, reason: "no-data" };
  const browser = ENGINE_TO_SUPPORT_BROWSER[engine.engine];
  if (!browser) return { supported: false, reason: "no-data" };
  return directCheck(feature, browser, engine.engineVersion);
}

function collectBlockers(
  snapshot: Snapshot,
  feature: FeatureRecord,
  prepared: PreparedEvaluation,
): BlockingRuntime[] {
  const groups = new Map<string, BlockingRuntime & { versionSet: Set<string> }>();
  for (const target of prepared.targets) {
    const check = checkSupport(snapshot, feature, target.agent, target.version);
    if (check.supported) continue;
    const key = [
      target.agent,
      check.reason ?? "no-data",
      check.requiredVersion ?? "",
      check.via ?? "",
    ].join("|");
    let group = groups.get(key);
    if (!group) {
      group = {
        agent: target.agent,
        versions: [],
        versionSet: new Set<string>(),
        sharePct: 0,
        reason: check.reason ?? "no-data",
        ...(check.requiredVersion ? { requiredVersion: check.requiredVersion } : {}),
        ...(check.via ? { via: check.via } : {}),
      };
      groups.set(key, group);
    }
    if (!group.versionSet.has(target.version)) {
      group.versionSet.add(target.version);
      group.versions.push(target.version);
      group.sharePct += prepared.usage.agents[target.agent]?.[target.version] ?? 0;
    }
  }
  return [...groups.values()]
    .map(({ versionSet: _versionSet, ...blocker }) => ({
      ...blocker,
      versions: blocker.versions.sort((left, right) => compareVersions(right, left)),
      sharePct: roundPct(blocker.sharePct),
    }))
    .sort(
      (left, right) =>
        left.agent.localeCompare(right.agent) ||
        left.reason.localeCompare(right.reason) ||
        (left.requiredVersion ?? "").localeCompare(right.requiredVersion ?? ""),
    );
}

function nativeCoverageRaw(
  snapshot: Snapshot,
  feature: FeatureRecord,
  prepared: PreparedEvaluation,
): number {
  let share = 0;
  for (const [agent, versions] of Object.entries(prepared.usage.agents)) {
    for (const [version, value] of Object.entries(versions)) {
      if (checkSupport(snapshot, feature, agent, version).supported) share += value;
    }
  }
  return share;
}

function allTargetsSupport(
  snapshot: Snapshot,
  feature: FeatureRecord,
  prepared: PreparedEvaluation,
): boolean {
  return prepared.targets.every(
    (target) => checkSupport(snapshot, feature, target.agent, target.version).supported,
  );
}

/** Fast readiness check used while scanning snapshot history. */
export function isFeatureReady(
  snapshot: Snapshot,
  feature: FeatureRecord,
  prepared: PreparedEvaluation,
): boolean {
  if (!allTargetsSupport(snapshot, feature, prepared)) return false;
  if (prepared.watch.minCoverage === undefined) return true;
  return nativeCoverageRaw(snapshot, feature, prepared) + EPSILON >= prepared.watch.minCoverage;
}

export function evaluatePreparedFeature(
  snapshot: Snapshot,
  feature: FeatureRecord,
  prepared: PreparedEvaluation,
): FeatureEvaluation {
  const blockers = collectBlockers(snapshot, feature, prepared);
  const nativeRaw = nativeCoverageRaw(snapshot, feature, prepared);
  const minCoverage = prepared.watch.minCoverage;
  const ready =
    blockers.length === 0 && (minCoverage === undefined || nativeRaw + EPSILON >= minCoverage);
  return {
    featureId: feature.id,
    name: feature.name,
    ready,
    targetCoveragePct: roundPct(prepared.targetCoverageRaw),
    nativeCoveragePct: roundPct(nativeRaw),
    totalUsagePct: roundPct(prepared.usage.totalUsagePct),
    unattributedSharePct: roundPct(prepared.usage.unattributedSharePct),
    blockers,
    targets: prepared.targets,
    ...(minCoverage === undefined ? {} : { minCoverage }),
    region: prepared.watch.region,
    device: prepared.watch.device,
    criteriaHash: prepared.criteriaHash,
  };
}

/** Evaluate coverage of the resolved target set in the selected usage slice. */
export function evaluateTargets(snapshot: Snapshot, watch: Watch): TargetEvaluation {
  const preparedResult = prepareEvaluation(snapshot, watch);
  if (!preparedResult.ok) {
    throw new RangeError(
      preparedResult.errors.map((error) => `${error.field}: ${error.message}`).join("; "),
    );
  }
  const { prepared } = preparedResult;
  return {
    targets: prepared.targets,
    targetCoveragePct: roundPct(prepared.targetCoverageRaw),
    ...(watch.minCoverage === undefined ? {} : { minCoverage: watch.minCoverage }),
    region: watch.region,
    device: watch.device,
    totalUsagePct: roundPct(prepared.usage.totalUsagePct),
    unattributedSharePct: roundPct(prepared.usage.unattributedSharePct),
    criteriaHash: prepared.criteriaHash,
  };
}

/** Evaluate one feature (canonical ID, or a moved alias resolving to one feature). */
export function evaluateFeature(
  snapshot: Snapshot,
  featureId: string,
  watch: Watch,
): FeatureEvaluation {
  const preparedResult = prepareEvaluation(snapshot, watch);
  if (!preparedResult.ok) {
    throw new RangeError(
      preparedResult.errors.map((error) => `${error.field}: ${error.message}`).join("; "),
    );
  }
  const canonicalId = resolveSingleFeatureId(snapshot, featureId);
  return evaluatePreparedFeature(
    snapshot,
    snapshot.features[canonicalId]!,
    preparedResult.prepared,
  );
}
