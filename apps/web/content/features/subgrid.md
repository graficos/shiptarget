---
featureId: "subgrid"
reviewed: "2026-12-28"
related:
  - "container-queries"
fallbacks:
  - strategy: "Use a layout that does not depend on shared tracks, or duplicate the track sizes in the child grid."
    packages: []
---

## What to test

Subgrid mainly changes alignment between a parent and child grid. A fallback that repeats track sizes can drift when content changes. Test long labels and wrapping. If alignment is decorative, a simpler layout is often enough.
