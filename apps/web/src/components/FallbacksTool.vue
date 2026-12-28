<script setup lang="ts">
import { computed, ref } from "vue";
import IconSearch from "~icons/fluent/search-24-regular";
import IconOpen from "~icons/fluent/open-24-regular";
import IconInfo from "~icons/fluent/info-24-regular";
import IconCheck from "~icons/fluent/checkmark-circle-24-regular";
import { FALLBACK_ENTRIES } from "../data/fallbacks.ts";
import { readinessData } from "../data/readiness.ts";
import { baselineLabel, featureUrl } from "../lib/readiness.ts";

const search = ref("");

const entries = computed(() =>
  FALLBACK_ENTRIES.map((entry) => {
    const feature = readinessData.features.find((item) => item.id === entry.featureId);
    return {
      ...entry,
      name: feature?.name ?? entry.featureId,
      baseline: feature ? baselineLabel(feature) : "Limited availability",
      page: feature ? featureUrl(readinessData, feature.id) : undefined,
    };
  }),
);

const filtered = computed(() => {
  const value = search.value.trim().toLowerCase();
  if (value === "") return entries.value;
  return entries.value.filter((entry) => {
    const haystack = [
      entry.name,
      entry.featureId,
      entry.strategy,
      ...entry.packages.flatMap((item) => [item.name, item.license, item.note]),
    ]
      .join(" ")
      .toLowerCase();
    return haystack.includes(value);
  });
});
</script>

<template>
  <section class="tool fallbacks-tool" aria-labelledby="fallbacks-title">
    <header class="tool-head">
      <div>
        <h1 id="fallbacks-title">Fallbacks and polyfills</h1>
        <p>Common ways to support these features when a browser misses them.</p>
      </div>
    </header>

    <div class="fallbacks-note" role="note">
      <IconInfo aria-hidden="true" />
      <p>
        This page is a static reference. ShipTarget does not test these packages or confirm that
        they cover every blocker. Package details were checked on 28 Dec 2026. Read each package
        page before you use it.
      </p>
    </div>

    <div class="fallbacks-toolbar">
      <label class="feature-search">
        <IconSearch aria-hidden="true" />
        <span class="sr-only">Search fallbacks and polyfills</span>
        <input
          v-model="search"
          type="search"
          placeholder="Search features or packages"
          autocomplete="off"
        />
      </label>
      <span class="fallbacks-count">{{ filtered.length }} of {{ entries.length }} features</span>
    </div>

    <ul class="fallback-rows" :aria-label="`Fallback entries (${filtered.length})`">
      <li v-for="entry in filtered" :key="entry.featureId" class="fallback-row">
        <div class="fallback-row__feature">
          <h2>{{ entry.name }}</h2>
          <span class="fallback-row__baseline">{{ entry.baseline }}</span>
          <span class="fallback-row__id"><code>{{ entry.featureId }}</code></span>
        </div>

        <div class="fallback-row__strategy">
          <h3>Fallback approach</h3>
          <p>{{ entry.strategy }}</p>
        </div>

        <div class="fallback-row__package">
          <template v-if="entry.packages.length > 0">
            <h3>Polyfill package</h3>
            <div v-for="item in entry.packages" :key="item.name" class="fallback-package">
              <a :href="item.url" target="_blank" rel="noopener noreferrer">
                {{ item.name }}
                <IconOpen aria-hidden="true" />
              </a>
              <span class="fallback-package__license">{{ item.license }}</span>
              <p>{{ item.note }}</p>
            </div>
          </template>
          <template v-else>
            <h3>Polyfill package</h3>
            <p class="fallback-none">
              <IconCheck aria-hidden="true" />
              No maintained drop-in polyfill listed.
            </p>
          </template>
          <a
            v-if="entry.page"
            class="fallback-row__page"
            :href="entry.page"
            target="_blank"
            rel="noopener noreferrer"
          >
            Feature page
            <IconOpen aria-hidden="true" />
          </a>
        </div>
      </li>
      <li v-if="filtered.length === 0" class="fallback-empty">
        No fallback entries match this search.
      </li>
    </ul>
  </section>
</template>
