<script setup lang="ts">
import { computed, onMounted, provide, ref } from "vue";
import { useRoute } from "vue-router";
import { siteLinks } from "./data/readiness.ts";
import AppHeader from "./components/AppHeader.vue";
import AppFooter from "./components/AppFooter.vue";

const FALLBACK_DISCLAIMER =
  "Browser share and version data are estimates, not measurements of your own visitors. Usage data combines caniuse-lite (caniuse.com, CC-BY-4.0; Statcounter Global Stats, CC-BY-SA-3.0) and RUM Archive (CC-BY-SA-4.0, data from Cloudflare RUM / Cloudflare BEACON) and is published as an adapted dataset under CC-BY-SA-4.0 at /api/usage, which lists the sources, changes and attribution. Device slices come from RUM Archive's sampled traffic and are not a global census. all slices come from caniuse-lite with a different sample; do not add them to device slices. Coverage percentages are estimates and may be wrong or incomplete. Data is provided as-is, without warranty; see the licence links. ShipTarget is not affiliated with, sponsored by or endorsed by Google, W3C, the WebDX Community Group, Baseline, caniuse, Statcounter, Cloudflare, Akamai or RUM Archive.";

const route = useRoute();
const disclaimer = ref(FALLBACK_DISCLAIMER);
const isApp = computed(() => route.meta.layout === "app");

provide("disclaimer", disclaimer);

onMounted(async () => {
  try {
    const response = await fetch(siteLinks.apiMeta);
    if (!response.ok) return;
    const payload = (await response.json()) as { disclaimer?: unknown };
    if (typeof payload.disclaimer === "string" && payload.disclaimer.trim() !== "") {
      disclaimer.value = payload.disclaimer;
    }
  } catch {
    // Keep the fallback text when the API is unreachable.
  }
});
</script>

<template>
  <a class="skip-link" href="#main">Skip to content</a>

  <svg class="sprite" aria-hidden="true" focusable="false">
    <symbol id="i-chevron" viewBox="0 0 20 20"><path d="M4.5 7.5 10 13l5.5-5.5" /></symbol>
    <symbol id="i-arrow-right" viewBox="0 0 20 20">
      <path d="M3 10h13M11.5 5.5 16 10l-4.5 4.5" />
    </symbol>
    <symbol id="i-arrow-down" viewBox="0 0 20 20">
      <path d="M10 3v13M5.5 11.5 10 16l4.5-4.5" />
    </symbol>
    <symbol id="i-external" viewBox="0 0 20 20">
      <path d="M11 3h6v6M17 3l-8 8M8 4H4v12h12v-4" />
    </symbol>
    <symbol id="i-check" viewBox="0 0 20 20"><path d="M4 10.5 8 14.5 16 5.5" /></symbol>
    <symbol id="i-info" viewBox="0 0 20 20">
      <circle cx="10" cy="10" r="7.5" />
      <path d="M10 9.2v4.3" />
      <circle cx="10" cy="6.1" r="1" fill="currentColor" stroke="none" />
    </symbol>
    <symbol id="i-star" viewBox="0 0 20 20">
      <path
        d="M10 1.9l2.5 5.1 5.6.8-4.1 4 1 5.6-5-2.7-5 2.7 1-5.6-4.1-4 5.6-.8z"
        fill="currentColor"
        stroke="none"
      />
    </symbol>
    <symbol id="i-lifebuoy" viewBox="0 0 20 20">
      <circle cx="10" cy="10" r="7.5" />
      <circle cx="10" cy="10" r="3.2" />
      <path d="M4.7 4.7l3 3M15.3 4.7l-3 3M4.7 15.3l3-3M15.3 15.3l-3-3" />
    </symbol>
    <symbol id="i-steam" viewBox="0 0 20 20">
      <path d="M3.5 9.5h13a6.5 6.5 0 0 1-13 0Z" />
      <path d="M6.5 6.5c0-1.5 1-1.5 1-3M10 6.5c0-1.5 1-1.5 1-3M13.5 6.5c0-1.5 1-1.5 1-3" />
    </symbol>
  </svg>

  <RouterView v-if="isApp" />
  <template v-else>
    <AppHeader />
    <main id="main" tabindex="-1">
      <RouterView />
    </main>
    <AppFooter :disclaimer="disclaimer" />
  </template>
</template>
