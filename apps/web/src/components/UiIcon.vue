<script setup lang="ts">
defineProps<{
  name:
    | "check"
    | "lifebuoy"
    | "arrow-down"
    | "arrow-right"
    | "arrow-up-right"
    | "copy"
    | "flag"
    | "sparkle";
}>();
</script>

<template>
  <svg
    class="st-icon"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="2"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
    focusable="false"
  >
    <template v-if="name === 'check'">
      <path d="m4.5 12.6 4.4 4.4L19.5 6.5" stroke-width="2.6" />
    </template>
    <template v-else-if="name === 'lifebuoy'">
      <circle
        cx="12"
        cy="12"
        r="7.7"
        stroke-width="2.5"
        stroke-dasharray="9.3 2.8"
        transform="rotate(-35 12 12)"
      />
      <circle cx="12" cy="12" r="3.2" stroke-width="1.9" />
    </template>
    <template v-else-if="name === 'arrow-down'">
      <path d="M12 4.5v14.5m0 0 5.8-5.8M12 19l-5.8-5.8" />
    </template>
    <template v-else-if="name === 'arrow-right'">
      <path d="M4.5 12h14.5m0 0-5.8-5.8M19 12l-5.8 5.8" />
    </template>
    <template v-else-if="name === 'arrow-up-right'">
      <path d="M7 17 17 7M8.5 7H17v8.5" />
    </template>
    <template v-else-if="name === 'copy'">
      <rect x="9" y="9" width="11" height="11" rx="2" />
      <path d="M5 15V6a2 2 0 0 1 2-2h9" />
    </template>
    <template v-else-if="name === 'flag'">
      <path d="M6 21V4m0 0h11l-2.6 4L17 12H6" />
    </template>
    <template v-else-if="name === 'sparkle'">
      <path
        d="M12 3.5c.6 5 2.5 6.9 7.5 7.5-5 .6-6.9 2.5-7.5 7.5-.6-5-2.5-6.9-7.5-7.5 5-.6 6.9-2.5 7.5-7.5Z"
      />
      <path
        d="M18.5 16.5c.2 1.7.8 2.3 2.5 2.5-1.7.2-2.3.8-2.5 2.5-.2-1.7-.8-2.3-2.5-2.5 1.7-.2 2.3-.8 2.5-2.5Z"
      />
    </template>
  </svg>
</template>
