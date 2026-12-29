<script setup lang="ts">
import { computed } from "vue";
import { loadSiteCatalog } from "../../lib/catalog-data.ts";
import { allTopics } from "../../lib/topics.ts";
import { absoluteUrl, webpageJsonLd } from "../../lib/seo.ts";

const { data } = await useAsyncData("topic-index", async () => {
  const catalog = await loadSiteCatalog();
  return allTopics().map((topic) => ({
    ...topic,
    count: catalog.features.filter((feature) => feature.topic === topic.id).length,
  }));
});
const topics = computed(() => data.value ?? []);
const title = "Web platform areas | ShipTarget";
const description =
  "Browse web features by area, from CSS and HTML to graphics, performance and security.";

useSeoMeta({ title, description, ogTitle: title, ogDescription: description, ogType: "website" });
useHead({
  link: [{ rel: "canonical", href: absoluteUrl("/topics") }],
  script: [
    {
      type: "application/ld+json",
      innerHTML: webpageJsonLd({ title, description, path: "/topics" }),
    },
  ],
});
</script>

<template>
  <div class="page catalog-page">
    <div class="container catalog-header">
      <div class="page-head-row">
        <p class="eyebrow">Browse</p>
        <AgentPageActions />
      </div>
      <h1 tabindex="-1">Web platform areas</h1>
      <p>
        Start with the part of the platform you are working on. Every feature belongs to one area.
      </p>
    </div>
    <section class="container catalog-topics">
      <ul class="topic-grid">
        <li v-for="item in topics" :key="item.id">
          <RouterLink class="topic-card" :to="`/topics/${item.id}`">
            <span class="topic-card__title">{{ item.title }}</span>
            <span class="topic-card__description">{{ item.description }}</span>
            <span class="topic-card__meta">{{ item.count }} features</span>
          </RouterLink>
        </li>
      </ul>
    </section>
  </div>
</template>
