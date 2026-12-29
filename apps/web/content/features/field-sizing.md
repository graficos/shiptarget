---
featureId: "field-sizing"
reviewed: "2026-12-28"
fallbacks:
  - strategy: "Use a textarea with rows, or set the field height from JavaScript as the value changes."
    packages: []
---

## What to test

A textarea with a sensible minimum height works without scripting. If the field should grow, measure after every value change and cap the height so long input does not push actions off screen. Test with browser zoom and long unbroken text.
