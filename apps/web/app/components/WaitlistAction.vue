<script setup lang="ts">
import { computed, ref } from "vue";
import { useRoute } from "vue-router";
import { confirmWaitlist, unsubscribeWaitlist } from "../lib/waitlist.ts";

const props = defineProps<{ action: "confirm" | "unsubscribe" }>();
const route = useRoute();
const token = computed(() => {
  const value = route.query.token;
  return typeof value === "string" ? value : "";
});
const state = ref<"idle" | "submitting" | "success" | "error">("idle");
const message = ref("");

const copy = computed(() =>
  props.action === "confirm"
    ? {
        title: "Confirm your waitlist email",
        lede: "Confirm your email address to join the ShipTarget waitlist.",
        idle: "Click the button below to confirm this email address. The link expires after 7 days.",
        button: "Confirm email",
        success:
          "You are on the waitlist. We will email you when hosted ShipTarget access opens. Every email includes an unsubscribe link.",
        error: "This confirmation link is invalid or has expired.",
      }
    : {
        title: "Unsubscribe from the waitlist",
        lede: "Remove your waitlist entry and stop waitlist emails.",
        idle: "Click the button below to remove your waitlist entry. We keep a minimal suppression record (a hash of your email address and the date) so we do not email you again.",
        button: "Unsubscribe",
        success: "You have been unsubscribed and your waitlist entry has been removed.",
        error: "This unsubscribe link is invalid or has already been used.",
      },
);

async function run(): Promise<void> {
  if (state.value === "submitting") return;
  state.value = "submitting";
  const ok =
    props.action === "confirm"
      ? await confirmWaitlist(token.value)
      : await unsubscribeWaitlist(token.value);
  state.value = ok ? "success" : "error";
  message.value = ok ? copy.value.success : copy.value.error;
}
</script>

<template>
  <div class="page docs-page">
    <div class="container docs-header">
      <h1 tabindex="-1">{{ copy.title }}</h1>
      <p>{{ copy.lede }}</p>
    </div>

    <div class="container legal-layout">
      <div class="docs-content">
        <section class="docs-section">
          <p v-if="!token" class="waitlist-status waitlist-status--error" role="status">
            This link is incomplete.
          </p>
          <template v-else-if="state === 'idle' || state === 'submitting'">
            <p>{{ copy.idle }}</p>
            <button
              class="g-button g-button--solid g-button--md"
              type="button"
              :disabled="state === 'submitting'"
              @click="run"
            >
              {{ state === "submitting" ? "Working…" : copy.button }}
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
