# Legal questions and assessment: data licensing before paid feeds

Status: legal assessment completed 2026-12-28 (internal project analysis, not a formal opinion from retained external counsel). Rights-holder confirmation emails are drafted and not yet sent. **Waitlist signup may proceed once the privacy notice is live; paid feeds that include caniuse-derived `all` usage remain gated on the Statcounter database-right question and the caniuse mobile-provenance question (or a clean RUM Archive-only switch / documented risk acceptance).**

This document records the engineering and legal analysis for ShipTarget. The engineering record is in [data-license-review.md](data-license-review.md), the notices are in [THIRD_PARTY_NOTICES.md](../../THIRD_PARTY_NOTICES.md), and the original web-research log is in the Obsidian note `ShipTarget — Legal research (data licenses)`. Primary sources checked on 2026-12-28 are listed at the end.

## Context

ShipTarget is an open-source browser compatibility engine with a planned paid hosted feed service. The code is Apache-2.0. Feeds report when web features become safe to ship for a chosen browser target. Some feed values depend on browser usage shares.

Current data sources:

- web-features 3.51.0: Apache-2.0.
- MDN browser-compat-data 8.1.14: CC0-1.0.
- caniuse-lite 1.0.30001835: CC-BY-4.0. Its usage values are the subject of this brief.
- RUM Archive (Cloudflare BEACON): CC-BY-SA-4.0, used for `mobile`/`desktop`/`tablet` slices from 2026-12-28 (first data date 2026-12-26).
- baseline-browser-mapping 2.11.46: Apache-2.0.

The hybrid is implemented and live. caniuse-lite usage remains for `all` slices; RUM Archive usage supplies `mobile`, `desktop` and `tablet` slices for `global` + the top 50 RUM countries, published together under CC-BY-SA-4.0 with all attributions. See [hybrid-usage-plan.md](hybrid-usage-plan.md) and `docs/evidence/hybrid-usage.md`. The device slices do not use caniuse's extrapolated mobile figures; `all` keeps them. The Statcounter EU/UK database-right question applies to the caniuse-derived `all` slices; it does not apply to the RUM-only device slices. `/api/usage` publishes the combined adapted dataset under CC-BY-SA-4.0 with attribution to Statcounter Global Stats, caniuse.com, RUM Archive (link back) and Cloudflare RUM / Cloudflare BEACON, both source-licence notes, change notes and the hybrid disclaimer.

caniuse's usage table says: "Browser usage table, based on data from StatCounter GlobalStats" and "Information for mobile versions is extrapolated from other sources." caniuse publishes its repository data under CC-BY-4.0 with attribution to caniuse.com. Statcounter's FAQ says its Global Stats work is licensed under Creative Commons Attribution-ShareAlike 3.0 Unported and asks users to credit Statcounter with a link. ShipTarget does not download Statcounter data directly; it receives usage shares through caniuse-lite.

What ShipTarget does today:

- Publishes the combined adapted usage dataset under CC-BY-SA-4.0 (with CC-BY-SA-3.0 terms on the caniuse-derived `all` portion and CC-BY-SA-4.0 terms on the RUM Archive device slices and combined dataset) without authentication at `https://shiptarget.graficos.net/api/usage`.
- Includes the license name and URL, combined attribution to Statcounter Global Stats, caniuse.com, RUM Archive and Cloudflare RUM / Cloudflare BEACON with links, all usage sources with versions, `licenseNotes`, change notes, data disclaimer and snapshot hash.
- Includes attribution and license details in `/api/meta` and in feed metadata for RSS, Atom and JSON feed requests.
- Keeps usage data separate from Apache-2.0 code and CC0 data. Customer-uploaded usage data, when added later, must stay tenant-scoped and must not merge into the public adapted dataset.
- Ships `THIRD_PARTY_NOTICES.md` in the public repository. The deployed Worker bundles third-party npm packages; the Worker build fails if a bundled package is missing from that file.
- Does not use non-commercial, no-derivatives or unknown-license data. Direct Statcounter downloads, Cloudflare Radar and webstatus.dev are not used.

## Assessment of the original questions

### 1. caniuse CC-BY-4.0 versus Statcounter CC-BY-SA-3.0

