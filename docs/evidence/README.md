# Evidence captures — 2026-12-27 (refreshed 2026-12-28)

The local demo captures were taken on 2026-12-27 against the code in this repo. The deployed Worker captures were refreshed on 2026-12-28 against the first hybrid snapshot. Code in the repository is Apache-2.0. Data values in these captures, including coverage percentages, remain under the source data licenses listed in [THIRD_PARTY_NOTICES.md](../../THIRD_PARTY_NOTICES.md).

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

Deployed to the Cloudflare account `Gnet` with the `shiptarget-snapshots` R2 bucket. Captures reflect the first hybrid snapshot `52205fb0…` (RUM date `2026-12-26`):

- `deployed-health.json`, `deployed-meta.json` — hybrid snapshot `52205fb0…` (RUM date `2026-12-26`), devices `all`/`mobile`/`desktop`/`tablet`, sources including `rum-archive`, hybrid disclaimer, stats (`usageCells=100267`, `deviceSliceCount=153`, `rumCountryCount=50`, `rumUnmappedSharePct=11.09`).
- `deployed-usage.headers.txt`, `deployed-usage-summary.json` — `/api/usage` returns 200, CC-BY-SA-4.0 licence, combined attribution, `licenseNotes`, `sources` (`caniuse-lite`, `rum-archive`), hybrid data disclaimer, snapshot and 240 regions. The full ~3.2 MB response is not committed; the summary is extracted from it.
- `deployed-feed.headers.txt`, `deployed-feed.json` — 200, `application/feed+json; charset=utf-8`, ETag, snapshot header, 0 items, full licence attribution including caniuse, Statcounter, RUM Archive and Cloudflare.
- `deployed-feed-304.headers.txt` — 304 for the matching ETag.

The full hybrid ingestion evidence (BigQuery fetch, timing guard, UA mapping diagnostics, live statistics) is in [hybrid-usage.md](hybrid-usage.md).

Note: Cloudflare rewrote the browser `max-age` on the deployed response (`max-age=14400, s-maxage=300`); the Worker's origin value (`max-age=60, s-maxage=300`) is visible in the local captures.

## Workers Builds auto-deploy

On 2026-12-27 a push to `main` (`beb7fa0`) triggered Cloudflare Workers Builds. GitHub reported `Workers Builds: shiptarget` as successful. The build deployed version `146d9b16-10cf-4ff2-9e64-0329ba7ff89d`, and `wrangler deployments list` showed it at 100% of traffic. `/api/health`, `/api/meta` and a validation request against the live Worker passed after the deploy.

After the license metadata update (commit `3989254`), Workers Builds deployed version `9930ff51-d792-43eb-a824-0b5b82e3cdd8` and the Sync data workflow published snapshot `b1c80084a10176c77d94ab00f2fdc46dbe0ee4b5e7147c53568a63e629ef2332`. The `deployed-*` captures in this folder reflect that snapshot and the expanded attribution text.

## Cloudflare scheduled sync (`shiptarget-sync`)

On 2026-12-28 the daily sync moved to a Cloudflare Cron Trigger + Container Worker in `apps/sync`. Deploy, manual run and R2 gateway upload evidence is in [cloudflare-sync.md](cloudflare-sync.md); hybrid RUM fetch evidence is in [hybrid-usage.md](hybrid-usage.md). Cron moved to 18:17 UTC (`17 18 * * *`) on 2026-12-29 after the 13:17 UTC runs failed before RUM Archive publication; see [cloudflare-sync.md](cloudflare-sync.md). The GitHub Actions `Sync data` workflow is now a manual fallback.
