<script setup lang="ts">
import { computed, ref } from "vue";
import { GSelect } from "@graficos/g-select";
import IconSparkle from "~icons/fluent/sparkle-24-regular";
import IconCopy from "~icons/fluent/copy-24-regular";
import IconOpen from "~icons/fluent/open-24-regular";
import { readinessData } from "../data/readiness.ts";
import { desk, deskFeatures, setDeskFeatures, watchState } from "../lib/desk.ts";
import { loadInspectorFeatures } from "../lib/inspector.ts";
import {
  BROWSER_LABELS,
  feedUrl,
  type Cadence,
  type FeedFormat,
  type SupportBrowser,
} from "../lib/readiness.ts";
import { parseWatchText, type ParsedWatch } from "../lib/nlp.ts";

const prompt = ref("");
const lastParsed = ref<ParsedWatch | null>(null);
const copied = ref(false);
const preview = ref<{ kind: "idle" | "loading" | "ok" | "error"; text: string }>({
  kind: "idle",
  text: "",
});

const examples = [
  {
    label: "Subgrid in Germany on mobile",
    text: "Notify me when Subgrid is widely available in Germany on mobile",
  },
  {
    label: "Safari and Anchor positioning",
    text: "Tell me when Safari supports Anchor positioning",
  },
  {
    label: ":has() at 95% in the US",
    text: "Ping me when :has() hits 95% in the US",
  },
];

const url = computed(() => feedUrl(readinessData, watchState.value));
const barLabel = computed(() => (desk.minCoverage > 0 ? `${desk.minCoverage}% minimum` : "Off"));
const browserOptions = Object.entries(BROWSER_LABELS) as Array<[SupportBrowser, string]>;
const queryItems = readinessData.queries.map((query) => ({ value: query.id, label: query.q }));
const regionItems = readinessData.regions.map((region) => ({
  value: region.id,
  label: region.label,
}));
const deviceItems = readinessData.devices.map((device) => ({
  value: device.id,
  label: device.label,
}));
const browserItems = [
  { value: "", label: "Any browser" },
  ...browserOptions.map(([value, label]) => ({ value, label })),
];
const cadenceItems = [
  { value: "weekly", label: "Weekly (last 7 days)" },
  { value: "instant", label: "Instant (latest change)" },
];
const formatItems = [
  { value: "atom", label: "Atom" },
  { value: "rss", label: "RSS" },
  { value: "json", label: "JSON Feed" },
];

function setBrowser(value: string): void {
  desk.browser = value as "" | SupportBrowser;
}

function setCadence(value: string): void {
  desk.cadence = value as Cadence;
}

function setFormat(value: string): void {
  desk.format = value as FeedFormat;
}

async function applyPrompt(): Promise<void> {
  const text = prompt.value.trim();
  if (text === "") {
    lastParsed.value = null;
    return;
  }
  try {
    setDeskFeatures(await loadInspectorFeatures());
  } catch {
    // Keep the curated features when the catalog request fails.
  }
  const parsed = parseWatchText(text, readinessData, deskFeatures.value);
  if (parsed.queryId) desk.queryId = parsed.queryId;
  if (parsed.featureId) desk.featureId = parsed.featureId;
  if (parsed.region) desk.region = parsed.region;
  if (parsed.device) desk.device = parsed.device;
  if (parsed.minCoverage !== undefined) desk.minCoverage = parsed.minCoverage;
  if (parsed.browser) desk.browser = parsed.browser;
  if (parsed.cadence) desk.cadence = parsed.cadence;
  if (parsed.format) desk.format = parsed.format;
  lastParsed.value = parsed;
}

function useExample(text: string): void {
  prompt.value = text;
  void applyPrompt();
}

async function copyUrl(): Promise<void> {
  try {
    await navigator.clipboard.writeText(url.value);
    copied.value = true;
    window.setTimeout(() => (copied.value = false), 1800);
  } catch {
    preview.value = {
      kind: "error",
      text: "Could not access the clipboard. Select the URL and copy it.",
    };
  }
}

async function checkLive(): Promise<void> {
  preview.value = { kind: "loading", text: "Checking the live feed..." };
  try {
    const response = await fetch(url.value);
    if (!response.ok) {
      preview.value = {
        kind: "error",
        text: `The live feed returned ${response.status}. Check the query or slice.`,
      };
      return;
    }
    const type = (response.headers.get("content-type") ?? "unknown type").split(";")[0] ?? "";
    if (type.includes("json")) {
      const payload = (await response.json()) as { items?: unknown[] };
      const count = Array.isArray(payload.items) ? payload.items.length : 0;
      preview.value = {
        kind: "ok",
        text: `200 OK. ${type}. ${count} ${count === 1 ? "event" : "events"} in the current snapshot. Live feeds stay empty until a new snapshot changes an answer.`,
      };
    } else {
      preview.value = { kind: "ok", text: `200 OK. ${type}. The feed answers live.` };
    }
  } catch (error) {
    preview.value = {
      kind: "error",
      text:
        error instanceof Error
          ? `Could not reach the live feed. ${error.message}`
          : "Could not reach the live feed.",
    };
  }
}
</script>

