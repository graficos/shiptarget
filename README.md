<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/design/logo/kit/masters/shiptarget-horizontal-on-dark.svg">
    <img alt="ShipTarget logo" src="docs/design/logo/kit/masters/shiptarget-horizontal-orange.svg" width="380">
  </picture>
</p>

# ShipTarget

ShipTarget tells you when a web feature is safe to ship to your users. You choose browser targets with Browserslist syntax, and ShipTarget answers one question for every feature: does every browser in that target support it? It also notifies you when the answer changes. Feeds are the first notification channel. The hosted plan will add email and webhooks.

The public site, feature reference and feed API are live at <https://shiptarget.graficos.net>. The Inspector and Notifications panel are in Beta. The API lives under `https://shiptarget.graficos.net/api/`, and <https://shiptarget.graficos.net/api/meta> shows the current snapshot. Read the [API reference](https://shiptarget.graficos.net/docs/api), the [OpenAPI 3.1 description](https://shiptarget.graficos.net/openapi.json), the [legal and data notes](https://shiptarget.graficos.net/legal) and the [terms of use](https://shiptarget.graficos.net/terms). The CLI and Oxlint plugin are not built yet.

> **Independence.** ShipTarget is an independent open-source project. It is not affiliated with, sponsored by or endorsed by Google, Mozilla Foundation, Microsoft, Apple, W3C, the WebDX Community Group, Baseline, caniuse, Statcounter, Cloudflare, Akamai or RUM Archive. Baseline and the Baseline logos are trademarks of Google; other names and logos belong to their owners.
>
> **Browser logos.** Browser logos from [browser-logos](https://github.com/alrra/browser-logos) appear only to identify browsers in support tables. Chrome and Chrome Android are trademarks of Google LLC, Microsoft Edge is a trademark of Microsoft Corporation, Firefox and Firefox Android are trademarks of the Mozilla Foundation, and Safari and Safari iOS are trademarks of Apple Inc. Their use does not imply affiliation, sponsorship or endorsement. See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) for the full notice.

## Try it

Make sure that the Worker is up:

```sh
curl https://shiptarget.graficos.net/api/health
```

Read the current snapshot and the versions of the data packages it uses:

```sh
curl https://shiptarget.graficos.net/api/meta | jq '{snapshot, stats, resolver}'
```

Request a weekly notification feed for three features, and ask for an item when Safari adds support:

```sh
curl 'https://shiptarget.graficos.net/api/feed?q=baseline+widely+available&features=subgrid,has,anchor-positioning&browsers=safari&cadence=weekly&format=json'
```

The response is a valid JSON Feed 1.1 document. Production currently has no feature-support transitions between its snapshots, so `items` is empty. A new item appears when a later snapshot creates a change, such as a feature that becomes ready or a browser that adds support.

## What ShipTarget answers

ShipTarget separates two numbers that are easy to mix up:

- Target audience coverage is the share of users on browsers inside your Browserslist target.
- Global stats coverage is the share of users whose current browser supports one feature.

A feature is ready when every browser in the target supports it. If the request sets `minCoverage`, the feature must also reach that global stats coverage in the selected region and device. Otherwise the feature is not ready. The response lists the blocking browsers, their share of the audience, and the version that would unblock each one. When only the coverage bar fails, the blocking browsers list can be empty.

ShipTarget accepts the full browser Browserslist query language. Baseline is the main preset; ShipTarget is independent and not affiliated with or endorsed by Google or W3C. Common queries are `baseline widely available`, `baseline newly available`, `baseline 2025`, `baseline widely available on 2026-01-01` and `baseline widely available with downstream`. Standard queries such as `defaults`, `> 0.5%, not dead`, `last 2 versions` and `fully supports es6-module` work too.

Node and other non-browser runtimes are rejected. Electron queries resolve to a Chrome version in Browserslist and are checked as that Chrome version.

Some browsers in standard Browserslist queries have no compatibility data. Opera, Opera Mobile, Samsung Internet and Android WebView use Blink engine versions from `baseline-browser-mapping`. Older or niche agents such as IE, Opera Mini, UC Browser, QQ Browser, Baidu and KaiOS fail closed as unknown blockers. This makes `defaults` stricter than the Baseline presets.

## Notifications

ShipTarget notifies you when a feature becomes ready for your target or when a watched browser adds support. A watch has a target, region, device, coverage bar, feature list, browser list, cadence and format.

Notification channels:

- Feed (live): one URL per watch in RSS 2.0, Atom 1.0 or JSON Feed 1.1 from `GET /api/feed`.
- Email (planned): delivery for the hosted plan.
- Webhooks (planned): delivery to a URL you choose for the hosted plan.

The Beta Notifications panel in the [Beta Inspector](https://shiptarget.graficos.net/app) turns simple phrases into controls and builds a real feed URL from them. The Inspector checks all 1,244 features against three preset Baseline targets, four regions and three devices from a static 28 Dec 2026 snapshot. You can self-host the Worker to serve your own notification feeds today.

## Notification feed API

The [API reference](https://shiptarget.graficos.net/docs/api) lists every endpoint with its
parameters, types, response schemas and status codes. It is rendered from the
[OpenAPI 3.1 document](https://shiptarget.graficos.net/openapi.json).

### Request parameters

| Parameter     | What it does                                                                                                                                                                                       |
| ------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `q`           | Browserslist query for the target. Default: `baseline widely available`.                                                                                                                           |
| `minCoverage` | Optional number from 0 to 100. The feature must reach this global stats coverage in the selected region and device.                                                                                |
| `region`      | `global` or a caniuse region code such as `US`, `ES` or `alt-eu`. Default: `global`.                                                                                                               |
| `device`      | `all` is available for every region. `mobile`, `desktop` and `tablet` come from RUM Archive for `global` and the top 50 RUM countries; other regions return a 400 error listing available devices. |
| `features`    | Optional comma-separated watchlist. Moved and split feature IDs resolve through the alias table.                                                                                                   |
| `browsers`    | Optional unblocker watchlist. Accepted values: `chrome`, `chrome_android`, `edge`, `firefox`, `firefox_android`, `safari`, `safari_ios`.                                                           |
| `cadence`     | `instant` compares the latest snapshot with the one before it. `weekly` covers the trailing 7 days. Default: `instant`.                                                                            |
| `format`      | `rss`, `atom` or `json`. JSON uses JSON Feed 1.1. Default: `rss`.                                                                                                                                  |

Invalid values and unknown parameters return HTTP 400 with a JSON body that names each bad field:

```json
{
  "error": "Invalid feed parameters",
  "errors": [{ "field": "q", "message": "Unknown browser query `banana`." }]
}
```

### Events and cadence

ShipTarget emits two event types:

- `ready`: a feature now meets the target and coverage criteria.
- `unblocked`: a watched browser adds support for a feature.

Each event keeps the ID and date of the first snapshot where the change is true. An event in an instant feed keeps the same ID in a weekly feed, so switching cadence does not republish old items. The weekly window is 7 days before the newest snapshot.

Feeds use the correct content type for each format. They send a strong `ETag`, and a request with a matching `If-None-Match` header receives HTTP 304. Weekly feeds can stay in caches longer than instant feeds.

### Other endpoints

| Endpoint                         | Purpose                                                                                                                                                                                                                                                                  |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `GET /api/health`                | Liveness check.                                                                                                                                                                                                                                                          |
| `GET /api/meta`                  | Snapshot key, publish time, content hash, data package versions, source licenses, attribution, data disclaimer, available regions and devices.                                                                                                                           |
| `GET /api/catalog`               | Versioned feature facts and aliases for the static site build: snapshot hash and publish time, feature summaries, Baseline status, support, spec links and groups.                                                                                                       |
| `GET /api/usage`                 | The adapted usage dataset, published under CC-BY-SA 4.0 with attribution to Statcounter Global Stats, caniuse.com, RUM Archive and Cloudflare RUM / Cloudflare BEACON, source metadata, license notes and the data disclaimer.                                           |
| `GET /api/feed`                  | RSS, Atom or JSON feed for one watch.                                                                                                                                                                                                                                    |
| `GET /api/waitlist/config`       | Returns the public Turnstile site key for the waitlist form, or `{ "siteKey": null }` when storage, Turnstile or the email provider is not configured.                                                                                                                   |
| `POST /api/waitlist`             | Verifies the Turnstile token with siteverify, stores a pending signup (`email`, `company`, `consent: true`, `turnstileToken`) in D1 and sends a confirmation email through Resend. Duplicate pending emails resend; confirmed emails are accepted without another email. |
| `POST /api/waitlist/confirm`     | Confirms a pending signup with the single-use token from the confirmation email. Tokens expire after 7 days.                                                                                                                                                             |
| `POST /api/waitlist/unsubscribe` | Removes the waitlist entry with the token from an email link and adds a hashed suppression record. Accepts the token in the JSON/form body or query string (one-click unsubscribe).                                                                                      |
| `GET /api/features/<id>`         | Feature facts as JSON: ID, name, description, Baseline status, per-browser support and labels. A moved ID redirects with `301` to its canonical URL. A split ID returns a `matches` list with each canonical feature. Unknown IDs return `404` JSON.                     |

Feeds, `/api/meta` and `/api/usage` include the license and attribution details for the data they use. `/api/meta` and `/api/usage` also return the data disclaimer shown below. The web app serves the feature page at `https://shiptarget.graficos.net/features/<id>`.

## How it works

1. The `shiptarget-sync` Worker runs on a Cloudflare Cron Trigger at 18:17 UTC. It starts a Container from the managed `cloudflare/debian-trixie` image, checks out `main`, fetches one complete UTC day of RUM Archive (Cloudflare BEACON) usage from BigQuery when GCP credentials are configured, then runs `node scripts/sync-data.ts`. The script reads pinned versions of four npm data packages plus the RUM usage file and writes one compact snapshot file. Without GCP credentials it compiles a caniuse-only snapshot.
2. The container uploads the snapshot to Cloudflare R2 through a Worker R2 binding gateway, under a key built from its publish time and content hash. It writes a small marker object with the content hash so later runs can skip unchanged data. The container never receives R2 credentials. After a successful run, the sync Worker prunes snapshots older than the trailing 7-day feed window, keeping the boundary snapshot the weekly feed compares against.
3. The feed Worker reads the newest snapshot from R2. For a feed request, it loads only the snapshots in the requested window.
4. The Worker compares readiness across those snapshots and renders the result as RSS, Atom or JSON Feed 1.1.

The snapshot compiler never runs in the Worker. The Worker imports only the edge-safe part of the core package. Its bundle is about 64 KiB gzipped, and the build fails if compiler code enters the bundle.

Each snapshot records its feature, alias, region, usage-cell and RUM device-slice counts, plus its RUM Archive date; <https://shiptarget.graficos.net/api/meta> reports the current snapshot's figures. RUM Archive supplies `mobile`, `desktop` and `tablet` slices for `global` and the top 50 RUM countries, while `all` slices come from caniuse-lite. Users without attribution never count as supported.

Part of the Worker returns edge-cached responses keyed by the canonical query and the latest snapshot hash. A new snapshot gets a new cache key, so you do not need to purge the cache after a data update.

## Packages

| Package                                                         | Role                                                                                                                                                                                                          |
| --------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `packages/core` (`@graficos/shiptarget-core`)                   | Edge-safe engine: Browserslist resolution, coverage and readiness checks, alias lookup, feed transitions. The Node-only `/compile` export builds snapshots.                                                   |
| `apps/worker`                                                   | Cloudflare Worker with `/api/feed`, `/api/meta`, `/api/usage`, `/api/waitlist`, `/api/features/<id>` and `/api/health`.                                                                                       |
| `apps/sync` (`shiptarget-sync`)                                 | Cloudflare Cron Trigger + Container Worker that compiles snapshots and uploads them to R2 through a binding gateway. Runs daily at 18:17 UTC.                                                                 |
| [`@graficos/herald`](https://npmx.dev/package/@graficos/herald) | Separate npm package from the [`graficos/herald`](https://github.com/graficos/herald) repo. It provides the snapshot envelope, store contract, feed model, RSS/Atom/JSON Feed 1.1 renderers and ETag helpers. |

The core package is not on npm yet. The Worker uses it as a workspace package.

## Data and licenses

The code is Apache-2.0. Data keeps its own license and attribution. Every snapshot records the source name, version, URL, license and attribution in its metadata.

| Data                            | What it provides                                                                         | License                                                                                                                    |
| ------------------------------- | ---------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| `web-features`                  | Feature catalog, Baseline status, support versions and moved or split aliases.           | Apache-2.0                                                                                                                 |
| `@mdn/browser-compat-data`      | Browser release dates, engines and compatibility keys.                                   | CC0-1.0                                                                                                                    |
| `caniuse-lite`                  | Feature crosswalk and `all` browser usage shares.                                        | CC-BY-4.0 for the compilation. Usage shares credit Statcounter Global Stats (CC-BY-SA-3.0); combined dataset CC-BY-SA-4.0. |
| RUM Archive (Cloudflare BEACON) | `mobile`, `desktop` and `tablet` usage slices for `global` and the top 50 RUM countries. | CC-BY-SA-4.0                                                                                                               |
| `baseline-browser-mapping`      | Engine versions for downstream browsers.                                                 | Apache-2.0                                                                                                                 |

The `all` usage slices come from `caniuse-lite`, which credits Statcounter Global Stats under CC BY-SA 3.0. The `mobile`, `desktop` and `tablet` slices come from RUM Archive (Cloudflare BEACON) under CC BY-SA 4.0. ShipTarget publishes the combined adapted usage dataset at `/api/usage` under CC BY-SA 4.0 with attribution to Statcounter Global Stats, caniuse.com, RUM Archive and Cloudflare RUM / Cloudflare BEACON; the CC BY-SA 3.0 and CC BY-SA 4.0 source terms each apply to their portions. No slice mixes sources, and slices from different sources are not added together. This is an engineering compliance record; the 2026-12-28 legal assessment and the residual rights-holder questions before charging for paid feeds are in [docs/research/counsel-questions.md](docs/research/counsel-questions.md).

**Data disclaimer.** Browser share and version data are statistical extrapolations from aggregate global stats. They do not measure your own visitors. Usage data combines caniuse-lite (caniuse.com, CC-BY-4.0; Statcounter Global Stats, CC-BY-SA-3.0) and RUM Archive (CC-BY-SA-4.0, data from Cloudflare RUM / Cloudflare BEACON) and is published as an adapted dataset under CC-BY-SA-4.0 at `/api/usage`, which lists the sources, changes and attribution. Device slices come from RUM Archive's sampled traffic and are not a global census. `all` slices come from caniuse-lite with a different sample; do not add them to device slices. Coverage percentages are statistical estimates and may be wrong or incomplete. Data is provided as-is, without warranty; see the licence links. ShipTarget is not affiliated with, sponsored by or endorsed by Google, W3C, the WebDX Community Group, Baseline, caniuse, Statcounter, Cloudflare, Akamai or RUM Archive.

The full review is in [docs/research/data-license-review.md](docs/research/data-license-review.md); the legal assessment and residual rights-holder questions are in [docs/research/counsel-questions.md](docs/research/counsel-questions.md). They cover the checked sources, how each obligation is met and the packages bundled in the Worker. The RUM Archive hybrid design and implementation notes are in [docs/research/hybrid-usage-plan.md](docs/research/hybrid-usage-plan.md). Required copyright and license notices are in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md). The build checks that every package bundled into the Worker has a notice entry.

Read [docs/research/data-sources.md](docs/research/data-sources.md) for the original curl checks and source details.

## Keeping data fresh

Data packages are pinned for reproducible snapshots. GitHub's built-in Dependabot checks daily and groups `web-features`, `@mdn/browser-compat-data`, `caniuse-lite`, `browserslist` and `baseline-browser-mapping` into one pull request. CI runs the tests and the real snapshot compile on that pull request.

The `shiptarget-sync` Worker runs every day at 18:17 UTC from a Cloudflare Cron Trigger. It starts a Container from the managed `cloudflare/debian-trixie` image, checks out `main`, fetches the previous UTC day of RUM Archive usage when `GCP_SERVICE_ACCOUNT_JSON` and `GCP_PROJECT_ID` secrets are configured, runs `node scripts/sync-data.ts` and compares the content hash with the R2 marker. If the hash matches, it skips the upload. If the hash differs, it uploads a new snapshot and marker. The feed Worker picks up the newest snapshot without a redeploy. The container writes to R2 through a `WorkerEntrypoint` gateway binding; it never receives R2 credentials. A run on the `basic` instance (1/4 vCPU, 1 GiB memory) takes about one to two minutes with RUM fetch and compile and fits inside the included Workers Paid container usage. The 18:17 UTC schedule leaves buffer after RUM Archive's observed afternoon publication window (about 14:30–18:00 UTC). See [docs/self-hosting.md](docs/self-hosting.md#hybrid-rum-archive-usage-optional) for the optional BigQuery Sandbox setup.

The GitHub `Sync data` workflow is now a manual fallback (`workflow_dispatch`) only. It still needs the `CLOUDFLARE_API_TOKEN` (R2 edit) and `CLOUDFLARE_ACCOUNT_ID` repository secrets. GitHub Actions does not deploy any Worker.

## Run locally

You need Node.js 22.18 or newer, pnpm and the Vite+ CLI (`vp`). You do not need a second checkout of the herald repo because `@graficos/herald` comes from npm.

1. Install dependencies and build the workspace. Core must build before the Worker, because the Worker imports core's type declarations.

   ```sh
   vp install
   pnpm build
   vp check
   pnpm test
   ```

2. Create a demo history. This compiles the real snapshot, then creates two older snapshots with three features rolled back so the feed has changes to show.

   ```sh
   node scripts/make-demo-history.ts --published-at 2026-12-27T16:00:00.000Z
   ```

3. Load the demo snapshots into the local R2 store and start the Worker.

   ```sh
   cd apps/worker
   rm -rf .wrangler/state
   pnpm exec wrangler d1 migrations apply WAITLIST_DB --local
   for f in ../../data/demo/snapshots/v1/*.json; do
     pnpm exec wrangler r2 object put "shiptarget-snapshots/snapshots/v1/$(basename "$f")" --file "$f" --local
   done
   pnpm dev
   ```

4. In another terminal, query the local Worker.

   ```sh
   curl 'http://127.0.0.1:8787/api/feed?q=baseline+widely+available&features=subgrid,has,anchor-positioning&browsers=safari&format=json' | jq '{count: (.items | length), titles: [.items[].title]}'
   ```

   The instant feed returns 3 events. Add `cadence=weekly` and it returns 5, including `:has()` from four days earlier. RSS and Atom use the same query with `format=rss` or `format=atom`. A matching `If-None-Match` header returns HTTP 304.

The demo history is synthetic before its newest snapshot. Use it only for local checks. Do not upload it to a production bucket. Stop the local Worker with Ctrl-C.

For the full local, deploy and self-host steps, read [docs/self-hosting.md](docs/self-hosting.md). Captured curl output and headers live in [docs/evidence](docs/evidence/README.md).

## Deploy the Worker

Two Workers share `shiptarget.graficos.net` through zone routes: the API Worker `shiptarget` owns `shiptarget.graficos.net/api/*` (health, feeds, meta, catalog, usage, waitlist and the `/api/features/<id>` feature JSON), and the site Worker `shiptarget-web` serves `shiptarget.graficos.net/*` from the Nuxt static build in `apps/web/.output/public`. The site Worker redirects moved feature IDs with `301` and serves the generated 404 page for unknown paths. Cloudflare routes each request to the most specific matching pattern; a Custom Domain is not used for either Worker because a Custom Domain owns the whole hostname and would override the route split.

Cloudflare Workers Builds deploys the feed Worker `apps/worker` (`shiptarget`), the sync Worker `apps/sync` (`shiptarget-sync`) and the site Worker `apps/web` (`shiptarget-web`) on every push to `main`. It installs dependencies from the repo root, builds the workspace and deploys with Wrangler. The API Worker runs on plain Web APIs and needs an R2 bucket, a snapshot in that bucket, the D1 binding `WAITLIST_DB` with its migration applied, and the `PUBLIC_SITE_URL` and `FEED_TITLE` variables in `apps/worker/wrangler.jsonc`.

To deploy a local copy, run:

```sh
cd apps/worker
pnpm exec wrangler deploy
```

The site Worker in `apps/web` builds the catalog, validates Markdown, generates the Nuxt pages, Pagefind index and sitemaps with `pnpm --filter @graficos/shiptarget-web run build`. Deploy only after the build:

```sh
cd apps/web
pnpm build
pnpm deploy
```

Site content lives in Markdown under `apps/web/content`. Feature facts and the search index are built from the catalog, so a new snapshot needs a new site build. See `apps/web/README.md` for the content model and routes.

The scheduled sync Worker in `apps/sync` is deployed separately. It needs a Workers Paid plan because it uses Containers:

```sh
cd apps/sync
pnpm deploy
```

Cloudflare Workers Builds auto-deploys all three Workers on push to `main`: `apps/worker` (`shiptarget`), `apps/sync` (`shiptarget-sync`) and `apps/web` (`shiptarget-web`). Manual sync runs use the `SYNC_TRIGGER_TOKEN` Worker secret: set it with `wrangler secret put SYNC_TRIGGER_TOKEN` and call `POST /run` with `Authorization: Bearer <token>`. Worker secrets are write-only, so nobody can read the stored value back. Without the value, run `pnpm sync:trigger`: it sets a fresh random secret in memory using your local Wrangler login, calls `/run` and never writes the token to disk (this rotates the secret). Never commit the token. The daily Cron Trigger needs no secret. Full steps: [docs/self-hosting.md](docs/self-hosting.md).

The full R2 setup, snapshot upload and checks are in [docs/self-hosting.md](docs/self-hosting.md).

## What is not built yet

The public site, feature reference, fallback reference, docs, search, API reference and feed API are live. The Beta Inspector covers all 1,244 features across three preset Baseline targets, four regions and three device slices from a static snapshot. The Beta Notifications panel builds real feed URLs from the same controls and local phrase rules. These parts come later:

- Release timeline, date-range diff, full Browserslist query editor/debugger, complete feed builder and WebMCP tools.
- CLI with `check`, `report`, `explain` and a local UI, plus JSON, GitHub and JUnit output.
- Source scanning and an Oxlint plugin.
- Engine-tested fallback results and the `ship-with-fallback` verdict. Reviewed fallback guidance is editorial today and is not tested by the engine.
- Hosted accounts, billing, saved and private watches, email notifications, webhooks and custom usage data.

## License

Code is licensed under Apache-2.0. Data keeps its own license and attribution as described above. Third-party software and data notices are listed in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
