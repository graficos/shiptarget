import {
  createEtag,
  etagMatches,
  renderFeed,
  type FeedItem,
  type FeedMeta,
  type SnapshotEnvelope,
  type SnapshotRef,
  type SnapshotStore,
} from "@graficos/herald";
import {
  BROWSER_LABELS,
  SUPPORT_BROWSERS,
  deriveFeedEvents,
  parseWatchParams,
  resolveFeatureIds,
  selectFeedRefs,
  watchSearchParams,
  type ChangeEvent,
  type FeatureBaseline,
  type FeatureRecord,
  type FieldError,
  type Snapshot,
  type SourceInfo,
  type Watch,
} from "@graficos/shiptarget-core";

export interface FeedCache {
  match(request: Request): Promise<Response | undefined>;
  put(request: Request, response: Response): Promise<void>;
}

export interface HandlerOptions {
  store: SnapshotStore<Snapshot>;
  siteUrl: string;
  feedTitle?: string;
  cache?: FeedCache;
}

const JSON_HEADERS = {
  "content-type": "application/json; charset=utf-8",
  "access-control-allow-origin": "*",
};

const CANIUSE_DATA_DISCLAIMER =
  "Browser share and version data are estimates, not measurements of your own visitors. Usage data comes from caniuse-lite, which credits Statcounter Global Stats and states that mobile version figures are extrapolated from other sources. The adapted usage dataset, attribution and change notes are published at /api/usage; source versions and licences are listed at /api/meta. Coverage percentages are estimates and may be wrong or incomplete. Data is provided as-is, without warranty; see the licence links. ShipTarget is not affiliated with, sponsored by or endorsed by Google, W3C, the WebDX Community Group, Baseline, caniuse, Statcounter, Cloudflare, Akamai or RUM Archive.";

const HYBRID_DATA_DISCLAIMER =
  "Browser share and version data are estimates, not measurements of your own visitors. Usage data combines caniuse-lite (caniuse.com, CC-BY-4.0; Statcounter Global Stats, CC-BY-SA-3.0) and RUM Archive (CC-BY-SA-4.0, data from Cloudflare RUM / Cloudflare BEACON) and is published as an adapted dataset under CC-BY-SA-4.0 at /api/usage, which lists the sources, changes and attribution. Device slices come from RUM Archive's sampled traffic and are not a global census. all slices come from caniuse-lite with a different sample; do not add them to device slices. Coverage percentages are estimates and may be wrong or incomplete. Data is provided as-is, without warranty; see the licence links. ShipTarget is not affiliated with, sponsored by or endorsed by Google, W3C, the WebDX Community Group, Baseline, caniuse, Statcounter, Cloudflare, Akamai or RUM Archive.";

const CANIUSE_LICENSE_NOTES =
  "The adapted usage dataset is published under CC-BY-SA-3.0 with attribution to Statcounter Global Stats and caniuse.com.";

const HYBRID_LICENSE_NOTES =
  "The combined adapted usage dataset is published under CC-BY-SA-4.0. CC-BY-SA-3.0 source terms apply to the caniuse-lite/Statcounter-derived all slices; CC-BY-SA-4.0 source terms apply to the RUM Archive device slices and the combined dataset.";

function isHybridSnapshot(snapshot: Snapshot): boolean {
  return snapshot.sources.some((source) => source.id === "rum-archive");
}

function disclaimerFor(snapshot: Snapshot): string {
  return isHybridSnapshot(snapshot) ? HYBRID_DATA_DISCLAIMER : CANIUSE_DATA_DISCLAIMER;
}

function usageSourceView(source: SourceInfo): Record<string, unknown> {
  return {
    id: source.id,
    name: source.name,
    version: source.version,
    url: source.url,
    packageLicense: source.license,
    packageLicenseUrl: source.licenseUrl,
    attribution: source.attribution,
    ...(source.usageLicense
      ? {
          usageLicense: source.usageLicense,
          usageLicenseUrl: source.usageLicenseUrl,
          usageAttribution: source.usageAttribution ?? source.attribution,
        }
      : {}),
    ...(source.usageLicenseNotes ? { usageLicenseNotes: source.usageLicenseNotes } : {}),
    ...(source.notes ? { modifications: source.notes } : {}),
  };
}

function json(status: number, body: unknown, extraHeaders: Record<string, string> = {}): Response {
  return new Response(`${JSON.stringify(body, null, 2)}\n`, {
    status,
    headers: { ...JSON_HEADERS, ...extraHeaders },
  });
}

function errorResponse(status: number, error: string, errors: FieldError[]): Response {
  return json(status, { error, errors }, { "cache-control": "no-store" });
}

