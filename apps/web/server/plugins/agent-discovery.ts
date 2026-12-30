import { defineNitroPlugin } from "nitropack/runtime";
import { SITE_URL } from "../../app/lib/seo.ts";

export default defineNitroPlugin((nitroApp) => {
  nitroApp.hooks.hook("agent-discovery:index", (_event, index) => {
    index.title = "ShipTarget";
    index.description =
      "Check a web feature against your Browserslist target. See which browsers block it, get notified when that changes, and find a fallback until then.";
    index.body.push(
      "ShipTarget answers whether every browser in a target supports a web feature. It reports target audience coverage, global stats coverage, blocking browsers and the version that would unblock each one, and publishes change feeds when a feature becomes ready or a browser adds support.",
      "",
      [
        "## Start here",
        "",
        `- [Docs](${SITE_URL}/docs): words, coverage math, blockers, change feeds and data sources.`,
        `- [Feature reference](${SITE_URL}/features): every feature with Baseline status and support links.`,
        `- [Fallbacks](${SITE_URL}/fallbacks): reviewed fallback approaches and polyfill packages.`,
        `- [Inspector](${SITE_URL}/app): Beta interactive check for all 1,244 features against three preset Browserslist targets, four regions and three devices from a static snapshot.`,
        `- [Feed API](${SITE_URL}/docs/change-feeds): RSS, Atom and JSON Feed endpoints.`,
      ].join("\n"),
    );
  });
});
