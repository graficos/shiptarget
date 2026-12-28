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

test("canonical feature URL renders a minimal feature page with escaped fields", async () => {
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
  const response = await request("/features/alpha", store);
  expect(response.status).toBe(200);
  expect(response.headers.get("content-type")).toBe("text/html; charset=utf-8");
  expect(response.headers.get("cache-control")).toBe("public, max-age=300, s-maxage=3600");
  expect(response.headers.get("x-shiptarget-snapshot")).toMatch(/^[0-9a-f]{64}$/);

  const body = await response.text();
  expect(body).toContain("<h1>Alpha &lt;script&gt;&quot;&amp;</h1>");
  expect(body).not.toContain("<script>");
  expect(body).toContain("<p>An alpha feature</p>");
  expect(body).toContain("Baseline widely available since 2024-01-01");
  expect(body).toContain('<th scope="row">Chrome</th><td>120</td>');
  expect(body).toContain('<th scope="row">Safari</th><td>17.4</td>');
  expect(body).toContain('<th scope="row">Firefox</th><td>Not supported</td>');
  expect(body).toContain("Fixture data");
  expect(body).toContain('href="/api/meta"');
});

test("moved aliases permanently redirect to the canonical feature", async () => {
  const store = await seed({
    aliases: {
      old: { kind: "moved", targets: ["alpha"] },
      older: { kind: "moved", targets: ["old"] },
    },
  });

  const moved = await request("/features/old?utm_source=feed", store);
  expect(moved.status).toBe(301);
  expect(moved.headers.get("location")).toBe("/features/alpha?utm_source=feed");
  expect(await moved.text()).toBe("");

  const nested = await request("/features/older", store);
  expect(nested.status).toBe(301);
  expect(nested.headers.get("location")).toBe("/features/alpha");
});

test("split aliases disambiguate; splits collapsing to one canonical feature redirect", async () => {
  const store = await seed({
    aliases: {
      old: { kind: "moved", targets: ["alpha"] },
      both: { kind: "split", targets: ["alpha", "beta"] },
      collapsed: { kind: "split", targets: ["old", "alpha"] },
    },
  });

  const split = await request("/features/both", store);
  expect(split.status).toBe(200);
  const body = await split.text();
  expect(body).toContain("Feature split");
  expect(body).toContain('href="/features/alpha"');
  expect(body).toContain('href="/features/beta"');
  expect(body).toContain("<code>both</code>");

  const collapsed = await request("/features/collapsed", store);
  expect(collapsed.status).toBe(301);
  expect(collapsed.headers.get("location")).toBe("/features/alpha");
});

test("unknown, malformed and empty feature paths return HTML errors without caching", async () => {
  const store = await seed();
  for (const path of [
    "/features",
    "/features/",
    "/features/missing",
    "/features/alpha/extra",
    "/features/%E0%A4%A",
  ]) {
    const response = await request(path, store);
    expect(response.status, path).toBe(404);
    expect(response.headers.get("content-type"), path).toBe("text/html; charset=utf-8");
    expect(response.headers.get("cache-control"), path).toBe("no-store");
    expect(await response.text(), path).toContain("Feature not found");
  }

  const missing = await request("/features/missing", store);
  expect(await missing.text()).toContain("<code>missing</code>");

  const empty = await request("/features/alpha", new MemorySnapshotStore<Snapshot>());
  expect(empty.status).toBe(503);
  expect(empty.headers.get("content-type")).toBe("text/html; charset=utf-8");
  expect(await empty.text()).toContain("No snapshots are published yet");
});
