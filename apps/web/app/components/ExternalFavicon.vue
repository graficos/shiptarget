<script setup lang="ts">
import { computed, ref } from "vue";
import { faviconUrl } from "../lib/favicon.ts";

const props = defineProps<{ url: string }>();
const failed = ref(false);
const src = computed(() => (failed.value ? "" : (faviconUrl(props.url) ?? "")));
</script>

<template>
  <img
    v-if="src"
    :src="src"
    alt=""
    width="16"
    height="16"
    loading="lazy"
    decoding="async"
    referrerpolicy="no-referrer"
    class="fallback-favicon"
    @error="failed = true"
  />
</template>
