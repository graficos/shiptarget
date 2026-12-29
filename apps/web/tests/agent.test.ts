import { expect, test } from "vite-plus/test";
import {
  acceptsMarkdown,
  discoveryLinkHeader,
  isAgentUserAgent,
  isMarkdownPage,
  markdownAssetForRequest,
  markdownLinkHeader,
  pagePathForMarkdownTwin,
  pagePathForRaw,
  prefersMarkdown,
  rawPathForPage,
} from "../app/lib/agent.ts";
import { featureMarkdown, stripFrontmatter } from "../app/lib/agent-markdown.ts";
import type { CatalogFeature } from "../app/lib/catalog.ts";

test("markdown paths map between pages, twins and raw files", () => {
  expect(rawPathForPage("/")).toBe("/raw/index.md");
  expect(rawPathForPage("/docs/concepts/")).toBe("/raw/docs/concepts.md");
  expect(rawPathForPage("/features/container-queries")).toBe("/raw/features/container-queries.md");

  expect(pagePathForMarkdownTwin("/docs/concepts.md")).toBe("/docs/concepts");
  expect(pagePathForMarkdownTwin("/index.md")).toBe("/");
  expect(pagePathForMarkdownTwin("/sitemap.md")).toBeNull();
  expect(pagePathForMarkdownTwin("/legal.md")).toBeNull();

  expect(pagePathForRaw("/raw/index.md")).toBe("/");
  expect(pagePathForRaw("/raw/features/dialog.md")).toBe("/features/dialog");
  expect(pagePathForRaw("/raw/legal.md")).toBeNull();
});

test("only content and reference pages negotiate markdown", () => {
  for (const path of [
    "/",
    "/docs",
    "/docs/concepts",
    "/features",
    "/features/dialog",
    "/topics/css",
    "/fallbacks",
  ]) {
    expect(isMarkdownPage(path), path).toBe(true);
  }
  for (const path of [
    "/search",
    "/app",
    "/waitlist",
    "/legal",
    "/privacy",
    "/terms",
    "/llms.txt",
    "/docs/concepts.md",
  ]) {
    expect(isMarkdownPage(path), path).toBe(false);
  }
});

test("Accept negotiation follows q-values and ignores wildcards alone", () => {
  expect(acceptsMarkdown("text/markdown")).toBe(true);
  expect(acceptsMarkdown("text/markdown;q=0.9, text/html;q=0.5")).toBe(true);
  expect(acceptsMarkdown("text/markdown;q=0.5, text/html;q=0.9")).toBe(false);
  expect(acceptsMarkdown("text/markdown;q=0.5, text/html;q=0.5")).toBe(true);
  expect(acceptsMarkdown("text/markdown;q=0")).toBe(false);
  expect(acceptsMarkdown("*/*")).toBe(false);
  expect(acceptsMarkdown("text/*")).toBe(false);
  expect(acceptsMarkdown("text/html, application/xhtml+xml")).toBe(false);
  expect(acceptsMarkdown("text/html;q=0, */*")).toBe(true);
  expect(acceptsMarkdown("text/html;q=0, text/plain")).toBe(false);
});

test("known agents negotiate markdown and explicit Markdown twins always do", () => {
  expect(isAgentUserAgent("Mozilla/5.0 compatible; GPTBot/1.2")).toBe(true);
  expect(isAgentUserAgent("ClaudeBot/1.0")).toBe(true);
  expect(isAgentUserAgent("Mozilla/5.0 Chrome/133.0.0.0 Safari/537.36")).toBe(false);
  expect(prefersMarkdown("text/html", "GPTBot/1.2")).toBe(true);
  expect(prefersMarkdown("text/html", "Mozilla/5.0")).toBe(false);

  expect(markdownAssetForRequest("/docs/concepts.md", "text/html", "Mozilla/5.0")).toEqual({
    rawPath: "/raw/docs/concepts.md",
    pagePath: "/docs/concepts",
  });
  expect(markdownAssetForRequest("/index.md", "text/html", "Mozilla/5.0")).toEqual({
    rawPath: "/raw/index.md",
    pagePath: "/",
  });
  expect(markdownAssetForRequest("/docs/concepts", "text/markdown", "Mozilla/5.0")).toEqual({
    rawPath: "/raw/docs/concepts.md",
    pagePath: "/docs/concepts",
  });
  expect(markdownAssetForRequest("/legal", "text/markdown", "Mozilla/5.0")).toBeNull();
  expect(markdownAssetForRequest("/terms", "text/markdown", "Mozilla/5.0")).toBeNull();
  expect(markdownAssetForRequest("/search", "text/markdown", "GPTBot/1.2")).toBeNull();
});

test("markdown headers carry canonical, alternate and discovery links", () => {
  expect(markdownLinkHeader("/docs/concepts")).toBe(
    '<https://shiptarget.graficos.net/docs/concepts>; rel="canonical", <https://shiptarget.graficos.net/docs/concepts>; rel="alternate"; type="text/html"',
  );
  expect(markdownLinkHeader("/")).toBe(
    '<https://shiptarget.graficos.net>; rel="canonical", <https://shiptarget.graficos.net>; rel="alternate"; type="text/html"',
  );
  const links = discoveryLinkHeader();
  expect(links).toContain('rel="describedby"');
  expect(links).toContain("/llms.txt");
  expect(links).toContain("/sitemap.md");
});

test("feature markdown includes support, fallback and note content", () => {
  const feature: CatalogFeature = {
    id: "container-queries",
    name: "Container queries",
    description: "Query a component by its container size.",
    mdnUrl: "https://developer.mozilla.org/docs/Web/CSS/Reference/At-rules/@container",
    baseline: { status: "widely", lowDate: "2023-02-14", highDate: "2025-08-14" },
    support: { chrome: "105", safari: "16" },
    spec: ["https://drafts.csswg.org/css-contain-3/"],
    groups: ["container-queries"],
    topic: "css",
  };
  const markdown = featureMarkdown(feature, {
    reviewed: "2026-12-28",
    fallbacks: [
      {
        strategy: "Use viewport media queries.",
        packages: [
          {
            name: "container-query-polyfill",
            url: "https://npmx.dev/package/container-query-polyfill",
            license: "Apache-2.0",
            note: "Maintenance mode.",
          },
        ],
      },
    ],
    body: "## What to test\n\nResize the container.",
  });
  expect(markdown).toContain("# Container queries");
  expect(markdown).toContain("**Baseline:** Baseline widely available since 2025-08-14.");
  expect(markdown).toContain("| Chrome | 105 |");
  expect(markdown).toContain("| Safari iOS | Not supported |");
  expect(markdown).toContain("### Use viewport media queries.");
  expect(markdown).toContain(
    "[container-query-polyfill](https://npmx.dev/package/container-query-polyfill)",
  );
  expect(markdown).toContain("## What to test");
  expect(markdown).toContain("- https://drafts.csswg.org/css-contain-3/");
});

test("frontmatter is removed from raw content bodies", () => {
  expect(stripFrontmatter("---\ntitle: Test\n---\n\nBody\n")).toBe("Body");
  expect(stripFrontmatter("No frontmatter\n")).toBe("No frontmatter");
});
