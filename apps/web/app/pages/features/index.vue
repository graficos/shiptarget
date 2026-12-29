<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";
import { baselineShort, featurePath, filterFeatures } from "../../lib/catalog.ts";
import { loadSiteCatalog } from "../../lib/catalog-data.ts";
import { allTopics, topicById } from "../../lib/topics.ts";
import { absoluteUrl, webpageJsonLd } from "../../lib/seo.ts";

const route = useRoute();
const router = useRouter();
const hydrated = ref(false);
const pageSize = 60;

const { data } = await useAsyncData("features-hub", async () => {
  const catalog = await loadSiteCatalog();
  const notes = await queryCollection("features").all();
  const fallbackIds = new Set(
    notes.filter((note) => note.fallbacks?.length).map((note) => note.featureId),
  );
  const rows = catalog.features.map((feature) => ({
    id: feature.id,
    name: feature.name,
    description: feature.description,
    topic: feature.topic,
    topicTitle: topicById(feature.topic).title,
    baseline: feature.baseline,
    hasFallback: fallbackIds.has(feature.id),
  }));
  const topics = allTopics().map((topic) => {
    const inTopic = catalog.features.filter((feature) => feature.topic === topic.id);
    return {
      ...topic,
      count: inTopic.length,
      fallbacks: inTopic.filter((feature) => fallbackIds.has(feature.id)).length,
    };
  });
  return { rows, topics, fallbackCount: rows.filter((row) => row.hasFallback).length };
});
const rows = computed(() => data.value?.rows ?? []);
const topics = computed(() => data.value?.topics ?? []);
const fallbackCount = computed(() => data.value?.fallbackCount ?? 0);

const query = ref(String(route.query.q ?? ""));
const topic = ref(String(route.query.topic ?? "all"));
const baseline = ref(String(route.query.baseline ?? "all"));
const fallbackOnly = ref(route.query.fallback === "yes");
const limit = ref(pageSize);

watch([query, topic, baseline, fallbackOnly], () => {
  limit.value = pageSize;
  const next: Record<string, string> = {};
  if (query.value.trim()) next.q = query.value.trim();
  if (topic.value !== "all") next.topic = topic.value;
  if (baseline.value !== "all") next.baseline = baseline.value;
  if (fallbackOnly.value) next.fallback = "yes";
  void router.replace({ query: next });
});

watch(
  () => route.query,
  (next) => {
    const value = String(next.q ?? "");
    const nextTopic = String(next.topic ?? "all");
    const nextBaseline = String(next.baseline ?? "all");
    const nextFallback = next.fallback === "yes";
    if (query.value !== value) query.value = value;
    if (topic.value !== nextTopic) topic.value = nextTopic;
    if (baseline.value !== nextBaseline) baseline.value = nextBaseline;
    if (fallbackOnly.value !== nextFallback) fallbackOnly.value = nextFallback;
  },
);

const filtered = computed(() =>
  filterFeatures(rows.value, query.value, {
    topic: topic.value,
    baseline: baseline.value,
    fallbackOnly: fallbackOnly.value,
  }),
);
const visible = computed(() => filtered.value.slice(0, limit.value));

function clearFilters(): void {
  query.value = "";
  topic.value = "all";
  baseline.value = "all";
  fallbackOnly.value = false;
}

onMounted(() => {
  hydrated.value = true;
});

const title = "Web feature browser support: browse all features | ShipTarget";
const description =
  "Browse web features by area, Baseline status and reviewed fallback guidance. Find CSS, HTML, JavaScript and Web API support pages.";

useSeoMeta({
  title,
  description,
  ogTitle: title,
  ogDescription: description,
  ogType: "website",
});
const hasFilters = computed(
  () =>
    query.value.trim() !== "" ||
    topic.value !== "all" ||
    baseline.value !== "all" ||
    fallbackOnly.value,
);
useHead(() => ({
  link: [{ rel: "canonical", href: absoluteUrl("/features") }],
  meta: hasFilters.value ? [{ name: "robots", content: "noindex, follow" }] : [],
  script: [
    {
      type: "application/ld+json",
      innerHTML: webpageJsonLd({ title, description, path: "/features" }),
    },
  ],
}));
</script>

