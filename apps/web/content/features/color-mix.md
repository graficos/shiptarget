---
featureId: "color-mix"
reviewed: "2026-12-28"
fallbacks:
  - strategy: "Set a solid fallback color first, or compute the mixed color at build time when both colors are known."
    packages:
      - name: "@csstools/postcss-color-mix-function"
        url: "https://www.npmjs.com/package/@csstools/postcss-color-mix-function"
        license: "MIT-0"
        note: "Resolves color-mix() at build time. Runtime values that change need a fallback color."
---

## What to test

Set a plain color declaration before the mixed value so older browsers use the fallback. Build-time tools only resolve values they can see. Colors driven by custom properties at runtime still need a fallback path. Check contrast for both values.
