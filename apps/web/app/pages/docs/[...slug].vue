<script setup lang="ts">
import { computed } from "vue";
import { groupDocs, sortDocs } from "../../lib/docs.ts";
import { absoluteUrl, breadcrumbJsonLd, webpageJsonLd } from "../../lib/seo.ts";

const route = useRoute();
const slug = computed(() => {
  const value = route.params.slug;
  return (Array.isArray(value) ? value.join("/") : String(value ?? "")).replace(/^\/+|\/+$/g, "");
});
const currentPath = computed(() => `/docs/${slug.value}`);

const { data: docs } = await useAsyncData("docs-all", () => queryCollection("docs").all());
const allDocs = computed(() => sortDocs(docs.value ?? []));
const doc = computed(() => allDocs.value.find((entry) => entry.path === currentPath.value));

if (!doc.value) {
  throw createError({ statusCode: 404, statusMessage: "Docs page not found", fatal: true });
}
const page = computed(() => doc.value!);

const groups = computed(() => groupDocs(docs.value ?? []));
const index = computed(() => allDocs.value.findIndex((entry) => entry.path === currentPath.value));
const previous = computed(() => (index.value > 0 ? allDocs.value[index.value - 1] : null));
const next = computed(() => (index.value >= 0 ? allDocs.value[index.value + 1] : null));

interface TocLink {
  id: string;
  text: string;
  depth: number;
}

const toc = computed<TocLink[]>(() => {
  const body = (page.value as { body?: { toc?: { links?: TocLink[] } } }).body;
  return (body?.toc?.links ?? []).filter((link) => link.depth <= 3);
});

const title = computed(() => `${page.value.title} | ShipTarget docs`);
const description = computed(() => page.value.description);

useSeoMeta({
  title,
  description,
  ogTitle: title,
  ogDescription: description,
  ogType: "article",
});
useHead(() => ({
  link: [{ rel: "canonical", href: absoluteUrl(currentPath.value) }],
  script: [
    {
      type: "application/ld+json",
      innerHTML: breadcrumbJsonLd([
        { name: "Home", path: "/" },
        { name: "Docs", path: "/docs" },
        { name: page.value.title, path: currentPath.value },
      ]),
    },
    {
      type: "application/ld+json",
      innerHTML: webpageJsonLd({
        type: "TechArticle",
        title: page.value.title,
        description: page.value.description,
        path: currentPath.value,
      }),
    },
  ],
}));
</script>

<template>
  <div class="page docs-page">
    <div class="container docs-shell">
      <aside class="docs-sidebar" aria-label="Docs navigation">
        <RouterLink class="docs-sidebar__home" to="/docs">Docs home</RouterLink>
        <nav v-for="group in groups" :key="group.title" :aria-label="group.title">
          <h2>{{ group.title }}</h2>
          <ul>
            <li v-for="entry in group.items" :key="entry.path">
              <RouterLink
                :to="entry.path"
                :aria-current="entry.path === currentPath ? 'page' : undefined"
              >
                {{ entry.title }}
              </RouterLink>
            </li>
          </ul>
        </nav>
      </aside>

      <article class="docs-article" data-pagefind-body data-pagefind-filter="type:docs">
        <div class="page-head-row">
          <nav class="breadcrumbs" aria-label="Breadcrumb">
            <RouterLink to="/">Home</RouterLink>
            <span aria-hidden="true">/</span>
            <RouterLink to="/docs">Docs</RouterLink>
            <span aria-hidden="true">/</span>
            <span aria-current="page">{{ doc.title }}</span>
          </nav>
          <AgentPageActions />
        </div>
        <p class="eyebrow">{{ doc.section }}</p>
        <h1 tabindex="-1" data-pagefind-meta="title">{{ doc.title }}</h1>
        <p class="docs-lede">{{ doc.description }}</p>
        <div class="prose">
          <ContentRenderer :value="doc" />
        </div>
        <nav class="docs-pager" aria-label="Docs pages">
          <RouterLink v-if="previous" class="docs-pager__link" :to="previous.path">
            <span>Previous</span>
            <strong>{{ previous.title }}</strong>
          </RouterLink>
          <span v-else></span>
          <RouterLink v-if="next" class="docs-pager__link docs-pager__link--next" :to="next.path">
            <span>Next</span>
            <strong>{{ next.title }}</strong>
          </RouterLink>
        </nav>
      </article>

      <aside v-if="toc.length > 0" class="docs-toc" aria-label="On this page">
        <h2>On this page</h2>
        <ul>
          <li v-for="link in toc" :key="link.id" :class="`docs-toc__depth-${link.depth}`">
            <a :href="`#${link.id}`">{{ link.text }}</a>
          </li>
        </ul>
      </aside>
    </div>
  </div>
</template>
