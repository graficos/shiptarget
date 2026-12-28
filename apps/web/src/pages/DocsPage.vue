<script setup lang="ts">
import DocsMath from "../components/DocsMath.vue";
import DocsBlockers from "../components/DocsBlockers.vue";
import DocsFeeds from "../components/DocsFeeds.vue";
import DocsRoadmap from "../components/DocsRoadmap.vue";
import DocsSources from "../components/DocsSources.vue";

const sections = [
  { id: "how-the-math-works", label: "How the math works" },
  { id: "blockers", label: "Blockers and unblockers" },
  { id: "change-feeds", label: "Change feeds" },
  { id: "roadmap", label: "Roadmap" },
  { id: "data-sources", label: "Data sources and licences" },
  { id: "independence", label: "Independence" },
];
</script>

<template>
  <div class="page docs-page">
    <div class="container docs-header">
      <h1 id="docs-title" tabindex="-1">ShipTarget docs</h1>
      <p>
        How ShipTarget calculates coverage, finds blocking browsers, builds change feeds and records
        its data sources.
      </p>
    </div>

    <div class="container docs-layout">
      <aside class="docs-aside">
        <nav aria-label="On this page">
          <h2 class="docs-aside__title">On this page</h2>
          <ul>
            <li v-for="section in sections" :key="section.id">
              <a :href="`#${section.id}`">{{ section.label }}</a>
            </li>
          </ul>
        </nav>
      </aside>

      <div class="docs-content">
        <DocsMath />
        <DocsBlockers />
        <DocsFeeds />
        <DocsRoadmap />
        <DocsSources />

        <section id="independence" class="docs-section" aria-labelledby="independence-title">
          <h2 id="independence-title">Independence</h2>
          <p>
            ShipTarget is an independent open-source project. It is not affiliated with, sponsored
            by or endorsed by Google, W3C, the WebDX Community Group, Baseline, caniuse,
            Statcounter, Cloudflare, Akamai or RUM Archive. Baseline and the Baseline logos are
            trademarks of Google; other names belong to their owners.
          </p>
          <p>
            ShipTarget uses the term Baseline as a factual label for feature status. It does not use
            Baseline logos and does not imply endorsement by Google or the WebDX Community Group.
          </p>
        </section>
      </div>
    </div>
  </div>
</template>
