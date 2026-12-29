import { expect, test } from "vite-plus/test";
import { readinessData } from "../app/data/readiness.ts";
import expected from "./fixtures/evaluations.json" with { type: "json" };
import {
  evaluateReadiness,
  feedParams,
  feedUrl,
  formatPct,
  groupSummary,
  groupTargets,
  usageFor,
  type Evaluation,
} from "../app/lib/readiness.ts";

function comparable(evaluation: Evaluation) {
  return {
    ready: evaluation.ready,
    targetCoveragePct: evaluation.targetCoveragePct,
    nativeCoveragePct: evaluation.nativeCoveragePct,
    totalUsagePct: evaluation.totalUsagePct,
    unattributedSharePct: evaluation.unattributedSharePct,
    blockers: evaluation.blockers.map((blocker) => ({
      agent: blocker.agent,
      ...(blocker.requiredVersion ? { requiredVersion: blocker.requiredVersion } : {}),
      reason: blocker.reason,
      sharePct: blocker.sharePct,
      versions: blocker.versions,
    })),
  };
}

test("every curated feature has an MDN Web Docs link", () => {
  for (const feature of readinessData.features) {
    expect(feature.mdnUrl, feature.id).toMatch(/^https:\/\/developer\.mozilla\.org\//);
  }
});

test("matches the production engine for every preset, region, device and feature", () => {
  const fixtures = expected as Record<string, ReturnType<typeof comparable>>;
  let checked = 0;
  for (const query of readinessData.queries) {
    for (const region of readinessData.regions) {
      for (const device of readinessData.devices) {
        const usage = usageFor(readinessData, region.id, device.id);
        for (const feature of readinessData.features) {
          const key = `${query.id}|${region.id}|${device.id}|${feature.id}`;
          const actual = evaluateReadiness(feature, query, usage, readinessData.engines);
          expect(comparable(actual), key).toEqual(fixtures[key]);
          checked += 1;
        }
      }
    }
  }
  expect(checked).toBe(432);
});

test("coverage bar separates 'supported everywhere in target' from 'enough of the audience'", () => {
  const query = readinessData.queries.find((entry) => entry.id === "widely")!;
  const feature = readinessData.features.find((entry) => entry.id === "has")!;
  const global = evaluateReadiness(
    feature,
    query,
    usageFor(readinessData, "global", "all"),
    readinessData.engines,
    undefined,
  );
  const globalBar = evaluateReadiness(
    feature,
    query,
    usageFor(readinessData, "global", "all"),
    readinessData.engines,
    95,
  );
  const usBar = evaluateReadiness(
    feature,
    query,
    usageFor(readinessData, "US", "all"),
    readinessData.engines,
    95,
  );

  expect(global.nativeCoveragePct).toBe(96.04);
  expect(global.targetCoveragePct).toBe(88.78);
  expect(globalBar.ready).toBe(true);

  expect(usBar.blockers).toEqual([]);
  expect(usBar.supportedByTarget).toBe(true);
  expect(usBar.nativeCoveragePct).toBe(70.73);
  expect(usBar.targetCoveragePct).toBe(65.44);
  expect(usBar.meetsCoverageBar).toBe(false);
  expect(usBar.ready).toBe(false);
});

test("view transitions are blocked in the widely available target with named unblockers", () => {
  const query = readinessData.queries.find((entry) => entry.id === "widely")!;
  const feature = readinessData.features.find((entry) => entry.id === "view-transitions")!;
  const result = evaluateReadiness(
    feature,
    query,
    usageFor(readinessData, "global", "all"),
    readinessData.engines,
  );
  expect(result.supportedByTarget).toBe(false);
  expect(result.blockers.map((blocker) => `${blocker.agent}@${blocker.requiredVersion}`)).toEqual([
    "firefox@144",
    "ios_saf@18",
    "safari@18",
  ]);
  expect(result.blockers.find((blocker) => blocker.agent === "safari")?.sharePct).toBe(0.31);
});

test("builds canonical feed URLs in the API's parameter order", () => {
  const state = {
    queryId: "2025",
    featureId: "has",
    region: "US",
    device: "mobile",
    minCoverage: 90,
    browser: "safari_ios" as const,
    cadence: "weekly" as const,
    format: "atom" as const,
  };
  expect([...feedParams(readinessData, state).keys()]).toEqual([
    "q",
    "minCoverage",
    "region",
    "device",
    "features",
    "browsers",
    "cadence",
    "format",
  ]);
  expect(feedUrl(readinessData, state)).toBe(
    "https://shiptarget.graficos.net/api/feed?q=baseline+2025&minCoverage=90&region=US&device=mobile&features=has&browsers=safari_ios&cadence=weekly&format=atom",
  );
  expect(feedUrl(readinessData, state, "json")).toContain("format=json");

  const plain = feedUrl(readinessData, {
    ...state,
    minCoverage: 0,
    browser: "",
    format: "rss",
  });
  expect(plain).not.toContain("minCoverage");
  expect(plain).not.toContain("browsers");
  expect(plain).toContain("format=rss");
});

test("summarises target lists by browser family", () => {
  const widely = readinessData.queries.find((entry) => entry.id === "widely")!;
  const newly = readinessData.queries.find((entry) => entry.id === "newly")!;
  const groups = groupTargets(widely.targets);
  expect(groups.map((group) => group.label)).toEqual(["Chrome", "Edge", "Firefox", "Safari"]);
  expect(groups.reduce((sum, group) => sum + group.count, 0)).toBe(146);
  expect(groups.map(groupSummary)).toEqual([
    "Chrome 125–159 + Chrome Android 159",
    "Edge 125–159",
    "Firefox 127–162 + Firefox Android 162",
    "Safari + Safari iOS 17.5–27.3",
  ]);
  expect(groupSummary(groupTargets(newly.targets)[0]!)).toBe("Chrome + Chrome Android 159");
});

test("formats percentages with fixed precision", () => {
  expect(formatPct(96.04)).toBe("96.0%");
  expect(formatPct(96.04, 2)).toBe("96.04%");
  expect(formatPct(70.73, 1)).toBe("70.7%");
});