**Assessment: resolved for the copyright/ShareAlike layer by conservative dual compliance; not a separate blocker, but it does not resolve Statcounter's database right (question 3).**

- caniuse grants CC-BY-4.0 over its repository data and asks for attribution to caniuse.com. Statcounter's Global Stats FAQ/About license its work under CC-BY-SA-3.0 Unported and ask users to credit Statcounter with a link.
- No public evidence shows a Statcounter waiver or separate permission allowing caniuse to relicense Statcounter-derived usage under CC-BY-4.0 alone. caniuse's usage table still credits Statcounter and gives no waiver.
- Applying CC-BY-SA-3.0 to the caniuse/Statcounter-derived usage portions, crediting Statcounter and caniuse, linking the licences, stating changes and publishing the adapted dataset publicly under CC-BY-SA-4.0 (a later version permitted by BY-SA 3.0) complies with the stricter plausible licence and also satisfies CC-BY-4.0's attribution/licence-link conditions if only caniuse's 4.0 grant applies. CC's Compatible Licenses page allows contributions to adaptations of BY-SA 3.0 material under a later BY-SA version; both licences apply to their portions.
- Both licences allow commercial use. Paid feeds are permitted, and public `/api/usage` under CC-BY-SA-4.0 with the source terms satisfies ShareAlike for the adapted dataset. Code and non-usage data can keep Apache-2.0/CC0/other licences; a collection can combine separately licensed portions. Paid terms must not restrict recipients' CC rights or apply effective technological measures (DRM) to the data. API keys/rate limits may govern service access/abuse but not the licensed data rights.
- Still open: Statcounter's EU/UK sui generis database right (question 3) and the unnamed mobile-version sources (question 2).

### 2. Extrapolated mobile version figures

**Assessment: not cleared by public sources; low practical legal risk, not zero. Ask caniuse; treat as documented low risk or use RUM for mobile/paid usage.**

- caniuse's usage table says mobile version information is "extrapolated from other sources" and names none. caniuse owner comments in issues #2413 (2016) and #3518 (2017, with comments through 2026) confirm that Statcounter does not provide individual mobile browser versions and that iOS/Android version data comes from another unnamed source; Chrome for Android is represented only as the latest version in current caniuse data. Issue #6727 proposes RUM Archive as a better mobile-version source.
- caniuse's CC-BY-4.0 LICENSE/README is the only express licence for the extrapolated figures. No public caniuse document names the "other sources" or their licences. CC licenses do not warrant third-party rights and disclaim warranties; a disclaimer documents reliance but does not grant upstream rights.
- The figures are factual estimates rather than creative content; no upstream claimant is identified. That makes the risk speculative and lower than the Statcounter database-right issue, but cannot formally clear it. RUM-only device slices already avoid caniuse mobile figures; `all` retains them.
- Requested from caniuse: name the mobile-version sources and confirm whether caniuse has permission to license them under CC-BY-4.0. If no answer before paid launch: document acceptance of low risk for `all` with current notices/disclaimer, or use RUM Archive-derived usage only for paid data. Independently, Chrome for Android latest-version-only is a product accuracy caveat already covered by the "estimates may be wrong or incomplete" disclaimer.

### 3. Database rights and other jurisdiction issues

**Assessment: material residual risk for caniuse-derived `all` slices; not cleared by public sources. Written confirmation from Statcounter or removing caniuse usage from paid data is the clean cure.**

