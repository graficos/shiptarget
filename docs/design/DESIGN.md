---
name: ShipTarget
description: The Readiness Report Card — the graficos.net design system extended with Utopian Scholastic warmth for browser-readiness answers.
colors:
  corbeau: "#13131c"
  blue-graphite: "#3A383F"
  dark-ages: "#9698A3"
  often-orange: "#FF714E"
  lush-aqua: "#004466"
  perfect-white: "#F0EEEE"
  white: "#FFFFFF"
  chalk-mint: "#CDEFD9"
  mint-ink: "#0B4A36"
  lifejacket-yellow: "#FFE08A"
  yellow-ink: "#3D2A00"
  eraser-coral: "#FFD0C4"
  coral-ink: "#6A1B09"
  gold-star: "#FFD76A"
  sky-pencil: "#C6E8F5"
  sky-ink: "#0C3B52"
  dark-link: "#FF8466"
  dark-data-target: "#7CC8E3"
typography:
  display:
    fontFamily: "Lexend, ui-sans-serif, system-ui, sans-serif"
    fontSize: "4.35rem"
    fontWeight: 700
    lineHeight: 1.06
    letterSpacing: "-0.025em"
  headline:
    fontFamily: "Lexend, ui-sans-serif, system-ui, sans-serif"
    fontSize: "3.15rem"
    fontWeight: 700
    lineHeight: 1.04
    letterSpacing: "-0.025em"
  title:
    fontFamily: "Lexend, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.45rem"
    fontWeight: 700
    lineHeight: 1.1
    letterSpacing: "-0.015em"
  body:
    fontFamily: "IBM Plex Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.62
    letterSpacing: "0em"
  body-small:
    fontFamily: "IBM Plex Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: "0em"
  label:
    fontFamily: "IBM Plex Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "0em"
  label-mono:
    fontFamily: "IBM Plex Mono, ui-monospace, monospace"
    fontSize: "0.75rem"
    fontWeight: 600
    lineHeight: 1.45
    letterSpacing: "0.06em"
  data-xl:
    fontFamily: "IBM Plex Mono, ui-monospace, monospace"
    fontSize: "2.7rem"
    fontWeight: 600
    lineHeight: 1
    letterSpacing: "-0.04em"
  data-lg:
    fontFamily: "IBM Plex Mono, ui-monospace, monospace"
    fontSize: "2.2rem"
    fontWeight: 600
    lineHeight: 1
    letterSpacing: "-0.04em"
  data-md:
    fontFamily: "IBM Plex Mono, ui-monospace, monospace"
    fontSize: "1.4rem"
    fontWeight: 600
    lineHeight: 1.15
    letterSpacing: "-0.03em"
  code:
    fontFamily: "IBM Plex Mono, ui-monospace, monospace"
    fontSize: "0.875rem"
    fontWeight: 500
    lineHeight: 1.55
    letterSpacing: "0em"
rounded:
  sheet: "4px"
  seal: "9999px"
  pill: "9999px"
spacing:
  "2xs": "4px"
  xs: "8px"
  sm: "12px"
  md: "16px"
  lg: "24px"
  xl: "32px"
  "2xl": "48px"
  "3xl": "76px"
