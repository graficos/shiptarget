---
title: How fresh the data is
description: When snapshots update, what delays new feeds, and why instant is not real time.
section: How it works
order: 25
---

ShipTarget is not a real-time release tracker. A new answer appears only after the source data
changes, a snapshot is compiled and published, and caches refresh. This page explains each delay in
plain language.

## Snapshots and what you see

A snapshot is one compiled copy of feature support, browser release dates and usage shares. It
records the source versions, licences, a content hash and a publish time. The
[API metadata](https://shiptarget.graficos.net/api/meta) always names the newest published snapshot,
its publish time and hash.

The Inspector and the static pages on this site are built from a bundled snapshot. The date shown in
the page header, Inspector status bar or result note is that snapshot's publish time. A bundled page
can lag the live API until the site is rebuilt; the live API, feeds and `/api/meta` read the newest
published snapshot.

## What delays a new snapshot

1. **Data package updates.** GitHub's Dependabot checks daily. It groups `web-features`,
   `@mdn/browser-compat-data`, `caniuse-lite`, `browserslist` and `baseline-browser-mapping` into
   one pull request. Patch and minor updates wait 3 days before the pull request opens; major
   updates wait 7 days. Security updates are exempt from the wait. Auto-merge is off, so a person
   reviews and merges after CI passes.
2. **The daily scheduled sync.** Merging a pull request deploys Worker code but does not publish a
   snapshot. The `shiptarget-sync` Worker runs every day at 18:17 UTC. It checks out `main`, fetches
   the previous UTC day of RUM Archive usage when configured, compiles a snapshot and uploads it only
   when the content hash changed. A run takes about 1 to 3 minutes.
3. **RUM Archive timing.** RUM Archive publishes a day's usage data during the following afternoon;
   recent partitions landed between about 14:30 and 18:00 UTC. The 18:17 UTC sync leaves buffer after
   that window. If RUM Archive returns no rows for the previous day, the sync stops without uploading
   rather than publishing a snapshot with missing device slices; the previous snapshot stays live.
4. **Unchanged content is skipped.** If the compiled snapshot has the same content hash as the live
   one, no new snapshot is uploaded. A new snapshot is created only when something in the data
   changed.
5. **Caches.** The Worker caches responses at the edge and browsers cache feed responses too. Instant
   feed responses use a 60 second browser cache and 5 minute shared cache; weekly feeds use 15 minutes
   and 24 hours. Cloudflare can rewrite browser cache times. A new snapshot gets a new cache key, so
   a deploy or cache purge is not needed for the Worker to serve it.

A manual sync can run sooner after a merge when an operator triggers one, but it does not bypass
upstream data delays or RUM Archive publication. Self-hosters choose their own schedule; see the
[self-host guide](https://github.com/graficos/shiptarget/blob/main/docs/self-hosting.md).

## What instant and weekly mean

- `instant` compares the two newest published snapshots. It is the fastest cadence, not real time.
- `weekly` covers the trailing 7 days and includes the newest snapshot at or before the start of that
  window as its baseline.
- An event's date is the publish time of the snapshot that first reported it. Events keep their ID
  and date as newer snapshots arrive.

A typical patch or minor data package change appears about 3 to 4 days after release: up to 3 days
cooldown, review and merge, up to 24 hours until the next 18:17 UTC sync, the run itself and cache
time. A major update can take up to about 8 days, plus review time. A daily RUM-only update normally
appears shortly after the 18:17 UTC sync when RUM Archive data is available. These are normal delays,
not guarantees: a failed fetch, failed CI or unmerged pull request can add time.

See [change feeds](/docs/change-feeds) for events and API parameters and
[data sources and licences](/docs/data-sources) for the datasets behind each snapshot.
