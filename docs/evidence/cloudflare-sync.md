# Cloudflare scheduled sync evidence — 2026-12-28

The snapshot sync moved from a GitHub Actions schedule to a Cloudflare Cron Trigger + Container Worker in `apps/sync` (`shiptarget-sync`). The Worker was deployed to the `Gnet` account on 2026-12-28:

- Worker URL: `https://shiptarget-sync.graficos-net.workers.dev`
- Cron schedule at this capture: `17 3 * * *` (03:17 UTC daily). **Later 2026-12-28:** moved to `17 13 * * *` (13:17 UTC) for RUM Archive publication timing and hybrid ingestion; see [hybrid-usage.md](hybrid-usage.md). **Later 2026-12-29:** moved to `17 18 * * *` (18:17 UTC) after the 13:17 runs failed before RUM publication; see below.
- Deployed code version at capture: `fb99333f-dde0-42df-a03c-88f9eef1b7ec` (deployed by Workers Builds from commit `c055d5a`, Build ID `df25b273-6e82-49a9-bf23-d80bc182b5ba`). Earlier manual code version `571872f2-d399-4be3-95fc-81e901be5d1b` includes tail-preserving output.
- Container: managed `cloudflare/debian-trixie` image, `basic` instance, started for one run and destroyed after it
- Bindings: `SYNC_CONTAINER` Durable Object, `SNAPSHOTS` R2 bucket, `SYNC_REPO_URL`, `SYNC_BRANCH`
- Secret: `SYNC_TRIGGER_TOKEN` (manual trigger auth only; value never captured or saved). `POST /run` without it returns 401. Worker secrets are write-only; rotate with `cd apps/sync && pnpm exec wrangler secret put SYNC_TRIGGER_TOKEN` or let `pnpm sync:trigger` rotate a fresh in-memory value.
- `GET /health` returns `{"ok":true,"service":"shiptarget-sync"}`.

## Run 1 — unchanged snapshot skip

- Trigger: `POST /run` with bearer token, started `2026-12-28T07:27:30.536Z`, finished `2026-12-28T07:27:56.661Z`, exit code 0 (about 27 s).
- Container installed git, ca-certificates and pnpm 12.31.0, cloned `main`, ran `pnpm install --frozen-lockfile --prod` and `node scripts/sync-data.ts`.
- Compile output: 1,244 features, 12 aliases, 240 regions, 48,985 usage cells, 2,222,355 bytes.
- Content hash `b1c80084a10176c77d94ab00f2fdc46dbe0ee4b5e7147c53568a63e629ef2332`, equal to the live marker, so `upload-snapshot.ts` logged:
  `Snapshot content unchanged (b1c80084a10176c77d94ab00f2fdc46dbe0ee4b5e7147c53568a63e629ef2332); skipping upload.`

## Run 2 — upload path through the R2 gateway

To prove the write path, the R2 marker was temporarily deleted, then `POST /run` was triggered again:

- Started `2026-12-28T07:29:35.541Z`, finished `2026-12-28T07:30:05.332Z`, exit code 0 (about 30 s).
- Container logged `Published snapshots/v1/20261228-073000256Z-b1c80084a10176c77d94ab00f2fdc46dbe0ee4b5e7147c53568a63e629ef2332.json`.
- The marker was re-created with `b1c80084a10176c77d94ab00f2fdc46dbe0ee4b5e7147c53568a63e629ef2332` through the container's `http://shiptarget.r2` outbound intercept (`WorkerEntrypoint` gateway using the Worker's R2 binding). The container held no R2 credentials.
- The temporary duplicate snapshot object was deleted after the check. The live `/api/meta` snapshot remains `snapshots/v1/20261227-173211989Z-b1c80084a10176c77d94ab00f2fdc46dbe0ee4b5e7147c53568a63e629ef2332.json` with the same content hash.

## Notes

- The daily Cron Trigger has not yet fired in production at capture time; the manual `/run` exercised the same Durable Object `run()` path that `scheduled()` calls.
- `server-side` execution happens in the Container; the feed Worker bundle is unchanged and does not include sync code.
- Cloudflare CLI (`wrangler`) deploys `shiptarget-sync` manually. Workers Builds auto-deploy is configured for `apps/worker` only; connect `apps/sync` as its own Workers Builds project if auto-deploy is wanted.
- The GitHub Actions `Sync data` workflow is kept as a manual `workflow_dispatch` fallback and no longer has a schedule.


## Run 3 — another agent trigger without a stored token (`pnpm sync:trigger`)

`scripts/trigger-sync.ts` was added so an agent with local Wrangler OAuth can trigger a run without knowing the stored secret:

