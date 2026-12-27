# ShipTarget

Working title for a browser-target compatibility engine and change-feed service. It answers: for my Browserslist targets and audience, can I ship this feature — and what became safe since the last snapshot?

This repo holds the domain engine and autonomous feed Worker. The domain-neutral notification parts live in the separate [`graficos/herald`](../herald) repo (`@graficos/herald`).

## What exists now

- `packages/core` — `@graficos/shiptarget-core`: full Browserslist resolution (Baseline syntax first), feature coverage/readiness evaluation, snapshot compiler, and snapshot-to-feed transition derivation.
- `apps/worker` — autonomous Cloudflare Worker: R2 snapshot store, `/api/feed` (RSS, Atom, JSON Feed 1.1), `/api/meta`, `/api/health`, ETag/304 and edge caching.
- `scripts/sync-data.ts` — Node-only data sync; compiles pinned upstream packages into an immutable snapshot.
- `scripts/make-demo-history.ts` — local demo history (synthetic earlier snapshots) for exercising feed transitions.
- `docs/research/data-sources.md` — Phase 0 curl/licence record and data policy.
- `docs/evidence/` — captured output proving the foundation works.

Not built yet: web UI, CLI, Oxlint plugin, polyfill catalogue, accounts, billing, delivery webhooks, code scanning.

## Feed API

```http
GET /api/feed
  ?q=baseline+widely+available
  &minCoverage=95
  &region=global
  &device=all
  &features=subgrid,has
  &browsers=safari
  &cadence=weekly
  &format=json
```

| Param         | Meaning                                                                                                                                                                                                                                                                                                                                           |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `q`           | Any browser-targeting Browserslist query, including `baseline widely available`, `baseline newly available`, `baseline 2025`, date-pinned Baseline and `with downstream`. Default: `baseline widely available`. Non-browser agents such as Node are rejected; Electron queries are evaluated as the Chrome version Browserslist resolves them to. |
| `minCoverage` | Optional 0–100. Feature must also reach this native coverage in the selected region/device.                                                                                                                                                                                                                                                       |
| `region`      | `global` or a caniuse region code (`US`, `ES`, `alt-eu`, ...). Default `global`.                                                                                                                                                                                                                                                                  |
| `device`      | Only `all` today. Other values return 400 until licensed device data exists.                                                                                                                                                                                                                                                                      |
| `features`    | Optional comma-separated watchlist. Accepts moved/split aliases.                                                                                                                                                                                                                                                                                  |
| `browsers`    | Optional unblocker watchlist: `chrome`, `chrome_android`, `edge`, `firefox`, `firefox_android`, `safari`, `safari_ios`.                                                                                                                                                                                                                           |
| `cadence`     | `instant` (latest snapshot vs previous) or `weekly` (trailing 7 days). Default `instant`.                                                                                                                                                                                                                                                         |
| `format`      | `rss`, `atom` or `json` (JSON Feed 1.1). Default `rss`.                                                                                                                                                                                                                                                                                           |

A feature is **ready** when every runtime resolved from `q` supports it and, if `minCoverage` is set, native coverage is at least that number. Events are emitted when readiness flips false → true, and when a watched browser adds support. IDs and dates are anchored to the first snapshot where the transition is true, so weekly and instant feeds agree on existing events.

Other routes: `GET /api/health`, `GET /api/meta` (current snapshot hash, resolver versions, source licences/attribution, available regions/devices), `GET /api/usage` (the adapted usage dataset published under CC-BY-SA 3.0 with its attribution, source package and modifications).

Errors are JSON with `{ error, errors: [{ field, message }] }`. Successful feeds carry the correct content type, strong `ETag`, `Cache-Control`, and `304` on matching `If-None-Match`.

## How the pieces fit

```text
upstream npm data packages + caniuse usage
        |  pnpm data:sync  (Node; local or GitHub Action)
        v
immutable R2 snapshots  snapshots/v1/<publishedAt>-<contentHash>.json
        |
        +--> apps/worker  -->  GET /api/feed (RSS | Atom | JSON)
```

