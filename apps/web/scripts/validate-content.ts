/**
 * Cross-checks Markdown against the generated catalog before a build.
 * Content schema checks types; this catches references and internal links.
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import catalogJson from "../app/data/catalog.json" with { type: "json" };
import type { SiteCatalog } from "../app/lib/catalog.ts";
import { isTopic } from "../app/lib/topics.ts";

const catalog = catalogJson as unknown as SiteCatalog;
const HERE = dirname(fileURLToPath(import.meta.url));
const WEB_ROOT = resolve(HERE, "..");
const CONTENT = resolve(WEB_ROOT, "content");

const featureIds = new Set(catalog.features.map((feature) => feature.id));
const errors: string[] = [];

function markdownFiles(directory: string): string[] {
  const base = resolve(CONTENT, directory);
  if (!existsSync(base)) return [];
  return readdirSync(base)
    .filter((name) => name.endsWith(".md"))
    .map((name) => join(base, name));
}

function frontmatter(source: string): string {
  const match = /^---\n([\s\S]*?)\n---/.exec(source);
  return match?.[1] ?? "";
}

function routeExists(path: string): boolean {
  const clean = path.split("#")[0]!.split("?")[0]!.replace(/\/+$/, "") || "/";
  const staticRoutes = new Set([
    "/",
    "/features",
    "/fallbacks",
    "/docs",
    "/openapi.json",
    "/topics",
    "/legal",
    "/privacy",
    "/terms",
    "/waitlist",
    "/app",
    "/search",
  ]);
  if (staticRoutes.has(clean)) return true;
  if (clean.startsWith("/features/")) {
    return featureIds.has(decodeURIComponent(clean.slice("/features/".length)));
  }
  if (clean.startsWith("/topics/")) return isTopic(clean.slice("/topics/".length));
  if (clean.startsWith("/docs/")) {
    const slug = clean.slice("/docs/".length);
    return existsSync(resolve(CONTENT, "docs", `${slug}.md`));
  }
  return false;
}

function checkLinks(file: string, source: string): void {
  const label = file.replace(`${WEB_ROOT}/`, "");
  for (const match of source.matchAll(/\]\((\/[^)\s]+)\)/g)) {
    const target = match[1]!;
    if (!routeExists(target)) errors.push(`${label}: broken internal link ${target}`);
  }
}

for (const file of markdownFiles("features")) {
  const source = readFileSync(file, "utf8");
  const fm = frontmatter(source);
  const label = file.replace(`${WEB_ROOT}/`, "");
  const id = /^featureId:\s*"([^"]+)"/m.exec(fm)?.[1];
  if (!id) {
    errors.push(`${label}: missing featureId`);
    continue;
  }
  if (id !== basename(file, ".md"))
    errors.push(`${label}: featureId ${id} does not match file name`);
  if (!featureIds.has(id)) errors.push(`${label}: unknown featureId ${id}`);
  const reviewed = /^reviewed:\s*"([^"]+)"/m.exec(fm)?.[1];
  if (reviewed && !/^\d{4}-\d{2}-\d{2}$/.test(reviewed)) {
    errors.push(`${label}: reviewed must use YYYY-MM-DD`);
  }
  const relatedBlock = /^related:\n((?:\s+-\s+"[^"]+"\n?)+)/m.exec(fm)?.[1] ?? "";
  for (const match of relatedBlock.matchAll(/-\s+"([^"]+)"/g)) {
    if (!featureIds.has(match[1]!)) errors.push(`${label}: unknown related feature ${match[1]}`);
  }
  checkLinks(file, source);
}

for (const directory of ["docs", "topics"]) {
  for (const file of markdownFiles(directory)) {
    const source = readFileSync(file, "utf8");
    const fm = frontmatter(source);
    const label = file.replace(`${WEB_ROOT}/`, "");
    for (const field of ["title", "description"]) {
      if (!new RegExp(`^${field}:\\s*\\S`, "m").test(fm)) errors.push(`${label}: missing ${field}`);
    }
    if (directory === "docs") {
      for (const field of ["section", "order"]) {
        if (!new RegExp(`^${field}:\\s*\\S`, "m").test(fm))
          errors.push(`${label}: missing ${field}`);
      }
    }
    checkLinks(file, source);
  }
}

if (errors.length > 0) {
  console.error(
    `Content validation failed with ${errors.length} ${errors.length === 1 ? "error" : "errors"}:`,
  );
  for (const error of errors) console.error(`  - ${error}`);
  process.exit(1);
}
console.log(
  `Content validated: ${markdownFiles("features").length} feature notes, ${markdownFiles("docs").length} docs, ${markdownFiles("topics").length} topics`,
);
