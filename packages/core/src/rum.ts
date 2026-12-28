import type { Snapshot, SnapshotStats } from "./types.ts";
import { normalizeVersion, roundPct } from "./versions.ts";

export const RUM_SOURCE = "cloudflare-beacon";
export const RUM_TOP_COUNTRIES = 50;

const RUM_DEVICE_MAP: Record<string, RumDevice> = {
  Mobile: "mobile",
  Desktop: "desktop",
  Tablet: "tablet",
};

export const RUM_DEVICES: readonly RumDevice[] = ["mobile", "desktop", "tablet"];

export type RumDevice = "mobile" | "desktop" | "tablet";

export interface RumUsageRow {
  country: string;
  device: string;
  family: string;
  version: string;
  os: string;
  osVersion: string;
  beacons: number;
}

export interface RumUsageContract {
  source: typeof RUM_SOURCE;
  date: string;
  schemaVersion: string;
  rows: RumUsageRow[];
}

export type RumVersionSource = "browser" | "os";

export interface RumAgentRule {
  family: string;
  os: readonly string[];
  devices: readonly RumDevice[];
  agent: string;
  versionFrom: RumVersionSource;
}

// Explicit lookup for Cloudflare BEACON USERAGENTFAMILY/OS/DEVICETYPE values.
// Unlisted combinations stay unattributed and remain in the denominator.
export const RUM_AGENT_RULES: readonly RumAgentRule[] = [
  {
    family: "chrome",
    os: ["windows", "macos", "linux", "chromeos"],
    devices: ["desktop"],
    agent: "chrome",
    versionFrom: "browser",
  },
  {
    family: "chrome mobile",
    os: ["android"],
    devices: ["mobile", "tablet"],
    agent: "and_chr",
    versionFrom: "browser",
  },
  {
    family: "chrome mobile",
    os: ["ios", "ipados"],
    devices: ["mobile", "tablet"],
    agent: "ios_saf",
    versionFrom: "os",
  },
  {
    family: "chrome mobile webview",
    os: ["android"],
    devices: ["mobile", "tablet"],
    agent: "android",
    versionFrom: "browser",
  },
  {
    family: "chrome",
    os: ["android"],
    devices: ["mobile", "tablet"],
    agent: "and_chr",
    versionFrom: "browser",
  },
  {
    family: "chrome mobile ios",
    os: ["ios", "ipados"],
    devices: ["mobile", "tablet"],
    agent: "ios_saf",
    versionFrom: "os",
  },
  {
    family: "chrome",
    os: ["ios", "ipados"],
    devices: ["mobile", "tablet"],
    agent: "ios_saf",
    versionFrom: "os",
  },
  {
    family: "mobile safari",
    os: ["ios", "ipados"],
    devices: ["mobile", "tablet"],
    agent: "ios_saf",
    versionFrom: "browser",
  },
  {
    family: "safari",
    os: ["macos"],
    devices: ["desktop"],
    agent: "safari",
    versionFrom: "browser",
  },
  {
    family: "safari",
    os: ["ios", "ipados"],
    devices: ["mobile", "tablet"],
    agent: "ios_saf",
    versionFrom: "browser",
  },
  {
    family: "mobile safari webview",
    os: ["ios", "ipados"],
    devices: ["mobile", "tablet"],
    agent: "ios_saf",
    versionFrom: "os",
  },
  {
    family: "mobile safari ui/wkwebview",
    os: ["ios", "ipados"],
    devices: ["mobile", "tablet"],
    agent: "ios_saf",
    versionFrom: "os",
  },
  {
    family: "firefox",
    os: ["windows", "macos", "linux"],
    devices: ["desktop"],
    agent: "firefox",
    versionFrom: "browser",
  },
  {
    family: "firefox mobile",
    os: ["android"],
    devices: ["mobile", "tablet"],
    agent: "and_ff",
    versionFrom: "browser",
  },
  {
    family: "firefox",
    os: ["android"],
    devices: ["mobile", "tablet"],
    agent: "and_ff",
    versionFrom: "browser",
  },
  {
    family: "edge",
    os: ["windows", "macos", "linux"],
    devices: ["desktop"],
    agent: "edge",
    versionFrom: "browser",
  },
  {
    family: "microsoft edge",
    os: ["windows", "macos", "linux"],
    devices: ["desktop"],
    agent: "edge",
    versionFrom: "browser",
  },
  {
    family: "samsung internet",
    os: ["android"],
    devices: ["mobile", "tablet"],
    agent: "samsung",
    versionFrom: "browser",
  },
  {
    family: "opera",
    os: ["windows", "macos", "linux"],
    devices: ["desktop"],
    agent: "opera",
    versionFrom: "browser",
  },
  {
    family: "opera",
    os: ["android"],
    devices: ["mobile", "tablet"],
    agent: "op_mob",
    versionFrom: "browser",
  },
  {
    family: "opera mobile",
    os: ["android"],
    devices: ["mobile", "tablet"],
    agent: "op_mob",
    versionFrom: "browser",
  },
  {
    family: "android",
    os: ["android"],
    devices: ["mobile", "tablet"],
    agent: "android",
    versionFrom: "browser",
  },
  {
    family: "android browser",
    os: ["android"],
    devices: ["mobile", "tablet"],
    agent: "android",
    versionFrom: "browser",
  },
  {
    family: "android webview",
    os: ["android"],
    devices: ["mobile", "tablet"],
    agent: "android",
    versionFrom: "browser",
  },
];

