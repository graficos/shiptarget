<script setup lang="ts">
import { computed } from "vue";
import { readinessData } from "../data/readiness.ts";
import {
  agentLabel,
  evaluateReadiness,
  featureUrl,
  formatPct,
  usageFor,
  versionRange,
} from "../lib/readiness.ts";

const widely = readinessData.queries.find((entry) => entry.id === "widely")!;
const usage = usageFor(readinessData, "global", "all");

const rows = computed(() =>
  readinessData.features.map((feature) => {
    const result = evaluateReadiness(feature, widely, usage, readinessData.engines);
    let summary = "No blocking browsers.";
    if (result.blockers.length > 0) {
      summary = result.blockers
        .map((blocker) => {
          const browser = agentLabel(blocker.agent);
          const range = versionRange(blocker.versions);
          if (blocker.reason === "no-data") {
            return `${browser} ${range}: no compatibility data. Counted as a blocker.`;
          }
          if (blocker.reason === "not-supported") {
            return `${browser} ${range}: not supported.`;
          }
          return `${browser} ${range} (${formatPct(blocker.sharePct, 2)} of users). Unblocks with ${browser} ${blocker.requiredVersion}.`;
        })
        .join(" ");
    }
    return {
      id: feature.id,
      name: feature.name,
      url: featureUrl(readinessData, feature.id),
      verdict: result.ready
        ? "Ready to ship"
        : result.supportedByTarget
          ? "Below coverage bar"
          : "Use a fallback",
      badge: result.ready
        ? "badge--ready"
        : result.supportedByTarget
          ? "badge--pending"
          : "badge--lifejacket",
      icon: result.ready ? "i-star" : result.supportedByTarget ? "i-steam" : "i-lifebuoy",
      target: formatPct(result.targetCoveragePct, 2),
      native: formatPct(result.nativeCoveragePct, 2),
      summary,
    };
  }),
);
</script>

<template>
  <section id="blockers" class="docs-section" aria-labelledby="blockers-title">
    <h2 id="blockers-title">Blockers and unblockers</h2>
    <p>
      A target can contain a browser version that does not support a feature. ShipTarget calls that
      version a blocking browser. Each blocker shows its share of the selected audience and the
      first version that adds support.
    </p>
    <p>
      Browsers without compatibility data count as blockers. ShipTarget fails closed and does not
      guess. Opera, Opera Mobile, Samsung Internet and Android WebView use engine versions. Older or
      niche browsers without data stay blocked.
    </p>

    <div
      class="docs-table-wrap"
      role="region"
      aria-label="Sample feature table for baseline widely available, Global and all devices"
      tabindex="0"
    >
      <table class="docs-table">
        <caption>
          Sample feature table for
          <code>baseline widely available</code
          >, Global and all devices
        </caption>
        <thead>
          <tr>
            <th scope="col">Feature</th>
            <th scope="col">Verdict</th>
            <th scope="col">Target coverage</th>
            <th scope="col">Native coverage</th>
            <th scope="col">Blocking browsers and unblockers</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in rows" :key="row.id">
            <th scope="row">
              <a :href="row.url" target="_blank" rel="noopener noreferrer">{{ row.name }}</a>
            </th>
            <td>
              <span class="badge" :class="row.badge">
                <svg class="icon" aria-hidden="true"><use :href="`#${row.icon}`" /></svg>
                <span>{{ row.verdict }}</span>
              </span>
            </td>
            <td class="docs-num">{{ row.target }}</td>
            <td class="docs-num">{{ row.native }}</td>
            <td>{{ row.summary }}</td>
          </tr>
        </tbody>
      </table>
    </div>
    <p class="docs-table-note">
      Feature names link to the minimal support pages served by the public Worker. Richer feature
      pages are on the roadmap. For common fallback approaches and packages, open the
      <RouterLink to="/app/fallbacks">Fallbacks and polyfills</RouterLink> tool in the app.
    </p>
  </section>
</template>
