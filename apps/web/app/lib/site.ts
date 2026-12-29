export const CONTACT_EMAIL = "paul@graficos.net";

export function mailtoHref(subject?: string): string {
  return subject
    ? `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}`
    : `mailto:${CONTACT_EMAIL}`;
}

export const siteLinks = {
  github: "https://github.com/graficos/shiptarget",
  readme: "https://github.com/graficos/shiptarget#readme",
  feedDocs: "https://github.com/graficos/shiptarget#feed-api",
  issues: "https://github.com/graficos/shiptarget/issues",
  newFallback: "https://github.com/graficos/shiptarget/issues/new?template=new-fallback.yml",
  license: "https://github.com/graficos/shiptarget/blob/main/LICENSE",
  engine: "https://github.com/graficos/shiptarget/blob/main/packages/core/src/evaluate.ts",
  selfHost: "https://github.com/graficos/shiptarget/blob/main/docs/self-hosting.md",
  apiHealth: "https://shiptarget.graficos.net/api/health",
  apiMeta: "https://shiptarget.graficos.net/api/meta",
  apiUsage: "https://shiptarget.graficos.net/api/usage",
  apiFeed: "https://shiptarget.graficos.net/api/feed",
} as const;