function fail(message: string): never {
  throw new Error(`RUM usage failed: ${message}`);
}

function asObject(value: unknown, label: string): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value))
    fail(`${label} must be an object`);
  return value as Record<string, unknown>;
}

function asString(value: unknown, label: string, allowEmpty = false): string {
  if (typeof value !== "string") fail(`${label} must be a string`);
  if (!allowEmpty && value.trim() === "") fail(`${label} must not be empty`);
  return value;
}

function readBeacons(value: unknown, label: string): number {
  const parsed =
    typeof value === "number"
      ? value
      : typeof value === "string" && /^\d+$/.test(value.trim())
        ? Number(value.trim())
        : Number.NaN;
  if (!Number.isSafeInteger(parsed) || parsed <= 0) {
    fail(`${label} must be a positive integer`);
  }
  return parsed;
}

function validDate(date: string): boolean {
  return (
    /^\d{4}-\d{2}-\d{2}$/.test(date) &&
    new Date(`${date}T00:00:00Z`).toISOString().slice(0, 10) === date
  );
}

/** Validate and normalize the generated RUM Archive input contract. */
export function parseRumUsage(value: unknown): RumUsageContract {
  const root = asObject(value, "contract");
  const source = asString(root.source, "source");
  if (source !== RUM_SOURCE) fail(`unsupported source: ${source}`);
  const date = asString(root.date, "date");
  if (!validDate(date)) fail(`date must be YYYY-MM-DD, got: ${date}`);
  const schemaVersion = asString(root.schemaVersion, "schemaVersion");
  if (!Array.isArray(root.rows)) fail("rows must be an array");
  if (root.rows.length === 0) fail(`no rows for ${date}`);
  const rows: RumUsageRow[] = [];
  for (const [index, raw] of root.rows.entries()) {
    const row = asObject(raw, `rows[${index}]`);
    const device = asString(row.device, `rows[${index}].device`);
    if (!(device in RUM_DEVICE_MAP)) fail(`rows[${index}].device unsupported: ${device}`);
    rows.push({
      country: asString(row.country, `rows[${index}].country`, true).trim().toUpperCase(),
      device,
      family: asString(row.family, `rows[${index}].family`, true).trim(),
      version: asString(row.version, `rows[${index}].version`, true).trim(),
      os: asString(row.os, `rows[${index}].os`, true).trim(),
      osVersion: asString(row.osVersion, `rows[${index}].osVersion`, true).trim(),
      beacons: readBeacons(row.beacons, `rows[${index}].beacons`),
    });
  }
  return { source: RUM_SOURCE, date, schemaVersion, rows };
}

function normalizeFamily(family: string): string {
  return family.trim().toLowerCase().replace(/\s+/g, " ");
}

