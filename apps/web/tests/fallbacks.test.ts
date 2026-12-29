import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { expect, test } from "vite-plus/test";
import { faviconUrl } from "../app/lib/favicon.ts";

test("fallback package links use npmx.dev", () => {
  const directory = resolve(import.meta.dirname, "../content/features");
  let checked = 0;
  for (const file of readdirSync(directory).filter((name) => name.endsWith(".md"))) {
    const source = readFileSync(resolve(directory, file), "utf8");
    expect(source, file).not.toContain("npmjs.com");
    for (const match of source.matchAll(/^\s+url:\s*"([^"]+)"/gm)) {
      expect(match[1], file).toMatch(/^https:\/\/npmx\.dev\/package\//);
      checked += 1;
    }
  }
  expect(checked).toBe(8);
});

test("favicon uses the DuckDuckGo icon endpoint", () => {
  expect(faviconUrl("https://npmx.dev/package/postcss-nesting")).toBe(
    "https://icons.duckduckgo.com/ip3/npmx.dev.ico",
  );
  expect(faviconUrl("not a url")).toBeNull();
});
