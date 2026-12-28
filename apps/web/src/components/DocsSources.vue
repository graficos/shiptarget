<script setup lang="ts">
import { readinessData, siteLinks } from "../data/readiness.ts";

const resolver = readinessData.meta.resolver;
const rumDate = readinessData.meta.rumDate ?? "unknown date";
</script>

<template>
  <section id="data-sources" class="docs-section" aria-labelledby="sources-title">
    <h2 id="sources-title">Data sources and licences</h2>
    <p>
      ShipTarget uses open datasets for feature support, browser releases and usage shares. Every
      snapshot records the source versions, licences and attribution. Coverage numbers are
      estimates.
    </p>

    <div
      class="docs-table-wrap"
      role="region"
      aria-label="Data sources in the current snapshot"
      tabindex="0"
    >
      <table class="docs-table">
        <caption>
          Data sources in the current snapshot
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
            <th scope="row">
              web-features <span class="docs-version">{{ resolver.webFeatures }}</span>
            </th>
            <td>Feature catalogue, Baseline status, support versions, moved and split aliases.</td>
            <td>Apache-2.0</td>
          </tr>
          <tr>
            <th scope="row">
              MDN browser-compat-data
              <span class="docs-version">{{ resolver.browserCompatData }}</span>
            </th>
            <td>Browser release dates, engines and compatibility data.</td>
            <td>CC0-1.0</td>
          </tr>
          <tr>
            <th scope="row">
              caniuse-lite <span class="docs-version">{{ resolver.caniuseLite }}</span>
            </th>
            <td>
              Feature crosswalk and <code>all</code> usage shares. Credits Statcounter Global Stats.
            </td>
            <td>CC-BY-4.0 for code. Usage shares use CC-BY-SA-3.0.</td>
          </tr>
          <tr>
            <th scope="row">
              RUM Archive (Cloudflare BEACON) <span class="docs-version">{{ rumDate }}</span>
            </th>
            <td>
              Sampled <code>mobile</code>, <code>desktop</code> and <code>tablet</code> slices for
              global and the top 50 countries.
            </td>
            <td>CC-BY-SA-4.0</td>
          </tr>
          <tr>
            <th scope="row">
              baseline-browser-mapping
              <span class="docs-version">{{ resolver.baselineBrowserMapping }}</span>
            </th>
            <td>Engine versions for browsers that share a rendering engine.</td>
            <td>Apache-2.0</td>
          </tr>
        </tbody>
      </table>
    </div>

    <p>
      The snapshot pins browserslist {{ resolver.browserslist }} and baseline-browser-mapping
      {{ resolver.baselineBrowserMapping }}. The combined adapted usage dataset is published at
      <a :href="siteLinks.apiUsage" target="_blank" rel="noopener noreferrer">/api/usage</a> under
      CC-BY-SA-4.0. It credits Statcounter Global Stats, caniuse.com, RUM Archive and Cloudflare RUM
      / Cloudflare BEACON. Source versions and licences are at
      <a :href="siteLinks.apiMeta" target="_blank" rel="noopener noreferrer">/api/meta</a>. Full
      notices are in THIRD_PARTY_NOTICES.md in the repository.
    </p>
    <p>
      Device slices use RUM Archive sampled traffic and are not a global census. <code>all</code>
      slices use caniuse-lite with a different sample. Do not add them together.
    </p>
  </section>
</template>
