<script setup lang="ts">
import { ref, watch } from "vue";
import { useRoute } from "vue-router";
import { GThemeSwitcher } from "@graficos/g-theme-switcher";
import ShipTargetMark from "./ShipTargetMark.vue";
import SiteSearch from "./SiteSearch.vue";

const menuOpen = ref(false);
const route = useRoute();

const links = [
  { label: "Features", to: "/features" },
  { label: "Fallbacks", to: "/fallbacks" },
  { label: "Docs", to: "/docs" },
  { label: "Inspector", to: "/app" },
];

function closeMenu(): void {
  menuOpen.value = false;
}

watch(
  () => route.fullPath,
  () => closeMenu(),
);
</script>

<template>
  <header class="site-header">
    <div class="site-header__inner">
      <RouterLink class="brand" to="/" aria-label="ShipTarget home" @click="closeMenu">
        <ShipTargetMark class="brand__mark" :size="32" />
        <span class="brand__word">ShipTarget</span>
      </RouterLink>

      <nav class="site-nav" aria-label="Primary">
        <ul class="site-nav__list">
          <li v-for="link in links" :key="link.to">
            <RouterLink :to="link.to">{{ link.label }}</RouterLink>
          </li>
          <li>
            <a
              href="https://github.com/graficos/shiptarget"
              target="_blank"
              rel="noopener noreferrer"
            >
              GitHub
              <svg class="icon icon--sm" aria-hidden="true"><use href="#i-external" /></svg>
            </a>
          </li>
        </ul>
      </nav>

      <div class="site-header__actions">
        <SiteSearch />
        <GThemeSwitcher />
        <RouterLink class="header-cta" to="/waitlist">Join the waitlist</RouterLink>
        <button
          class="burger"
          type="button"
          :aria-label="menuOpen ? 'Close menu' : 'Open menu'"
          :aria-expanded="menuOpen"
          aria-controls="mobile-menu"
          @click="menuOpen = !menuOpen"
        >
          <span></span><span></span><span></span>
        </button>
      </div>
    </div>

    <nav v-show="menuOpen" id="mobile-menu" class="mobile-menu" aria-label="Mobile">
      <ul class="mobile-menu__list">
        <li v-for="link in links" :key="link.to">
          <RouterLink :to="link.to">{{ link.label }}</RouterLink>
        </li>
        <li>
          <a href="https://github.com/graficos/shiptarget" target="_blank" rel="noopener noreferrer"
            >GitHub</a
          >
        </li>
      </ul>
      <RouterLink class="g-button g-button--solid mobile-menu__cta" to="/waitlist">
        Join the waitlist
      </RouterLink>
    </nav>
  </header>
</template>
