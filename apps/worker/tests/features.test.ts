import { expect, test } from "vite-plus/test";
import { MemorySnapshotStore } from "@graficos/herald";
import type { FeatureAlias, FeatureRecord, Snapshot } from "@graficos/shiptarget-core";
import { handleRequest } from "../src/app.ts";
import { makeFeature, makeSnapshot } from "../../../packages/core/tests/helpers.ts";

const BASE = "https://shiptarget.test";

function request(
  path: string,
  store: MemorySnapshotStore<Snapshot>,
  init?: RequestInit,
): Promise<Response> {
  return handleRequest(new Request(`${BASE}${path}`, init), { store, siteUrl: BASE });
}

async function seed(
  input: { features?: FeatureRecord[]; aliases?: Record<string, FeatureAlias> } = {},
): Promise<MemorySnapshotStore<Snapshot>> {
  const store = new MemorySnapshotStore<Snapshot>();
  await store.put(
    makeSnapshot({
      features: input.features ?? [makeFeature("alpha"), makeFeature("beta")],
      aliases: input.aliases ?? {},
    }),
    { schemaVersion: 1, publishedAt: "2026-01-01T00:00:00.000Z" },
  );
  return store;
}

test("canonical feature URL returns JSON with name, description, baseline and support", async () => {
  const store = await seed({
    features: [
      makeFeature("alpha", {
        name: 'Alpha <script>"&',
        description: "An alpha feature",
        baseline: { status: "widely", highDate: "2024-01-01" },
        support: { chrome: "120", safari: "17.4" },
      }),
      makeFeature("beta"),
    ],
  });
  const response = await request("/api/features/alpha", store);
  expect(response.status).toBe(200);
  expect(response.headers.get("content-type")).toBe("application/json; charset=utf-8");
  expect(response.headers.get("cache-control")).toBe("public, max-age=300, s-maxage=3600");
  expect(response.headers.get("x-shiptarget-snapshot")).toMatch(/^[0-9a-f]{64}$/);

  const payload = (await response.json()) as {
    id: string;
    name: string;
    description: string;
    baseline: { status: string; highDate: string };
    support: Array<{ browser: string; label: string; version: string | null }>;
  };
  expect(payload.id).toBe("alpha");
  expect(payload.name).toBe('Alpha <script>"&');
  expect(payload.description).toBe("An alpha feature");
  expect(payload.baseline).toEqual({ status: "widely", highDate: "2024-01-01" });
  expect(payload.support).toEqual([
    { browser: "chrome", label: "Chrome", version: "120" },
    { browser: "chrome_android", label: "Chrome Android", version: null },
    { browser: "edge", label: "Edge", version: null },
    { browser: "firefox", label: "Firefox", version: null },
    { browser: "firefox_android", label: "Firefox Android", version: null },
    { browser: "safari", label: "Safari", version: "17.4" },
    { browser: "safari_ios", label: "Safari iOS", version: null },
  ]);
});

test("alias IDs redirect to the canonical /api/features path and keep the query", async () => {
  const store = await seed({
    aliases: {
      old: { kind: "moved", targets: ["alpha"] },
      older: { kind: "moved", targets: ["old"] },
    },
  });
  const moved = await request("/api/features/old?utm_source=feed", store);
  expect(moved.status).toBe(301);
  expect(moved.headers.get("location")).toBe("/api/features/alpha?utm_source=feed");

  const nested = await request("/api/features/older", store);
  expect(nested.status).toBe(301);
  expect(nested.headers.get("location")).toBe("/api/features/alpha");
});

test("ambiguous IDs return a matches list instead of a feature", async () => {
  const store = await seed({
    aliases: {
      both: { kind: "split", targets: ["alpha", "beta"] },
    },
  });
  const response = await request("/api/features/both", store);
  expect(response.status).toBe(200);
  expect(response.headers.get("content-type")).toBe("application/json; charset=utf-8");
  const payload = (await response.json()) as { matches: Array<{ id: string; name: string }> };
  expect(payload.matches).toEqual([
    { id: "alpha", name: "Alpha" },
    { id: "beta", name: "Beta" },
  ]);
});

test("invalid or unknown feature paths return JSON 404", async () => {
  const store = await seed();
  for (const path of [
    "/api/features/",
    "/api/features",
    "/api/features/missing",
    "/api/features/alpha/extra",
    "/api/features/%E0%A4%A",
  ]) {
    const response = await request(path, store);
    expect(response.status, path).toBe(404);
    expect(response.headers.get("content-type"), path).toBe("application/json; charset=utf-8");
    expect(response.headers.get("cache-control"), path).toBe("no-store");
    const payload = (await response.json()) as { error: string };
    expect(payload.error, path).toMatch(/not found/i);
  }
});

test("catalog returns versioned feature facts and aliases for the site build", async () => {
  const store = await seed({
    features: [
      makeFeature("alpha", {
        name: "Alpha",
        mdnUrl: "https://developer.mozilla.org/docs/Web/CSS/alpha",
        group: ["css", "selectors"],
        spec: ["https://drafts.csswg.org/css-alpha/"],
      }),
      makeFeature("beta"),
    ],
    aliases: { old: { kind: "moved", targets: ["alpha"] } },
  });
  const response = await request("/api/catalog", store);
  expect(response.status).toBe(200);
  expect(response.headers.get("cache-control")).toBe("public, max-age=300, s-maxage=3600");
  const payload = (await response.json()) as {
    snapshot: { hash: string; publishedAt: string };
    features: Array<{ id: string; group?: string[]; spec: string[] }>;
    aliases: Record<string, FeatureAlias>;
  };
  expect(payload.snapshot.hash).toMatch(/^[0-9a-f]{64}$/);
  expect(payload.snapshot.publishedAt).toBe("2026-01-01T00:00:00.000Z");
  expect(payload.features.map((feature) => feature.id)).toEqual(["alpha", "beta"]);
  expect(payload.features[0]?.group).toEqual(["css", "selectors"]);
  expect(payload.features[0]).toMatchObject({
    mdnUrl: "https://developer.mozilla.org/docs/Web/CSS/alpha",
  });
  expect(payload.aliases.old).toEqual({ kind: "moved", targets: ["alpha"] });
});

test("a store without snapshots returns 503", async () => {
  const empty = new MemorySnapshotStore<Snapshot>();
  const response = await request("/api/features/alpha", empty);
  expect(response.status).toBe(503);
  const payload = (await response.json()) as { error: string };
  expect(payload.error).toContain("snapshots");
});
