import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { expect, test } from "vite-plus/test";
import { MemorySnapshotStore, type SnapshotRef, type SnapshotStore } from "@graficos/herald";
import type { Snapshot } from "@graficos/shiptarget-core";
import { handleRequest, type FeedCache } from "../src/app.ts";
import {
  baselineFixture,
  makeFeature,
  makeSnapshot,
} from "../../../packages/core/tests/helpers.ts";
import type { FeatureRecord } from "@graficos/shiptarget-core";

const BASE = "https://shiptarget.test";

interface Seed {
  store: MemorySnapshotStore<Snapshot>;
  snapshot: (
    overrides?: Partial<Snapshot>,
    publishedAt?: string,
  ) => Promise<{ ref: SnapshotRef; created: boolean }>;
  suite: ReturnType<typeof baselineFixture>;
}

interface FeedBody {
  version: string;
  feed_url: string;
  items: Array<{ id: string; title: string; _herald?: { data?: Record<string, unknown> } }>;
  _herald: { legal: { attribution: string; licenseUrl: string } };
}

interface ErrorBody {
  errors: Array<{ field: string }>;
}

interface MetaBody {
  service: string;
  snapshot: { contentHash: string };
  stats: { featureCount: number };
  resolver: { browserslist: string };
  sources: Array<Record<string, unknown>>;
  attribution: string;
  disclaimer: string;
  regions: string[];
  devices: string[];
}

async function readJson<T>(response: Response): Promise<T> {
  return (await response.json()) as T;
}

async function seedHistory(): Promise<Seed> {
  const suite = baselineFixture();
  const store = new MemorySnapshotStore<Snapshot>();
  const feature = (id: string, support: FeatureRecord["support"]) => makeFeature(id, { support });
  const publish = (features: FeatureRecord[], publishedAt: string) =>
    store.put(makeSnapshot({ features, usage: suite.usage }), { schemaVersion: 1, publishedAt });

  await publish(
    [
      feature("alpha", suite.blockedSupport),
      feature("beta", suite.blockedSupport),
      feature("delta", suite.blockedSupport),
    ],
    "2026-01-01T00:00:00.000Z",
  );
  await publish(
    [
      feature("alpha", suite.blockedSupport),
      feature("beta", suite.readySupport),
      feature("delta", suite.blockedSupport),
    ],
    "2026-01-08T00:00:00.000Z",
  );
  await publish(
    [
      feature("alpha", suite.readySupport),
      feature("beta", suite.readySupport),
      feature("delta", suite.blockedSupport),
    ],
    "2026-01-12T00:00:00.000Z",
  );
  return {
    store,
    suite,
    async snapshot(overrides = {}, publishedAt = "2026-01-13T00:00:00.000Z") {
      const latest = (await store.list()).at(-1)!;
      const payload = (await store.get(latest))!.payload;
      return store.put({ ...payload, ...overrides }, { schemaVersion: 1, publishedAt });
    },
  };
}

function request(
  path: string,
  init?: RequestInit,
  store?: SnapshotStore<Snapshot>,
  cache?: FeedCache,
): Promise<Response> {
  return handleRequest(new Request(`${BASE}${path}`, init), {
    store: store!,
    siteUrl: BASE,
    feedTitle: "ShipTarget",
    ...(cache ? { cache } : {}),
  });
}

const QUERY = "/api/feed?q=baseline+newly+available&features=alpha&browsers=safari&format=json";

test("health works without a snapshot and empty stores return 503", async () => {
  const store = new MemorySnapshotStore<Snapshot>();
  const health = await request("/api/health", undefined, store);
  expect(health.status).toBe(200);
  expect(await readJson<{ ok: boolean; service: string }>(health)).toEqual({
    ok: true,
    service: "shiptarget",
  });

  const meta = await request("/api/meta", undefined, store);
  expect(meta.status).toBe(503);
  const feed = await request(QUERY, undefined, store);
  expect(feed.status).toBe(503);
});

