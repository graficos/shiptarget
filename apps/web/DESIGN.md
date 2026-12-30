---
name: ShipTarget
description: A calm browser support answer desk built on the graficos.net design system.
colors:
  corbeau: "oklab(19.12% 0.0046 -0.0175)"
  blue-graphite: "oklab(34.54% 0.0059 -0.0108)"
  dark-ages: "oklab(68.15% 0.0022 -0.0161)"
  often-orange: "oklab(71.5% 0.1481 0.1039)"
  lush-aqua: "oklab(36.8% -0.0426 -0.0715)"
  perfect-white: "oklab(95.07% 0.0021 0.0006)"
  white: "#ffffff"
  ready-ink: "#0b5a45"
  ready-bg: "#d5f0e3"
  ready-line: "#13805f"
  fallback-ink: "#7a4400"
  fallback-bg: "#ffe2b8"
  fallback-line: "#c46a00"
  lifejacket-yellow: "#ffe08a"
  yellow-ink: "#3d2a00"
  chalk-mint: "#cdefd9"
  mint-ink: "#0b4a36"
  eraser-coral: "#ffd0c4"
  coral-ink: "#6a1b09"
  gold-star: "#ffd76a"
  sky-pencil: "#c6e8f5"
  sky-ink: "#0c3b52"
  night: "#24222a"
  night-inset: "#1b1a21"
typography:
  display:
    fontFamily: "Lexend, ui-sans-serif, system-ui, sans-serif"
    fontSize: "3.9rem"
    fontWeight: 700
    lineHeight: 1.03
    letterSpacing: "-0.025em"
  headline:
    fontFamily: "Lexend, ui-sans-serif, system-ui, sans-serif"
    fontSize: "2.35rem"
    fontWeight: 700
    lineHeight: 1.1
    letterSpacing: "-0.02em"
  body:
    fontFamily: '"IBM Plex Sans", ui-sans-serif, system-ui, sans-serif'
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.6
  label:
    fontFamily: '"IBM Plex Mono", ui-monospace, monospace'
    fontSize: "0.72rem"
    fontWeight: 600
    lineHeight: 1.3
    letterSpacing: "0.14em"
  data:
    fontFamily: '"IBM Plex Mono", ui-monospace, monospace'
    fontSize: "0.75rem"
    fontWeight: 500
    lineHeight: 1.5
rounded:
  sm: "3px"
  md: "0.25rem"
  full: "9999px"
spacing:
  xs: "0.25rem"
  sm: "0.5rem"
  md: "1rem"
  lg: "1.75rem"
  section: "4.25rem"
components:
  button-primary:
    backgroundColor: "{colors.often-orange}"
    textColor: "{colors.corbeau}"
    rounded: "{rounded.md}"
    padding: "0.75rem 1.75rem"
    typography: "{typography.body}"
  button-dashed:
    backgroundColor: "color-mix(in oklab, {colors.often-orange} 10%, transparent)"
    textColor: "{colors.corbeau}"
    rounded: "{rounded.md}"
    padding: "0.5rem 1.1rem"
  stamp-ready:
    backgroundColor: "{colors.ready-bg}"
    textColor: "{colors.ready-ink}"
    rounded: "{rounded.md}"
    padding: "0.38rem 0.68rem"
    typography: "{typography.headline}"
  stamp-fallback:
    backgroundColor: "{colors.fallback-bg}"
    textColor: "{colors.fallback-ink}"
    rounded: "{rounded.md}"
    padding: "0.38rem 0.68rem"
    typography: "{typography.headline}"
  badge-lifejacket:
    backgroundColor: "{colors.lifejacket-yellow}"
    textColor: "{colors.yellow-ink}"
    rounded: "{rounded.md}"
    padding: "0.42rem 0.8rem"
  badge-ready:
    backgroundColor: "{colors.chalk-mint}"
    textColor: "{colors.mint-ink}"
    rounded: "{rounded.full}"
    padding: "0.42rem 0.8rem"
  badge-pending:
    backgroundColor: "{colors.eraser-coral}"
    textColor: "{colors.coral-ink}"
    rounded: "{rounded.md}"
    padding: "0.42rem 0.8rem"
  input:
    backgroundColor: "{colors.white}"
    textColor: "{colors.corbeau}"
    rounded: "{rounded.md}"
    padding: "0.65rem 0.75rem"
    typography: "{typography.body}"
