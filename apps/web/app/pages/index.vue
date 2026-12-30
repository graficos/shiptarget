<script setup lang="ts">
import { onMounted, ref } from "vue";
import { GCard } from "@graficos/g-card";
import VerdictStamp from "../components/VerdictStamp.vue";
import { readinessData } from "../data/readiness.ts";
import { siteLinks } from "../lib/site.ts";
import {
  agentLabel,
  evaluateReadiness,
  formatDate,
  formatPct,
  usageFor,
  versionRange,
} from "../lib/readiness.ts";
import { absoluteUrl, webpageJsonLd } from "../lib/seo.ts";

const title = "ShipTarget: know when a web feature is safe to ship";
const description =
  "Check a web feature against your Browserslist target. See which browsers block it, get notified when that changes, and find a fallback until then.";

useSeoMeta({
  title,
  description,
  ogTitle: title,
  ogDescription: description,
  ogType: "website",
});
useHead({
  link: [{ rel: "canonical", href: absoluteUrl("/") }],
  script: [
    {
      type: "application/ld+json",
      innerHTML: webpageJsonLd({ title, description, path: "/" }),
    },
  ],
});

const snapshotDate = formatDate(readinessData.meta.publishedAt);
const stampDate = ref(snapshotDate);

// Postmark the data section with the latest published snapshot, not the bundled one.
onMounted(async () => {
  try {
    const response = await fetch(siteLinks.apiMeta);
    if (!response.ok) return;
    const meta = (await response.json()) as { snapshot?: { publishedAt?: string } };
    const published = meta.snapshot?.publishedAt;
    if (!published) return;
    const formatted = formatDate(published);
    if (formatted !== "date unknown") stampDate.value = formatted;
  } catch {
    // Keep the bundled snapshot date when the API is unreachable.
  }
});

const widely = readinessData.queries.find((entry) => entry.id === "widely")!;
const containerQueries = readinessData.features.find((entry) => entry.id === "container-queries")!;
const example = evaluateReadiness(
  containerQueries,
  widely,
  usageFor(readinessData, "global", "all"),
  readinessData.engines,
);
const blocker = example.blockers[0];
const blockerBrowser = blocker
  ? agentLabel(blocker.agent).replace("Safari iOS", "Safari on iOS")
  : "";
</script>

