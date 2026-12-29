import { readdirSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import Icons from "unplugin-icons/vite";
import catalog from "./app/data/catalog.json";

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

export default defineNuxtConfig({
  compatibilityDate: "2026-12-29",
  devtools: { enabled: false },
  modules: ["@nuxt/content", "@nuxt/fonts"],
  css: [
    "@graficos/g-theme/style.css",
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
    prerender: {
      crawlLinks: false,
      failOnError: true,
      routes: [
        "/",
        "/features",
        "/fallbacks",
        "/search",
        "/docs",
        "/topics",
        "/legal",
        "/waitlist",
        "/app",
        ...featureRoutes,
        ...aliasRoutes,
        ...docsRoutes,
        ...topicRoutes,
      ],
    },
  },
});
