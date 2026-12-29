# Hybrid usage evidence — 2026-12-28

This capture verifies the first live RUM Archive (Cloudflare BEACON) hybrid snapshot and BigQuery fetch path.

## GCP / BigQuery setup

- User created a personal Google Cloud project with BigQuery Sandbox (no billing account) and a service account with `roles/bigquery.jobUser`.
- `shiptarget-sync` Worker secrets: `GCP_SERVICE_ACCOUNT_JSON` and `GCP_PROJECT_ID` (write-only; values not stored in the repo or vault). A temporary `RUM_USAGE_DATE` test secret was deleted after testing.
- Worker code `f0b9058` (later `708d621` added manual `?date=` override and readable `/run` errors; `e638954`/`87c4d13` improved trigger/diagnostic output). Sync Worker deployed version `33f1d57d-cae5-4dbe-976c-33711b9b100d`; cron `17 13 * * *` (13:17 UTC).
- Query uses one `DATE` partition, `maximumBytesBilled = 21474836480` (20 GiB; override `RUM_MAX_BYTES_BILLED`), and filters `DEVICETYPE IN ('Mobile','Desktop','Tablet')`. SQL also selects `OS` and `OSVERSION` (added to the original six-column plan for accurate family+OS mapping; Chrome iOS and WebKit views use iOS `OSVERSION` for `ios_saf`).

## Fetch timing guard

At 09:29 UTC on 2026-12-28, the default previous-day fetch (`2026-12-27`) ran and failed cleanly:

`No RUM Archive rows for 2026-12-27. RUM Archive publishes prior-day data daily (often around 12:00 UTC); check the date or try again later.`

No snapshot was uploaded on that failure, and the live caniuse-only fallback remained intact. RUM Archive prior-day data was fetched for `2026-12-26` as the test date (`RUM_USAGE_DATE=2026-12-26 pnpm sync:trigger`, now sent as `POST /run?date=2026-12-26`).

## Real fetch and UA mapping

Fetch result for `2026-12-26`:

- `rows=617978`, `beacons=4028140687`
- Devices: Mobile 70.31%, Desktop 27.87%, Tablet 1.82%
- Repeat fetch hit BigQuery cache: `cacheHit=true`, `bytesProcessed=0`, `bytesBilled=0` (first uncached run stayed inside the 20 GiB `maximumBytesBilled` guard)
- Top families: Chrome Mobile 40.86%, Chrome 20.24%, Mobile Safari 9.60%, Chrome Mobile Webview 9.25%, (empty) 8.64%, Edge 2.51%, Samsung Internet 2.23%, Firefox 1.30%, Safari 1.30%, Chrome Derivative 0.91%, Mobile Safari Webview 0.88%, UCBrowser Mobile 0.63%, Opera Mobile 0.55%
- Top family/OS/device combinations verified: Chrome Mobile/Android OS/Mobile 36.56%, Chrome/Windows/Desktop 14.60%, Mobile Safari/iOS/Mobile 9.53%, Chrome Mobile Webview/Android OS/Mobile 8.84%, (empty)/(empty)/Mobile 5.86%, Chrome Mobile/iOS/Mobile 4.06%, Chrome/Linux/Desktop 2.84%, (empty)/(empty)/Desktop 2.51%, etc.

The first hybrid snapshot with the initial mapping had `rumUnmappedSharePct = 25.5%`. Diagnostics showed the gaps were Cloudflare BEACON's actual family names:

- `Chrome Mobile` on iOS (`4.3%`) mapped to `ios_saf` using `OSVERSION`
- `Chrome Mobile Webview` on Android (`9.25%`) mapped to `android`
- `Mobile Safari Webview` on iOS (`0.88%`) mapped to `ios_saf` using `OSVERSION`

After adding those rules (`d7cce43`), `rumUnmappedSharePct = 11.09%`; remaining intentionally unattributed: `(empty)` 8.64%, Chrome Derivative 0.91%, UCBrowser Mobile 0.63%, Instagram 0.33%, Facebook 0.29% (in-app/derivative/unknown user agents; uncounted in supported coverage). The intermediate first hybrid snapshot (`832870b3…`, 25.5% unmapped) was deleted from R2; the marker points to the corrected snapshot.

