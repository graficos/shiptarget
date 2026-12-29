---
featureId: "anchor-positioning"
reviewed: "2026-12-28"
related:
  - "popover"
fallbacks:
  - strategy: "Measure the anchor element with JavaScript and set the floating element position. Or use the anchor positioning polyfill."
    packages:
      - name: "@oddbird/css-anchor-positioning"
        url: "https://www.npmjs.com/package/@oddbird/css-anchor-positioning"
        license: "BSD-3-Clause"
        note: "Calculates positions with JavaScript. Recheck layout after resize or scroll, and measure the cost on large pages."
---

## What to test

Resize the viewport, scroll containers, zoom and long labels. A JavaScript implementation observes layout and can lose a frame during fast scrolling. Decide whether a small jump is acceptable before you rely on it for critical controls.
