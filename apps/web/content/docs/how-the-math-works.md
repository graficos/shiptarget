---
title: How the math works
description: Target audience coverage, global stats coverage, the optional coverage bar and audience slices.
section: How it works
order: 10
---

ShipTarget reports two coverage numbers for every check. They answer different questions, so you
read them side by side. Do not add them together.

## Target audience coverage

Target audience coverage is the share of people in the selected region and device who use a
browser version inside your Browserslist target.

For `baseline widely available` in Global and all devices, the target contains many browser
versions, from current releases back to the versions that first reached the 30 month mark.

## Global stats coverage

Global stats coverage is the share of people in the same region and device whose current browser
supports the feature. A browser can support the feature and still sit outside your target.

A feature can have high global stats coverage and a low target audience coverage at the same
time. The first number says how many people can use the feature today. The second says how many
people your target covers at all.

## The coverage bar

The optional coverage bar adds a second condition. A feature must reach that share of global stats
coverage in the selected audience, even when every browser in the target supports it.

For example, `:has()` can be supported by every browser in your target while older browsers outside
the target keep global stats coverage below 95%. ShipTarget reports that the target supports the
feature, then fails the coverage bar. The blocking browsers list only covers the target, so it can
be empty even when the coverage bar fails.

A check is ready only when the target supports the feature and the coverage bar, if one is set, is
met.

## Worked example

To read a result, look at these values in order:

1. **Target audience coverage**: the share of the audience on a browser version inside the target.
2. **Global stats coverage**: the share of the audience whose current browser supports the feature.
3. **Blocking browsers**: each browser in the target that does not support the feature, its share
   of the audience and the first version that adds support. Browsers without usable data show that
   they need compatibility data instead.
4. **Verdict**: `Ship it!`, `Below coverage bar`, or `Use a fallback`.
5. **Users without attribution**: the share of the selected slice with no usable usage data.
   ShipTarget never counts these users as supported.

The Beta [Inspector](/app) uses the same evaluation rules as the production engine for all 1,244
features against three preset targets, four regions and three devices from a static snapshot.
Tests compare the 12 curated features across all 432 query x region x device results with
`packages/core/src/evaluate.ts`. The API accepts the full Browserslist query language and every
feature, region and device slice in the snapshot. The [API reference](/docs/api) lists the endpoints
and response types.

## Audience data

Each region and device pair is one usage slice, and that slice is your audience. `all` slices come
from caniuse-lite and credit Statcounter Global Stats. `mobile`, `desktop` and `tablet` slices come
from RUM Archive sampled traffic on Cloudflare BEACON.

Do not add device slices to `all`. They use different samples. The percentages are statistical
extrapolations from aggregate global stats and do not measure your own visitors.

Read [data sources and licences](/docs/data-sources) for versions, attribution and licence terms.
