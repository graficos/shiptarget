import raw from "./readiness.json";
import type { ReadinessData } from "./types.ts";

export const readinessData = raw as unknown as ReadinessData;
