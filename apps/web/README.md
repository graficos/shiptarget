# ShipTarget web app (`apps/web`)

Public site and tools for ShipTarget. It has four site pages and two app tools:

- `/` Home: what ShipTarget does, one real example result, and links to the app, docs and company waitlist.
- `/app` Inspector: an app-style tool with an activity rail, a Baseline target bar, a searchable feature list and a clear readiness result.
- `/app/fallbacks` Fallbacks and polyfills: a static reference of approaches and packages for the 12 curated features. It is not tested by the engine and does not promise to cover every blocker.
- `/docs` Docs: how coverage math works, blockers, change feeds and API parameters, roadmap, data sources and independence.
- `/waitlist` Company waitlist: what the hosted plan will include, who it is for, how the waitlist works, the signup form and the free self-host path.

Notifications open in a VS Code-style side panel from the app activity rail or top bar. The inspector and the panel share one watch state, so a target, region, device or coverage bar changes both views.

## Run

```bash
pnpm --filter @graficos/shiptarget-web dev      # local dev server
pnpm --filter @graficos/shiptarget-web build    # production build
pnpm --filter @graficos/shiptarget-web test     # 12 tests (evaluator + NLP preview)
pnpm --filter @graficos/shiptarget-web check    # format, lint, type-aware checks
```

Routing uses `vue-router` with browser history. Production hosting must send unknown paths to `index.html`.

## Icons

- Fluent UI System Icons come from `@iconify-json/fluent` through `unplugin-icons/vite` (`~icons/fluent/<name>`), configured in `vite.config.ts` with the `vue3` compiler.
- The requested `@iconify-vue/fluent` package (`gitlab:iconify-icons/vue#fluent`) is installed in dependencies.
- The app rail, top bar, inspector search, verdicts, blockers and fallbacks use Fluent icons. The public site keeps its own small inline symbols for the brand mark and status badges.
- Browser favicons in `public/browsers/` come from [browser-logos](https://github.com/alrra/browser-logos) (`src/<browser>/<browser>.svg`). They identify browsers in support tables only, and the logos and trademarks belong to their respective owners. See `THIRD_PARTY_NOTICES.md` and `/legal#legal-logos` for the full disclaimer.

## What is real and what is a preview

- The inspector evaluates 12 curated features against three resolved Baseline targets in four regions and three devices using `src/lib/readiness.ts`. Tests compare all 432 query x region x device x feature results with `packages/core/src/evaluate.ts`.
- The notification panel composes a real canonical `/api/feed` URL from the shared watch state and can check the live response. The public API currently has one snapshot, so live feeds stay quiet until a new snapshot changes an answer.
- The "Notify me when" parser is a labelled local preview in `src/lib/nlp.ts`. It uses simple rules over the bundled features and slices. It is not an LLM or a hosted watch service.
- Fallback and polyfill entries live in `src/data/fallbacks.ts`. Package names, links and licences were checked on 28 Dec 2026. The engine does not test or endorse them.
- The waitlist form performs accessible client validation and shows a preview result. It sends and stores nothing until a privacy notice and double opt-in exist. It asks for a work email and company name because the hosted plan is aimed at companies.
- The site footer renders the live `disclaimer` from `/api/meta` with a canonical fallback. The app status bar carries the same live disclaimer inside its legal notes.

## Data refresh

`src/data/readiness.json` and `tests/fixtures/evaluations.json` come from the live snapshot and pinned core packages:

```bash
node scripts/build-readiness-data.ts
```

## Design system

The site uses `@graficos/g-theme`, `@graficos/g-tag` and `@graficos/g-theme-switcher` as its base. ShipTarget extensions live in `src/styles/theme.css` and `src/styles/home.css`. The app layout has a dark activity rail, dark top bar, scrollable tool canvas, side panel and status bar. `DESIGN.md` documents tokens, layouts and components, and `.impeccable/design.json` holds the sidecar tokens and snippets.

## Copy rules

Copy follows the repository's unslop and Simple English passes:

- Use plain sentences, active voice and simple tenses.
- Avoid "it is X, not Y" and similar contrast formulas.
- Use straight quotes, no em dashes, no semicolons and no decorative labels.
- Keep legal attribution, the independence statement and the Baseline status labels factual.
