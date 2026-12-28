<script setup lang="ts">
import { readinessData, siteLinks } from "../data/readiness.ts";

const items = [
  {
    title: "Release timeline",
    status: "Planned",
    tone: "planned",
    body: "Browser releases, feature readiness transitions and filters for browser, OS or device and region in one view.",
    links: [],
  },
  {
    title: "CLI and static analysis",
    status: "Planned",
    tone: "planned",
    body: "The same checks in your terminal and CI. Scan a codebase to see which features your own code uses, and get the same verdicts and notifications as the app. One engine serves the GUI, the CLI and the feeds.",
    links: [],
  },
  {
    title: "Date-range diff",
    status: "Planned",
    tone: "planned",
    body: "Compare two dates or releases and show the share of the audience each transition unlocked. It uses the same engine as the feed events.",
    links: [],
  },
  {
    title: "Feature pages",
    status: "Minimal pages live today",
    tone: "live",
    body: "Baseline status, support matrix, native and target coverage, blockers, polyfill links and spec or MDN links. The public Worker serves minimal pages today. Richer pages are next.",
    links: [
      { label: "Subgrid", href: `${readinessData.apiOrigin}/features/subgrid` },
      { label: "Popover", href: `${readinessData.apiOrigin}/features/popover` },
    ],
  },
  {
    title: "Legal and attribution page",
    status: "Planned, endpoints live today",
    tone: "partial",
    body: "A sources and licences page rendered by the Worker and linked from feeds and API responses. Until it ships, read the site's legal and data notes page, or the live snapshot metadata and the adapted usage dataset directly.",
    links: [
      { label: "/api/meta", href: siteLinks.apiMeta },
      { label: "/api/usage", href: siteLinks.apiUsage },
    ],
  },
  {
    title: "Docs and AI page",
    status: "Planned, repo docs live today",
    tone: "partial",
    body: "A home for the agent skill snippet and WebMCP tools. The tools will query feature support, resolve Browserslist strings and compose feed URLs. The feed API docs are in the repository today.",
    links: [{ label: "README and feed API docs", href: siteLinks.feedDocs }],
  },
];
</script>

<template>
  <section id="roadmap" class="docs-section" aria-labelledby="roadmap-title">
    <h2 id="roadmap-title">Roadmap</h2>
    <p>
      The homepage and the app are the first part of the web app. The app holds the inspector and
      fallbacks tools today. More tools are planned, next to a CLI and static analysis. The links
      below show what exists today.
    </p>
    <ul class="docs-roadmap">
      <li v-for="item in items" :key="item.title">
        <div class="docs-roadmap__head">
          <h3>{{ item.title }}</h3>
          <span class="pill" :class="item.tone === 'live' ? 'pill--live' : 'pill--outline'">{{
            item.status
          }}</span>
        </div>
        <p>{{ item.body }}</p>
        <ul v-if="item.links.length" class="docs-roadmap__links">
          <li v-for="link in item.links" :key="link.href">
            <a class="text-link" :href="link.href" target="_blank" rel="noopener noreferrer">
              {{ link.label }}
              <svg class="icon icon--sm" aria-hidden="true"><use href="#i-external" /></svg>
            </a>
          </li>
        </ul>
      </li>
    </ul>
  </section>
</template>