- Snapshot compilation is Node-only and never runs in the Worker. The Worker bundle imports only the edge-safe core root (about 64 KiB gzip) and reads snapshots from R2.
- Snapshot keys encode schema version, publish time and content hash, so listing R2 needs no object reads. Publishing unchanged content is a no-op for the compiler/store; a new snapshot gets a new key and bypasses cache automatically.
- Core evaluation fails closed: partial/flagged support is unsupported (web-features only lists full support), agents without data are blockers, and unattributed usage is never counted as supported. Downstream `opera`, `op_mob`, `samsung` and `android` use rendering-engine versions from `baseline-browser-mapping`; other non-Baseline agents have no data.
- Feature identity keeps upstream `web-features` IDs plus an alias table for `moved`/`split` entries. Saved watchlists and feeds resolve old IDs; split IDs list their parts.

## Data, licences and freshness

Every snapshot manifest and `/api/meta` records source versions, licences and attribution:

- web-features — Apache-2.0 (catalogue, Baseline, support, redirects)
- MDN browser-compat-data — CC0-1.0 (release dates, BCD keys)
- caniuse-lite — CC-BY-4.0 for the compilation, attribution to caniuse.com; usage shares originate from Statcounter Global Stats and are treated conservatively as CC-BY-SA-3.0. The adapted usage dataset is isolated and published with attribution.
- baseline-browser-mapping — Apache-2.0 (engine versions for downstream browsers)

See [docs/research/data-sources.md](docs/research/data-sources.md) for the curl evidence and obligations.

**Keeping data fresh:** data packages are pinned. GitHub's built-in Dependabot checks daily and groups them into one "browser data sources" PR (no app install required); CI proves the real-package compile and tests on that PR. `.github/workflows/sync-data.yml` runs daily on `main`, compiles a snapshot, compares its content hash with a small R2 marker (`state/latest-content-hash`), and uploads only when the hash differs; unchanged data skips the upload and creates no new R2 object or feed revision. The Worker picks the newest snapshot from R2 without a redeploy. Uploading from that workflow needs `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` repository secrets; without them it compiles and stops before upload.

## Deployed now

- Worker: <https://shiptarget.graficos.net> (`/api/health`, `/api/meta`, `/api/feed`)
- It initially serves the real compiled snapshot. The feed is intentionally empty until a second distinct snapshot is published; local captures in `docs/evidence/` exercise transitions with a synthetic demo history.

## Local development

Both repos must sit side by side: `herald/` and `shiptarget/` under the same parent. `@graficos/herald` is linked by path until it is published to npm.

```sh
# once, in ../herald
vp install && vp check && vp test && vp pack

# in shiptarget (build first: the Worker consumes core's dist declarations)
vp install
pnpm build
vp check
pnpm test
node scripts/sync-data.ts --published-at 2026-12-27T12:00:00.000Z
node scripts/make-demo-history.ts --published-at 2026-12-27T16:00:00.000Z
```

Run the Worker locally with the demo history:

```sh
cd apps/worker
for f in ../../data/demo/snapshots/v1/*.json; do
  pnpm exec wrangler r2 object put "shiptarget-snapshots/snapshots/v1/$(basename "$f")" --file "$f" --local
done
pnpm dev
```

Then, for example:

```sh
curl 'http://127.0.0.1:8787/api/feed?q=baseline+widely+available&features=subgrid,has,anchor-positioning&browsers=safari&cadence=weekly&format=json'
```

`docs/evidence/demo-history.txt` records that this history is synthetic except for the latest snapshot; do not publish it as real history.

## Self-hosting

See [docs/self-hosting.md](docs/self-hosting.md). You need a Cloudflare account, an R2 bucket, and a snapshot uploaded by `data:sync` (or the demo history for a trial). No D1, auth or billing.

## Publishing `@graficos/shiptarget-core`

`vp pack` builds the edge-safe root (`@graficos/shiptarget-core`) and the Node-only compiler (`@graficos/shiptarget-core/compile`). npm publishing is not wired yet; the Worker depends on the workspace package.

## License

Code: Apache-2.0. Data keeps its own licences and attribution; see above.