function normalizeOs(os: string): string {
  const value = os.trim().toLowerCase().replace(/\./g, "").replace(/\s+/g, " ");
  if (value === "android" || value === "android os") return "android";
  if (value === "ios") return "ios";
  if (value === "ipados") return "ipados";
  if (value === "macos" || value === "mac os" || value === "mac os x" || value === "macintosh")
    return "macos";
  if (value === "windows" || value.startsWith("windows ")) return "windows";
  if (value === "chromeos" || value === "chrome os" || value === "chromium os") return "chromeos";
  if (value === "linux") return "linux";
  return value;
}

export interface RumAgentMatch {
  agent: string;
  version: string;
}

/** Map one RUM row to a caniuse-style agent/version, or null when unattributed. */
export function mapRumAgent(
  row: Pick<RumUsageRow, "device" | "family" | "version" | "os" | "osVersion">,
): RumAgentMatch | null {
  const device = RUM_DEVICE_MAP[row.device];
  if (!device) return null;
  const family = normalizeFamily(row.family);
  const os = normalizeOs(row.os);
  const rule = RUM_AGENT_RULES.find(
    (candidate) =>
      candidate.family === family &&
      candidate.os.includes(os) &&
      candidate.devices.includes(device),
  );
  if (!rule) return null;
  const rawVersion = rule.versionFrom === "os" ? row.osVersion : row.version;
  if (rawVersion.trim() === "") return null;
  const version = normalizeVersion(rawVersion);
  if (version === "") return null;
  return { agent: rule.agent, version };
}

export interface RumUnmappedFamily {
  family: string;
  sharePct: number;
}

export interface RumMergeResult {
  usage: Snapshot["usage"];
  stats: Pick<
    SnapshotStats,
    "rumDate" | "rumCountryCount" | "rumUnmappedSharePct" | "deviceSliceCount"
  >;
  topUnmappedFamilies: RumUnmappedFamily[];
}

interface ParsedRow extends RumUsageRow {
  deviceKey: RumDevice;
  mappedAgent?: string;
  mappedVersion?: string;
}

function sortedAgents(
  agents: Record<string, Record<string, number>>,
): Record<string, Record<string, number>> {
  const result: Record<string, Record<string, number>> = {};
  for (const agent of Object.keys(agents).sort()) {
    const versions = agents[agent]!;
    const clean: Record<string, number> = {};
    for (const version of Object.keys(versions).sort()) {
      const share = versions[version]!;
      if (share > 0) clean[version] = share;
    }
    if (Object.keys(clean).length > 0) result[agent] = clean;
  }
  return result;
}

/**
 * Merge RUM Archive device slices into caniuse usage.
 * `all` stays caniuse-only; RUM slices are separate and never added to caniuse values.
 */
