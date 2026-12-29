<script setup lang="ts">
import { computed, ref, watch } from "vue";
import IconSearch from "~icons/fluent/search-24-regular";
import {
  searchContextMeta,
  searchSite,
  type SearchFilters,
  type SearchHit,
} from "../lib/search.ts";

const props = defineProps<{
  modelValue: string;
  topic: string;
  baseline: string;
  fallbackOnly: boolean;
  matched: number;
  total: number;
  placeholder?: string;
}>();

const emit = defineEmits<{
  "update:modelValue": [value: string];
}>();

const query = computed({
  get: () => props.modelValue,
  set: (value: string) => emit("update:modelValue", value),
});

const suggestionsOpen = ref(false);
const suggestions = ref<SearchHit[]>([]);
const suggestionsLoading = ref(false);
const activeSuggestion = ref(-1);
let suggestionTimer: ReturnType<typeof setTimeout> | undefined;
let suggestionSequence = 0;

const isOpen = computed(() => suggestionsOpen.value && query.value.trim() !== "");
const canSearchAll = computed(() => !suggestionsLoading.value && query.value.trim() !== "");
const optionCount = computed(() => suggestions.value.length + (canSearchAll.value ? 1 : 0));
const activeOptionId = computed(() => {
  if (!isOpen.value || activeSuggestion.value < 0) return undefined;
  return activeSuggestion.value < suggestions.value.length
    ? `feature-suggestion-${activeSuggestion.value}`
    : "feature-suggestion-all";
});

function suggestionFilters(): SearchFilters {
  const filters: SearchFilters = { type: "feature" };
  if (props.topic !== "all") filters.topic = props.topic;
  if (props.baseline !== "all") filters.baseline = props.baseline as SearchFilters["baseline"];
  if (props.fallbackOnly) filters.fallback = "yes";
  return filters;
}

async function loadSuggestions(): Promise<void> {
  const value = query.value.trim();
  if (!value) return;
  const sequence = ++suggestionSequence;
  suggestionsLoading.value = true;
  try {
    const result = await searchSite(value, suggestionFilters(), 6);
    if (sequence !== suggestionSequence) return;
    suggestions.value = result.hits.filter((hit) => hit.type === "feature");
  } catch {
    if (sequence === suggestionSequence) suggestions.value = [];
  } finally {
    if (sequence === suggestionSequence) {
      suggestionsLoading.value = false;
      activeSuggestion.value = optionCount.value > 0 ? 0 : -1;
    }
  }
}

function scheduleSuggestions(immediate = false): void {
  if (suggestionTimer) clearTimeout(suggestionTimer);
  suggestionSequence += 1;
  suggestions.value = [];
  activeSuggestion.value = -1;
  if (query.value.trim() === "") {
    suggestionsLoading.value = false;
    return;
  }
  suggestionsLoading.value = true;
  suggestionTimer = setTimeout(() => void loadSuggestions(), immediate ? 0 : 120);
}

watch(
  () => [query.value, props.topic, props.baseline, props.fallbackOnly],
  () => {
    if (suggestionsOpen.value) scheduleSuggestions();
  },
);

function openSuggestions(immediate = false): void {
  suggestionsOpen.value = true;
  if (query.value.trim() !== "") scheduleSuggestions(immediate);
}

function optionIndexFor(index: number): number {
  return index < 0 ? 0 : Math.min(index, optionCount.value - 1);
}

function chooseOption(index: number): void {
  const selected = optionIndexFor(index);
  if (selected < suggestions.value.length) {
    const hit = suggestions.value[selected];
    if (hit) void selectSuggestion(hit);
    return;
  }
  if (canSearchAll.value) void goSearchAll();
}

