<script setup lang="ts">
import { computed, inject, nextTick, onMounted, onUnmounted, ref, watch, type Ref } from "vue";
import { useRoute } from "vue-router";
import { GThemeSwitcher } from "@graficos/g-theme-switcher";
import IconApps from "~icons/fluent/window-dev-tools-24-regular";
import IconFallbacks from "~icons/fluent/puzzle-piece-24-regular";
import IconBell from "~icons/fluent/alert-24-regular";
import IconDocs from "~icons/fluent/book-24-regular";
import IconGlobe from "~icons/fluent/globe-24-regular";
import IconClose from "~icons/fluent/dismiss-24-regular";
import { readinessData, siteLinks } from "../data/readiness.ts";
import { formatDate } from "../lib/readiness.ts";
import ShipTargetMark from "./ShipTargetMark.vue";
import NotifyDesk from "./NotifyDesk.vue";

const route = useRoute();
const panelOpen = ref(false);
const mainRef = ref<HTMLElement | null>(null);
const panelRef = ref<HTMLElement | null>(null);
const triggerRef = ref<HTMLElement | null>(null);
const snapshotDate = formatDate(readinessData.meta.publishedAt);
const disclaimerRef = inject<Ref<string>>("disclaimer");
const disclaimerText = computed(() => disclaimerRef?.value ?? "");

const currentTool = computed(() =>
  route.name === "fallbacks" ? "Fallbacks and polyfills" : "Inspector",
);

function openPanel(event: MouseEvent): void {
  triggerRef.value = event.currentTarget as HTMLElement;
  panelOpen.value = true;
  void nextTick(() => panelRef.value?.focus());
}

function closePanel(): void {
  panelOpen.value = false;
  void nextTick(() => triggerRef.value?.focus());
}

function togglePanel(event: MouseEvent): void {
  if (panelOpen.value) closePanel();
  else openPanel(event);
}

function onKeydown(event: KeyboardEvent): void {
  if (event.key === "Escape" && panelOpen.value) closePanel();
}

onMounted(() => window.addEventListener("keydown", onKeydown));
onUnmounted(() => window.removeEventListener("keydown", onKeydown));

watch(
  () => route.fullPath,
  async () => {
    await nextTick();
    mainRef.value?.scrollTo({ top: 0 });
  },
);
</script>

<template>
  <div class="app-shell">
    <aside class="activity-bar" aria-label="ShipTarget app">
      <RouterLink
        class="activity-brand"
        to="/"
        aria-label="ShipTarget home"
        title="ShipTarget home"
      >
        <ShipTargetMark :size="26" />
      </RouterLink>

      <nav class="activity-tools" aria-label="Tools">
        <RouterLink class="activity-btn" to="/app" aria-label="Inspector" title="Inspector">
          <IconApps />
        </RouterLink>
        <RouterLink
          class="activity-btn"
          to="/app/fallbacks"
          aria-label="Fallbacks and polyfills"
          title="Fallbacks and polyfills"
        >
          <IconFallbacks />
        </RouterLink>
        <button
          class="activity-btn"
          :class="{ 'is-active': panelOpen }"
          type="button"
          aria-label="Notifications"
          title="Notifications"
          :aria-expanded="panelOpen"
          aria-controls="notifications-panel"
          @click="togglePanel"
        >
          <IconBell />
        </button>
      </nav>

      <div class="activity-bottom">
        <RouterLink class="activity-btn" to="/docs" aria-label="Docs" title="Docs">
          <IconDocs />
        </RouterLink>
        <RouterLink class="activity-btn" to="/" aria-label="Back to site" title="Back to site">
          <IconGlobe />
        </RouterLink>
      </div>
    </aside>

    <div class="app-workspace">
      <header class="app-topbar">
        <div class="app-topbar__title">
          <span class="app-topbar__name">{{ currentTool }}</span>
          <span class="app-topbar__meta">Snapshot {{ snapshotDate }}</span>
        </div>
        <div class="app-topbar__actions">
          <GThemeSwitcher />
          <button
            class="app-topbar__bell"
            :class="{ 'is-active': panelOpen }"
            type="button"
            aria-label="Notifications"
            :aria-expanded="panelOpen"
            aria-controls="notifications-panel"
            @click="togglePanel"
          >
            <IconBell />
            <span>Notifications</span>
            <span class="app-preview-pill">Preview</span>
          </button>
        </div>
      </header>

      <div class="app-body">
        <main id="main" ref="mainRef" class="app-main" tabindex="-1">
          <RouterView />
        </main>

        <button
          v-if="panelOpen"
          class="app-panel-backdrop"
          type="button"
          aria-label="Close notifications"
          @click="closePanel"
        ></button>

        <aside
          v-if="panelOpen"
          id="notifications-panel"
          ref="panelRef"
          class="app-panel"
          aria-label="Notifications"
          tabindex="-1"
        >
          <header class="app-panel__head">
            <div class="app-panel__title">
              <IconBell />
              <h2>Notifications</h2>
              <span class="app-preview-pill">Preview</span>
            </div>
            <button
              class="icon-btn"
              type="button"
              aria-label="Close notifications"
              @click="closePanel"
            >
              <IconClose />
            </button>
          </header>
          <div class="app-panel__body">
            <NotifyDesk />
          </div>
        </aside>
      </div>

      <footer class="app-statusbar">
        <div class="app-statusbar__info">
          <span>Sample snapshot estimates. These numbers do not measure your visitors.</span>
          <RouterLink to="/docs#data-sources">Data sources</RouterLink>
          <RouterLink to="/docs#independence">Independence</RouterLink>
        </div>
        <details class="app-legal">
          <summary>Legal and data notes</summary>
          <div class="app-legal__body">
            <p>{{ disclaimerText }}</p>
            <p>
              ShipTarget is an independent open-source project. It is not affiliated with, sponsored
              by or endorsed by Google, W3C, the WebDX Community Group, Baseline, caniuse,
              Statcounter, Cloudflare, Akamai or RUM Archive. Baseline and the Baseline logos are
              trademarks of Google; other names belong to their owners.
            </p>
            <p>
              Feature data comes from web-features and MDN browser-compat-data. Usage data comes
              from caniuse-lite and RUM Archive (Cloudflare BEACON). Read the full notices at
              <RouterLink to="/docs#data-sources">Data sources and licences</RouterLink> and
              <a :href="siteLinks.apiMeta" target="_blank" rel="noopener noreferrer">/api/meta</a>.
            </p>
          </div>
        </details>
      </footer>
    </div>
  </div>
</template>
