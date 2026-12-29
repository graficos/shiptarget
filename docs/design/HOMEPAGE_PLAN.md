# ShipTarget homepage — plan and design

**Mode:** Persuade
**Direction:** "The Readiness Report Card" — the [graficos.net design system](https://ui.graficos.net/) extended with Utopian Scholastic warmth and kawaii charm
**Status:** Design plan + static visual comp, ready to port into `apps/web` (Vue 3 + `@graficos/g-*`)

## Deliverables

| What                                       | Where                                                                                                                                                                          |
| ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| This plan                                  | `docs/design/HOMEPAGE_PLAN.md`                                                                                                                                                 |
| Design system seed / graficos-ui extension | `docs/design/DESIGN.md`                                                                                                                                                        |
| Interactive visual comp                    | [`homepage-mock/index.html`](./homepage-mock/index.html) — open in a browser (needs network for Google Fonts)                                                                  |
| Comp source                                | `docs/design/homepage-mock/homepage.css`, `homepage.js`                                                                                                                        |
| Comp captures                              | `docs/design/homepage-mock/screenshots/` (`desktop.png`, `mobile.png`, `full-desktop.png`, `full-mobile.png`, `dark-desktop.png`, `ready-desktop.png`, `blockers-desktop.png`) |

The comp is a standalone, dependency-free HTML/CSS/JS design reference, not production code. A working Vue app is being built in `apps/web`; use this plan and the comp as the content, visual and interaction target rather than copying the comp markup wholesale.

---

## 1. Brief

### Job and audience

- **Who arrives:** a front-end developer, tech lead or product manager in the middle of release planning or a code review, asking "is this feature safe to ship to the browsers we target?"
- **State of mind:** cautious about estimates and lock-in, allergic to fear-mongering, short on patience for dashboards that only make sense after reading docs.
- **Page job:** let them ask the question in plain words and see a trustworthy answer immediately; then prove the two-number math, show how blockers become due dates, explain calm change feeds, and make the open-data position checkable.
- **Visitor mode:** Persuade (the visitor decides whether to try the check, inspect the data, or build a feed).

### Outcome and proof

- **Primary outcome:** the visitor understands the product from the first viewport — ideally by changing the target or feature and reading a real verdict — and then runs a real check or opens a live feed.
- **Success looks like:** the visitor can explain after one screen that (1) ShipTarget checks every browser in a Browserslist target, (2) target coverage and native coverage are different numbers, and (3) every blocker names the version that unblocks it.
- **Product-specific proof on the page:**
  - Real results from the 28 Dec 2026 snapshot: Popover, Subgrid, View transitions, Anchor positioning.
  - Completed features open real `/features/<id>` pages.
  - Live feed URL works today (`/api/feed?...`).
  - Snapshot counts: 1,244 features, 240 regions, 153 RUM device slices, 5 open data sources.
  - No testimonials, customer logos, benchmarks, pricing or waitlist numbers exist; none are invented.

### What makes this page different

ShipTarget has a genuinely friendly answer engine: honest two-number math, fail-closed blockers, and two-event feeds. The homepage makes that visible instead of wrapping it in a generic developer-tool hero. The headline **is** the product's question, and the answer is a graded sheet you can read at a glance.

---

## 2. Visual direction

**Creative North Star: "The Readiness Report Card."** A bright school workbook for the web platform, rebuilt in the graficos.net design system.

### What we keep from `ui.graficos.net` / `@graficos/g-*`

- **Palette:** Corbeau, Blue Graphite, Often Orange, Lush Aqua, Perfect White, White; `--g-*` semantic tokens and `.dark` mode.
- **Fonts:** Montserrat 900 italic (display), IBM Plex Sans (body/UI), IBM Plex Mono (queries, data, measurements).
- **Motifs:** dashed orange panels (`GDashedBox` / `GSectionTitle`), hatched diagonal strips (`GPatternEdges`), dark graphite header and footer, underlined header links, pill-less 4px buttons with solid orange primary + dashed secondary, `GThemeSwitcher` geometry and icon order.
- **Structure:** `GPageLayout`-style full-width bands, `80rem` container, sticky dark header, dark footer.

### What we add or change for ShipTarget

- Four pastel status surfaces with deep ink pairs (all AA): Chalk Mint, Lifejacket Yellow, Eraser Coral, Gold Star; plus the Sky Pencil info pair. See [DESIGN.md](./DESIGN.md#colors).
- A dark-mode link correction: `#FF8466` gives 4.81:1 on Blue Graphite; pure `#FF714E` is 4.25:1 and only works for fills/large graphics.
- Ink-dashed query fields with orange chevron tiles, so controls have a 3:1 boundary while staying playful.
- The lifebuoy mascot **Dot** (author SVG) and the gold "Ship it!" seal.
- A 32px graph-paper grid on the hero only, tinted aqua at 5.5% (4.5% in dark), to make the first viewport read as a worksheet.
- A chalkboard band (Blue Graphite in light, Corbeau in dark) for the feeds section, with the white digest slip staying fixed paper in both themes.

### Why this is not a generic dev-tool default

The category default is a dark or centered hero with a slogan, subcopy, a terminal pill and three equal feature cards. The predictable opposite is a dense caniuse-style compatibility table. The chosen direction refuses both: the first viewport is a fill-in-the-blank question with a verdict sheet (not a slogan), the sections are worked pages of one workbook (definitions with bars, a gradebook, a paper digest, a bibliography), and every decorative device — dashed panels, hatched strips, sticker badges, gradebook rules — does informational work.

### Anti-goals

- No dark neon "hacker" hero, gradient text, glass panels, or generic icon-card grid.
- No fear-based copy, red "failed" states, or shaming users on older targets.
- No invented customers, prices, benchmarks, waitlists or "trusted by" rows.
- No second accent colour competing with Often Orange.
- No extra page-load animations; only the answer-change stamp and bar fill.

---

## 3. Page anatomy and copy deck

The page order is a shortened workbook: **ask → see the snapshot → learn the two numbers → read the gradebook → watch the change feed → check the sources → close**.

### 3.1 Header (`<header class="site-header">`)

- Full-width dark graphite; `GHeader` with a custom brand slot.
- Brand: lifebuoy mark + **ShipTarget** in Montserrat 900 italic (working title; wordmark is text so it is easy to rename).
- Primary nav: `How it works` → `#how-it-works`, `Blockers` → `#blockers`, `Calm feeds` → `#feeds`, `Open data` → `#sources`, `GitHub` (external icon, `https://github.com/graficos/shiptarget`).
- Actions: `GThemeSwitcher` (dark / light / system in that order), orange `Check a feature` CTA → `#check`.
- Below 880px the nav and header CTA collapse into a burger; the theme switcher stays visible. The mobile drawer is a dark overlay with large links and a solid orange CTA.

### 3.2 First viewport — the fill-in-the-blank readiness check (`#check`)

**Worksheet meta row** (top of the hero, above the rule):

- Left: `Readiness check`
- Right: `Live snapshot · 1,244 features · 28 Dec 2026`

**H1 — the question:**

> Can everyone in `[ baseline widely available ⌄ ]` use `[ Popover ⌄ ]` ?

- **Target field:** text input with a `datalist`/combobox of common Browserslist queries (`baseline widely available`, `baseline newly available`, `baseline 2025`, `defaults`, `> 0.5%, not dead`, `last 2 versions`); accepts any browser Browserslist query.
- **Feature field:** searchable combobox over the 1,244 feature names (with IDs and aliases resolved by the engine); the comp previews four.
- Fields are ink-dashed white sheets with orange chevron tiles, auto-sized to their content (min widths 18ch / 4ch), rotation `-0.8deg` / `+0.5deg`.
- Below 760px the fields flow onto their own lines at `0.43em` of the display size so the sentence reads as a short form.

**Action row:**

- Primary: solid orange button `Check this feature` (star icon). Enter inside either field submits. Inputs are `aria-describedby` a short screen-reader hint; the verdict card is the live region.
- Sample chips: `or try` — `Popover`, `Subgrid`, `View transitions`, `Anchor positioning`. Each chip sets both the feature and target (`baseline widely available`) and updates the selected state (`aria-pressed`). Editing an input clears the active chip.

**Readiness report card** (the hero's proof; full container width, tuned to finish above 900px at 1440px wide):

- **Header row:** left label `Readiness report` and scope line `Popover · baseline widely available`; right verdict group — Dot mascot + status badge + subline.
  - Popover + `baseline widely available`: yellow ticket `Needs a lifejacket` + `Use a fallback for now.`
  - Ready state: mint pill with star `Ship it!` + `You're clear to ship.`
- **Lead sentence (Popover):** "Almost ready — one older iOS Safari range is still catching up. A fallback keeps everyone covered until it does."
- **Metric panel (two columns, stacked under 760px):**
  - **Target coverage** — `Who's in your target?` — **88.78%** — aqua bar on a 0/50/100 scale — "of web users are in `baseline widely available`" — `146 browser versions · global · all devices`.
  - **Native coverage** — `Who can use this feature?` — **93.43%** — orange bar — "of web users already have a browser that supports Popover" — `every current browser · global · all devices`.
- **Rule line:** "Two different questions: native coverage can be higher than target coverage, and they are never added together."
- **Blockers area:**
  - Popover: heading `Blocking browsers`, count `1`, row `iOS Safari 17.5–18.2` · `0.42% of your audience` → `Unblocks with` **iOS Safari 18.3**.
  - Ready state: heading `Blockers`, count pill hidden, a mint confirmation row: `No blockers — every browser in your target supports it.`
  - More than three blockers: show the top three by blocked share, then a dashed `Show N more blockers` toggle (`aria-expanded`).
  - Right-aligned `Show the math ↓` link jumps to `#how-it-works`.
- **Fine print:** `Design comp preview · sample results from the 28 Dec 2026 snapshot · estimates, never measurements of your own visitors`. In production replace the first phrase with the snapshot attribution line and a link to `/api/meta`.

**Data in the comp** (real, from the 28 Dec 2026 snapshot, global / all devices):

| Feature            | Target                      | Verdict             | Target cov. | Native cov.         | Blockers → unblockers                                                                                                                                          |
| ------------------ | --------------------------- | ------------------- | ----------- | ------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Popover            | `baseline widely available` | Needs a lifejacket  | 88.78%      | 93.43%              | iOS Safari 17.5–18.2 (0.42%) → iOS Safari 18.3                                                                                                                 |
| Subgrid            | `baseline widely available` | Ship it!            | 88.78%      | 94.74%              | none                                                                                                                                                           |
| View transitions   | `baseline widely available` | Needs a lifejacket  | 88.78%      | 93.33%              | Firefox 127–143 (0.03%) → 144 · iOS Safari 17.5–17.7 (0.17%) → 18 · Safari 17.5–17.6 (0.31%) → 18                                                              |
| Anchor positioning | `baseline widely available` | Needs a lifejacket  | 88.78%      | 64.56%              | Chrome 125–156 (12.13%) → 157 · iOS Safari 17.5–26.7 (7.85%) → 27 · Firefox 127–161 (1.56%) → 162 · Safari 17.5–26.6 (1.53%) → 27 · Edge 125–156 (1.41%) → 157 |
| Any of the four    | `baseline newly available`  | Ship it!            | 45.70%      | feature value above | none (7 browser versions in target)                                                                                                                            |
| Any of the four    | any other query in the comp | Preview-only notice | —           | —                   | — (comp only; production evaluates the real query)                                                                                                             |

### 3.3 Snapshot strip

A white strip between dashed-orange top rule and 1px bottom border, like a library date slip:

- Left: mint check circle + `Today's snapshot` / `Published 28 Dec 2026`
- Middle stats (mono numbers over 12px labels, dashed dividers): `1,244 Features` · `240 Regions` · `153 Device slices` · `5 Open data sources`
- Right: `Inspect the snapshot ↗` → `https://shiptarget.graficos.net/api/meta`
- At 760px the stats become a 2×2 grid and the link sits below.

### 3.4 "Two numbers. Never mixed." (`#how-it-works`)

**Section header:** full-width dashed peach panel with a small rotated Gold Star sticker `Show your work` on the right. On desktop the panel is two columns: display heading left, intro right. On narrow screens it stacks.

- H2: **Two numbers. Never mixed.**
- Sub: "Most readiness scores blur two different questions into one. ShipTarget keeps them apart, so you can see exactly who is in your target and exactly who can use the feature."

**Left column — two definitions, each with a colour swatch, 2.7rem mono value, 0.78rem bar, and explanation:**

1. **Target coverage** — `Who's in your target?` — `88.78%`. "The share of web users on browsers that match your Browserslist query. For `baseline widely available`, that's 146 browser versions and 88.78% of global users."
2. **Native coverage** — `Who can use this feature?` — `93.43%`. "The share of web users whose current browser supports the feature, inside or outside your target. For Popover, that's 93.43% of global users. That's why native coverage can be higher than target coverage."

**Right column — worked-example ledger sheet:**

- Title `Popover`; meta `Worked example · baseline widely available · global · all devices`.
- Rows: Target coverage `88.78%` (aqua dot); Target browsers `146 versions`; Native coverage `93.43%` (orange dot); Audience blocked `0.42%`; Can you ship it? `Not yet` (yellow tag); Unblocked by `iOS Safari 18.3`.
- Note: "Different denominators: target coverage measures your target's reach; native coverage measures the feature's support. Neither counts the 2.46% of users with unattributed browsers."

**Optional native-coverage goal strip** (dashed orange border, two columns on desktop):

- Title: `Want a higher bar? Add a native-coverage goal.` Copy: "Set `minCoverage` and a feature must also reach that share of real users — even when every target browser supports it."
- Example: `Subgrid + baseline widely available + minCoverage: 95` → coral ticket `Below your 95% goal` + "All target browsers support it, but only 94.74% of users can use it natively — 0.26 points short."

### 3.5 "Every blocker has a due date." (`#blockers`)

Two-column layout (single column below 1080px).

**Left column (intro):**

- Dashed peach panel: H2 **Every blocker has a due date.** Sub: "A blocker is a browser version inside your target that can't run the feature yet. Every blocker shows its share of your audience and the first version that unblocks it."
- Eraser Coral dashed note, steam icon: **Missing data fails closed.** "Niche or unmapped browsers count as blockers instead of guesses. The 2.46% of users on unattributed browsers never count as supported."
- Plain paragraph: "Not ready yet isn't a verdict on your idea. Ship the feature with a fallback, or wait for one browser update. Either way, you'll know who's affected and how many."

**Right column — "Class of 28 Dec 2026" gradebook sheet:**

- Header: display title `Class of 28 Dec 2026`, note `Real results from the current snapshot`.
- Table columns: `Feature` (links to `/features/<id>`), `Your target`, `Verdict`, `Blockers & unblockers`. Row separators are dashed; the sheet is a real `<table>` wrapped in a labelled, focusable region.
- Rows:
  1. **Subgrid** · `baseline widely available` · mint pill `Ship it!` · "No blockers — every target browser supports it." · `88.78% target · 94.74% native`
  2. **Popover** · `baseline widely available` · yellow ticket `Needs a lifejacket` · `iOS Safari 17.5–18.2` (0.42%) → `iOS Safari 18.3` · `88.78% target · 93.43% native`
  3. **View transitions** · `baseline widely available` · yellow ticket `Needs a lifejacket` · `Firefox 144` (0.03%) · `Safari 18` (0.31%) · `iOS Safari 18` (0.17%) · `88.78% target · 93.33% native`
  4. **Anchor positioning** · `baseline newly available` · mint pill `Ship it!` · "No blockers for this target." · `45.70% target · 64.56% native`; aside: "Change the target to `baseline widely available` and it needs a lifejacket: Chrome 157 · Firefox 162 · Safari 27."
- Footer note: "Same feature, different target, different answer. That's why the target comes first."
- Below 760px each `<tr>` becomes a stacked row card (label widths reset explicitly so the target query never wraps in a narrow column).

### 3.6 "Calm alerts for the day the answer changes." (`#feeds`) — chalkboard band

Full-bleed Blue Graphite (light) / Corbeau (dark) band with 8px orange hatch strips top and bottom.

**Left column — copy:**

- H2 (white, Montserrat italic 900, up to 3.35rem): **Calm alerts for the day the answer changes.**
- Lead: "Pick a target, the features you're waiting on, and the browsers you're watching. ShipTarget tells you when the answer changes — and stays quiet the rest of the time."
- Two event rows (mint pill `ready` / yellow ticket `unblocked`):
  - `ready` — "A feature now meets your target and coverage goal."
  - `unblocked` — "A browser you're watching adds support for a feature."
- Quiet line: "That's the whole vocabulary — no release notes, no noise."
- Feed facts (orange mono labels + light copy, 8.6rem label column):
  - **Cadence:** `instant` compares the latest two snapshots · `weekly` covers the trailing 7 days
  - **Formats:** `RSS` `Atom` `JSON Feed 1.1`
  - **Polite by default:** "Event IDs stay stable across cadences. Strong ETag, cache-friendly, 304-ready."

**Right column — demo:**

1. **Digest slip** (white paper in both themes, slight `-0.35deg` tilt on desktop): title `ShipTarget — baseline widely available`, pills `weekly` / `JSON Feed`.
   - `ready` · 27 Dec 2026 · **"Subgrid" is now ready** — "Meets `baseline widely available` for global/all: 94.74% native coverage, 88.78% of the audience inside the target. No blocking target runtimes."
   - `unblocked` · 27 Dec 2026 · **Safari 27 adds support for "Anchor positioning"** — "Safari 27 now supports Anchor positioning. It is still blocked for `baseline widely available` by older Chrome, Edge, Firefox and Safari ranges."
   - Footnote: "Sample digest from demo history (synthetic events). Live feeds show events when a new snapshot creates a change." Production currently has zero transitions, so this labeling is mandatory until real events exist.
2. **Live feed URL block** (dark inset, dashed light border):
   - Lines shown: `/api/feed?q=baseline+widely+available` / `&features=subgrid,has&browsers=safari` / `&cadence=weekly&format=json` with a working Copy button (copies the full URL) and a toast.
   - Actions: solid orange `Open the live feed` (opens the deployed URL) and dashed light `Read the feed docs` (GitHub README `#feed-api`).

### 3.7 "Built to be checked." (`#sources`)

Two columns (single below 1080px).

**Left column:**

- Dashed peach panel: H2 **Built to be checked.** Sub: "ShipTarget is an independent, open-source project (Apache-2.0). It speaks standard Browserslist syntax and publishes feeds in open formats, so nothing here locks you in."
- Paragraph: "Coverage percentages are estimates built from the open datasets below — never measurements of your own visitors. Every snapshot records its source versions, licences and attribution, and publishes the adapted usage dataset for anyone to inspect."
- Plain dashed note: **Independent by design** — "ShipTarget is not affiliated with or endorsed by Google, W3C, the WebDX Community Group, Baseline, caniuse, Statcounter, Cloudflare, Akamai or RUM Archive. Baseline and the Baseline logos are trademarks of Google; other names belong to their owners."
- Actions: `Snapshot & licences ↗` (`/api/meta`), `Usage dataset` (`/api/usage`), text link `Source on GitHub ↗`.

**Right column — "Works cited" bibliography sheet:**

- Header: `Works cited` + mint stamp `checked & cited`.
- Five numbered entries (Gold Star circles):
  1. **web-features** 3.51.0 — Feature catalogue, Baseline status, browser support versions, moved and split aliases. `Apache-2.0`
  2. **MDN browser-compat-data** 8.1.14 — Browser release dates, engines and compatibility keys. `CC0-1.0`
  3. **caniuse-lite** 1.0.30001835 — Feature crosswalk and `all` usage shares, crediting Statcounter Global Stats. `CC-BY-4.0`
  4. **RUM Archive** (Cloudflare BEACON · 2026-12-26) — Sampled `mobile`, `desktop` and `tablet` slices for global and the top 50 countries. `CC-BY-SA-4.0`
  5. **baseline-browser-mapping** 2.11.46 — Engine versions for browsers that share a rendering engine. `Apache-2.0`
- Footer: `Adapted usage dataset: CC-BY-SA-4.0` + `Read the attribution & changes ↗` (`/api/usage`).

### 3.8 Closing CTA band

Full-bleed Often Orange band with subtle concentric dashed target rings at right (decorative).

- H2: **Is your next feature ready to ship?**
- Line: "Ask ShipTarget before the release checklist asks you."
- Actions: dark solid `Check a feature ↓` → `#check`; dashed ink `Read the API docs` → GitHub `#feed-api`.
- Right: Gold Star seal, rotated 8deg, with dashed inner ring, star and "Ship it!". On mobile it sits under the actions, aligned right.

### 3.9 Footer

Dark graphite (Corbeau in dark mode). Top row:

- Brand: mark + `ShipTarget`; mono tagline `A straight answer for every web feature.`; `Open source · created by graficos.net`.
- Link groups:
  - **Product:** Readiness check · How the math works · Calm change feeds
  - **Build with it:** API & snapshot · Live JSON feed · GitHub repository
  - **Data & trust:** Sources & licences · Adapted usage dataset · Data disclaimer
- Bottom row: two-column mono legal text (`0.72rem`, 80% Perfect White) with the complete data attribution, the `/api/usage` and `/api/meta` links, the estimates disclaimer, device/all-slice caveat, and the independence statement. One column on mobile.

---

## 4. Signature interaction and states

### 4.1 Readiness check flow

1. Visitor edits the target or feature, picks a sample chip, or presses Enter / `Check this feature`.
2. The page evaluates the target + feature (see API dependency in §7) and updates the report card:
   - Verdict badge + subline swap; the badge stamps in with `scale(1.16) → 1` and opacity `0.35 → 1` over 340ms `cubic-bezier(0.16, 1, 0.3, 1)`.
   - Lead sentence, scope line and coverage values/bars update; bar width transitions over 550ms with the same ease.
   - Blockers list re-renders; `aria-live="polite"` should sit on a concise status wrapper or the verdict/lead pair so the result is announced once, not the whole card twice.
3. Reduced-motion: skip the stamp/fade animations and set bar width instantly; scrolling is not smooth-scrolled.
4. Browser history: write `?q=<target>&feature=<id>` with `history.replaceState` so a check is shareable and reload-safe.

### 4.2 States and copy

| State                          | Trigger                                                                           | Verdict                                                                                                                                             | Lead / detail                                                                                                                                                                                          | Blockers area                                                                                                                                                                                                              |
| ------------------------------ | --------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Ready**                      | All target browsers support and `minCoverage` (if set) is met                     | Mint pill + star `Ship it!`, sub "You're clear to ship."                                                                                            | "Every browser in `<target>` supports `<feature>`. You're clear to ship — or add a native-coverage goal for a higher bar."                                                                             | Mint row with star: "No blockers — every browser in your target supports it."                                                                                                                                              |
| **Needs a lifejacket**         | Blockers exist with known version unblockers                                      | Yellow ticket + lifebuoy `Needs a lifejacket`, sub "Use a fallback for now."                                                                        | One short human sentence naming the blocker reality and suggesting a fallback; e.g. "Almost ready — one older iOS Safari range is still catching up. A fallback keeps everyone covered until it does." | Top 3 blockers by share, each with versions range, share and "Unblocks with `<browser> <version>`"; `Show N more blockers` if >3; "Invalid/no-data" blockers use a neutral note ("No support data — counts as a blocker"). |
| **Below native-coverage goal** | Every target browser supports, but native coverage < `minCoverage`                | Eraser Coral ticket + steam `Below your X% goal`                                                                                                    | "Every browser in `<target>` supports `<feature>`, but only `<native>%` of users can use it natively — `<delta>` points short."                                                                        | Mint "no browser blockers" note, plus the coverage gap explanation.                                                                                                                                                        |
| **Missing data / fail-closed** | Downstream browser has no engine mapping, or agent has no support data            | Same as lifejacket or pending as appropriate                                                                                                        | Explain plainly: "We don't have support data for `<browser>`, so it counts as a blocker. We fail closed instead of guessing." Do not show a fake unblocker version.                                    | Row shows reason "No support data" instead of an "Unblocks with" version.                                                                                                                                                  |
| **Invalid query**              | Browserslist parse error or unsupported runtime (Node, Electron resolution notes) | Eraser Coral ticket `Check the query`                                                                                                               | Show the engine's exact error, e.g. `Unknown browser query "banana".` plus one concrete example. Never clear the field.                                                                                | Hidden; keep the last valid answer dimmed or hidden.                                                                                                                                                                       |
| **Empty / unselected**         | Feature field empty or no match                                                   | Neutral hint state, not an error badge                                                                                                              | "Search 1,244 features, or try Popover, Subgrid, View transitions or Anchor positioning."                                                                                                              | Hidden.                                                                                                                                                                                                                    |
| **Loading**                    | Request in flight                                                                 | Keep the previous verdict visible with `aria-busy="true"` and a small mono "Checking…" label; disable the button. Avoid full-card skeleton flashes. | —                                                                                                                                                                                                      | —                                                                                                                                                                                                                          |

### 4.3 Edge cases to design for

- **Many blockers:** never list more than 3 by default; grouping is per browser + reason + required version (engine already groups versions). The toggle label must state the count.
- **Long feature names and queries:** field inputs auto-size up to the container; text scrolls inside the field. On narrow screens fields wrap as full-width rows. Scope line wraps instead of truncating.
- **Long blocker version lists:** show the compact range (e.g. `17.5–18.2`, `125–156`) using the min and max version; keep the full version list in a tooltip/details disclosure or link to the math.
- **Region and device:** production should expose region/device controls in the "Show your math" inspector. If a region has only `all`, show that clearly; never add `all` shares to RUM device slices. For the homepage comp keep `global / all devices` fixed and print it in the metric footnotes.
- **Number formatting:** always two decimals (`88.78%`, `0.42%`), tabular numerals, `–` for version ranges, `→` only as an icon/SVG, never a minus sign.
- **Copy edge:** "1 blocker" vs "N blockers"; count pill uses tabular mono; hide count when zero.
- **Theme:** fading colors over 150ms is fine; no view-transition clip is required for the comp, but reuse `GThemeSwitcher`'s view transition in production.

---

## 5. Responsive behaviour

| Width                | Layout                                                                                                                                                     |
| -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **1440px**           | Full worksheet hero fits in 900px: H1 on two lines, action row, complete report card ending ~889px. Two-column sections.                                   |
| **1080px and below** | All two-column content grids (how, blockers, feeds, sources) and the goal strip stack to one column; the lesson header returns to stacked title + sub.     |
| **1024px**           | Nav still visible (>880); stacked content grids; first viewport fits the report card (~890px).                                                             |
| **880px and below**  | Desktop nav and header CTA hide; burger appears; theme switcher remains; mobile overlay nav.                                                               |
| **768px**            | Hero still two-line H1 with inline fields; report card two-column metrics stay side-by-side until 760px; snapshot strip wraps.                             |
| **760px and below**  | Hero fields and chips flow; report top row stacks; metrics stack with a horizontal divider; gradebook becomes stacked cards; footer legal stacks.          |
| **390px**            | Header brand + theme switcher + burger fit; H1 at `2.3rem`; sheet padding 1rem; target metric visible in the first viewport, native metric below the fold. |
| **320px**            | Compact header rules (smaller mark/wordmark, 1.85rem theme buttons, tighter gaps) keep the row within 320px; sample chips wrap one per row.                |

Verified with headless Chrome at 320, 360, 390, 768, 1024, 1280 and 1440: no horizontal overflow at any width. Touch targets: primary buttons are ~44px tall; sample chips are ~30px tall; theme buttons are 36px on desktop, 33px at <=420px and 30px at <=340px. All clear the 24px WCAG 2.5.8 AA minimum, but the chips and compact theme controls are below the 44px comfort target — give them 40–44px hit areas on coarse pointers in the Vue port.

---

## 6. Accessibility, motion and content rules

- **Headings:** one `<h1>` (the question), `<h2>` per section, `<h3>` for card titles; sections use `aria-labelledby`.
- **Live results:** wrap the verdict badge + lead in `role="status"` / `aria-live="polite"` (or `aria-atomic="true"` on a concise container); don't put `aria-live` on the entire 500px report card. Announce "Needs a lifejacket. Target coverage 88.78%, native coverage 93.43%. 1 blocker: iOS Safari 17.5–18.2." via a visually hidden live region if needed.
- **Meters:** each bar uses `role="img"` with `aria-label="Target coverage: 88.78 percent"` plus the visible numeric value and plain-language definition. If a `<meter>`/`<progress>` is used instead, give it an accessible name and text fallback. No tooltip-only data.
- **Contrast:** every visible text node was checked in both themes against its computed background using the oklab→sRGB conversion; zero failures below 4.5:1 (3:1 large) remain. Key pairs: mint ink/mint 8.28; yellow ink/yellow 10.64; coral ink/coral 8.5; corbeau/gold-star 13.34; dark link #FF8466/graphite 4.81; orange/corbeau 6.79; footer legal 80% white/graphite 6.39.
- **Status:** never colour alone — shape (pill vs ticket vs seal) + icon (star, lifebuoy, steam, info) + explicit text label.
- **Focus:** global 2px `--g-focus-ring` outline with 2px offset; fields use 3px focus-within ring; theme buttons use orange ring inside the dark header. Skip link is first in tab order. The gradebook scroll region is focusable with an accessible label.
- **Fields:** both inputs are wrapped in labels with `<span class="sr-only">` naming them; `aria-describedby` points to the screen-reader hint; Enter submits; datalist suggests options.
- **Mascot & decorative icons:** Dot the lifebuoy, hatch strips, target rings, chevrons/icons inside buttons are `aria-hidden="true"`; links with external icons still have text labels.
- **Motion:** one authored moment — verdict stamp + bar fill (550ms / 340ms, exponential ease-out). Theme switch uses the existing `GThemeSwitcher` view transition. `prefers-reduced-motion: reduce` collapses transitions/animations to 0.01ms and turns off smooth scrolling.
- **Content rules:** coverage numbers always paired with "estimates, never measurements of your own visitors"; label the demo digest synthetic; never imply production feeds have events today; include the full attribution/disclaimer links near any coverage claim; keep all Baseline/W3C/Cloudflare independence language verbatim from PRODUCT.md.

---

## 7. Build plan and dependencies

### 7.1 What the homepage needs from the app

1. **Readiness evaluation in the browser.** The deployed Worker currently exposes `/api/health`, `/api/meta`, `/api/usage`, `/api/feed` and `/features/<id>`. The hero check needs a web-callable evaluation path. Recommended: add a thin `GET /api/check?q=<query>&feature=<id|alias>&region=global&device=all&minCoverage=<n>` to the Worker that reuses `@graficos/shiptarget-core` (`evaluateFeature`), returning `{ feature: { id, name, description, baseline }, ready, targetCoveragePct, nativeCoveragePct, totalUsagePct, unattributedSharePct, targetCount, blockers: [...], errors?: [...] }`. Cache it with the snapshot hash like `/api/feed`.
   - Alternative for a static homepage: bundle a prebuilt index for the four sample features and link every other query to the Worker, but that makes the primary action a demo rather than the real tool. Prefer the endpoint.
2. **Feature search list.** `/api/meta` does not list feature names today. Add a compact `GET /api/features?query=` or include a 1,244-item index JSON (~40–80 KB gzipped) loaded lazily when the feature field is focused. Resolve aliases through the engine; show canonical names.
3. **Primary CTA depends on that decision.** If the live check ships now, `Check this feature` is the primary action everywhere. If the page launches before `/api/check`, change the hero primary action to `Open a live feed` or `Explore features` and make the report card clearly labelled as precomputed sample results; do not keep a fake live check.
4. **Vue 3 + TypeScript + Vite+** is already the `apps/web` stack and matches `@graficos/g-*` (Vue 3 packages, CSS tokens). If the framework changes, port the token CSS and component styles; do not mix runtime systems.

### 7.2 Suggested component split for `apps/web`

- `AppHeader` (GHeader + brand slot + GThemeSwitcher + mobile nav)
- `HeroCheck` (worksheet meta, question form, sample chips)
- `ReadinessReport` (verdict, Dot mascot, metrics, blockers, math link)
- `SnapshotStrip`
- `TwoNumbersSection` (definitions + worked ledger + goal strip)
- `BlockersSection` (intro + gradebook)
- `CalmFeedsSection` (event list, feed facts, digest slip, feed URL block)
- `SourcesSection` (copy + works cited)
- `ClosingCta` + `AppFooter`
- Shared: `StatusBadge`, `CoverageMeter`, `DotMascot` (SVG), `FeedUrlBlock`, `CopyButton`

Keep production copy in a typed content module; keep the numbers from the API where possible. The four example rows in the gradebook can come from the same `/api/check` or a static snapshot of the 28 Dec 2026 results, with their snapshot key recorded.

### 7.3 Design-system work (see [DESIGN.md](./DESIGN.md) for full detail)

- **Adopt now:** `@graficos/g-theme` 0.2.x tokens + base CSS, `GThemeSwitcher`, `GButton`, `GHeader`, `GFooter` (or its tokens), `GTag` for pills, `GPatternEdges`/the hatch motif, dashed panels. `apps/web/package.json` already includes `g-tag`, `g-theme`, `g-theme-switcher`.
- **Upstream candidates:** `GStatusBadge` (ready / lifejacket / pending, shape + icon + label), `GMeter` (accessible coverage bar with value/label/tone), `GField` / `GCombobox` (ink-dashed field + orange chevron tile), `GSeal`/sticker badge, `GFooter` grouped variant, accessibility fix for dark link colour (`#FF8466`) and an audit of sub-12px mono labels in the existing packages.
- **Keep ShipTarget-local:** ReadinessReport, Gradebook, Digest slip, Works-cited list, Dot mascot, feed URL block.
- **Typography loading:** load only Montserrat italic 900, IBM Plex Sans 400/500/600/700, IBM Plex Mono 400/500/600/700. Self-host before launch if privacy/performance budgets require it.

### 7.4 Implementation phases

1. **Foundations:** token CSS (graficos + extensions), fonts, base layout, header/footer, theme switching. Verify light/dark at 1440/390.
2. **Hero + check API:** `/api/check` + feature index; build the question form + report card with all states in §4; URL state; live region; focus/keyboard. This is the largest slice and the one to user-test first.
3. **Proof sections:** snapshot strip, two-numbers section with worked example and optional goal input; gradebook from the same data; verify copy against README.
4. **Feeds section:** digest slip with clear sample labeling; wire format/cadence controls to build a real feed URL; copy button; open-live-feed and docs links.
5. **Sources/CTA/footer:** exact attribution, licences and disclaimer; check with data-licence owner/legal before launch; make all `/api/meta` and `/api/usage` links live.
6. **Hardening:** 320–1440 sweeps, dark mode, reduced motion, screen-reader pass, Lighthouse performance (fonts + SVG only, no heavy images), verify link targets resolve and no invented claims.

---

## 8. Assumptions and open decisions

- **No human discovery interview was run for this delegated plan.** Assumptions come from `apps/web/PRODUCT.md`, the README and live API evidence. Confirm the three items below before the Vue port is treated as final.
- **Primary action:** should the hero be the real checker on day one (add `/api/check`, recommended) or show precomputed examples and lead with a live feed until the checker exists? This changes the hero labels, CTA and API scope.
- **Product name and mark:** "ShipTarget" is still a working title. The lifebuoy mark and Dot mascot are proposals authored for this direction; they are text/SVG so they can be renamed or replaced cheaply.
- **Tone calibration:** "Needs a lifejacket / Use a fallback" is taken directly from PRODUCT.md's voice notes. If legal or brand wants softer/harder wording, keep the same badge shapes and only change the label strings.
- **Design-system boundary:** this plan extends graficos.net tokens locally and proposes upstream components. Upstreaming changes to `graficos-ui` needs its own release decision; ShipTarget should not wait on it to ship.
- **Data freshness in copy:** "28 Dec 2026", "1,244 features", "240 regions", "153 device slices", "5 open data sources" are tied to the current snapshot. The production page must render the latest snapshot date and counts from `/api/meta`, not hard-code them.
- **Dependencies at the API edge:** adding `/api/check` touches the Worker and core package, so it belongs in the implementation plan, not just the frontend. No account, billing, CLI or Oxlint claims should appear until built.
- **Fonts:** the comp loads Google Fonts for convenience (same as ui.graficos.net); self-host before launch if desired.
- **Detector status:** `impeccable detect` on the comp reports one warning — `overused-font` for Montserrat — which is pinned by the cited ui.graficos.net design system. Three content advisories are deliberate and documented: the hero workbook grid and the two graficos-style repeating-stripe hatches. No tiny-text, contrast, cramped-padding or aphoristic-copy findings remain. Once `docs/design/DESIGN.md` sits beside the comp, the detector also emits advisory design-system token-drift notes for small ad-hoc values in the comp CSS (2–3px radii, intermediate font sizes and mixed tints not enumerated in the seed frontmatter); fold those into the token file if strict token parity is required.
