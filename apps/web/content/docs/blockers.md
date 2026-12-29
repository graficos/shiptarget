---
title: Blockers and unblockers
description: How ShipTarget names the browsers that block a target and the versions that unblock each one.
section: How it works
order: 20
---

A target can include a browser that does not support the feature yet. ShipTarget calls that browser
a blocker. Each blocker shows its share of the audience and the first version that adds support.

## Missing data counts as blocked

Browsers without compatibility data count as blockers. ShipTarget fails closed and does not guess.
Opera, Opera Mobile, Samsung Internet and Android WebView use the engine versions recorded in the
snapshot. Older or niche browsers without usable data stay blocked until the data covers them.

## How a blocker is chosen

ShipTarget resolves your Browserslist query to browser versions. It compares each version with the
feature's first fully supporting version in the matching core browser. When a browser shares an
engine with a core browser, the check uses that engine version and records which browser supplied
the threshold.

The engine groups blockers by browser family. If several Chrome versions in your target miss the
same feature, they appear once with their combined share of the audience and the single version
that would unblock the family.

## Read a result

The [Inspector](/app) shows the verdict, coverage numbers, blocking browsers and unblockers for
your target. A feature with no blockers is supported by every browser in the target. The optional
coverage bar can still fail it if too few people in the audience run a browser that supports it.

When a feature is blocked, the feature page lists browser support and any reviewed
[fallback guidance](/fallbacks). Fallbacks cover a gap. They do not change the target.
