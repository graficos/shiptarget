<script setup lang="ts">
import { computed, onMounted } from "vue";
import { groupDocs } from "../../lib/docs.ts";
import { absoluteUrl, webpageJsonLd } from "../../lib/seo.ts";

const { data: docs } = await useAsyncData("docs-all", () => queryCollection("docs").all());
const groups = computed(() => groupDocs(docs.value ?? []));
const title = "ShipTarget docs: coverage, blockers, feeds and data | ShipTarget";
const description =
  "Learn how ShipTarget computes coverage, finds blocking browsers, builds change feeds and uses open browser data.";

useSeoMeta({ title, description, ogTitle: title, ogDescription: description, ogType: "website" });
useHead({
  link: [{ rel: "canonical", href: absoluteUrl("/docs") }],
  script: [
    {
      type: "application/ld+json",
      innerHTML: webpageJsonLd({ title, description, path: "/docs" }),
    },
  ],
});

const legacyAnchors: Record<string, string> = {
  concepts: "/docs/concepts",
  "how-the-math-works": "/docs/how-the-math-works",
  blockers: "/docs/blockers",
  "change-feeds": "/docs/change-feeds",
  roadmap: "/docs/roadmap",
  "data-sources": "/docs/data-sources",
  independence: "/docs/independence",
};

onMounted(() => {
  const target = legacyAnchors[window.location.hash.replace(/^#/, "")];
  if (target) void navigateTo(target, { replace: true });
});
</script>

<template>
  <div class="page docs-page">
    <div class="container docs-header">
      <div class="page-head-row">
        <p class="eyebrow">Documentation</p>
        <AgentPageActions />
      </div>
      <h1 id="docs-title" tabindex="-1">ShipTarget docs</h1>
      <p>
        What the words mean, how the math works and where the numbers come from. Written in plain
        language, with links deeper where it gets technical.
      </p>
    </div>

    <div class="container docs-index">
      <section v-for="group in groups" :key="group.title" class="docs-index__group">
        <h2>{{ group.title }}</h2>
        <ul>
          <li v-for="doc in group.items" :key="doc.path">
            <RouterLink :to="doc.path">{{ doc.title }}</RouterLink>
            <p>{{ doc.description }}</p>
          </li>
        </ul>
      </section>
    </div>
  </div>
</template>
