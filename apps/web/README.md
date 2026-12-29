# ShipTarget web app (`apps/web`)

Public site and tools for ShipTarget. Nuxt generates the content pages as static HTML. The
Inspector stays a client-side tool and the API Worker stays the runtime API.

## Pages

- `/` Home.
- `/features` Search-first feature hub with URL-backed filters and area links.
- `/topics/[area]` Every feature in an area, A to Z. These pages are the browse and no-JavaScript
  path through the catalog.
- `/features/[id]` Browser support, fallback guidance, editorial notes and sources. One canonical
  page per feature.
- `/fallbacks` Discovery view over reviewed fallback guidance. Entries link to the fallback section
  on the feature page.
- `/docs/...` Markdown docs with generated sidebar, on-this-page links and previous/next links.
- `/search` Pagefind search with filters and shareable query parameters. The header search dialog
  uses the same index.
- `/app` Inspector and notification panel.
- `/legal`, `/waitlist` Company and data notes.

The site Worker redirects moved feature IDs with a `301` and sends `/app/fallbacks` to `/fallbacks`.
Unknown paths return the generated 404 page with a 404 status.

## Content model

Feature facts are generated; editorial guidance is authored.

- `app/data/catalog.json` is generated from the live [`/api/catalog`](https://shiptarget.graficos.net/api/catalog)
  endpoint, or from the pinned data packages when the API is unavailable. It contains every feature,
  alias and snapshot hash. Do not edit it, and do not copy support facts into Markdown.
- `content/features/<feature-id>.md` adds editorial notes and reviewed fallback guidance to a
  generated feature page. Frontmatter carries `featureId`, optional `reviewed` date, optional
  `related` IDs and a `fallbacks` list with strategies and packages. The body is Markdown.
- `content/docs/**/*.md` is docs. Frontmatter needs `title`, `description`, `section` and `order`.
  The sidebar and pager come from this metadata.
- `content/topics/**/*.md` adds an introduction to each generated area page.
- `app/data/redirects.json` is generated from moved aliases for the site Worker.

`content.config.ts` validates the frontmatter schema. `scripts/validate-content.ts` checks feature
IDs, related IDs, docs metadata and internal Markdown links against the catalog before a build.
A typo fails the build.

## Run

```bash
pnpm --filter @graficos/shiptarget-web dev      # sync catalog, validate, start Nuxt
pnpm --filter @graficos/shiptarget-web build    # catalog + validate + generate + search index + sitemaps
pnpm --filter @graficos/shiptarget-web test     # evaluator, NLP, waitlist, catalog, search fallback and redirect tests
pnpm --filter @graficos/shiptarget-web check    # validation, Nuxt typecheck and Vite+ checks
```

The development server has no Pagefind index, so search shows feature matches from the catalog
only and says so. A production build writes the full index to `.output/public/pagefind`.

Fonts are self-hosted with [`@nuxt/fonts`](https://github.com/nuxt/fonts). The three families are
declared in `nuxt.config.ts` with `global: true` because the site uses CSS custom properties for
font stacks, and uses the Latin subset only.

Fluent UI System Icons come from `@iconify-json/fluent` through `unplugin-icons/vite`
(`~icons/fluent/<name>`). Browser favicons in `public/browsers/` come from
[browser-logos](https://github.com/alrra/browser-logos) (`src/<browser>/<browser>.svg`). They
identify browsers in support tables only, and the logos and trademarks belong to their respective
owners. See `THIRD_PARTY_NOTICES.md` and `/legal#legal-logos` for the full disclaimer.

## Build output and hosting

`nuxt generate` writes static HTML and payloads to `.output/public`. The build then:

1. runs Pagefind over the generated HTML. Only pages with `data-pagefind-body` (feature and docs
   pages) are indexed. Feature pages expose `type`, `topic`, `baseline` and `fallback` filters.
2. writes `sitemap-pages.xml`, `sitemap-topics.xml`, `sitemap-features.xml`, `sitemap-docs.xml` and
   the `sitemap.xml` index from the same records. Search, filtered views, alias disambiguation
   pages and `/app` stay out of the sitemaps.

`worker.ts` sits in front of the static assets. It reads the generated redirect map, redirects
moved feature IDs with `301`, and otherwise delegates to the `ASSETS` binding. Wrangler serves the
output with `html_handling: "drop-trailing-slash"` and `not_found_handling: "404-page"`.

```bash
cd apps/web
pnpm build
pnpm deploy
```

## What is real and what is a preview

- The inspector evaluates 12 curated features against three resolved Baseline targets in four
  regions and three devices using `app/lib/readiness.ts`. Tests compare all 432 query x region x
  device x feature results with `packages/core/src/evaluate.ts`.
- The notification panel composes a real canonical `/api/feed` URL from the shared watch state and
  can check the live response. The public API currently has one snapshot, so live feeds stay quiet
  until a new snapshot changes an answer.
- The "Notify me when" parser is a labelled local preview in `app/lib/nlp.ts`. It is not an LLM or
  a hosted watch service.
- Fallback guidance in Markdown was checked on 28 Dec 2026. The engine does not test or endorse
  packages. A feature without a reviewed fallback shows an explicit empty state.
- The waitlist form performs accessible client validation, sends `POST /api/waitlist` and shows a
  thank you note or an error message. The API Worker stores each signup in the D1 table
  `waitlist_signups` with a unique email, company name and consent time. It asks for a work email
  and company name because the hosted plan is aimed at companies.

## Data refresh

`app/data/readiness.json` and `tests/fixtures/evaluations.json` come from the live snapshot and
pinned core packages:

```bash
node scripts/build-readiness-data.ts
```

The catalog is refreshed by `scripts/build-catalog.ts` on every dev run, test run (when missing),
check and build. Snapshot changes need a site rebuild so pages, search and sitemaps stay on the
same catalog hash.

## Design system

The site uses `@graficos/g-theme`, `@graficos/g-tag` and `@graficos/g-theme-switcher` as its base.
ShipTarget extensions live in `app/styles/theme.css`, `app/styles/home.css` and
`app/styles/content.css`. `DESIGN.md` documents tokens, layouts and components, and
`.impeccable/design.json` holds the sidecar tokens and snippets.

## Copy rules

Copy follows the repository's unslop and Simple English passes:

- Use plain sentences, active voice and simple tenses.
- Avoid "it is X, not Y" and similar contrast formulas.
- Use straight quotes, no em dashes, no semicolons and no decorative labels.
- Keep legal attribution, the independence statement and the Baseline status labels factual.
