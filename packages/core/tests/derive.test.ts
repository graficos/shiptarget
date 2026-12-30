import type { SnapshotEnvelope } from "@graficos/herald";
import { expect, test } from "vite-plus/test";
import { deriveFeedEvents, selectFeedRefs } from "../src/index.ts";
import type { Snapshot } from "../src/types.ts";
import { baselineFixture, envelope, makeFeature, makeSnapshot, makeWatch } from "./helpers.ts";

async function history() {
  const { usage, readySupport, blockedSupport } = baselineFixture();
  const t0 = await envelope(
    makeSnapshot({
      features: [
        makeFeature("alpha", { support: blockedSupport }),
        makeFeature("beta", { support: blockedSupport }),
      ],
      usage,
    }),
    "2026-01-01T00:00:00.000Z",
  );
  const t1 = await envelope(
    makeSnapshot({
      features: [
        makeFeature("alpha", { support: blockedSupport }),
        makeFeature("beta", { support: readySupport }),
      ],
      usage,
    }),
    "2026-01-08T00:00:00.000Z",
  );
  const t2 = await envelope(
    makeSnapshot({
      features: [
        makeFeature("alpha", { support: readySupport }),
        makeFeature("beta", { support: readySupport }),
      ],
      usage,
    }),
    "2026-01-12T00:00:00.000Z",
  );
  return { t0, t1, t2, suite: baselineFixture() };
}

test("instant feed emits transitions from the latest snapshot only", async () => {
  const { t0, t1, t2, suite } = await history();
  const watch = makeWatch({ features: ["alpha", "beta"], browsers: ["safari"] });
  const result = deriveFeedEvents([t0, t1, t2], watch);
  expect(result.ok).toBe(true);
  if (!result.ok) return;
  expect(result.events).toHaveLength(2);

  const [ready, unblocked] = result.events;
  expect(ready).toMatchObject({
    type: "ready",
    featureId: "alpha",
    snapshotId: t2.contentHash,
    publishedAt: t2.publishedAt,
    title: '"Alpha" is now ready',
  });
  expect(ready!.id).toBe(`ready:alpha:${result.criteriaHash}:${t2.contentHash}`);
  expect(ready!.summary).toContain(
    "96% global stats coverage and 96% target audience coverage in global/all",
  );
  expect(unblocked).toMatchObject({
    type: "unblocked",
    featureId: "alpha",
    browser: "safari",
    supportVersion: suite.targets.safari,
    snapshotId: t2.contentHash,
  });
  expect(unblocked!.id).toBe(
    `unblocked:alpha:safari:${suite.targets.safari}:${result.criteriaHash}:${t2.contentHash}`,
  );
  expect(unblocked!.summary).toContain("It is now ready");
});

test("weekly feed covers the trailing 7 days and keeps the same IDs as instant", async () => {
  const { t0, t1, t2 } = await history();
  const watch = makeWatch({ features: ["alpha", "beta"], browsers: ["safari"], cadence: "weekly" });
  const weekly = deriveFeedEvents([t0, t1, t2], watch);
  expect(weekly.ok).toBe(true);
  if (!weekly.ok) return;

  expect(weekly.events.map((event) => `${event.type}:${event.featureId}`)).toEqual([
    "ready:alpha",
    "unblocked:alpha",
    "ready:beta",
    "unblocked:beta",
  ]);
  expect(
    weekly.events.find((event) => event.type === "ready" && event.featureId === "beta")!
      .publishedAt,
  ).toBe(t1.publishedAt);
  expect(weekly.events.find((event) => event.type === "unblocked")!.publishedAt).toBe(
    t2.publishedAt,
  );

  const instant = deriveFeedEvents(
    [t0, t1, t2],
    makeWatch({ features: ["alpha", "beta"], browsers: ["safari"] }),
  );
  expect(instant.ok).toBe(true);
  if (!instant.ok) return;
  expect(instant.events.map((event) => event.id)).toEqual(
    weekly.events.slice(0, 2).map((event) => event.id),
  );
});

test("weekly excludes transitions older than seven days", async () => {
  const { suite } = await history();
  const { usage, readySupport, blockedSupport } = suite;
  const t0 = await envelope(
    makeSnapshot({ features: [makeFeature("alpha", { support: blockedSupport })], usage }),
    "2026-01-01T00:00:00.000Z",
  );
  const t1 = await envelope(
    makeSnapshot({ features: [makeFeature("alpha", { support: readySupport })], usage }),
    "2026-01-03T00:00:00.000Z",
  );
  const t2 = await envelope(
    makeSnapshot({ features: [makeFeature("alpha", { support: readySupport })], usage }),
    "2026-01-12T00:00:00.000Z",
  );
  const weekly = deriveFeedEvents(
    [t0, t1, t2],
    makeWatch({ features: ["alpha"], cadence: "weekly" }),
  );
  expect(weekly.ok).toBe(true);
  if (weekly.ok) expect(weekly.events).toEqual([]);
});

