import { expect, test } from "vite-plus/test";
import { snapshotsToPrune } from "../src/retention.ts";

function key(day: number, hour = 13): string {
  const date = `202612${String(day).padStart(2, "0")}`;
  const time = `${String(hour).padStart(2, "0")}1700000`;
  return `snapshots/v1/${date}-${time}Z-${String(day).padStart(64, "0")}.json`;
}

test("keeps the trailing 7-day window plus its boundary snapshot", () => {
  const keys = Array.from({ length: 20 }, (_, index) => key(index + 1));
  const prune = snapshotsToPrune(keys);
  expect(prune).toEqual(Array.from({ length: 12 }, (_, index) => key(index + 1)));
  expect(prune).toHaveLength(12);
});

test("keeps an older boundary across a gap and the latest pair for instant feeds", () => {
  const older = key(1);
  const boundary = key(5);
  const latest = key(20);
  expect(snapshotsToPrune([latest, boundary, older])).toEqual([older]);
  expect(snapshotsToPrune([latest, older])).toEqual([]);
  expect(snapshotsToPrune([latest])).toEqual([]);
});

test("ignores malformed keys and preserves a snapshot at the window edge", () => {
  const malformed = "snapshots/v1/not-a-snapshot.json";
  const beforeBoundary = key(1);
  const boundary = key(2);
  const latest = key(9);
  expect(snapshotsToPrune([malformed, latest, boundary, beforeBoundary])).toEqual([beforeBoundary]);
  expect(snapshotsToPrune([malformed])).toEqual([]);
});
