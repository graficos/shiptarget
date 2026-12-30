<script setup lang="ts">
import { nextTick, onMounted, onUnmounted, reactive, ref } from "vue";
import { CONTACT_EMAIL, mailtoHref, siteLinks } from "../../lib/site.ts";
import { absoluteUrl, webpageJsonLd } from "../../lib/seo.ts";
import { loadTurnstile } from "../../lib/turnstile.ts";
import { fetchWaitlistConfig, submitWaitlist } from "../../lib/waitlist.ts";

const title = "Join the ShipTarget waitlist | ShipTarget";
const description =
  "Early access to hosted ShipTarget plans for teams: managed snapshots, saved watches and delivery options.";
useSeoMeta({ title, description, ogTitle: title, ogDescription: description, ogType: "website" });
useHead({
  link: [{ rel: "canonical", href: absoluteUrl("/waitlist") }],
  script: [
    {
      type: "application/ld+json",
      innerHTML: webpageJsonLd({ title, description, path: "/waitlist" }),
    },
  ],
});

type Field = "email" | "company" | "consent";

const email = ref("");
const company = ref("");
const consent = ref(false);
const errors = reactive<Record<Field, string>>({ email: "", company: "", consent: "" });
const statusMessage = ref("");
const statusKind = ref<"success" | "error">("success");
const submitting = ref(false);
const announcement = ref("");
const pendingFocus = ref<Field | null>(null);
const turnstileContainer = ref<HTMLElement | null>(null);
const turnstileToken = ref("");
const turnstileStatus = ref<"loading" | "ready" | "unavailable">("loading");
const unsubscribeHref = mailtoHref("Unsubscribe from ShipTarget waitlist");
let turnstileWidgetId: string | null = null;
let unmounted = false;

async function mountTurnstile(): Promise<void> {
  const siteKey = await fetchWaitlistConfig();
  if (unmounted) return;
  if (!siteKey || !turnstileContainer.value) {
    turnstileStatus.value = "unavailable";
    return;
  }
  try {
    const turnstile = await loadTurnstile();
    if (unmounted || !turnstileContainer.value) return;
    turnstileWidgetId = turnstile.render(turnstileContainer.value, {
      sitekey: siteKey,
      action: "waitlist",
      theme: "auto",
      callback: (token) => {
        turnstileToken.value = token;
      },
      "expired-callback": () => {
        turnstileToken.value = "";
      },
      "error-callback": () => {
        turnstileToken.value = "";
      },
    });
    turnstileStatus.value = "ready";
  } catch {
    if (!unmounted) turnstileStatus.value = "unavailable";
  }
}

function resetTurnstile(): void {
  turnstileToken.value = "";
  if (turnstileWidgetId && window.turnstile) {
    try {
      window.turnstile.reset(turnstileWidgetId);
    } catch {
      // The widget may already be gone after a page transition.
    }
  }
}

onMounted(() => {
  void mountTurnstile();
});

onUnmounted(() => {
  unmounted = true;
  if (turnstileWidgetId && window.turnstile) {
    try {
      window.turnstile.remove(turnstileWidgetId);
    } catch {
      // Widget already removed.
    }
  }
});

function validate(field: Field): string {
  if (field === "email") {
    const value = email.value.trim();
    if (value === "") return "Enter your work email address.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
      return "Enter an email address like name@company.com.";
    }
    return "";
  }
  if (field === "company") {
    return company.value.trim() === "" ? "Enter your company name." : "";
  }
  return consent.value ? "" : "Tick the box to agree to waitlist emails.";
}

function onBlur(field: Field): void {
  errors[field] = validate(field);
  if (errors[field]) announcement.value = errors[field];
}

function onInput(field: Field): void {
  if (errors[field]) errors[field] = validate(field);
}

function focusAfterRender(): void {
  const field = pendingFocus.value;
  if (!field) return;
  pendingFocus.value = null;
  const ids: Record<Field, string> = {
    email: "waitlist-email",
    company: "waitlist-company",
    consent: "waitlist-consent",
  };
  void nextTick(() => document.getElementById(ids[field])?.focus());
}

