# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Front-end developers deciding when a web feature is safe to ship, including checking a Browserslist target before a release and watching for changes. Also front-end teams and tech leads setting browser-support policy and release timing, feed subscribers and tooling, and product managers planning releases. ShipTarget is conceived as a SaaS: starting as freemium tools for developers, with a SaaS product feel from the start.

## Product Purpose

ShipTarget answers one question for every web feature: does every browser in a chosen Browserslist target support it? It separates target audience coverage (share of users on browsers inside the target) from global stats coverage (share of users whose current browser supports one feature), lists blocking browsers and the version that would unblock each, and publishes feeds that tell users when the answer changes (ready and unblocked events). Success means a developer can get a friendly, immediate answer, trust the math behind it, and stay informed without a noisy release firehose.

## Positioning

An independent, open-source readiness answer engine built on standard Browserslist syntax plus optional global stats coverage thresholds, with change feeds whose events stay stable across cadence. It is not affiliated with or endorsed by Google, W3C, the WebDX Community Group, Baseline, caniuse, Statcounter, Cloudflare, Akamai or RUM Archive.

## Operating Context

Used during front-end development, release planning and CI workflows. Users write Browserslist queries such as `baseline widely available`, `defaults`, `> 0.5%, not dead`, `last 2 versions` and `fully supports es6-module`, optionally set minimum global stats coverage, region and device, and subscribe to RSS, Atom or JSON Feed 1.1 watches. Data comes from web-features, `@mdn/browser-compat-data`, caniuse-lite, RUM Archive (Cloudflare BEACON) and baseline-browser-mapping. The repo uses pnpm, TypeScript and Vite+. `apps/web` uses Nuxt with Nuxt Content and generates its content pages as static HTML.

## Capabilities and Constraints

- Coverage percentages, dates and statuses are estimates from aggregate global stats and the stated data sources. They do not measure a user's own visitors.
- Target audience coverage and global stats coverage are distinct numbers and must not be conflated; `all` usage slices come from caniuse-lite and cannot be added to RUM device slices.
- Full browser Browserslist query language is accepted; Node and other non-browser runtimes are rejected; Electron queries resolve to a Chrome version.
- Browsers without compatibility data fail closed as unknown blockers (Opera, Opera Mobile, Samsung Internet and Android WebView use Blink engine versions; older or niche agents such as IE, Opera Mini, UC Browser, QQ Browser, Baidu and KaiOS fail closed).
- Feed events are `ready` and `unblocked`; instant compares the latest two snapshots, weekly covers the trailing 7 days. Weekly feeds can be cached longer than instant feeds.
- The API Worker serves `/api/health`, `/api/meta`, `/api/usage`, `/api/catalog`, `/api/feed`, `/api/waitlist` and `/api/features/<id>`. The site Worker serves the static Nuxt site with `/features/<id>`, `/topics/<area>`, `/fallbacks`, `/docs/...`, `/search`, `/legal`, `/waitlist` and Markdown/LLM routes. The API and site are live at https://shiptarget.graficos.net.
- Data licensing and attribution are product constraints: the adapted usage dataset is published at `/api/usage` under CC-BY-SA-4.0 with attribution to Statcounter Global Stats, caniuse.com, RUM Archive and Cloudflare RUM / Cloudflare BEACON; `/api/meta` lists source versions and licences; every snapshot records attribution and disclaimer text.
- Live today: public site, feature reference for all 1,244 snapshot features, reviewed fallback guidance for 12 features, docs, API reference, search, Markdown/LLM routes, change feeds and the waitlist form. Beta: the Inspector covers all 1,244 features across three preset Baseline targets, four regions and `all`/`mobile`/`desktop` slices from a static 28 Dec 2026 snapshot; the Notifications panel uses local phrase rules and builds real feed URLs. Snapshots have not published a feature support change yet, so live feeds are empty.
- Not built yet: release timeline, date-range diff, full Browserslist query debugger, complete feed builder and WebMCP tools; CLI; source scanning and Oxlint plugin; engine-tested fallback results and `ship-with-fallback` verdict; hosted accounts, billing, private feeds, email and webhook delivery, custom usage data.
- Terminology: target audience coverage, global stats coverage, ready vs blocked, blocking browsers, unblocker, instant vs weekly cadence, watchlist, Baseline widely available / newly available / limited availability.

