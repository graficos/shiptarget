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
  RESEND_API_KEY?: string;
  WAITLIST_FROM_EMAIL?: string;
  WAITLIST_REPLY_TO_EMAIL?: string;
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
      ...(env.RESEND_API_KEY && env.WAITLIST_FROM_EMAIL
        ? {
            waitlistEmail: {
              apiKey: env.RESEND_API_KEY,
              from: env.WAITLIST_FROM_EMAIL,
              ...(env.WAITLIST_REPLY_TO_EMAIL ? { replyTo: env.WAITLIST_REPLY_TO_EMAIL } : {}),
            },
          }
        : {}),
      ...(cache ? { cache } : {}),
    });
  },
  async scheduled(_controller, env): Promise<void> {
    try {
      const result = await new D1WaitlistStore(env.WAITLIST_DB).cleanup(new Date().toISOString());
      console.log(`Waitlist cleanup: pending=${result.pending} confirmed=${result.confirmed}`);
    } catch (error) {
      console.error(
        "Waitlist cleanup failed",
        error instanceof Error ? error.message : String(error),
      );
    }
  },
} satisfies ExportedHandler<Env>;
