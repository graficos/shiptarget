---
title: Words we use
description: Browserslist, Baseline, targets, audiences, coverage and watches in plain language.
section: Start here
order: 1
---

ShipTarget speaks the same language as your build tools: Browserslist and Baseline. Here is what
each word means.

| Word                     | What it means                                                                                                                                                                                          |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Browserslist             | A small query language for picking browser versions. Babel and Autoprefixer already use it. One line, such as `last 2 versions`, picks a set of versions.                                              |
| Baseline                 | A community status label for web features from the W3C WebDX Community Group. _Newly available_ means all core browsers support the feature. _Widely available_ means they have for 30 months or more. |
| Target                   | The set of browser versions you support. You pick it with a Browserslist query, such as `baseline widely available`, `defaults` or `> 0.5%, not dead`.                                                 |
| Audience                 | The people behind the numbers: one region and one device type, such as Germany on mobile. Every coverage number is a share of this audience.                                                           |
| Target audience coverage | The share of the audience who use a browser version inside your target.                                                                                                                                |
| Global stats coverage    | The share of the audience whose current browser supports the feature. A browser can support a feature and still sit outside your target.                                                               |
| Blocker                  | A browser in your target that does not support the feature, or has no compatibility data. Each blocker shows its share of the audience and the first version that would unblock it, when one exists.   |
| Watch                    | A question encoded in a feed URL that ShipTarget re-checks against each new snapshot. Changes publish to a feed as `ready` and `unblocked` events.                                                     |

## Start with the question

Ask whether the people who use your site can use the feature today. Then pick the target that
matches the browsers you promise to support. The Beta [Inspector](/app) shows both numbers side by
side for all 1,244 features with three preset targets, four regions and three devices from a static
snapshot. The API accepts any Browserslist query and every feature, region and device slice in the
snapshot.

Coverage percentages are statistical extrapolations from aggregate global stats and open
datasets. They are not personalised to your site and do not measure your own visitors.
Read [how the math works](/docs/how-the-math-works) before you quote a number in a release plan.
