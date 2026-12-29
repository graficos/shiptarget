# Self-hosting ShipTarget

Requirements: Node >= 22.18 (Node 26 tested), pnpm via Vite+, a Cloudflare account with R2 and D1, and wrangler authenticated (`pnpm exec wrangler login`). `@graficos/herald` comes from npm. A Workers Paid plan is needed only if you run the scheduled sync Container. A Google Cloud project with BigQuery Sandbox is optional, only for RUM Archive device usage slices.

```sh
# Build and verify ShipTarget
vp install && pnpm build && vp check && pnpm test
```

Edit `apps/worker/wrangler.jsonc`:

- change `r2_buckets[0].bucket_name` if you do not want `shiptarget-snapshots`;
- create the waitlist database with `pnpm exec wrangler d1 create shiptarget-waitlist` and set its ID in `d1_databases[0].database_id`;
- set `vars.PUBLIC_SITE_URL` to the origin where feature pages live (links in feeds point there; the Worker serves `/features/<id>` on that origin);
- set `vars.TURNSTILE_SITE_KEY` to the public Cloudflare Turnstile site key for the hostname, and run `pnpm exec wrangler secret put TURNSTILE_SECRET` from `apps/worker` with the matching secret key;
- set `vars.WAITLIST_FROM_EMAIL` (a sender on a Resend-verified domain) and `vars.WAITLIST_REPLY_TO_EMAIL`, and run `pnpm exec wrangler secret put RESEND_API_KEY` from `apps/worker` with a Resend API key;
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

