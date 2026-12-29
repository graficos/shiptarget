<script setup lang="ts">
import { nextTick, onMounted, onUnmounted, ref, watch } from "vue";
import IconSearch from "~icons/fluent/search-24-regular";
import IconDismiss from "~icons/fluent/dismiss-24-regular";
import { searchContextMeta, searchSite, type SearchHit } from "../lib/search.ts";

const dialogRef = ref<HTMLDialogElement | null>(null);
const inputRef = ref<HTMLInputElement | null>(null);
const query = ref("");
const hits = ref<SearchHit[]>([]);
const loading = ref(false);
const limited = ref(false);
const active = ref(0);
let timer: ReturnType<typeof setTimeout> | undefined;
let sequence = 0;

function open(): void {
  if (dialogRef.value?.open) return;
  dialogRef.value?.showModal();
  void nextTick(() => inputRef.value?.focus());
}

function close(): void {
  dialogRef.value?.close();
}

function onGlobalKey(event: KeyboardEvent): void {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
    event.preventDefault();
    open();
  }
}

async function runSearch(): Promise<void> {
  const value = query.value.trim();
  const id = ++sequence;
  if (value === "") {
    hits.value = [];
    limited.value = false;
    loading.value = false;
    return;
  }
  loading.value = true;
  try {
    const result = await searchSite(value, {}, 6);
    if (id !== sequence) return;
    hits.value = result.hits;
    limited.value = result.limited;
    active.value = 0;
  } catch {
    if (id === sequence) hits.value = [];
  } finally {
    if (id === sequence) loading.value = false;
  }
}

watch(query, () => {
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => void runSearch(), 150);
});

function onInputKeydown(event: KeyboardEvent): void {
  if (event.key === "ArrowDown") {
    event.preventDefault();
    active.value = hits.value.length === 0 ? 0 : (active.value + 1) % hits.value.length;
  } else if (event.key === "ArrowUp") {
    event.preventDefault();
    active.value =
      hits.value.length === 0 ? 0 : (active.value - 1 + hits.value.length) % hits.value.length;
  } else if (event.key === "Enter" && hits.value[active.value]) {
    event.preventDefault();
    void go(hits.value[active.value]!);
  }
}

async function go(hit: SearchHit): Promise<void> {
  close();
  await navigateTo(hit.url);
}

function onDialogClick(event: MouseEvent): void {
  if (event.target === dialogRef.value) close();
}

onMounted(() => window.addEventListener("keydown", onGlobalKey));
onUnmounted(() => window.removeEventListener("keydown", onGlobalKey));
</script>

<template>
  <button class="site-search-trigger" type="button" aria-label="Search ShipTarget" @click="open">
    <IconSearch aria-hidden="true" />
    <span class="site-search-trigger__label">Search</span>
    <kbd aria-hidden="true">⌘K</kbd>
  </button>

  <dialog
    ref="dialogRef"
    class="search-dialog"
    aria-label="Search ShipTarget"
    @click="onDialogClick"
  >
    <div class="search-dialog__panel">
      <div class="search-dialog__head">
        <IconSearch aria-hidden="true" />
        <input
          ref="inputRef"
          v-model="query"
          type="search"
          placeholder="Search features, docs and fallbacks"
          aria-label="Search features, docs and fallbacks"
          autocomplete="off"
          spellcheck="false"
          @keydown="onInputKeydown"
        />
        <button class="icon-btn" type="button" aria-label="Close search" @click="close">
          <IconDismiss aria-hidden="true" />
        </button>
      </div>

      <div class="search-dialog__body">
        <template v-if="query.trim() === ''">
          <p class="search-dialog__hint">
            Try a feature name, a CSS property or a phrase from the docs.
          </p>
          <div class="search-quick">
            <RouterLink to="/features" @click="close">Browse all features</RouterLink>
            <RouterLink to="/fallbacks" @click="close">Fallback guidance</RouterLink>
            <RouterLink to="/docs" @click="close">Docs</RouterLink>
          </div>
        </template>
        <template v-else>
          <p class="sr-only" aria-live="polite">
            {{ loading ? "Searching" : `${hits.length} results` }}
          </p>
          <p v-if="loading" class="search-dialog__status">Searching…</p>
          <p v-else-if="hits.length === 0" class="search-dialog__status">
            No matches. Try a feature name or a shorter phrase.
          </p>
          <ul v-else class="search-results" aria-label="Search results">
            <li v-for="(hit, index) in hits" :key="hit.url">
              <a
                :id="`quick-result-${index}`"
                :href="hit.url"
                class="search-hit"
                :class="{ 'is-active': index === active }"
                @mouseenter="active = index"
                @click.prevent="go(hit)"
              >
                <span class="search-hit__meta">{{ searchContextMeta(hit) }}</span>
                <span class="search-hit__title">{{ hit.title }}</span>
                <span v-if="hit.excerptHtml" class="search-hit__excerpt" v-html="hit.excerpt" />
                <span v-else class="search-hit__excerpt">{{ hit.excerpt }}</span>
              </a>
            </li>
          </ul>
          <p v-if="limited && hits.length > 0" class="search-dialog__status">
            Showing feature matches. Build the site to search docs and fallback text.
          </p>
          <RouterLink
            v-if="query.trim() !== ''"
            class="search-dialog__all"
            :to="{ path: '/search', query: { q: query.trim() } }"
            @click="close"
          >
            See all results and filters
          </RouterLink>
        </template>
      </div>
    </div>
  </dialog>
</template>
