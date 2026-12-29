# Hybrid usage data plan: caniuse-lite + RUM Archive

Date: 2026-12-27. Status: implemented and live 2026-12-28 (first RUM data date 2026-12-26; evidence in `docs/evidence/hybrid-usage.md`).

Related: [data-license-review.md](data-license-review.md) (licences and open counsel questions),
[data-sources.md](data-sources.md) (Phase 0 source checks), [THIRD_PARTY_NOTICES.md](../../THIRD_PARTY_NOTICES.md).

## Decision

Keep `caniuse-lite` usage for broad global and regional coverage. Add RUM Archive usage, starting with
the Cloudflare BEACON dataset, for real device slices and real mobile browser versions. Both merge into
one snapshot. The combined adapted usage dataset is published at `/api/usage` under CC-BY-SA-4.0 with
credit to every source.

This is a hybrid only where each source is strong. No single usage cell mixes two sources, and the two
sources are never added together.

## Answers to the three questions

### Is the hybrid legally legitimate and safe?

Yes under the licences as published, when we keep the duties below. It is not a waiver of upstream
rights and it is not legal advice.

- **caniuse-lite compilation:** CC-BY-4.0. Credit caniuse.com and link the licence.
- **Statcounter usage data via caniuse:** CC-BY-SA-3.0. Credit Statcounter Global Stats and caniuse.com,
  link the licence, and share adaptations under the same or a later BY-SA version.
- **RUM Archive dataset (Cloudflare BEACON):** CC-BY-SA-4.0. Credit RUM Archive and Cloudflare RUM /
  Cloudflare BEACON, link the licence, state changes, and share adaptations under CC-BY-SA-4.0.
- **Other data** (web-features, BCD, baseline-browser-mapping) is unchanged.

Creative Commons supports combining these:

- CC's **Compatible Licenses** page says contributions to adaptations of BY-SA 3.0 material may be
  licensed under "BY-SA 3.0, or a later version of the BY-SA license". BY-SA 4.0 is a later version.
- CC's ShareAlike compatibility guide gives the example of a BY-SA 3.0 work adapted with BY-SA 4.0
  applied to the contributions: both licences apply and reusers must comply with both versions to the
  extent they differ. In practice the versions differ little for our use.
- CC-BY-4.0 material (the caniuse compilation) can go into a BY-SA 4.0 adaptation as long as caniuse is
  credited and its licence is linked. CC describes CC-BY as one-way compatible with BY-SA.
- RUM Archive is already CC-BY-SA-4.0, which explicitly covers copyright and sui generis database
  rights. It also asks projects that use its data to link back to https://rumarchive.com/.

So publishing the combined adapted dataset at `/api/usage` under CC-BY-SA-4.0 with all credits, source
versions, licence links and change notes is permitted. Keep caniuse's own notice too: `caniuse-lite`
still ships inside the Worker through Browserslist.

**Residual risk, stated plainly:**

1. **Statcounter EU/UK database right.** CC-BY-SA-3.0 is silent on sui generis database rights. Mixing
   with RUM Archive does not add a database-right grant from Statcounter. The hybrid removes this from
   the device slices (100% RUM data) but it remains on the caniuse-derived `all` slices. Only removing
   caniuse usage removes it completely. Record as accepted residual risk; ask counsel before charging.
2. **caniuse mobile estimates.** The device slices do not use caniuse's extrapolated mobile figures,
   but `all` keeps caniuse's published mix, as today. Reliance on caniuse's CC-BY-4.0 for those figures
   remains the accepted founder position. A disclaimer documents reliance; it does not grant rights.
3. **Sample bias.** RUM Archive is a sample, not a census. It has no warranty. This is a product
   accuracy risk, not a licence risk.

### Is it a better source?

RUM Archive is better where caniuse is weakest:

- real mobile browser versions from parsed user agents, not extrapolated estimates;
- device type (`Mobile`, `Desktop`, `Tablet`) and OS/country dimensions;
- Cloudflare BEACON has about 4.5 billion page loads/day from Cloudflare's top 10,000 sites, with bots
  excluded and each site capped so large sites do not dominate. Daily since 2026-09-20;
