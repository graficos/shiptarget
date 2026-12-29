import { readdirSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import Icons from "unplugin-icons/vite";
import catalog from "./app/data/catalog.json";
import { AGENT_USER_AGENTS } from "./app/lib/agent.ts";
import { SITE_URL } from "./app/lib/seo.ts";

const root = fileURLToPath(new URL(".", import.meta.url));

function markdownRoutes(directory: string, prefix: string): string[] {
  const base = resolve(root, directory);
  const routes: string[] = [];
  const walk = (current: string): void => {
    for (const entry of readdirSync(current, { withFileTypes: true })) {
      const full = join(current, entry.name);
      if (entry.isDirectory()) {
        walk(full);
      } else if (entry.name.endsWith(".md")) {
        const slug = relative(base, full).replace(/\\/g, "/").replace(/\.md$/, "");
        routes.push(slug === "index" ? prefix : `${prefix}/${slug}`);
      }
    }
  };
  walk(base);
  return routes;
}

const featureRoutes = catalog.features.map(
  (feature) => `/features/${encodeURIComponent(feature.id)}`,
);
const aliasRoutes = Object.entries(catalog.aliases)
  .filter(([, alias]) => alias.kind === "split")
  .map(([id]) => `/features/${encodeURIComponent(id)}`);
const docsRoutes = markdownRoutes("content/docs", "/docs");
const topicRoutes = markdownRoutes("content/topics", "/topics");

const agentRoutes = [
  { path: "/", raw: "/raw/index.md" },
  "/docs",
  "/docs/**",
  "/features",
  "/features/**",
  "/topics",
  "/topics/**",
  "/fallbacks",
];
const rawMarkdownRoutes = [
  "/raw/index.md",
  ...docsRoutes.map((route) => `/raw${route}.md`),
  ...topicRoutes.map((route) => `/raw${route}.md`),
  ...featureRoutes.map((route) => `/raw${route}.md`),
];

export default defineNuxtConfig({
  compatibilityDate: "2026-12-29",
  devtools: { enabled: false },
  modules: ["@nuxt/content", "@nuxt/fonts", "nuxt-llms", "nuxt-agent-discovery"],
  css: [
    "@graficos/g-theme/style.css",
    "@graficos/g-select/style.css",
    "@graficos/g-tag/style.css",
    "@graficos/g-theme-switcher/style.css",
    "@graficos/g-card/style.css",
    "~/styles/theme.css",
    "~/styles/home.css",
    "~/styles/content.css",
  ],
  fonts: {
    defaults: { subsets: ["latin"] },
    families: [
      { name: "IBM Plex Sans", provider: "google", weights: [400, 500, 600, 700], global: true },
      { name: "IBM Plex Mono", provider: "google", weights: [400, 500, 600, 700], global: true },
      { name: "Lexend", provider: "google", weights: [700], global: true },
    ],
  },
  app: {
    head: {
      htmlAttrs: { lang: "en" },
      titleTemplate: "%s",
      meta: [
        { name: "viewport", content: "width=device-width, initial-scale=1" },
        { name: "theme-color", content: "#13131c" },
      ],
      link: [
        { rel: "icon", href: "/favicon.ico", sizes: "48x48" },
        { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
        { rel: "apple-touch-icon", href: "/apple-touch-icon.png" },
        { rel: "manifest", href: "/site.webmanifest" },
        // unhead's Link union omits the IANA describedby relation used by llms.txt.
        {
          rel: "describedby" as never,
          href: "/llms.txt",
          type: "text/plain",
          title: "llms.txt: index of the site for LLMs",
        },
        {
          rel: "describedby" as never,
          href: "/llms-full.txt",
          type: "text/plain",
          title: "llms-full.txt: every page as a single file",
        },
        {
          rel: "sitemap",
          href: "/sitemap.md",
          type: "text/markdown",
          title: "Sitemap (Markdown): every page on the site",
        },
        {
          rel: "sitemap",
          href: "/sitemap.xml",
          type: "application/xml",
          title: "Sitemap (XML)",
        },
      ],
      script: [
        {
          key: "theme-boot",
          innerHTML:
            'try{var m=localStorage.getItem("g-color-mode");var d=window.matchMedia("(prefers-color-scheme: dark)").matches;if(m==="dark"||((!m||m==="system")&&d)){document.documentElement.classList.add("dark")}}catch(e){}',
          tagPosition: "head",
        },
      ],
    },
  },
  vite: {
    plugins: [Icons({ compiler: "vue3" })],
  },
  nitro: {
    // Cloudflare Workers Builds auto-selects its Cloudflare preset, which replaces our worker.ts.
    preset: "static",
    serverAssets: [{ baseName: "content", dir: resolve(root, "content") }],
    prerender: {
      crawlLinks: false,
      failOnError: true,
      routes: [
        "/",
        "/features",
        "/fallbacks",
        "/search",
        "/docs",
        "/openapi.json",
        "/topics",
        "/legal",
        "/privacy",
        "/terms",
        "/waitlist",
        "/waitlist/confirm",
        "/waitlist/unsubscribe",
        "/app",
        "/llms.txt",
        "/llms-full.txt",
        "/sitemap.md",
        "/robots.txt",
        "/.well-known/api-catalog",
        ...featureRoutes,
        ...aliasRoutes,
        ...docsRoutes,
        ...topicRoutes,
        ...rawMarkdownRoutes,
      ],
    },
  },
  llms: {
    domain: SITE_URL,
    title: "ShipTarget",
    description:
      "Check a web feature against your Browserslist target. See which browsers block it, get notified when that changes, and find a fallback until then.",
    full: {
      title: "ShipTarget",
      description:
        "The complete ShipTarget documentation, feature reference and fallback guidance in Markdown.",
    },
    sections: [
      {
        title: "Documentation",
        description: "Plain-language explanations of coverage, blockers, feeds and data sources.",
        contentCollection: "docs",
      },
      {
        title: "Areas",
        description: "Every feature grouped by web platform area.",
        contentCollection: "topics",
      },
      {
        title: "Feature reference",
        description: "Browser support, Baseline status and fallback guidance for every feature.",
        contentCollection: "features",
      },
      {
        title: "Reference pages",
        description: "Reviewed fallbacks and polyfills.",
        contentCollection: "pages",
      },
    ],
  },
  agentDiscovery: {
    siteUrl: SITE_URL,
    siteName: "ShipTarget",
    source: "~~/server/utils/agent-source",
    routes: agentRoutes,
    userAgents: { replace: [...AGENT_USER_AGENTS] },
    discovery: {
      mcpServerCard: false,
      links: [
        {
          href: "/sitemap.xml",
          rel: "sitemap",
          type: "application/xml",
          title: "Sitemap (XML)",
        },
      ],
    },
    llms: {
      details: [
        `Every documentation, feature and area page is also Markdown. Append \`.md\` to a page URL, or send \`Accept: text/markdown\` to the HTML page. <${SITE_URL}/llms-full.txt> has every page in one file, and <${SITE_URL}/sitemap.md> lists every page.`,
        `The feed API lives at <${SITE_URL}/api/feed> with RSS, Atom and JSON Feed output; see <${SITE_URL}/docs/change-feeds>.`,
      ],
    },
    robots: {
      aiPolicy: true,
      disallow: ["/search", "/app"],
    },
    sitemap: { markdown: true },
    skills: false,
  },
});