async function submit(): Promise<void> {
  const order: Field[] = ["email", "company", "consent"];
  let firstInvalid: Field | null = null;
  for (const field of order) {
    errors[field] = validate(field);
    if (errors[field] && !firstInvalid) firstInvalid = field;
  }
  if (firstInvalid) {
    statusMessage.value = "";
    announcement.value = errors[firstInvalid];
    pendingFocus.value = firstInvalid;
    focusAfterRender();
    return;
  }
  if (!turnstileToken.value) {
    statusKind.value = "error";
    statusMessage.value = "Complete the verification check and try again.";
    announcement.value = statusMessage.value;
    return;
  }
  if (submitting.value) return;
  submitting.value = true;
  statusMessage.value = "";
  const result = await submitWaitlist({
    email: email.value.trim(),
    company: company.value.trim(),
    consent: consent.value,
    turnstileToken: turnstileToken.value,
  });
  submitting.value = false;
  resetTurnstile();
  if (result.ok) {
    statusKind.value = "success";
    statusMessage.value = result.pending
      ? "Check your inbox: we sent you a link to confirm your email address. Confirm within 7 days to join the waitlist."
      : "You are already on the waitlist. We will email you when hosted access opens.";
    email.value = "";
    company.value = "";
    consent.value = false;
  } else {
    statusKind.value = "error";
    statusMessage.value = result.message;
  }
  announcement.value = statusMessage.value;
}
</script>

