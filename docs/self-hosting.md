# Self-hosting ShipTarget

Requirements: Node >= 22.18 (Node 26 tested), pnpm via Vite+, a Cloudflare account with R2, and wrangler authenticated (`pnpm exec wrangler login`). Both repos checked out side by side: `herald/` and `shiptarget/`.

```sh
# 1. Build the neutral package (../herald)
vp install && vp check && vp test && vp pack

# 2. Build and verify ShipTarget
cd ../shiptarget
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

## Refresh data

Run `node scripts/sync-data.ts` (and upload the new key) on a schedule, or use the included GitHub Actions workflow with `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` secrets. A snapshot whose content hash is unchanged produces the same key; the Worker keeps serving it. New content gets a new key, which becomes the newest snapshot automatically and bypasses old cache entries. To roll back, delete the newer objects under `snapshots/v1/` in R2.

## Licence duties when you publish

If your snapshot includes caniuse-lite usage shares, keep the attribution and licence metadata in `/api/meta`, `/api/usage` and feed output. `/api/usage` publishes the adapted usage dataset under CC BY-SA 3.0 with attribution to Statcounter Global Stats and caniuse.com, its source package and the modifications. Removing attribution, closing that dataset, or relicensing it is not permitted. See `docs/research/data-sources.md`.
