# @graficos/shiptarget-core

Browser-target policy resolution, coverage/readiness evaluation and change detection.

```ts
import { evaluateFeature, parseWatchParams } from "@graficos/shiptarget-core";

const parsed = parseWatchParams({ q: "baseline widely available", features: "subgrid" });
// evaluateFeature(snapshot, "subgrid", parsed.watch) -> ready, coverage, blockers
```

- Root export (edge-safe): Browserslist query resolution (full query language, Baseline syntax included), watch parsing/canonical URLs, feature evaluation, snapshot-to-feed transition derivation, alias resolution.
- `@graficos/shiptarget-core/compile` (Node-only): compiles pinned `web-features`, `@mdn/browser-compat-data`, `caniuse-lite` and `baseline-browser-mapping` packages into one snapshot payload. The Worker imports only the root, so compile data never enters its bundle.

Semantics:

- `ready` means every runtime resolved from `q` supports the feature and, when `minCoverage` is set, global stats coverage in the region/device slice is at least that value.
- Target audience coverage and global stats coverage are reported separately. Usage that cannot be attributed is never counted as supported.
- Agents without compatibility data fail closed. `opera`, `op_mob`, `samsung` and `android` use Blink engine versions from snapshot metadata.
- Feature IDs keep the upstream web-features ID; `moved`/`split` entries are stored as aliases and resolved in watchlists.
- Feed events are anchored to the first snapshot where the transition is true. IDs contain the feature, criteria hash and snapshot hash, so instant and weekly feeds agree on existing events.

Data licences and attribution are carried on snapshots; see the repository's `docs/research/data-sources.md`, `docs/research/hybrid-usage-plan.md` and `THIRD_PARTY_NOTICES.md`.

ShipTarget is an independent project and is not affiliated with, sponsored by or endorsed by Google, W3C, the WebDX Community Group, Baseline, caniuse, Statcounter, Cloudflare, Akamai or RUM Archive. Baseline and the Baseline logos are trademarks of Google.

Apache-2.0.