- EU Directive 96/9/EC Art 7(1) protects a database whose maker made a qualitatively/quantitatively substantial investment in obtaining, verifying or presenting its contents, against extraction/re-utilisation of all or a substantial part. Art 7(3) allows contractual licences; Art 11 limits protection to EEA makers/rightholders. Statcounter is based in Dublin.
- CJEU C-203/02 (BHB v William Hill, 2004) says "obtaining" covers resources used to seek out existing independent materials and collect them, not creating the materials, but collection, systematic arrangement, accessibility and verification throughout operation can require substantial independent investment; extraction/re-utilisation do not require direct access and consent to consultation does not exhaust the right. C-304/07 (Directmedia, 2008) says transferring data after consultation/assessment is extraction if a substantial part (or repeated/systematic insubstantial parts) is transferred, even if rearranged. C-762/19 (CV-Online, 2021) and C-202/12 (Innoweb, 2013) confirm online extraction/re-utilisation can infringe where it risks the maker's investment.
- Statcounter's Global Stats is a systematic collection of browser/version/region shares backed by a large page-view database (3B+ page views/month, 1M+ sites, bot exclusion, QA, 45-day revision, daily publication). Its investment in obtaining/verifying/presenting likely makes EU database right at least arguable/likely if litigated. ShipTarget extracts and republishes 240-region commercial usage shares through caniuse, normalized/rounded in a new public dataset; if the database right subsists, that is likely extraction/re-utilisation of a substantial part even though derived and rearranged.
- CC-BY-SA 3.0 Unported does not expressly license sui generis database rights; CC's Data FAQ says a licensee may need separate permission and that an implied licence is arguable in some jurisdictions. Applying CC-BY-SA 3.0 to the caniuse portion and publishing the combined dataset under CC-BY-SA 4.0 satisfies copyright/attribution/ShareAlike but does not grant Statcounter's separate SGDR. caniuse's CC-BY 4.0 cannot license rights caniuse does not hold. RUM Archive's CC-BY-SA-4.0 licence covers SGDR for RUM data, not Statcounter's data.
- Mitigating facts: Statcounter's FAQ says "we license our work under a Creative Commons Attribution-Share Alike 3.0 Unported License. This means that you are welcome to use any information provided by Statcounter Global Stats, but please ensure that you credit us (with a link) anywhere you use your stats/data/graphs." One can argue this is a direct permission/implied licence covering use with attribution; Statcounter has not shown enforcement appetite; caniuse has credited Statcounter for years; ShipTarget attributes publicly, publishes CC-BY-SA 4.0 and does not scrape Statcounter. These reduce practical risk but do not give a guaranteed legal answer. Statcounter's main StatCounter.com terms reserve ownership of "databases", but those are the service account terms; the Global Stats pages make a specific public CC grant. Clarify in writing.
- UK: GOV.UK guidance and amended Copyright and Rights in Databases Regulations 1997 reg 18 limit UK database right for databases created on/after 1 Jan 2021 to UK citizens/residents/businesses; pre-2021 UK/EEA rights continue under the Withdrawal Agreement. Statcounter is Irish, so EU database right is the primary exposure; UK database right for post-2020 updates by a non-UK maker is doubtful/lower, though pre-2021 rights and UK copyright in original selection/arrangement remain possible issues. Do not rely on UK being different.
- What resolves it: (i) Statcounter's written confirmation that its CC-BY-SA 3.0 public grant covers downstream commercial use/adaptation via caniuse and that it does not assert a separate EU/UK database right (or grants CC-BY-SA 4.0, which includes SGDR); or (ii) stop using caniuse usage in paid feeds and use RUM Archive-derived usage only (clean CC-BY-SA 4.0, SGDR expressly covered); or (iii) direct Statcounter licence; or (iv) an explicit documented founder risk acceptance, which is a business decision rather than legal clearance. Send the drafted email to `globalstats@statcounter.com`.

### 4. Notice duties for the Worker bundle and future npm packages

**Assessment: sufficient in substance today; polish before paid launch and include notices in future distributed packages/browser bundles.**

