import { defineConfig } from "vite-plus";

export default defineConfig({
  pack: {
    entry: {
      index: "src/index.ts",
      compile: "src/compile.ts",
    },
    deps: {
      // Root is edge-safe, compile is Node-only. Dependencies stay external so
      // Worker bundles only include what the root entry imports.
      neverBundle: [
        "@graficos/herald",
        "@mdn/browser-compat-data",
        "baseline-browser-mapping",
        "browserslist",
        "caniuse-lite",
        "web-features",
      ],
    },
    dts: {
      generator: "tsrs",
    },
    exports: false,
  },
  test: {
    include: ["tests/**/*.test.ts"],
  },
});
