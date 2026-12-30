import { expect, test } from "vite-plus/test";
import {
  evaluateFeature,
  evaluateTargets,
  resolveFeatureIds,
  resolveTargets,
} from "../src/index.ts";
import { baselineFixture, fullSupport, makeFeature, makeSnapshot, makeWatch } from "./helpers.ts";

test("reports target audience coverage, global stats coverage and blockers separately", () => {
  const snapshot = makeSnapshot({
    features: [
      makeFeature("alpha", { support: fullSupport({ chrome: "100" }) }),
      makeFeature("beta", { support: fullSupport({ chrome: "101" }) }),
    ],
    usage: {
      regions: {
        global: { devices: { all: { chrome: { "99": 5, "100": 50, "159": 10 } } } },
      },
    },
  });
  const watch = makeWatch({ q: "chrome >= 100" });

  const targets = evaluateTargets(snapshot, watch);
  expect(targets.targetCoveragePct).toBe(60);
  expect(targets.totalUsagePct).toBe(65);
  expect(targets.unattributedSharePct).toBe(35);

  const alpha = evaluateFeature(snapshot, "alpha", watch);
  expect(alpha.ready).toBe(true);
  expect(alpha.nativeCoveragePct).toBe(60);
  expect(alpha.blockers).toEqual([]);

  const beta = evaluateFeature(snapshot, "beta", watch);
  expect(beta.ready).toBe(false);
  expect(beta.nativeCoveragePct).toBe(10);
  expect(beta.blockers).toEqual([
    {
      agent: "chrome",
      versions: ["100"],
      sharePct: 50,
      reason: "below-min-version",
      requiredVersion: "101",
      via: "chrome",
    },
  ]);
});

test("Baseline targets evaluate every core browser and apply minCoverage as an extra criterion", () => {
  const { usage, readySupport, blockedSupport } = baselineFixture();
  const snapshot = makeSnapshot({
    features: [
      makeFeature("ready", { support: readySupport }),
      makeFeature("blocked", { support: blockedSupport }),
    ],
    usage,
  });

  const watch = makeWatch({ q: "baseline newly available" });
  const targets = evaluateTargets(snapshot, watch);
  expect(targets.targetCoveragePct).toBe(96);
  expect(targets.targets).toHaveLength(7);

  const ready = evaluateFeature(snapshot, "ready", watch);
  expect(ready.ready).toBe(true);
  expect(ready.nativeCoveragePct).toBe(96);
  expect(ready.blockers).toEqual([]);

  const atThreshold = evaluateFeature(snapshot, "ready", { ...watch, minCoverage: 96 });
  expect(atThreshold.ready).toBe(true);
  const aboveThreshold = evaluateFeature(snapshot, "ready", { ...watch, minCoverage: 97 });
  expect(aboveThreshold.ready).toBe(false);
  expect(aboveThreshold.blockers).toEqual([]);

  const blocked = evaluateFeature(snapshot, "blocked", watch);
  expect(blocked.ready).toBe(false);
  expect(blocked.nativeCoveragePct).toBe(61);
  expect(
    blocked.blockers.map((blocker) => [blocker.agent, blocker.sharePct, blocker.reason]),
  ).toEqual([
    ["ios_saf", 10, "not-supported"],
    ["safari", 25, "not-supported"],
  ]);
});

test("minCoverage alone can block a feature that every target supports", () => {
  const { usage, readySupport } = baselineFixture();
  const snapshot = makeSnapshot({
    features: [makeFeature("ready", { support: readySupport })],
    usage,
  });
  const watch = makeWatch({ q: "baseline newly available", minCoverage: 99 });
  const evaluation = evaluateFeature(snapshot, "ready", watch);
  expect(evaluation.ready).toBe(false);
  expect(evaluation.nativeCoveragePct).toBe(96);
  expect(evaluation.blockers).toEqual([]);
});

test("downstream browsers use engine versions and fail closed without them", () => {
  const resolved = resolveTargets("opera >= 100");
  expect(resolved.ok).toBe(true);
  if (!resolved.ok) return;
  const engines: Record<string, Record<string, { engine: string; engineVersion: string }>> = {
    opera: {},
  };
  for (const target of resolved.targets) {
    engines.opera![target.version] = { engine: "Blink", engineVersion: target.version };
  }
  const usage = {
    regions: {
      global: {
        devices: {
          all: {
            chrome: { "99": 90 },
            opera: { "100": 10 },
          },
        },
      },
    },
  };
  const features = [
    makeFeature("alpha", { support: fullSupport({ chrome: "100" }) }),
    makeFeature("beta", { support: fullSupport({ chrome: "109" }) }),
  ];
  const watch = makeWatch({ q: "opera >= 100" });

  const mapped = makeSnapshot({ features, usage, engines });
  expect(evaluateTargets(mapped, watch).targetCoveragePct).toBe(10);
  const alpha = evaluateFeature(mapped, "alpha", watch);
  expect(alpha.ready).toBe(true);
  expect(alpha.nativeCoveragePct).toBe(10);
  const beta = evaluateFeature(mapped, "beta", watch);
  expect(beta.ready).toBe(false);
  expect(beta.blockers).toMatchObject([
    {
      agent: "opera",
      sharePct: 10,
      reason: "below-min-version",
      requiredVersion: "109",
      via: "chrome",
    },
  ]);

  const unmapped = makeSnapshot({ features, usage });
  const noData = evaluateFeature(unmapped, "alpha", watch);
  expect(noData.ready).toBe(false);
  expect(noData.blockers.every((blocker) => blocker.reason === "no-data")).toBe(true);
});

test("moved aliases resolve to the canonical feature and split aliases list their parts", () => {
  const snapshot = makeSnapshot({
    features: [makeFeature("alpha"), makeFeature("beta")],
    aliases: {
      old: { kind: "moved", targets: ["alpha"] },
      both: { kind: "split", targets: ["alpha", "beta"] },
    },
  });
  expect(resolveFeatureIds(snapshot, "old")).toEqual(["alpha"]);
  expect(resolveFeatureIds(snapshot, "both")).toEqual(["alpha", "beta"]);
  expect(resolveFeatureIds(snapshot, "missing")).toEqual([]);
  const watch = makeWatch({ q: "chrome >= 100" });
  expect(evaluateFeature(snapshot, "old", watch).featureId).toBe("alpha");
  expect(() => evaluateFeature(snapshot, "both", watch)).toThrow("was split");
  expect(() => evaluateFeature(snapshot, "missing", watch)).toThrow("Unknown feature");
});