export function mergeRumUsage(
  caniuseUsage: Snapshot["usage"],
  contract: RumUsageContract,
): RumMergeResult {
  if (contract.rows.length === 0) fail(`no rows for ${contract.date}`);

  // Aggregate duplicate tuples so a console export or rerun with repeated rows stays deterministic.
  const aggregated = new Map<string, ParsedRow>();
  for (const raw of contract.rows) {
    const deviceKey = RUM_DEVICE_MAP[raw.device];
    if (!deviceKey) fail(`unsupported device: ${raw.device}`);
    const match = mapRumAgent(raw);
    const key = [raw.country, raw.device, raw.family, raw.version, raw.os, raw.osVersion].join(
      "\u0000",
    );
    const existing = aggregated.get(key);
    if (existing) {
      existing.beacons += raw.beacons;
    } else {
      aggregated.set(key, {
        ...raw,
        deviceKey,
        ...(match ? { mappedAgent: match.agent, mappedVersion: match.version } : {}),
      });
    }
  }
  const rows = [...aggregated.values()];

  const validCountryKeys = new Set(
    Object.keys(caniuseUsage.regions).filter((key) => key !== "global" && !key.startsWith("alt-")),
  );

  const deviceTotals = new Map<RumDevice, number>();
  const countryDeviceTotals = new Map<string, Map<RumDevice, number>>();
  const countryTotals = new Map<string, number>();
  let totalBeacons = 0;
  let unmappedBeacons = 0;
  const unmappedFamilies = new Map<string, number>();

  for (const row of rows) {
    totalBeacons += row.beacons;
    deviceTotals.set(row.deviceKey, (deviceTotals.get(row.deviceKey) ?? 0) + row.beacons);
    if (validCountryKeys.has(row.country)) {
      countryTotals.set(row.country, (countryTotals.get(row.country) ?? 0) + row.beacons);
      let perDevice = countryDeviceTotals.get(row.country);
      if (!perDevice) {
        perDevice = new Map();
        countryDeviceTotals.set(row.country, perDevice);
      }
      perDevice.set(row.deviceKey, (perDevice.get(row.deviceKey) ?? 0) + row.beacons);
    }
    if (!row.mappedAgent) {
      unmappedBeacons += row.beacons;
      const family = row.family.trim() || "(empty)";
      unmappedFamilies.set(family, (unmappedFamilies.get(family) ?? 0) + row.beacons);
    }
  }
  if (totalBeacons <= 0) fail(`no beacon counts for ${contract.date}`);

  const countries = [...countryTotals.entries()]
    .sort((left, right) => right[1] - left[1] || left[0].localeCompare(right[0]))
    .slice(0, RUM_TOP_COUNTRIES)
    .map(([country]) => country);
  const selectedCountries = new Set(countries);

  type DeviceSlices = Partial<Record<RumDevice, Record<string, Record<string, number>>>>;
  const rawShares = new Map<RumDevice, Record<string, Record<string, number>>>();
  for (const device of RUM_DEVICES) rawShares.set(device, {});
  const countryShares = new Map<string, DeviceSlices>();
  for (const country of countries) countryShares.set(country, {});

  for (const row of rows) {
    if (!row.mappedAgent || !row.mappedVersion) continue;
    if (deviceTotals.has(row.deviceKey)) {
      const agents = rawShares.get(row.deviceKey)!;
      const versions = (agents[row.mappedAgent] ??= {});
      versions[row.mappedVersion] = (versions[row.mappedVersion] ?? 0) + row.beacons;
    }
    if (selectedCountries.has(row.country)) {
      const slices = countryShares.get(row.country)!;
      const agents = (slices[row.deviceKey] ??= {});
      const versions = (agents[row.mappedAgent] ??= {});
      versions[row.mappedVersion] = (versions[row.mappedVersion] ?? 0) + row.beacons;
    }
  }

  function shareSlice(
    numerators: Record<string, Record<string, number>>,
    denominator: number,
  ): Record<string, Record<string, number>> {
    const shares: Record<string, Record<string, number>> = {};
    for (const [agent, versions] of Object.entries(numerators)) {
      for (const [version, beacons] of Object.entries(versions)) {
        const share = Math.round((beacons / denominator) * 100 * 1e5) / 1e5;
        if (share > 0) (shares[agent] ??= {})[version] = share;
      }
    }
    return sortedAgents(shares);
  }

  const regions: Snapshot["usage"]["regions"] = {};
  for (const [key, region] of Object.entries(caniuseUsage.regions)) {
    regions[key] = { devices: { ...region.devices } };
  }

  let deviceSliceCount = 0;
  const globalDevices = regions.global!.devices;
  for (const device of RUM_DEVICES) {
    const denominator = deviceTotals.get(device);
    if (denominator === undefined) continue;
    globalDevices[device] = shareSlice(rawShares.get(device)!, denominator);
    deviceSliceCount += 1;
  }

  for (const country of countries) {
    const region = regions[country]!;
    const perDevice = countryDeviceTotals.get(country)!;
    for (const device of RUM_DEVICES) {
      const denominator = perDevice.get(device);
      if (denominator === undefined) continue;
      const numerators = countryShares.get(country)![device] ?? {};
      region.devices[device] = shareSlice(numerators, denominator);
      deviceSliceCount += 1;
    }
  }

  const topUnmappedFamilies = [...unmappedFamilies.entries()]
    .sort((left, right) => right[1] - left[1] || left[0].localeCompare(right[0]))
    .slice(0, 10)
    .map(([family, beacons]) => ({
      family,
      sharePct: Math.round((beacons / totalBeacons) * 100 * 100) / 100,
    }));

  return {
    usage: { regions },
    stats: {
      rumDate: contract.date,
      rumCountryCount: countries.length,
      rumUnmappedSharePct: roundPct((unmappedBeacons / totalBeacons) * 100),
      deviceSliceCount,
    },
    topUnmappedFamilies,
  };
}
