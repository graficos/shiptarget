# Third-party notices

ShipTarget's own code is licensed under Apache-2.0. See [LICENSE](LICENSE). This file records the licences, attribution and required notices for third-party software bundled in the deployed Worker and for third-party data used in snapshots, feeds and API responses.

Last verified on 2026-12-28 against the package versions listed below. The Worker bundle check fails if a bundled package is missing from this file.

## Data used in snapshots, feeds and API responses

| Data                                            | Version                     | Licence                                                                                                                                                                 | Attribution                                                                                                                    | Changes made by ShipTarget                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| ----------------------------------------------- | --------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| web-features                                    | 3.51.0                      | Apache-2.0, https://www.apache.org/licenses/LICENSE-2.0                                                                                                                 | web-features, W3C WebDX Community Group, https://github.com/web-platform-dx/web-features                                       | Feature records selected, moved and split entries converted to aliases, support versions copied into snapshots.                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| MDN browser-compat-data                         | 8.1.14                      | CC0-1.0, https://creativecommons.org/publicdomain/zero/1.0/                                                                                                             | MDN browser-compat-data contributors                                                                                           | Browser release dates and engines extracted for selected browsers.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| caniuse-lite                                    | 1.0.30001835                | CC-BY-4.0, https://creativecommons.org/licenses/by/4.0/                                                                                                                 | caniuse.com, https://caniuse.com/, Alexis Deveria; Copyright (C) 2020 Alexis Deveria (caniuse repository LICENSE)              | Usage shares adapted as listed in the next row. Feature IDs are used as crosswalk references.                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| Statcounter Global Stats usage data via caniuse | snapshot data date          | CC-BY-SA-3.0, https://creativecommons.org/licenses/by-sa/3.0/ (caniuse-derived portion); combined dataset CC-BY-SA-4.0, https://creativecommons.org/licenses/by-sa/4.0/ | Statcounter Global Stats, https://gs.statcounter.com/ (© StatCounter), and caniuse.com, https://caniuse.com/                   | Version keys normalized, null and zero shares removed, region files unpacked into compact maps, shares rounded to 5 decimal places, agent names kept as published. RUM Archive device slices are merged separately; no slice mixes sources. The combined adapted usage dataset is published at `/api/usage` under CC-BY-SA-4.0; CC-BY-SA-3.0 source terms apply to the caniuse-derived portion and CC-BY-SA-4.0 terms to the combined dataset. A caniuse-only dataset remains under CC-BY-SA-3.0.                                                                       |
| RUM Archive (Cloudflare BEACON)                 | daily RUM date (YYYY-MM-DD) | CC-BY-SA-4.0, https://creativecommons.org/licenses/by-sa/4.0/                                                                                                           | RUM Archive, https://rumarchive.com/, and Cloudflare RUM / Cloudflare BEACON, https://developers.cloudflare.com/web-analytics/ | Cloudflare BEACON page-load rows for one UTC day aggregated into `mobile`, `desktop` and `tablet` slices for `global` and the top 50 countries matched to caniuse region keys. Beacons summed by country, device, user-agent family and version; user-agent families mapped to caniuse-compatible agents with version keys normalized; shares = mapped beacons / all beacons in the region+device slice * 100 (unmapped families and versions stay unattributed, no renormalisation); shares rounded to 5 decimal places. Published at `/api/usage` under CC-BY-SA-4.0. |
| baseline-browser-mapping                        | 2.11.46                     | Apache-2.0, https://www.apache.org/licenses/LICENSE-2.0                                                                                                                 | baseline-browser-mapping, W3C WebDX Community Group, https://github.com/web-platform-dx/baseline-browser-mapping               | Engine and engine-version entries extracted for downstream browsers (Opera, Opera Mobile, Samsung Internet, Android WebView).                                                                                                                                                                                                                                                                                                                                                                                                                                           |

The full Apache-2.0 licence text is in [LICENSE](LICENSE). The upstream web-features and baseline-browser-mapping packages did not include a NOTICE file when checked on 2026-12-27.

caniuse's usage table states that its browser usage data is based on Statcounter GlobalStats and that mobile version information is extrapolated from other sources. When RUM Archive device slices are configured, ShipTarget publishes the combined adapted usage dataset at `/api/usage` under CC-BY-SA-4.0 with attribution to Statcounter Global Stats, caniuse.com, RUM Archive and Cloudflare RUM / Cloudflare BEACON; both CC-BY-SA-3.0 and CC-BY-SA-4.0 source terms apply to their portions of the dataset. Without RUM data, the adapted caniuse-only dataset remains under CC-BY-SA-3.0. `/api/meta` and feed metadata repeat the attribution and licence information, and README, `/api/meta` and `/api/usage` include the data disclaimer. Source material links: https://caniuse.com/usage-table (caniuse usage table), https://gs.statcounter.com/ (Statcounter Global Stats), https://rumarchive.com/datasets/ (RUM Archive datasets). Data and usage-derived values are provided as-is, without warranty, under the source licences; the live notice is returned by `/api/usage` and `/api/meta`.

## Browser logos and trademarks

