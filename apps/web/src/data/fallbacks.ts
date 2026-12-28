export interface FallbackPackage {
  name: string;
  url: string;
  license: string;
  note: string;
}

export interface FallbackEntry {
  featureId: string;
  strategy: string;
  packages: FallbackPackage[];
}

/**
 * Static starting reference for the homepage's curated features. These packages
 * were checked on 28 Dec 2026. The engine does not test or endorse them, and
 * the open polyfill catalogue with `ship-with-fallback` is a Phase 2 item.
 */
export const FALLBACK_ENTRIES: FallbackEntry[] = [
  {
    featureId: "popover",
    strategy:
      "Use a menu or tooltip built with a button, CSS and JavaScript. Or add the Popover API behavior with a polyfill.",
    packages: [
      {
        name: "@oddbird/popover-polyfill",
        url: "https://www.npmjs.com/package/@oddbird/popover-polyfill",
        license: "BSD-3-Clause",
        note: "Adds the Popover API behavior in older browsers. Test light dismiss, focus and top layer behavior.",
      },
    ],
  },
  {
    featureId: "anchor-positioning",
    strategy:
      "Measure the anchor element with JavaScript and set the floating element position. Or use the anchor positioning polyfill.",
    packages: [
      {
        name: "@oddbird/css-anchor-positioning",
        url: "https://www.npmjs.com/package/@oddbird/css-anchor-positioning",
        license: "BSD-3-Clause",
        note: "Calculates positions with JavaScript. Recheck layout after resize or scroll, and measure the cost on large pages.",
      },
    ],
  },
  {
    featureId: "container-queries",
    strategy:
      "Use viewport media queries, or use ResizeObserver to toggle a class when a component changes width.",
    packages: [
      {
        name: "container-query-polyfill",
        url: "https://www.npmjs.com/package/container-query-polyfill",
        license: "Apache-2.0",
        note: "The package is in maintenance mode. A ResizeObserver fallback may be safer for new work.",
      },
    ],
  },
  {
    featureId: "color-mix",
    strategy:
      "Set a solid fallback color first, or compute the mixed color at build time when both colors are known.",
    packages: [
      {
        name: "@csstools/postcss-color-mix-function",
        url: "https://www.npmjs.com/package/@csstools/postcss-color-mix-function",
        license: "MIT-0",
        note: "Resolves color-mix() at build time. Runtime values that change need a fallback color.",
      },
    ],
  },
  {
    featureId: "nesting",
    strategy: "Write flat CSS selectors, or compile nested selectors at build time.",
    packages: [
      {
        name: "postcss-nesting",
        url: "https://www.npmjs.com/package/postcss-nesting",
        license: "MIT-0",
        note: "Compiles nested CSS at build time. Check the output specificity.",
      },
    ],
  },
  {
    featureId: "has",
    strategy: "Use a class set by JavaScript, or guard selectors with @supports selector(:has(*)).",
    packages: [
      {
        name: "css-has-pseudo",
        url: "https://www.npmjs.com/package/css-has-pseudo",
        license: "MIT-0",
        note: "Needs JavaScript. Test dynamic DOM changes and selector cost.",
      },
    ],
  },
  {
    featureId: "dialog",
    strategy:
      "Build a custom overlay with a focus trap and Escape key handling. Or add modal behavior with the legacy dialog polyfill.",
    packages: [
      {
        name: "dialog-polyfill",
        url: "https://www.npmjs.com/package/dialog-polyfill",
        license: "BSD",
        note: "Adds modal behavior and focus handling. Test focus order and backdrop behavior.",
      },
    ],
  },
  {
    featureId: "scroll-driven-animations",
    strategy:
      "Drive the effect from scroll events or leave the animation as a normal time-based animation.",
    packages: [
      {
        name: "scroll-timeline-polyfill",
        url: "https://www.npmjs.com/package/scroll-timeline-polyfill",
        license: "Apache-2.0",
        note: "Adds ScrollTimeline support. It may not cover every animation-timeline value. Test scroll performance.",
      },
    ],
  },
  {
    featureId: "view-transitions",
    strategy:
      "Use CSS transitions or JavaScript class changes between views. Check document.startViewTransition before you call it.",
    packages: [],
  },
  {
    featureId: "subgrid",
    strategy:
      "Use a layout that does not depend on shared tracks, or duplicate the track sizes in the child grid.",
    packages: [],
  },
  {
    featureId: "scope",
    strategy:
      "Use class names, CSS Modules or a build step to keep selectors scoped to a component.",
    packages: [],
  },
  {
    featureId: "field-sizing",
    strategy:
      "Use a textarea with rows, or set the field height from JavaScript as the value changes.",
    packages: [],
  },
];
