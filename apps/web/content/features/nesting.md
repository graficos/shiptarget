---
featureId: "nesting"
reviewed: "2026-12-28"
fallbacks:
  - strategy: "Write flat CSS selectors, or compile nested selectors at build time."
    packages:
      - name: "postcss-nesting"
        url: "https://www.npmjs.com/package/postcss-nesting"
        license: "MIT-0"
        note: "Compiles nested CSS at build time. Check the output specificity."
---

## What to test

Compare the compiled selectors with the rules you expected. Nesting changes specificity in ways that can be hard to spot in a large stylesheet. Test hover, focus and state selectors in the compiled output.