<template>
  <div class="page catalog-page">
    <div class="container catalog-header">
      <div class="page-head-row">
        <p class="eyebrow">Feature reference</p>
        <AgentPageActions />
      </div>
      <h1 tabindex="-1">Web features, browser support and fallbacks</h1>
      <p>
        Every feature in the current snapshot has a support page. Filter the list, or start with an
        area below for a crawlable, no-JavaScript path through the catalog.
      </p>
      <FeatureSearchBox
        v-model="query"
        :topic="topic"
        :baseline="baseline"
        :fallback-only="fallbackOnly"
        :matched="filtered.length"
        :total="rows.length"
      />
    </div>

    <section class="container catalog-topics" aria-labelledby="browse-areas-title">
      <div class="section-heading">
        <h2 id="browse-areas-title">Browse by area</h2>
        <p>{{ fallbackCount }} features have reviewed fallback guidance.</p>
      </div>
      <ul class="topic-grid">
        <li v-for="item in topics" :key="item.id">
          <RouterLink class="topic-card" :to="`/topics/${item.id}`">
            <span class="topic-card__title">{{ item.title }}</span>
            <span class="topic-card__description">{{ item.description }}</span>
            <span class="topic-card__meta">
              {{ item.count }} {{ item.count === 1 ? "feature" : "features" }} ·
              {{ item.fallbacks }}
              {{ item.fallbacks === 1 ? "fallback" : "fallbacks" }}
            </span>
          </RouterLink>
        </li>
      </ul>
    </section>

    <section class="container catalog-browse" aria-labelledby="all-features-title">
      <div class="section-heading">
        <h2 id="all-features-title">Find a feature</h2>
        <p v-if="query.trim()">
          <RouterLink :to="{ path: '/search', query: { q: query.trim() } }">
            Search all pages for “{{ query.trim() }}”
          </RouterLink>
        </p>
      </div>

      <FeatureFilters
        v-if="hydrated"
        v-model:topic="topic"
        v-model:baseline="baseline"
        v-model:fallbackOnly="fallbackOnly"
        :topics="topics"
        :can-clear="hasFilters"
        @clear="clearFilters"
      />

      <p v-if="!hydrated" class="catalog-noscript">
        Filtering needs JavaScript. Every feature is also listed on its
        <RouterLink to="/topics">area page</RouterLink>.
      </p>
      <template v-else>
        <ul v-if="visible.length > 0" class="catalog-list">
          <li v-for="feature in visible" :key="feature.id">
            <RouterLink class="catalog-row" :to="featurePath(feature.id)">
              <span class="catalog-row__head">
                <span class="catalog-row__name">{{ feature.name }}</span>
                <span class="baseline-badge" :class="`baseline-badge--${feature.baseline.status}`">
                  {{ baselineShort(feature.baseline) }}
                </span>
                <span v-if="feature.hasFallback" class="pill pill--live">Fallback guidance</span>
              </span>
              <span class="catalog-row__description">{{ feature.description }}</span>
              <span class="catalog-row__meta"
                >{{ feature.topicTitle }} · <code>{{ feature.id }}</code></span
              >
            </RouterLink>
          </li>
        </ul>
        <p v-else class="catalog-empty">
          No features match these filters.
          <button class="text-link" type="button" @click="clearFilters">Clear filters</button>
        </p>
        <button
          v-if="limit < filtered.length"
          class="g-button g-button--dashed g-button--md catalog-more"
          type="button"
          @click="limit += pageSize"
        >
          Show more features ({{ filtered.length - limit }} left)
        </button>
      </template>
    </section>
  </div>
</template>