---

# Design System: ShipTarget

## Overview

**Creative North Star: "The Calm Readiness Desk" (Utopian Scholastic)**
ShipTarget pairs the graficos.net g-* system with Utopian Scholastic warmth (maps, museum accession tags, archival ledger marks, encyclopedia reference plates and honest arithmetic): a dark graphite header, one orange action, Lexend 700 page titles, IBM Plex Sans prose and IBM Plex Mono for data. Notifications and watch feeds are a primary product pillar, giving developers calm, scheduled milestones ("ready" and "unblocked") rather than release firehoses.

The brand mark is the **Ready Stamp**: a tilted (-6°) rounded-square verdict tile with a bold check cut out in negative space. It is a solid boolean vector shape (zero strokes) that scales with 100% clarity down to 16 px, works in pure monochrome (black, white, or Often Orange tile), and remains valid independent of any product name changes. The brand mascot is the **Paper Boat** (`docs/design/mascot/` and `/mascot/` on web): folded from graph paper with rain galoshes, holding the Ready Stamp in one hand and an alert bell in the other. It stars in empty states (maps & quills), errors (raincoat & weather report), dispatches (courier satchel & bell), and scholastic status accessories (postal stamps, transit tickets, brass compass).

The app pages use a separate VS Code-style shell with an activity rail, top bar, scrollable tool canvas, side panel and status bar, so tools can grow without crowding the public pages. The app has two tools today: a calm readiness inspector with clear target controls, a searchable feature list and a readable result, and a static Fallbacks and polyfills reference. Notifications open in a side panel from the activity rail or top bar and share the inspector watch state. Fluent UI System Icons carry the tool actions, search, verdicts and blockers under unplugin-icons. The public pages keep paper example and form cards, a dark company band and small pastel status marks.

The visual authority is the graficos.net design system (`@graficos/g-theme`, g-tag, g-theme-switcher), extended here with ShipTarget status tones, night surfaces, app chrome, documentation tables and accessible form fields. Tokens live in `src/styles/theme.css` and `src/styles/home.css`.

**Key Characteristics:**

- Graphite and warm-white grounds with Often Orange reserved for actions and active states.
- Ready Stamp imagotype (-6° tilted verdict tile with boolean check cutout) paired with Lexend 700 logotype.
- Lexend 700 titles, IBM Plex Sans prose and IBM Plex Mono data and labels.
- Utopian Scholastic decorative motifs: map coordinates, museum accession markers, catalog plates and archival stamps. On Home they appear as three small `aria-hidden` background notes in Often Orange, Lush Aqua (`--st-data-target`) and Gold Star: a delicate dashed old-map shipping track in the hero's top-right margin, a large faded monotone compass rose bleeding off the steps section's bottom-right corner, and a tilted postal stamp by the data heading that postmarks the latest published snapshot (`/api/meta`, falling back to the bundled date). They sit behind section content and hide below 960px.
- Notifications and change feeds as a primary product pillar.
- Separate app shell with activity rail, top bar, side panel and status bar for tools.
- Inspector and Notifications never share one packed view: Notifications lives in a side panel.
- Fluent UI System Icons via unplugin-icons, plus a static Fallbacks and polyfills reference.
- Status badges pair shape, icon and text. Forms use visible labels, 48px controls and clear error text.

## Colors

Warm, high-contrast graphite neutrals with an orange action accent, deep aqua links and a small status palette of mint, buoy yellow and eraser coral.

### Primary

- **Often Orange** (`oklab(71.5% 0.1481 0.1039)`, `#FF714E`): primary actions, active target pill, active nav underline, focus rings in dark mode, dashed form callout.
- **Corbeau** (`oklab(19.12% 0.0046 -0.0175)`, `#13131C`): ink on orange, dark header and footer, selected feature row in light mode.
- **Blue Graphite** (`oklab(34.54% 0.0059 -0.0108)`, `#3A383F`): light-mode header, footer and company band ground, dark-mode page background.

