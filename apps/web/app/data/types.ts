export type SupportBrowser =
  | "chrome"
  | "chrome_android"
  | "edge"
  | "firefox"
  | "firefox_android"
  | "safari"
  | "safari_ios";

export interface EngineInfo {
  engine: string;
  engineVersion: string;
}

export interface Target {
  agent: string;
  version: string;
}

export interface QueryDef {
  id: string;
  q: string;
  short: string;
  hint: string;
  targets: Target[];
}

export interface FeatureDef {
  id: string;
  name: string;
  blurb: string;
  mdnUrl: string;
  baseline: {
    status: "widely" | "newly" | "limited";
    date?: string;
  };
  support: Partial<Record<SupportBrowser, string>>;
}

export interface UsageAgents {
  [agent: string]: Record<string, number>;
}

export interface SnapshotMeta {
  publishedAt: string;
  rumDate: string | null;
  featureCount: number;
  regionCount: number;
  usageCells: number;
  usageTotalGlobalPct: number;
  resolver: {
    browserslist: string;
    baselineBrowserMapping: string;
    caniuseLite: string;
    webFeatures: string;
    browserCompatData: string;
  };
}

export interface ReadinessData {
  meta: SnapshotMeta;
  apiOrigin: string;
  queries: QueryDef[];
  regions: Array<{ id: string; label: string }>;
  devices: Array<{ id: string; label: string }>;
  usage: Record<string, UsageAgents>;
  engines: Record<string, Record<string, EngineInfo>>;
  features: FeatureDef[];
}