The web app ships browser logo SVG files from the [browser-logos](https://github.com/alrra/browser-logos) project under `apps/web/public/browsers/`: `chrome.svg`, `edge.svg`, `firefox.svg` and `safari.svg`. Everything in that project other than logos and trademarks is available under the [MIT License](https://github.com/alrra/browser-logos/blob/main/LICENSE.txt).

Chrome and Chrome Android are trademarks of Google LLC. Microsoft Edge is a trademark of Microsoft Corporation. Firefox and Firefox Android are trademarks of the Mozilla Foundation. Safari and Safari iOS are trademarks of Apple Inc. All logos and trademarks are the property of their respective owners.

ShipTarget uses these logos only to identify browsers in support tables. ShipTarget claims no ownership of the logos or names, and their use does not imply affiliation, sponsorship or endorsement by their owners. The site's full notice is on the legal and data notes page at `/legal`.

## Software bundled in the deployed Worker

These packages appear in the Worker build and are redistributed as part of the deployed Worker service. Versions are from the build source map on 2026-12-27.

### @graficos/shiptarget-core 0.1.0 and @graficos/herald 0.1.1

Copyright Paul Melero / Graficos. Licensed under Apache-2.0. The full licence text is in [LICENSE](LICENSE).

### baseline-browser-mapping 2.11.46

Copyright W3C WebDX Community Group and contributors. Licensed under Apache-2.0. The full licence text is in [LICENSE](LICENSE).

### browserslist 4.30.0

Copyright 2014 Andrey Sitnik <andrey@sitnik.es> and other contributors.

Licensed under the MIT License:

> Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:
>
> The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.
>
> THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.

### caniuse-lite 1.0.30001835

Copyright caniuse.com and contributors, https://caniuse.com/. Licensed under CC-BY-4.0, https://creativecommons.org/licenses/by/4.0/. Usage data attribution and share-alike terms are in the data table above.

### electron-to-chromium 1.5.515

Copyright 2018 Kilian Valkhof.

Licensed under the ISC License:

> Permission to use, copy, modify, and/or distribute this software for any purpose with or without fee is hereby granted, provided that the above copyright notice and this permission notice appear in all copies.
>
> THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES WITH REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR ANY SPECIAL, DIRECT, INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES WHATSOEVER RESULTING FROM LOSS OF USE, DATA OR PROFITS, WHETHER IN AN ACTION OF CONTRACT, NEGLIGENCE OR OTHER TORTIOUS ACTION, ARISING OUT OF OR IN CONNECTION WITH THE USE OR PERFORMANCE OF THIS SOFTWARE.

### feed 6.0.0

Copyright (C) 2013 Jean-Philippe Monette <contact@jpmonette.net>.

Licensed under the MIT License:

> Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:
>
> The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.
>
> THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.

### node-releases 2.0.71

Copyright (c) 2017 Sergey Rubanov, https://github.com/chicoxyzzy.

Licensed under the MIT License:

> Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:
>
> The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.
>
> THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.

### sax 1.8.1

Copyright Isaac Z. Schlueter and sax contributors.

Licensed under the Blue Oak Model License 1.0.0:

> This license gives everyone as much permission to work with this software as possible, while protecting contributors from liability.
>
> In order to receive this license, you must agree to its rules. The rules of this license are both obligations under that agreement and conditions to your license. You must not do anything with this software that triggers a rule that you cannot or will not follow.
>
> Each contributor licenses you to do everything with this software that would otherwise infringe that contributor's copyright in it.
>
> You must ensure that everyone who gets a copy of any part of this software from you, with or without changes, also gets the text of this license or a link to https://blueoakcouncil.org/license/1.0.0.
>
> If anyone notifies you in writing that you have not complied with the notices requirement, you can keep your license by taking all practical steps to comply within 30 days after the notice. If you do not do so, your license ends immediately.
>
> Each contributor licenses you to do everything with this software that would otherwise infringe any patent claims they can license or become able to license.
>
> No contributor can revoke this license.
>
> As far as the law allows, this software comes as is, without any warranty or condition, and no contributor will be liable to anyone for any damages related to this software or this license, under any kind of legal claim.

### xml-js 1.6.11

Copyright (c) 2016-2017 Yousuf Almarzooqi.

Licensed under the MIT License:

> Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:
>
> The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.
>
> THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.

## Data in evidence captures

Files under `docs/evidence/` include snapshot metadata and feed results derived from the data sources above. The code in this repository is Apache-2.0. The data values in those captures keep the source licences and attribution listed in this file, including CC-BY-SA-3.0 and CC-BY-SA-4.0 terms for usage-derived values.

## Licence review

The full review, verified primary sources and residual questions are in [docs/research/data-license-review.md](docs/research/data-license-review.md); the 2026-12-28 legal assessment is in [docs/research/counsel-questions.md](docs/research/counsel-questions.md). This file is an engineering compliance record, not a formal legal opinion from retained external counsel. Before charging for paid feeds, see the gate in `counsel-questions.md` (Statcounter EU/UK database-right confirmation, caniuse mobile-source provenance, notice polish, terms/privacy).
