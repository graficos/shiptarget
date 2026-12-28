<script setup lang="ts">
import IconCheck from "~icons/fluent/checkmark-circle-24-filled";
import IconWarning from "~icons/fluent/warning-24-filled";

defineProps<{
  kind: "ready" | "fallback";
  label: string;
}>();
</script>

<template>
  <span class="stamp" :class="`stamp--${kind}`">
    <component :is="kind === 'ready' ? IconCheck : IconWarning" aria-hidden="true" />
    {{ label }}
  </span>
</template>