## Brand Commitments

- **Name:** ShipTarget. Created by graficos.net; independent open-source project.
- **Brand principles:** curious, never intimidating; warmth with precision; audience-first over spec-first; opinionated defaults with open doors; distinctively crafted, not sterile. Avoid generic gray-and-blue enterprise SaaS flatness. Conceived as a SaaS from the start, starting freemium with developer tools.
- **Core commitments:** zero fear-mongering; transparent math; calm alerts; open tooling compatibility (Browserslist, RSS/Atom/JSON Feed, Oxlint/ESLint, WebMCP) with no proprietary lock-in.
- **Voice and tone:** friendly, encouraging, knowledgeable and lightly playful, like a helpful librarian or senior teammate who loves the web and keeps cute stickers on their laptop. Translate versions and Baseline labels into human terms. GUI and badges may be playful and celebratory ("Ship it!", "Needs a lifejacket / Use a fallback", "Still baking"); digests are warm, crisp and scannable; CLI and Oxlint errors are concise, polite and immediately actionable with no cute fluff; docs and empty states are scholastic, curious and reassuring. Avoid militaristic and dry policy-spec language.
- **Visual direction:** "Utopian Scholastic" with kawaii charm, optimistic scholastic visuals, tactile badges, soft scholastic accents and characterful illustrations. Respect trademark rules for Baseline and other names.
- **Brand assets:** Ready Stamp logo, Paper Boat mascot, palette, Lexend / IBM Plex Sans / IBM Plex Mono typography and web components live in `DESIGN.md`, `docs/design/` and `app/styles/`.

## Evidence on Hand

- `README.md`: product overview, API reference, data sources and licences, local run steps, and the current "what is not built yet" list.
- Live site and API at https://shiptarget.graficos.net; captured curl output and headers in `docs/evidence/README.md`.
- Data license review in `docs/research/data-license-review.md`, legal assessment and residual rights-holder questions in `docs/research/counsel-questions.md`, hybrid usage notes in `docs/research/hybrid-usage-plan.md`, source notes in `docs/research/data-sources.md`.
- `THIRD_PARTY_NOTICES.md` lists required copyright and licence notices.
- Current snapshot contains 1,244 features, 12 aliases, 240 regions, 100,267 usage cells and 153 RUM device slices (RUM Archive date 2026-12-26); global `all` usage total is 97.54%, leaving 2.46% unattributed and never supported.
- No pricing, testimonials, customer stories or published benchmarks exist; do not fabricate them.

## Product Principles

1. Answer the human question first ("Can the people who actually use your site experience this today?"), then let power users inspect the exact query and tune parameters.
2. Zero fear-mongering: show trade-offs honestly, highlight progressive enhancement and never shame older targets or newer features.
3. Transparent math: every coverage percentage, status badge and alert rule can be inspected, traced to its source data and reproduced with standard Browserslist syntax.
4. Calm alerts: respect attention and prioritize meaningful milestones over noisy release firehoses.
5. Open tooling compatibility: stay rooted in open standards so users are never locked into a proprietary config format.

## Accessibility & Inclusion

WCAG AA minimums: 4.5:1 contrast for body text and 3:1 for large text, UI components and badges. Pair soft pastel badge backgrounds with deep, rich ink text rather than pale gray or white. Never rely on color or cuteness alone: every status badge (Ship, Fallback, Blocked) needs distinct shape or iconography plus an explicit text label. Respect `prefers-reduced-motion` by making playful badge bounces, mascot reactions and timeline transitions subtle and disabling or crossfading them automatically. Use friendly geometric or humanist type for headings and prose, with tabular numerals or a clean monospace for percentages, dates and Browserslist queries. Keyboard-first workflows with crisp focus rings, logical tab order and proper ARIA labels, especially on chart and timeline tooltips. Decorative kawaii illustrations and mascots get `aria-hidden="true"`; data visualizations such as release timelines and coverage bars always have concise text equivalents or structured table alternatives.
