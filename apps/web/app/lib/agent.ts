import { SITE_URL } from "./seo.ts";

export const RAW_PREFIX = "/raw";

/**
 * User agents that receive markdown automatically. The same list feeds
 * nuxt-agent-discovery's robots policies and negotiation, so this file stays
 * the one place to edit it.
 */
export const AGENT_USER_AGENTS = [
  "ClaudeBot",
  "Claude-User",
  "Claude-SearchBot",
  "Claude-Web",
  "anthropic-ai",
  "GPTBot",
  "ChatGPT-User",
  "OAI-SearchBot",
  "Google-Extended",
  "Google-CloudVertexBot",
  "Meta-ExternalAgent",
  "Meta-ExternalFetcher",
  "PerplexityBot",
  "Perplexity-User",
  "MistralAI-User",
  "DuckAssistBot",
  "YouBot",
  "DeepSeekBot",
  "Amazonbot",
  "cohere-ai",
  "AI2Bot",
  "Applebot-Extended",
  "Bytespider",
  "CCBot",
  "Diffbot",
  "FirecrawlAgent",
];

/** Page roots with a markdown twin. Mirrors `agentDiscovery.routes` in nuxt.config.ts. */
const MARKDOWN_ROOTS = ["/docs", "/features", "/topics", "/fallbacks"];

export const DISCOVERY_LINKS = [
  {
    href: "/.well-known/api-catalog",
    rel: "api-catalog",
    type: "application/linkset+json",
    title: "API catalog: every service document this site publishes",
  },
  {
    href: "/sitemap.md",
    rel: "sitemap",
    type: "text/markdown",
    title: "Sitemap (Markdown): every page on the site",
  },
  {
    href: "/sitemap.xml",
    rel: "sitemap",
    type: "application/xml",
    title: "Sitemap (XML)",
  },
  {
    href: "/llms.txt",
    rel: "describedby",
    type: "text/plain",
    title: "llms.txt: index of the site for LLMs",
  },
  {
    href: "/llms-full.txt",
    rel: "describedby",
    type: "text/plain",
    title: "llms-full.txt: every page as a single file",
  },
  { href: "/", rel: "alternate", type: "text/markdown", title: "Homepage markdown" },
] as const;

export function normalizePathname(pathname: string): string {
  const path = (pathname.split("?")[0] ?? "/").split("#")[0] ?? "/";
  if (path.length > 1 && path.endsWith("/")) return path.replace(/\/+$/, "") || "/";
  return path || "/";
}

export function hasFileExtension(pathname: string): boolean {
  const segment = pathname.slice(pathname.lastIndexOf("/") + 1);
  return segment.includes(".");
}

export function isMarkdownPage(pathname: string): boolean {
  const path = normalizePathname(pathname);
  if (path === "/") return true;
  if (hasFileExtension(path)) return false;
  return MARKDOWN_ROOTS.some((root) => path === root || path.startsWith(`${root}/`));
}

export function rawPathForPage(pathname: string): string {
  const path = normalizePathname(pathname);
  return path === "/" ? `${RAW_PREFIX}/index.md` : `${RAW_PREFIX}${path}.md`;
}

export function pagePathForRaw(pathname: string): string | null {
  const path = normalizePathname(pathname);
  if (!path.startsWith(`${RAW_PREFIX}/`) || !path.endsWith(".md")) return null;
  const page = path.slice(RAW_PREFIX.length, -3) || "/";
  if (page === "/index") return "/";
  return isMarkdownPage(page) ? page : null;
}

export function pagePathForMarkdownTwin(pathname: string): string | null {
  const path = normalizePathname(pathname);
  if (!path.endsWith(".md") || path.startsWith(`${RAW_PREFIX}/`)) return null;
  const page = path.slice(0, -3) || "/";
  if (page === "/index") return "/";
  return isMarkdownPage(page) ? page : null;
}

interface AcceptEntry {
  type: string;
  q: number;
}

function parseAccept(accept: string): AcceptEntry[] {
  const entries: AcceptEntry[] = [];
  for (const part of accept.split(",")) {
    const [range, ...params] = part.trim().split(";");
    const type = range?.trim().toLowerCase();
    if (!type) continue;
    let q = 1;
    for (const param of params) {
      const [key, value] = param.split("=");
      if (key?.trim().toLowerCase() === "q") {
        const parsed = Number.parseFloat(value?.trim() || "");
        if (!Number.isNaN(parsed)) q = Math.min(Math.max(parsed, 0), 1);
      }
    }
    entries.push({ type, q });
  }
  return entries;
}

function acceptQuality(entries: AcceptEntry[], target: string): number {
  const type = target.split("/")[0];
  let specificity = 0;
  let q = 0;
  for (const entry of entries) {
    const entrySpecificity =
      entry.type === target ? 3 : entry.type === `${type}/*` ? 2 : entry.type === "*/*" ? 1 : 0;
    if (!entrySpecificity) continue;
    if (entrySpecificity > specificity) {
      specificity = entrySpecificity;
      q = entry.q;
    } else if (entrySpecificity === specificity) {
      q = Math.max(q, entry.q);
    }
  }
  return q;
}

export function acceptsMarkdown(accept: string | null | undefined): boolean {
  if (!accept) return false;
  const entries = parseAccept(accept);
  if (entries.length === 0) return false;
  const html = acceptQuality(entries, "text/html");
  const explicit = Math.max(
    0,
    ...entries.filter((entry) => entry.type === "text/markdown").map((entry) => entry.q),
  );
  if (explicit > 0) return explicit >= html;
  return html === 0 && acceptQuality(entries, "text/markdown") > 0;
}

export function isAgentUserAgent(userAgent: string | null | undefined): boolean {
  if (!userAgent) return false;
  const haystack = userAgent.toLowerCase();
  return AGENT_USER_AGENTS.some((agent) => haystack.includes(agent.toLowerCase()));
}

export function prefersMarkdown(
  accept: string | null | undefined,
  userAgent: string | null | undefined,
): boolean {
  return isAgentUserAgent(userAgent) || acceptsMarkdown(accept);
}

/**
 * Resolves a request to its markdown asset. Explicit `.md` twins and direct
 * `/raw/...md` reads always map to markdown; page URLs map only when the
 * client asked for markdown.
 */
export function markdownAssetForRequest(
  pathname: string,
  accept: string | null | undefined,
  userAgent: string | null | undefined,
): { rawPath: string; pagePath: string } | null {
  const path = normalizePathname(pathname);
  const twin = pagePathForMarkdownTwin(path);
  if (twin) return { rawPath: rawPathForPage(twin), pagePath: twin };
  const rawPage = pagePathForRaw(path);
  if (rawPage) return { rawPath: rawPathForPage(rawPage), pagePath: rawPage };
  if (!isMarkdownPage(path) || !prefersMarkdown(accept, userAgent)) return null;
  return { rawPath: rawPathForPage(path), pagePath: path };
}

export function canonicalFileUrl(pagePath: string): string {
  return pagePath === "/" ? SITE_URL : `${SITE_URL}${pagePath}`;
}

export function markdownLinkHeader(pagePath: string): string {
  const canonical = canonicalFileUrl(pagePath);
  return `<${canonical}>; rel="canonical", <${canonical}>; rel="alternate"; type="text/html"`;
}

export function discoveryLinkHeader(): string {
  return DISCOVERY_LINKS.map((link) => {
    const href = link.href === "/" ? SITE_URL : `${SITE_URL}${link.href}`;
    return `<${href}>; rel="${link.rel}"; type="${link.type}"; title="${link.title}"`;
  }).join(", ");
}