function sortRefs(refs: SnapshotRef[]): SnapshotRef[] {
  return [...refs].sort(
    (left, right) =>
      Date.parse(right.publishedAt) - Date.parse(left.publishedAt) ||
      right.key.localeCompare(left.key),
  );
}

function attributionLine(snapshot: Snapshot): string {
  return snapshot.sources
    .map(
      (source) =>
        `${source.name} ${source.version}: ${source.attribution} [${source.license}${
          source.usageLicense
            ? `; usage data ${source.usageLicense} (${source.usageAttribution ?? source.attribution})`
            : ""
        }]`,
    )
    .join(" · ");
}

function feedMeta(
  options: HandlerOptions,
  watch: Watch,
  snapshot: Snapshot,
  latest: SnapshotEnvelope<Snapshot>,
  origin: string,
): FeedMeta {
  const site = options.siteUrl.replace(/\/+$/, "");
  const feedUrl = `${origin}/api/feed?${watchSearchParams(watch).toString()}`;
  const description = `Changes for q="${watch.q}" in ${watch.region}/${watch.device}${
    watch.minCoverage === undefined ? "" : ` with at least ${watch.minCoverage}% native coverage`
  } (${watch.cadence} window).`;
  return {
    title: `${options.feedTitle ?? "ShipTarget"} — ${watch.q}`,
    description,
    homeUrl: site,
    feedUrl,
    id: feedUrl,
    language: "en",
    updatedAt: latest.publishedAt,
    attribution: attributionLine(snapshot),
    license: "Mixed data licenses; see /api/meta and attribution",
    licenseUrl: `${site}/api/meta`,
    authors: [{ name: options.feedTitle ?? "ShipTarget", url: site }],
  };
}

function feedItem(event: ChangeEvent, siteUrl: string): FeedItem {
  const site = siteUrl.replace(/\/+$/, "");
  return {
    id: event.id,
    title: event.title,
    url: `${site}/features/${encodeURIComponent(event.featureId)}`,
    publishedAt: event.publishedAt,
    summary: event.summary,
    tags: event.tags,
    data: { ...event.data, eventId: event.id, snapshotId: event.snapshotId },
  };
}

function cacheControlFor(watch: Watch): string {
  return watch.cadence === "weekly"
    ? "public, max-age=900, s-maxage=86400"
    : "public, max-age=60, s-maxage=300";
}

function notModified(etag: string, cacheControl: string): Response {
  return new Response(null, { status: 304, headers: { etag, "cache-control": cacheControl } });
}

const HTML_HEADERS = {
  "content-type": "text/html; charset=utf-8",
  "x-content-type-options": "nosniff",
};

const HTML_CACHE_CONTROL = "public, max-age=300, s-maxage=3600";

const HTML_ESCAPES: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => HTML_ESCAPES[char]!);
}

function htmlDocument(title: string, body: string): string {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(title)}</title>
</head>
<body>
<main>
${body}
</main>
</body>
</html>
`;
}

function htmlResponse(
  status: number,
  title: string,
  body: string,
  extraHeaders: Record<string, string> = {},
): Response {
  return new Response(htmlDocument(title, body), {
    status,
    headers: { ...HTML_HEADERS, ...extraHeaders },
  });
}

function featurePath(id: string): string {
  return `/features/${encodeURIComponent(id)}`;
}

function baselineText(baseline: FeatureBaseline): string {
  if (baseline.status === "widely") {
    return `Baseline widely available${baseline.highDate ? ` since ${baseline.highDate}` : ""}`;
  }
  if (baseline.status === "newly") {
    return `Baseline newly available${baseline.lowDate ? ` since ${baseline.lowDate}` : ""}`;
  }
  return "Limited availability";
}

function featurePage(snapshot: Snapshot, feature: FeatureRecord): string {
  const rows = SUPPORT_BROWSERS.map((browser) => {
    const version = feature.support[browser];
    return `<tr><th scope="row">${escapeHtml(BROWSER_LABELS[browser])}</th><td>${
      version ? escapeHtml(version) : "Not supported"
    }</td></tr>`;
  }).join("\n");
  return `<h1>${escapeHtml(feature.name)}</h1>
${feature.description ? `<p>${escapeHtml(feature.description)}</p>\n` : ""}<p>${escapeHtml(
    baselineText(feature.baseline),
  )}</p>
