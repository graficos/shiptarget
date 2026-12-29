import { BROWSER_LABELS, type SupportBrowser } from "./readiness.ts";

export interface CatalogBaseline {
  status: "widely" | "newly" | "limited";
  lowDate?: string;
  highDate?: string;
}

export interface CatalogFeature {
  id: string;
  name: string;
  description: string;
  mdnUrl: string;
  baseline: CatalogBaseline;
  support: Partial<Record<SupportBrowser, string>>;
  spec: string[];
  groups: string[];
  topic: string;
  discouraged?: boolean;
}

export interface CatalogAlias {
  kind: "moved" | "split";
  targets: string[];
}

export interface SiteCatalog {
  snapshot: {
    hash: string;
    publishedAt: string;
    source: "api" | "local";
  };
  features: CatalogFeature[];
  aliases: Record<string, CatalogAlias>;
}

export const SUPPORT_ORDER: SupportBrowser[] = [
  "chrome",
  "chrome_android",
  "edge",
  "firefox",
  "firefox_android",
  "safari",
  "safari_ios",
];

const BROWSER_ICONS: Record<string, string> = {
  chrome: "/browsers/chrome.svg",
  chrome_android: "/browsers/chrome.svg",
  edge: "/browsers/edge.svg",
  firefox: "/browsers/firefox.svg",
  firefox_android: "/browsers/firefox.svg",
  safari: "/browsers/safari.svg",
  safari_ios: "/browsers/safari.svg",
};

export function browserIcon(browser: string): string | undefined {
  return BROWSER_ICONS[browser];
}

export function supportRows(feature: CatalogFeature): Array<{
  browser: SupportBrowser;
  label: string;
  version: string | null;
}> {
  return SUPPORT_ORDER.map((browser) => ({
    browser,
    label: BROWSER_LABELS[browser],
    version: feature.support[browser] ?? null,
  }));
}

export function baselineText(baseline: CatalogBaseline): string {
  if (baseline.status === "widely") return "Baseline widely available";
  if (baseline.status === "newly") return "Baseline newly available";
  return "Limited availability";
}

export function baselineShort(baseline: CatalogBaseline): string {
  if (baseline.status === "widely") return "Widely available";
  if (baseline.status === "newly") return "Newly available";
  return "Limited";
}

export interface FilterableFeature {
  id: string;
  name: string;
  description: string;
  topic: string;
  baseline: CatalogBaseline;
  hasFallback: boolean;
}

export interface FeatureFilterState {
  topic?: string;
  baseline?: string;
  fallbackOnly?: boolean;
}

export function filterFeatures<T extends FilterableFeature>(
  features: T[],
  query: string,
  filters: FeatureFilterState = {},
): T[] {
  const value = query.trim().toLowerCase();
  const terms = value.split(/\s+/).filter(Boolean);
  const matches = features
    .filter((feature) => {
      if (filters.topic && filters.topic !== "all" && feature.topic !== filters.topic) return false;
      if (
        filters.baseline &&
        filters.baseline !== "all" &&
        feature.baseline.status !== filters.baseline
      )
        return false;
      if (filters.fallbackOnly && !feature.hasFallback) return false;
      if (terms.length === 0) return true;
      const text = `${feature.name} ${feature.id} ${feature.description}`.toLowerCase();
      return terms.every((term) => text.includes(term));
    })
    .map((feature) => {
      if (terms.length === 0) return { feature, score: 0 };
      const name = feature.name.toLowerCase();
      const id = feature.id.toLowerCase();
      const score =
        name === value || id === value
          ? 100
          : name.includes(value)
            ? 50
            : id.includes(value)
              ? 30
              : 10;
      return { feature, score };
    });
  if (terms.length === 0) return matches.map((entry) => entry.feature);
  return matches
    .sort(
      (left, right) =>
        right.score - left.score || left.feature.name.localeCompare(right.feature.name),
    )
    .map((entry) => entry.feature);
}

export function findFeature(catalog: SiteCatalog, id: string): CatalogFeature | undefined {
  return catalog.features.find((feature) => feature.id === id);
}

export function featurePath(id: string): string {
  return `/features/${encodeURIComponent(id)}`;
}

export function mdnSearchUrl(name: string): string {
  return `https://developer.mozilla.org/en-US/search?q=${encodeURIComponent(name)}`;
}

export function relatedFeatures(
  catalog: SiteCatalog,
  feature: CatalogFeature,
  limit = 6,
): CatalogFeature[] {
  const topGroups = new Set([feature.groups[feature.groups.length - 1]]);
  const scored = catalog.features
    .filter((item) => item.id !== feature.id && !item.discouraged)
    .map((item) => {
      const candidateTop = item.groups[item.groups.length - 1];
      const sharedGroups = item.groups.filter(
        (group) =>
          feature.groups.includes(group) && group !== candidateTop && !topGroups.has(group),
      ).length;
      const score = sharedGroups * 10 + (item.topic === feature.topic ? 1 : 0);
      return { item, score, sharedGroups };
    })
    .filter((entry) => entry.sharedGroups > 0)
    .sort(
      (left, right) => right.score - left.score || left.item.name.localeCompare(right.item.name),
    );
  return scored.slice(0, limit).map((entry) => entry.item);
}
