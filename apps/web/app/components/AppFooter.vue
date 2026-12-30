<script setup lang="ts">
import { siteLinks } from "../lib/site.ts";
import ShipTargetMark from "./ShipTargetMark.vue";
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
          <p class="site-footer__by">
            Open source. Created by <a href="https://graficos.net">graficos.net</a>
          </p>
        </div>

        <nav class="site-footer__nav" aria-label="Footer">
          <div>
            <h2>Product</h2>
            <RouterLink to="/features">Features</RouterLink>
            <RouterLink to="/fallbacks">Fallbacks</RouterLink>
            <RouterLink to="/docs">Docs</RouterLink>
            <RouterLink to="/docs/api">API reference</RouterLink>
            <RouterLink to="/app">Inspector</RouterLink>
            <RouterLink to="/waitlist">Waitlist</RouterLink>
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
            <RouterLink to="/docs/freshness">How fresh the data is</RouterLink>
            <RouterLink to="/docs/data-sources">Data sources and licences</RouterLink>
            <a :href="siteLinks.apiUsage" target="_blank" rel="noopener noreferrer"
              >Adapted usage dataset</a
            >
            <RouterLink to="/legal">Legal and data notes</RouterLink>
            <RouterLink to="/privacy">Privacy notice</RouterLink>
            <RouterLink to="/terms">Terms of use</RouterLink>
            <RouterLink to="/docs/independence">Independence</RouterLink>
          </div>
        </nav>
      </div>

      <div class="site-footer__legal">
        <p>
          <strong>Statistical extrapolation from global stats.</strong> Coverage percentages come
          from aggregate global usage data and open compatibility data. They are not personalised to
          your site and do not measure your own visitors. Read the full sources, licences,
          disclaimer and independence notes on the
          <RouterLink to="/legal">legal and data notes</RouterLink> page.
        </p>
        <p>
          <strong>Independent.</strong> ShipTarget is not affiliated with, sponsored by or endorsed
          by Google, Mozilla Foundation, Microsoft, Apple, W3C, the WebDX Community Group, Baseline,
          caniuse, Statcounter, Cloudflare, Akamai or RUM Archive. Baseline and the Baseline logos
          are trademarks of Google; other names and logos belong to their owners.
        </p>
      </div>
    </div>
  </footer>
</template>
