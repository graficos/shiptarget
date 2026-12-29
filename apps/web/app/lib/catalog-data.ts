import type { SiteCatalog } from "./catalog.ts";

/**
 * Reads the generated catalog from disk during static generation and from the
 * public JSON file during client navigation. Keeping the JSON out of the client
 * bundle stops every page from preloading the full feature list.
 */
export async function loadSiteCatalog(): Promise<SiteCatalog> {
  if (import.meta.server) {
    const catalog = await import("../data/catalog.json");
    return catalog.default as unknown as SiteCatalog;
  }
  const response = await fetch("/catalog.json");
  if (!response.ok) throw new Error(`Catalog request failed with ${response.status}`);
  return (await response.json()) as SiteCatalog;
}
