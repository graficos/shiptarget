import { readFileSync } from "node:fs";

const bundle = readFileSync(new URL("../dist/index.js", import.meta.url), "utf8");
const forbidden = ["compileSnapshot", "web-features/data.json", "caniuse-lite/data/regions"];

for (const needle of forbidden) {
  if (bundle.includes(needle)) {
    console.error(`Worker bundle contains compile-only code: ${needle}`);
    process.exit(1);
  }
}

console.log(`worker bundle check passed (${bundle.length} bytes, no compile-only code)`);