### Secondary

- **Lush Aqua** (`oklab(36.8% -0.0426 -0.0715)`, `#004466`): links, docs nav links and target-coverage meter fill in light mode.
- **Perfect White** (`oklab(95.07% 0.0021 0.0006)`, `#F0EEEE`): page text in dark mode, paired with `#FFFFFF` for elevated light surfaces.

### Tertiary (status palette)

- **Ready (kelp mint)** `#D5F0E3` ground, `#0B5A45` ink, `#13805F` line: Ship it! stamp and ready badge.
- **Fallback (buoy amber)** `#FFE2B8` ground / `#7A4400` ink / `#C46A00` line: Use a fallback and Below coverage bar states.
- **Lifejacket yellow** `#FFE08A` ground / `#3D2A00` ink: Needs a lifejacket badge and blocker chips.
- **Eraser coral** `#FFD0C4` ground / `#6A1B09` ink: fail-closed note and pending states.
- **Night** `#24222A` and **night inset** `#1B1A21`: dark code wells where white mono text stays readable in both themes.

### Named Rules

**The Two-Ink Rule.** Pastel status grounds never use white or grey text. Pair each soft background with its deep ink and a matching line, and add a shape, icon and text label so status never relies on colour alone.

**The Orange-Reserve Rule.** Often Orange marks primary actions, active selections, the nav underline and the waitlist highlight. Wide surfaces stay graphite, paper or a status tint.

**The Estimate-Honesty Rule.** Any sample coverage figure carries a nearby line that says it is an estimate from the snapshot and does not measure your own visitors. Synthetic examples stay labelled.

## Typography

**Display / Body / Label-Mono Fonts:** Lexend 700 for page titles, the wordmark and section headings; IBM Plex Sans 400-700 for body copy, controls and tables; IBM Plex Mono 400-700 for Browserslist queries, data, URLs and labels.

### Hierarchy

- **Display** (Lexend 700, `clamp(2.5rem, 4.8vw, 3.9rem)`, line-height 1.03, tracking -0.025em): page h1 on the home and waitlist pages.
- **Headline** (Lexend 700, `clamp(1.75rem, 2.9vw, 2.35rem)`, line-height 1.1): section headings on Home, Docs and the company band.
- **Title** (IBM Plex Sans 700, 1.02-1.18rem): feature name, example card title, step headings, form card title.
- **Body** (IBM Plex Sans 400/500, 0.95-1.08rem, line-height 1.55-1.65, measure 62-66ch): prose, lists and table cells.
- **Label / Mono** (IBM Plex Mono 500-700, 0.72-0.78rem; uppercase tracking 0.14em for `.st-label`): field captions, chips, table headers, coverage notes and URLs.

### Named Rules

**The Mono-Is-For-Math Rule.** Use IBM Plex Mono for queries, coverage numbers, code, URLs, timestamps and labels. Use IBM Plex Sans for sentences. Lexend 700 sets page titles, the wordmark and stamps, never body copy.

**The Twelve-Pixel Floor Rule.** Functional UI text stays at 11px or larger. Body and meta copy stays at 12px or larger.

## Layout

A centred `80rem` container with `clamp(1.125rem, 4vw, 3rem)` side padding and a sticky `4rem` header. Sections use `4.25rem` vertical padding with `1rem` to `1.75rem` internal rhythm.

- **Home:** two-column hero (`1.08fr / 0.92fr`) with the offer on the left and one example result card on the right; a two-column explanation section (`1fr / 1fr`); a dark full-width company band with copy and two actions; a short data section at `68ch`; footer.
- **App shell (`/app`):** fixed viewport grid with a dark `3.25rem` activity rail, a `2.75rem` top bar, a scrollable tool canvas, an optional `25rem` right side panel, and a status bar. The rail holds Inspector, Fallbacks and Notifications, plus Docs and Back to site at the bottom. The side panel is a column on desktop and a fixed overlay that clears the rail below `960px`. The tool canvas is the only scrolling region.
- **Inspector (`/app`, Beta):** a target and audience control bar above a two-column grid with a searchable feature list (`13-15rem`) and a border-free result canvas. The result canvas holds the feature head, rotated verdict stamp, two coverage metrics, sample note, blocker rows and links. Below `48rem` of tool width the grid stacks.
- **Fallbacks (`/app/fallbacks`):** a static reference in a three-column row list (feature, approach, package and licence) that stacks at `960px`.
- **Docs (`/docs`):** `13.5rem` sticky on-page navigation beside a `62rem` content column. Tables sit in scrollable regions with `min-width: 40rem`.
- **Waitlist (`/waitlist`):** soft orange hero band, then `1.08fr / 0.92fr` columns with the plan details and self-host section on the left and the form card plus steps on the right.

