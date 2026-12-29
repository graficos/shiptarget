<script setup lang="ts">
import { computed } from "vue";
import ExternalFavicon from "../../components/ExternalFavicon.vue";
import SuggestFallback from "../../components/SuggestFallback.vue";
import {
  baselineShort,
  baselineText,
  browserIcon,
  featurePath,
  findFeature,
  relatedFeatures,
  supportRows,
} from "../../lib/catalog.ts";
import { loadSiteCatalog } from "../../lib/catalog-data.ts";
import { readinessData } from "../../data/readiness.ts";
import { formatDate } from "../../lib/readiness.ts";
import { topicById } from "../../lib/topics.ts";
import { absoluteUrl, breadcrumbJsonLd, webpageJsonLd } from "../../lib/seo.ts";

const route = useRoute();
const id = computed(() =>
  decodeURIComponent(String(route.params.id ?? "")).replace(/^\/+|\/+$/g, ""),
);

const { data: page, error } = await useAsyncData(
  () => `feature-page-${id.value}`,
  async () => {
    const catalog = await loadSiteCatalog();
    const feature = findFeature(catalog, id.value);
    const alias = catalog.aliases[id.value];
    if (!feature && alias?.kind === "moved" && alias.targets[0]) {
      return { kind: "moved" as const, target: featurePath(alias.targets[0]) };
    }
    if (!feature && alias?.kind === "split") {
      return {
        kind: "split" as const,
        features: alias.targets
          .map((target) => findFeature(catalog, target))
          .filter((item): item is NonNullable<typeof item> => Boolean(item)),
      };
    }
    if (!feature) return { kind: "missing" as const };

    const note = await queryCollection("features").path(`/features/${feature.id}`).first();
    const manual = (note?.related ?? [])
      .map((relatedId) => findFeature(catalog, relatedId))
      .filter((item): item is NonNullable<typeof item> => Boolean(item));
    return {
      kind: "feature" as const,
      feature,
      related: manual.length > 0 ? manual.slice(0, 6) : relatedFeatures(catalog, feature),
      snapshot: catalog.snapshot,
      note,
    };
  },
  { watch: [id] },
);

if (error.value) throw error.value;
if (!page.value || page.value.kind === "missing") {
  throw createError({ statusCode: 404, statusMessage: "Feature not found", fatal: true });
}
if (page.value.kind === "moved") {
  await navigateTo(page.value.target, { redirectCode: 301, replace: true });
}

const feature = computed(() => (page.value?.kind === "feature" ? page.value.feature : undefined));
const note = computed(() => (page.value?.kind === "feature" ? page.value.note : null));
const related = computed(() => (page.value?.kind === "feature" ? page.value.related : []));
const snapshot = computed(() => (page.value?.kind === "feature" ? page.value.snapshot : undefined));
const splitFeatures = computed(() => (page.value?.kind === "split" ? page.value.features : []));
const isSplit = computed(() => page.value?.kind === "split");

const fallbacks = computed(() => note.value?.fallbacks ?? []);
const hasFallback = computed(() => fallbacks.value.length > 0);
const inInspectorPreview = computed(() => {
  const current = feature.value;
  return current !== undefined && readinessData.features.some((entry) => entry.id === current.id);
});
const topic = computed(() => topicById(feature.value?.topic ?? "other"));
const rows = computed(() => (feature.value ? supportRows(feature.value) : []));
const baselineDate = computed(() => {
  const baseline = feature.value?.baseline;
  if (!baseline) return undefined;
  return baseline.status === "widely" ? baseline.highDate : baseline.lowDate;
});
const baselineDateLabel = computed(() => {
  if (!feature.value || feature.value.baseline.status === "limited") return "";
  return formatDate(baselineDate.value);
});

const pageTitle = computed(() => {
  if (feature.value) {
    return `${feature.value.name} browser support${hasFallback.value ? " and fallback" : ""} | ShipTarget`;
  }
  if (isSplit.value) return `Choose a feature for “${id.value}” | ShipTarget`;
  return "Feature | ShipTarget";
});
const pageDescription = computed(() => {
  if (feature.value) {
    return `${baselineText(feature.value.baseline)}${baselineDate.value ? ` since ${formatDate(baselineDate.value)}` : ""}. ${feature.value.description}`;
  }
  return `${id.value} was split into several web features. Choose the feature you meant.`;
});

