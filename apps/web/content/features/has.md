---
featureId: "has"
reviewed: "2026-12-28"
fallbacks:
  - strategy: "Use a class set by JavaScript, or guard selectors with @supports selector(:has(*))."
    packages:
      - name: "css-has-pseudo"
        url: "https://www.npmjs.com/package/css-has-pseudo"
        license: "MIT-0"
        note: "Needs JavaScript. Test dynamic DOM changes and selector cost."
---

## What to test

Decide whether the style is essential or an enhancement. Guard selector blocks with @supports selector(:has(*)) when the base layout already works. A JavaScript polyfill must observe DOM changes and can be expensive in large lists.
