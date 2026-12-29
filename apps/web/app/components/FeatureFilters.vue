<script setup lang="ts">
import { computed } from "vue";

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

const topicOptions = computed(() =>
  props.lockedTopic ? props.topics.filter((item) => item.id === props.topic) : props.topics,
);
</script>

<template>
  <div class="catalog-filters">
    <label>
      <span>Area</span>
      <select
        :value="topic"
        :disabled="lockedTopic"
        @change="emit('update:topic', ($event.target as HTMLSelectElement).value)"
      >
        <option v-if="!lockedTopic" value="all">All areas</option>
        <option v-for="item in topicOptions" :key="item.id" :value="item.id">
          {{ item.title }}
        </option>
      </select>
    </label>
    <label>
      <span>Baseline</span>
      <select
        :value="baseline"
        @change="emit('update:baseline', ($event.target as HTMLSelectElement).value)"
      >
        <option value="all">Any status</option>
        <option value="widely">Widely available</option>
        <option value="newly">Newly available</option>
        <option value="limited">Limited availability</option>
      </select>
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
