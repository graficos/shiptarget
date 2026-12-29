<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";
import { baselineShort, featurePath, filterFeatures } from "../../lib/catalog.ts";
import { loadSiteCatalog } from "../../lib/catalog-data.ts";
import { isTopic, topicById } from "../../lib/topics.ts";
import { absoluteUrl, breadcrumbJsonLd, webpageJsonLd } from "../../lib/seo.ts";

const route = useRoute();
const router = useRouter();
const hydrated = ref(false);
const pageSize = 60;
const topicId = computed(() => String(route.params.topic ?? "").replace(/^\/+|\/+$/g, ""));
const topic = computed(() => topicById(topicId.value));

if (!isTopic(topicId.value)) {
  throw createError({ statusCode: 404, statusMessage: "Area not found", fatal: true });
}

const { data } = await useAsyncData(
  () => `topic-${topicId.value}`,
  async () => {
    const catalog = await loadSiteCatalog();
    const [intro, notes] = await Promise.all([
      queryCollection("topics").path(`/topics/${topicId.value}`).first(),
      queryCollection("features").all(),
    ]);
    const fallbackIds = new Set(
      notes.filter((note) => note.fallbacks?.length).map((note) => note.featureId),
    );
    const features = catalog.features
      .filter((feature) => feature.topic === topicId.value)
      .sort((left, right) => left.name.localeCompare(right.name))
      .map((feature) => ({
        id: feature.id,
        name: feature.name,
        description: feature.description,
        topic: feature.topic,
        baseline: feature.baseline,
        hasFallback: fallbackIds.has(feature.id),
      }));
    return { intro, features };
  },
  { watch: [topicId] },
);
const intro = computed(() => data.value?.intro);
const features = computed(() => data.value?.features ?? []);

const query = ref(String(route.query.q ?? ""));
const baseline = ref(String(route.query.baseline ?? "all"));
const fallbackOnly = ref(route.query.fallback === "yes");
const limit = ref(pageSize);

const filtered = computed(() =>
  filterFeatures(features.value, query.value, {
    baseline: baseline.value,
    fallbackOnly: fallbackOnly.value,
  }),
);
const visible = computed(() => filtered.value.slice(0, limit.value));
const displayed = computed(() => (hydrated.value ? visible.value : features.value));

const filtersActive = computed(
  () => query.value.trim() !== "" || baseline.value !== "all" || fallbackOnly.value,
);

watch([query, baseline, fallbackOnly], () => {
  limit.value = pageSize;
  if (!hydrated.value) return;
  const next: Record<string, string> = {};
  if (query.value.trim()) next.q = query.value.trim();
  if (baseline.value !== "all") next.baseline = baseline.value;
  if (fallbackOnly.value) next.fallback = "yes";
  void router.replace({ query: next });
});

watch(
  () => route.query,
  (next) => {
    const value = String(next.q ?? "");
    const nextBaseline = String(next.baseline ?? "all");
    const nextFallback = next.fallback === "yes";
    if (query.value !== value) query.value = value;
    if (baseline.value !== nextBaseline) baseline.value = nextBaseline;
    if (fallbackOnly.value !== nextFallback) fallbackOnly.value = nextFallback;
  },
);

function clearFilters(): void {
  query.value = "";
  baseline.value = "all";
  fallbackOnly.value = false;
}

onMounted(() => {
  hydrated.value = true;
});

const areaOptions = computed(() => [topic.value]);

const path = computed(() => `/topics/${topicId.value}`);
const title = computed(() => `${topic.value.title} browser support | ShipTarget`);
const description = computed(
  () =>
    `${topic.value.description} Browse ${features.value.length} features with Baseline status and support links.`,
);

useSeoMeta({
  title,
  description,
  ogTitle: title,
  ogDescription: description,
  ogType: "website",
});
useHead({
  link: [{ rel: "canonical", href: computed(() => absoluteUrl(path.value)) }],
  meta: filtersActive.value ? [{ name: "robots", content: "noindex, follow" }] : [],
  script: [
    {
      type: "application/ld+json",
      innerHTML: computed(() =>
        breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Features", path: "/features" },
          { name: topic.value.title, path: path.value },
        ]),
      ),
    },
    {
      type: "application/ld+json",
      innerHTML: computed(() =>
        webpageJsonLd({ title: title.value, description: description.value, path: path.value }),
      ),
    },
  ],
});
</script>

<template>
  <div class="page catalog-page">
    <div class="container catalog-header">
      <div class="page-head-row">
        <nav class="breadcrumbs" aria-label="Breadcrumb">
          <RouterLink to="/">Home</RouterLink>
          <span aria-hidden="true">/</span>
          <RouterLink to="/features">Features</RouterLink>
          <span aria-hidden="true">/</span>
          <span aria-current="page">{{ topic.title }}</span>
        </nav>
        <AgentPageActions />
      </div>
      <p class="eyebrow">Area</p>
      <h1 tabindex="-1">{{ topic.title }} features</h1>
      <p>{{ topic.description }}</p>
      <ContentRenderer v-if="intro" :value="intro" class="topic-intro prose" />
      <FeatureSearchBox
        v-model="query"
        :topic="topic.id"
        :baseline="baseline"
        :fallback-only="fallbackOnly"
        :matched="hydrated ? filtered.length : features.length"
        :total="features.length"
        :placeholder="`Search ${topic.title} features`"
      />
    </div>

    <section class="container catalog-browse" aria-labelledby="topic-features-title">
      <div class="section-heading">
        <h2 id="topic-features-title">Find a feature</h2>
        <p>{{ topic.title }} features, A to Z</p>
      </div>

      <FeatureFilters
        v-if="hydrated"
        v-model:baseline="baseline"
        v-model:fallbackOnly="fallbackOnly"
        :topics="areaOptions"
        :topic="topic.id"
        locked-topic
        :can-clear="filtersActive"
        @clear="clearFilters"
      />

      <ul v-if="displayed.length > 0" class="catalog-list">
        <li v-for="feature in displayed" :key="feature.id">
          <RouterLink class="catalog-row" :to="featurePath(feature.id)">
            <span class="catalog-row__head">
              <span class="catalog-row__name">{{ feature.name }}</span>
              <span class="baseline-badge" :class="`baseline-badge--${feature.baseline.status}`">
                {{ baselineShort(feature.baseline) }}
              </span>
              <span v-if="feature.hasFallback" class="pill pill--live">Fallback guidance</span>
            </span>
            <span class="catalog-row__description">{{ feature.description }}</span>
            <span class="catalog-row__meta"><code>{{ feature.id }}</code></span>
          </RouterLink>
        </li>
      </ul>
      <p v-else class="catalog-empty">
        No features match these filters.
        <button class="text-link" type="button" @click="clearFilters">Clear filters</button>
      </p>
      <button
        v-if="hydrated && limit < filtered.length"
        class="g-button g-button--dashed g-button--md catalog-more"
        type="button"
        @click="limit += pageSize"
      >
        Show more features ({{ filtered.length - limit }} left)
      </button>
    </section>
  </div>
</template>
