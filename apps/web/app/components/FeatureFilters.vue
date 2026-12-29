<script setup lang="ts">
import { computed } from "vue";
import { GSelect } from "@graficos/g-select";

const props = defineProps<{
  topics: Array<{ id: string; title: string }>;
  topic: string;
  baseline: string;
  fallbackOnly: boolean;
  lockedTopic?: boolean;
  canClear?: boolean;
}>();

const emit = defineEmits<{
  "update:topic": [value: string];
  "update:baseline": [value: string];
  "update:fallbackOnly": [value: boolean];
  clear: [];
}>();

const topicItems = computed(() => [
  ...(props.lockedTopic ? [] : [{ value: "all", label: "All areas" }]),
  ...props.topics
    .filter((item) => !props.lockedTopic || item.id === props.topic)
    .map((item) => ({ value: item.id, label: item.title })),
]);

const baselineItems = [
  { value: "all", label: "Any status" },
  { value: "widely", label: "Widely available" },
  { value: "newly", label: "Newly available" },
  { value: "limited", label: "Limited availability" },
];
</script>

<template>
  <div class="catalog-filters">
    <label>
      <span>Area</span>
      <GSelect
        :model-value="topic"
        :items="topicItems"
        :disabled="lockedTopic"
        @update:model-value="emit('update:topic', $event)"
      />
    </label>
    <label>
      <span>Baseline</span>
      <GSelect
        :model-value="baseline"
        :items="baselineItems"
        @update:model-value="emit('update:baseline', $event)"
      />
    </label>
    <label class="catalog-check">
      <input
        :checked="fallbackOnly"
        type="checkbox"
        @change="emit('update:fallbackOnly', ($event.target as HTMLInputElement).checked)"
      />
      <span>Has reviewed fallback guidance</span>
    </label>
    <button v-if="canClear" class="text-link catalog-reset" type="button" @click="emit('clear')">
      Clear filters
    </button>
  </div>
</template>
