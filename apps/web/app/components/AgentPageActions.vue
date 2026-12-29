<script setup lang="ts">
import { computed, onUnmounted, ref } from "vue";
import { isMarkdownPage, normalizePathname, rawPathForPage } from "../lib/agent.ts";
import { absoluteUrl } from "../lib/seo.ts";

const route = useRoute();
const copied = ref<"" | "page" | "link">("");
const announcement = ref("");
const details = ref<HTMLDetailsElement | null>(null);
let resetTimer: ReturnType<typeof setTimeout> | undefined;

const path = computed(() => normalizePathname(route.path));
const available = computed(() => isMarkdownPage(path.value));
const rawHref = computed(() => rawPathForPage(path.value));
const rawUrl = computed(() => absoluteUrl(rawHref.value));
const chatgptUrl = computed(
  () =>
    `https://chatgpt.com/?hints=search&q=${encodeURIComponent(`Read ${rawUrl.value} so I can ask questions about it.`)}`,
);
const claudeUrl = computed(
  () =>
    `https://claude.ai/new?q=${encodeURIComponent(`Read ${rawUrl.value} so I can ask questions about it.`)}`,
);

function announce(value: "" | "page" | "link", message: string): void {
  copied.value = value;
  announcement.value = message;
  if (resetTimer) clearTimeout(resetTimer);
  resetTimer = setTimeout(() => {
    copied.value = "";
    announcement.value = "";
  }, 2500);
}

async function copyText(text: string, kind: "page" | "link"): Promise<void> {
  try {
    await navigator.clipboard.writeText(text);
    announce(kind, kind === "page" ? "Page Markdown copied" : "Markdown link copied");
  } catch {
    announce("", "Could not copy to the clipboard");
  }
}

async function copyPage(): Promise<void> {
  try {
    const response = await fetch(rawHref.value);
    if (!response.ok) throw new Error(`Markdown request failed with ${response.status}`);
    await copyText(await response.text(), "page");
  } catch {
    announce("", "Could not copy the page Markdown");
  }
}

function copyMarkdownLink(): void {
  details.value?.removeAttribute("open");
  void copyText(rawUrl.value, "link");
}

onUnmounted(() => {
  if (resetTimer) clearTimeout(resetTimer);
});
</script>

<template>
  <div v-if="available" class="agent-actions" role="group" aria-label="Markdown and AI actions">
    <button class="agent-actions__button" type="button" @click="copyPage">
      <UiIcon :name="copied === 'page' ? 'check' : 'copy'" />
      <span>{{ copied === "page" ? "Copied" : "Copy page" }}</span>
    </button>
    <a class="agent-actions__button" :href="rawHref" target="_blank" rel="noopener">
      <UiIcon name="arrow-up-right" />
      <span>Open in MD</span>
    </a>
    <details ref="details" class="agent-actions__more">
      <summary class="agent-actions__button">
        <span>Ask AI</span>
        <UiIcon name="arrow-down" />
      </summary>
      <div class="agent-actions__menu">
        <a
          :href="chatgptUrl"
          target="_blank"
          rel="noopener noreferrer"
          @click="details?.removeAttribute('open')"
          >Open in ChatGPT</a
        >
        <a
          :href="claudeUrl"
          target="_blank"
          rel="noopener noreferrer"
          @click="details?.removeAttribute('open')"
          >Open in Claude</a
        >
        <button type="button" @click="copyMarkdownLink">Copy Markdown link</button>
      </div>
    </details>
    <span class="sr-only" aria-live="polite">{{ announcement }}</span>
  </div>
</template>
