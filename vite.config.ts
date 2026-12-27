import { defineConfig } from "vite-plus";

export default defineConfig({
  fmt: {
    // Captured curl output must keep exact bytes so ETags remain verifiable.
    ignorePatterns: ["docs/evidence/**"],
  },
  lint: {
    ignorePatterns: ["docs/evidence/**"],
    options: { typeAware: true, typeCheck: true },
    rules: {
      "typescript/no-explicit-any": "warn",
      "no-unused-vars": ["error", { argsIgnorePattern: "^_" }],
    },
  },
  run: {
    cache: true,
  },
});