<template>
  <div class="notify">
    <form class="notify__form" @submit.prevent="applyPrompt">
      <label class="st-label notify__label" for="notify-prompt">Notify me when</label>
      <div class="notify__input-row">
        <input
          id="notify-prompt"
          v-model="prompt"
          class="notify__input"
          type="text"
          name="notify"
          autocomplete="off"
          spellcheck="false"
          placeholder="Subgrid is widely available in Germany on mobile"
          aria-describedby="notify-hint"
        />
        <button class="g-button g-button--solid g-button--sm notify__read" type="submit">
          Read request
        </button>
      </div>
      <p id="notify-hint" class="notify__hint">
        This Beta reads simple phrases with local rules. It knows the features, three preset
        targets, four regions and three devices in the snapshot. Hosted natural-language watches are
        planned. Feeds update only when a new snapshot is published; read
        <RouterLink to="/docs/freshness">how fresh the data is</RouterLink>.
      </p>
    </form>

    <div class="notify__examples" role="group" aria-label="Sample notification requests">
      <span class="st-label">Sample</span>
      <button
        v-for="example in examples"
        :key="example.text"
        class="chip"
        type="button"
        :class="{ 'is-active': prompt === example.text }"
        :aria-pressed="prompt === example.text"
        @click="useExample(example.text)"
      >
        {{ example.label }}
      </button>
    </div>

    <div v-if="lastParsed" class="notify__parsed" aria-live="polite">
      <template v-if="lastParsed.recognized.length > 0">
        <p class="notify__parsed-title"><IconSparkle aria-hidden="true" /> Applied settings</p>
        <ul class="notify__chips">
          <li v-for="item in lastParsed.recognized" :key="item" class="notify__chip">
            {{ item }}
          </li>
        </ul>
      </template>
      <p v-else class="notify__parsed-title notify__parsed-title--miss">No matching settings</p>
      <p v-if="lastParsed.notes.length" class="notify__notes">{{ lastParsed.notes.join(" ") }}</p>
    </div>

    <fieldset class="notify__audience">
      <legend class="st-label">Watch settings</legend>
      <div class="notify__grid">
        <label class="notify__field">
          <span class="st-label">Target</span>
          <GSelect v-model="desk.queryId" class="notify__control" :items="queryItems" />
        </label>
        <label class="notify__field">
          <span class="st-label">Region</span>
          <GSelect v-model="desk.region" class="notify__control" :items="regionItems" />
        </label>
        <label class="notify__field">
          <span class="st-label">Device</span>
          <GSelect v-model="desk.device" class="notify__control" :items="deviceItems" />
        </label>
        <label class="notify__field">
          <span class="st-label">Watched browser</span>
          <GSelect
            :model-value="desk.browser"
            class="notify__control"
            :items="browserItems"
            @update:model-value="setBrowser"
          />
        </label>
        <label class="notify__field">
          <span class="st-label">Cadence</span>
          <GSelect
            :model-value="desk.cadence"
            class="notify__control"
            :items="cadenceItems"
            @update:model-value="setCadence"
          />
        </label>
        <label class="notify__field">
          <span class="st-label">Format</span>
          <GSelect
            :model-value="desk.format"
            class="notify__control"
            :items="formatItems"
            @update:model-value="setFormat"
          />
        </label>
        <label class="notify__field notify__field--range">
          <span class="tune__head">
            <span class="st-label">Coverage bar</span>
            <output class="tune__output st-mono" :class="{ 'is-set': desk.minCoverage > 0 }">
              {{ barLabel }}
            </output>
          </span>
          <input
            v-model.number="desk.minCoverage"
            class="range"
            type="range"
            min="0"
            max="100"
            step="5"
            aria-label="Optional minimum global stats coverage bar. Zero turns it off."
          />
        </label>
      </div>
      <p class="notify__device-note">
        Device slices use sampled RUM Archive traffic. They are not a global census.
        <code>all</code> slices use caniuse-lite. Do not add them together.
      </p>
    </fieldset>

    <div class="notify__url">
      <div class="notify__url-bar">
        <span class="st-label">Feed URL</span>
        <button class="copy-button" type="button" @click="copyUrl">
          <IconCopy aria-hidden="true" />
          <span>{{ copied ? "Copied" : "Copy" }}</span>
        </button>
      </div>
      <code class="notify__url-code">{{ url }}</code>
      <div class="notify__actions">
        <a
          class="g-button g-button--solid g-button--sm"
          :href="url"
          target="_blank"
          rel="noopener noreferrer"
        >
          Open feed
          <IconOpen aria-hidden="true" />
        </a>
        <button
          class="g-button g-button--dashed g-button--sm"
          type="button"
          :disabled="preview.kind === 'loading'"
          @click="checkLive"
        >
          {{ preview.kind === "loading" ? "Checking..." : "Check response" }}
        </button>
      </div>
      <p
        v-if="preview.kind !== 'idle'"
        class="notify__status"
        :class="`notify__status--${preview.kind}`"
        role="status"
      >
        {{ preview.text }}
      </p>
    </div>
  </div>
</template>
