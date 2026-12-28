import raw from "./readiness.json";
import type { ReadinessData } from "./types.ts";

export const readinessData = raw as unknown as ReadinessData;

export const siteLinks = {
  github: "https://github.com/graficos/shiptarget",
  readme: "https://github.com/graficos/shiptarget#readme",
  feedDocs: "https://github.com/graficos/shiptarget#feed-api",
  issues: "https://github.com/graficos/shiptarget/issues",
  license: "https://github.com/graficos/shiptarget/blob/main/LICENSE",
  engine: "https://github.com/graficos/shiptarget/blob/main/packages/core/src/evaluate.ts",
  selfHost: "https://github.com/graficos/shiptarget/blob/main/docs/self-hosting.md",
  apiHealth: "https://shiptarget.graficos.net/api/health",
  apiMeta: "https://shiptarget.graficos.net/api/meta",
  apiUsage: "https://shiptarget.graficos.net/api/usage",
  apiFeed: "https://shiptarget.graficos.net/api/feed",
} as const;
