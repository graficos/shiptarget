---
featureId: "container-queries"
reviewed: "2026-12-28"
related:
  - "subgrid"
fallbacks:
  - strategy: "Use viewport media queries, or use ResizeObserver to toggle a class when a component changes width."
    packages:
      - name: "container-query-polyfill"
        url: "https://www.npmjs.com/package/container-query-polyfill"
        license: "Apache-2.0"
        note: "The package is in maintenance mode. A ResizeObserver fallback may be safer for new work."
---

## What to test

Components that appear in sidebars, dialogs and main columns need the same layout at different widths. Test each context and watch for a flash before the observer runs. Prefer viewport queries when the layout does not need to respond to its container.
