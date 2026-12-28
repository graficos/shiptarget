<script setup lang="ts">
import { readinessData, siteLinks } from "../data/readiness.ts";
import ShipTargetMark from "./ShipTargetMark.vue";

defineProps<{ disclaimer: string }>();

const resolver = readinessData.meta.resolver;
const rumDate = readinessData.meta.rumDate ?? "unknown date";
</script>

<template>
  <footer class="site-footer">
    <div class="container">
      <div class="site-footer__top">
        <div class="site-footer__brand">
          <RouterLink class="brand brand--footer" to="/" aria-label="ShipTarget home">
            <ShipTargetMark class="brand__mark" :size="32" />
            <span class="brand__word">ShipTarget</span>
          </RouterLink>
          <p>A browser support answer for every web feature.</p>
          <p class="site-footer__by">Open source. Created by graficos.</p>
        </div>

        <nav class="site-footer__nav" aria-label="Footer">
          <div>
            <h2>Product</h2>
            <RouterLink to="/">Home</RouterLink>
            <RouterLink to="/app">Inspector</RouterLink>
            <RouterLink to="/docs">Docs</RouterLink>
            <RouterLink to="/waitlist">Company waitlist</RouterLink>
          </div>
          <div>
            <h2>Build with it</h2>
            <a :href="siteLinks.apiMeta" target="_blank" rel="noopener noreferrer"
              >API and snapshot</a
            >
            <a
              href="https://shiptarget.graficos.net/api/feed?q=baseline+widely+available&format=json"
              target="_blank"
              rel="noopener noreferrer"
              >Live JSON feed</a
            >
            <a :href="siteLinks.selfHost" target="_blank" rel="noopener noreferrer"
              >Self-host guide</a
            >
            <a :href="siteLinks.github" target="_blank" rel="noopener noreferrer"
              >GitHub repository</a
            >
          </div>
          <div>
            <h2>Data and trust</h2>
            <RouterLink to="/docs#data-sources">Data sources and licences</RouterLink>
            <a :href="siteLinks.apiUsage" target="_blank" rel="noopener noreferrer"
              >Adapted usage dataset</a
            >
            <RouterLink to="/docs#independence">Independence</RouterLink>
          </div>
        </nav>
      </div>

      <div class="site-footer__legal">
        <p>
          <strong>Data sources.</strong> The snapshot uses web-features
          {{ resolver.webFeatures }} (W3C WebDX Community Group, Apache-2.0). MDN
          browser-compat-data {{ resolver.browserCompatData }} (contributors, CC0-1.0). caniuse-lite
          {{ resolver.caniuseLite }} (caniuse.com, CC-BY-4.0. Usage shares credit Statcounter Global
          Stats, CC-BY-SA-3.0). RUM Archive (Cloudflare BEACON) {{ rumDate }} (CC-BY-SA-4.0).
          baseline-browser-mapping {{ resolver.baselineBrowserMapping }} (W3C WebDX Community Group,
          Apache-2.0). The combined adapted usage dataset is published at
          <a :href="siteLinks.apiUsage" target="_blank" rel="noopener noreferrer">/api/usage</a>
          under CC-BY-SA-4.0. It credits Statcounter Global Stats, caniuse.com, RUM Archive and
          Cloudflare RUM / Cloudflare BEACON. Source versions and licences are at
          <a :href="siteLinks.apiMeta" target="_blank" rel="noopener noreferrer">/api/meta</a>.
        </p>
        <p>{{ disclaimer }}</p>
        <p>
          <strong>Independence.</strong> ShipTarget is an independent open-source project. It is not
          affiliated with, sponsored by or endorsed by Google, W3C, the WebDX Community Group,
          Baseline, caniuse, Statcounter, Cloudflare, Akamai or RUM Archive. Baseline and the
          Baseline logos are trademarks of Google; other names belong to their owners.
        </p>
      </div>
    </div>
  </footer>
</template>
