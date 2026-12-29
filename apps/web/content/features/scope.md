---
featureId: "scope"
reviewed: "2026-12-28"
fallbacks:
  - strategy: "Use class names, CSS Modules or a build step to keep selectors scoped to a component."
    packages: []
---

## What to test

Keep component styles scoped with the tooling your project already uses. If you adopt @scope, ship the flat or class-based selectors as the base layer. Check that shared styles inside the scope still cascade as expected.
