<script setup lang="ts">
import { computed, ref } from "vue";
import { useRoute } from "vue-router";
import { unsubscribeWaitlist } from "../lib/waitlist.ts";

const route = useRoute();
const token = computed(() => {
  const value = route.query.token;
  return typeof value === "string" ? value : "";
});
const state = ref<"idle" | "submitting" | "success" | "error">("idle");
const message = ref("");

async function run(): Promise<void> {
  if (state.value === "submitting") return;
  state.value = "submitting";
  const ok = await unsubscribeWaitlist(token.value);
  state.value = ok ? "success" : "error";
  message.value = ok
    ? "You have been unsubscribed and your waitlist entry has been removed."
    : "This unsubscribe link is invalid or has already been used.";
}
</script>

<template>
  <div class="page docs-page">
    <div class="container docs-header">
      <h1 tabindex="-1">Unsubscribe from the waitlist</h1>
      <p>Remove your waitlist entry and stop waitlist emails.</p>
    </div>

    <div class="container legal-layout">
      <div class="docs-content">
        <section class="docs-section">
          <p v-if="!token" class="waitlist-status waitlist-status--error" role="status">
            This link is incomplete.
          </p>
          <template v-else-if="state === 'idle' || state === 'submitting'">
            <p>
              Click the button below to remove your waitlist entry. We keep a minimal suppression
              record (a hash of your email address and the date) so we do not email you again.
            </p>
            <button
              class="g-button g-button--solid g-button--md"
              type="button"
              :disabled="state === 'submitting'"
              @click="run"
            >
              {{ state === "submitting" ? "Working…" : "Unsubscribe" }}
            </button>
          </template>
          <p
            v-else
            class="waitlist-status"
            :class="{ 'waitlist-status--error': state === 'error' }"
            role="status"
          >
            {{ message }}
          </p>
          <p>
            <RouterLink to="/waitlist">Back to the waitlist</RouterLink> ·
            <RouterLink to="/privacy">Privacy notice</RouterLink>
          </p>
        </section>
      </div>
    </div>
  </div>
</template>
