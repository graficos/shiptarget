import { expect, test } from "vite-plus/test";
import {
  normalizeRegion,
  parseWatchParams,
  resolveTargets,
  validateWatchAgainstSnapshot,
  watchSearchParams,
} from "../src/index.ts";
import { makeFeature, makeSnapshot, makeWatch } from "./helpers.ts";

test("parseWatchParams applies defaults and canonicalises order", () => {
  const parsed = parseWatchParams(new URLSearchParams());
  expect(parsed.ok).toBe(true);
  if (!parsed.ok) return;
  expect(parsed.watch).toEqual({
    q: "baseline widely available",
    region: "global",
    device: "all",
    features: [],
    browsers: [],
    cadence: "instant",
    format: "rss",
  });

  const full = parseWatchParams({
    q: "baseline widely available with downstream",
    minCoverage: "95.5",
    region: "us",
    device: "ALL",
    features: "subgrid, has, subgrid",
    browsers: "safari,firefox,safari",
    cadence: "weekly",
    format: "atom",
  });
  expect(full.ok).toBe(true);
  if (!full.ok) return;
  expect(full.watch.region).toBe("US");
  expect(full.watch.features).toEqual(["subgrid", "has"]);
  expect(full.watch.browsers).toEqual(["safari", "firefox"]);
  expect(full.watch.minCoverage).toBe(95.5);
  expect(watchSearchParams(full.watch).toString()).toBe(
    "q=baseline+widely+available+with+downstream&minCoverage=95.5&region=US&device=all&features=subgrid%2Chas&browsers=safari%2Cfirefox&cadence=weekly&format=atom",
  );
});

test("parseWatchParams rejects bad and unknown fields by name", () => {
  const parsed = parseWatchParams(
    new URLSearchParams(
      "q=&minCoverage=101&browsers=chrome,ie&cadence=daily&format=xml&token=secret",
    ),
  );
  expect(parsed.ok).toBe(false);
  if (parsed.ok) return;
  expect(parsed.errors.map((error) => error.field).sort()).toEqual(
    ["browsers", "cadence", "format", "minCoverage", "q", "token"].sort(),
  );

  const duplicate = parseWatchParams(new URLSearchParams("q=defaults&q=defaults"));
  expect(duplicate.ok).toBe(false);
  if (!duplicate.ok) expect(duplicate.errors[0]?.field).toBe("q");
});

test("normalizeRegion handles countries, continents and global", () => {
  expect(normalizeRegion("global")).toBe("global");
  expect(normalizeRegion("GLOBAL")).toBe("global");
  expect(normalizeRegion("us")).toBe("US");
  expect(normalizeRegion("alt-eu")).toBe("alt-eu");
});

test("resolveTargets supports the Browserslist browser query corpus, Baseline first", () => {
  const queries = [
    "baseline widely available",
    "baseline newly available",
    "baseline 2025",
    "baseline widely available on 2026-01-01",
    "baseline widely available with downstream",
    "defaults",
    "> 0.5%, not dead",
    "last 2 versions",
    "last 2 Chrome versions",
    "last 2 major versions",
    "since 2024",
    "Firefox ESR",
    "fully supports es6-module",
    "cover 99.5%",
    "> 5% in US",
    "unreleased versions",
  ];
  for (const query of queries) {
    const resolved = resolveTargets(query);
    expect(resolved.ok, `${query} should resolve`).toBe(true);
    if (resolved.ok) {
      expect(resolved.targets.length, `${query} should have targets`).toBeGreaterThan(0);
    }
  }

  const baseline = resolveTargets("baseline newly available");
  expect(baseline.ok).toBe(true);
  if (baseline.ok) {
    expect(new Set(baseline.targets.map((target) => target.agent))).toEqual(
      new Set(["chrome", "and_chr", "edge", "firefox", "and_ff", "safari", "ios_saf"]),
    );
  }
  const downstream = resolveTargets("baseline widely available with downstream");
  expect(downstream.ok).toBe(true);
  if (downstream.ok) {
    const agents = new Set(downstream.targets.map((target) => target.agent));
    expect(agents.has("opera")).toBe(true);
    expect(agents.has("samsung")).toBe(true);
    expect(agents.has("android")).toBe(true);
  }
});

test("resolveTargets rejects invalid queries and non-browser runtimes", () => {
  const invalid = resolveTargets("banana");
  expect(invalid.ok).toBe(false);
  if (!invalid.ok) expect(invalid.errors[0]?.field).toBe("q");

  const node = resolveTargets("node 22");
  expect(node.ok).toBe(false);
  if (!node.ok) expect(node.errors[0]?.message).toContain("not a web browser");
});

test("validateWatchAgainstSnapshot reports unknown region, device and feature", () => {
  const snapshot = makeSnapshot({ features: [makeFeature("alpha")] });
  const errors = validateWatchAgainstSnapshot(
    snapshot,
    makeWatch({ region: "XX", features: ["nope"] }),
  );
  expect(errors.map((error) => error.field).sort()).toEqual(["features", "region"]);

  const deviceErrors = validateWatchAgainstSnapshot(snapshot, makeWatch({ device: "mobile" }));
  expect(deviceErrors).toEqual([
    { field: "device", message: 'Unknown device "mobile" for region global. Available: all' },
  ]);

  const ok = validateWatchAgainstSnapshot(snapshot, makeWatch({ features: ["alpha"] }));
  expect(ok).toEqual([]);
});