- It generates a 32-byte random token in memory, sets `SYNC_TRIGGER_TOKEN` through `wrangler secret put` in `apps/sync`, waits/retries through secret and route propagation (401/404), calls `POST /run`, prints the run result, and never writes the token to disk.
- Verified `2026-12-28T07:47:19.246Z` → `2026-12-28T07:47:48.025Z` (~29 s), exit 0, output ended with `Snapshot content unchanged (b1c80084…); skipping upload.`
- Rotating the secret invalidates any previous token; to trigger with an existing shared token instead, pass `SYNC_TRIGGER_TOKEN=<token> pnpm sync:trigger` and it skips rotation. `SYNC_TRIGGER_URL` overrides the default sync Worker URL.
- The first run after a deploy/secret rotation can briefly hit an older code version or 401 while Cloudflare propagates; wait a few seconds or rerun.

## Cron Trigger firing test (2026-12-28)

The production schedule `17 3 * * *` was already configured (schedules API, created `2026-12-28T07:26:56Z`), but its first production firing is `2026-12-29 03:17 UTC`. To confirm the real Cloudflare Cron Trigger path before then, a temporary one-shot trigger was added and removed:

- Temporary trigger: `29 8 28 12 *` (08:29 UTC on 2026-12-28), deployed with `17 3 * * *` retained at `08:10:21Z` (version `0185c65a-a781-47d2-bb94-cb85b34bc98f`).
- `wrangler tail shiptarget-sync --format json` captured the scheduled invocation at `08:30:28Z`:
  `sync run cron:29 8 28 12 * exit=0 at 2026-12-28T08:30:25.420Z`
- The temporary trigger was removed and production schedule restored to `17 3 * * *` at `08:30:28Z` (version `51247c4f-a833-4660-b78c-d97377b9cf19`); working tree clean and schedules API back to the single production trigger.
- Cloudflare cron changes can take several minutes (up to 15) to propagate; this test took ~18 minutes from deploy to firing.


## Workers Builds auto-deploy (2026-12-28)

The user connected `graficos/shiptarget` to the `shiptarget-sync` Worker in the Cloudflare dashboard (~08:25 UTC); the Builds API itself requires a user-owned token and returns 403 for Wrangler OAuth. Settings for `shiptarget-sync`: branch `main`, root directory `apps/sync`, build command `cd ../.. && pnpm install --frozen-lockfile && pnpm --filter @graficos/shiptarget-sync build`, deploy command `pnpm exec wrangler deploy`, previews off.

- Push `c055d5a` (docs: verify Cloudflare Cron Trigger firing) triggered `Workers Builds: shiptarget-sync` — **success** — Build ID `df25b273-6e82-49a9-bf23-d80bc182b5ba`, Version ID `fb99333f-dde0-42df-a03c-88f9eef1b7ec`, created `2026-12-28T08:31:36Z`.
- Same push also ran `Workers Builds: shiptarget` (success) and CI `verify` (success).
- After the Builds deploy: `GET /health` returned `{"ok":true,"service":"shiptarget-sync"}`; unauthenticated `POST /run` returned 401 (secret preserved); Cloudflare schedules API still lists only `17 3 * * *`.
- Workers Builds now auto-deploys both `apps/worker` (`shiptarget`) and `apps/sync` (`shiptarget-sync`) on push to `main`.

## 2026-12-29 verification and schedule correction

- The `17 13 * * *` cron fired at `2026-12-29T13:17:58Z` and failed with `scriptThrewException` (1 error, 8.3 s). RUM Archive had no `2026-12-28` rows yet, so the fetch guard stopped the run before upload; R2 marker and `/api/meta` stayed on snapshot `52205fb0…` (RUM date `2026-12-26`).
- BigQuery `INFORMATION_SCHEMA.PARTITIONS` showed recent `rumarchive_page_loads` partitions landing at `14:33:51Z` (2026-12-24), `14:51:05Z` (2026-12-25), `16:16:14Z` (2026-12-26) and `17:44:39Z` (2026-12-27), all after 13:17 UTC. The schedule was moved to `17 18 * * *` (18:17 UTC).
- Retention: failed syncs skip `pruneSnapshots` (success-only housekeeping). Before backfill R2 held 3 valid snapshots plus the marker, all within the 7-day window, so the expected result was keep 3 / delete 0; the retention unit tests passed (4/4).
- Backfill `RUM_USAGE_DATE=2026-12-27 pnpm sync:trigger` succeeded at `15:33:11Z`: fetch `rows=623934`, `beacons=4067949537`, `bytesBilled=301989888`; published `snapshots/v1/20261229-153311209Z-fba9fb56c8b674f2c8fe3840b986f92a30dc5b6263560f755c6912d602da27a6.json` (RUM date `2026-12-27`, 3,049,972 bytes, 100,584 usage cells, unmapped 11.15%, 153 device slices). Marker moved to `fba9fb56…`; retention kept all 4 snapshots (0 deleted).
