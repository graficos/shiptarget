/**
 * Generates segmented sitemaps from the same catalog and Markdown that produced
 * the static pages. Runs after `nuxt generate` and the Pagefind index.
 */
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import catalogJson from "../app/data/catalog.json" with { type: "json" };
import type { SiteCatalog } from "../app/lib/catalog.ts";
import { allTopics } from "../app/lib/topics.ts";

const catalog = catalogJson as unknown as SiteCatalog;
const HERE = dirname(fileURLToPath(import.meta.url));
const WEB_ROOT = resolve(HERE, "..");
const OUT = resolve(WEB_ROOT, ".output/public");
const SITE = "https://shiptarget.graficos.net";

if (!existsSync(OUT)) {
  throw new Error(`Static output not found at ${OUT}. Run nuxt generate first.`);
}

function escapeXml(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function lastModified(file: string): string | undefined {
  try {
    const date = execFileSync(
      "git",
      ["log", "-1", "--format=%cs", "--", relative(WEB_ROOT, file)],
      {
        cwd: WEB_ROOT,
        encoding: "utf8",
        stdio: ["ignore", "pipe", "ignore"],
      },
    ).trim();
    return /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : undefined;
  } catch {
    return undefined;
  }
}

interface Entry {
  path: string;
  lastmod?: string;
}

function urlset(entries: Entry[]): string {
  const urls = entries
    .map((entry) => {
      const loc = `${SITE}${entry.path === "/" ? "/" : entry.path}`;
      const lastmod = entry.lastmod ? `<lastmod>${entry.lastmod}</lastmod>` : "";
      return `  <url><loc>${escapeXml(loc)}</loc>${lastmod}</url>`;
    })
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}

function markdownFiles(directory: string): string[] {
  const base = resolve(WEB_ROOT, directory);
  const files: string[] = [];
  const walk = (current: string): void => {
    for (const entry of readdirSync(current, { withFileTypes: true })) {
      const full = join(current, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.name.endsWith(".md")) files.push(full);
    }
  };
  if (existsSync(base)) walk(base);
  return files;
}

const snapshotDate = catalog.snapshot.publishedAt.slice(0, 10);

const pages: Entry[] = [
  { path: "/", lastmod: snapshotDate },
  { path: "/features", lastmod: snapshotDate },
  { path: "/fallbacks", lastmod: snapshotDate },
  { path: "/topics", lastmod: snapshotDate },
  { path: "/docs" },
  { path: "/legal" },
  { path: "/privacy" },
  { path: "/terms" },
  { path: "/waitlist" },
];

const topicIds = new Set(catalog.features.map((feature) => feature.topic));
const topics: Entry[] = allTopics()
  .filter((topic) => topicIds.has(topic.id))
  .map((topic) => {
    const file = resolve(WEB_ROOT, "content/topics", `${topic.id}.md`);
    const lastmod = existsSync(file) ? lastModified(file) : undefined;
    return { path: `/topics/${topic.id}`, ...(lastmod ? { lastmod } : {}) };
  });

const features: Entry[] = catalog.features.map((feature) => ({
  path: `/features/${encodeURIComponent(feature.id)}`,
  lastmod: snapshotDate,
}));

const docs: Entry[] = markdownFiles("content/docs").map((file) => {
  const slug = relative(resolve(WEB_ROOT, "content/docs"), file)
    .replace(/\\/g, "/")
    .replace(/\.md$/, "");
  const lastmod = lastModified(file);
  return { path: `/docs/${slug}`, ...(lastmod ? { lastmod } : {}) };
});

const sets: Record<string, Entry[]> = { pages, topics, features, docs };
mkdirSync(OUT, { recursive: true });
for (const [name, entries] of Object.entries(sets)) {
  writeFileSync(join(OUT, `sitemap-${name}.xml`), urlset(entries));
}

const index = `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${Object.keys(sets)
  .map(
    (name) =>
      `  <sitemap><loc>${SITE}/sitemap-${name}.xml</loc><lastmod>${snapshotDate}</lastmod></sitemap>`,
  )
  .join("\n")}
</sitemapindex>
`;
writeFileSync(join(OUT, "sitemap.xml"), index);

const total = Object.values(sets).reduce((count, entries) => count + entries.length, 0);

const notFound = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, follow">
<meta name="theme-color" content="#13131c">
<title>Page not found | ShipTarget</title>
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<style>
  :root { color-scheme: light; --bg: #f0eeee; --panel: #fff; --ink: #13131c; --muted: #55545c; --link: #004466; --accent: #ff714e; --border: rgb(19 19 28 / 0.18); }
  @media (prefers-color-scheme: dark) { :root { color-scheme: dark; --bg: #3a383f; --panel: #13131c; --ink: #f0eeee; --muted: #c7c5cc; --link: #ff8a69; --border: rgb(240 238 238 / 0.22); } }
  * { box-sizing: border-box; }
  body { margin: 0; background: var(--bg); color: var(--ink); font-family: ui-sans-serif, system-ui, sans-serif; line-height: 1.6; }
  header { background: #3a383f; color: #f0eeee; }
  .bar { max-width: 72rem; margin: 0 auto; padding: 1rem 1.5rem; display: flex; align-items: center; justify-content: space-between; gap: 1rem; }
  .brand { color: #f0eeee; font-weight: 700; font-size: 1.15rem; text-decoration: none; }
  .bar a:last-child { color: #f0eeee; font-size: 0.85rem; }
  main { max-width: 44rem; margin: 0 auto; padding: clamp(3rem, 10vw, 7rem) 1.5rem; }
  .eyebrow { margin: 0 0 0.6rem; color: var(--muted); font: 600 0.75rem/1.4 ui-monospace, monospace; letter-spacing: 0.09em; text-transform: uppercase; }
  h1 { margin: 0; font-size: clamp(2.3rem, 6vw, 3.5rem); line-height: 1.05; letter-spacing: -0.03em; }
  p { margin: 1rem 0 0; color: var(--muted); font-size: 1.02rem; }
  nav { display: flex; flex-wrap: wrap; gap: 0.65rem; margin-top: 1.75rem; }
  nav a { padding: 0.55rem 0.9rem; border: 1px solid var(--border); border-radius: 0.25rem; background: var(--panel); color: var(--ink); font-weight: 600; text-decoration: none; }
  nav a:first-child { background: var(--accent); border-color: var(--accent); color: #13131c; }
</style>
</head>
<body>
<header><div class="bar"><a class="brand" href="/">ShipTarget</a><a href="/features">Browse features</a></div></header>
<main>
  <p class="eyebrow">404</p>
  <h1>Page not found</h1>
  <p>The page may have moved, or the feature ID may be unknown. Search the catalog or browse by area.</p>
  <nav aria-label="Useful pages">
    <a href="/">Go home</a>
    <a href="/features">Browse all features</a>
    <a href="/search">Search</a>
  </nav>
</main>
</body>
</html>
`;
writeFileSync(join(OUT, "404.html"), notFound);

console.log(`Sitemaps: ${total} canonical URLs in ${Object.keys(sets).length} files`);
console.log("Wrote static 404.html");
