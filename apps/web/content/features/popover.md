---
featureId: "popover"
reviewed: "2026-12-28"
related:
  - "dialog"
  - "anchor-positioning"
fallbacks:
  - strategy: "Use a menu or tooltip built with a button, CSS and JavaScript. Or add the Popover API behavior with a polyfill."
    packages:
      - name: "@oddbird/popover-polyfill"
        url: "https://www.npmjs.com/package/@oddbird/popover-polyfill"
        license: "BSD-3-Clause"
        note: "Adds the Popover API behavior in older browsers. Test light dismiss, focus and top layer behavior."
---

## What to test

Check light dismiss, focus return, stacking against dialogs and the top layer. A polyfill cannot reproduce every browser behavior, so test the interactions your component actually uses. If the overlay needs to stay attached to a trigger, pair this with an anchor positioning approach.