<template>
  <div class="page waitlist-page">
    <section class="waitlist-hero" aria-labelledby="waitlist-title">
      <div class="container">
        <h1 id="waitlist-title" tabindex="-1">Hosted notifications for your team</h1>
        <p class="waitlist-lede">
          The engine and the app are free and open source. Run them yourself today. We are building
          a hosted plan that delivers your watches where you want them.
        </p>
      </div>
    </section>

    <div class="container waitlist-layout">
      <div class="waitlist-main">
        <section aria-labelledby="includes-title">
          <h2 id="includes-title" class="section-heading">What the hosted plan will include</h2>
          <ul class="waitlist-list">
            <li>Managed snapshot updates and monitoring.</li>
            <li>Saved and private watches with higher limits.</li>
            <li>Delivery on your channels: feed, email or webhook.</li>
            <li>Usage data from your own audience.</li>
            <li>Support from the team that runs ShipTarget.</li>
          </ul>
        </section>

        <section aria-labelledby="for-title">
          <h2 id="for-title" class="section-heading">Who it is for</h2>
          <p>
            Hosted ShipTarget is for teams that do not want to run a Worker, R2 bucket and schedule
            themselves.
          </p>
          <ul class="waitlist-list">
            <li>
              Companies with several sites or product teams that need one shared browser support
              policy and saved watches.
            </li>
            <li>Teams that want delivery by email or webhook in place of polling a feed.</li>
            <li>Organisations that need private feeds or their own usage data.</li>
          </ul>
        </section>

        <section class="waitlist-selfhost" aria-labelledby="selfhost-title">
          <h2 id="selfhost-title" class="section-heading">Run it yourself today</h2>
          <p>
            Self-hosted ShipTarget is free under Apache-2.0. It includes the engine, Worker, RSS,
            Atom and JSON feeds, instant and weekly cadence, and needs no account or payment. Read
            the
            <a :href="siteLinks.selfHost" target="_blank" rel="noopener noreferrer"
              >self-host guide</a
            >
            or the
            <a :href="siteLinks.github" target="_blank" rel="noopener noreferrer"
              >GitHub repository</a
            >.
          </p>
        </section>
      </div>

      <div class="waitlist-side">
        <section class="waitlist-form-card" aria-labelledby="waitlist-form-title">
          <h2 id="waitlist-form-title">Join the waitlist</h2>
          <p>
            We will send you a confirmation email. You are added only after you confirm. We use your
            email and company name only for waitlist and launch messages. You can unsubscribe at any
            time.
          </p>

          <form
            class="waitlist-form"
            action="/waitlist"
            method="post"
            novalidate
            aria-labelledby="waitlist-form-title"
            @submit.prevent="submit"
          >
            <div class="field">
              <label class="field__label" for="waitlist-email">
                Work email <span class="field__required">Required</span>
              </label>
              <input
                id="waitlist-email"
                v-model="email"
                class="field__control"
                type="email"
                name="email"
                autocomplete="email"
                autocapitalize="none"
                autocorrect="off"
                spellcheck="false"
                required
                :aria-invalid="errors.email ? 'true' : 'false'"
                :aria-describedby="
                  errors.email ? 'waitlist-email-error waitlist-email-hint' : 'waitlist-email-hint'
                "
                @blur="onBlur('email')"
                @input="onInput('email')"
              />
              <p id="waitlist-email-hint" class="field__hint">
                Use the address you want launch updates sent to.
              </p>
              <p v-if="errors.email" id="waitlist-email-error" class="field__error">
                {{ errors.email }}
              </p>
            </div>

            <div class="field">
              <label class="field__label" for="waitlist-company">
                Company name <span class="field__required">Required</span>
              </label>
              <input
                id="waitlist-company"
                v-model="company"
                class="field__control"
                type="text"
                name="company"
                autocomplete="organization"
                required
                :aria-invalid="errors.company ? 'true' : 'false'"
                :aria-describedby="errors.company ? 'waitlist-company-error' : undefined"
                @blur="onBlur('company')"
                @input="onInput('company')"
              />
              <p v-if="errors.company" id="waitlist-company-error" class="field__error">
                {{ errors.company }}
              </p>
            </div>

            <div class="field field--check">
              <input
                id="waitlist-consent"
                v-model="consent"
                type="checkbox"
                name="consent"
                required
                :aria-invalid="errors.consent ? 'true' : 'false'"
                :aria-describedby="errors.consent ? 'waitlist-consent-error' : undefined"
                @blur="onBlur('consent')"
                @change="onInput('consent')"
              />
              <label for="waitlist-consent">
                I agree to receive a confirmation email and waitlist and launch emails from
                ShipTarget. I can unsubscribe at any time.
              </label>
            </div>
            <p v-if="errors.consent" id="waitlist-consent-error" class="field__error">
              {{ errors.consent }}
            </p>

            <p class="waitlist-privacy-note">
              Read the <RouterLink to="/privacy">privacy notice</RouterLink> to see how we use your
              email and company details, who processes them and your rights. Every email includes an
              unsubscribe link; you can also email
              <a :href="unsubscribeHref">{{ CONTACT_EMAIL }}</a>.
            </p>

            <div class="field field--turnstile">
              <div ref="turnstileContainer" class="waitlist-turnstile"></div>
              <p v-if="turnstileStatus === 'loading'" class="field__hint">Loading verification…</p>
              <p v-else-if="turnstileStatus === 'unavailable'" class="field__error" role="status">
                Verification is temporarily unavailable. Please try again later.
              </p>
            </div>

            <button
              class="g-button g-button--solid g-button--md"
              type="submit"
              :disabled="submitting || turnstileStatus !== 'ready'"
            >
              {{ submitting ? "Joining…" : "Join the waitlist" }}
            </button>
            <p
              v-if="statusMessage"
              class="waitlist-status"
              :class="{ 'waitlist-status--error': statusKind === 'error' }"
              role="status"
            >
              {{ statusMessage }}
            </p>
            <p class="waitlist-nonaffiliation">
              ShipTarget is independent and not affiliated with, sponsored by or endorsed by Google,
              W3C, the WebDX Community Group, Baseline, caniuse, Statcounter, Cloudflare, Akamai or
              RUM Archive.
            </p>
            <p class="sr-only" aria-live="polite">{{ announcement }}</p>
          </form>
        </section>

        <section class="waitlist-steps" aria-labelledby="waitlist-steps-title">
          <h2 id="waitlist-steps-title">How the waitlist works</h2>
          <ol>
            <li>Enter your work email and company name.</li>
            <li>Pass the Cloudflare Turnstile verification check.</li>
            <li>Open the confirmation email and confirm within 7 days.</li>
            <li>We email you when hosted access opens.</li>
            <li>
              Every email has an unsubscribe link. You can also email
              <a :href="unsubscribeHref">{{ CONTACT_EMAIL }}</a>.
            </li>
          </ol>
          <p>No payment is taken today. Joining the waitlist does not buy a plan.</p>
        </section>
      </div>
    </div>
  </div>
</template>
