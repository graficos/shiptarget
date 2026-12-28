<script setup lang="ts">
import VerdictStamp from "../components/VerdictStamp.vue";
import { readinessData, siteLinks } from "../data/readiness.ts";
import {
  agentLabel,
  evaluateReadiness,
  formatDate,
  formatPct,
  usageFor,
  versionRange,
} from "../lib/readiness.ts";

const snapshotDate = formatDate(readinessData.meta.publishedAt);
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
      <div class="container home-hero__grid">
        <div class="home-hero__copy">
          <h1 id="home-title" class="home-title" tabindex="-1">
            Know when a web feature is
            <span class="home-title__highlight">safe to ship</span>.
          </h1>
          <p class="home-lede">
            ShipTarget checks a web feature against the browsers in your Browserslist target. It
            shows which browsers block the feature, and it builds a feed that tells you when the
            answer changes.
          </p>
          <div class="home-actions">
            <RouterLink class="g-button g-button--solid g-button--md" to="/app">
              Open the inspector
            </RouterLink>
            <RouterLink class="g-button g-button--dashed g-button--md" to="/docs">
              Read the docs
            </RouterLink>
          </div>
          <p class="home-free">
            ShipTarget is free and open source under Apache-2.0. You can self-host it today. A
            hosted plan for companies is on the waitlist.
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
              <dt>Target coverage</dt>
              <dd>{{ formatPct(example.targetCoveragePct, 2) }}</dd>
            </div>
            <div>
              <dt>Native coverage</dt>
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
            Sample snapshot results from {{ snapshotDate }}. These numbers are estimates and do not
            measure your own visitors.
          </p>
          <RouterLink class="text-link" to="/app">
            Check another feature
            <svg class="icon icon--sm" aria-hidden="true"><use href="#i-arrow-right" /></svg>
          </RouterLink>
        </aside>
      </div>
    </section>

    <section class="home-section" aria-labelledby="steps-title">
      <div class="container">
        <h2 id="steps-title" class="section-heading">One check gives you a verdict and a feed.</h2>
        <div class="home-steps__grid">
          <article class="home-step">
            <h3>Check a target</h3>
            <p>
              Start from a Baseline target such as <code>baseline widely available</code>. The
              inspector resolves the browser versions in the target and lists each blocking browser
              with the version that unblocks it.
            </p>
            <p>
              Change the region, device or coverage bar to see how the answer changes for your
              audience.
            </p>
          </article>
          <article class="home-step">
            <h3>Watch for changes</h3>
            <p>
              Describe a watch in plain words or set the controls. ShipTarget builds a standard feed
              URL for RSS, Atom or JSON Feed.
            </p>
            <p>
              The feed publishes two events: <code>ready</code> when a feature meets your rules, and
              <code>unblocked</code> when a watched browser adds support.
            </p>
          </article>
        </div>
      </div>
    </section>

    <section class="home-company" aria-labelledby="company-title">
      <div class="container home-company__inner">
        <div>
          <h2 id="company-title" class="section-heading">Hosted ShipTarget for companies</h2>
          <p>
            The self-hosted engine is free and open source. We are building a hosted plan for
            companies that want managed data updates, saved and private feeds, email or webhook
            delivery, custom usage data and support.
          </p>
          <p>Hosted feeds are not on sale yet. Join the waitlist to hear when access opens.</p>
        </div>
        <div class="home-company__actions">
          <RouterLink class="g-button g-button--solid g-button--md" to="/waitlist">
            Join the company waitlist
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
      <div class="container">
        <h2 id="data-title" class="section-heading">Where the numbers come from.</h2>
        <p>
          Coverage numbers come from web-features, MDN browser-compat-data, caniuse-lite, RUM
          Archive and baseline-browser-mapping. Every snapshot records the versions, licences and
          attribution for those sources. The numbers are estimates.
        </p>
        <p class="home-data__note">
          ShipTarget is independent and not affiliated with or endorsed by Google, W3C, the WebDX
          Community Group or Baseline.
        </p>
        <RouterLink class="text-link" to="/docs#data-sources">
          Read about the data and licences
          <svg class="icon icon--sm" aria-hidden="true"><use href="#i-arrow-right" /></svg>
        </RouterLink>
      </div>
    </section>
  </div>
</template>