<template>
  <div class="page home-page">
    <section class="home-hero" aria-labelledby="home-title">
      <!-- Scholastic motif: delicate old-map shipping track anchored in the hero corner. -->
      <svg
        class="home-motif home-motif--route"
        viewBox="0 0 480 96"
        fill="none"
        aria-hidden="true"
        focusable="false"
      >
        <circle cx="452" cy="26" r="6.5" stroke="currentColor" stroke-width="2" />
        <circle cx="452" cy="26" r="2.2" fill="currentColor" />
        <path
          d="M452 26 C 380 92, 250 2, 40 56"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-dasharray="0.5 9"
        />
        <path
          d="M28 44l24 24M52 44l-24 24"
          stroke="currentColor"
          stroke-width="2.5"
          stroke-linecap="round"
        />
      </svg>

      <div class="container home-hero__grid">
        <div class="home-hero__copy">
          <h1 id="home-title" class="home-title" tabindex="-1">
            Know when a web feature is
            <span class="home-title__highlight">safe to ship</span>.
          </h1>
          <p class="home-lede">
            ShipTarget checks a web feature against the browsers in your
            <code>Browserslist</code> target. It names each browser that blocks the feature, and the
            version that unblocks it. When the answer changes, it notifies you. Until then, it
            suggests a fallback.
          </p>
          <div class="home-actions">
            <RouterLink class="g-button g-button--solid g-button--md" to="/app">
              Open the app
            </RouterLink>
            <RouterLink class="g-button g-button--dashed g-button--md" to="/docs">
              Read the docs
            </RouterLink>
          </div>
          <p class="home-free">
            Free and open source under Apache-2.0. Self-host it today, or join the waitlist for
            hosted notifications.
          </p>
        </div>

        <aside class="home-example" aria-labelledby="example-title">
          <p class="example-label">Example result</p>
          <h2 id="example-title" class="example-title">
            {{ containerQueries.name }} in <code>baseline widely available</code>
          </h2>
          <p class="example-verdict">
            <VerdictStamp kind="ready" label="Ship it!" />
          </p>
          <p class="example-summary">
            {{
              example.blockers.length === 0
                ? `Every browser in the target supports ${containerQueries.name}.`
                : example.blockers.length === 1
                  ? `One browser range in the target does not support ${containerQueries.name} yet.`
                  : `${example.blockers.length} browser ranges in the target do not support ${containerQueries.name} yet.`
            }}
          </p>
          <dl class="example-numbers">
            <div>
              <dt>Target audience coverage</dt>
              <dd>{{ formatPct(example.targetCoveragePct, 2) }}</dd>
            </div>
            <div>
              <dt>Global stats coverage</dt>
              <dd>{{ formatPct(example.nativeCoveragePct, 2) }}</dd>
            </div>
            <div>
              <dt>Blocker</dt>
              <dd v-if="blocker">
                {{ blockerBrowser }} {{ versionRange(blocker.versions).replace("–", " to ") }} ({{
                  formatPct(blocker.sharePct, 2)
                }})
              </dd>
              <dd v-else>None</dd>
            </div>
            <div>
              <dt>Unblocks with</dt>
              <dd>
                {{
                  blocker?.requiredVersion ? `${blockerBrowser} ${blocker.requiredVersion}` : "None"
                }}
              </dd>
            </div>
          </dl>
          <p class="example-note">
            Results from the {{ snapshotDate }} snapshot. These percentages are statistical
            extrapolations from aggregate global stats and do not measure your own visitors.
          </p>
          <RouterLink class="text-link" to="/docs/how-the-math-works">
            What these numbers mean
            <svg class="icon icon--sm" aria-hidden="true"><use href="#i-arrow-right" /></svg>
          </RouterLink>
          <RouterLink class="text-link" to="/app">
            Check another feature
            <svg class="icon icon--sm" aria-hidden="true"><use href="#i-arrow-right" /></svg>
          </RouterLink>
        </aside>
      </div>
    </section>

    <section class="home-section" aria-labelledby="steps-title">
      <!-- Scholastic motif: small compass rose in the chart margin. -->
      <svg
        class="home-motif home-motif--compass"
        viewBox="0 0 96 96"
        fill="none"
        aria-hidden="true"
        focusable="false"
      >
        <circle
          cx="48"
          cy="50"
          r="30"
          stroke="currentColor"
          stroke-width="1.5"
          stroke-dasharray="2 5"
        />
        <path
          transform="rotate(45 48 50)"
          fill="currentColor"
          d="M48 29 L44.5 50 L51.5 50 Z M48 71 L44.5 50 L51.5 50 Z M27 50 L48 46.5 L48 53.5 Z M69 50 L48 46.5 L48 53.5 Z"
        />
        <path
          fill="currentColor"
          d="M48 18 L43 50 L53 50 Z M48 82 L43 50 L53 50 Z M80 50 L48 45 L48 55 Z M18 50 L48 45 L48 55 Z"
        />
        <circle
          cx="48"
          cy="50"
          r="3.2"
          fill="var(--g-bg-elevated)"
          stroke="currentColor"
          stroke-width="1.5"
        />
        <text
          x="48"
          y="12"
          text-anchor="middle"
          font-size="8"
          font-weight="700"
          fill="currentColor"
        >
          N
        </text>
      </svg>

      <div class="container">
        <h2 id="steps-title" class="section-heading">Check. Watch. Ship.</h2>
        <div class="home-steps__grid">
          <GCard class="home-step">
            <h3>Check a feature</h3>
            <p>
              Pick a feature and a target, such as <code>baseline widely available</code>. A target
              is the set of browser versions you support. The Beta Inspector lists every browser in
              the target that blocks the feature, and the version that unblocks it.
            </p>
            <p>
              <RouterLink class="text-link" to="/docs/concepts">
                What is a target?
                <svg class="icon icon--sm" aria-hidden="true"><use href="#i-arrow-right" /></svg>
              </RouterLink>
            </p>
          </GCard>
          <GCard class="home-step">
            <h3>Watch for changes</h3>
            <p>
              Describe a watch in plain words, or set the controls. Choose a region and a device to
              measure your audience: the people who visit your sites.
            </p>
            <p>
              You get a feed URL for RSS, Atom or JSON Feed. It publishes a <code>ready</code> event
              when a feature meets your rules, and an <code>unblocked</code> event when a watched
              browser adds support.
            </p>
            <p>
              <RouterLink class="text-link" to="/docs/change-feeds">
                How feeds work
                <svg class="icon icon--sm" aria-hidden="true"><use href="#i-arrow-right" /></svg>
              </RouterLink>
            </p>
          </GCard>
          <GCard class="home-step">
            <h3>Ship with a fallback</h3>
            <p>
              If a feature is not safe yet, browse reviewed fallbacks and polyfills where available.
              When the last blocker clears, your feed says so.
            </p>
            <p>
              <RouterLink class="text-link" to="/fallbacks">
                Open the fallbacks
                <svg class="icon icon--sm" aria-hidden="true"><use href="#i-arrow-right" /></svg>
              </RouterLink>
            </p>
          </GCard>
        </div>
      </div>
    </section>

    <section class="home-company" aria-labelledby="company-title">
      <div class="container home-company__inner">
        <div>
          <h2 id="company-title" class="section-heading">Notifications, your way.</h2>
          <p>
            The engine and the app are free and open source. We are building a hosted plan for
            teams: your watches delivered by feed, email or webhook, with saved and private feeds
            and usage data from your own audience.
          </p>
          <p>Join the waitlist to get early access when it opens.</p>
        </div>
        <div class="home-company__actions">
          <RouterLink class="g-button g-button--solid g-button--md" to="/waitlist">
            Join the waitlist
          </RouterLink>
          <a
            class="g-button g-button--dashed g-button--md"
            :href="siteLinks.selfHost"
            target="_blank"
            rel="noopener noreferrer"
          >
            Self-host guide
          </a>
        </div>
      </div>
    </section>

    <section class="home-data" aria-labelledby="data-title">
      <!-- Scholastic motif: tilted postal date stamp for the snapshot. -->
      <div class="home-motif home-motif--stamp" aria-hidden="true">
        <svg class="icon icon--sm"><use href="#i-star" /></svg>
        <span>{{ stampDate }}</span>
      </div>
      <div class="container">
        <h2 id="data-title" class="section-heading">Where the numbers come from.</h2>
        <p>
          Coverage percentages come from aggregate global stats and open datasets. They are
          statistical extrapolations from a larger sample. They are not personalised to your site
          and do not measure your own visitors. Every snapshot records the version, licence and
          attribution of each source.
        </p>
        <div
          class="docs-table-wrap"
          role="region"
          aria-label="Data sources behind every check"
          tabindex="0"
        >
          <table class="docs-table">
            <caption>
              Data sources behind every check
            </caption>
            <thead>
              <tr>
                <th scope="col">Source</th>
                <th scope="col">What it supplies</th>
                <th scope="col">Licence</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <th scope="row">web-features</th>
                <td>Feature names, Baseline status and support versions.</td>
                <td>Apache-2.0</td>
              </tr>
              <tr>
                <th scope="row">MDN browser-compat-data</th>
                <td>Release dates, engines and compatibility data.</td>
                <td>CC0-1.0</td>
              </tr>
              <tr>
                <th scope="row">caniuse-lite</th>
                <td>
                  Feature crosswalk and <code>all</code> usage shares. Credits Statcounter Global
                  Stats.
                </td>
                <td>CC-BY-4.0; usage shares CC-BY-SA-3.0</td>
              </tr>
              <tr>
                <th scope="row">RUM Archive (Cloudflare BEACON)</th>
                <td>Sampled mobile, desktop and tablet usage by country.</td>
                <td>CC-BY-SA-4.0</td>
              </tr>
              <tr>
                <th scope="row">baseline-browser-mapping</th>
                <td>Engine versions for browsers that share a rendering engine.</td>
                <td>Apache-2.0</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p class="home-data__note">
          ShipTarget is independent and not affiliated with or endorsed by Google, W3C, the WebDX
          Community Group or Baseline.
        </p>
        <RouterLink class="text-link" to="/docs/data-sources">
          Read about the data and licences
          <svg class="icon icon--sm" aria-hidden="true"><use href="#i-arrow-right" /></svg>
        </RouterLink>
      </div>
    </section>
  </div>
</template>
