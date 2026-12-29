<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { GSelect } from "@graficos/g-select";
import IconSearch from "~icons/fluent/search-24-regular";
import ExternalFavicon from "../../components/ExternalFavicon.vue";
import SuggestFallback from "../../components/SuggestFallback.vue";
import { baselineShort, featurePath, findFeature } from "../../lib/catalog.ts";
import { loadSiteCatalog } from "../../lib/catalog-data.ts";
import { formatDate } from "../../lib/readiness.ts";
import { allTopics, topicById } from "../../lib/topics.ts";
import { absoluteUrl, webpageJsonLd } from "../../lib/seo.ts";

const route = useRoute();
const router = useRouter();
const { data } = await useAsyncData("fallback-entries", async () => {
  const catalog = await loadSiteCatalog();
  const notes = await queryCollection("features").all();
  return notes
    .filter((note) => (note.fallbacks?.length ?? 0) > 0)
    .map((note) => {
      const feature = findFeature(catalog, note.featureId);
      if (!feature) return null;
      const fallbacks = note.fallbacks ?? [];
      return {
        feature,
        fallbacks,
        reviewDate: note.reviewed ? formatDate(note.reviewed) : "",
        packages: fallbacks.flatMap((fallback) => fallback.packages ?? []),
        strategies: fallbacks.map((fallback) => fallback.strategy),
      };
    })
    .filter((entry): entry is NonNullable<typeof entry> => entry !== null)
    .sort((left, right) => left.feature.name.localeCompare(right.feature.name));
});
const entries = computed(() => data.value ?? []);

const query = ref(String(route.query.q ?? ""));
const topic = ref(String(route.query.topic ?? "all"));
const topicItems = computed(() => [
  { value: "all", label: "All areas" },
  ...allTopics().map((item) => ({ value: item.id, label: item.title })),
]);
watch([query, topic], () => {
  const next: Record<string, string> = {};
  if (query.value.trim()) next.q = query.value.trim();
  if (topic.value !== "all") next.topic = topic.value;
  void router.replace({ query: next });
});
const filtered = computed(() => {
  const terms = query.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
  return entries.value.filter((entry) => {
    if (topic.value !== "all" && entry.feature.topic !== topic.value) return false;
    if (terms.length === 0) return true;
    const text = [
      entry.feature.name,
      entry.feature.id,
      ...entry.strategies,
      ...entry.packages.flatMap((item) => [item.name, item.license, item.note]),
    ]
      .join(" ")
      .toLowerCase();
    return terms.every((term) => text.includes(term));
  });
});

const title = "Web feature fallbacks and polyfills | ShipTarget";
const description =
  "Reviewed fallback approaches and polyfill packages for web platform features, with caveats and licence notes.";

useSeoMeta({ title, description, ogTitle: title, ogDescription: description, ogType: "website" });
const filteredView = computed(() => query.value.trim() !== "" || topic.value !== "all");
useHead(() => ({
  link: [{ rel: "canonical", href: absoluteUrl("/fallbacks") }],
  meta: filteredView.value ? [{ name: "robots", content: "noindex, follow" }] : [],
  script: [
    {
      type: "application/ld+json",
      innerHTML: webpageJsonLd({ title, description, path: "/fallbacks" }),
    },
  ],
}));
</script>

<template>
  <div class="page catalog-page">
    <div class="container catalog-header">
      <div class="page-head-row">
        <p class="eyebrow">Fallback reference</p>
        <AgentPageActions />
      </div>
      <h1 tabindex="-1">Fallbacks and polyfills for web features</h1>
      <p>
        Reviewed approaches for features that not every browser supports yet. Each entry links to
        the feature page for full browser support and guidance.
      </p>
      <div class="fallbacks-note" role="note">
        <svg class="icon" aria-hidden="true"><use href="#i-info" /></svg>
        <p>
          This is a static reference. ShipTarget does not test these packages or confirm that they
          cover every blocker. Read each package page before you use it.
        </p>
      </div>
      <div class="catalog-search">
        <label class="feature-search">
          <IconSearch aria-hidden="true" />
          <span class="sr-only">Search fallback guidance and packages</span>
          <input
            v-model="query"
            type="search"
            placeholder="Search features, approaches or packages"
            autocomplete="off"
            spellcheck="false"
          />
        </label>
        <span class="catalog-count" aria-live="polite">
          {{ filtered.length }} of {{ entries.length }} features
        </span>
      </div>
      <div class="catalog-filters fallbacks-filters">
        <label>
          <span>Area</span>
          <GSelect v-model="topic" :items="topicItems" />
        </label>
      </div>
    </div>

    <section class="container catalog-browse" aria-labelledby="fallback-list-title">
      <h2 id="fallback-list-title" class="sr-only">Fallback entries</h2>
      <ul v-if="filtered.length > 0" class="fallback-list">
        <li
          v-for="entry in filtered"
          :id="`fallback-${entry.feature.id}`"
          :key="entry.feature.id"
          class="fallback-entry"
        >
          <div class="fallback-entry__head">
            <div>
              <h3>
                <RouterLink :to="featurePath(entry.feature.id)">{{
                  entry.feature.name
                }}</RouterLink>
              </h3>
              <p class="fallback-entry__meta">
                {{ topicById(entry.feature.topic).title }} ·
                <code>{{ entry.feature.id }}</code>
                <template v-if="entry.reviewDate"> · Reviewed {{ entry.reviewDate }}</template>
              </p>
            </div>
            <span
              class="baseline-badge"
              :class="`baseline-badge--${entry.feature.baseline.status}`"
            >
              {{ baselineShort(entry.feature.baseline) }}
            </span>
          </div>
          <div
            v-for="(fallback, index) in entry.fallbacks"
            :key="index"
            class="fallback-entry__strategy"
          >
            <p>{{ fallback.strategy }}</p>
            <div v-if="(fallback.packages?.length ?? 0) > 0" class="fallback-packages">
              <div
                v-for="item in fallback.packages ?? []"
                :key="item.name"
                class="fallback-package"
              >
                <a :href="item.url" target="_blank" rel="noopener noreferrer">
                  <ExternalFavicon :url="item.url" />
                  {{ item.name }}
                  <svg class="icon icon--sm" aria-hidden="true"><use href="#i-external" /></svg>
                </a>
                <span class="fallback-package__license">{{ item.license }}</span>
                <p>{{ item.note }}</p>
              </div>
            </div>
            <template v-else>
              <p class="fallback-none">
                <svg class="icon icon--sm" aria-hidden="true"><use href="#i-check" /></svg>
                No maintained drop-in polyfill is listed.
              </p>
              <SuggestFallback />
            </template>
          </div>
          <RouterLink class="text-link" :to="`${featurePath(entry.feature.id)}#fallback`">
            Browser support and full guidance for {{ entry.feature.name }}
            <svg class="icon icon--sm" aria-hidden="true"><use href="#i-arrow-right" /></svg>
          </RouterLink>
        </li>
      </ul>
      <p v-else class="catalog-empty">
        No fallback entries match this filter.
        <button
          class="text-link"
          type="button"
          @click="
            query = '';
            topic = 'all';
          "
        >
          Clear filters
        </button>
      </p>
    </section>
  </div>
</template>
