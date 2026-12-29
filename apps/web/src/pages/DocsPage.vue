<script setup lang="ts">
import DocsMath from "../components/DocsMath.vue";
import DocsBlockers from "../components/DocsBlockers.vue";
import DocsFeeds from "../components/DocsFeeds.vue";
import DocsRoadmap from "../components/DocsRoadmap.vue";
import DocsSources from "../components/DocsSources.vue";

const sections = [
  { id: "concepts", label: "Words we use" },
  { id: "how-the-math-works", label: "How the math works" },
  { id: "blockers", label: "Blockers and unblockers" },
  { id: "change-feeds", label: "Change feeds" },
  { id: "roadmap", label: "Roadmap" },
  { id: "data-sources", label: "Data sources and licences" },
  { id: "independence", label: "Independence" },
];
</script>

<template>
  <div class="page docs-page">
    <div class="container docs-header">
      <h1 id="docs-title" tabindex="-1">ShipTarget docs</h1>
      <p>
        What the words mean, how the math works, and where the numbers come from. Written in plain
        language. Links go deeper where it gets technical.
      </p>
    </div>

    <div class="container docs-layout">
      <aside class="docs-aside">
        <nav aria-label="On this page">
          <h2 class="docs-aside__title">On this page</h2>
          <ul>
            <li v-for="section in sections" :key="section.id">
              <a :href="`#${section.id}`">{{ section.label }}</a>
            </li>
          </ul>
        </nav>
      </aside>

      <div class="docs-content">
        <section id="concepts" class="docs-section" aria-labelledby="concepts-title">
          <h2 id="concepts-title">Words we use</h2>
          <p>
            ShipTarget speaks the same language as your build tools: Browserslist and Baseline. Here
            is what each word means.
          </p>
          <div
            class="docs-table-wrap"
            role="region"
            aria-label="ShipTarget terms in plain language"
            tabindex="0"
          >
            <table class="docs-table">
              <caption>
                ShipTarget terms in plain language
              </caption>
              <thead>
                <tr>
                  <th scope="col">Word</th>
                  <th scope="col">What it means</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <th scope="row">Browserslist</th>
                  <td>
                    A small query language for picking browser versions. Babel and Autoprefixer
                    already use it. One line, such as <code>last 2 versions</code>, picks a set of
                    versions. Try any query at
                    <a href="https://browserl.ist" target="_blank" rel="noopener noreferrer"
                      >browserl.ist</a
                    >.
                  </td>
                </tr>
                <tr>
                  <th scope="row">Baseline</th>
                  <td>
                    A community status label for web features, from the W3C WebDX Community Group.
                    <em>Newly available</em> means all core browsers support the feature.
                    <em>Widely available</em> means they have for 30 months or more.
                  </td>
                </tr>
                <tr>
                  <th scope="row">Target</th>
                  <td>
                    The set of browser versions you support. You pick it with a Browserslist query,
                    such as <code>baseline widely available</code>. Queries like
                    <code>defaults</code> or <code>&gt; 0.5%, not dead</code> work too.
                  </td>
                </tr>
                <tr>
                  <th scope="row">Audience</th>
                  <td>
                    The people behind the numbers: one region and one device type, such as Germany
                    on mobile. Every coverage number is a share of this audience.
                  </td>
                </tr>
                <tr>
                  <th scope="row">Coverage</th>
                  <td>
                    A share of the audience. <em>Target coverage</em> counts people on browsers
                    inside your target. <em>Native coverage</em> counts people whose current browser
                    supports the feature. The next section explains the math.
                  </td>
                </tr>
                <tr>
                  <th scope="row">Watch</th>
                  <td>
                    A saved question that ShipTarget re-checks on every snapshot. Changes publish to
                    a feed as <code>ready</code> and <code>unblocked</code> events.
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <DocsMath />
        <DocsBlockers />
        <DocsFeeds />
        <DocsRoadmap />
        <DocsSources />

        <section id="independence" class="docs-section" aria-labelledby="independence-title">
          <h2 id="independence-title">Independence</h2>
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
          <p>
            Browser logos on feature pages identify the browser in each row and do not imply
            endorsement by their owners. Read the
            <RouterLink to="/legal#legal-logos">browser logos and trademarks notice</RouterLink>.
          </p>
        </section>
      </div>
    </div>
  </div>
</template>