test("an unchanged snapshot produces no new events", async () => {
  const { t2 } = await history();
  const next = await envelope({ ...t2.payload }, "2026-01-13T00:00:00.000Z");
  expect(next.contentHash).toBe(t2.contentHash);
  const watch = makeWatch({ features: ["alpha", "beta"], browsers: ["safari"] });
  const result = deriveFeedEvents([t2, next], watch);
  expect(result.ok).toBe(true);
  if (result.ok) expect(result.events).toEqual([]);
});

test("minCoverage crossings are detected when usage shifts", async () => {
  const { suite } = await history();
  const { readySupport, targets } = suite;
  const usageWithOldSafari = (oldSafariShare: number): Snapshot["usage"] => ({
    regions: {
      global: {
        devices: {
          all: {
            chrome: { [targets.chrome!]: 40 - (oldSafariShare - 4) },
            and_chr: { [targets.and_chr!]: 5 },
            edge: { [targets.edge!]: 5 },
            firefox: { [targets.firefox!]: 10 },
            and_ff: { [targets.and_ff!]: 1 },
            safari: { [targets.safari!]: 25, "1": oldSafariShare },
            ios_saf: { [targets.ios_saf!]: 10 },
          },
        },
      },
    },
  });
  const t0 = await envelope(
    makeSnapshot({
      features: [makeFeature("alpha", { support: readySupport })],
      usage: usageWithOldSafari(10),
    }),
    "2026-01-01T00:00:00.000Z",
  );
  const t1 = await envelope(
    makeSnapshot({
      features: [makeFeature("alpha", { support: readySupport })],
      usage: usageWithOldSafari(4),
    }),
    "2026-01-08T00:00:00.000Z",
  );
  const t2 = await envelope(
    makeSnapshot({
      features: [makeFeature("alpha", { support: readySupport })],
      usage: usageWithOldSafari(4),
    }),
    "2026-01-12T00:00:00.000Z",
  );
  const watch = makeWatch({ features: ["alpha"], minCoverage: 95, cadence: "weekly" });
  const result = deriveFeedEvents([t0, t1, t2], watch);
  expect(result.ok).toBe(true);
  if (!result.ok) return;
  expect(result.events).toHaveLength(1);
  expect(result.events[0]).toMatchObject({
    type: "ready",
    featureId: "alpha",
    publishedAt: t1.publishedAt,
    snapshotId: t1.contentHash,
  });
  expect(result.events[0]!.data).toMatchObject({ minCoverage: 95, nativeCoveragePct: 96 });
});

test("watchlists resolve moved aliases and unknown watches fail with field errors", async () => {
  const { t2, suite } = await history();
  const withAlias = await envelope(
    {
      ...t2.payload,
      aliases: { old: { kind: "moved", targets: ["alpha"] } },
    },
    "2026-01-12T00:00:00.000Z",
  );
  const previous = await envelope(
    makeSnapshot({
      features: [makeFeature("alpha", { support: suite.blockedSupport })],
      usage: suite.usage,
      aliases: { old: { kind: "moved", targets: ["alpha"] } },
    }),
    "2026-01-08T00:00:00.000Z",
  );
  const aliased = deriveFeedEvents([previous, withAlias], makeWatch({ features: ["old"] }));
  expect(aliased.ok).toBe(true);
  if (aliased.ok) {
    expect(aliased.resolvedFeatureIds).toEqual(["alpha"]);
    expect(aliased.events.every((event) => event.featureId === "alpha")).toBe(true);
  }

  const bad = deriveFeedEvents([t2], makeWatch({ features: ["does-not-exist"], q: "banana" }));
  expect(bad.ok).toBe(false);
  if (!bad.ok) {
    expect(bad.errors.map((error) => error.field).sort()).toEqual(["features", "q"]);
  }
});

test("selectFeedRefs returns only the snapshots a window needs", async () => {
  const { t0, t1, t2 } = await history();
  const three = [t0, t1, t2];
  expect(selectFeedRefs(three, "instant").map((ref) => ref.publishedAt)).toEqual([
    t1.publishedAt,
    t2.publishedAt,
  ]);
  expect(selectFeedRefs(three, "weekly").map((ref) => ref.publishedAt)).toEqual([
    t0.publishedAt,
    t1.publishedAt,
    t2.publishedAt,
  ]);

  const windowed: SnapshotEnvelope<Snapshot>[] = selectFeedRefs(three, "weekly").map((ref) =>
    three.find((entry) => entry.key === ref.key)!,
  );
  const full = deriveFeedEvents(
    three,
    makeWatch({ features: ["alpha", "beta"], cadence: "weekly" }),
  );
  const partial = deriveFeedEvents(
    windowed,
    makeWatch({ features: ["alpha", "beta"], cadence: "weekly" }),
  );
  expect(full.ok && partial.ok && partial.events.map((event) => event.id)).toEqual(
    full.ok ? full.events.map((event) => event.id) : [],
  );
});
