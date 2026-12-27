# Data and third-party license review

Date: 2026-12-27. Scope: data sources and third-party software used by ShipTarget snapshots, feeds, API responses and the deployed Worker bundle.

This is an engineering compliance review, not legal advice. It records what was checked, what the project currently does, and what counsel must confirm before ShipTarget charges for paid feeds.

## Verdict

No source with a non-commercial, no-derivatives or unknown license is used in the active pipeline. The engineering obligations for attribution, license links, change notices and share-alike publication are implemented. Two questions remain for counsel: the exact license boundary between caniuse's CC-BY-4.0 compilation and Statcounter's CC-BY-SA-3.0 usage data, and caniuse's extrapolated mobile version figures.

Development can continue. Paid launch requires counsel sign-off on the open questions below.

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
