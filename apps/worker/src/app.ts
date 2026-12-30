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
  type FeatureRecord,
  type FieldError,
  type Snapshot,
  type SourceInfo,
  type Watch,
} from "@graficos/shiptarget-core";
import {
  buildWaitlistConfirmationEmail,
  sendWaitlistEmail,
  type WaitlistEmailConfig,
} from "./email.ts";
import type { WaitlistStore } from "./store.ts";
import { hashEmail, randomToken, sha256Hex } from "./tokens.ts";

export interface FeedCache {
  match(request: Request): Promise<Response | undefined>;
  put(request: Request, response: Response): Promise<void>;
}

export interface TurnstileOptions {
  secret?: string;
  siteKey?: string;
  expectedHostname?: string;
  fetch?: typeof fetch;
}

export interface HandlerOptions {
  store: SnapshotStore<Snapshot>;
  siteUrl: string;
  feedTitle?: string;
  cache?: FeedCache;
  waitlist?: WaitlistStore;
  turnstile?: TurnstileOptions;
  waitlistEmail?: WaitlistEmailConfig;
}

const JSON_HEADERS = {
  "content-type": "application/json; charset=utf-8",
  "access-control-allow-origin": "*",
};

const CANIUSE_DATA_DISCLAIMER =
  "Browser share and version data are statistical extrapolations from aggregate global stats. They do not measure your own visitors. Usage data comes from caniuse-lite, which credits Statcounter Global Stats and states that mobile version figures are extrapolated from other sources. The adapted usage dataset, attribution and change notes are published at /api/usage; source versions and licences are listed at /api/meta. Coverage percentages are statistical estimates and may be wrong or incomplete. Data is provided as-is, without warranty; see the licence links. ShipTarget is not affiliated with, sponsored by or endorsed by Google, W3C, the WebDX Community Group, Baseline, caniuse, Statcounter, Cloudflare, Akamai or RUM Archive.";

const HYBRID_DATA_DISCLAIMER =
  "Browser share and version data are statistical extrapolations from aggregate global stats. They do not measure your own visitors. Usage data combines caniuse-lite (caniuse.com, CC-BY-4.0; Statcounter Global Stats, CC-BY-SA-3.0) and RUM Archive (CC-BY-SA-4.0, data from Cloudflare RUM / Cloudflare BEACON) and is published as an adapted dataset under CC-BY-SA-4.0 at /api/usage, which lists the sources, changes and attribution. Device slices come from RUM Archive's sampled traffic and are not a global census. all slices come from caniuse-lite with a different sample; do not add them to device slices. Coverage percentages are statistical estimates and may be wrong or incomplete. Data is provided as-is, without warranty; see the licence links. ShipTarget is not affiliated with, sponsored by or endorsed by Google, W3C, the WebDX Community Group, Baseline, caniuse, Statcounter, Cloudflare, Akamai or RUM Archive.";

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
    watch.minCoverage === undefined
      ? ""
      : ` with at least ${watch.minCoverage}% global stats coverage`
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

const FEATURE_CACHE_CONTROL = "public, max-age=300, s-maxage=3600";

function featureJsonHeaders(
  latestRef: SnapshotRef,
  extraHeaders: Record<string, string> = {},
): Record<string, string> {
  return {
    ...extraHeaders,
    "cache-control": FEATURE_CACHE_CONTROL,
    "x-shiptarget-snapshot": latestRef.contentHash,
  };
}

function featurePayload(id: string, feature: FeatureRecord): Record<string, unknown> {
  return {
    id,
    name: feature.name,
    ...(feature.description ? { description: feature.description } : {}),
    baseline: feature.baseline,
    // label travels with the data so the site view needs no browser-name table of its own.
    support: SUPPORT_BROWSERS.map((browser) => ({
      browser,
      label: BROWSER_LABELS[browser],
      version: feature.support[browser] ?? null,
    })),
  };
}