Breakpoints: `960px` stacks home hero, docs navigation, waitlist columns and fallback rows, and turns the app side panel into an overlay; `880px` swaps the public header links and CTA for the menu button; `760px` collapses two-column grids, form rows and metric columns; `520px` collapses panel controls and stacks the notify input.

## Elevation & Depth

Two elevation families, no decorative blur or glass. Paper sheets use a hairline border and a soft downward sheet shadow. Stamps and badges use a short offset lift. Night panels (feed URL) are flat and inset-dark. The GThemeSwitcher keeps its built-in translucent pill and view transition.

**Shadow Vocabulary**

- Paper sheet: `0 18px 36px -26px rgb(19 19 28 / 0.5), 0 1px 2px rgb(19 19 28 / 0.06)` for the example card, waitlist form card, ledger, gradebook and docs tables.
- Workbench panel: `0 1px 0 color-mix(in oklab, var(--g-color-blue-graphite) 14%, transparent), 0 28px 50px -30px color-mix(in oklab, var(--g-color-corbeau) 52%, transparent)` for the query inspector and notification builder.
- Badge lift: `drop-shadow(0 2px 2px rgb(19 19 28 / 0.22))` for status badges. Stamp lift uses a 3px offset in the status line colour.

Dark mode deepens shadows and shifts paper surfaces to corbeau. Borders lighten to `color-mix(perfect-white 16-34%, transparent)`.

## Shapes

Base radius is `0.25rem` (`--g-radius`), with `3px` for inline code and chips and `9999px` for pills, the theme switcher and ready badges. Borders are `1px` hairlines or `1.5px-2px` ink outlines on badges and stamps. Dashed strokes mark workbench focus panels, the waitlist steps card and decorative accent borders. Signature forms: Ready Stamp brand mark (tilted rounded tile with negative-space check), slightly rotated fallback stamp, paper cards and table rows separated by hairline rules.

## Components

