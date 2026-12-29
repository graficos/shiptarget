<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { GSelect } from "@graficos/g-select";
import IconSearch from "~icons/fluent/search-24-regular";
import {
  searchContextMeta,
  searchSite,
  type SearchFilters,
  type SearchHit,
} from "../lib/search.ts";
import { allTopics } from "../lib/topics.ts";

const route = useRoute();
const router = useRouter();
const query = ref("");
const type = ref("all");
const topic = ref("all");
const baseline = ref("all");
const fallbackOnly = ref(false);
const hits = ref<SearchHit[]>([]);
const typeItems = [
  { value: "all", label: "Everything" },
  { value: "feature", label: "Features" },
  { value: "docs", label: "Docs" },
];
const topicItems = computed(() => [
  { value: "all", label: "All areas" },
  ...allTopics().map((item) => ({ value: item.id, label: item.title })),
]);
const baselineItems = [
  { value: "all", label: "Any status" },
  { value: "widely", label: "Widely available" },
  { value: "newly", label: "Newly available" },
  { value: "limited", label: "Limited availability" },
];
const loading = ref(false);
const limited = ref(false);
const searched = ref(false);
let sequence = 0;

function syncFromRoute(): void {
  query.value = String(route.query.q ?? "");
  type.value = String(route.query.type ?? "all");
  topic.value = String(route.query.topic ?? "all");
  baseline.value = String(route.query.baseline ?? "all");
  fallbackOnly.value = route.query.fallback === "yes";
}

async function runSearch(): Promise<void> {
  const value = query.value.trim();
  const id = ++sequence;
  if (value === "") {
    hits.value = [];
    searched.value = false;
    loading.value = false;
    return;
  }
  loading.value = true;
  searched.value = true;
  const filters: SearchFilters = {};
  if (type.value === "feature" || type.value === "docs") filters.type = type.value;
  if (topic.value !== "all") filters.topic = topic.value;
  if (baseline.value !== "all") filters.baseline = baseline.value as SearchFilters["baseline"];
  if (fallbackOnly.value) filters.fallback = "yes";
  try {
    const result = await searchSite(value, filters, 30);
    if (id !== sequence) return;
    hits.value = result.hits;
    limited.value = result.limited;
  } catch {
    if (id === sequence) hits.value = [];
  } finally {
    if (id === sequence) loading.value = false;
  }
}

function apply(): void {
  const next: Record<string, string> = {};
  if (query.value.trim()) next.q = query.value.trim();
  if (type.value !== "all") next.type = type.value;
  if (topic.value !== "all") next.topic = topic.value;
  if (baseline.value !== "all") next.baseline = baseline.value;
  if (fallbackOnly.value) next.fallback = "yes";
  void router.replace({ query: next });
}

function clear(): void {
  query.value = "";
  type.value = "all";
  topic.value = "all";
  baseline.value = "all";
  fallbackOnly.value = false;
  apply();
}

watch(
  () => route.query,
  async () => {
    syncFromRoute();
    if (import.meta.server) return;
    await runSearch();
  },
  { immediate: true, deep: true },
);

useSeoMeta({
  title: "Search | ShipTarget",
  description: "Search ShipTarget features, docs and fallback guidance.",
  robots: "noindex, follow",
});
</script>

<template>
  <div class="page catalog-page search-page">
    <div class="container catalog-header">
      <p class="eyebrow">Search</p>
      <h1 tabindex="-1">Search features, docs and fallbacks</h1>
      <p>
        Search by feature name or ID, a phrase from the docs, or a fallback approach or package.
      </p>
      <form class="catalog-search" role="search" @submit.prevent="apply">
        <label class="feature-search">
          <IconSearch aria-hidden="true" />
          <span class="sr-only">Search ShipTarget</span>
          <input
            v-model="query"
            type="search"
            placeholder="Try popover, container queries or light dismiss"
            autocomplete="off"
            spellcheck="false"
          />
        </label>
        <button class="g-button g-button--solid g-button--md" type="submit">Search</button>
      </form>

      <div class="catalog-filters">
        <label>
          <span>Type</span>
          <GSelect v-model="type" :items="typeItems" @change="apply" />
        </label>
        <label>
          <span>Area</span>
          <GSelect
            v-model="topic"
            :items="topicItems"
            :disabled="type === 'docs'"
            @change="apply"
          />
        </label>
        <label>
          <span>Baseline</span>
          <GSelect
            v-model="baseline"
            :items="baselineItems"
            :disabled="type === 'docs'"
            @change="apply"
          />
        </label>
        <label class="catalog-check">
          <input
            v-model="fallbackOnly"
            type="checkbox"
            :disabled="type === 'docs'"
            @change="apply"
          />
          <span>Has reviewed fallback guidance</span>
        </label>
        <button
          v-if="query || type !== 'all' || topic !== 'all' || baseline !== 'all' || fallbackOnly"
          class="text-link catalog-reset"
          type="button"
          @click="clear"
        >
          Clear
        </button>
      </div>
    </div>

    <section class="container catalog-browse" aria-labelledby="search-results-title">
      <h2 id="search-results-title" class="sr-only">Search results</h2>
      <p v-if="!searched && !loading" class="catalog-noscript">
        Enter a query above. Search runs in your browser against an index built with this site.
      </p>
      <p v-else-if="loading" role="status">Searching…</p>
      <template v-else>
        <p class="catalog-count" aria-live="polite">
          {{ hits.length }} {{ hits.length === 1 ? "result" : "results" }}
        </p>
        <ul v-if="hits.length > 0" class="search-results search-results--page">
          <li v-for="hit in hits" :key="hit.url">
            <RouterLink class="search-hit" :to="hit.url">
              <span class="search-hit__meta">{{ searchContextMeta(hit) }}</span>
              <span class="search-hit__title">{{ hit.title }}</span>
              <span v-if="hit.excerptHtml" class="search-hit__excerpt" v-html="hit.excerpt" />
              <span v-else class="search-hit__excerpt">{{ hit.excerpt }}</span>
            </RouterLink>
          </li>
        </ul>
        <p v-else class="catalog-empty">
          No pages match “{{ query }}”. Try fewer words or another area.
        </p>
        <p v-if="limited && hits.length > 0" class="catalog-noscript">
          Showing feature matches only. Build the site to search docs and fallback text.
        </p>
      </template>
    </section>
  </div>
</template>
