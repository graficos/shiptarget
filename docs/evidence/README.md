# Evidence captures — 2026-12-27

All captures were taken on 2026-12-27 against the code in this repo. Code in the repository is Apache-2.0. Data values in these captures, including coverage percentages, remain under the source data licenses listed in [THIRD_PARTY_NOTICES.md](../../THIRD_PARTY_NOTICES.md).

## Local Worker with demo history (`http://127.0.0.1:8787`)

The local R2 state was seeded from `data/demo` (see `demo-history.txt`): the latest snapshot is the real compiled snapshot; the two earlier snapshots are synthetic rollbacks of three features so transitions can be observed. Captures:

- `data-sync.txt` — real compile output: 1,244 features, 240 regions, 48,985 usage cells, about 2.1 MB, resolver/source versions.
- `demo-history.txt` — the three demo snapshot keys and the synthetic-history warning.
- `meta.json` — snapshot, stats, resolver versions, source licences/attribution, regions and devices.
- `feed-instant.json` + headers — 3 events (subgrid ready, anchor-positioning unblocked, subgrid unblocked), JSON Feed 1.1, ETag, cache headers.
- `feed-weekly.json` + headers — 5 events in the trailing 7 days, including `:has()` from four days earlier.
- `feed.rss`, `feed.atom` + headers — same watch in RSS and Atom.
- `feed-304.headers.txt` + empty body — `If-None-Match` returns 304.
- `feed-invalid-q.json` + headers — 400 with `field: "q"`.

To re-check an ETag: `ETAG` in `feed-instant.headers.txt` equals `"sha256-" + first 32 hex chars of sha256(feed-instant.json)`.

## Deployed Worker (`https://shiptarget.graficos.net`)

Deployed to the Cloudflare account `Gnet` with the `shiptarget-snapshots` R2 bucket. Only the real snapshot is in remote R2, so the change feed correctly has zero items until a second distinct snapshot exists. Captures:

- `deployed-health.json`, `deployed-meta.json`
- `deployed-usage.headers.txt`, `deployed-usage-summary.json` — `/api/usage` returns 200, CC-BY-SA-3.0 licence, attribution, source package/modifications, snapshot and 240 regions. The full 1.5 MB response is not committed; the summary is extracted from it.
- `deployed-feed.headers.txt`, `deployed-feed.json` — 200, `application/feed+json; charset=utf-8`, ETag, snapshot header, 0 items, full licence attribution.
- `deployed-feed-304.headers.txt` — 304 for the matching ETag.

Note: Cloudflare rewrote the browser `max-age` on the deployed response (`max-age=14400, s-maxage=300`); the Worker's origin value (`max-age=60, s-maxage=300`) is visible in the local captures.

## Workers Builds auto-deploy

On 2026-12-27 a push to `main` (`beb7fa0`) triggered Cloudflare Workers Builds. GitHub reported `Workers Builds: shiptarget` as successful. The build deployed version `146d9b16-10cf-4ff2-9e64-0329ba7ff89d`, and `wrangler deployments list` showed it at 100% of traffic. `/api/health`, `/api/meta` and a validation request against the live Worker passed after the deploy.
