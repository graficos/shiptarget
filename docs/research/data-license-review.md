# Data and third-party license review

Date: 2026-12-27. Scope: data sources and third-party software used by ShipTarget snapshots, feeds, API responses and the deployed Worker bundle. **2026-12-28 legal assessment update:** see [counsel-questions.md](counsel-questions.md) and the section "Legal assessment update (2026-12-28)" below. The internal assessment resolves the licence-conflict, notice and naming questions for the project, keeps caniuse's unnamed mobile-source reliance as a low residual risk, and keeps Statcounter's EU/UK database right on caniuse-derived `all` slices as the material gate for paid feeds. Rights-holder confirmation emails are drafted and not yet sent. Waitlist signup can proceed once the privacy notice is live; paid feeds remain gated on Statcounter confirmation, a clean RUM-only switch, or documented risk acceptance.

This is an engineering compliance review and internal legal analysis record, not a formal opinion from retained external counsel. It records what was checked, what the project currently does, and what remains open before ShipTarget charges for paid feeds.

## Verdict

No source with a non-commercial, no-derivatives or unknown license is used in the active pipeline. The engineering obligations for attribution, license links, change notices and share-alike publication are implemented. The 2026-12-28 legal assessment resolves the conservative copyright/ShareAlike position (CC-BY-SA-3.0/4.0 dual compliance), the notice duties for the hosted Worker and the current nominative name usage. Residual items: Statcounter's EU/UK sui generis database right on caniuse-derived `all` slices (material; written confirmation requested) and caniuse's extrapolated mobile version figures from unnamed sources (lower; written provenance requested). Notice metadata can be polished before paid launch.

