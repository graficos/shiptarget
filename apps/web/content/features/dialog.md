---
featureId: "dialog"
reviewed: "2026-12-28"
related:
  - "popover"
fallbacks:
  - strategy: "Build a custom overlay with a focus trap and Escape key handling. Or add modal behavior with the legacy dialog polyfill."
    packages:
      - name: "dialog-polyfill"
        url: "https://www.npmjs.com/package/dialog-polyfill"
        license: "BSD"
        note: "Adds modal behavior and focus handling. Test focus order and backdrop behavior."
---

## What to test

Check focus order, focus return, Escape handling and background inertness. Test with a keyboard and a screen reader. The legacy polyfill targets the original dialog API, so verify the attributes and methods your code uses.
