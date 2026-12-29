import { featurePath, type SiteCatalog } from "./catalog.ts";
import { allTopics } from "./topics.ts";

export type SearchType = "feature" | "docs";

export interface SearchFilters {
  type?: SearchType;
  topic?: string;
  baseline?: "widely" | "newly" | "limited";
  fallback?: "yes";
}

export interface SearchHit {
  title: string;
  url: string;
  excerpt: string;
  excerptHtml: boolean;
  type: SearchType;
  topic?: string;
  baseline?: string;
}

interface PagefindResultData {
  url: string;
  excerpt: string;
  meta?: { title?: string };
  filters?: Record<string, string[]>;
}

interface PagefindModule {
  init?: () => Promise<void>;
  search: (
    query: string,
    options?: { filters?: Record<string, string> },
  ) => Promise<{ results: Array<{ data: () => Promise<PagefindResultData> }> }>;
}

let pagefindPromise: Promise<PagefindModule | null> | null = null;

function loadPagefind(): Promise<PagefindModule | null> {
  if (!pagefindPromise) {
    pagefindPromise = (async () => {
      try {
        // The search bundle only exists after a production build.
        const path = "/pagefind/pagefind.js";
        const module = (await import(/* @vite-ignore */ path)) as PagefindModule;
        await module.init?.();
        return module;
      } catch {
        return null;
      }
    })();
  }
  return pagefindPromise;
}

function normalizeUrl(url: string): string {
  const [rawPath, hash] = url.split("#");
  const path = rawPath!.length > 1 ? rawPath!.replace(/\/+$/, "") : rawPath!;
  return hash ? `${path}#${hash}` : path;
}

function pagefindFilters(filters: SearchFilters): Record<string, string> {
  const result: Record<string, string> = {};
  if (filters.type) result.type = filters.type;
  if (filters.topic) result.topic = filters.topic;
  if (filters.baseline) result.baseline = filters.baseline;
  if (filters.fallback) result.fallback = filters.fallback;
  return result;
}

function toHit(data: PagefindResultData): SearchHit {
  const type = data.filters?.type?.[0] === "docs" ? "docs" : "feature";
  return {
    title: data.meta?.title ?? normalizeUrl(data.url),
    url: normalizeUrl(data.url),
    excerpt: data.excerpt,
    excerptHtml: true,
    type,
    ...(data.filters?.topic?.[0] ? { topic: data.filters.topic[0] } : {}),
    ...(data.filters?.baseline?.[0] ? { baseline: data.filters.baseline[0] } : {}),
  };
}

function fallbackHits(
  catalog: SiteCatalog,
  query: string,
  filters: SearchFilters,
  limit: number,
): SearchHit[] {
  if (filters.type === "docs") return [];
  if (filters.fallback === "yes") return [];
  const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
  const matches = catalog.features
    .filter((feature) => !filters.topic || feature.topic === filters.topic)
    .filter((feature) => !filters.baseline || feature.baseline.status === filters.baseline)
    .map((feature) => {
      const name = feature.name.toLowerCase();
      const id = feature.id.toLowerCase();
      const text = `${name} ${id} ${feature.description.toLowerCase()}`;
      if (!terms.every((term) => text.includes(term))) return null;
      const score =
        name === query.toLowerCase() || id === query.toLowerCase()
          ? 100
          : name.startsWith(query.toLowerCase())
            ? 50
            : terms.some((term) => name.includes(term))
              ? 20
              : 5;
      return { feature, score };
    })
    .filter(
      (entry): entry is { feature: SiteCatalog["features"][number]; score: number } =>
        entry !== null,
    )
    .sort(
      (left, right) =>
        right.score - left.score || left.feature.name.localeCompare(right.feature.name),
    )
    .slice(0, limit);
  return matches.map(({ feature }) => ({
    title: feature.name,
    url: featurePath(feature.id),
    excerpt: feature.description,
    excerptHtml: false,
    type: "feature",
    topic: feature.topic,
    baseline: feature.baseline.status,
  }));
}

export async function searchSite(
  query: string,
  filters: SearchFilters = {},
  limit = 8,
  catalog?: SiteCatalog,
): Promise<{ hits: SearchHit[]; limited: boolean }> {
  const value = query.trim();
  if (value === "") return { hits: [], limited: false };
  const pagefind = await loadPagefind();
  if (pagefind) {
    const search = await pagefind.search(value, { filters: pagefindFilters(filters) });
    const selected = search.results.slice(0, limit);
    const data = await Promise.all(selected.map((result) => result.data()));
    return { hits: data.map(toHit), limited: false };
  }
  let siteCatalog = catalog;
  if (!siteCatalog) {
    try {
      const response = await fetch("/catalog.json");
      if (!response.ok) return { hits: [], limited: true };
      siteCatalog = (await response.json()) as SiteCatalog;
    } catch {
      return { hits: [], limited: true };
    }
  }
  return { hits: fallbackHits(siteCatalog, value, filters, limit), limited: true };
}

export function searchContextMeta(hit: SearchHit): string {
  if (hit.type === "docs") return "Docs";
  const topic = allTopics().find((entry) => entry.id === hit.topic)?.title;
  return topic ? `Feature · ${topic}` : "Feature";
}