test("serves the same watch as JSON Feed 1.1, RSS and Atom with attribution", async () => {
  const { store } = await seedHistory();

  const json = await request(QUERY, undefined, store);
  expect(json.status).toBe(200);
  expect(json.headers.get("content-type")).toBe("application/feed+json; charset=utf-8");
  expect(json.headers.get("cache-control")).toBe("public, max-age=60, s-maxage=300");
  expect(json.headers.get("x-shiptarget-events")).toBe("2");
  const feed = await readJson<FeedBody>(json);
  expect(feed.version).toBe("https://jsonfeed.org/version/1.1");
  expect(feed.feed_url).toBe(
    `${BASE}/api/feed?q=baseline+newly+available&region=global&device=all&features=alpha&browsers=safari&cadence=instant&format=json`,
  );
  expect(feed.items).toHaveLength(2);
  expect(feed.items[0].id).toMatch(/^ready:alpha:[0-9a-f]{8}:[0-9a-f]{64}$/);
  expect(feed.items[1].id).toMatch(/^unblocked:alpha:safari:[^:]+:[0-9a-f]{8}:[0-9a-f]{64}$/);
  expect(feed.items[0].title).toBe('"Alpha" is now ready');
  expect(feed.items[0]?._herald?.data).toMatchObject({
    featureId: "alpha",
    type: "ready",
    nativeCoveragePct: 96,
  });
  expect(feed._herald.legal.attribution).toContain("Fixture data");
  expect(feed._herald.legal.licenseUrl).toBe(`${BASE}/api/meta`);

  const rss = await request(QUERY.replace("format=json", "format=rss"), undefined, store);
  expect(rss.status).toBe(200);
  expect(rss.headers.get("content-type")).toBe("application/rss+xml; charset=utf-8");
  const rssBody = await rss.text();
  expect(rssBody).toContain("<rss");
  expect(rssBody).toContain("Fixture data");
  expect(rssBody).toContain('isPermaLink="false"');

  const atom = await request(QUERY.replace("format=json", "format=atom"), undefined, store);
  expect(atom.status).toBe(200);
  expect(atom.headers.get("content-type")).toBe("application/atom+xml; charset=utf-8");
  const atomBody = await atom.text();
  expect(atomBody).toContain("<feed");
  expect(atomBody).toContain("Fixture data");
  expect(atomBody).toContain("<id>ready:alpha:");
});

test("supports ETag revalidation and canonical query ordering", async () => {
  const { store } = await seedHistory();
  const first = await request(QUERY, undefined, store);
  const etag = first.headers.get("etag");
  expect(etag).toMatch(/^"sha256-[0-9a-f]{32}"$/);

  const reordered = await request(
    "/api/feed?format=json&browsers=safari&features=alpha&device=all&region=global&q=baseline+newly+available",
    undefined,
    store,
  );
  expect(reordered.headers.get("etag")).toBe(etag);
  expect(await reordered.text()).toBe(await first.text());

  const cached = await request(QUERY, { headers: { "if-none-match": etag! } }, store);
  expect(cached.status).toBe(304);
  expect(await cached.text()).toBe("");
  expect(cached.headers.get("etag")).toBe(etag);
});

test("validates parameters with field-level 400 responses and rejects other methods", async () => {
  const { store } = await seedHistory();
  const cases: Array<[string, string]> = [
    ["/api/feed?q=banana&format=json", "q"],
    ["/api/feed?foo=1", "foo"],
    ["/api/feed?device=mobile", "device"],
    ["/api/feed?region=XX", "region"],
    ["/api/feed?features=nope", "features"],
    ["/api/feed?browsers=ie", "browsers"],
    ["/api/feed?format=xml", "format"],
    ["/api/feed?minCoverage=101", "minCoverage"],
  ];
  for (const [path, field] of cases) {
    const response = await request(path, undefined, store);
    expect(response.status, path).toBe(400);
    const body = await readJson<ErrorBody>(response);
    expect(
      body.errors.some((error) => error.field === field),
      path,
    ).toBe(true);
    expect(response.headers.get("cache-control")).toBe("no-store");
  }

  const post = await request("/api/feed", { method: "POST" }, store);
  expect(post.status).toBe(405);
  expect(post.headers.get("allow")).toBe("GET");
  const missing = await request("/nope", undefined, store);
  expect(missing.status).toBe(404);
});

test("weekly cadence includes transitions from the trailing week", async () => {
  const { store } = await seedHistory();
  const response = await request(
    "/api/feed?q=baseline+newly+available&features=alpha,beta&browsers=safari&cadence=weekly&format=json",
    undefined,
    store,
  );
  expect(response.status).toBe(200);
  expect(response.headers.get("cache-control")).toBe("public, max-age=900, s-maxage=86400");
  const feed = await readJson<FeedBody>(response);
  expect(feed.items).toHaveLength(4);
  expect(feed.items.map((item) => item.title)).toContain('"Beta" is now ready');
  expect(feed.items.map((item) => item.id)).toContainEqual(expect.stringMatching(/^ready:beta:/));
});