- Akamai mPulse has about 200 million page loads/day from its top 100 customers, daily since
  2022-09-01;
- CC-BY-SA-4.0, including database rights.

caniuse-lite is better for breadth and simplicity:

- 240 regions (232 countries plus 8 `alt-*` groups), 19 browser agents and years of history;
- a pinned npm package, free, deterministic, no credentials or query cost;
- the only practical source for regions outside the RUM sample and for the `all` total.

RUM Archive caveats: sampled traffic, not a global census; minimum count thresholds drop outliers;
caniuse and RUM numbers use different panels and are not directly comparable; BigQuery needs a Google
account and costs after the free tier; BEACON history starts 2026-09-20; UA naming differs from
caniuse. The RUM docs say datasets should not be compared directly.

The hybrid is better than either alone: caniuse keeps broad `all` coverage, RUM gives accurate
per-device answers in the places most people deploy. It is not "more accurate everywhere".

### Is it future-proof and simple enough to land today?

Yes.

- **No schema change.** `usage.regions[region].devices[device]` already exists; the engine and Worker
  accept any device key. Today only `all` is populated. Adding `mobile`, `desktop` and `tablet` needs
  no evaluator or policy changes. `/api/meta` already reports available devices.
- **Separate slices, clear provenance.** `all` stays caniuse-lite for all 240 regions. Device slices
  are RUM-only for `global` plus RUM countries that match caniuse region codes. If RUM is unavailable,
  remove its slices and the snapshot still works; if caniuse usage changes, RUM capacity is the
  fallback.
- **Deterministic.** Pin one complete UTC day (the previous day) in the query and record that date as
  the source version. Running the sync twice on the same day produces the same content hash.
- **One provider first.** Cloudflare BEACON only in v1 (largest and current). Adding Akamai mPulse
  later means adding rows with the same input shape and another attribution.
- **No BigQuery client library.** Either a small Node script calling the BigQuery REST API with a
  service-account JWT from `node:crypto`, or a manual query in the BigQuery console exported to the
  same JSON contract. BigQuery's sandbox needs no credit card and includes 1 TiB of queries per month;
  a single-day, six-column query on the `DATE` partition should sit far below that. Guard with
  `maximumBytesBilled`.
- **Landing today is realistic.** Without GCP access, land this plan, the public copy, and the
  offline merge code with fixture tests. With a GCP project, run one query in the console for
  yesterday's date and compile a real hybrid snapshot locally the same day.

## v1 data model and merge rules

A slice is `usage.regions[region].devices[device][agent][version] = percentage`.

| Slice                                 | Source               | Notes                                                               |
| ------------------------------------- | -------------------- | ------------------------------------------------------------------- |
| `regions[*].devices.all`              | caniuse-lite         | Unchanged. All 240 regions, 19 agents. Keeps existing feeds stable. |
| `regions[global+top].devices.mobile`  | RUM Archive (BEACON) | Real mobile UA families and versions.                               |
| `regions[global+top].devices.desktop` | RUM Archive (BEACON) | Real desktop UA families and versions.                              |
| `regions[global+top].devices.tablet`  | RUM Archive (BEACON) | Real tablet UA families and versions.                               |

Rules:

1. **No mixed cells, no adding sources.** A slice comes from exactly one source. Device slices are
   RUM-only; `all` is caniuse-only. Do not sum device slices and compare to `all`; the samples differ.
   Say this in the docs, `/api/meta` and disclaimer.
2. **Regions.** RUM `COUNTRY` is ISO 3166-1 alpha-2. Keep countries that exist as caniuse region keys
   (232 of the 240 region files). Always include `global`. v1 selects the top 50 countries by total
   RUM beacons on the chosen date, plus `global`. No `alt-*` slices in v1 (RUM has no such groups).
3. **Device slices.** Use RUM `DEVICETYPE` values `Mobile`, `Desktop`, `Tablet` mapped to lowercase
   device keys. Skip a country/device slice when it has no rows.