async function handleFeature(url: URL, options: HandlerOptions): Promise<Response> {
  const refs = sortRefs(await options.store.list());
  if (refs.length === 0) {
    return errorResponse(503, "No snapshots published", []);
  }
  const latestRef = refs[0]!;
  const latest = await options.store.get(latestRef);
  if (!latest) {
    return errorResponse(503, "Latest snapshot data is unavailable", []);
  }
  const snapshot = latest.payload;
  const rawId = url.pathname.startsWith("/api/features/")
    ? url.pathname.slice("/api/features/".length)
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
    return errorResponse(404, "Feature not found: no feature ID was given", []);
  }
  const ids = resolveFeatureIds(snapshot, id);
  if (ids.length === 0) {
    return errorResponse(404, `Feature not found: no feature with ID ${id}`, []);
  }
  if (ids.length === 1) {
    const canonicalId = ids[0]!;
    if (canonicalId !== id) {
      return new Response(null, {
        status: 301,
        headers: featureJsonHeaders(latestRef, {
          location: `/api/features/${encodeURIComponent(canonicalId)}${url.search}`,
        }),
      });
    }
    const feature = snapshot.features[canonicalId]!;
    return json(200, featurePayload(canonicalId, feature), featureJsonHeaders(latestRef));
  }
  return json(
    200,
    {
      matches: ids.map((matchId) => {
        const feature = snapshot.features[matchId]!;
        return { id: matchId, name: feature.name };
      }),
    },
    featureJsonHeaders(latestRef),
  );
}

