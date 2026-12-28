# Cloudflare scheduled sync evidence — 2026-12-28

The snapshot sync moved from a GitHub Actions schedule to a Cloudflare Cron Trigger + Container Worker in `apps/sync` (`shiptarget-sync`). The Worker was deployed to the `Gnet` account on 2026-12-28:

- Worker URL: `https://shiptarget-sync.graficos-net.workers.dev`
- Cron schedule: `17 3 * * *` (03:17 UTC daily)
- Deployed code version: `571872f2-d399-4be3-95fc-81e901be5d1b` (includes tail-preserving container output). Secret rotations after deploy create `Secret Change` versions with the same code.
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