4. **Shares.** For each region/device slice:
   `share = SUM(BEACONS for mapped agent+version) / SUM(BEACONS for region+device across all rows) * 100`.
   Unmapped families and versions stay in the denominator and are not counted as supported, matching
   today's unattributed-share rule. Do not renormalise mapped rows to 100.
5. **Agent mapping.** One explicit lookup table, verified against the real distinct
   `USERAGENTFAMILY`/`OS`/`DEVICETYPE` values before merge. Expected examples: Chrome + desktop ->
   `chrome`; Chrome + Android -> `and_chr`; Chrome + iOS -> `ios_saf`; Safari + iOS -> `ios_saf`;
   Safari + macOS -> `safari`; Firefox desktop -> `firefox`; Firefox Android -> `and_ff`; Edge desktop
   -> `edge`; Samsung Internet -> `samsung`; Opera desktop -> `opera`; Opera Android -> `op_mob`;
   Android Browser/WebView -> `android`. Anything unlisted stays unattributed. Log the top unmapped
   families and their share when compiling so gaps are visible.
6. **Versions.** Reuse `normalizeVersion`. Safari/iOS minor versions (for example `17.4`) are valid
   keys; `checkSupport` compares them against web-features support versions. Downstream agents
   (`samsung`, `opera`, `op_mob`, `android`) still go through `baseline-browser-mapping` engines and
   fail closed when the version has no engine entry.
7. **Date.** Use the previous complete UTC day (`yesterday UTC`) and record it. If RUM is configured
   but the query returns no rows, fail the sync rather than publish a snapshot with device slices
   missing. If RUM is not configured, compile today's caniuse-only snapshot as before.
8. **Size.** Keep the snapshot JSON under the existing 5 MB test bound; tune by lowering the country
   cap or pruning tiny RUM version shares (dropped share becomes unattributed) only if measurements
   require it. Do not silently shrink.
9. **Stats.** Add optional additive fields: `rumDate`, `rumCountryCount`, `rumUnmappedSharePct`
   (global), `deviceSliceCount`. Old consumers ignore them.

## Pipeline

1. **Input contract** `data/rum/usage-<YYYY-MM-DD>.json` (gitignored, generated):
   `{ source: "cloudflare-beacon", date, schemaVersion: "1.6", rows: [{ country, device, family,
   version, beacons }] }`. Aggregated counts only, no user data.
2. **SQL** (one query, one `DATE` partition):
   `SELECT COUNTRY AS country, DEVICETYPE AS device, USERAGENTFAMILY AS family, USERAGENTVERSION AS
   version, SUM(BEACONS) AS beacons FROM cf-open-web-performance.rumarchive.rumarchive_page_loads
   WHERE DATE = DATE '<date>' AND DEVICETYPE IN ('Mobile','Desktop','Tablet') GROUP BY country, device,
   family, version`. Trim to top 50 countries in Node so the denominator logic stays in one place.
3. **Fetch script** `scripts/fetch-rum-usage.ts`: service-account JSON from env (GitHub secret), sign
   a JWT with `node:crypto`, call BigQuery REST `jobs.query` with `maximumBytesBilled`, write the
   contract file. First run may be done by hand in the BigQuery console (export JSON) into the same
   contract. No new npm dependency.
4. **Compiler** `compileSnapshot`: read the RUM file when present (`RUM_USAGE_FILE` or option), build
   device slices, update source metadata and stats. Keep the merge in a small pure function so tests
   can feed fixtures.
5. **Sync workflow**: before compile, fetch RUM when `GCP_SERVICE_ACCOUNT_JSON` and `GCP_PROJECT_ID`
   are set; otherwise log that RUM is not configured and continue caniuse-only. Fetch with yesterday's
   date.

## Attribution, licence and disclaimer

