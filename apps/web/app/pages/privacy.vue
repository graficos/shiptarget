<script setup lang="ts">
import { CONTACT_EMAIL, mailtoHref } from "../lib/site.ts";
import { absoluteUrl, webpageJsonLd } from "../lib/seo.ts";

const title = "Privacy notice | ShipTarget";
const description =
  "How ShipTarget handles the email address and company name you submit to the waitlist.";
useSeoMeta({ title, description, ogTitle: title, ogDescription: description, ogType: "website" });
useHead({
  link: [{ rel: "canonical", href: absoluteUrl("/privacy") }],
  script: [
    {
      type: "application/ld+json",
      innerHTML: webpageJsonLd({ title, description, path: "/privacy" }),
    },
  ],
});

const privacyEmailHref = mailtoHref("ShipTarget privacy request");
const unsubscribeHref = mailtoHref("Unsubscribe from ShipTarget waitlist");
</script>

<template>
  <div class="page docs-page">
    <div class="container docs-header">
      <h1 id="privacy-title" tabindex="-1">Privacy notice</h1>
      <p>What the ShipTarget waitlist collects and why. Last updated: 29 December 2026.</p>
    </div>

    <div class="container legal-layout">
      <div class="docs-content">
        <section
          id="privacy-controller"
          class="docs-section"
          aria-labelledby="privacy-controller-title"
        >
          <h2 id="privacy-controller-title">Who is responsible</h2>
          <p>
            ShipTarget is run by Paul Melero, an independent developer based in Spain. For any
            privacy question or request, write to
            <a :href="privacyEmailHref">{{ CONTACT_EMAIL }}</a>.
          </p>
        </section>

        <section id="privacy-collect" class="docs-section" aria-labelledby="privacy-collect-title">
          <h2 id="privacy-collect-title">What we collect and why</h2>
          <p>When you join the waitlist, we collect:</p>
          <ul>
            <li>your work email address;</li>
            <li>your company name;</li>
            <li>
              a record of your consent (the submission time and whether you ticked the consent box);
            </li>
            <li>
              whether you confirmed your email address and when, and hashed tokens used to confirm
              or unsubscribe.
            </li>
          </ul>
          <p>
            We use this information to send you a confirmation email, add you to the ShipTarget
            waitlist only after you confirm, email you when hosted ShipTarget access opens, keep a
            record of your consent, and handle unsubscribe, erasure or suppression requests. We do
            not sell your address, send third-party marketing or use automated decision-making or
            profiling.
          </p>
          <p>
            <strong>Legal basis.</strong> We rely on your <strong>consent</strong> (Article 6(1)(a)
            GDPR) to send you waitlist and launch emails. We rely on our
            <strong>legitimate interests</strong> (Article 6(1)(f) GDPR) to keep consent records,
            protect the form from abuse and keep the service secure. You can withdraw consent at any
            time. Withdrawal does not affect processing that happened before it.
          </p>
          <p>
            Providing your email address and company name is required to join the waitlist. The form
            also asks you to agree to receive waitlist emails; without that agreement we cannot add
            you to the list.
          </p>
        </section>

        <section
          id="privacy-retention"
          class="docs-section"
          aria-labelledby="privacy-retention-title"
        >
          <h2 id="privacy-retention-title">How long we keep it</h2>
          <p>
            Unconfirmed waitlist requests are deleted automatically after 7 days. We keep confirmed
            entries for 12 months after our last waitlist email to you and then delete them
            automatically. If the waitlist closes, we delete entries we no longer need. If you
            unsubscribe or ask us to erase your entry, we remove it from the active waitlist
            promptly and keep a minimal suppression record (a SHA-256 hash of your email address and
            the date you opted out) so we do not email you again, plus any records we are required
            to keep by law.
          </p>
        </section>

        <section
          id="privacy-processors"
          class="docs-section"
          aria-labelledby="privacy-processors-title"
        >
          <h2 id="privacy-processors-title">Who processes it</h2>
          <p>
            <strong>Cloudflare</strong> provides hosting, the Worker API, D1 database storage and
            Turnstile bot protection for the waitlist form. Cloudflare acts as our processor under
            its
            <a
              href="https://www.cloudflare.com/cloudflare-customer-dpa/"
              target="_blank"
              rel="noopener noreferrer"
              >Data Processing Addendum</a
            >
            and is self-certified under the EU–U.S. Data Privacy Framework (with the UK extension).
          </p>
          <p>
            <strong>Resend</strong> delivers waitlist emails (the confirmation message and, when
            access opens, launch notices). It processes your email address and email delivery data
            on our behalf under its
            <a href="https://resend.com/legal/dpa" target="_blank" rel="noopener noreferrer"
              >Data Processing Addendum</a
            >
            and
            <a
              href="https://resend.com/legal/privacy-policy"
              target="_blank"
              rel="noopener noreferrer"
              >privacy policy</a
            >. Where Resend transfers data outside the EEA or UK, we rely on standard contractual
            clauses or another lawful transfer mechanism.
          </p>
          <p>
            We do not use a marketing automation platform and do not sell your personal data. We
            disclose it only to Cloudflare, Resend, or if required by law or to protect the service.
            Where data is transferred outside the EEA or UK, we rely on an adequacy decision such as
            the EU–U.S. Data Privacy Framework or standard contractual clauses. You can ask us for a
            copy of the relevant safeguard.
          </p>
        </section>

        <section
          id="privacy-turnstile"
          class="docs-section"
          aria-labelledby="privacy-turnstile-title"
        >
          <h2 id="privacy-turnstile-title">Bot protection and cookies</h2>
          <p>
            To protect the waitlist form from bots, it uses Cloudflare Turnstile. Turnstile
            processes technical signals such as your IP address and browser details, as described in
            Cloudflare's
            <a
              href="https://cloudflare.com/turnstile-privacy-policy"
              target="_blank"
              rel="noopener noreferrer"
              >Turnstile privacy policy</a
            >. After the check, Cloudflare may set a <code>cf_clearance</code> cookie (about 30
            minutes by default) so you are not challenged again. That cookie is strictly necessary
            for security, not for advertising or analytics.
          </p>
          <p>
            The waitlist form uses only strictly necessary storage to submit the form and keep it
            secure. Your light or dark theme preference is stored in your browser's local storage,
            not in a cookie. We do not use analytics, advertising or other tracking cookies, so no
            cookie consent banner is shown.
          </p>
        </section>

        <section id="privacy-rights" class="docs-section" aria-labelledby="privacy-rights-title">
          <h2 id="privacy-rights-title">Your rights</h2>
          <p>
            You have the right to access, rectify, erase, restrict or object to processing of your
            personal data, and to request portability where applicable. You can withdraw consent at
            any time. Every waitlist email includes an unsubscribe link that removes your waitlist
            entry automatically and adds your address to our suppression record. You can also
            unsubscribe or exercise a right by emailing
            <a :href="unsubscribeHref">{{ CONTACT_EMAIL }}</a> with “unsubscribe” or “privacy
            request” in the subject line. We will remove or update your entry and keep only the
            minimal suppression record needed to stop further emails.
          </p>
          <p>
            You can also lodge a complaint with your local data protection authority. In Spain this
            is the Agencia Española de Protección de Datos (AEPD),
            <a href="https://www.aepd.es" target="_blank" rel="noopener noreferrer">www.aepd.es</a>.
          </p>
        </section>

        <section id="privacy-changes" class="docs-section" aria-labelledby="privacy-changes-title">
          <h2 id="privacy-changes-title">Changes and contact</h2>
          <p>
            We may update this notice when the form, providers or law changes. The “Last updated”
            date shows the latest change. Questions or requests:
            <a :href="privacyEmailHref">{{ CONTACT_EMAIL }}</a>.
          </p>
        </section>
      </div>
    </div>
  </div>
</template>
