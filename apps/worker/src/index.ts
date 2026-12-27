import type { Snapshot } from "@graficos/shiptarget-core";
import { handleRequest, type FeedCache } from "./app.ts";
import { R2SnapshotStore } from "./store.ts";

export interface Env {
  SNAPSHOTS: R2Bucket;
  PUBLIC_SITE_URL?: string;
  FEED_TITLE?: string;
}

export default {
  async fetch(request, env): Promise<Response> {
    const cache = (caches as unknown as { default?: FeedCache }).default;
    return handleRequest(request, {
      store: new R2SnapshotStore<Snapshot>(env.SNAPSHOTS),
      siteUrl: env.PUBLIC_SITE_URL ?? "https://shiptarget.graficos.net",
      ...(env.FEED_TITLE ? { feedTitle: env.FEED_TITLE } : {}),
      ...(cache ? { cache } : {}),
    });
  },
} satisfies ExportedHandler<Env>;
