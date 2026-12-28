# Self-hosting ShipTarget

Requirements: Node >= 22.18 (Node 26 tested), pnpm via Vite+, a Cloudflare account with R2, and wrangler authenticated (`pnpm exec wrangler login`). `@graficos/herald` comes from npm. A Workers Paid plan is needed only if you run the scheduled sync Container.

```sh
# Build and verify ShipTarget
vp install && pnpm build && vp check && pnpm test
```

Edit `apps/worker/wrangler.jsonc`:

- change `r2_buckets[0].bucket_name` if you do not want `shiptarget-snapshots`;
- set `vars.PUBLIC_SITE_URL` to the origin where feature pages will live (links in feeds point there);
- optionally set `vars.FEED_TITLE`.

## Publish a snapshot

```sh
node scripts/sync-data.ts                     # writes data/out/manifest.json + snapshot
cd apps/worker
pnpm exec wrangler r2 bucket create shiptarget-snapshots   # once
KEY=$(jq -r .key ../../data/out/manifest.json)
pnpm exec wrangler r2 object put "shiptarget-snapshots/$KEY" --file "../../data/out/$KEY" --remote
```

To try the feed without publishing real history, upload `data/demo/snapshots/v1/*.json` to the same bucket key prefix instead. Demo history is synthetic before its latest snapshot.

## Deploy

```sh
cd apps/worker
pnpm exec wrangler deploy
```

Verify:

```sh
curl https://<your-worker>/api/health
curl https://<your-worker>/api/meta | jq '{snapshot, resolver, sources}'
curl 'https://<your-worker>/api/feed?q=baseline+widely+available&cadence=weekly&format=json'
```

The Worker reads snapshots from R2 on demand, caches successful feeds at the edge keyed by canonical query + latest snapshot hash, and needs no D1, accounts or billing. `wrangler deploy --dry-run --outdir dist` is the build check and proves compile-only dependencies stay out of the bundle.

## Scheduled sync in Cloudflare

`apps/sync` is a separate Worker (`shiptarget-sync`) with a Cron Trigger at 03:17 UTC and a Durable Object Container. Each run starts the managed `cloudflare/debian-trixie` image, clones `SYNC_REPO_URL` at `SYNC_BRANCH`, runs `node scripts/sync-data.ts`, then uploads the snapshot and marker to R2 through a `WorkerEntrypoint` gateway. The container gets no R2 credentials. Edit `apps/sync/wrangler.jsonc` first if your bucket, repo or branch differ. Deploy it from the repo root:

```sh
cd apps/sync
pnpm deploy
```

### Manual runs and rotating `SYNC_TRIGGER_TOKEN`

Worker secret values are write-only: Cloudflare never returns the stored value, so another agent or machine cannot read `SYNC_TRIGGER_TOKEN` from the Worker. Generate the value yourself, then use it in both places. Keep it in your password manager if a person needs to call `/run` by hand.

Set or rotate the secret by hand:

```sh
openssl rand -hex 32                       # copy the value to your password manager
cd apps/sync
pnpm exec wrangler secret put SYNC_TRIGGER_TOKEN
# wait ~5–10 seconds for the secret to propagate
curl -X POST https://shiptarget-sync.<your-subdomain>.workers.dev/run \
  -H "Authorization: Bearer <token>"
```

If you already have the token in your environment and do not want to rotate it:

```sh
SYNC_TRIGGER_TOKEN=<token> pnpm sync:trigger
```

If you do not have the token value (for example, another agent working in this repo), run:

```sh
pnpm sync:trigger
```

`pnpm sync:trigger` generates a 32-byte random token in memory, sets it with `wrangler secret put SYNC_TRIGGER_TOKEN` in `apps/sync` using your local Wrangler login (needs Workers Scripts write), retries while the secret and route propagate (401/404), calls `POST /run`, prints the run result and never writes the token to disk. Because it rotates the secret, any previously saved token stops working. To use a shared token instead, set it yourself from your password manager and pass it through `SYNC_TRIGGER_TOKEN=<token> pnpm sync:trigger`. Set `SYNC_TRIGGER_URL` to target a different sync Worker URL.

To disable manual runs, delete the secret:

```sh
cd apps/sync
pnpm exec wrangler secret delete SYNC_TRIGGER_TOKEN
```

The daily Cron Trigger does not use this secret and keeps running.

Containers require the Workers Paid plan. A daily `basic` instance run is short (about 30 seconds) and fits inside the included container usage. In the hosted repo, Workers Builds auto-deploys both `apps/worker` (`shiptarget`) and `apps/sync` (`shiptarget-sync`) on push to `main`; self-hosters should connect `apps/sync` as its own Workers Builds project (root directory `apps/sync`) or deploy it with `pnpm deploy`.

## Refresh data manually

Run `node scripts/sync-data.ts` and upload the new key, use the Cloudflare sync Worker above, or trigger the manual `Sync data` GitHub Actions workflow (it needs `CLOUDFLARE_API_TOKEN` with R2 edit and `CLOUDFLARE_ACCOUNT_ID` secrets). A snapshot whose content hash is unchanged is skipped; the Worker keeps serving it. New content gets a new key, which becomes the newest snapshot automatically and bypasses old cache entries. To roll back, see below.

## Roll back a snapshot

Snapshots are immutable objects named `snapshots/v1/<publishedAt>-<contentHash>.json`; the Worker serves the newest valid key. To roll back:

1. Delete the newer snapshot objects under `snapshots/v1/` in R2 (Cloudflare dashboard or R2 API; `wrangler r2 object` has no list command).
2. Update `state/latest-content-hash` to the content hash of the snapshot that should now be latest (the 64-hex part of its key), or delete the marker so the next sync compares from scratch and re-uploads. A stale marker can make the next sync skip an upload.
3. Cache keys include the snapshot hash, so snapshots are cached separately; no cache purge is normally needed.

## Licence duties when you publish

If your snapshot includes caniuse-lite usage shares, keep the attribution and licence metadata in `/api/meta`, `/api/usage` and feed output. `/api/usage` publishes the adapted usage dataset under CC BY-SA 3.0 with attribution to Statcounter Global Stats and caniuse.com, its source package and the modifications. Removing attribution, closing that dataset, or relicensing it is not permitted. See `docs/research/data-sources.md`.
