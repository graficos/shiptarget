<script setup lang="ts">
import { siteLinks } from "../lib/site.ts";
import { absoluteUrl, webpageJsonLd } from "../lib/seo.ts";

const title = "Terms of use | ShipTarget";
const description =
  "Terms for using the hosted ShipTarget website, API and change feeds, including open-data licences, acceptable use and liability.";
useSeoMeta({ title, description, ogTitle: title, ogDescription: description, ogType: "website" });
useHead({
  link: [{ rel: "canonical", href: absoluteUrl("/terms") }],
  script: [
    {
      type: "application/ld+json",
      innerHTML: webpageJsonLd({ title, description, path: "/terms" }),
    },
  ],
});

const noticesUrl = `${siteLinks.github}/blob/main/THIRD_PARTY_NOTICES.md`;
</script>

<template>
  <div class="page docs-page">
    <div class="container docs-header">
      <h1 id="terms-title" tabindex="-1">Terms of use</h1>
      <p>
        The rules for using the hosted ShipTarget website, API and change feeds. The code and data
        keep their own open licences.
      </p>
      <p>Last updated: 29 December 2026.</p>
    </div>

    <div class="container legal-layout">
      <div class="docs-content">
        <section id="terms-scope" class="docs-section" aria-labelledby="terms-scope-title">
          <h2 id="terms-scope-title">Scope</h2>
          <p>
            ShipTarget is an independent open-source project run by Paul Melero (<a
              href="https://graficos.net"
              target="_blank"
              rel="noopener noreferrer"
              >graficos.net</a
            >), based in Spain ("ShipTarget", "we", "us" or "our"). These terms apply to the hosted
            website, API and notification feeds at shiptarget.graficos.net. By using the hosted
            service, you agree to these terms.
          </p>
          <p>
            These terms do not apply to self-hosted deployments. The self-hosted software is
            governed by its open-source licence.
          </p>
        </section>

        <section id="terms-code" class="docs-section" aria-labelledby="terms-code-title">
          <h2 id="terms-code-title">Open-source code</h2>
          <p>
            The ShipTarget source code is available under the Apache License 2.0 in the
            <a :href="siteLinks.github" target="_blank" rel="noopener noreferrer"
              >GitHub repository</a
            >. Nothing in these terms limits or replaces the rights granted by that licence. You can
            inspect, modify and self-host the code under its terms; self-hosting is free and needs
            no account with us. Open-source engine features are never paywalled.
          </p>
        </section>

        <section id="terms-data" class="docs-section" aria-labelledby="terms-data-title">
          <h2 id="terms-data-title">Data, content and licences</h2>
          <p>
            Data shown by ShipTarget comes from the sources and licences listed on the
            <RouterLink to="/legal">legal and data notes</RouterLink> page and in
            <a :href="noticesUrl" target="_blank" rel="noopener noreferrer"
              >THIRD_PARTY_NOTICES.md</a
            >. Those notices must be kept when you reuse the data.
          </p>
          <p>
            The combined adapted usage dataset is published at
            <a :href="siteLinks.apiUsage" target="_blank" rel="noopener noreferrer">/api/usage</a>
            under CC-BY-SA-4.0. CC-BY-SA-3.0 source terms apply to the
            caniuse-lite/Statcounter-derived
            <code>all</code> slices. If RUM Archive data is unavailable and a caniuse-only snapshot
            is served, that dataset is published under CC-BY-SA-3.0 with attribution to Statcounter
            Global Stats and caniuse.com. Other data and source material keep the licences listed on
            the legal and data notes page and in the API metadata.
          </p>
          <p>
            Nothing in these terms restricts the rights granted by those licences. In particular, we
            do not prohibit or restrict redistribution or adaptation of the licensed data, and we do
            not apply DRM or other technological measures to it. If we introduce API keys or rate
            limits for the hosted service, they govern service access and abuse only; they do not
            limit your rights in licensed data or apply to copies you obtain under those licences.
          </p>
        </section>

        <section id="terms-use" class="docs-section" aria-labelledby="terms-use-title">
          <h2 id="terms-use-title">Acceptable use</h2>
          <p>
            Use the hosted service lawfully and do not interfere with it or with other people's use
            of it. Do not attempt to bypass rate limits or access controls, probe or disrupt the
            service, scrape in a way that degrades availability, introduce malware, or use it to
            infringe others' rights.
          </p>
          <p>
            Do not misrepresent ShipTarget data as coming from Google, caniuse, Statcounter,
            Cloudflare, RUM Archive or another third party, or imply endorsement by those parties.
          </p>
          <p>
            We may throttle, suspend, terminate or change the hosted service to protect it, enforce
            these terms or comply with the law.
          </p>
        </section>

        <section id="terms-waitlist" class="docs-section" aria-labelledby="terms-waitlist-title">
          <h2 id="terms-waitlist-title">Waitlist and paid plans</h2>
          <p>
            Joining the waitlist is free. It does not place an order, create a paid subscription or
            take payment, and it does not create an entitlement to a hosted plan. The hosted paid
            plan is not available today.
          </p>
          <p>
            If paid plans open, we will publish the price, billing, renewal, cancellation, VAT and
            consumer withdrawal/refund terms before accepting payment. Mandatory consumer rights
            under the law where you live are not affected.
          </p>
        </section>

        <section id="terms-privacy" class="docs-section" aria-labelledby="terms-privacy-title">
          <h2 id="terms-privacy-title">Privacy</h2>
          <p>
            The public API does not have user accounts. When you join the waitlist, we collect and
            use your details as described in the
            <RouterLink to="/privacy">privacy notice</RouterLink>. Cloudflare, as hosting provider,
            may process standard request logs (IP address, headers, timing) to run and protect the
            service.
          </p>
        </section>

        <section
          id="terms-availability"
          class="docs-section"
          aria-labelledby="terms-availability-title"
        >
          <h2 id="terms-availability-title">Availability and changes</h2>
          <p>
            The hosted service, snapshots and feeds are provided as-is and as available. Their
            figures are statistical extrapolations from aggregate global stats and may be wrong,
            incomplete or change without notice. We do not guarantee uninterrupted availability,
            accuracy, timeliness or fitness for a particular purpose. No service level is promised,
            and we may modify, suspend or discontinue the hosted service at any time.
          </p>
          <p>
            We may update these terms by posting a new version on this page with a new last-updated
            date. Continued use after an update means you accept the revised terms.
          </p>
        </section>

        <section id="terms-liability" class="docs-section" aria-labelledby="terms-liability-title">
          <h2 id="terms-liability-title">Disclaimers and liability</h2>
          <p>
            To the fullest extent permitted by law, the hosted service and its data are provided
            without express or implied warranties, including merchantability, fitness for a
            particular purpose and non-infringement. We are not liable for indirect, incidental,
            special or consequential losses, or for lost data, profits, revenue or business, arising
            from use of or inability to use the service. Nothing in the hosted service is legal,
            security or compliance advice. You remain responsible for testing and verifying browser
            support before shipping a change to your own users.
          </p>
          <p>
            To the extent permitted by law, you agree to indemnify ShipTarget against third-party
            claims, losses or costs arising from your misuse of the hosted service or your breach of
            these terms. This clause does not limit any mandatory rights you have as a consumer.
          </p>
          <p>
            Nothing in these terms excludes or limits liability that cannot be excluded or limited
            by law, including liability for fraud, wilful misconduct, death or personal injury, or
            your mandatory rights as a consumer.
          </p>
        </section>

        <section id="terms-law" class="docs-section" aria-labelledby="terms-law-title">
          <h2 id="terms-law-title">Governing law and disputes</h2>
          <p>
            These terms are governed by Spanish law. If you use ShipTarget as a consumer, this does
            not remove mandatory protections under the law of the country where you live, and you
            may bring proceedings in your local courts. Nothing in these terms prevents you from
            contacting your local consumer authority.
          </p>
        </section>

        <section
          id="terms-independence"
          class="docs-section"
          aria-labelledby="terms-independence-title"
        >
          <h2 id="terms-independence-title">Independence and third-party names</h2>
          <p>
            ShipTarget is not affiliated with, sponsored by or endorsed by Google, Mozilla
            Foundation, Microsoft, Apple, W3C, the WebDX Community Group, Baseline, caniuse,
            Statcounter, Cloudflare, Akamai or RUM Archive. Baseline and the Baseline logos are
            trademarks of Google; other names and logos belong to their owners.
          </p>
          <p>
            Read the <RouterLink to="/docs/independence">independence notes</RouterLink> and the
            <RouterLink to="/legal">legal and data notes</RouterLink> for the full statements.
          </p>
        </section>

        <section id="terms-contact" class="docs-section" aria-labelledby="terms-contact-title">
          <h2 id="terms-contact-title">Contact</h2>
          <p>
            Questions about these terms? Email
            <a href="mailto:paul@graficos.net">paul@graficos.net</a> or open an issue in the
            <a :href="siteLinks.issues" target="_blank" rel="noopener noreferrer"
              >GitHub repository</a
            >.
          </p>
        </section>
      </div>
    </div>
  </div>
</template>
