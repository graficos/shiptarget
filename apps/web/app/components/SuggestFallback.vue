<script setup lang="ts">
import ExternalFavicon from "./ExternalFavicon.vue";
import { siteLinks } from "../lib/site.ts";
</script>

<template>
  <div class="fallback-suggest">
    <a
      class="fallback-suggest__link"
      :href="siteLinks.newFallback"
      target="_blank"
      rel="noopener noreferrer"
    >
      <ExternalFavicon :url="siteLinks.newFallback" />
      Suggest a fallback
      <svg class="icon icon--sm" aria-hidden="true"><use href="#i-external" /></svg>
    </a>
    <p class="fallback-suggest__hint">Include an explanation, a link and code snippets.</p>
  </div>
</template>
