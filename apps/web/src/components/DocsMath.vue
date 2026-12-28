<script setup lang="ts">
import { readinessData } from "../data/readiness.ts";
import {
  agentLabel,
  evaluateReadiness,
  formatPct,
  groupSummary,
  groupTargets,
  usageFor,
  versionRange,
} from "../lib/readiness.ts";

const widely = readinessData.queries.find((entry) => entry.id === "widely")!;
const popover = readinessData.features.find((entry) => entry.id === "popover")!;
const has = readinessData.features.find((entry) => entry.id === "has")!;

const example = evaluateReadiness(
  popover,
  widely,
  usageFor(readinessData, "global", "all"),
  readinessData.engines,
);
const barExample = evaluateReadiness(
  has,
  widely,
  usageFor(readinessData, "US", "all"),
  readinessData.engines,
  95,
);
const blocker = example.blockers[0];
const targetGroups = groupTargets(widely.targets).map(groupSummary);
</script>

<template>
  <section id="how-the-math-works" class="docs-section" aria-labelledby="math-title">
    <h2 id="math-title">How the math works</h2>
    <p>
      ShipTarget reports two coverage numbers for every check. They answer different questions, so
      you read them side by side. Do not add them together.
    </p>

    <div class="docs-defs">
      <div class="docs-def">
        <h3>Target coverage</h3>
        <p class="docs-value">{{ formatPct(example.targetCoveragePct, 2) }}</p>
        <p>
          The share of people in the selected region and device who use a browser version inside
          your Browserslist target. For <code>{{ widely.q }}</code> in Global and all devices, the
          target contains {{ example.targetVersionCount }} browser versions.
        </p>
        <ul class="docs-targets" aria-label="Resolved target browsers">
          <li v-for="group in targetGroups" :key="group">{{ group }}</li>
        </ul>
      </div>
      <div class="docs-def">
        <h3>Native coverage</h3>
        <p class="docs-value">{{ formatPct(example.nativeCoveragePct, 2) }}</p>
        <p>
          The share of people in the same region and device whose current browser supports the
          feature. For {{ popover.name }}, that share is
          {{ formatPct(example.nativeCoveragePct, 2) }}. A browser can support the feature and still
          sit outside your target.
        </p>
      </div>
    </div>

    <h3>Worked example</h3>
    <p>Check {{ popover.name }} in <code>{{ widely.q }}</code> for Global and all devices.</p>
    <dl class="docs-rows">
      <div>
        <dt>Target coverage</dt>
        <dd>
          {{ formatPct(example.targetCoveragePct, 2) }} ({{ example.targetVersionCount }} browser
          versions)
        </dd>
      </div>
      <div>
        <dt>Native coverage</dt>
        <dd>{{ formatPct(example.nativeCoveragePct, 2) }}</dd>
      </div>
      <div>
        <dt>Blocking browser</dt>
        <dd>
          {{
            blocker
              ? `${agentLabel(blocker.agent)} ${versionRange(blocker.versions)} (${formatPct(blocker.sharePct, 2)} of users)`
              : "None"
          }}
        </dd>
      </div>
      <div>
        <dt>Unblocks with</dt>
        <dd>
          {{
            blocker?.requiredVersion
              ? `${agentLabel(blocker.agent)} ${blocker.requiredVersion}`
              : "None"
          }}
        </dd>
      </div>
      <div>
        <dt>Verdict</dt>
        <dd>{{ example.ready ? "Ready to ship" : "Use a fallback" }}</dd>
      </div>
      <div>
        <dt>Users without attribution</dt>
        <dd>{{ formatPct(example.unattributedSharePct, 2) }} of the selected slice</dd>
      </div>
    </dl>
    <p>ShipTarget never counts users without attribution as supported.</p>

    <h3>Coverage bar</h3>
    <p>
      The optional <code>minCoverage</code> bar adds a second condition. A feature must reach that
      share of native coverage in the selected audience, even when every browser in the target
      supports it.
    </p>
    <p>
      For example, check <code>:has()</code> in <code>{{ widely.q }}</code> for the United States
      and all devices with a 95% bar. Every target browser supports it, but native coverage is
      {{ formatPct(barExample.nativeCoveragePct, 2) }}. The result fails the bar.
    </p>

    <h3>Audience data</h3>
    <p>
      Each region and device pair is a usage slice. <code>all</code> slices come from caniuse-lite
      and credit Statcounter Global Stats. <code>mobile</code> and <code>desktop</code> slices come
      from RUM Archive sampled traffic on Cloudflare BEACON. Do not add device slices to
      <code>all</code>. The numbers are estimates and do not measure your own visitors.
    </p>
  </section>
</template>
