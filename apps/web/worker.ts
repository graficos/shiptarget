import redirects from "./app/data/redirects.json" with { type: "json" };
import {
  DISCOVERY_LINKS,
  discoveryLinkHeader,
  isMarkdownPage,
  markdownAssetForRequest,
  markdownLinkHeader,
  normalizePathname,
} from "./app/lib/agent.ts";
import { redirectForPath } from "./app/lib/redirects.ts";
import { SITE_URL } from "./app/lib/seo.ts";

interface Env {
  ASSETS: {
    fetch(request: Request): Promise<Response>;
  };
}

const MARKDOWN_VARY = "Accept, User-Agent";

const DISCOVERY_CONTENT_TYPES: Record<string, string> = {
  "/.well-known/api-catalog": "application/linkset+json; charset=utf-8",
  "/sitemap.md": "text/markdown; charset=utf-8",
  "/llms.txt": "text/plain; charset=utf-8",
  "/llms-full.txt": "text/plain; charset=utf-8",
  "/robots.txt": "text/plain; charset=utf-8",
};

function withVary(headers: Headers, value: string): void {
  const current = headers.get("Vary");
  if (!current) {
    headers.set("Vary", value);
    return;
  }
  const tokens = current.split(",").map((token) => token.trim().toLowerCase());
  const missing = value
    .split(",")
    .map((token) => token.trim())
    .filter((token) => !tokens.includes(token.toLowerCase()));
  if (missing.length > 0) headers.set("Vary", `${current}, ${missing.join(", ")}`);
}

function markdownResponse(asset: Response, pagePath: string, method: string): Response {
  const headers = new Headers(asset.headers);
  headers.set("Content-Type", "text/markdown; charset=utf-8");
  headers.set("Vary", MARKDOWN_VARY);
  headers.set("Link", markdownLinkHeader(pagePath));
  headers.set("X-Content-Type-Options", "nosniff");
  return new Response(method === "HEAD" ? null : asset.body, {
    status: 200,
    statusText: "OK",
    headers,
  });
}

function absoluteHref(href: string): string {
  return href === "/" ? SITE_URL : `${SITE_URL}${href}`;
}

function markdownNotFound(method: string): Response {
  const resources = DISCOVERY_LINKS.filter(
    (link) => link.rel === "describedby" || link.rel === "sitemap",
  )
    .map((link) => `- [${link.title}](${absoluteHref(link.href)})`)
    .join("\n");
  const body = `# Page not found\n\nThe page you requested is not available as Markdown.\n\n${resources}\n`;
  const headers = new Headers({
    "Content-Type": "text/markdown; charset=utf-8",
    Vary: MARKDOWN_VARY,
  });
  return new Response(method === "HEAD" ? null : body, {
    status: 404,
    statusText: "Not Found",
    headers,
  });
}

function decorateResponse(response: Response, pathname: string, method: string): Response {
  const path = normalizePathname(pathname);
  const contentType = DISCOVERY_CONTENT_TYPES[path];
  const needsVary = path === "/sitemap.md" || isMarkdownPage(path);
  const needsLink = path === "/" && !response.headers.has("Link");
  if (!contentType && !needsVary && !needsLink) return response;

  const headers = new Headers(response.headers);
  if (contentType) headers.set("Content-Type", contentType);
  if (needsVary) withVary(headers, MARKDOWN_VARY);
  if (needsLink) headers.set("Link", discoveryLinkHeader());
  if (method === "HEAD") {
    return new Response(null, {
      status: response.status,
      statusText: response.statusText,
      headers,
    });
  }
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (request.method !== "GET" && request.method !== "HEAD") {
      return env.ASSETS.fetch(request);
    }

    const url = new URL(request.url);
    const target = redirectForPath(url.pathname, redirects as Record<string, string>);
    if (target) {
      return Response.redirect(new URL(`${target}${url.search}`, url), 301);
    }

    const markdown = markdownAssetForRequest(
      url.pathname,
      request.headers.get("accept"),
      request.headers.get("user-agent"),
    );
    if (markdown) {
      const rawUrl = new URL(url);
      rawUrl.pathname = markdown.rawPath;
      const asset = await env.ASSETS.fetch(new Request(rawUrl, { method: request.method }));
      if (asset.ok) return markdownResponse(asset, markdown.pagePath, request.method);
      return markdownNotFound(request.method);
    }

    const response = await env.ASSETS.fetch(request);
    return decorateResponse(response, url.pathname, request.method);
  },
};
