<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { useRoute } from "vue-router";
import { readinessData, siteLinks } from "../data/readiness.ts";
import {
  apiFeatureUrl,
  browserIcon,
  parseFeatureResponse,
  type FeaturePayload,
  type FeatureResult,
} from "../lib/feature.ts";
import { formatDate } from "../lib/readiness.ts";

const route = useRoute();
const id = computed(() => String(route.params.id ?? ""));
const result = ref<FeatureResult | null>(null);
const pending = ref(true);

watch(
  id,
  async (featureId) => {
    if (featureId === "") return;
    pending.value = true;
    result.value = null;
    try {
      const response = await fetch(apiFeatureUrl(readinessData, featureId));
      result.value = parseFeatureResponse(response.status, await response.json());
    } catch {
      result.value = { kind: "unavailable" };
    } finally {
      pending.value = false;
    }
    if (result.value?.kind === "feature") {
      document.title = `${result.value.feature.name} — ShipTarget`;
    }
  },
  { immediate: true },
);

function baselineLine(baseline: FeaturePayload["baseline"]): string {
  if (baseline.status === "widely") {
    return `Baseline widely available since ${formatDate(baseline.highDate)}`;
  }
  if (baseline.status === "newly") {
    return `Baseline newly available since ${formatDate(baseline.lowDate)}`;
  }
  return "Limited availability";
}
</script>

<template>
  <div class="page docs-page">
    <div class="container docs-header">
      <h1 id="feature-title" tabindex="-1">
        {{ result?.kind === "feature" ? result.feature.name : "Feature" }}
      </h1>
      <p>
        Support data for one web feature, straight from the current
        <a :href="siteLinks.apiMeta" target="_blank" rel="noopener noreferrer">snapshot</a>.
      </p>
    </div>

    <div class="container legal-layout">
      <div class="docs-content">
        <p v-if="pending" role="status">Loading feature…</p>

        <template v-else-if="result?.kind === 'feature'">
          <p v-if="result.feature.description">{{ result.feature.description }}</p>
          <p>{{ baselineLine(result.feature.baseline) }}</p>
          <h2>Browser support</h2>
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
                <tr v-for="row in result.feature.support" :key="row.browser">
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
          <p>
            Data sources and licences are at
            <a :href="siteLinks.apiMeta" target="_blank" rel="noopener noreferrer">/api/meta</a>
            and usage data at
            <a :href="siteLinks.apiUsage" target="_blank" rel="noopener noreferrer">/api/usage</a>.
          </p>
        </template>

        <template v-else-if="result?.kind === 'matches'">
          <p><code>{{ id }}</code> was split into several features. Choose one:</p>
          <ul>
            <li v-for="match in result.matches" :key="match.id">
              <RouterLink :to="`/features/${encodeURIComponent(match.id)}`">
                {{ match.name }}
              </RouterLink>
              <code>{{ match.id }}</code>
            </li>
          </ul>
        </template>

        <template v-else-if="result?.kind === 'not-found'">
          <p>
            No feature with ID <code>{{ id }}</code> exists in the current snapshot. Check the
            <RouterLink to="/docs">docs</RouterLink> or browse the
            <a :href="siteLinks.apiFeed" target="_blank" rel="noopener noreferrer">feed</a>.
          </p>
        </template>

        <template v-else>
          <p role="alert">
            Feature data is unavailable right now. Try again in a moment, or read the
            <RouterLink to="/docs">docs</RouterLink>.
          </p>
        </template>
      </div>
    </div>
  </div>
</template>