components:
  button-primary:
    backgroundColor: "{colors.often-orange}"
    textColor: "{colors.corbeau}"
    rounded: "{rounded.sheet}"
    typography: "{typography.label}"
    padding: "12px 28px"
  button-primary-hover:
    backgroundColor: "{colors.corbeau}"
    textColor: "{colors.perfect-white}"
    rounded: "{rounded.sheet}"
  button-dashed:
    backgroundColor: "color-mix(in oklab, {colors.often-orange} 10%, transparent)"
    textColor: "{colors.corbeau}"
    rounded: "{rounded.sheet}"
    padding: "12px 28px"
  button-dark:
    backgroundColor: "{colors.corbeau}"
    textColor: "{colors.white}"
    rounded: "{rounded.sheet}"
    padding: "12px 28px"
  field:
    backgroundColor: "{colors.white}"
    textColor: "{colors.corbeau}"
    rounded: "{rounded.sheet}"
    typography: "{typography.data-md}"
    padding: "8px 18px"
  badge-ready:
    backgroundColor: "{colors.chalk-mint}"
    textColor: "{colors.mint-ink}"
    rounded: "{rounded.pill}"
    typography: "{typography.label}"
    padding: "7px 13px"
  badge-lifejacket:
    backgroundColor: "{colors.lifejacket-yellow}"
    textColor: "{colors.yellow-ink}"
    rounded: "{rounded.sheet}"
    typography: "{typography.label}"
    padding: "7px 13px"
  badge-pending:
    backgroundColor: "{colors.eraser-coral}"
    textColor: "{colors.coral-ink}"
    rounded: "{rounded.sheet}"
    typography: "{typography.label}"
    padding: "7px 13px"
  sheet:
    backgroundColor: "{colors.white}"
    textColor: "{colors.corbeau}"
    rounded: "{rounded.sheet}"
    padding: "18px 22px"
  seal:
    backgroundColor: "{colors.gold-star}"
    textColor: "{colors.corbeau}"
    rounded: "{rounded.seal}"
    size: "134px"
---

# Design System: ShipTarget

