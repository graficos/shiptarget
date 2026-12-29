<script setup lang="ts">
import type { NuxtError } from "#app";
import AppHeader from "./components/AppHeader.vue";
import AppFooter from "./components/AppFooter.vue";

const props = defineProps<{ error: NuxtError }>();
const notFound = props.error.statusCode === 404;

useSeoMeta({
  title: notFound ? "Page not found | ShipTarget" : "Something went wrong | ShipTarget",
  robots: "noindex, follow",
});
</script>

<template>
  <div class="page error-page">
    <AppHeader />
    <main id="main" class="container error-page__main" tabindex="-1">
      <p class="eyebrow">{{ notFound ? "404" : "Error" }}</p>
      <h1>{{ notFound ? "Page not found" : "Something went wrong" }}</h1>
      <p v-if="notFound">
        The page may have moved, or the feature ID may be unknown. Search the catalog or browse by
        area.
      </p>
      <p v-else>Try again in a moment, or return to the feature catalog.</p>
      <div class="error-page__actions">
        <button
          class="g-button g-button--solid g-button--md"
          type="button"
          @click="clearError({ redirect: '/' })"
        >
          Go home
        </button>
        <RouterLink class="g-button g-button--dashed g-button--md" to="/features"
          >Browse features</RouterLink
        >
        <RouterLink class="g-button g-button--dashed g-button--md" to="/search">Search</RouterLink>
      </div>
    </main>
    <AppFooter />
  </div>
</template>
