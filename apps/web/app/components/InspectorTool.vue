<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";
import { GSelect } from "@graficos/g-select";
import { GTag } from "@graficos/g-tag";
import IconSearch from "~icons/fluent/search-24-regular";
import IconCheck from "~icons/fluent/checkmark-circle-24-filled";
import IconWarning from "~icons/fluent/warning-24-filled";
import IconOpen from "~icons/fluent/open-24-regular";
import IconBook from "~icons/fluent/book-24-regular";
import VerdictStamp from "./VerdictStamp.vue";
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

const route = useRoute();
const router = useRouter();
const search = ref("");
const searchInputRef = ref<HTMLInputElement | null>(null);
const snapshotDate = formatDate(readinessData.meta.publishedAt);
const featureLink = computed(() =>
  currentFeature.value ? featureUrl(currentFeature.value.id) : "/features",
);
const barActive = computed(() => desk.minCoverage > 0);
const barLabel = computed(() => (barActive.value ? `${desk.minCoverage}% minimum` : "Off"));
const defaultQueryId = readinessData.queries[0]!.id;
const regionItems = readinessData.regions.map((entry) => ({
  value: entry.id,
  label: entry.label,
}));
const deviceItems = readinessData.devices.map((entry) => ({
  value: entry.id,
  label: entry.label,
}));
const quickPicks = computed(() =>
  ["popover", "subgrid", "view-transitions", "anchor-positioning"]
    .map((id) => readinessData.features.find((entry) => entry.id === id))
    .filter((entry) => entry !== undefined),
);

function selectFeature(id: string): void {
  desk.featureId = id;
  if (!visibleFeatures.value.some((feature) => feature.id === id)) desk.filter = "all";
}

function applyRouteQuery(): void {
  const featureId = typeof route.query.feature === "string" ? route.query.feature : "";
  if (featureId && readinessData.features.some((entry) => entry.id === featureId)) {
    desk.featureId = featureId;
  }
  const target = typeof route.query.q === "string" ? route.query.q.trim() : "";
  if (target) {
    const query = readinessData.queries.find(
      (entry) => entry.id === target || entry.q.toLowerCase() === target.toLowerCase(),
    );
    if (query) desk.queryId = query.id;
  }
  const region = typeof route.query.region === "string" ? route.query.region : "";
  const matchedRegion = readinessData.regions.find(
    (entry) => entry.id.toLowerCase() === region.toLowerCase(),
  );
  if (matchedRegion) desk.region = matchedRegion.id;
  const device = typeof route.query.device === "string" ? route.query.device.toLowerCase() : "";
  const matchedDevice = readinessData.devices.find((entry) => entry.id === device);
  if (matchedDevice) desk.device = matchedDevice.id;
  const coverage =
    typeof route.query.minCoverage === "string" ? Number(route.query.minCoverage) : Number.NaN;
  if (Number.isFinite(coverage) && coverage >= 0 && coverage <= 100) {
    desk.minCoverage = Math.round(coverage / 5) * 5;
  }
}

function syncRouteQuery(): void {
  if (import.meta.server) return;
  const next: Record<string, string> = {};
  if (desk.featureId) next.feature = desk.featureId;
  if (desk.queryId !== defaultQueryId) next.q = currentQuery.value.q;
  if (desk.region !== "global") next.region = desk.region;
  if (desk.device !== "all") next.device = desk.device;
  if (desk.minCoverage > 0) next.minCoverage = String(desk.minCoverage);
  const current = route.query;
  const same =
    Object.keys(next).length === Object.keys(current).length &&
    Object.entries(next).every(([key, value]) => String(current[key] ?? "") === value);
  if (!same) void router.replace({ query: next });
}

onMounted(() => {
  applyRouteQuery();
  if (!currentFeature.value) searchInputRef.value?.focus();
});

watch(
  () => [desk.featureId, desk.queryId, desk.region, desk.device, desk.minCoverage] as const,
  () => syncRouteQuery(),
);
watch(() => route.query, applyRouteQuery, { deep: true });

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
  if (!result || !feature) return null;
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
    `${desk.queryId}|${desk.region}|${desk.device}|${desk.minCoverage}|${desk.featureId}|${verdict.value?.kind ?? ""}`,
);

const sortedBlockers = computed<BlockingRuntime[]>(() =>
  [...(evaluation.value?.blockers ?? [])].sort(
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
        <p>Preview: check 12 curated features against three preset Baseline targets.</p>
      </div>
      <RouterLink class="text-link tool-head__link" to="/docs/concepts">
        <IconBook />
        Words we use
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
        <GSelect v-model="desk.region" class="control-select" :items="regionItems" />
      </label>

      <label class="control-field">
        <span class="control-label">Device</span>
        <GSelect v-model="desk.device" class="control-select" :items="deviceItems" />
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
          <input
            ref="searchInputRef"
            v-model="search"
            type="search"
            placeholder="Search features"
            autocomplete="off"
          />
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

      <article
        v-if="currentFeature && evaluation && verdict"
        class="result-panel"
        aria-labelledby="result-title"
      >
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
          <VerdictStamp :key="stampKey" :kind="verdict.kind" :label="verdict.label" />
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
          Results from the {{ snapshotDate }} snapshot. These numbers are estimates and do not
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
          <a :href="currentFeature.mdnUrl" target="_blank" rel="noopener noreferrer">
            MDN Web Docs
            <IconOpen aria-hidden="true" />
          </a>
          <RouterLink to="/docs/how-the-math-works">
            How the math works
            <IconBook aria-hidden="true" />
          </RouterLink>
        </footer>
      </article>

      <article v-else class="result-panel result-panel--empty" aria-labelledby="result-title">
        <div class="result-empty">
          <p class="eyebrow">No feature selected</p>
          <h2 id="result-title">Pick a feature to check</h2>
          <p>
            Search {{ readinessData.features.length }} features in the list, or start with one of
            these.
          </p>
          <div class="result-empty__picks">
            <button
              v-for="pick in quickPicks"
              :key="pick.id"
              class="g-button g-button--dashed g-button--sm"
              type="button"
              @click="selectFeature(pick.id)"
            >
              {{ pick.name }}
            </button>
          </div>
          <p class="result-empty__note">
            Open any feature page and choose <strong>Open the Inspector</strong> to bring that
            feature here with your target settings.
          </p>
        </div>
      </article>
    </div>
  </section>
</template>