The API Worker owns `shiptarget.graficos.net/api/*` as a zone route; the site Worker in `apps/web` owns `shiptarget.graficos.net/*`, serving the static Nuxt feature pages and redirecting moved IDs. Cloudflare routes each request to the most specific matching pattern, so no Custom Domain is used. The endpoint parameters, response types and status codes are in the [API reference](https://shiptarget.graficos.net/docs/api), with an OpenAPI 3.1 document at <https://shiptarget.graficos.net/openapi.json>.

```sh
cd apps/worker
pnpm exec wrangler d1 migrations apply shiptarget-waitlist --remote
pnpm exec wrangler deploy
```

Build and deploy the static site Worker:

```sh
cd apps/web
pnpm run build
pnpm deploy
```

A snapshot change needs a new site build. The build reads the catalog from `/api/catalog` when it is reachable and falls back to the pinned data packages otherwise.

Verify:

```sh
curl https://<your-worker>/api/health
curl https://<your-worker>/api/meta | jq '{snapshot, resolver, sources}'
curl 'https://<your-worker>/api/feed?q=baseline+widely+available&cadence=weekly&format=json'
curl https://<your-worker>/api/features/popover
```

The Worker reads snapshots from R2 on demand, caches successful feeds at the edge keyed by canonical query + latest snapshot hash, and stores waitlist signups in D1 after Cloudflare Turnstile verification. `wrangler deploy --dry-run --outdir dist` is the build check and proves compile-only dependencies stay out of the bundle.

The waitlist uses double opt-in: `POST /api/waitlist` stores a pending record and emails a confirmation link through Resend (`RESEND_API_KEY`); confirmation activates the entry, and unconfirmed records are deleted after 7 days. Every waitlist email includes an unsubscribe link that removes the entry and stores a hashed suppression record, and the Worker Cron Trigger (`23 4 * * *`) deletes expired pending rows and confirmed entries older than 12 months after the last waitlist email. Apply all migrations (`0001_waitlist.sql`, `0002_waitlist_compliance.sql`) with the command above. The waitlist stays disabled when storage, Turnstile or Resend is not configured: `GET /api/waitlist/config` returns `siteKey: null`, `POST /api/waitlist` returns `503`, and the form shows a temporary-unavailable message. Change the controller/contact details in `apps/web/app/lib/site.ts`, `apps/web/app/pages/privacy.vue` and `vars.WAITLIST_FROM_EMAIL` when self-hosting the public site.

## Scheduled sync in Cloudflare

`apps/sync` is a separate Worker (`shiptarget-sync`) with a Cron Trigger at **18:17 UTC** (`17 18 * * *`) and a Durable Object Container. Each run starts the managed `cloudflare/debian-trixie` image, clones `SYNC_REPO_URL` at `SYNC_BRANCH`, runs `node scripts/fetch-rum-usage.ts` then `node scripts/sync-data.ts` when GCP secrets are configured (otherwise compiles caniuse-only), then uploads the snapshot and marker to R2 through a `WorkerEntrypoint` gateway. The container gets no R2 credentials. Edit `apps/sync/wrangler.jsonc` first if your bucket, repo or branch differ. Deploy it from the repo root:

```sh
cd apps/sync
pnpm deploy
```

### Hybrid RUM Archive usage (optional)

By default snapshots use caniuse-lite only (`device=all`). To add real device slices, configure RUM Archive (Cloudflare BEACON) ingestion. It adds `mobile`, `desktop` and `tablet` slices from one complete UTC day for `global` and the top 50 RUM countries, while `all` stays caniuse-lite. No slice mixes sources and slices are never added together. Cloudflare BEACON data is CC-BY-SA-4.0.

If both `GCP_SERVICE_ACCOUNT_JSON` and `GCP_PROJECT_ID` are set on `shiptarget-sync`, the Container runs `scripts/fetch-rum-usage.ts` before `scripts/sync-data.ts` and compiles a hybrid snapshot. If RUM is not configured, sync compiles a caniuse-only snapshot as before. If RUM is configured but the query returns no rows, sync fails instead of publishing missing device slices.

#### Google Cloud / BigQuery setup (Sandbox, no billing account)

Use a Google account and project dedicated to ShipTarget, not a work organization. BigQuery Sandbox needs no credit card and includes 1 TiB of queries per month. The query filters one `DATE` partition and sets `maximumBytesBilled` (default 20 GiB, override with `RUM_MAX_BYTES_BILLED`).

1. Create a Google Cloud project (for example `shiptarget-rum`) and leave it without a billing account so BigQuery Sandbox applies.
2. Enable the BigQuery API for the project.
3. In BigQuery console, star the public `cf-open-web-performance` project, or use the full table name `cf-open-web-performance.rumarchive.rumarchive_page_loads`.
4. Create a service account, for example `shiptarget-rum`.
5. Grant it `BigQuery Job User` (`roles/bigquery.jobUser`) on the project. No write roles are needed; the dataset is public read-only.
6. Create a JSON key for that service account. Add the key JSON to the Worker secret below and delete the downloaded file afterwards. Never commit the key or store it in the vault.
7. Store `GCP_PROJECT_ID` and `GCP_SERVICE_ACCOUNT_JSON` for `shiptarget-sync` in the Cloudflare dashboard (Workers & Pages -> shiptarget-sync -> Settings -> Variables and Secrets), or from the repo:

   ```sh
   cd apps/sync
   printf '%s' '<project-id>' | pnpm exec wrangler secret put GCP_PROJECT_ID
   pnpm exec wrangler secret put GCP_SERVICE_ACCOUNT_JSON < /path/to/key.json
   ```

   Wait a few seconds for secret propagation. Worker secrets are write-only.

8. Optional manual fallback: set repository variable `GCP_PROJECT_ID` and secret `GCP_SERVICE_ACCOUNT_JSON` for `.github/workflows/sync-data.yml`.

The sync Container receives these values as environment variables only; they are not written to the repository, image, snapshot or logs. The RUM input contract (`data/rum/usage-<date>.json`) is gitignored.

#### Manual RUM fetch and local hybrid compile

`node scripts/fetch-rum-usage.ts --date YYYY-MM-DD` writes `data/rum/usage-YYYY-MM-DD.json` (aggregated rows only: country, device, family, version, os, osVersion, beacons). Its default date is yesterday UTC. `--print-query` prints the BigQuery SQL without credentials. The sync Container runs it automatically when secrets exist; trigger a run with `pnpm sync:trigger`.

For a local run, use environment variables (never commit them):

```sh
export GCP_PROJECT_ID=<project-id>
export GCP_SERVICE_ACCOUNT_JSON="$(cat /path/to/key.json)"
node scripts/fetch-rum-usage.ts --date 2026-12-27
RUM_USAGE_FILE=data/rum/usage-2026-12-27.json node scripts/sync-data.ts
```

For a manual test date, run `RUM_USAGE_DATE=YYYY-MM-DD pnpm sync:trigger`; the helper sends it as `POST /run?date=YYYY-MM-DD` and the Container passes it to the fetch script. RUM Archive publishes prior-day data during the following afternoon (observed partition updates about 14:30–18:00 UTC), so the daily sync runs at 18:17 UTC. The compiled snapshot records the actual RUM date in `rum-archive` source version and stats; `/api/usage` and `/api/meta` report it. If the query returns no rows, fetch fails and sync stops rather than publishing a snapshot without device slices.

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

Containers require the Workers Paid plan. A daily `basic` instance run is short (about 30 seconds) and fits inside the included container usage. In the hosted repo, Workers Builds auto-deploys both `apps/worker` (`shiptarget`) and `apps/sync` (`shiptarget-sync`) on push to `main`; self-hosters should connect `apps/sync` as its own Workers Builds project (root directory `apps/sync`) or deploy it with `pnpm deploy`. Build previews are not needed: `shiptarget-sync` has previews off, and previews must not point at production R2 or scheduled jobs. If you enable Worker Previews later (`npx wrangler preview`), add a `previews` block with preview-only bindings and resources.

## Refresh data manually

Run `node scripts/sync-data.ts` (optionally `--rum-file data/rum/usage-<date>.json`) and upload the new key, use the Cloudflare sync Worker above, or trigger the manual `Sync data` GitHub Actions workflow (it needs `CLOUDFLARE_API_TOKEN` with R2 edit and `CLOUDFLARE_ACCOUNT_ID`; it fetches RUM Archive only when `GCP_PROJECT_ID` variable and `GCP_SERVICE_ACCOUNT_JSON` secret are also set). A snapshot whose content hash is unchanged is skipped; the Worker keeps serving it. New content gets a new key, which becomes the newest snapshot automatically and bypasses old cache entries. To roll back, see below.

## Snapshot retention

After a successful sync run, `shiptarget-sync` deletes snapshots older than the feed window. It keeps the latest snapshots from the trailing 7 days plus the newest snapshot at or before that boundary, which is the baseline the weekly feed compares against; instant feeds need only the latest two, which are always included. Only valid `snapshots/vN/<publishedAt>-<hash>.json` objects are pruned. The marker and other R2 objects are untouched. Manual uploads do not prune automatically, so prune them with the same rule if you do not use the sync Worker.

## Roll back a snapshot

Snapshots are immutable objects named `snapshots/v1/<publishedAt>-<contentHash>.json`; the Worker serves the newest valid key. Retention keeps only the feed window plus its boundary snapshot, so rollback is limited to retained history. To roll back:

1. Delete the newer snapshot objects under `snapshots/v1/` in R2 (Cloudflare dashboard or R2 API; `wrangler r2 object` has no list command).
2. Update `state/latest-content-hash` to the content hash of the snapshot that should now be latest (the 64-hex part of its key), or delete the marker so the next sync compares from scratch and re-uploads. A stale marker can make the next sync skip an upload.
3. Cache keys include the snapshot hash, so snapshots are cached separately; no cache purge is normally needed.

## Licence duties when you publish

If your snapshot includes caniuse-lite usage shares, keep the attribution and licence metadata in `/api/meta`, `/api/usage` and feed output. A caniuse-only `/api/usage` publishes the adapted usage dataset under CC BY-SA 3.0 with attribution to Statcounter Global Stats and caniuse.com, its source package and the modifications.

When RUM Archive device slices are included, `/api/usage` publishes the combined adapted usage dataset under CC BY-SA 4.0. Keep attribution to Statcounter Global Stats, caniuse.com, RUM Archive (link back to https://rumarchive.com/) and Cloudflare RUM / Cloudflare BEACON, link both source licences (CC BY-SA 3.0 and 4.0), and state the changes. Both source licences apply to their portions of the dataset. `/api/meta`, `/api/usage` and README carry the data disclaimer. Removing attribution, closing that dataset, or relicensing it is not permitted. See `docs/research/hybrid-usage-plan.md`, `docs/research/data-license-review.md` and `THIRD_PARTY_NOTICES.md`.
