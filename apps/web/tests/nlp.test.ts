import { expect, test } from "vite-plus/test";
import catalogJson from "../app/data/catalog.json" with { type: "json" };
import { readinessData } from "../app/data/readiness.ts";
import { inspectorFeaturesFromCatalog } from "../app/lib/inspector.ts";
import { parseWatchText } from "../app/lib/nlp.ts";
import type { SiteCatalog } from "../app/lib/catalog.ts";

test("parses feature, Baseline target, region and device from plain language", () => {
  const parsed = parseWatchText(
    "Notify me when Subgrid is widely available in Germany on mobile",
    readinessData,
  );
  expect(parsed.featureId).toBe("subgrid");
  expect(parsed.queryId).toBe("widely");
  expect(parsed.region).toBe("DE");
  expect(parsed.device).toBe("mobile");
  expect(parsed.recognized).toContain("feature: Subgrid");
});

test("parses browser watch, anchor positioning and a coverage bar", () => {
  const parsed = parseWatchText(
    "Tell me when Safari supports Anchor positioning at 95%",
    readinessData,
  );
  expect(parsed.featureId).toBe("anchor-positioning");
  expect(parsed.browser).toBe("safari");
  expect(parsed.minCoverage).toBe(95);
});

test("parses :has(), US audience, instant cadence and JSON format", () => {
  const parsed = parseWatchText(
    "Ping me when :has() hits 90% in the US, instant JSON",
    readinessData,
  );
  expect(parsed.featureId).toBe("has");
  expect(parsed.queryId).toBeUndefined();
  expect(parsed.region).toBe("US");
  expect(parsed.minCoverage).toBe(90);
  expect(parsed.cadence).toBe("instant");
  expect(parsed.format).toBe("json");
});

test("parses Firefox desktop newly available weekly Atom request", () => {
  const parsed = parseWatchText(
    "firefox on desktop when popover is newly available weekly atom",
    readinessData,
  );
  expect(parsed.browser).toBe("firefox");
  expect(parsed.device).toBe("desktop");
  expect(parsed.featureId).toBe("popover");
  expect(parsed.queryId).toBe("newly");
  expect(parsed.cadence).toBe("weekly");
  expect(parsed.format).toBe("atom");
});

test("reports unmatched prose honestly and never mistakes 'has' for :has()", () => {
  const parsed = parseWatchText("notify me when something has changed", readinessData);
  expect(parsed.featureId).toBeUndefined();
  expect(parsed.recognized).toEqual([]);
  expect(parsed.notes.join(" ")).toContain("Could not find");
});

test("notes unsupported tablet slice and ignores out-of-range coverage", () => {
  const parsed = parseWatchText("tablet when subgrid hits 250%", readinessData);
  expect(parsed.device).toBeUndefined();
  expect(parsed.minCoverage).toBeUndefined();
  expect(parsed.notes.join(" ")).toContain("Tablet slices");
});

test("parses a feature outside the curated 12 when the full catalog is passed", () => {
  const features = inspectorFeaturesFromCatalog(catalogJson as unknown as SiteCatalog);
  const parsed = parseWatchText(
    "Notify me when Array at() is widely available",
    readinessData,
    features,
  );
  expect(parsed.featureId).toBe("array-at");
  expect(parsed.queryId).toBe("widely");
});