<h2>Browser support</h2>
<table>
<thead><tr><th scope="col">Browser</th><th scope="col">Supported since</th></tr></thead>
<tbody>
${rows}
</tbody>
</table>
<footer><p>Data: ${escapeHtml(attributionLine(snapshot))} · <a href="/api/meta">Sources and licences</a></p></footer>`;
}

function featureHeaders(
  latestRef: SnapshotRef,
  extraHeaders: Record<string, string> = {},
): Record<string, string> {
  return {
    ...extraHeaders,
    "cache-control": HTML_CACHE_CONTROL,
    "x-shiptarget-snapshot": latestRef.contentHash,
  };
}

async function handleFeature(url: URL, options: HandlerOptions): Promise<Response> {
  const refs = sortRefs(await options.store.list());
  if (refs.length === 0) {
    return htmlResponse(
      503,
      "Service unavailable — ShipTarget",
      "<h1>Service unavailable</h1>\n<p>No snapshots are published yet.</p>",
      { "cache-control": "no-store" },
    );
  }
  const latestRef = refs[0]!;
  const latest = await options.store.get(latestRef);
  if (!latest) {
    return htmlResponse(
      503,
      "Service unavailable — ShipTarget",
      "<h1>Service unavailable</h1>\n<p>Latest snapshot data is unavailable.</p>",
      { "cache-control": "no-store" },
    );
  }
  const snapshot = latest.payload;
  const rawId = url.pathname.startsWith("/features/")
    ? url.pathname.slice("/features/".length)
    : "";
  let id: string | null = null;
  if (rawId !== "" && !rawId.includes("/")) {
    try {
      id = decodeURIComponent(rawId);
    } catch {
      id = null;
    }
  }
  if (!id) {
    return htmlResponse(
      404,
      "Feature not found — ShipTarget",
      "<h1>Feature not found</h1>\n<p>No feature ID was given.</p>",
      { "cache-control": "no-store" },
    );
  }
  const ids = resolveFeatureIds(snapshot, id);
  if (ids.length === 0) {
    return htmlResponse(
      404,
      "Feature not found — ShipTarget",
      `<h1>Feature not found</h1>\n<p>No feature with ID <code>${escapeHtml(id)}</code> exists in the current snapshot.</p>`,
      { "cache-control": "no-store" },
    );
  }
  if (ids.length === 1) {
    const canonicalId = ids[0]!;
    if (canonicalId !== id) {
      return new Response(null, {
        status: 301,
        headers: featureHeaders(latestRef, {
          location: `${featurePath(canonicalId)}${url.search}`,
        }),
      });
    }
    const feature = snapshot.features[canonicalId]!;
    return htmlResponse(
      200,
      `${feature.name} — ShipTarget`,
      featurePage(snapshot, feature),
      featureHeaders(latestRef),
    );
  }
  const choices = ids
    .map((targetId) => {
      const feature = snapshot.features[targetId]!;
      return `<li><a href="${featurePath(targetId)}">${escapeHtml(feature.name)}</a> <code>${escapeHtml(targetId)}</code></li>`;
    })
    .join("\n");
  return htmlResponse(
    200,
    "Feature split — ShipTarget",
    `<h1>Feature split</h1>\n<p><code>${escapeHtml(id)}</code> was split into several features. Choose one:</p>\n<ul>\n${choices}\n</ul>`,
    featureHeaders(latestRef),
  );
}

async function handleFeed(request: Request, url: URL, options: HandlerOptions): Promise<Response> {
  const parsed = parseWatchParams(url.searchParams);
  if (!parsed.ok) return errorResponse(400, "Invalid feed parameters", parsed.errors);
  const { watch } = parsed;

  const refs = sortRefs(await options.store.list());
  if (refs.length === 0) return errorResponse(503, "No snapshots published", []);
  const latestRef = refs[0]!;
  const cacheControl = cacheControlFor(watch);
  const canonicalQuery = watchSearchParams(watch).toString();
  const cacheKeyUrl = `${url.origin}/api/feed?${canonicalQuery}&snapshot=${latestRef.contentHash}`;
  const cacheKey = new Request(cacheKeyUrl, { method: "GET" });
  const ifNoneMatch = request.headers.get("if-none-match");

  if (options.cache) {
    try {
      const cached = await options.cache.match(cacheKey);
      if (cached) {
        const cachedEtag = cached.headers.get("etag");
        if (cachedEtag && etagMatches(ifNoneMatch, cachedEtag))
          return notModified(cachedEtag, cacheControl);
        return cached;
      }
    } catch {
      // Edge cache is best effort; a cache failure falls through to R2.
    }
  }

  const windowRefs = selectFeedRefs(refs, watch.cadence);
  const loaded = await Promise.all(windowRefs.map((ref) => options.store.get(ref)));
  const envelopes = loaded.filter((entry): entry is SnapshotEnvelope<Snapshot> => entry !== null);
  const latest = envelopes.find((entry) => entry.key === latestRef.key);
  if (!latest) return errorResponse(503, "Latest snapshot data is unavailable", []);

  const derived = deriveFeedEvents(envelopes, watch);
  if (!derived.ok) return errorResponse(400, "Invalid feed parameters", derived.errors);

  const { body, contentType } = renderFeed(
    watch.format,
    feedMeta(options, watch, latest.payload, latest, url.origin),
    derived.events.map((event) => feedItem(event, options.siteUrl)),
  );
  const etag = await createEtag(body);
  if (etagMatches(ifNoneMatch, etag)) return notModified(etag, cacheControl);

  const response = new Response(body, {
    status: 200,
    headers: {
      "content-type": contentType,
      etag,
      "cache-control": cacheControl,
      "access-control-allow-origin": "*",
      "x-shiptarget-snapshot": latest.contentHash,
      "x-shiptarget-events": String(derived.events.length),
    },
  });
  if (options.cache) {
    try {
      await options.cache.put(cacheKey, response.clone());
    } catch {
      // Best effort.
    }
  }
  return response;
}

async function handleUsage(options: HandlerOptions): Promise<Response> {
  const refs = sortRefs(await options.store.list());
  if (refs.length === 0) return errorResponse(503, "No snapshots published", []);
  const latestRef = refs[0]!;
  const latest = await options.store.get(latestRef);
  if (!latest) return errorResponse(503, "Latest snapshot data is unavailable", []);
  const usageSources = latest.payload.sources.filter((source) => source.usageLicense !== undefined);
  const usageSource = usageSources[0];
  const license = usageSource?.usageLicense ?? "CC-BY-SA-3.0";
  const licenseUrl =
    usageSource?.usageLicenseUrl ?? "https://creativecommons.org/licenses/by-sa/3.0/";
  const attribution = usageSource?.usageAttribution ?? attributionLine(latest.payload);
  const licenseNotes =
    usageSource?.usageLicenseNotes ??
    (isHybridSnapshot(latest.payload) ? HYBRID_LICENSE_NOTES : CANIUSE_LICENSE_NOTES);
  return json(
    200,
    {
      license,
      licenseUrl,
      attribution,
      disclaimer: disclaimerFor(latest.payload),
      licenseNotes,
      source: usageSource ? usageSourceView(usageSource) : null,
      sources: usageSources.map((source) => usageSourceView(source)),
      snapshot: {
        contentHash: latestRef.contentHash,
        publishedAt: latestRef.publishedAt,
        schemaVersion: latestRef.schemaVersion,
      },
      usage: latest.payload.usage,
    },
    { "cache-control": "public, max-age=3600", "x-shiptarget-snapshot": latestRef.contentHash },
  );
}

async function handleMeta(options: HandlerOptions): Promise<Response> {
  const refs = sortRefs(await options.store.list());
  if (refs.length === 0) return errorResponse(503, "No snapshots published", []);
  const latestRef = refs[0]!;
  const latest = await options.store.get(latestRef);
  if (!latest) return errorResponse(503, "Latest snapshot data is unavailable", []);
  const regions = Object.keys(latest.payload.usage.regions).sort();
  const globalDevices = Object.keys(latest.payload.usage.regions.global?.devices ?? {});
  return json(
    200,
    {
      service: "shiptarget",
      snapshot: {
        key: latestRef.key,
        contentHash: latestRef.contentHash,
        publishedAt: latestRef.publishedAt,
        schemaVersion: latestRef.schemaVersion,
      },
      stats: latest.payload.stats,
      resolver: latest.payload.resolver,
      sources: latest.payload.sources,
      attribution: attributionLine(latest.payload),
      disclaimer: disclaimerFor(latest.payload),
      regions,
      devices: globalDevices,
    },
    { "cache-control": "public, max-age=60" },
  );
}

/** Framework-free Worker handler. Tests and local runs inject a store, site URL and optional edge cache. */
export async function handleRequest(request: Request, options: HandlerOptions): Promise<Response> {
  const url = new URL(request.url);
  if (request.method !== "GET") {
    return json(
      405,
      { error: "Method not allowed" },
      { allow: "GET", "cache-control": "no-store" },
    );
  }
  if (url.pathname === "/api/health") {
    return json(200, { ok: true, service: "shiptarget" }, { "cache-control": "no-store" });
  }
  if (url.pathname === "/api/meta") return handleMeta(options);
  if (url.pathname === "/api/usage") return handleUsage(options);
  if (url.pathname === "/api/feed") return handleFeed(request, url, options);
  if (url.pathname === "/features" || url.pathname.startsWith("/features/")) {
    return handleFeature(url, options);
  }
  return errorResponse(404, "Not found", []);
}