- **Buttons:** GButton-style solid (Often Orange ground, corbeau text, 700 sans, 0.25rem radius) for primary actions; dashed (`often-orange` border, 10% tint) for secondary actions; dark and on-accent variants on dark and orange surfaces. Hover swaps solid to corbeau or perfect-white. Focus-visible uses a 2px `--g-focus-ring` outline with 2px offset. Disabled drops to 50% opacity.
- **Navigation:** One dark header with the Ready Stamp brand mark (Often Orange tile with negative-space check) and Lexend 700 wordmark, Primary nav list, theme switcher, waitlist CTA and menu button. The current page is marked with `aria-current="page"` and an orange underline plus heavier weight, never colour alone. Mobile uses a full-screen menu with the same links.
- **Status badges and stamps:** Ready (`badge--ready` pill with star), Needs a lifejacket (`badge--lifejacket` with lifebuoy), Below coverage bar (`badge--pending` with steam), each with text. The verdict uses `.stamp`, a rotated Lexend 700 box with a 0.34s stamp-in that respects reduced motion.
- **App shell:** Dark activity rail with icon buttons, orange active state and a left marker. The top bar carries the current tool name with a Beta pill, snapshot date, theme switcher and Notifications toggle with a Beta pill. The status bar shows sample estimate copy, data source links and a Legal and data notes disclosure with the live disclaimer and Independence statement. The panel opens with focus, closes on Escape, close button or backdrop, and returns focus to its trigger.
- **Inspector:** Browserslist target radio pills in the control bar, active in orange, plus region and device selects and a coverage range with an Off or minimum output. The feature sidebar has filter tabs (All, Ready, Fallback), a search field with a Fluent search icon, and feature rows with a check or warning icon that invert when selected. The result canvas holds the feature name, blurb and Baseline tag, rotated verdict stamp, two coverage metrics, sample note, blocker rows with unblocker values, and links.
- **Fallbacks reference:** A static searchable row list with feature name, Baseline label and id, fallback approach, polyfill package link with licence pill and caveat, or an explicit no-polyfill-listed note, plus a feature page link. A top note says the engine does not test or endorse these packages.
- **Notifications panel:** A side panel with a header and close button. It holds a mono "Notify me when" field, three sample chips, an applied-settings strip, watch settings (target, region, device, watched browser, cadence, format, coverage range), a device slice note and a night inset URL well with Copy, Open feed and Check response actions.
- **Notification illustrations & travel motifs:** Dashed arrows, trajectory curves, nautical trade routes, and travel/expedition references (courier bags, postmarks, wax seals, compass bearings, transit tickets, weather charts). These motifs will be used to author future illustrations for feed builders, delivery states, threshold alerts, and empty states as notification capabilities expand.
- **Icons:** Fluent UI System Icons via `unplugin-icons/vite` and `@iconify-json/fluent`. Decorative icons are hidden from assistive technology. Icon-only controls carry aria-label and title text.
- **Home example card:** A white paper sheet with an "Example result" label, real feature result, ready verdict stamp, a definition list of target audience coverage, global stats coverage, blocker and unblocker, and a sample aggregate stats note.
- **Docs tables and definition rows:** `.docs-table` sits inside a focusable scroll region, uses `<caption>` and scoped headers, and renders mono data cells. Definition rows pair labels with mono values. Docs text is capped at 62-66ch.
- **Forms:** Waitlist fields use visible labels, required markers, 48px minimum controls at 1rem or more, autocomplete hints, `aria-invalid` and conditional error messages linked by `aria-describedby`. Validation runs on blur and submit, errors clear on input, failed submit moves focus to the first invalid field and uses one polite live region. Status messages appear in a `role="status"` box.
- **Footer:** Dark band on public pages with brand, three link columns, data source attribution, live API disclaimer and the full Independence statement.

## Do's and Don'ts

### Do:

- **Do** keep the g-* base palette and type tokens (corbeau, blue-graphite, often-orange, lush-aqua, perfect-white; Lexend 700; IBM Plex Sans and Mono) and add ShipTarget tokens with the `--st-` prefix.
- **Do** separate the public pages (Home, Docs, Waitlist) from the app shell (Inspector, Fallbacks, Notifications side panel).
- **Do** keep the inspector to one tool per view and put Notifications in a side panel instead of beside it.
- **Do** use Fluent UI System Icons from unplugin-icons for tool actions and data state, with aria-hidden on decorative icons and aria-label or title on icon-only controls.
- **Do** pair status colours with shape, icon and text, and keep deep ink on pastel grounds.
- **Do** show aggregate global stats with a nearby note and keep the two coverage numbers separate.
- **Do** mark the current page and current tool with `aria-current` or `aria-expanded` plus a visual indicator beyond colour.
- **Do** respect `prefers-reduced-motion` and keep focus-visible rings on every interactive control.

### Don't:

- **Don't** place the query inspector and the notifications builder in the same view.
- **Don't** add stickers, repeated hatch strips, decorative labels or layers of small details beyond the three documented Home background motifs (dashed route, compass rose, postal stamp).
- **Don't** use white or pale text on pastel status backgrounds.
- **Don't** use Often Orange as a page wash.
- **Don't** use Lexend for body copy, tables or code.
- **Don't** use em dashes, semicolons, decorative emojis or "it is X, not Y" phrasing in UI copy.
- **Don't** merge `all` and device slices or call aggregate global stats measurements of a visitor's own audience.
- **Don't** present the static fallback list as engine-tested or as a complete polyfill catalogue.
- **Don't** collect waitlist emails, take payment or imply affiliation with Google, W3C, WebDX, Baseline, caniuse, Statcounter, Cloudflare, Akamai or RUM Archive before the privacy notice and opt-in flow are live.