- OSI FAQ: invoking software on a server through network API calls is not distribution. Apache-2.0, MIT, ISC and BlueOak duties attach to copies (repo, npm packages, client bundles), not pure SaaS API invocation. The public repo has `LICENSE` and `THIRD_PARTY_NOTICES.md`; the Worker build check fails if a bundled package lacks a notice entry. `@graficos/herald` bundles no third-party code; its `feed` dependency is installed separately with its own licence.
- Creative Commons says attribution may be satisfied by linking to where attribution information lives; `/api/meta`, `/api/usage` and feeds do that. `/api/usage` publishes the adapted dataset under CC-BY-SA-4.0 with licence URL, attribution links, source versions, modifications, disclaimer and snapshot hash; `/api/meta` lists all sources.
- Polish before paid launch: include copyright notices supplied by sources (for example caniuse's "Copyright (C) 2020 Alexis Deveria" and "Statcounter Global Stats © StatCounter"), make source-level `usageAttribution` per-portion instead of repeating the combined four credits on the caniuse source, state in feed metadata that usage-derived values are CC-BY-SA-4.0 (3.0 fallback on caniuse-only snapshots) and link `/api/usage`, add source material/title links (usage table, Statcounter, RUM Archive datasets), and include the disclaimer notice/link in feeds and notices.
- Before paid launch: add terms with a CC-data carve-out (no restriction on redistribution/adaptation, no DRM; API keys/rate limits service-only), warranty/liability/consumer wording, privacy notice, and consumer/withdrawal/VAT plan. When `packages/core`, CLI, or browser-delivered UI code ship, include `LICENSE` and `THIRD_PARTY_NOTICES.md` (and required texts) in those artifacts; render the live disclaimer from the API and keep the Independence statement in the footer.

### 5. Names, marks and Baseline usage

**Assessment: current nominative use is compliant; browser favicons only; no Baseline logos; formal ShipTarget trademark search still open.**

- W3C WebDX Name and Logo Usage Guidelines: Baseline Trademarks are trademarks of Google licensed for third-party use; do not use/register confusingly as to Google sponsorship/affiliation/endorsement; do not combine with other trademarks/terms/source identifiers; do not modify, distort, hyphenate or abbreviate the Baseline name or alter logos. The name should be used when talking about Baseline as a concept. Logos are CC BY-ND 4.0: Widely Available logo only for `baseline: "high"`, Newly Available only for `"low"`, Limited Availability for `false` (or not available in core browsers). Questions: `wp-baseline-logo-questions@google.com`.
- ShipTarget uses textual/nominative references (query terms, Baseline status text, attribution) and browser favicons from `browser-logos` to identify browsers in support tables. It uses no Baseline or data-source logos. The browser logos and names remain trademarks of their respective owners and appear only for identification, with a non-affiliation disclaimer in `/legal#legal-logos`, `THIRD_PARTY_NOTICES.md`, README and the web pages. The Independence statement is in README, `/api` disclaimers and the web copy draft. If Baseline logos are added later, follow the guidelines exactly and keep non-affiliation copy nearby. Do not use third-party names in product name/domain/app icon/og:site_name as a brand descriptor.
- CC licences do not grant trademark rights; attribution references to caniuse, Statcounter, RUM Archive, Cloudflare, Google, W3C are nominative/factual and must not imply endorsement. ShipTarget is the chosen product name; do a formal EUIPO/UKIPO/USPTO/WIPO search (classes 9/42, plus 35/38 if applicable) before public announcement or paid launch.

## ShareAlike and paid-output rule

- Public `/api/usage` (all usage cells and metadata) is published under CC-BY-SA-4.0; CC-BY-SA-3.0 source terms apply to the caniuse-lite/Statcounter-derived `all` slices; CC-BY-SA-4.0 terms apply to RUM Archive device slices and the combined dataset. Keep it public/unauthenticated with attribution/licence/change/disclaimer notices.
- Safe rule for paid feeds/reports: license all **usage-derived values** (coverage percentages, shares, blocker percentages and any raw usage cells) under **CC-BY-SA-4.0** (with 3.0 source terms on caniuse-derived portions), link `/api/usage`, and include the attribution/disclaimer in metadata. Non-usage data keeps its own licence; code stays Apache-2.0. Do not impose terms that restrict recipients' CC rights or prohibit redistribution/adaptation of the licensed data; do not apply DRM/effective technological measures. API keys/rate limits are acceptable if they only govern service access/abuse.
- Customer-uploaded usage data: tenant-scoped and never merged into the public adapted dataset. If a substantial portion of the public CC-BY-SA database is included in a customer database in which ShipTarget has database rights, CC-BY-SA-4.0 SGDR could make that database Adapted Material; design custom coverage to keep customer data separate and revisit before shipping custom uploads.

## Waitlist / fake door

The waitlist may proceed now. Before collecting any email: identify the controller/contact, publish a GDPR Art 13 privacy notice (purposes, consent legal basis, processors/transfers, retention, rights, AEPD complaint), use clear waitlist copy with no payment flow/price offer/misleading scarcity, and use an unchecked consent + double opt-in (recommended). Avoid non-essential cookies without prior consent (LSSI art 22.2/AEPD guide). Cloudflare offers a DPA and EU-U.S. DPF/UK extension; the email provider needs a DPA/transfer check. The Obsidian vault contains the full privacy draft and form microcopy. Do not take payments until paid terms, consumer withdrawal/refund information and VAT/MoR handling are ready.

## Gate before charging for paid feeds

- [ ] Statcounter written confirmation covering EU/UK database rights (or CC-BY-SA 4.0 permission), **or** stop using caniuse usage in paid feeds, **or** signed founder risk acceptance with removal/switch plan.
- [ ] caniuse provenance/licence answer for mobile estimates (or documented low-risk acceptance / RUM-only).
- [ ] Notice polish (copyright notices, per-portion attribution, feed licence label + `/api/usage` link, source/title links, THIRD_PARTY_NOTICES/legal page update).
- [ ] Terms/privacy/consumer/VAT readiness; `/terms` + footer Independence statement; no red flags in paid terms (no data redistribution ban/DRM).
- [ ] Formal ShipTarget trademark search before announcement/paid launch.

## Sources checked (2026-12-28)

- CC BY-SA 3.0: https://creativecommons.org/licenses/by-sa/3.0/legalcode.en
- CC BY-SA 4.0: https://creativecommons.org/licenses/by-sa/4.0/legalcode.en
- CC BY 4.0: https://creativecommons.org/licenses/by/4.0/legalcode.en
- CC FAQ / Data wiki / License Versions: https://creativecommons.org/faq/ ; https://wiki.creativecommons.org/wiki/Data ; https://wiki.creativecommons.org/wiki/License_Versions
- CC Compatible licenses / ShareAlike compatibility: https://creativecommons.org/share-your-work/licensing-considerations/compatible-licenses/ ; https://wiki.creativecommons.org/wiki/ShareAlike_compatibility
- EU Database Directive: https://eur-lex.europa.eu/eli/dir/1996/9/2019-06-06
- CJEU C-203/02: https://ipcuria.eu/case?reference=C-203/02 ; C-304/07: https://ipcuria.eu/case?reference=C-304/07 ; C-762/19: https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=celex:62019CJ0762 ; C-202/12: https://ipcuria.eu/case?reference=C-202/12
- GOV.UK database rights: https://www.gov.uk/guidance/sui-generis-database-rights ; UK SI 1997/3032 Part III: https://www.legislation.gov.uk/uksi/1997/3032/part/III
- caniuse usage table/about/README/LICENSE/issues: https://caniuse.com/usage-table ; https://caniuse.com/ciu/about ; https://github.com/Fyrd/caniuse ; https://github.com/Fyrd/caniuse/issues/1676 ; https://github.com/Fyrd/caniuse/issues/2413 ; https://github.com/Fyrd/caniuse/issues/3518 ; https://github.com/Fyrd/caniuse/issues/6727
- caniuse-lite README/LICENSE: https://github.com/browserslist/caniuse-lite
- Statcounter Global Stats FAQ/About/Factsheet/contact: https://gs.statcounter.com/faq ; https://gs.statcounter.com/about ; https://gs.statcounter.com/factsheet ; https://gs.statcounter.com/feedback ; https://statcounter.com/about/legal/
- RUM Archive datasets/contribute/tables: https://rumarchive.com/datasets/ ; https://rumarchive.com/contribute/ ; https://rumarchive.com/docs/tables/
- W3C WebDX Baseline guidelines: https://web-platform-dx.github.io/name-and-logo-usage-guidelines/
- GDPR Arts 6/7/13: https://gdpr-info.eu/art-6-gdpr/ ; https://gdpr-info.eu/art-7-gdpr/ ; https://gdpr-info.eu/art-13-gdpr/
- AEPD cookie guide: https://www.aepd.es/guias/guia-cookies.pdf
- UCPD: https://commission.europa.eu/law/law-topic/consumer-protection-law/unfair-commercial-practices-and-price-indication/unfair-commercial-practices-directive_en
- Cloudflare DPA/DPF: https://www.cloudflare.com/cloudflare-customer-dpa/ ; https://www.cloudflare.com/privacypolicy/
- OSI distribution FAQ: https://opensource.org/faq
