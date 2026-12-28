<script setup lang="ts">
import { computed, ref } from "vue";
import { GTag } from "@graficos/g-tag";
import IconSearch from "~icons/fluent/search-24-regular";
import IconCheck from "~icons/fluent/checkmark-circle-24-filled";
import IconWarning from "~icons/fluent/warning-24-filled";
import IconOpen from "~icons/fluent/open-24-regular";
import IconBook from "~icons/fluent/book-24-regular";
import { readinessData } from "../data/readiness.ts";
import {
  currentFeature,
  currentQuery,
  desk,
  evaluation,
  evaluations,
  setFilter,
  visibleFeatures,
  type FeatureFilter,
} from "../lib/desk.ts";
import {
  agentLabel,
  baselineLabel,
  featureUrl,
  formatDate,
  formatPct,
  type BlockingRuntime,
} from "../lib/readiness.ts";

const search = ref("");
const snapshotDate = formatDate(readinessData.meta.publishedAt);
const featureLink = computed(() => featureUrl(readinessData, currentFeature.value.id));
const barActive = computed(() => desk.minCoverage > 0);
const barLabel = computed(() => (barActive.value ? `${desk.minCoverage}% minimum` : "Off"));

const filterTabs: Array<{ id: FeatureFilter; label: string }> = [
  { id: "all", label: "All" },
  { id: "ready", label: "Ready" },
  { id: "fallback", label: "Fallback" },
];

const filteredFeatures = computed(() => {
  const value = search.value.trim().toLowerCase();
  if (value === "") return visibleFeatures.value;
  return visibleFeatures.value.filter(
    (feature) =>
      feature.name.toLowerCase().includes(value) || feature.blurb.toLowerCase().includes(value),
  );
});

const verdict = computed(() => {
  const result = evaluation.value;
  const feature = currentFeature.value;
  const bar = desk.minCoverage;
  const native = formatPct(result.nativeCoveragePct);
  const families = result.blockers.length;
  const plural = families === 1 ? "browser family needs" : "browser families need";

  if (result.ready) {
    return {
      kind: "ready" as const,
      label: "Ship it!",
      sub:
        bar > 0
          ? `Every browser in your target supports ${feature.name}. Native coverage is ${native}, which clears your ${bar}% bar.`
          : `Every browser in your target supports ${feature.name}. Native coverage is ${native}.`,
    };
  }

  if (!result.supportedByTarget) {
    return {
      kind: "fallback" as const,
      label: "Use a fallback",
      sub:
        bar > 0 && !result.meetsCoverageBar
          ? `${families} ${plural} a newer version first. Native coverage is also below your ${bar}% bar.`
          : `${families} ${plural} a newer version first. A fallback covers the gap today.`,
    };
  }

  return {
    kind: "fallback" as const,
    label: "Below coverage bar",
    sub: `${feature.name} works in every browser in your target. Native coverage is ${native}, below your ${bar}% bar.`,
  };
});

const stampKey = computed(
  () =>
    `${desk.queryId}|${desk.region}|${desk.device}|${desk.minCoverage}|${desk.featureId}|${verdict.value.kind}`,
);

const sortedBlockers = computed<BlockingRuntime[]>(() =>
  [...evaluation.value.blockers].sort(
    (left, right) =>
      right.sharePct - left.sharePct ||
      agentLabel(left.agent).localeCompare(agentLabel(right.agent)),
  ),
);

function blockerShare(sharePct: number): string {
  return sharePct > 0 ? `${sharePct.toFixed(2)}% of users` : "<0.01% of users";
}

function blockerLabel(blocker: BlockingRuntime): string {
  const browser = agentLabel(blocker.agent);
  if (blocker.reason === "no-data") return `${browser} (no data)`;
  if (blocker.reason === "not-supported") return `${browser} (not supported)`;
  return `${browser} < ${blocker.requiredVersion}`;
}

function blockerUnblocker(blocker: BlockingRuntime): string {
  const browser = agentLabel(blocker.agent);
  if (blocker.reason === "no-data") return "Needs compatibility data";
  if (blocker.reason === "not-supported") return "No supported version in data";
  return `${browser} ${blocker.requiredVersion}+`;
}
</script>