## Published hybrid snapshot

- Key: `snapshots/v1/20261228-094428423Z-52205fb051ad1673970599b30eb96deb7df63402d2f66acb6ee2651c2e1d1175.json`
- Content hash: `52205fb051ad1673970599b30eb96deb7df63402d2f66acb6ee2651c2e1d1175`
- Published at: `2026-12-28T09:44:28.423Z`
- Payload stats: `featureCount=1244`, `aliasCount=12`, `regionCount=240`, `usageCells=100267`, `usageTotalGlobalPct=97.54`, `rumDate=2026-12-26`, `rumCountryCount=50`, `rumUnmappedSharePct=11.09`, `deviceSliceCount=153`
- Snapshot bytes: `2,941,580` (under the 5 MB test bound); compile elapsed ~16s in the container
- Sources: web-features 3.51.0 (Apache-2.0), browser-compat-data 8.1.14 (CC0-1.0), caniuse-lite 1.0.30001835 (CC-BY-4.0; usage CC-BY-SA-4.0), rum-archive 2026-12-26 (CC-BY-SA-4.0), baseline-browser-mapping 2.11.46 (Apache-2.0)

## Live API verification

- `GET /api/meta`: `devices = ["all","mobile","desktop","tablet"]`; snapshot hash `52205fb0…`; stats above; sources include `rum-archive`; attribution names Statcounter, caniuse, RUM Archive and Cloudflare RUM / Cloudflare BEACON; `disclaimer` is the hybrid text.
- `GET /api/usage`: `license = CC-BY-SA-4.0`, `licenseUrl = https://creativecommons.org/licenses/by-sa/4.0/`, combined attribution, `licenseNotes` states CC-BY-SA-3.0 terms apply to caniuse-derived `all` slices and CC-BY-SA-4.0 terms to RUM Archive slices and the combined dataset, `sources = ["caniuse-lite","rum-archive"]`, disclaimer equals `/api/meta`. Response is ~3.19 MB.
- Global attributed totals: `all` 97.541% (caniuse), `mobile` 89.263%, `desktop` 88.533%, `tablet` 81.334% (RUM). RUM agents include `and_chr`, `and_ff`, `android`, `ios_saf`, `op_mob`, `samsung` on mobile/tablet and `chrome`, `edge`, `firefox`, `opera`, `safari` on desktop.
- `alt-eu` has only `all` (no RUM slices); US and DE have `mobile`, `desktop`, `tablet` where rows exist (US has all three; DE has slices per rows).
- `GET /api/feed?q=baseline+widely+available&region=US&device=mobile&features=subgrid&cadence=weekly&format=json`: HTTP 200, JSON Feed 1.1, attribution includes every source.
- R2 marker `state/latest-content-hash` = `52205fb0…`. The original caniuse-only snapshot `b1c80084…` remains in R2 history; the corrected hybrid snapshot is the newest.

## Remaining data-date note

RUM Archive data for `2026-12-27` was not yet published at 09:29 UTC. The next daily Cron Trigger at 13:17 UTC will fetch `2026-12-27` (or run `RUM_USAGE_DATE=2026-12-27 pnpm sync:trigger` after publication around 12:00 UTC) and publish a newer hybrid snapshot.

## 2026-12-29 timing correction and backfill

- The `2026-12-29T13:17:58Z` Cron run failed cleanly before upload because the `2026-12-28` RUM Archive partition was still unpublished. BigQuery partition updates for recent days landed around `14:33–17:44 UTC`, so the schedule moved to 18:17 UTC.
- Backfilled `RUM_USAGE_DATE=2026-12-27 pnpm sync:trigger` at `15:33:11Z`: `rows=623934`, `beacons=4067949537`, `devices Mobile=70.53% Desktop=27.60% Tablet=1.87%`, `unmappedGlobal=11.15%`, published snapshot `fba9fb56…` with RUM date `2026-12-27` (100,584 usage cells, 153 device slices). `/api/meta` and the R2 marker updated to `fba9fb56…`.
