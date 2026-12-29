import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { expect, test } from "vite-plus/test";
import catalogJson from "../app/data/catalog.json" with { type: "json" };
import {
  browserIcon,
  filterFeatures,
  findFeature,
  relatedFeatures,
  type SiteCatalog,
} from "../app/lib/catalog.ts";
import { isTopic, topicForFeature } from "../app/lib/topics.ts";
import { readinessData } from "../app/data/readiness.ts";
import { inspectorFeaturesFromCatalog } from "../app/lib/inspector.ts";
import { evaluateReadiness, usageFor } from "../app/lib/readiness.ts";
import { searchSite } from "../app/lib/search.ts";
import { redirectForPath } from "../app/lib/redirects.ts";

const catalog = catalogJson as unknown as SiteCatalog;

test("the generated catalog resolves every feature into a known area", () => {
  expect(catalog.features.length).toBeGreaterThan(1000);
  expect(new Set(catalog.features.map((feature) => feature.id)).size).toBe(catalog.features.length);
  for (const feature of catalog.features) {
    expect(isTopic(feature.topic), feature.id).toBe(true);
    expect(feature.mdnUrl, feature.id).toMatch(/^https:\/\/developer\.mozilla\.org\//);
  }
  for (const alias of Object.values(catalog.aliases)) {
    for (const target of alias.targets) expect(findFeature(catalog, target), target).toBeDefined();
  }
});

test("the Inspector feature list covers every catalog feature with its support data", () => {
  const features = inspectorFeaturesFromCatalog(catalog);
  expect(features).toHaveLength(catalog.features.length);
  expect(features.length).toBeGreaterThan(1000);
  const byId = new Map(features.map((feature) => [feature.id, feature]));
  for (const feature of catalog.features) {
    const mapped = byId.get(feature.id);
    expect(mapped, feature.id).toBeDefined();
    expect(mapped!.name).toBe(feature.name);
    expect(mapped!.support).toEqual(feature.support);
  }
});

test("the Inspector evaluator accepts a feature outside the curated 12", () => {
  const feature = inspectorFeaturesFromCatalog(catalog).find((item) => item.id === "array-at");
  expect(feature).toBeDefined();
  const result = evaluateReadiness(
    feature!,
    readinessData.queries[0]!,
    usageFor(readinessData, "global", "all"),
    readinessData.engines,
  );
  expect(result.nativeCoveragePct).toBeGreaterThan(0);
  expect(result.blockers).toBeDefined();
});

test("every support browser maps to a bundled favicon", () => {
  for (const browser of [
    "chrome",
    "chrome_android",
    "edge",
    "firefox",
    "firefox_android",
    "safari",
    "safari_ios",
  ]) {
    const icon = browserIcon(browser);
    expect(icon, browser).toMatch(/^\/browsers\/[a-z]+\.svg$/);
    expect(existsSync(resolve(import.meta.dirname, "../public", icon!.slice(1))), browser).toBe(
      true,
    );
  }
  expect(browserIcon("opera")).toBeUndefined();
});

test("topic mapping uses the top-level group and falls back to the spec", () => {
  expect(topicForFeature({ group: ["active-view-transition", "selectors"] })).toBe("css");
  expect(topicForFeature({ group: ["array-at", "arrays", "typed-arrays"] })).toBe("javascript");
  expect(topicForFeature({ group: ["webassembly"] })).toBe("wasm");
  expect(topicForFeature({ spec: ["https://drafts.csswg.org/css-alpha/"] })).toBe("css");
  expect(() => topicForFeature({ group: ["not-a-real-group"] })).toThrow(/Unmapped/);
});

test("related features share a specific group and never include the feature itself", () => {
  const feature = findFeature(catalog, "array-at")!;
  const related = relatedFeatures(catalog, feature, 4);
  expect(related.length).toBeGreaterThan(0);
  expect(related.every((item) => item.id !== feature.id)).toBe(true);
  expect(relatedFeatures(catalog, findFeature(catalog, "popover")!, 4)).toEqual([]);
});

test("feature filters combine area, Baseline, fallback and query terms", () => {
  const rows = catalog.features.map((feature) => ({
    ...feature,
    hasFallback: false,
  }));
  expect(filterFeatures(rows, "popover", {}).map((feature) => feature.id)).toContain("popover");
  expect(
    filterFeatures(rows, "", { topic: "css", baseline: "widely" }).every(
      (feature) => feature.topic === "css" && feature.baseline.status === "widely",
    ),
  ).toBe(true);
  expect(filterFeatures(rows, "", { fallbackOnly: true })).toEqual([]);
});

test("feature search falls back to the catalog when Pagefind is absent", async () => {
  const result = await searchSite("popover", {}, 5, catalog);
  expect(result.limited).toBe(true);
  expect(result.hits[0]?.url).toBe("/features/popover");
  expect((await searchSite("popover", { type: "docs" }, 5, catalog)).hits).toEqual([]);
  expect((await searchSite("", {}, 5, catalog)).hits).toEqual([]);
});

test("server redirects cover moved aliases, split aliases and the old fallback route", () => {
  const moved = { old: "new-id", "display-grid-lanes": "grid-lanes" };
  expect(redirectForPath("/features/old", moved)).toBe("/features/new-id");
  expect(redirectForPath("/features/display-grid-lanes/", moved)).toBe("/features/grid-lanes");
  expect(redirectForPath("/features/split-id", moved)).toBeNull();
  expect(redirectForPath("/features/missing", moved)).toBeNull();
  expect(redirectForPath("/features/%E0%A4%A", moved)).toBeNull();
  expect(redirectForPath("/app/fallbacks", moved)).toBe("/fallbacks");
  expect(redirectForPath("/docs", moved)).toBeNull();
});
