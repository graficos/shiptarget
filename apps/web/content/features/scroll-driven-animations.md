---
featureId: "scroll-driven-animations"
reviewed: "2026-12-28"
fallbacks:
  - strategy: "Drive the effect from scroll events or leave the animation as a normal time-based animation."
    packages:
      - name: "scroll-timeline-polyfill"
        url: "https://www.npmjs.com/package/scroll-timeline-polyfill"
        license: "Apache-2.0"
        note: "Adds ScrollTimeline support. It may not cover every animation-timeline value. Test scroll performance."
---

## What to test

Scroll effects should not hide content. Keep a static or time-based version as the base experience. A JavaScript fallback can run on the main thread, so test on slower devices before you ship a long scroll narrative.
