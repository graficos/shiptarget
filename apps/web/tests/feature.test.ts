import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { expect, test } from "vite-plus/test";
import { readinessData } from "../src/data/readiness.ts";
import {
  apiFeatureUrl,
  browserIcon,
  parseFeatureResponse,
  type FeaturePayload,
} from "../src/lib/feature.ts";

const feature: FeaturePayload = {
  id: "popover",
  name: "Popover",
  baseline: { status: "newly", lowDate: "2025-01-27" },
  support: [{ browser: "chrome", label: "Chrome", version: "116" }],
};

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

test("apiFeatureUrl builds and encodes the API path", () => {
  expect(apiFeatureUrl(readinessData, "popover")).toBe(
    `${readinessData.apiOrigin}/api/features/popover`,
  );
  expect(apiFeatureUrl(readinessData, "a/b c")).toBe(
    `${readinessData.apiOrigin}/api/features/a%2Fb%20c`,
  );
});

test("200 responses parse into a feature or a matches list", () => {
  expect(parseFeatureResponse(200, { ...feature, description: "Overlays." })).toEqual({
    kind: "feature",
    feature: { ...feature, description: "Overlays." },
  });
  expect(parseFeatureResponse(200, { matches: [{ id: "a", name: "A" }] })).toEqual({
    kind: "matches",
    matches: [{ id: "a", name: "A" }],
  });
});

test("404 is not-found; other failures are unavailable", () => {
  expect(parseFeatureResponse(404, { error: "Not found", errors: [] })).toEqual({
    kind: "not-found",
  });
  expect(parseFeatureResponse(503, { error: "No snapshots published", errors: [] })).toEqual({
    kind: "unavailable",
  });
  expect(parseFeatureResponse(200, { id: 1, name: "x" })).toEqual({ kind: "unavailable" });
  expect(parseFeatureResponse(200, null)).toEqual({ kind: "unavailable" });
});