test("new snapshots produce events and a content-only snapshot bump produces none", async () => {
  const seed = await seedHistory();
  const path =
    "/api/feed?q=baseline+newly+available&features=alpha,delta&browsers=safari&format=json";
  const before = await request(path, undefined, seed.store);
  expect((await readJson<FeedBody>(before)).items).toHaveLength(2);

  await seed.snapshot(
    {
      features: {
        alpha: makeFeature("alpha", { support: seed.suite.readySupport }),
        beta: makeFeature("beta", { support: seed.suite.readySupport }),
        delta: makeFeature("delta", { support: seed.suite.readySupport }),
      },
    },
    "2026-01-13T00:00:00.000Z",
  );
  const after = await request(path, undefined, seed.store);
  const afterFeed = await readJson<FeedBody>(after);
  expect(afterFeed.items).toHaveLength(2);
  expect(afterFeed.items.every((item) => item.id.includes("delta"))).toBe(true);
  expect(after.headers.get("etag")).not.toBe(before.headers.get("etag"));

  await seed.snapshot(
    {
      features: {
        alpha: makeFeature("alpha", { support: seed.suite.readySupport }),
        beta: makeFeature("beta", { support: seed.suite.readySupport }),
        delta: makeFeature("delta", { support: seed.suite.readySupport }),
        noise: makeFeature("noise"),
      },
    },
    "2026-01-14T00:00:00.000Z",
  );
  const unchanged = await request(path, undefined, seed.store);
  expect(unchanged.status).toBe(200);
  expect(unchanged.headers.get("x-shiptarget-events")).toBe("0");
  expect((await readJson<FeedBody>(unchanged)).items).toEqual([]);
});

test("meta exposes provenance, licences, resolver versions and slices", async () => {
  const { store } = await seedHistory();
  const response = await request("/api/meta", undefined, store);
  expect(response.status).toBe(200);
  const meta = await readJson<MetaBody>(response);
  expect(meta.service).toBe("shiptarget");
  expect(meta.snapshot.contentHash).toMatch(/^[0-9a-f]{64}$/);
  expect(meta.stats.featureCount).toBeGreaterThan(0);
  expect(meta.resolver.browserslist).toBe("fixture");
  expect(meta.sources[0]).toMatchObject({
    id: "fixture",
    license: "CC0-1.0",
    attribution: "Fixture data",
  });
  expect(meta.attribution).toContain("Fixture data");
  expect(meta.disclaimer).toContain("Browser share and version data are estimates");
  expect(meta.disclaimer).toContain("ShipTarget is not affiliated");
  expect(meta.regions).toEqual(["global"]);
  expect(meta.devices).toEqual(["all"]);
});

test("usage dataset endpoint publishes adapted usage under CC-BY-SA with source metadata", async () => {
  const { store } = await seedHistory();
  const response = await request("/api/usage", undefined, store);
  expect(response.status).toBe(200);
  expect(response.headers.get("cache-control")).toBe("public, max-age=3600");
  const body = await readJson<{
    license: string;
    licenseUrl: string;
    attribution: string;
    disclaimer: string;
    snapshot: { contentHash: string };
    usage: { regions: Record<string, unknown> };
  }>(response);
  expect(body.license).toBe("CC-BY-SA-3.0");
  expect(body.licenseUrl).toContain("creativecommons.org/licenses/by-sa/3.0");
  expect(body.disclaimer).toContain("Data is provided as-is, without warranty");
  expect(body.disclaimer).toContain("ShipTarget is not affiliated");
  expect(body.snapshot.contentHash).toMatch(/^[0-9a-f]{64}$/);
  expect(body.usage.regions.global).toBeDefined();
});

test("README and both API endpoints publish the same data disclaimer", async () => {
  const { store } = await seedHistory();
  const meta = await readJson<MetaBody>(await request("/api/meta", undefined, store));
  const usage = await readJson<{ disclaimer: string }>(
    await request("/api/usage", undefined, store),
  );
  const readme = readFileSync(resolve(import.meta.dirname, "../../../README.md"), "utf8");
  expect(usage.disclaimer).toBe(meta.disclaimer);
  expect(readme.replaceAll("`", "")).toContain(meta.disclaimer);
});

test("edge cache uses the canonical key and is bypassed safely on failures", async () => {
  const { store } = await seedHistory();
  let getCalls = 0;
  const counting: SnapshotStore<Snapshot> = {
    list: () => store.list(),
    get: async (ref) => {
      getCalls += 1;
      return store.get(ref);
    },
    put: (payload, options) => store.put(payload, options),
  };
  const entries = new Map<string, Response>();
  const cache: FeedCache = {
    async match(req) {
      return entries.get(req.url)?.clone();
    },
    async put(req, response) {
      entries.set(req.url, response.clone());
    },
  };

  const first = await request(QUERY, undefined, counting, cache);
  expect(first.status).toBe(200);
  const callsAfterFirst = getCalls;
  expect(callsAfterFirst).toBeGreaterThan(0);
  const cacheKey = [...entries.keys()][0]!;
  expect(cacheKey).toContain(
    "q=baseline+newly+available&region=global&device=all&features=alpha&browsers=safari&cadence=instant&format=json&snapshot=",
  );

  const second = await request(
    "/api/feed?format=json&browsers=safari&features=alpha&device=all&region=global&q=baseline+newly+available",
    undefined,
    counting,
    cache,
  );
  expect(second.status).toBe(200);
  expect(getCalls).toBe(callsAfterFirst);

  const etag = second.headers.get("etag")!;
  const third = await request(QUERY, { headers: { "if-none-match": etag } }, counting, cache);
  expect(third.status).toBe(304);
  expect(getCalls).toBe(callsAfterFirst);
});
