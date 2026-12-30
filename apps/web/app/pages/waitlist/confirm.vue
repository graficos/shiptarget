<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { useRoute } from "vue-router";
import { CONTACT_EMAIL, mailtoHref, siteLinks } from "../../lib/site.ts";
import { confirmWaitlist } from "../../lib/waitlist.ts";

useSeoMeta({
  title: "Confirm your waitlist email | ShipTarget",
  robots: "noindex, nofollow",
});

const route = useRoute();
const token = computed(() => {
  const value = route.query.token;
  return typeof value === "string" ? value : "";
});
const state = ref<"loading" | "success" | "error">("loading");
const unsubscribeHref = mailtoHref("Unsubscribe from ShipTarget waitlist");
const contactHref = mailtoHref("ShipTarget waitlist question");

const heading = computed(() => {
  if (state.value === "success") return "You are on the waitlist";
  if (state.value === "error") return "We could not confirm your email";
  return "Confirming your email";
});

const lede = computed(() => {
  if (state.value === "success") {
    return "Thank you for confirming your email address. We will email you when hosted ShipTarget access opens.";
  }
  if (state.value === "error") {
    return "This link is invalid, has expired, or has already been used. If you still want to join, use the waitlist page.";
  }
  return "Checking your confirmation link. Please wait.";
});

onMounted(async () => {
  if (!token.value) {
    state.value = "error";
    return;
  }
  const confirmed = await confirmWaitlist(token.value);
  state.value = confirmed ? "success" : "error";
});
</script>

<template>
  <div class="page waitlist-page">
    <section class="waitlist-hero" aria-labelledby="confirm-title">
      <div class="container">
        <h1 id="confirm-title" tabindex="-1">{{ heading }}</h1>
        <p class="waitlist-lede" role="status">{{ lede }}</p>
      </div>
    </section>

    <div v-if="state === 'success'" class="container waitlist-layout">
      <div class="waitlist-main">
        <section aria-labelledby="confirm-plan-title">
          <h2 id="confirm-plan-title" class="section-heading">What the hosted plan will include</h2>
          <p>The hosted plan will include:</p>
          <ul class="waitlist-list">
            <li>Snapshot updates and monitoring that we run for you.</li>
            <li>Saved and private watches with higher limits.</li>
            <li>Delivery to your feed, email or webhook.</li>
            <li>Usage data from your own audience.</li>
            <li>Support from the team that runs ShipTarget.</li>
          </ul>
        </section>

        <section aria-labelledby="confirm-selfhost-title">
          <h2 id="confirm-selfhost-title" class="section-heading">Run it yourself today</h2>
          <p>
            You do not need to wait for the hosted plan. You can run ShipTarget yourself today. The
            self-hosted version is free under Apache-2.0 and needs no account or payment. It
            includes the engine, the Worker, RSS, Atom and JSON feeds, and instant and weekly
            updates. Read the
            <a :href="siteLinks.selfHost" target="_blank" rel="noopener noreferrer"
              >self-host guide</a
            >
            or the
            <a :href="siteLinks.github" target="_blank" rel="noopener noreferrer"
              >GitHub repository</a
            >.
          </p>
        </section>

        <section aria-labelledby="confirm-unsubscribe-title">
          <h2 id="confirm-unsubscribe-title" class="section-heading">How to unsubscribe</h2>
          <p>
            You can leave the waitlist at any time. Every waitlist email includes an unsubscribe
            link. The link removes your entry and stops further waitlist emails. You can also email
            <a :href="unsubscribeHref">{{ CONTACT_EMAIL }}</a> to unsubscribe or ask us to delete
            your details.
          </p>
          <p>
            Read the <RouterLink to="/privacy">privacy notice</RouterLink> for more about how we use
            your details and your rights.
          </p>
        </section>
      </div>

      <div class="waitlist-side">
        <section class="waitlist-form-card" aria-labelledby="confirm-thanks-title">
          <h2 id="confirm-thanks-title">Thank you</h2>
          <p>
            Thank you for your interest in ShipTarget. We will email you when hosted access opens.
            If you have a question, write to
            <a :href="contactHref">{{ CONTACT_EMAIL }}</a>.
          </p>
        </section>
      </div>
    </div>

    <div v-else class="container legal-layout">
      <div class="docs-content">
        <section class="docs-section">
          <p v-if="state === 'error'">
            <RouterLink to="/waitlist">Go to the waitlist</RouterLink> ·
            <RouterLink to="/privacy">Privacy notice</RouterLink>
          </p>
          <p v-else class="field__hint">This should only take a moment.</p>
        </section>
      </div>
    </div>
  </div>
</template>
