# ShipTarget site — surface brief

- **Scope:** Four-page Persuade and Operate site at `apps/web` (Vue 3 + Vite+ + vue-router + `@graficos/g-*` packages): Home `/`, Inspector `/app`, Docs `/docs`, Company waitlist `/waitlist`.
- **Mode:** Persuade on Home and Waitlist; Operate on Inspector; Read on Docs.
- **Audience:** Front-end developers checking whether a feature is safe for a Browserslist target, plus companies that want a managed hosted plan.
- **Job:** Keep each page to one job. Home states the offer with one real example; Inspector holds the query inspector and notification builder; Docs carries the math, blocker method, feed API, roadmap, data sources and independence; Waitlist explains the hosted plan for companies, its preview form and the free self-host path.
- **Proof:** Real snapshot 28 Dec 2026: 1,244 features, 12 curated features, three resolved Baseline targets, four regions, three devices, 432 evaluator checks against the core engine, live `/api/feed` URL and response check.
- **Constraints:** g-* palette and type; light and dark; WCAG AA; reduced motion; no invented prices, customers or dates; legal attribution and independence copy; waitlist and NLP are labelled previews; no waitlist data is sent or stored.
- **Copy:** unslop and Simple English passes. Plain sentences, active voice, no "it is X, not Y", no em dashes, no semicolons, no decorative labels or emojis. Keep required legal text and Baseline status labels factual.

## Direction contract

**THESIS:** The Calm Readiness Desk: the graficos.net g-* system trimmed to working parts across four calm pages, refusing both the generic developer-tool page and decorative workbook clutter.

**OWN-WORLD:** g-* palette and faces (corbeau, blue-graphite, often-orange, lush-aqua, perfect-white; IBM Plex Sans/Mono; Montserrat 900 italic) with ShipTarget status tones, paper example and form cards, dark night URL wells, clean docs tables and a single orange accent.

**STORY:** The visitor understands the offer on Home, tests a real Baseline target and builds a feed on the Inspector page, reads the math and sources in Docs, and understands the company hosted plan and waitlist on its own page.

**FIRST VIEWPORT:** Home: left-aligned Montserrat italic headline "Know when a web feature is safe to ship.", one short paragraph, two actions (Open the inspector, Read the docs) and one line on the free self-host path. Right: one paper example card with a real Popover result, target and native coverage, blocker and unblocker, and a sample estimate note.

**FORM:** Four dedicated routes with a shared dark header (Home, Inspector, Docs, GitHub, theme switcher, Join the waitlist) and footer. Supporting orange and hatch decoration stays out of the content areas. `seed: none (pinned)` by "using https://ui.graficos.net/ as the main design-system reference (we're happy to update the design system for this project)".

**FINISH:** "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"

## Open decisions (assumptions to confirm)

- Production hosting must rewrite unknown paths to `index.html` for browser-history routes.
- The Inspector still offers the three resolved Baseline presets; arbitrary typed queries wait on Phase 2 worker evaluation endpoints.
- Waitlist form validation is live, but it sends and stores nothing until the privacy notice and double opt-in exist.
- The "Notify me when" parser stays a local rule-based preview over the bundled features and slices.
