---
title: Data sources and licences
description: The open datasets behind feature support, browser releases and usage shares.
section: Project
order: 50
---

ShipTarget uses open datasets for feature support, browser releases and usage shares. Every
snapshot records the source versions, licences and attribution. Coverage percentages are
statistical extrapolations from aggregate global stats and do not measure your own visitors.

| Source                          | What it supplies                                                                     | Licence                                            |
| ------------------------------- | ------------------------------------------------------------------------------------ | -------------------------------------------------- |
| web-features                    | Feature catalogue, Baseline status, support versions, moved and split aliases.       | Apache-2.0                                         |
| MDN browser-compat-data         | Browser release dates, engines and compatibility data.                               | CC0-1.0                                            |
| caniuse-lite                    | Feature crosswalk and `all` usage shares. Credits Statcounter Global Stats.          | CC-BY-4.0 for code. Usage shares use CC-BY-SA-3.0. |
| RUM Archive (Cloudflare BEACON) | Sampled `mobile`, `desktop` and `tablet` slices for global and the top 50 countries. | CC-BY-SA-4.0                                       |
| baseline-browser-mapping        | Engine versions for browsers that share a rendering engine.                          | Apache-2.0                                         |

The combined adapted usage dataset is published at
[`/api/usage`](https://shiptarget.graficos.net/api/usage) under CC-BY-SA-4.0. It credits Statcounter
Global Stats, caniuse.com, RUM Archive and Cloudflare RUM / Cloudflare BEACON. Source versions,
licences and attribution are at [`/api/meta`](https://shiptarget.graficos.net/api/meta). Full notices
are in `THIRD_PARTY_NOTICES.md` in the
[repository](https://github.com/graficos/shiptarget/blob/main/THIRD_PARTY_NOTICES.md).

Device slices use RUM Archive sampled traffic and are not a global census. `all` slices use
caniuse-lite with a different sample. Do not add them together.

Each feature page states the snapshot it was built from and links back to the live metadata.
[How fresh the data is](/docs/freshness) covers snapshot timing, delays and feed cache times. The
[API reference](/docs/api) documents every endpoint, response type and status code.
