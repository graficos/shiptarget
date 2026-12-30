<script setup lang="ts">
import { onMounted, provide, ref } from "vue";
import { siteLinks } from "./lib/site.ts";

const FALLBACK_DISCLAIMER =
  "Browser share and version data are statistical extrapolations from aggregate global stats. They do not measure your own visitors. Usage data combines caniuse-lite (caniuse.com, CC-BY-4.0; Statcounter Global Stats, CC-BY-SA-3.0) and RUM Archive (CC-BY-SA-4.0, data from Cloudflare RUM / Cloudflare BEACON) and is published as an adapted dataset under CC-BY-SA-4.0 at /api/usage, which lists the sources, changes and attribution. Device slices come from RUM Archive's sampled traffic and are not a global census. all slices come from caniuse-lite with a different sample; do not add them to device slices. Coverage percentages are statistical estimates and may be wrong or incomplete. Data is provided as-is, without warranty; see the licence links. ShipTarget is not affiliated with, sponsored by or endorsed by Google, W3C, the WebDX Community Group, Baseline, caniuse, Statcounter, Cloudflare, Akamai or RUM Archive.";

const disclaimer = ref(FALLBACK_DISCLAIMER);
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
  <NuxtLayout>
    <NuxtPage />
  </NuxtLayout>
</template>
