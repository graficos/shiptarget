<script setup lang="ts">
import { computed, inject, type Ref } from "vue";
import { readinessData } from "../data/readiness.ts";
import { siteLinks } from "../lib/site.ts";
import { absoluteUrl, webpageJsonLd } from "../lib/seo.ts";

const title = "Legal and data notes | ShipTarget";
const description =
  "Licences, attribution, data sources, disclaimers and independence for ShipTarget.";
useSeoMeta({ title, description, ogTitle: title, ogDescription: description, ogType: "website" });
useHead({
  link: [{ rel: "canonical", href: absoluteUrl("/legal") }],
  script: [
    {
      type: "application/ld+json",
      innerHTML: webpageJsonLd({ title, description, path: "/legal" }),
    },
  ],
});

const disclaimerRef = inject<Ref<string>>("disclaimer");
const disclaimerText = computed(() => disclaimerRef?.value ?? "");

const resolver = readinessData.meta.resolver;
const rumDate = readinessData.meta.rumDate ?? "unknown date";
const noticesUrl = `${siteLinks.github}/blob/main/THIRD_PARTY_NOTICES.md`;
</script>

<template>
  <div class="page docs-page">
    <div class="container docs-header">
      <h1 id="legal-title" tabindex="-1">Legal and data notes</h1>
      <p>
        Where the numbers come from, what licences apply, and who stands behind this project. The
        same notes ship inside every feed, API response and snapshot.
      </p>
    </div>

    <div class="container legal-layout">
      <div class="docs-content">
        <section id="estimates" class="docs-section" aria-labelledby="estimates-title">
          <h2 id="estimates-title">Global stats and statistical extrapolation</h2>
          <p>{{ disclaimerText }}</p>
        </section>

        <section id="legal-sources" class="docs-section" aria-labelledby="legal-sources-title">
          <h2 id="legal-sources-title">Data sources and licences</h2>
          <p>
            The snapshot uses web-features {{ resolver.webFeatures }} (W3C WebDX Community Group,
            Apache-2.0). MDN browser-compat-data {{ resolver.browserCompatData }} (contributors,
            CC0-1.0). caniuse-lite {{ resolver.caniuseLite }} (caniuse.com, CC-BY-4.0. Usage shares
            credit Statcounter Global Stats, CC-BY-SA-3.0). RUM Archive (Cloudflare BEACON)
            {{ rumDate }} (CC-BY-SA-4.0). baseline-browser-mapping
            {{ resolver.baselineBrowserMapping }} (W3C WebDX Community Group, Apache-2.0).
          </p>
          <p>
            The combined adapted usage dataset is published at
            <a :href="siteLinks.apiUsage" target="_blank" rel="noopener noreferrer">/api/usage</a>
            under CC-BY-SA-4.0. It credits Statcounter Global Stats, caniuse.com, RUM Archive and
            Cloudflare RUM / Cloudflare BEACON. Source versions and licences are at
            <a :href="siteLinks.apiMeta" target="_blank" rel="noopener noreferrer">/api/meta</a>.
            Full copyright and licence notices are in
            <a :href="noticesUrl" target="_blank" rel="noopener noreferrer"
              >THIRD_PARTY_NOTICES.md</a
            >
            in the repository.
          </p>
        </section>

        <section id="legal-logos" class="docs-section" aria-labelledby="legal-logos-title">
          <h2 id="legal-logos-title">Browser logos and trademarks</h2>
          <p>
            Feature pages show browser logos from the
            <a
              href="https://github.com/alrra/browser-logos"
              target="_blank"
              rel="noopener noreferrer"
              >browser-logos</a
            >
            project next to browser names. Chrome and Chrome Android are trademarks of Google LLC.
            Microsoft Edge is a trademark of Microsoft Corporation. Firefox and Firefox Android are
            trademarks of the Mozilla Foundation. Safari and Safari iOS are trademarks of Apple Inc.
            All logos and trademarks belong to their respective owners.
          </p>
          <p>
            ShipTarget uses these logos only to identify the browsers in support tables. It claims
            no ownership of the logos or names, and their use does not imply sponsorship,
            endorsement or affiliation with their owners.
          </p>
        </section>

        <section
          id="legal-independence"
          class="docs-section"
          aria-labelledby="legal-independence-title"
        >
          <h2 id="legal-independence-title">Independence</h2>
          <p>
            ShipTarget is an independent open-source project. It is not affiliated with, sponsored
            by or endorsed by Google, Mozilla Foundation, Microsoft, Apple, W3C, the WebDX Community
            Group, Baseline, caniuse, Statcounter, Cloudflare, Akamai or RUM Archive. Baseline and
            the Baseline logos are trademarks of Google; other names and logos belong to their
            owners.
          </p>
          <p>
            ShipTarget uses the term Baseline as a factual label for feature status. It does not use
            Baseline logos and does not imply endorsement by Google or the WebDX Community Group.
          </p>
        </section>
      </div>
    </div>
  </div>
</template>
