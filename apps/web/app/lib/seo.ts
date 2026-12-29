export const SITE_URL = "https://shiptarget.graficos.net";

export function absoluteUrl(path: string): string {
  if (path === "/") return SITE_URL;
  return `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}

export interface Crumb {
  name: string;
  path: string;
}

export function breadcrumbJsonLd(crumbs: Crumb[]): string {
  return JSON.stringify({
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map((crumb, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: crumb.name,
      item: absoluteUrl(crumb.path),
    })),
  });
}

export function webpageJsonLd(input: {
  type?: "WebPage" | "TechArticle";
  title: string;
  description: string;
  path: string;
  modified?: string;
}): string {
  return JSON.stringify({
    "@context": "https://schema.org",
    "@type": input.type ?? "WebPage",
    name: input.title,
    description: input.description,
    url: absoluteUrl(input.path),
    ...(input.modified ? { dateModified: input.modified } : {}),
    isPartOf: { "@type": "WebSite", name: "ShipTarget", url: SITE_URL },
  });
}
