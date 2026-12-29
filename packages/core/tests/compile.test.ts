import { expect, test } from "vite-plus/test";
import { compileSnapshot } from "../src/compile.ts";
import { evaluateFeature, evaluateTargets, resolveFeatureIds } from "../src/index.ts";
import { makeWatch } from "./helpers.ts";

test("compiles a real snapshot from the pinned upstream data packages", () => {
  const snapshot = compileSnapshot();
  expect(snapshot.schemaVersion).toBe(1);
  expect(snapshot.stats.featureCount).toBeGreaterThan(1_200);
  expect(snapshot.stats.aliasCount).toBeGreaterThanOrEqual(10);
  expect(snapshot.stats.regionCount).toBeGreaterThanOrEqual(230);
  expect(snapshot.stats.usageCells).toBeGreaterThan(20_000);
  expect(snapshot.stats.usageTotalGlobalPct).toBeGreaterThan(90);
  expect(snapshot.stats.usageTotalGlobalPct).toBeLessThanOrEqual(100);
  expect(JSON.stringify(snapshot).length).toBeLessThan(5_000_000);

  expect(snapshot.resolver).toEqual({
    browserslist: "4.30.0",
    baselineBrowserMapping: "2.11.46",
    caniuseLite: "1.0.30001835",
    webFeatures: "3.51.0",
    browserCompatData: "8.1.14",
  });

  const sources = Object.fromEntries(snapshot.sources.map((source) => [source.id, source]));
  expect(sources["web-features"]?.license).toBe("Apache-2.0");
  expect(sources["web-features"]?.attribution).toContain(
    "https://github.com/web-platform-dx/web-features",
  );
  expect(sources["browser-compat-data"]?.license).toBe("CC0-1.0");
  expect(sources["caniuse-lite"]).toMatchObject({
    license: "CC-BY-4.0",
    licenseUrl: "https://creativecommons.org/licenses/by/4.0/",
    usageLicense: "CC-BY-SA-3.0",
    usageLicenseUrl: "https://creativecommons.org/licenses/by-sa/3.0/",
  });
  expect(sources["caniuse-lite"]?.usageAttribution).toContain(
    "Statcounter Global Stats (https://gs.statcounter.com/)",
  );
  expect(sources["caniuse-lite"]?.usageAttribution).toContain("caniuse.com (https://caniuse.com/)");
  expect(sources["caniuse-lite"]?.attribution).toContain("https://caniuse.com/");
  expect(sources["caniuse-lite"]?.notes).toContain("CC-BY-SA-3.0");
  expect(sources["caniuse-lite"]?.notes).toContain("adapted");
  expect(sources["baseline-browser-mapping"]?.license).toBe("Apache-2.0");
  expect(sources["baseline-browser-mapping"]?.attribution).toContain(
    "https://github.com/web-platform-dx/baseline-browser-mapping",
  );

  expect(snapshot.features.subgrid).toMatchObject({
    id: "subgrid",
    webFeaturesId: "subgrid",
    mdnUrl: "https://developer.mozilla.org/docs/Web/CSS/Guides/Grid_layout/Subgrid",
    baseline: { status: "widely" },
    support: {
      chrome: "117",
      chrome_android: "117",
      edge: "117",
      firefox: "71",
      firefox_android: "79",
      safari: "16",
      safari_ios: "16",
    },
  });
  expect(snapshot.features.dialog?.mdnUrl).toBe(
    "https://developer.mozilla.org/docs/Web/HTML/Reference/Elements/dialog",
  );
  expect(snapshot.features.popover?.mdnUrl).toBe(
    "https://developer.mozilla.org/docs/Web/API/HTMLElement/popover",
  );
  for (const feature of Object.values(snapshot.features)) {
    expect(feature.mdnUrl, feature.id).toMatch(/^https:\/\/developer\.mozilla\.org\//);
  }
  expect(snapshot.aliases["display-grid-lanes"]).toEqual({
    kind: "moved",
    targets: ["grid-lanes"],
  });
  expect(resolveFeatureIds(snapshot, "display-grid-lanes")).toEqual(["grid-lanes"]);
  expect(snapshot.usage.regions.global?.devices.all?.chrome?.["159"]).toBeGreaterThan(0);
  expect(snapshot.usage.regions.US?.devices.all?.safari).toBeDefined();
  expect(snapshot.usage.regions.global?.devices.all?.["and_chr"]).toBeDefined();
});

test("evaluates real features with Baseline queries, including downstream browsers", () => {
  const snapshot = compileSnapshot();
  const widely = makeWatch({ q: "baseline widely available" });
  const targets = evaluateTargets(snapshot, widely);
  expect(targets.targets.length).toBeGreaterThan(50);
  expect(targets.targetCoveragePct).toBeGreaterThan(50);

  const subgrid = evaluateFeature(snapshot, "subgrid", widely);
  expect(subgrid.ready).toBe(true);
  expect(subgrid.nativeCoveragePct).toBeGreaterThan(80);
  expect(subgrid.nativeCoveragePct).toBeLessThan(100);

  const downstream = evaluateFeature(snapshot, "subgrid", {
    ...widely,
    q: "baseline widely available with downstream",
  });
  expect(downstream.targets.some((target) => target.agent === "opera")).toBe(true);
  expect(downstream.ready).toBe(true);
  expect(downstream.targetCoveragePct).toBeGreaterThan(targets.targetCoveragePct);
});
