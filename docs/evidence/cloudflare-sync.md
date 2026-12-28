# Cloudflare scheduled sync evidence — 2026-12-28

The snapshot sync moved from a GitHub Actions schedule to a Cloudflare Cron Trigger + Container Worker in `apps/sync` (`shiptarget-sync`). The Worker was deployed to the `Gnet` account on 2026-12-28:

- Worker URL: `https://shiptarget-sync.graficos-net.workers.dev`
- Cron schedule: `17 3 * * *` (03:17 UTC daily)
- Deployed code version: `4736991c-b051-4ed0-8aff-bad11a2fa12c`. The latest active version at capture time is `26461300-2648-4c2b-9a4f-bc6d3252cbb2`, a secret-change version carrying the same code.
- Container: managed `cloudflare/debian-trixie` image, `basic` instance, started for one run and destroyed after it
- Bindings: `SYNC_CONTAINER` Durable Object, `SNAPSHOTS` R2 bucket, `SYNC_REPO_URL`, `SYNC_BRANCH`
- Secret: `SYNC_TRIGGER_TOKEN` (manual trigger auth only; value not captured here). `POST /run` without it returns 401.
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
