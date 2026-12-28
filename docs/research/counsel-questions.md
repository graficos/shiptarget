# Questions for counsel: data licensing before paid feeds

Status: open. Date: 2026-12-27 (hybrid implementation update 2026-12-28).

This is a briefing for legal counsel. It is not legal advice. The engineering record is in [data-license-review.md](data-license-review.md) and the notices are in [THIRD_PARTY_NOTICES.md](../../THIRD_PARTY_NOTICES.md).

Public web research on 2026-12-27 settled Questions 1, 4 and 5 for engineering purposes, narrowed Question 3, and left Question 2 open. See "Web research findings" in [data-license-review.md](data-license-review.md#web-research-findings-2026-12-27). The remaining blocking items for paid feeds are the unnamed sources behind caniuse's mobile version estimates and the EU database-right question for pre-4.0 CC licenses. RUM Archive (CC BY-SA 4.0) is a clean-license alternative usage source.

## Context for counsel

ShipTarget is an open-source browser compatibility engine with a planned paid hosted feed service. The code is Apache-2.0. Feeds report when web features become safe to ship for a chosen browser target. Some feed values depend on browser usage shares.

Current data sources:

- web-features 3.51.0: Apache-2.0.
- MDN browser-compat-data 8.1.14: CC0-1.0.
- caniuse-lite 1.0.30001835: CC-BY-4.0. Its usage values are the subject of this brief.
- RUM Archive (Cloudflare BEACON): CC-BY-SA-4.0, used for `mobile`/`desktop`/`tablet` slices from 2026-12-28 (first data date 2026-12-26).
- baseline-browser-mapping 2.11.46: Apache-2.0.

**Update 2026-12-27 — planned hybrid; implemented and live 2026-12-28.** The founder chose to keep
caniuse-lite usage for `all` slices and add RUM Archive usage (Cloudflare BEACON, CC-BY-SA-4.0) for
`mobile`, `desktop` and `tablet` slices, published together under CC-BY-SA-4.0 with all
attributions. See [hybrid-usage-plan.md](hybrid-usage-plan.md) and `docs/evidence/hybrid-usage.md`.
CC's compatible-licenses page allows BY-SA 3.0 adaptations under a later BY-SA version (4.0), and
both source licences apply to their portions. The device slices do not use caniuse's extrapolated
mobile figures; `all` keeps them. The Statcounter EU/UK database-right question (Question 3) still
applies to the caniuse-derived `all` slices; it does not apply to the RUM-only device slices. The
live `/api/usage` publishes the combined adapted dataset under CC-BY-SA-4.0 with attribution to
Statcounter Global Stats, caniuse.com, RUM Archive (link back) and Cloudflare RUM / Cloudflare
BEACON, both source-licence notes, change notes and the hybrid disclaimer. Please review the hybrid
attribution, share-alike and disclaimer plan.

caniuse's usage table says: "Browser usage table, based on data from StatCounter GlobalStats" and "Information for mobile versions is extrapolated from other sources." caniuse publishes its repository data under CC-BY-4.0 with attribution to caniuse.com. Statcounter's FAQ says its Global Stats work is licensed under Creative Commons Attribution-ShareAlike 3.0 Unported and asks users to credit Statcounter with a link. ShipTarget does not download Statcounter data directly. It receives usage shares through caniuse-lite.

What ShipTarget does today:

- Publishes the combined adapted usage dataset under CC-BY-SA-4.0 (with CC-BY-SA-3.0 terms on the caniuse-derived `all` portion and CC-BY-SA-4.0 terms on the RUM Archive device slices and combined dataset) without authentication at `https://shiptarget.graficos.net/api/usage`.
- Includes the license name and URL, combined attribution to Statcounter Global Stats, caniuse.com, RUM Archive and Cloudflare RUM / Cloudflare BEACON with links, all usage sources with versions, `licenseNotes`, change notes, data disclaimer and the snapshot hash in that response.
- Includes attribution and license details in `/api/meta` and in feed metadata for RSS, Atom and JSON feed requests.
- Keeps usage data separate from Apache-2.0 code and CC0 data. Customer-uploaded usage data, when added later, would stay tenant-scoped and would not merge into the public adapted dataset.
- Ships `THIRD_PARTY_NOTICES.md` in the public repository. The deployed Worker bundles several third-party npm packages, including caniuse-lite and Browserslist.
- Does not use non-commercial, no-derivatives or unknown-license data. Direct Statcounter downloads, Cloudflare Radar and webstatus.dev are not used.

## Questions

### 1. caniuse CC-BY-4.0 versus Statcounter CC-BY-SA-3.0

caniuse labels its compiled data CC-BY-4.0, while its usage table credits Statcounter Global Stats under CC-BY-SA-3.0. ShipTarget applies CC-BY-SA-3.0 to the adapted usage dataset.

Please advise:

1. Does caniuse's CC-BY-4.0 grant allow ShipTarget to use the usage shares in paid feeds without Statcounter share-alike conditions, or does Statcounter's CC-BY-SA-3.0 apply to adapted usage data?
2. Assuming CC-BY-SA-3.0 applies, does publishing `/api/usage` publicly under CC-BY-SA-3.0 with attribution, license links, source details and a change list satisfy share-alike for paid feeds that use the data?
3. Can the paid feed service and code remain under their current licenses while the adapted usage dataset stays public under CC-BY-SA-3.0, or does share-alike reach other outputs such as coverage percentages, scores or reports?
4. Are the current attribution placement and wording in `/api/usage`, `/api/meta` and RSS, Atom and JSON feeds sufficient? If not, what exact notice or link placement do you require?

### 2. Extrapolated mobile version figures

caniuse says mobile version information is extrapolated from other sources and does not name those sources for individual figures. caniuse's CC-BY-4.0 notice is the only express license ShipTarget can point to for those figures.

Please advise:

1. Is reliance on caniuse's CC-BY-4.0 grant sufficient for the extrapolated mobile version figures in commercial feeds?
2. If not, should ShipTarget remove mobile version usage rows, exclude mobile usage from coverage calculations, seek a direct license, or take another step?
3. Does the answer change if the figures are used only to compute aggregate coverage percentages rather than shown as raw usage shares?

### 3. Database rights and other jurisdiction issues

CC-BY-SA-3.0 does not contain the sui generis database right clause added in CC-BY-SA-4.0. ShipTarget extracts, normalizes and republishes multi-region usage data by browser and version.

Please advise:

1. Do EU, UK or other database rights apply to the usage dataset, and do they impose extra obligations on ShipTarget or its customers?
2. Does the public `/api/usage` dataset meet those obligations for paid feeds and for customers who download the dataset?
3. Are there any restrictions on paid feeds that combine this usage data with customer-provided analytics data?

### 4. Notice duties for the Worker bundle and future npm packages

The deployed Worker bundles third-party packages with MIT, ISC, BlueOak-1.0.0, Apache-2.0, CC-BY-4.0 and CC-BY-SA-3.0 terms. `THIRD_PARTY_NOTICES.md` lists the packages and includes the required MIT, ISC and BlueOak texts, plus Apache and Creative Commons references. The build fails if a bundled package is missing from that file. Attribution, source metadata and license links are also returned by the API and feeds.

Please advise:

1. Is a public repository notice file plus API and feed attribution sufficient for software and data notices when the Worker runs as a network service? Do the license texts need to be reachable from the service itself, such as a `/licenses` endpoint or linked page?
2. The published `@graficos/herald@0.1.1` npm package bundles no third-party code. Its `feed` dependency is installed separately with its own license file. Is that sufficient, or should the package include its own third-party notices file?
3. When `@graficos/shiptarget-core` and the CLI are published later, must they include `THIRD_PARTY_NOTICES.md`, Apache-2.0 NOTICE material, or any other files?

### 5. Names, marks and Baseline usage

ShipTarget uses the query terms of Browserslist and Baseline in its API and documentation. It does not use caniuse's name or logo as its brand. It does not show Baseline logos or icons today. "ShipTarget" is a working product name for a future trademark search.

Please advise:

1. Are the references to caniuse, Browserslist and Baseline in attribution and query names acceptable?
2. If the web UI later shows Baseline badges or icons, what W3C WebDX name and logo usage requirements apply?
3. Are there other naming or branding constraints ShipTarget should know before launch?

## Decisions requested

We need written guidance on Questions 1 and 2 before charging for any paid feed that uses caniuse usage data. Questions 3 to 5 should be resolved before public launch or before adding UI badges and new packages.