Development and the waitlist can continue. Paid launch remains gated as recorded in [counsel-questions.md](counsel-questions.md#gate-before-charging-for-paid-feeds).

## Primary sources checked

| Source                                                  | Version or date               | License evidence                                                                                                                                                                               | Active use                                                                             |
| ------------------------------------------------------- | ----------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| web-features                                            | 3.51.0                        | Package `LICENSE.txt` is Apache-2.0. Repository: https://github.com/web-platform-dx/web-features. No NOTICE file in the package.                                                               | Feature catalog, Baseline status, support versions, moved and split aliases.           |
| MDN browser-compat-data                                 | 8.1.14                        | Package `LICENSE` is CC0-1.0. Repository: https://github.com/mdn/browser-compat-data.                                                                                                          | Browser release dates, engines and compatibility keys.                                 |
| caniuse raw repository                                  | Checked 2026-12-27            | `README.md` states the data is CC-BY-4.0 with attribution to caniuse.com. `LICENSE` is CC-BY-4.0, copyright 2020 Alexis Deveria.                                                               | Reference only. Not ingested directly.                                                 |
| caniuse-lite                                            | 1.0.30001835                  | Package `LICENSE` is CC-BY-4.0. README asks for attribution to caniuse.com.                                                                                                                    | Feature crosswalk and browser usage shares.                                            |
| caniuse usage table                                     | Checked 2026-12-27            | Page states: "Browser usage table, based on data from StatCounter GlobalStats" and "Information for mobile versions is extrapolated from other sources." Page credits StatCounter GlobalStats. | Explains the upstream source of usage shares.                                          |
| Statcounter Global Stats FAQ                            | Checked 2026-12-27            | FAQ states its work is licensed under Creative Commons Attribution-ShareAlike 3.0 Unported and asks users to credit Statcounter with a link.                                                   | Usage data arrives through caniuse/caniuse-lite. No direct Statcounter CSV or API use. |
| baseline-browser-mapping                                | 2.11.46                       | Package `LICENSE.txt` is Apache-2.0. Repository: https://github.com/web-platform-dx/baseline-browser-mapping. No NOTICE file in the package.                                                   | Engine versions for Opera, Opera Mobile, Samsung Internet and Android WebView.         |
| Statcounter direct CSV, Cloudflare Radar, webstatus.dev | Checked earlier on 2026-12-27 | Not cleared for redistribution in paid feeds.                                                                                                                                                  | Not used.                                                                              |

caniuse's about page says its support data is free to use under CC-BY-4.0. HTTP support data is sourced from BCD, which is CC0-1.0. ShipTarget takes support from web-features and BCD, and takes usage shares and crosswalk IDs from caniuse-lite.

## License obligations and how ShipTarget meets them

### web-features and baseline-browser-mapping: Apache-2.0

Apache-2.0 permits commercial use, modification and redistribution. It requires a copy of the license, retention of notices and a statement of changes where required. Some Apache-2.0 works include a NOTICE file. Neither package included one on 2026-12-27.

ShipTarget ships the Apache-2.0 text as the repository `LICENSE`. `THIRD_PARTY_NOTICES.md` records both packages, their copyright holders, source links and the changes ShipTarget makes. `web-features` attribution and source link appear in `/api/meta`, `/api/usage` metadata and feed attribution.

### MDN browser-compat-data: CC0-1.0

CC0-1.0 places no attribution or share-alike conditions on the data. ShipTarget still records the source, version and contributors for provenance.

### caniuse and caniuse-lite: CC-BY-4.0

CC-BY-4.0 permits commercial use and adaptations. It requires attribution to the creator, a link to the license, retention of notices and an indication of changes.

ShipTarget credits `caniuse.com` and links to https://caniuse.com/ and https://creativecommons.org/licenses/by/4.0/ in `/api/meta`, `/api/usage` and `THIRD_PARTY_NOTICES.md`. Feed attribution names caniuse.com and caniuse-lite. The snapshot source record lists the version and package URL.

### Statcounter usage data via caniuse: CC-BY-SA-3.0

Statcounter's FAQ grants use under CC-BY-SA-3.0 and asks for credit with a link. CC-BY-SA-3.0 allows commercial use. It requires attribution to the original work, a link to the license and share-alike treatment of adaptations.

ShipTarget takes the conservative route. The adapted usage dataset is treated as CC-BY-SA-3.0, separate from the Apache-2.0 code and the CC0 data. It is published without authentication at `/api/usage`. That response includes:

- the license name and link (`CC-BY-SA-3.0` and https://creativecommons.org/licenses/by-sa/3.0/),
- attribution to Statcounter Global Stats with https://gs.statcounter.com/ and to caniuse.com with https://caniuse.com/,
- the source package, version and package license,
- a description of the changes: version keys normalized, null and zero shares removed, region files unpacked into compact maps, shares rounded to 5 decimal places, agent names kept as published,
- the snapshot content hash and publish time.

`/api/meta` and feed metadata repeat the attribution and license details. `THIRD_PARTY_NOTICES.md` repeats them for the repository and the bundled Worker.

### Combined work and isolated data

The code is Apache-2.0. Data is not relicensed under Apache-2.0. `/api/usage` publishes the adapted usage dataset under CC-BY-SA-3.0. Customer-uploaded usage data, when that feature exists, must stay tenant-scoped and must not merge into the public adapted dataset.

## Third-party software in the Worker bundle

The Worker build source map for 2026-12-27 contains these packages. `apps/worker/scripts/check-bundle.mjs` fails the build when a bundled package is missing from `THIRD_PARTY_NOTICES.md`.

| Package                   | Version      | License       | Notice requirement                                                                    |
| ------------------------- | ------------ | ------------- | ------------------------------------------------------------------------------------- |
| @graficos/shiptarget-core | 0.1.0        | Apache-2.0    | Project license in `LICENSE`.                                                         |
| @graficos/herald          | 0.1.1        | Apache-2.0    | Project license in `LICENSE`.                                                         |
| baseline-browser-mapping  | 2.11.46      | Apache-2.0    | License text reference, attribution, changes.                                         |
| browserslist              | 4.30.0       | MIT           | Copyright and permission notice.                                                      |
| caniuse-lite              | 1.0.30001835 | CC-BY-4.0     | Attribution and license link. Usage data also carries Statcounter CC-BY-SA-3.0 terms. |
| electron-to-chromium      | 1.5.515      | ISC           | Copyright and permission notice.                                                      |
| feed                      | 6.0.0        | MIT           | Copyright and permission notice.                                                      |
| node-releases             | 2.0.71       | MIT           | Copyright and permission notice.                                                      |
| sax                       | 1.8.1        | BlueOak-1.0.0 | License text or link.                                                                 |
| xml-js                    | 1.6.11       | MIT           | Copyright and permission notice.                                                      |

Full texts and copyright lines for these packages are in [THIRD_PARTY_NOTICES.md](../../THIRD_PARTY_NOTICES.md). The caniuse-lite package inside the bundle is used by Browserslist to resolve queries, including usage-based queries, so its notice and usage attribution apply to the bundle as well as to snapshots.

## Gaps found in this review and fixes applied

1. The usage attribution did not include clickable links for both Statcounter and caniuse.com. The snapshot source metadata now includes https://gs.statcounter.com/ and https://caniuse.com/.
2. The usage modification note only mentioned version keys and zero shares. It now also lists unpacked region maps and rounding, and points to the CC-BY-SA-3.0 dataset at `/api/usage`.
3. web-features and baseline-browser-mapping attribution strings lacked source links. The snapshot metadata now includes their repository URLs.
4. The repository had no third-party notice file for software bundled into the deployed Worker. `THIRD_PARTY_NOTICES.md` now lists the data sources and every bundled package with full MIT, ISC and BlueOak texts and Apache/CC references.
5. The Worker build did not guard against a new bundled dependency arriving without a notice entry. The bundle check now verifies every bundled package name appears in `THIRD_PARTY_NOTICES.md`.
6. README and evidence pages did not point to the full notices. They now link the notices and the review, and state that data values in evidence captures remain under the source data licenses.
7. `docs/evidence` contains derived coverage percentages. It is not relicensed under Apache-2.0. Data values keep the source terms and attribution.

## Open questions for counsel before charging for feeds

A standalone briefing ready to send to counsel is in [counsel-questions.md](counsel-questions.md). The summary is below.

1. **caniuse CC-BY-4.0 versus Statcounter CC-BY-SA-3.0.** caniuse publishes its compiled usage data under CC-BY-4.0, while its usage table credits Statcounter Global Stats under CC-BY-SA-3.0. ShipTarget treats the adapted usage data as CC-BY-SA-3.0 and publishes it at `/api/usage`. Counsel should confirm this is sufficient, whether the stricter share-alike treatment is required, and whether the public `/api/usage` endpoint satisfies the share-alike condition for paid feeds.
2. **Extrapolated mobile figures.** caniuse states that mobile version usage is extrapolated from other unnamed sources. caniuse's CC-BY-4.0 grant is the only express license ShipTarget can point to for those figures. Counsel should assess that reliance. If the risk is unacceptable, remove mobile version usage from snapshots and document the reduced coverage.
3. **Database rights.** CC-BY-SA-3.0 predates the sui generis database right clause in CC-BY-SA-4.0. EU and UK database rights may still need review for commercial use. This is outside the engineering check.
4. **Service deployment notices.** Confirm that including `THIRD_PARTY_NOTICES.md` in the public repository and exposing attribution, license links and source metadata through `/api/meta`, `/api/usage` and feed metadata meets notice requirements for the deployed Worker and published npm packages. The published `@graficos/herald` package bundles no third-party code; its `feed` dependency is installed separately with its own license file.
5. **Trademarks and names.** "Baseline" is a W3C WebDX community term. ShipTarget currently uses the query syntax but no Baseline logos or icons. If the web UI later shows Baseline badges, follow the W3C name and logo usage guidelines. ShipTarget does not use the caniuse name or logo as its own brand.

## Web research findings (2026-12-27)

A follow-up pass checked the primary sources behind the open questions.

1. **caniuse versus Statcounter.** Both licenses permit commercial use. caniuse grants CC-BY-4.0 over its repository data, and its history shows it deliberately moved from CC BY-NC to CC BY 4.0 and removed an extra restriction on competing sites. Its usage table still credits Statcounter and says mobile versions are extrapolated from other sources. No public evidence shows a Statcounter waiver or separate permission that lets caniuse relicense Statcounter-derived usage under CC BY 4.0. Creative Commons says the original license still applies to adaptations and ShareAlike material must stay under the same or a later version of the same license. It also says ShareAlike applies only when modified material is shared publicly, and a collection may carry a separate license while the SA material stays SA. ShipTarget's conservative approach (treat usage as CC-BY-SA-3.0, publish `/api/usage`) complies with the stricter plausible license and gives the same attribution credits required by CC BY 4.0. No public source contradicts it.
2. **Mobile estimates.** caniuse's usage table says mobile version usage is extrapolated from unnamed sources. The caniuse owner said in 2016 that Statcounter lacks individual mobile browser versions and iOS/Android usage comes from another source, and in 2017 said Chrome for Android version usage was not readily available and would be inaccurate. Later issue comments show Chrome for Android figures are treated as the latest version. Public sources do not identify the unnamed sources or their licenses. This item is not cleared by web research. Options: get written confirmation from caniuse, switch usage data to RUM Archive (CC BY-SA 4.0, includes mobile versions and device type), or remove mobile version usage from paid coverage until cleared.
3. **Database rights.** Creative Commons states that CC 4.0 licenses database rights, while CC 3.0 international does not grant them and does not apply its conditions to uses implicating only database rights. DCC notes that use of substantial parts of a pre-4.0 database may infringe EU database rights. EU Directive 96/9/EC protects databases made by EU-resident makers with substantial investment in obtaining, verifying or presenting contents. Statcounter is based in Dublin. Whether its database qualifies is fact-specific under CJEU case law. RUM Archive data is CC BY-SA 4.0 and explicitly covers database rights.
4. **Notice duties.** The OSI FAQ says invoking software on a server through network API calls is not distribution. Apache-2.0, MIT, ISC and BlueOak duties attach to copies (repo, npm packages, client bundles), not pure SaaS API invocation. Our public repo has `LICENSE` and `THIRD_PARTY_NOTICES.md`; the Worker build check enforces coverage of bundled packages. Creative Commons says attribution may be satisfied by linking to where attribution information lives; `/api/meta`, `/api/usage` and feeds do that. Future browser-delivered UI code and future published core/CLI npm packages must ship notices. The published `@graficos/herald` package bundles no third-party code.
5. **Names and Baseline.** Baseline name and logos are Google-owned trademarks used under the W3C WebDX guidelines. The name may be used to refer to Baseline as a concept; logos are CC BY-ND 4.0 and may show feature status only with the correct `baseline` value, with no modification, combination or implied endorsement. ShipTarget uses no Baseline logos today. caniuse and Browserslist references are nominative attribution/query terms with no logos. Browser logos from browser-logos identify browsers in feature support tables; the logos and names remain trademarks of their owners, and the legal and data notes page (`/legal#legal-logos`) and `THIRD_PARTY_NOTICES.md` state that use is for identification only with no affiliation, sponsorship or endorsement. A final ShipTarget trademark search remains separate.

RUM Archive is a clean technical alternative for usage data: Akamai mPulse (about 200 million page loads/day since 2022-09-01) and Cloudflare BEACON (about 4.5 billion page loads/day since 2026-09-20) publish CC BY-SA 4.0 datasets with device type, browser family and version, OS and country in public BigQuery tables. Caveats: sampled large-site traffic, not a global census; BigQuery query costs; new importer work. Sources: https://rumarchive.com/datasets and https://rumarchive.com/docs/tables.

Decision: a waitlist fake-door page can proceed now. Paid usage-based feeds need either a written answer from caniuse on the mobile estimates plus counsel advice on database rights, or a switch to a clean CC BY-SA 4.0 usage source such as RUM Archive.

## Founder direction (2026-12-27)

- **caniuse mobile estimates:** rely on caniuse's CC BY 4.0 licence with attribution, licence notices and a data disclaimer. A disclaimer does not replace a missing upstream licence; it records ShipTarget's reliance and limits its own promises. The unnamed-source risk stays on record as an accepted business risk unless caniuse or counsel resolves it.
- **RUM Archive:** use RUM Archive data under CC BY-SA 4.0. Keep the obligations: credit RUM Archive and the data provider (Akamai mPulse and/or Cloudflare BEACON), link the licence, state changes, publish the adapted usage dataset under CC BY-SA 4.0. RUM Archive covers database rights and has device type and mobile browser versions. Replacing caniuse usage with RUM Archive removes the mobile-estimate and Statcounter database-right issues from snapshot data; if both sources are kept, credit both and release the combined adapted dataset under CC BY-SA 4.0 (a later version of BY-SA is permitted for 3.0 adaptations). caniuse-lite stays in the Worker bundle through Browserslist, so its notice remains required. Sampling bias and BigQuery access/cost still need evaluation.
- **Data disclaimer draft:** "Browser share and version data are estimates, not measurements of your own visitors. Usage data comes from caniuse.com under CC BY 4.0 and, where stated, from RUM Archive under CC BY-SA 4.0. caniuse states that its usage figures are based on Statcounter GlobalStats and that mobile version figures are extrapolated from other sources. The adapted usage dataset, attribution and change notes are published at /api/usage; source versions and licences are listed at /api/meta. Coverage percentages are estimates and may be wrong or incomplete."

## Hybrid usage plan (2026-12-27)

Founder direction: use a hybrid of caniuse-lite usage and RUM Archive under CC-BY-SA 4.0 rather than
replacing caniuse usage. The implementation plan is in [hybrid-usage-plan.md](hybrid-usage-plan.md).

- `all` slices stay caniuse-lite; `mobile`, `desktop` and `tablet` slices come from RUM Archive
  (Cloudflare BEACON first) for `global` and the top RUM countries. No slice mixes sources and the
  sources are never added together.
- The combined adapted usage dataset is published at `/api/usage` under CC-BY-SA-4.0 with credit to
  Statcounter Global Stats, caniuse.com, RUM Archive and Cloudflare RUM / Cloudflare BEACON.
- CC's compatible-licenses page allows adaptations of BY-SA 3.0 material under a later BY-SA version
  (4.0), and CC's ShareAlike compatibility guide notes both licences apply with reusers complying
  with both to the extent they differ. CC-BY material can be included in a BY-SA 4.0 adaptation with
  attribution. RUM Archive is already CC-BY-SA-4.0 and explicitly licenses database rights.
- Residual risk: CC-BY-SA-3.0 does not grant Statcounter's EU/UK sui generis database rights, and
  combining data does not add that grant. The hybrid removes this from the RUM-only device slices and
  keeps it on the caniuse-derived `all` slices. Only replacing caniuse usage removes it fully. This
  remains the accepted residual risk for counsel review before charging.
- RUM Archive asks users to link back to https://rumarchive.com/. Credit RUM Archive and the provider
  (Cloudflare RUM / Cloudflare BEACON), link CC-BY-SA-4.0, state changes, and publish the adapted
  dataset.
- BigQuery sandbox needs no credit card and includes 1 TiB of queries per month; a single-day query
  on the `DATE` partition over six columns should be well inside that. No new npm dependency is
  planned (BigQuery REST with a service-account JWT from `node:crypto`, or a console export).

### Implementation status (2026-12-28)

The hybrid is implemented and live. First hybrid snapshot `52205fb0…` (2026-12-28T09:44:28.423Z) uses RUM Archive Cloudflare BEACON data for 2026-12-26 for `mobile`/`desktop`/`tablet` slices in `global` + top 50 RUM countries (153 device slices, 2,941,580 bytes) while `all` remains caniuse-lite. `/api/usage` publishes the combined adapted dataset under CC-BY-SA-4.0 with attribution to Statcounter Global Stats, caniuse.com, RUM Archive (link back) and Cloudflare RUM / Cloudflare BEACON, both source-licence notes and the hybrid disclaimer; `/api/meta`, README and feeds carry the matching notices/attribution. `THIRD_PARTY_NOTICES.md` has the RUM Archive row. Evidence: `docs/evidence/hybrid-usage.md`.

The residual risks are unchanged: the Statcounter EU/UK database-right question applies only to the caniuse-derived `all` slices, and caniuse's extrapolated mobile estimates remain in `all` under the accepted reliance on caniuse CC-BY-4.0. RUM-only device slices use real mobile UA versions and avoid both questions. Counsel review of this implementation, the final notices/disclaimer and CC-BY-SA-4.0 share-alike plan is still required before charging for paid feeds.

## Legal assessment update (2026-12-28)

Full assessment: [counsel-questions.md](counsel-questions.md). Key findings:

- **Q1 caniuse vs Statcounter:** conservative dual compliance is correct. Publish the adapted usage dataset under CC-BY-SA-4.0 with CC-BY-SA-3.0 terms applying to the caniuse/Statcounter-derived `all` slices; attribution, licence links, change notes and public `/api/usage` satisfy the copyright/ShareAlike obligations. Commercial paid feeds are allowed; paid terms must not restrict recipients' CC rights or apply DRM to the data.
- **Q2 mobile estimates:** caniuse's CC-BY-4.0 grant, factual/estimative nature and warranty disclaimer keep practical risk low, but the unnamed sources are not cleared by public research. RUM-only device slices avoid them; `all` retains them. Ask caniuse (drafted email); otherwise accept documented low risk or use RUM-derived usage for paid data. Data-quality caveat: caniuse shows Chrome for Android as latest version only.
- **Q3 EU/UK database rights:** CC-BY-SA-3.0 Unported does not expressly license sui generis database rights; caniuse's CC-BY-4.0 cannot grant Statcounter's SGDR; publishing under CC-BY-SA-4.0 does not cure it. Statcounter is Irish with a large daily Global Stats database; EU database right is at least arguable/likely if litigated, and ShipTarget's derived 240-region usage is potentially substantial extraction/re-utilisation under CJEU C-203/02 and C-304/07. Statcounter's FAQ "welcome to use any information ... credit us" gives an implied-licence/direct-permission argument, but not certainty. UK post-2021 database-right qualification is lower for an Irish maker, but pre-2021 rights/copyright remain; EU is the main exposure. Request written confirmation covering database rights or CC-BY-SA-4.0 permission from `globalstats@statcounter.com`; otherwise use RUM Archive only for paid usage or record an explicit founder risk acceptance.
- **Q4 notices:** current repo/npm/bundle notices are sufficient in substance; polish before paid launch: copyright notices (caniuse "Copyright (C) 2020 Alexis Deveria", Statcounter ©), source-level attribution per portion (currently hybrid caniuse source repeats combined four-credit attribution), feed licence statement naming CC-BY-SA-4.0/3.0 for usage-derived values and linking `/api/usage`, source material/title links, disclaimer link in feeds, and legal/terms data carve-out. Future browser bundles/core/CLI packages must include LICENSE + THIRD_PARTY_NOTICES.
- **Q5 names/Baseline:** current nominative text use and non-affiliation copy comply; no third-party logos. If Baseline logos are added, follow W3C WebDX/CC BY-ND 4.0 rules strictly. Formal "ShipTarget" trademark search remains open before public announcement/paid launch.
- **Waitlist/fake door:** can proceed with GDPR Art 13 privacy notice, consent + double opt-in, clear waitlist copy, no payment flow or misleading price/scarcity, no non-essential cookies without consent (LSSI art 22.2/AEPD guide), processor DPAs/transfers (Cloudflare DPA + DPF; email provider). Paid terms/consumer withdrawal/VAT/MoR needed before accepting payment.

## Baseline name and logos: commercial use

ShipTarget is not affiliated with, sponsored by or endorsed by Google, W3C or the WebDX Community Group.

- The Baseline name and logos are trademarks owned by Google, published with W3C WebDX guidelines.
- The word Baseline may be used commercially to describe the Baseline concept and a feature's Baseline status, including in commercial sites, products, docs and presentations. Do not use it as ShipTarget's product or company name, do not combine it with ShipTarget marks, and do not imply Google or W3C sponsorship, affiliation or endorsement. Do not alter, hyphenate or abbreviate the mark.
- Logos are CC BY-ND 4.0: commercial use allowed, no derivatives. Use official unmodified assets and colors. Widely Available logo only for `baseline: "high"`, Newly Available only for `"low"`, Limited Availability for `false`. Do not use them as ShipTarget's logo or app icon, combine them confusingly with ShipTarget marks, or imply endorsement. Product UI badges that show feature status are within the intended use when these rules are met.
- The guidelines list `wp-baseline-logo-questions@google.com` for licensing and trademark questions. "ShipTarget" still needs its own trademark search.

## Sources

- web-features repository and package `LICENSE.txt`: https://github.com/web-platform-dx/web-features
- MDN browser-compat-data repository and package `LICENSE`: https://github.com/mdn/browser-compat-data
- caniuse raw data and license: https://github.com/Fyrd/caniuse
- caniuse-lite package and license: https://github.com/browserslist/caniuse-lite
- caniuse usage table: https://caniuse.com/usage-table
- caniuse about page: https://caniuse.com/ciu/about
- Statcounter Global Stats FAQ: https://gs.statcounter.com/faq
- CC BY-SA 3.0: https://creativecommons.org/licenses/by-sa/3.0/
- CC BY 4.0: https://creativecommons.org/licenses/by/4.0/
- baseline-browser-mapping: https://github.com/web-platform-dx/baseline-browser-mapping
- Apache License 2.0: https://www.apache.org/licenses/LICENSE-2.0
- Blue Oak Model License 1.0.0: https://blueoakcouncil.org/license/1.0.0
- caniuse README, LICENSE, issues #960, #1676, #2413, #3518, #6727 and PR #2540: https://github.com/Fyrd/caniuse ; https://github.com/Fyrd/caniuse/issues/960 ; https://github.com/Fyrd/caniuse/issues/1676 ; https://github.com/Fyrd/caniuse/issues/2413 ; https://github.com/Fyrd/caniuse/issues/3518 ; https://github.com/Fyrd/caniuse/issues/6727 ; https://github.com/Fyrd/caniuse/pull/2540
- caniuse-lite issue #40: https://github.com/browserslist/caniuse-lite/issues/40
- Statcounter Global Stats FAQ and about: https://gs.statcounter.com/faq ; https://gs.statcounter.com/about ; contact address: https://statcounter.com/about/contact
- Creative Commons FAQ: https://creativecommons.org/faq/ ; Data wiki: https://wiki.creativecommons.org/wiki/Data ; License Versions: https://wiki.creativecommons.org/wiki/License_Versions ; CC 4.0 changes: https://creativecommons.org/version4 ; CC BY-SA 4.0 legal code: https://creativecommons.org/licenses/by-sa/4.0/legalcode
- DCC data licensing guidance: https://www.dcc.ac.uk/guidance/how-guides/license-research-data
- EU Database Directive 96/9/EC: https://eur-lex.europa.eu/eli/dir/1996/9/2019-06-06 ; summary: https://eur-lex.europa.eu/EN/legal-content/summary/legal-protection-databases.html
- Database rights and CJEU BHB v William Hill summary: https://www.pinsentmasons.com/en-gb/out-law/guides/database-rights-the-basics
- Open Source Initiative FAQ (distribution / network use): https://opensource.org/faq
- Apache License 2.0 and applying it: https://www.apache.org/licenses/LICENSE-2.0 ; https://apache.org/legal/apply-license.html ; https://www.apache.org/foundation/license-faq
- W3C WebDX Baseline name and logo usage guidelines: https://web-platform-dx.github.io/name-and-logo-usage-guidelines/
- Browserslist LICENSE: https://github.com/browserslist/browserslist/blob/main/LICENSE
- RUM Archive datasets, tables, tips and contribute: https://rumarchive.com/datasets ; https://rumarchive.com/docs/tables ; https://rumarchive.com/docs/tips ; https://rumarchive.com/contribute ; https://github.com/rum-archive/rum-archive
- Creative Commons compatible licenses (BY-SA 3.0 adaptations may use a later BY-SA version): https://creativecommons.org/share-your-work/licensing-considerations/compatible-licenses/
- Creative Commons ShareAlike compatibility wiki: https://wiki.creativecommons.org/wiki/ShareAlike_compatibility
- BigQuery sandbox and free tier: https://docs.cloud.google.com/bigquery/docs/sandbox ; https://cloud.google.com/bigquery/pricing#free-tier
- Hybrid usage plan: [hybrid-usage-plan.md](hybrid-usage-plan.md)