- **`/api/usage`**: `license: "CC-BY-SA-4.0"`, `licenseUrl:
  https://creativecommons.org/licenses/by-sa/4.0/`. Attribution: "Statcounter Global Stats
  (https://gs.statcounter.com/), caniuse.com (https://caniuse.com/), RUM Archive
  (https://rumarchive.com/) and Cloudflare RUM / Cloudflare BEACON
  (https://developers.cloudflare.com/web-analytics/)". Add `sources` (all usage sources), change
  notes, `licenseNotes` (3.0 and 4.0 source terms apply to their portions) and `disclaimer`.
  Keep the existing top-level fields so current consumers do not break.
- **Snapshot sources**: keep caniuse-lite `license: CC-BY-4.0`; set its `usageLicense:
  CC-BY-SA-4.0`, combined `usageAttribution` and combined change notes (it is matched first by the
  Worker). Add a `rum-archive` source with `name: "RUM Archive (Cloudflare BEACON)"`, `version` =
  data date, `url: https://rumarchive.com/`, `license: CC-BY-SA-4.0`, attribution naming RUM Archive
  and Cloudflare RUM / BEACON, and detailed change notes.
- **`/api/meta`**: exposes every source, licences, attribution, the disclaimer and available devices.
- **Feeds**: attribution line already joins every source; verify it names RUM Archive, Cloudflare,
  Statcounter and caniuse.
- **`THIRD_PARTY_NOTICES.md`**: add a RUM Archive (Cloudflare BEACON) data row with licence,
  attribution and changes; update the usage row to CC-BY-SA-4.0 and list both source licences.
- **Disclaimer** (README, `/api/meta`, `/api/usage`, future legal page):

  > Browser share and version data are estimates, not measurements of your own visitors. Usage data
  > combines caniuse-lite (caniuse.com, CC-BY-4.0; Statcounter Global Stats, CC-BY-SA-3.0) and RUM
  > Archive (CC-BY-SA-4.0, data from Cloudflare RUM / Cloudflare BEACON) and is published as an
  > adapted dataset under CC-BY-SA-4.0 at `/api/usage`, which lists the sources, changes and
  > attribution. Device slices come from RUM Archive's sampled traffic and are not a global census.
  > `all` slices come from caniuse-lite with a different sample; do not add them to device slices.
  > Coverage percentages are estimates and may be wrong or incomplete. Data is provided as-is, without
  > warranty; see the licence links. ShipTarget is not affiliated with, sponsored by or endorsed by
  > Google, W3C, the WebDX Community Group, Baseline, caniuse, Statcounter, Cloudflare, Akamai or RUM
  > Archive.

- **Non-affiliation rule for all public copy** (README, future web UI, docs, badges): whenever Google
  or Baseline is mentioned, keep the non-affiliation statement nearby; the site footer must carry it.
  Baseline status text stays factual; Baseline logos, if ever used, must follow the W3C WebDX
  guidelines (official unmodified assets, accurate `baseline` mapping, no ShipTarget combination or
  implied endorsement).

## Work plan

Phase A, no GCP needed (can land today):

1. Record this plan and update the legal research, Todo, Status and public copy. (Done in this pass.)
2. Add the independence/non-affiliation statement and current data disclaimer to README and core
   README. (Done in this pass.)
3. Implement the RUM input contract, agent mapping, merge function and fixture tests in `core`.
   Compiler stays caniuse-only when no RUM file is present, so current snapshots and content hashes do
   not change.
4. Update the Worker `/api/usage`, `/api/meta` metadata, notices and README wording behind the fixture
   (or in the same change once the real data shape is confirmed).

Phase B, GCP + live data:

5. Create a Google Cloud project in BigQuery Sandbox (no billing account), run the query for a recent
   date in the console, record bytes scanned and cost (should be inside the 1 TiB/month free tier).
6. Verify the distinct UA family/OS/device values, finished agent mapping, top unmapped families.
7. Add `scripts/fetch-rum-usage.ts`, GitHub secrets/vars, sync workflow step. Run a local hybrid
   compile and check snapshot size, content hash and totals.
8. Push. Worker auto-deploys; run the sync workflow manually after deploy. Verify `/api/meta`
   (devices and sources), `/api/usage` (CC-BY-SA-4.0, all attributions, disclaimer), feeds and
   snapshot size. Update `THIRD_PARTY_NOTICES.md`, README, evidence.

Phase C, before paid feeds:

9. Update `docs/research/counsel-questions.md` with the hybrid decision and residual Statcounter
   database-right question; get counsel review of notices, disclaimer and share-alike plan. Paid feeds
   only after this and Phase B land.
   **Status 2026-12-28:** internal legal assessment completed in `docs/research/counsel-questions.md`;
   caniuse/Statcounter confirmation emails drafted (not sent); notice polish list recorded. Waitlist may
   proceed with a privacy notice; paid feeds remain gated on Statcounter EU/UK database-right
   confirmation, a clean RUM-only paid-data switch, or a documented risk acceptance.

## Tests and verification

- Fixture merge: mapped + unmapped families across two countries and three devices; assert shares,
  denominator behaviour, no caniuse values inside device slices, `all` unchanged, unmapped share not
  counted as supported.
- Metadata: all sources, CC-BY-SA-4.0 usage licence, attribution names Statcounter, caniuse, RUM
  Archive and Cloudflare; change notes list merge steps; disclaimer present.
- Determinism: compile twice with the same inputs -> same snapshot hash.
- No-RUM mode: snapshot identical to today.
- Size and sanity: snapshot JSON < 5 MB; every slice totals between 0 and 100.01; global `all` sanity
  unchanged.
- Worker tests: `/api/usage` and `/api/meta` new fields and fallback for old snapshots; feed
  attribution.
- Live: curl `/api/meta`, `/api/usage`, a `device=mobile&region=US` feed and `device=all` feed; confirm
  same content hash and Worker deployment version.

## Defaults chosen (confirm if you disagree)

- Start with Cloudflare BEACON only; add Akamai mPulse later only if needed.
- `all` stays caniuse-lite; device slices are RUM-only; `global` + top 50 RUM countries for device
  slices; one previous UTC day per snapshot.
- Unknown UA families stay unattributed; no best-guess mapping.
- BigQuery access stays in GitHub secrets and local env; no token or key is written to the repo or
  vault.

## Sources checked for this plan (2026-12-27)

- CC compatible licences (BY-SA 3.0 -> later BY-SA): https://creativecommons.org/share-your-work/licensing-considerations/compatible-licenses/
- CC ShareAlike compatibility wiki: https://wiki.creativecommons.org/wiki/ShareAlike_compatibility
- CC BY-SA 4.0 legal code (attribution, SGDR): https://creativecommons.org/licenses/by-sa/4.0/legalcode
- RUM Archive datasets (Cloudflare BEACON and Akamai mPulse details, licences, sampling):
  https://rumarchive.com/datasets
- RUM Archive tables: https://rumarchive.com/docs/tables ; tips and sampling/cost:
  https://rumarchive.com/docs/tips ; querying: https://rumarchive.com/docs/querying ; contribute
  ("link back to us"): https://rumarchive.com/contribute
- BigQuery sandbox and free tier: https://docs.cloud.google.com/bigquery/docs/sandbox ;
  https://cloud.google.com/bigquery/pricing#free-tier
- W3C WebDX Baseline name and logo usage guidelines:
  https://web-platform-dx.github.io/name-and-logo-usage-guidelines/

## Implementation delta (2026-12-28)

- **Contract adds `os` and `osVersion`.** The original six-column query could not distinguish Android from iOS/desktop browser families. `USERAGENTFAMILY`/`OS`/`DEVICETYPE` mapping needs OS, and Chrome on iOS is mapped to `ios_saf` using `OSVERSION` (iOS version) rather than the Chrome app version. The SQL/contract rows are now `country, device, family, version, os, osVersion, beacons`; country slicing is still selected in Node, and `OSVERSION` is grouped only for accurate mapping.
- **Core merge:** `packages/core/src/rum.ts` implements explicit UA rules (`RUM_AGENT_RULES`), contract validation, top-50 country cap, per-slice denominators (unmapped stays unattributed), deterministic output and stats (`rumDate`, `rumCountryCount`, `rumUnmappedSharePct`, `deviceSliceCount`). `compileSnapshot({ rumUsageFile })` or `RUM_USAGE_FILE` adds RUM slices and hybrid source/licence metadata; with no file the snapshot is byte-identical to the caniuse-only snapshot (`b1c80084…`).
- **Fetch script:** `scripts/fetch-rum-usage.ts` signs a service-account JWT with `node:crypto`, calls BigQuery REST `jobs.query` with `maximumBytesBilled` (default 20 GiB), paginates large results, converts INT64 strings, writes `data/rum/usage-<date>.json`, and prints row/beacon/family/byte diagnostics. `--print-query` prints the SQL for console use. No new npm dependency.
- **Sync wiring:** `apps/sync` passes `GCP_SERVICE_ACCOUNT_JSON`, `GCP_PROJECT_ID` and optional `RUM_USAGE_DATE` into the Container as env vars; the Container fetches RUM before compile only when both are set, otherwise logs caniuse-only. GitHub `Sync data` manual fallback requires repo variable `GCP_PROJECT_ID` and secret `GCP_SERVICE_ACCOUNT_JSON`.
- **Cron moved to 18:17 UTC (`17 18 * * *`).** RUM Archive publishes prior-day data during the following afternoon; BigQuery partition updates observed on 2026-12-29 landed between 14:33 and 17:44 UTC. The old 03:17 UTC run and the 13:17 UTC run both queried an empty `DATE` partition and failed (the plan requires failing when configured RUM has no rows); 18:17 UTC leaves buffer after publication.
- **Worker:** `/api/usage` adds `licenseNotes`, `sources` (all usage sources) and switches to CC-BY-SA-4.0 + combined attribution + hybrid disclaimer when the snapshot has a `rum-archive` source; old snapshots fall back to caniuse-only metadata and disclaimer. `/api/meta` returns the matching disclaimer; feeds already include all sources in attribution. README/copy switch to the hybrid disclaimer when the hybrid snapshot is live.
- **GCP setup** for self-hosters is documented in `docs/self-hosting.md` (BigQuery Sandbox project, BigQuery API, service account with `roles/bigquery.jobUser`, JSON key as Worker secret, never in repo/vault).

### Live verification (2026-12-28)

- First real fetch of RUM Archive Cloudflare BEACON for 2026-12-26: 617,978 aggregated rows, 4,028,140,687 beacons; Mobile 70.31%, Desktop 27.87%, Tablet 1.82%. Repeat fetch hit BigQuery cache (`bytesProcessed=0`, `bytesBilled=0`); `maximumBytesBilled` guard 20 GiB.
- Actual Cloudflare BEACON family names required three mapping rules beyond the initial table: `Chrome Mobile` on iOS/iPadOS -> `ios_saf` using `OSVERSION`; `Chrome Mobile Webview` on Android -> `android`; `Mobile Safari Webview` on iOS/iPadOS -> `ios_saf` using `OSVERSION`. Global unmapped share dropped from 25.5% to 11.09%; remaining unattributed is `(empty)` 8.64%, Chrome Derivative 0.91%, UCBrowser Mobile 0.63%, Instagram 0.33%, Facebook 0.29%.
- Live hybrid snapshot `52205fb0…` (2026-12-28T09:44:28.423Z): 2,941,580 bytes, 100,267 usage cells, 153 device slices (global + 50 countries), 50 RUM countries, RUM date 2026-12-26. `/api/meta` devices `all`/`mobile`/`desktop`/`tablet`; `/api/usage` CC-BY-SA-4.0 with `sources`, `licenseNotes`, combined attribution and hybrid disclaimer; device feed HTTP 200; `alt-eu` remains `all` only.
- RUM Archive prior-day data for 2026-12-27 was not yet available at 09:29 UTC; the fetch guard failed cleanly without uploading. The 2026-12-29 verification found the 13:17 UTC Cron run failed because the 2026-12-28 partition was still unpublished; cron moved to 18:17 UTC and 2026-12-27 was backfilled (snapshot `fba9fb56…`). See [cloudflare-sync.md](../evidence/cloudflare-sync.md).
