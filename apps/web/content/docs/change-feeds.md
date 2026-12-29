---
title: Change feeds
description: Events, cadence, feed formats and API parameters for ShipTarget watches.
section: Tools
order: 30
---

One feed URL is one watch. The watch sets a target, a region, a device, an optional coverage bar,
a feature list, an optional browser list, a cadence and a feed format.

## Events

- **`ready`**: a feature meets the target and coverage bar for the first time in a snapshot.
- **`unblocked`**: a browser in the watched browser list adds support for a feature.

An event keeps its ID and date as new snapshots arrive. Switching between weekly and instant
cadence does not publish the same event twice.

## Cadence and formats

- `weekly` covers the trailing 7 days.
- `instant` compares the latest two snapshots. It is the fastest cadence, not real time.
- Feed formats are RSS 2.0, Atom 1.0 and JSON Feed 1.1.

Snapshots update on a daily schedule after upstream data changes. Read
[how fresh the data is](/docs/freshness) for the update order, typical delays and cache times.

## API parameters

The feed endpoint is [`/api/feed`](https://shiptarget.graficos.net/api/feed). The
[API reference](/docs/api) lists every endpoint, parameter type, response schema and status code.

| Parameter     | What it does                                                                                              |
| ------------- | --------------------------------------------------------------------------------------------------------- |
| `q`           | Browserslist query. Defaults to `baseline widely available`.                                              |
| `minCoverage` | Optional minimum native coverage percentage from 0 to 100.                                                |
| `region`      | Region code such as `global`, `US`, `DE` or `JP`. Defaults to `global`.                                   |
| `device`      | `all`, `mobile`, `desktop` or `tablet`. Defaults to `all`.                                                |
| `features`    | Comma-separated feature IDs. Narrows the watch to those features. Moved and split IDs resolve.            |
| `browsers`    | Comma-separated browser keys such as `safari` or `chrome`. Use it to watch when one browser adds support. |
| `cadence`     | `instant` or `weekly`. Defaults to `instant`.                                                             |
| `format`      | `rss`, `atom` or `json`. Defaults to `rss`.                                                               |

For example, [this weekly JSON feed](https://shiptarget.graficos.net/api/feed?q=baseline+widely+available&region=US&device=mobile&features=popover&browsers=safari_ios&minCoverage=95&cadence=weekly&format=json)
checks Popover in the United States on mobile with a 95% bar for Safari on iOS.

The Beta Notifications panel in the [Inspector](/app) turns simple phrases into controls and builds
a real feed URL from them. Its watch settings use the same features, three preset targets, four
regions and three devices as the Beta Inspector. Recent snapshots differ only in usage data, and no
feature support change has been published yet. A live feed stays empty until a snapshot changes an
answer for that watch.

## Self-host and hosted plans

The Worker, engine and feed renderers are open source under Apache-2.0. Self-hosting uses your own
Cloudflare account, an R2 bucket and a schedule. It is free to run and needs no account with
ShipTarget. The [self-host guide](https://github.com/graficos/shiptarget/blob/main/docs/self-hosting.md)
gives the setup steps.

A hosted plan is in development for teams: managed snapshots, saved and private watches, delivery
by email or webhook, custom usage data and support. Join the [waitlist](/waitlist) to get early
access when it opens.