<template>
  <section class="tool inspector-tool" aria-labelledby="inspector-title">
    <header class="tool-head">
      <div>
        <h1 id="inspector-title">Inspector</h1>
        <p>Check a feature against a Baseline target.</p>
      </div>
      <RouterLink class="text-link tool-head__link" to="/docs#how-the-math-works">
        <IconBook />
        How the math works
      </RouterLink>
    </header>

    <section class="inspector-controls" aria-label="Inspector controls">
      <fieldset class="control-field control-field--target">
        <legend class="control-label">Browserslist target</legend>
        <div class="target-pills">
          <label
            v-for="query in readinessData.queries"
            :key="query.id"
            class="target-pill"
            :class="{ 'is-active': desk.queryId === query.id }"
            :title="query.hint"
          >
            <input
              v-model="desk.queryId"
              class="sr-only"
              type="radio"
              name="target"
              :value="query.id"
            />
            <span>{{ query.q }}</span>
          </label>
        </div>
      </fieldset>

      <label class="control-field">
        <span class="control-label">Region</span>
        <select v-model="desk.region" class="control-select">
          <option v-for="region in readinessData.regions" :key="region.id" :value="region.id">
            {{ region.label }}
          </option>
        </select>
      </label>

      <label class="control-field">
        <span class="control-label">Device</span>
        <select v-model="desk.device" class="control-select">
          <option v-for="device in readinessData.devices" :key="device.id" :value="device.id">
            {{ device.label }}
          </option>
        </select>
      </label>

      <label class="control-field control-field--range">
        <span class="control-label">
          Coverage bar
          <output class="control-output" :class="{ 'is-set': barActive }">{{ barLabel }}</output>
        </span>
        <input
          v-model.number="desk.minCoverage"
          class="control-range"
          type="range"
          min="0"
          max="100"
          step="5"
          aria-label="Optional minimum native coverage bar. Zero turns it off."
        />
      </label>
    </section>
    <p class="inspector-hint">{{ currentQuery.hint }}</p>

    <div class="inspector-grid">
      <aside class="feature-panel" aria-labelledby="features-title">
        <div class="feature-panel__head">
          <h2 id="features-title" class="feature-panel__title">Features</h2>
          <div class="filter-tabs" role="group" aria-label="Filter features">
            <button
              v-for="tab in filterTabs"
              :key="tab.id"
              class="filter-tab"
              :class="{ 'is-active': desk.filter === tab.id }"
              type="button"
              :aria-pressed="desk.filter === tab.id"
              @click="setFilter(tab.id)"
            >
              {{ tab.label }}
            </button>
          </div>
        </div>

        <label class="feature-search">
          <IconSearch aria-hidden="true" />
          <span class="sr-only">Search features</span>
          <input v-model="search" type="search" placeholder="Search features" autocomplete="off" />
        </label>

        <ul class="feature-list" :aria-label="`Features (${filteredFeatures.length})`">
          <li v-for="feature in filteredFeatures" :key="feature.id">
            <button
              class="feature-row"
              :class="{ 'is-selected': feature.id === desk.featureId }"
              type="button"
              :aria-pressed="feature.id === desk.featureId"
              @click="desk.featureId = feature.id"
            >
              <component
                :is="evaluations.get(feature.id)!.ready ? IconCheck : IconWarning"
                class="feature-row__icon"
                :class="evaluations.get(feature.id)!.ready ? 'is-ready' : 'is-fallback'"
                aria-hidden="true"
              />
              <span>{{ feature.name }}</span>
            </button>
          </li>
          <li v-if="filteredFeatures.length === 0" class="feature-empty">
            No features match this search or filter.
          </li>
        </ul>
      </aside>

      <article class="result-panel" aria-labelledby="result-title">
        <header class="result-head">
          <div>
            <h2 id="result-title">{{ currentFeature.name }}</h2>
            <p>{{ currentFeature.blurb }}</p>
          </div>
          <GTag
            class="result-baseline"
            :title="`${baselineLabel(currentFeature)} since ${formatDate(currentFeature.baseline.date)}`"
          >
            {{ baselineLabel(currentFeature) }} ({{ formatDate(currentFeature.baseline.date) }})
          </GTag>
        </header>

        <div class="result-verdict" :class="`result-verdict--${verdict.kind}`" aria-live="polite">
          <span :key="stampKey" class="stamp" :class="`stamp--${verdict.kind}`">
            <component
              :is="verdict.kind === 'ready' ? IconCheck : IconWarning"
              aria-hidden="true"
            />
            {{ verdict.label }}
          </span>
          <p>{{ verdict.sub }}</p>
        </div>

        <div class="result-metrics">
          <div class="result-metric">
            <div class="result-metric__head">
              <span class="control-label">Target coverage</span>
              <strong>{{ formatPct(evaluation.targetCoveragePct) }}</strong>
            </div>
            <div
              class="meter-track"
              role="img"
              :aria-label="`Target coverage ${formatPct(evaluation.targetCoveragePct, 2)} percent`"
            >
              <span
                class="meter-fill meter-fill--target"
                :style="{ width: `${evaluation.targetCoveragePct}%` }"
              ></span>
            </div>
            <p>of users are on browsers inside your target</p>
          </div>

          <div class="result-metric">
            <div class="result-metric__head">
              <span class="control-label">Native coverage</span>
              <strong>{{ formatPct(evaluation.nativeCoveragePct) }}</strong>
            </div>
            <div
              class="meter-track"
              role="img"
              :aria-label="`Native coverage ${formatPct(evaluation.nativeCoveragePct, 2)} percent`"
            >
              <span
                class="meter-fill"
                :class="
                  barActive
                    ? evaluation.meetsCoverageBar
                      ? 'meter-fill--ready'
                      : 'meter-fill--fallback'
                    : 'meter-fill--native'
                "
                :style="{ width: `${evaluation.nativeCoveragePct}%` }"
              ></span>
              <span
                v-if="barActive"
                class="meter-tick"
                :style="{ left: `${desk.minCoverage}%` }"
                aria-hidden="true"
              ></span>
            </div>
            <p>
              of users have a browser that supports {{ currentFeature.name
              }}<template v-if="barActive">. Coverage bar at {{ desk.minCoverage }}%</template>
            </p>
          </div>
        </div>

        <p class="result-sample">
          Sample snapshot results from {{ snapshotDate }}. These numbers are estimates and do not
          measure your own visitors.
        </p>

        <section class="result-blockers" aria-labelledby="blockers-heading">
          <header class="result-blockers__head">
            <h3 id="blockers-heading">Blocking browsers</h3>
            <span>
              {{
                sortedBlockers.length === 0
                  ? "No blockers"
                  : `${sortedBlockers.length} ${sortedBlockers.length === 1 ? "blocker" : "blockers"}`
              }}
            </span>
          </header>

          <ul v-if="sortedBlockers.length > 0" class="blocker-rows">
            <li
              v-for="blocker in sortedBlockers"
              :key="`${blocker.agent}|${blocker.reason}|${blocker.requiredVersion ?? ''}`"
              class="blocker-row"
            >
              <IconWarning class="blocker-row__icon" aria-hidden="true" />
              <div class="blocker-row__main">
                <strong>{{ blockerLabel(blocker) }}</strong>
                <span>{{ blockerShare(blocker.sharePct) }}</span>
              </div>
              <div class="blocker-row__unblock">
                <span>Unblocks with</span>
                <strong>{{ blockerUnblocker(blocker) }}</strong>
              </div>
            </li>
          </ul>
          <p v-else class="blocker-clear">
            <IconCheck aria-hidden="true" />
            {{
              evaluation.supportedByTarget
                ? "No blocking browsers. Every browser in your target supports this feature."
                : "No blocking browsers in this target."
            }}
          </p>
        </section>

        <footer class="result-links">
          <a :href="featureLink" target="_blank" rel="noopener noreferrer">
            Feature page
            <IconOpen aria-hidden="true" />
          </a>
          <RouterLink to="/docs#how-the-math-works">
            How the math works
            <IconBook aria-hidden="true" />
          </RouterLink>
        </footer>
      </article>
    </div>
  </section>
</template>