> Directional seed for `apps/web`, built on the [graficos.net design system](https://ui.graficos.net/) (`@graficos/g-theme` 0.2.0 and siblings). Promote this file to `apps/web/DESIGN.md` when the team adopts it. The homepage application of this system is in [HOMEPAGE_PLAN.md](./HOMEPAGE_PLAN.md).

## Overview

**Creative North Star: "The Readiness Report Card"**

ShipTarget is the optimistic report card a release team wishes it had in school: a friendly workbook that answers "Can everyone in my target use this feature?", shows its working in the margin, and hands every "not yet" a due date. It inherits the graficos.net design system — graphite chrome, cool perfect-white paper, often-orange ink for action, lush-aqua links, dashed boxes, hatched strips, IBM Plex Sans/Mono and Lexend 700 — and extends it with Utopian Scholastic warmth (maps, museum tags, archival plates, encyclopedia entries). The brand mark is the Ready Stamp (a tilted -6° verdict tile with a negative-space check cut out); the brand mascot is developed separately for badges and illustrations. Notifications and change feeds are a primary product pillar.

The tone is warm and exact. Numbers are set in tabular IBM Plex Mono, framed like marks in a gradebook; headings are big, italic and encouraging. Nothing is militaristic, alarmist, or fear-driven. A blocked result is a "lifejacket" or a browser with a due date, never a failure.

**Key Characteristics:**

- Paper-and-chalk palette: light drawing paper (`#F0EEEE`), white sheets, graphite bands, often-orange accents.
- Montserrat 900 italic for questions, verdicts and seals; IBM Plex Mono for data, queries and measurements; IBM Plex Sans for explanations.
- Dashed orange panels and 10px hatched strips taken from `GDashedBox`, `GSectionTitle` and `GPatternEdges`.
- Flat paper sheets separated by 1px borders and restrained soft shadows; stickers and seals carry a small offset shadow.
- Status never relies on colour alone: ready = pill + star + "Ship it!"; blocked = ticket + lifebuoy + "Needs a lifejacket"; pending = ticket + steam + "Still baking"/"Below your … goal".
- One authored motion: the verdict stamps in when an answer changes. No scattered scroll reveals.

## Colors

The palette is graficos.net's seven brand colours plus four pastel status fills, their deep ink pairs, and one dark-mode link correction. Every body-text pair listed below passes WCAG AA (4.5:1 or better).

### Brand palette (inherited, unchanged)

- **Corbeau** (`#13131c`): primary light-mode text, button hover fill, dark-mode elevated surfaces.
- **Blue Graphite** (`#3A383F`): header and footer chrome, chalkboard band in light mode, dark-mode page ground.
- **Often Orange** (`#FF714E`): the brand action colour. Use as solid button fill, dashed panel borders, hatch strips, native-coverage bars and seals. Never use it for small text on the light paper ground (2.35:1); in light mode use **Lush Aqua** for links.
- **Lush Aqua** (`#004466`): links, focus rings and target-coverage bars in light mode.
- **Perfect White** (`#F0EEEE`), **White** (`#FFFFFF`): light-mode page ground and sheet surfaces; dark-mode text and the white sticker backing.
- **Dark Ages** (`#9698A3`): reserved for the parent library; not used for new ShipTarget text.

### Status and data extensions

- **Chalk Mint** (`#CDEFD9`) with **Mint Ink** (`#0B4A36`, 8.28:1): ready surfaces. The "Ship it!" badge is a full pill to distinguish it by shape from the rectangular blocker tickets.
- **Lifejacket Yellow** (`#FFE08A`) with **Yellow Ink** (`#3D2A00`, 10.64:1): blocked-with-a-known-unblocker surfaces. Lifejacket yellow reads as safety colour, not caution tape.
- **Eraser Coral** (`#FFD0C4`) with **Coral Ink** (`#6A1B09`, 8.5:1): missing-data and below-goal notes ("Missing data fails closed", "Below your 95% goal").
- **Gold Star** (`#FFD76A`, Corbeau text 13.34:1): seals, sticker labels, citation numbers, celebration accents.
- **Sky Pencil** (`#C6E8F5`) with **Sky Ink** (`#0C3B52`, 9.22:1): optional info/tint surface; the dark-mode target-coverage bar uses `#7CC8E3` (9.87:1 against corbeau).
- **Dark-link correction** (`#FF8466`): in dark mode, normal-weight links and focus rings must use this lighter often-orange on Blue Graphite (4.81:1). Pure `#FF714E` text on `#3A383F` is only 4.25:1 and fails AA for small text; keep `#FF714E` for fills and large graphics.
- **Data pairing:** target coverage = Lush Aqua (`#7CC8E3` bar in dark); native coverage = Often Orange. Keep the two meanings distinct everywhere.

### Named Rules

**The Two Questions Rule.** Target coverage and native coverage answer different questions and use different denominators. Show them in separate blocks with plain-language definitions; never add, average or stack them in one bar.
**The Label-Not-Colour Rule.** Every status pairs colour with a distinct shape, an icon and an explicit text label.
**The Orange-Is-A-Tile Rule.** On paper, orange carries action fills, borders, hatches and bars. Small orange text on paper is forbidden; links use Lush Aqua in light mode and `#FF8466` in dark mode.

## Typography

**Display Font:** Montserrat 900 italic (fallback `ui-sans-serif, system-ui, sans-serif`). Reserved for the hero question, section headings, verdict seals and the wordmark.
**Body Font:** IBM Plex Sans 400/500/600/700. Descriptions, controls, tables and copy.
**Mono Label / Data Font:** IBM Plex Mono 400/500/600/700. Browserslist queries, inputs, coverage numbers, dates, code, legal notes and small labels.

Montserrat 900 italic is inherited from the cited `ui.graficos.net` design system rather than chosen from a menu; it gives the workbook its yearbook-poster voice. Do not add another face. Load all three families with `font-display: swap`; self-host them before launch if privacy or performance budgets require it.

### Hierarchy

- **Display** (Montserrat 900 italic, `clamp(2.5rem, 4.7vw, 4.35rem)`, 1.06 line-height, `-0.025em`): the hero question only. Below 760px it scales down to `clamp(2.3rem, 8.2vw, 3rem)`.
- **Headline** (Montserrat 900 italic, `clamp(2.1rem, 3.8vw, 3.15rem)`, 1.04): section titles. On the chalkboard band, up to `3.35rem`.
- **Title** (Montserrat 900 italic, `1.2–2rem`): card titles, seals, stamp headings.
- **Body** (IBM Plex Sans 400/500, `1rem`, 1.62 line-height, max 62–75ch): explanatory copy. Lead paragraphs use 1.04–1.08rem at weight 500.
- **Body small** (IBM Plex Sans, `0.86–0.9rem`, 1.5): table cells, notes, captions.
- **Labels** (IBM Plex Sans 700, `0.75–0.875rem`; IBM Plex Mono 600, `0.72–0.75rem`, `0.06–0.08em` tracking, uppercase for field labels): badges, card labels, field names. Functional text never drops below 11px; body/meta copy never below 12px.
- **Data** (IBM Plex Mono 600, tabular numerals, `font-variant-numeric: tabular-nums`): coverage values at `2.7rem` (definitions), `2.2rem` (report metrics), `1.4rem` (snapshot strip), `-0.04em` tracking. The hero query fields use IBM Plex Mono 700 at `0.43em` of the display size.
- **Fine print** (IBM Plex Mono 400, `0.72rem`, 1.5–1.68): design/sample notes and footer legal copy; 11.5px is the floor and contrast stays at or above 6:1.

## Layout

- **Container:** `max-width: 80rem` (1280px), centered, with `padding-inline: clamp(1.125rem, 4vw, 3rem)`. The header and footer inner rows use the same max width; the hatched strips and chalkboard band are full-bleed.
- **Grid:** 12-column mental model. Hero question and report span the container; the "Two numbers" section is 1.05fr / 0.95fr; blockers is 0.82fr / 1.18fr; feeds is 0.9fr / 1.1fr; sources is 0.88fr / 1.12fr. Gap between columns is `2.25–3rem`.
- **Vertical rhythm:** sections use `padding-block: 4.75rem` on desktop and `3.4rem` on mobile. Headings sit closer to their own copy than to the previous section. The hero uses `padding-block: 1.15rem 3.5rem`; the first viewport is tuned so the full report card ends above 900px at 1440px wide.
- **Breakpoints:** `1080px` collapses the four two-column content grids and the goal strip; `880px` swaps the desktop nav and header CTA for the burger menu; `760px` stacks the hero fields, report metrics, gradebook rows and mobile footer; `420px` and `340px` tune the header controls. Verified with no horizontal overflow at 320, 360, 390, 768, 1024, 1280 and 1440px.
- **Backgrounds:** the hero uses a restrained 32px graph-paper grid in Lush Aqua at 5.5% (4.5% white in dark) — a deliberate worksheet motif. Other sections sit on the plain perfect-white ground. The feeds section is a full-bleed blue-graphite "chalkboard" in light mode and corbeau in dark mode, framed by 8px orange hatch strips.

## Elevation & Depth

ShipTarget is a flat paper world. Depth comes from sheet borders, tonal panels and small offset shadows that lift stickers slightly above the page.

**Shadow Vocabulary:**

- **Sheet** (`0 18px 36px -26px rgb(19 19 28 / 0.5), 0 1px 2px rgb(19 19 28 / 0.06)`): report card, ledger, gradebook, bibliography; dark mode `0 18px 36px -22px rgb(0 0 0 / 0.65), 0 1px 2px rgb(0 0 0 / 0.3)`.
- **Sticker** (`0 3px 5px rgb(19 19 28 / 0.24)`): badges, mascot, small paper labels; dark `0 3px 6px rgb(0 0 0 / 0.5)`.
- **Digest slip** (`0 20px 38px -24px rgb(0 0 0 / 0.65), 0 2px 3px rgb(0 0 0 / 0.22)`): the white watch card on the dark chalkboard.
- **Seal** (`0 8px 14px -8px rgb(19 19 28 / 0.5)`): the closing "Ship it!" seal.
- **No blurred glass, no gradient washes, no coloured halos.** Hard offset shadows are not used.

## Shapes

- **Sheets and buttons:** `4px` radius (`--g-radius` / `rounded.sheet`). Hovered primary button switches to Corbeau with Perfect White text (dark mode: Perfect White fill with Corbeau text), matching `GButton`.
- **Dashed panels:** 1px dashed Often Orange (`GDashedBox` / `GSectionTitle`), with a 10–12px hatched strip along the bottom or as section framing (`GPatternEdges`). The hatched strip uses `repeating-linear-gradient(315deg, var(--g-accent) 0, var(--g-accent) 1px, transparent 0, transparent 50%)` at `10px 10px`.
- **Fields:** 2px dashed ink border (`--g-text`) on a white sheet, 4px radius, slight rotation (`-0.8deg` target, `+0.5deg` feature). The chevron sits in a small orange tile (`3px` radius). The ink dashed edge keeps the control boundary above 3:1 (orange-on-white alone is 2.72:1).
- **Status badges:** ready is a `9999px` pill with a star; lifejacket and pending are rectangular tickets with a small radius, a lifebuoy or steam icon, and deep-ink borders. Verdict badges may tilt `-1.5deg` to `-2deg`; in tables and digests they sit straight.
- **Seals and stamps:** circles with a 2px ink border and an inner 1.5px dashed ring, used for "Ship it!" and the "Checked & cited" stamp.
- **Mascot:** "Dot", a smiling lifebuoy drawn as author SVG (white sticker backing, orange/white banded ring, ink face and paws). Decorative only, always `aria-hidden="true"`.

## Components

- **Notifications & travel motifs:** Notifications and watch feeds are a primary product pillar. The visual language uses travel and navigation references: dashed arrows, trajectory paths, nautical charts, postal marks, courier satchels, compass roses, and transit tickets. These motifs will be used to author richer illustrations for notification flows, feed builders, and alert dispatches as the product grows.
- **Components:** Inherit `GButton`; add a `large`-style padding for the hero CTA (`12px 28px`) and contextual variants for the orange band. Solid = Often Orange fill, Corbeau text, 700 weight, 4px radius; hover = Corbeau fill, Perfect White text (dark mode inverts to Perfect White/Corbeau). Dashed = 1px dashed orange, 10% orange tint, text `--g-text`; hover 20% tint. Focus ring = 2px solid `--g-focus-ring` offset 2px. Disabled = 0.5 opacity, not-allowed cursor. On the closing orange band, primary is Corbeau fill with white text, secondary is a dashed Corbeau outline.
  **Badges** — Three status badges: `badge--ready` (mint pill, star, mint ink), `badge--lifejacket` (lifejacket-yellow ticket, lifebuoy, yellow ink), `badge--pending` (eraser-coral ticket, steam, coral ink). All are 700 weight, 1.5px printed border, icon + explicit label. Table/digest variants drop the drop-shadow and sit square; verdict variants tilt slightly.
  **Query fields (signature input)** — The hero's fill-in-the-blank controls: labelled inputs with visible sentence context, 2px dashed ink border on white, mono bold text, orange chevron tile, focus-within 3px ring in `--g-focus-ring`. Auto-size on value length; Enter or "Check this feature" submits. The check button is a solid orange `GButton` with a star.
  **ReadinessReport (signature block)** — White sheet, 1px border, 4px radius, Sheet shadow. Header: label ("Readiness report"), scope line (`Feature · target`), verdict badge + subline, and Dot mascot. Lead sentence in 1.04rem/500. Two-column metric panel on a `#FAF9F8` (dark: 4.5% white) inset: target coverage (aqua) and native coverage (orange), each with a 700-weight name, plain-language question, 2.2rem mono value, 0.65rem bar with 0/50/100 scale, definition and footnote. One-line rule reminds visitors the two numbers are never added. Blockers block lists count + grouped blocker rows (`icon | browser + versions + share | arrow | "Unblocks with" version`), shows the top three by share and a dashed "Show N more blockers" toggle, then a right-aligned "Show the math" link. Footer carries the sample/estimate note.
  **Coverage bar** — 4px radius track (`11%` graphite in light; `14%` white in dark), 0.65rem tall (0.78rem in the worked example), fill in the metric colour, width animated over 550ms `cubic-bezier(0.16, 1, 0.3, 1)`. Reduced motion removes the animation.
  **Ledger (worked example)** — White sheet titled by the feature, with a mono meta line ("Worked example · query · region · devices"), gradebook rows (dashed separators, mono values, aqua/orange square dots) and an inset note about the two denominators.
  **Gradebook table** — White sheet with 2px ink top rule under the header, mono uppercase column labels, dashed row separators, feature links in link colour, status badges, blocker/unblocker text and target/native numbers. Footer note explains that the same feature can have different answers for a different target. Below 760px each row stacks as a labelled card; below 1080px the whole table gets the full container width.
  **Notes** — Dashed-border callouts with a circular inline icon; coral for fail-closed / below-goal, plain ink border for independence statements.
  **Digest slip** — White "paper" card fixed to light ink (`#13131C`, muted `#56545C`) even in dark mode, with a -0.35deg tilt (straight on mobile), header rule, pastel event badges, mono timestamps, underlined links and a clear "Sample digest" footnote. This is the one surface that stays paper in both themes, because it sits on the chalkboard.
  **Feed URL block** — Dark inset panel with a dashed light border, mono label, copy button, URL broken at `&` boundaries and action buttons ("Open the live feed", "Read the feed docs").
  **Citation list ("Works cited")** — White sheet with numbered Gold Star circles, source name + version, role line, licence pill, and an attribution footer link to `/api/usage`.
  **Theme switcher** — Reuse `GThemeSwitcher` order and labels: dark (moon), light (sun), system (monitor); active mode's label reads `Mode <mode>`, inactive `Switch to <mode> mode`. The active indicator uses `GThemeSwitcher` styling exactly.
  **Header** — `GHeader` shell: dark graphite bar, custom brand slot (lifebuoy mark + "ShipTarget" wordmark in Montserrat 900 italic), underlined text links with external icon on GitHub, actions slot with theme switcher + small orange "Check a feature" CTA; burger menu below 880px with full-screen overlay links.
  **Footer** — Dark graphite/Corbeau ground. Top row: brand mark, wordmark, mono tagline and three link groups. Bottom: two-column mono legal grid with attribution links and the full data disclaimer; stacks to one column on mobile. Compare `GFooter` compact; this needs a grouped-footer extension.

## Do's and Don'ts

### Do:

- **Do** keep the hero question in plain words with the Browserslist query as an editable field: "Can everyone in `[target]` use `[feature]`?".
- **Do** separate target coverage and native coverage into distinct blocks, each with its own plain-language definition and colour (aqua vs orange).
- **Do** pair every status with a shape, an icon, a text label and its tested AA colour pair: mint pill + star + "Ship it!", yellow ticket + lifebuoy + "Needs a lifejacket", coral ticket + steam + "Below your 95% goal".
- **Do** show the unblocker version and the blocked audience share on every blocked result; show "Missing data fails closed" for unmapped browsers.
- **Do** label sample or synthetic digests explicitly and keep `/api/meta`, `/api/usage` and the data disclaimer one click from every claim.
- **Do** use `#FF8466` for dark-mode links and focus rings on Blue Graphite, and `#004466` links in light mode.
- **Do** preserve minimum text sizes: `0.75rem` (12px) for body/meta, `0.72rem` (11.5px) for functional labels and fine print.
- **Do** use real inline SVG icons (20px grid, 1.8–2.6px round strokes) and `aria-hidden="true"` on decorative illustrations like Dot.

### Don't:

- **Don't** use small Often Orange text on the perfect-white paper ground; it is 2.35:1. Use Corbeau for text and Lush Aqua for links.
- **Don't** add a second accent hue or a gradient; the palette is the seven graficos.net colours plus the four pastel status fills and Gold Star.
- **Don't** combine target and native coverage into one percentage, one stacked bar, or a single "readiness score".
- **Don't** use fear-language ("danger", "broken", "left behind") or red error fills for normal blockers; a blocker is a browser with a due date.
- **Don't** use hard offset shadows, glass blur, gradient text, rounded-pill cards, or the same-size icon + heading + text card grid as page structure.
- **Don't** add extra scroll reveals; the only authored motion is the verdict stamp-and-bar update and theme switching (with reduced-motion fallbacks).