function onSuggestionKeydown(event: KeyboardEvent): void {
  if (event.key === "ArrowDown") {
    event.preventDefault();
    if (!isOpen.value) {
      openSuggestions(true);
      return;
    }
    if (optionCount.value > 0) {
      activeSuggestion.value = (activeSuggestion.value + 1) % optionCount.value;
    }
  } else if (event.key === "ArrowUp") {
    event.preventDefault();
    if (!isOpen.value) {
      openSuggestions(true);
      return;
    }
    if (optionCount.value > 0) {
      activeSuggestion.value =
        activeSuggestion.value <= 0 ? optionCount.value - 1 : activeSuggestion.value - 1;
    }
  } else if (event.key === "Enter") {
    if (isOpen.value && optionCount.value > 0) {
      event.preventDefault();
      chooseOption(activeSuggestion.value);
    } else if (query.value.trim() !== "") {
      event.preventDefault();
      void goSearchAll();
    }
  } else if (event.key === "Escape" && isOpen.value) {
    event.preventDefault();
    suggestionsOpen.value = false;
  }
}

async function selectSuggestion(hit: SearchHit): Promise<void> {
  suggestionsOpen.value = false;
  await navigateTo(hit.url);
}

async function goSearchAll(): Promise<void> {
  suggestionsOpen.value = false;
  const next: Record<string, string> = { q: query.value.trim() };
  if (props.topic !== "all") next.topic = props.topic;
  if (props.baseline !== "all") next.baseline = props.baseline;
  if (props.fallbackOnly) next.fallback = "yes";
  await navigateTo({ path: "/search", query: next });
}

function onSubmit(): void {
  if (isOpen.value && optionCount.value > 0) chooseOption(activeSuggestion.value);
  else if (query.value.trim() !== "") void goSearchAll();
}
</script>

<template>
  <form class="catalog-search" role="search" @submit.prevent="onSubmit">
    <div class="feature-combobox">
      <label class="feature-search">
        <IconSearch aria-hidden="true" />
        <span class="sr-only">Search features</span>
        <input
          v-model="query"
          type="search"
          role="combobox"
          aria-autocomplete="list"
          aria-haspopup="listbox"
          :aria-expanded="isOpen"
          aria-controls="feature-search-listbox"
          :aria-activedescendant="activeOptionId"
          :placeholder="placeholder ?? 'Search features, such as popover or :has()'"
          autocomplete="off"
          spellcheck="false"
          @focus="openSuggestions(true)"
          @input="suggestionsOpen = true"
          @blur="suggestionsOpen = false"
          @keydown="onSuggestionKeydown"
        />
      </label>
      <div v-show="isOpen" class="feature-suggestions">
        <p v-if="suggestionsLoading" class="feature-suggestions__status" role="status">
          Searching…
        </p>
        <ul
          v-show="suggestions.length > 0 || canSearchAll"
          id="feature-search-listbox"
          role="listbox"
          aria-label="Feature suggestions"
        >
          <li
            v-for="(hit, index) in suggestions"
            :id="`feature-suggestion-${index}`"
            :key="hit.url"
            role="option"
            :aria-selected="activeSuggestion === index"
            class="feature-option"
            :class="{ 'is-active': activeSuggestion === index }"
            @mousedown.prevent
            @mouseenter="activeSuggestion = index"
            @click="selectSuggestion(hit)"
          >
            <span class="feature-option__title">{{ hit.title }}</span>
            <span class="feature-option__meta">{{ searchContextMeta(hit) }}</span>
            <span v-if="hit.excerptHtml" class="feature-option__excerpt" v-html="hit.excerpt" />
            <span v-else class="feature-option__excerpt">{{ hit.excerpt }}</span>
          </li>
          <li
            v-if="canSearchAll"
            id="feature-suggestion-all"
            role="option"
            :aria-selected="activeSuggestion === suggestions.length"
            class="feature-option feature-option--all"
            :class="{ 'is-active': activeSuggestion === suggestions.length }"
            @mousedown.prevent
            @mouseenter="activeSuggestion = suggestions.length"
            @click="goSearchAll"
          >
            <span class="feature-option__title">See all results for “{{ query.trim() }}”</span>
            <span class="feature-option__meta">Full search</span>
          </li>
        </ul>
        <p
          v-if="!suggestionsLoading && suggestions.length === 0"
          class="feature-suggestions__status"
        >
          No feature suggestions in this filter. Search all pages instead.
        </p>
      </div>
    </div>
    <span class="catalog-count" aria-live="polite">{{ matched }} of {{ total }} features</span>
  </form>
</template>