async function handleCatalog(options: HandlerOptions): Promise<Response> {
  const refs = sortRefs(await options.store.list());
  if (refs.length === 0) {
    return errorResponse(503, "No snapshots published", []);
  }
  const latestRef = refs[0]!;
  const latest = await options.store.get(latestRef);
  if (!latest) {
    return errorResponse(503, "Latest snapshot data is unavailable", []);
  }
  const snapshot = latest.payload;
  return json(
    200,
    {
      snapshot: { hash: latestRef.contentHash, publishedAt: latestRef.publishedAt },
      features: Object.values(snapshot.features)
        .map((feature) => ({
          id: feature.id,
          name: feature.name,
          description: feature.description,
          ...(feature.mdnUrl ? { mdnUrl: feature.mdnUrl } : {}),
          baseline: feature.baseline,
          support: feature.support,
          spec: feature.spec,
          ...(feature.group ? { group: feature.group } : {}),
          ...(feature.discouraged ? { discouraged: true } : {}),
        }))
        .sort((left, right) => left.id.localeCompare(right.id)),
      aliases: snapshot.aliases,
    },
    featureJsonHeaders(latestRef),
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

const WAITLIST_BODY_LIMIT = 4096;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const WAITLIST_CONFIRM_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const WAITLIST_TOKEN_MAX_LENGTH = 256;
const TURNSTILE_VERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";
const TURNSTILE_ACTION = "waitlist";

function methodNotAllowed(allow: string): Response {
  return json(405, { error: "Method not allowed" }, { allow, "cache-control": "no-store" });
}

async function readJsonBody(
  request: Request,
): Promise<{ ok: true; value: unknown } | { ok: false; response: Response }> {
  const text = await request.text();
  if (text.length > WAITLIST_BODY_LIMIT) {
    return { ok: false, response: errorResponse(413, "Waitlist request is too large", []) };
  }
  try {
    return { ok: true, value: JSON.parse(text) };
  } catch {
    return { ok: false, response: errorResponse(400, "Invalid JSON body", []) };
  }
}

interface TurnstileVerifyResult {
  success?: boolean;
  action?: string;
  hostname?: string;
}

async function verifyTurnstile(
  token: string,
  request: Request,
  options: HandlerOptions,
): Promise<boolean> {
  const config = options.turnstile;
  if (!config?.secret) return false;
  const expectedHostname = config.expectedHostname ?? new URL(options.siteUrl).hostname;
  const fetchImpl = config.fetch ?? fetch;
  const body = new URLSearchParams({ secret: config.secret, response: token });
  const remoteIp = request.headers.get("cf-connecting-ip");
  if (remoteIp) body.set("remoteip", remoteIp);
  try {
    const response = await fetchImpl(TURNSTILE_VERIFY_URL, {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      signal: AbortSignal.timeout(10_000),
      body,
    });
    if (!response.ok) return false;
    const result = (await response.json()) as TurnstileVerifyResult;
    return (
      result.success === true &&
      result.action === TURNSTILE_ACTION &&
      result.hostname === expectedHostname
    );
  } catch {
    return false;
  }
}

async function handleWaitlist(request: Request, options: HandlerOptions): Promise<Response> {
  const store = options.waitlist;
  const emailConfig = options.waitlistEmail;
  if (!store || !options.turnstile?.secret || !emailConfig?.apiKey || !emailConfig.from) {
    return errorResponse(503, "Waitlist signup is unavailable", []);
  }
  const parsed = await readJsonBody(request);
  if (!parsed.ok) return parsed.response;
  const input =
    typeof parsed.value === "object" && parsed.value !== null
      ? (parsed.value as Record<string, unknown>)
      : {};
  const email = typeof input.email === "string" ? input.email.trim().toLowerCase() : "";
  const company = typeof input.company === "string" ? input.company.trim() : "";
  const consent = input.consent === true;
  const turnstileToken = typeof input.turnstileToken === "string" ? input.turnstileToken : "";
  const errors: FieldError[] = [];
  if (email === "") {
    errors.push({ field: "email", message: "Enter your work email address." });
  } else if (email.length > 254 || !EMAIL_PATTERN.test(email)) {
    errors.push({ field: "email", message: "Enter an email address like name@company.com." });
  }
  if (company === "") {
    errors.push({ field: "company", message: "Enter your company name." });
  } else if (company.length > 200) {
    errors.push({ field: "company", message: "Company name must be 200 characters or fewer." });
  }
  if (!consent)
    errors.push({ field: "consent", message: "Tick the box to agree to waitlist emails." });
  if (errors.length > 0) return errorResponse(400, "Invalid waitlist signup", errors);
  if (turnstileToken.length === 0 || turnstileToken.length > 2048) {
    return errorResponse(403, "Verification failed", []);
  }
  if (!(await verifyTurnstile(turnstileToken, request, options))) {
    return errorResponse(403, "Verification failed", []);
  }
  const now = new Date();
  const nowIso = now.toISOString();
  try {
    const emailHash = await hashEmail(email);
    if (await store.isSuppressed(emailHash)) {
      return errorResponse(409, "This email address has unsubscribed", [
        { field: "email", message: "This email address has unsubscribed from the waitlist." },
      ]);
    }
    const existing = await store.find(email);
    if (existing?.status === "confirmed") {
      return json(201, { ok: true, pending: false }, { "cache-control": "no-store" });
    }
    const confirmToken = randomToken();
    const unsubscribeToken = randomToken();
    const confirmExpiresAt = new Date(now.getTime() + WAITLIST_CONFIRM_TTL_MS).toISOString();
    await store.upsertPending({
      email,
      company,
      consent,
      confirmTokenHash: await sha256Hex(confirmToken),
      unsubscribeTokenHash: await sha256Hex(unsubscribeToken),
      confirmExpiresAt,
      now: nowIso,
    });
    try {
      await sendWaitlistEmail(
        emailConfig,
        buildWaitlistConfirmationEmail({
          siteUrl: options.siteUrl,
          to: email,
          confirmToken,
          unsubscribeToken,
        }),
      );
    } catch (error) {
      console.error(
        "Waitlist confirmation email failed",
        error instanceof Error ? error.message : String(error),
      );
      try {
        await store.deletePending(email);
      } catch {
        // Best effort cleanup after a failed send.
      }
      return errorResponse(502, "Could not send the confirmation email", []);
    }
    return json(201, { ok: true, pending: true }, { "cache-control": "no-store" });
  } catch (error) {
    console.error("Waitlist signup failed", error instanceof Error ? error.message : String(error));
    return errorResponse(500, "Could not save your waitlist signup", []);
  }
}

function waitlistReady(options: HandlerOptions): boolean {
  return Boolean(
    options.waitlist &&
    options.turnstile?.secret &&
    options.turnstile.siteKey &&
    options.waitlistEmail?.apiKey &&
    options.waitlistEmail.from,
  );
}

function handleWaitlistConfig(options: HandlerOptions): Response {
  const siteKey = waitlistReady(options) ? (options.turnstile?.siteKey ?? null) : null;
  return json(200, { siteKey }, { "cache-control": "no-store" });
}

async function handleWaitlistConfirm(request: Request, options: HandlerOptions): Promise<Response> {
  const store = options.waitlist;
  if (!store) return errorResponse(503, "Waitlist signup is unavailable", []);
  const parsed = await readJsonBody(request);
  if (!parsed.ok) return parsed.response;
  const input =
    typeof parsed.value === "object" && parsed.value !== null
      ? (parsed.value as Record<string, unknown>)
      : {};
  const token = typeof input.token === "string" ? input.token : "";
  if (token.length === 0 || token.length > WAITLIST_TOKEN_MAX_LENGTH) {
    return errorResponse(400, "Invalid confirmation token", []);
  }
  try {
    const confirmed = await store.confirm(await sha256Hex(token), new Date().toISOString());
    if (!confirmed) return errorResponse(404, "Invalid or expired confirmation link", []);
  } catch (error) {
    console.error(
      "Waitlist confirm failed",
      error instanceof Error ? error.message : String(error),
    );
    return errorResponse(500, "Could not confirm the waitlist email", []);
  }
  return json(200, { ok: true }, { "cache-control": "no-store" });
}

async function handleWaitlistUnsubscribe(
  request: Request,
  url: URL,
  options: HandlerOptions,
): Promise<Response> {
  const store = options.waitlist;
  if (!store) return errorResponse(503, "Waitlist signup is unavailable", []);
  let token = url.searchParams.get("token") ?? "";
  if (token === "") {
    const text = await request.text();
    if (text.length > WAITLIST_BODY_LIMIT) {
      return errorResponse(413, "Waitlist request is too large", []);
    }
    if (text !== "") {
      const contentType = request.headers.get("content-type") ?? "";
      if (contentType.includes("application/json")) {
        try {
          const input = JSON.parse(text) as unknown;
          if (typeof input === "object" && input !== null) {
            const value = (input as Record<string, unknown>).token;
            if (typeof value === "string") token = value;
          }
        } catch {
          return errorResponse(400, "Invalid JSON body", []);
        }
      } else {
        token = new URLSearchParams(text).get("token") ?? "";
      }
    }
  }
  if (token.length === 0 || token.length > WAITLIST_TOKEN_MAX_LENGTH) {
    return errorResponse(400, "Invalid unsubscribe token", []);
  }
  try {
    const removed = await store.unsubscribe(await sha256Hex(token), new Date().toISOString());
    if (!removed) return errorResponse(404, "Invalid or expired unsubscribe link", []);
  } catch (error) {
    console.error(
      "Waitlist unsubscribe failed",
      error instanceof Error ? error.message : String(error),
    );
    return errorResponse(500, "Could not unsubscribe from the waitlist", []);
  }
  return json(200, { ok: true }, { "cache-control": "no-store" });
}

/** Framework-free Worker handler. Tests and local runs inject a store, site URL and optional edge cache. */
export async function handleRequest(request: Request, options: HandlerOptions): Promise<Response> {
  const url = new URL(request.url);
  if (url.pathname === "/api/waitlist") {
    if (request.method !== "POST") return methodNotAllowed("POST");
    return handleWaitlist(request, options);
  }
  if (url.pathname === "/api/waitlist/config") {
    if (request.method !== "GET") return methodNotAllowed("GET");
    return handleWaitlistConfig(options);
  }
  if (url.pathname === "/api/waitlist/confirm") {
    if (request.method !== "POST") return methodNotAllowed("POST");
    return handleWaitlistConfirm(request, options);
  }
  if (url.pathname === "/api/waitlist/unsubscribe") {
    if (request.method !== "POST") return methodNotAllowed("POST");
    return handleWaitlistUnsubscribe(request, url, options);
  }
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
  if (url.pathname === "/api/catalog") return handleCatalog(options);
  if (url.pathname === "/api/usage") return handleUsage(options);
  if (url.pathname === "/api/feed") return handleFeed(request, url, options);
  if (url.pathname.startsWith("/api/features/")) return handleFeature(url, options);
  return errorResponse(404, "Not found", []);
}
