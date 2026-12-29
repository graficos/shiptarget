<script setup lang="ts">
withDefaults(defineProps<{ size?: number }>(), { size: 32 });
</script>

<template>
  <svg
    class="st-mark"
    :width="size"
    :height="size"
    viewBox="0 0 256 256"
    aria-hidden="true"
    focusable="false"
  >
    <g transform="rotate(-6 128 128)">
      <path
        fill="var(--mark-fill, var(--g-color-often-orange, #FF714E))"
        fill-rule="evenodd"
        d="M 64 24 H 192 A 40 40 0 0 1 232 64 V 192 A 40 40 0 0 1 192 232 H 64 A 40 40 0 0 1 24 192 V 64 A 40 40 0 0 1 64 24 Z M 66.6 143.4 L 98.6 175.4 A 19 19 0 0 0 126.3 174.5 L 194.3 96.5 A 19 19 0 0 0 165.7 71.5 L 97.7 149.5 L 111.0 134.2 L 93.4 116.6 A 19 19 0 0 0 66.6 143.4 Z"
      />
    </g>
  </svg>
</template>

<style scoped>
.st-mark {
  display: block;
  flex: none;
}
</style>
