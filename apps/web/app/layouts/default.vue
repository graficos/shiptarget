<script setup lang="ts">
import AppFooter from "../components/AppFooter.vue";
import AppHeader from "../components/AppHeader.vue";
</script>

<template>
  <svg class="sprite" aria-hidden="true" focusable="false">
    <symbol id="i-chevron" viewBox="0 0 20 20"><path d="M4.5 7.5 10 13l5.5-5.5" /></symbol>
    <symbol id="i-arrow-right" viewBox="0 0 20 20">
      <path d="M3 10h13M11.5 5.5 16 10l-4.5 4.5" />
    </symbol>
    <symbol id="i-arrow-down" viewBox="0 0 20 20">
      <path d="M10 3v13M5.5 11.5 10 16l4.5-4.5" />
    </symbol>
    <symbol id="i-external" viewBox="0 0 20 20">
      <path d="M11 3h6v6M17 3l-8 8M8 4H4v12h12v-4" />
    </symbol>
    <symbol id="i-check" viewBox="0 0 20 20"><path d="M4 10.5 8 14.5 16 5.5" /></symbol>
    <symbol id="i-info" viewBox="0 0 20 20">
      <circle cx="10" cy="10" r="7.5" />
      <path d="M10 9.2v4.3" />
      <circle cx="10" cy="6.1" r="1" fill="currentColor" stroke="none" />
    </symbol>
    <symbol id="i-star" viewBox="0 0 20 20">
      <path
        d="M10 1.9l2.5 5.1 5.6.8-4.1 4 1 5.6-5-2.7-5 2.7 1-5.6-4.1-4 5.6-.8z"
        fill="currentColor"
        stroke="none"
      />
    </symbol>
    <symbol id="i-lifebuoy" viewBox="0 0 20 20">
      <circle cx="10" cy="10" r="7.5" />
      <circle cx="10" cy="10" r="3.2" />
      <path d="M4.7 4.7l3 3M15.3 4.7l-3 3M4.7 15.3l3-3M15.3 15.3l-3-3" />
    </symbol>
    <symbol id="i-steam" viewBox="0 0 20 20">
      <path d="M3.5 9.5h13a6.5 6.5 0 0 1-13 0Z" />
      <path d="M6.5 6.5c0-1.5 1-1.5 1-3M10 6.5c0-1.5 1-1.5 1-3M13.5 6.5c0-1.5 1-1.5 1-3" />
    </symbol>
  </svg>

  <AppHeader />
  <main id="main" tabindex="-1">
    <slot />
  </main>
  <AppFooter />
</template>
