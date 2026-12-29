import type { Snapshot } from "@graficos/shiptarget-core";
import { handleRequest, type FeedCache } from "./app.ts";
import { D1WaitlistStore, R2SnapshotStore } from "./store.ts";

export interface Env {
  SNAPSHOTS: R2Bucket;
  WAITLIST_DB: D1Database;
  PUBLIC_SITE_URL?: string;
  FEED_TITLE?: string;
  TURNSTILE_SITE_KEY?: string;
  TURNSTILE_SECRET?: string;
}

export default {
  async fetch(request, env): Promise<Response> {
    const cache = (caches as unknown as { default?: FeedCache }).default;
    return handleRequest(request, {
      store: new R2SnapshotStore<Snapshot>(env.SNAPSHOTS),
      waitlist: new D1WaitlistStore(env.WAITLIST_DB),
      siteUrl: env.PUBLIC_SITE_URL ?? "https://shiptarget.graficos.net",
      ...(env.FEED_TITLE ? { feedTitle: env.FEED_TITLE } : {}),
      ...(env.TURNSTILE_SITE_KEY || env.TURNSTILE_SECRET
        ? {
            turnstile: {
              ...(env.TURNSTILE_SITE_KEY ? { siteKey: env.TURNSTILE_SITE_KEY } : {}),
              ...(env.TURNSTILE_SECRET ? { secret: env.TURNSTILE_SECRET } : {}),
            },
          }
        : {}),
      ...(cache ? { cache } : {}),
    });
  },
} satisfies ExportedHandler<Env>;
