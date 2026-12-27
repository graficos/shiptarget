import { readFileSync } from "node:fs";

const bundle = readFileSync(new URL("../dist/index.js", import.meta.url), "utf8");
const forbidden = ["compileSnapshot", "web-features/data.json", "caniuse-lite/data/regions"];

for (const needle of forbidden) {
  if (bundle.includes(needle)) {
    console.error(`Worker bundle contains compile-only code: ${needle}`);
    process.exit(1);
  }
}

const map = JSON.parse(readFileSync(new URL("../dist/index.js.map", import.meta.url), "utf8"));
const notices = readFileSync(new URL("../../../THIRD_PARTY_NOTICES.md", import.meta.url), "utf8");
const bundledPackages = new Set();
for (const source of map.sources) {
  const match = source.match(/node_modules\/\.pnpm\/((?:@[^/]+\+)?[^@/]+)@/);
  if (!match) continue;
  const encoded = match[1];
  bundledPackages.add(encoded.startsWith("@") ? encoded.replace("+", "/") : encoded);
}
const missingNotices = [...bundledPackages].filter((name) => !notices.includes(name));
if (missingNotices.length > 0) {
  console.error(`THIRD_PARTY_NOTICES.md is missing bundled packages: ${missingNotices.join(", ")}`);
  process.exit(1);
}

console.log(
  `worker bundle check passed (${bundle.length} bytes, no compile-only code, notices cover ${bundledPackages.size} bundled packages)`,
);
