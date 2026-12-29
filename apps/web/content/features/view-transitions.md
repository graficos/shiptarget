---
featureId: "view-transitions"
reviewed: "2026-12-28"
fallbacks:
  - strategy: "Use CSS transitions or JavaScript class changes between views. Check document.startViewTransition before you call it."
    packages: []
---

## What to test

Navigation and form flows should complete without the animation. Guard calls to document.startViewTransition and keep the same content updates in both paths. Test focus and scroll position after the transition settles. Respect prefers-reduced-motion.
