<script setup lang="ts">
import { readinessData, siteLinks } from "../data/readiness.ts";
import { feedUrl } from "../lib/readiness.ts";

const exampleUrl = feedUrl(readinessData, {
  queryId: "widely",
  featureId: "popover",
  region: "US",
  device: "mobile",
  minCoverage: 95,
  browser: "safari_ios",
  cadence: "weekly",
  format: "json",
});
</script>

<template>
  <section id="change-feeds" class="docs-section" aria-labelledby="feeds-title">
    <h2 id="feeds-title">Change feeds</h2>
    <p>
      A feed URL describes one watch. A watch records a Browserslist target, an optional coverage
      bar, a region, a device, a feature list, an optional browser list, a cadence and a feed
      format.
    </p>

    <h3>Events</h3>
    <dl class="docs-rows">
      <div>
        <dt><code>ready</code></dt>
        <dd>A feature meets the target and coverage bar for the first time in a snapshot.</dd>
      </div>
      <div>
        <dt><code>unblocked</code></dt>
        <dd>A browser in the watched browser list adds support for a feature.</dd>
      </div>
    </dl>
    <p>
      Each event keeps the same ID and date as new snapshots arrive. Switching between weekly and
      instant cadence does not publish the same event again.
    </p>

    <h3>Cadence and formats</h3>
    <ul class="docs-list">
      <li><code>weekly</code> covers the trailing 7 days.</li>
      <li><code>instant</code> compares the latest two snapshots.</li>
      <li>Feed formats are RSS 2.0, Atom 1.0 and JSON Feed 1.1.</li>
    </ul>

    <h3>API parameters</h3>
    <div
      class="docs-table-wrap"
      role="region"
      aria-label="Parameters accepted by /api/feed"
      tabindex="0"
    >
      <table class="docs-table">
        <caption>
          Parameters accepted by
          <code>/api/feed</code>
        </caption>
        <thead>
          <tr>
            <th scope="col">Parameter</th>
            <th scope="col">What it does</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row"><code>q</code></th>
            <td>Browserslist query. Defaults to <code>baseline widely available</code>.</td>
          </tr>
          <tr>
            <th scope="row"><code>minCoverage</code></th>
            <td>Optional minimum native coverage percentage from 0 to 100.</td>
          </tr>
          <tr>
            <th scope="row"><code>region</code></th>
            <td>
              Region code such as <code>global</code>, <code>US</code>, <code>DE</code> or
              <code>JP</code>. Defaults to <code>global</code>.
            </td>
          </tr>
          <tr>
            <th scope="row"><code>device</code></th>
            <td>
              <code>all</code>, <code>mobile</code> or <code>desktop</code>. Defaults to
              <code>all</code>.
            </td>
          </tr>
          <tr>
            <th scope="row"><code>features</code></th>
            <td>Comma-separated feature IDs. Narrows the watch to those features.</td>
          </tr>
          <tr>
            <th scope="row"><code>browsers</code></th>
            <td>
              Comma-separated browser keys such as <code>safari</code> or <code>chrome</code>. Use
              it to watch when one browser adds support.
            </td>
          </tr>
          <tr>
            <th scope="row"><code>cadence</code></th>
            <td><code>instant</code> or <code>weekly</code>. Defaults to <code>instant</code>.</td>
          </tr>
          <tr>
            <th scope="row"><code>format</code></th>
            <td>
              <code>rss</code>, <code>atom</code> or <code>json</code>. Defaults to
              <code>rss</code>.
            </td>
          </tr>
        </tbody>
      </table>
    </div>
    <p>
      For example, this URL checks Popover in the United States on mobile with a 95% bar and a
      weekly watch for Safari on iOS:
      <a :href="exampleUrl" target="_blank" rel="noopener noreferrer">{{ exampleUrl }}</a>
    </p>
    <p>
      The inspector on the <RouterLink to="/app">app page</RouterLink> builds a URL from the current
      controls. The public API currently has one snapshot. A live feed stays empty until a new
      snapshot changes an answer.
    </p>

    <h3>Self-host and hosted plans</h3>
    <p>
      The Worker, engine and feed renderers are open source under Apache-2.0. Self-hosting uses your
      own Cloudflare account, an R2 bucket and a schedule. It is free to run and needs no account
      with ShipTarget. The
      <a :href="siteLinks.selfHost" target="_blank" rel="noopener noreferrer">self-host guide</a>
      gives the setup steps.
    </p>
    <p>
      A hosted plan is in development for companies. It will add managed snapshots, saved and
      private watches, email and webhook delivery, custom usage data and support. Hosted feeds are
      not on sale. Join the <RouterLink to="/waitlist">company waitlist</RouterLink> to hear when
      access opens.
    </p>
  </section>
</template>