useSeoMeta({
  title: pageTitle,
  description: pageDescription,
  ogTitle: pageTitle,
  ogDescription: pageDescription,
  ogType: "article",
});
useHead(() => ({
  link: feature.value
    ? [{ rel: "canonical", href: absoluteUrl(featurePath(feature.value.id)) }]
    : [],
  meta: isSplit.value ? [{ name: "robots", content: "noindex, follow" }] : [],
  script: feature.value
    ? [
        {
          type: "application/ld+json",
          innerHTML: breadcrumbJsonLd([
            { name: "Home", path: "/" },
            { name: "Features", path: "/features" },
            { name: topic.value.title, path: `/topics/${topic.value.id}` },
            { name: feature.value.name, path: featurePath(feature.value.id) },
          ]),
        },
        {
          type: "application/ld+json",
          innerHTML: webpageJsonLd({
            title: `${feature.value.name} browser support`,
            description: feature.value.description,
            path: featurePath(feature.value.id),
            modified: snapshot.value?.publishedAt,
          }),
        },
      ]
    : [],
}));
</script>

<template>
  <div class="page feature-page">
    <template v-if="feature">
      <div class="container feature-head">
        <div class="page-head-row">
          <nav class="breadcrumbs" aria-label="Breadcrumb">
            <RouterLink to="/">Home</RouterLink>
            <span aria-hidden="true">/</span>
            <RouterLink to="/features">Features</RouterLink>
            <span aria-hidden="true">/</span>
            <RouterLink :to="`/topics/${topic.id}`">{{ topic.title }}</RouterLink>
            <span aria-hidden="true">/</span>
            <span aria-current="page">{{ feature.name }}</span>
          </nav>
          <AgentPageActions />
        </div>
        <h1 tabindex="-1" data-pagefind-meta="title">{{ feature.name }}</h1>
        <p class="feature-head__description">{{ feature.description }}</p>
        <div class="feature-head__meta">
          <span class="baseline-badge" :class="`baseline-badge--${feature.baseline.status}`">
            {{ baselineShort(feature.baseline) }}
          </span>
          <span v-if="baselineDateLabel">{{ baselineDateLabel }}</span>
          <span v-if="hasFallback" class="pill pill--live">Reviewed fallback guidance</span>
          <a class="text-link" :href="feature.mdnUrl" target="_blank" rel="noopener noreferrer">
            MDN Web Docs
            <svg class="icon icon--sm" aria-hidden="true"><use href="#i-external" /></svg>
          </a>
        </div>
      </div>

      <div class="container feature-layout">
        <article class="feature-main" data-pagefind-body>
          <span data-pagefind-filter="type:feature"></span>
          <span :data-pagefind-filter="`topic:${feature.topic}`"></span>
          <span :data-pagefind-filter="`baseline:${feature.baseline.status}`"></span>
          <span :data-pagefind-filter="`fallback:${hasFallback ? 'yes' : 'no'}`"></span>
          <section class="feature-section" aria-labelledby="support-title">
            <h2 id="support-title">Browser support</h2>
            <p>
              First version with full support in each core browser. A missing version means the
              browser does not support the feature in the current snapshot.
            </p>
            <div
              class="docs-table-wrap"
              role="region"
              aria-label="Browser support for this feature"
              tabindex="0"
            >
              <table class="docs-table">
                <caption>
                  Supported since, per browser
                </caption>
                <thead>
                  <tr>
                    <th scope="col">Browser</th>
                    <th scope="col">Supported since</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="row in rows" :key="row.browser">
                    <th scope="row">
                      <span class="docs-browser">
                        <img
                          v-if="browserIcon(row.browser)"
                          class="docs-browser-icon"
                          :src="browserIcon(row.browser)"
                          alt=""
                          width="16"
                          height="16"
                        />
                        {{ row.label }}
                      </span>
                    </th>
                    <td>{{ row.version ?? "Not supported" }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p v-if="feature.discouraged" class="feature-warning">
              This feature is marked as discouraged. Prefer a modern alternative when one exists.
            </p>
          </section>

          <section
            id="fallback"
            class="feature-section feature-fallback"
            aria-labelledby="fallback-title"
          >
            <div class="section-heading">
              <h2 id="fallback-title">Fallback guidance</h2>
              <span v-if="hasFallback && note?.reviewed" class="feature-reviewed">
                Reviewed {{ formatDate(note.reviewed) }}
              </span>
            </div>
            <template v-if="hasFallback">
              <div v-for="(fallback, index) in fallbacks" :key="index" class="fallback-card">
                <h3>{{ fallback.strategy }}</h3>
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
                    No maintained drop-in polyfill is listed. Use the approach above.
                  </p>
                  <SuggestFallback />
                </template>
              </div>
              <p class="fallback-disclaimer">
                This is editorial guidance, not a test result. ShipTarget does not test or endorse
                these packages. Read each package page and test the behavior in your own pages
                before you ship it.
                <RouterLink to="/fallbacks">Browse all reviewed fallbacks</RouterLink>.
              </p>
            </template>
            <div v-else class="fallback-empty-card">
              <p><strong>No reviewed fallback guidance yet.</strong></p>
              <p>
                The support data above comes from the current snapshot. Fallback guidance is added
                after an approach is reviewed. Until then, check the feature specification and
                current browser support before choosing a progressive enhancement.
              </p>
              <SuggestFallback />
            </div>
          </section>

          <section v-if="note" class="feature-section feature-notes" aria-labelledby="notes-title">
            <h2 id="notes-title">Notes</h2>
            <div class="prose">
              <ContentRenderer :value="note" />
            </div>
          </section>

          <section
            v-if="feature.spec.length > 0"
            class="feature-section"
            aria-labelledby="specs-title"
          >
            <h2 id="specs-title">Specification and sources</h2>
            <ul class="feature-links">
              <li v-for="link in feature.spec" :key="link">
                <a :href="link" target="_blank" rel="noopener noreferrer">{{ link }}</a>
              </li>
              <li>
                <a
                  href="https://shiptarget.graficos.net/api/meta"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Snapshot sources, versions and licences
                </a>
              </li>
            </ul>
          </section>
        </article>

        <aside class="feature-aside">
          <section class="feature-aside__card">
            <h2>Check your target</h2>
            <template v-if="inInspectorPreview">
              <p>
                See whether the browsers your project supports can use
                <code>{{ feature.name }}</code> today.
              </p>
              <RouterLink
                class="g-button g-button--solid g-button--md"
                :to="{ path: '/app', query: { feature: feature.id } }"
              >
                Open the Inspector
              </RouterLink>
            </template>
            <template v-else>
              <p>
                The Inspector preview covers 12 curated features. The
                <RouterLink to="/docs/change-feeds">feed API</RouterLink> accepts any feature ID in
                the snapshot, including <code>{{ feature.id }}</code>.
              </p>
            </template>
          </section>

          <section v-if="related.length > 0" class="feature-aside__card">
            <h2>Related features</h2>
            <ul class="feature-related">
              <li v-for="item in related" :key="item.id">
                <RouterLink :to="featurePath(item.id)">{{ item.name }}</RouterLink>
                <span class="baseline-badge" :class="`baseline-badge--${item.baseline.status}`">
                  {{ baselineShort(item.baseline) }}
                </span>
              </li>
            </ul>
          </section>

          <section class="feature-aside__card feature-aside__source">
            <h2>About this page</h2>
            <p>
              Support facts come from snapshot
              <a
                href="https://shiptarget.graficos.net/api/meta"
                target="_blank"
                rel="noopener noreferrer"
              >
                {{ snapshot?.hash.slice(0, 12) }}
              </a>
              published {{ formatDate(snapshot?.publishedAt) }}.
            </p>
            <p>
              Coverage numbers are estimates.
              <RouterLink to="/docs/data-sources">Data sources</RouterLink> and
              <RouterLink to="/legal">legal notes</RouterLink>.
            </p>
          </section>
        </aside>
      </div>
    </template>

    <template v-else-if="isSplit">
      <div class="container catalog-header">
        <nav class="breadcrumbs" aria-label="Breadcrumb">
          <RouterLink to="/">Home</RouterLink>
          <span aria-hidden="true">/</span>
          <RouterLink to="/features">Features</RouterLink>
        </nav>
        <p class="eyebrow">Feature moved</p>
        <h1 tabindex="-1">“{{ id }}” was split into several features</h1>
        <p>Choose the feature you meant. The old ID no longer names a single feature.</p>
      </div>
      <section class="container catalog-browse">
        <ul class="catalog-list">
          <li v-for="item in splitFeatures" :key="item.id">
            <RouterLink class="catalog-row" :to="featurePath(item.id)">
              <span class="catalog-row__head">
                <span class="catalog-row__name">{{ item.name }}</span>
                <span class="baseline-badge" :class="`baseline-badge--${item.baseline.status}`">
                  {{ baselineShort(item.baseline) }}
                </span>
              </span>
              <span class="catalog-row__description">{{ item.description }}</span>
              <span class="catalog-row__meta"><code>{{ item.id }}</code></span>
            </RouterLink>
          </li>
        </ul>
      </section>
    </template>
  </div>
</template>
