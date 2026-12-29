import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createSnapshotEnvelope } from "@graficos/herald";
import { expect, test } from "vite-plus/test";
import { compileSnapshot } from "../src/compile.ts";
import {
  mapRumAgent,
  mergeRumUsage,
  parseRumUsage,
  RUM_AGENT_RULES,
  type RumUsageContract,
} from "../src/rum.ts";
import { SNAPSHOT_SCHEMA_VERSION, type Snapshot } from "../src/types.ts";

const CANIUSE_ONLY_USAGE: Snapshot["usage"] = {
  regions: {
    global: { devices: { all: { chrome: { "132": 60 }, safari: { "18.2": 40 } } } },
    US: { devices: { all: { chrome: { "132": 60 }, safari: { "18.2": 40 } } } },
    DE: { devices: { all: { chrome: { "132": 60 } } } },
    "alt-eu": { devices: { all: { chrome: { "132": 60 } } } },
  },
};

function fixtureContract(): RumUsageContract {
  return {
    source: "cloudflare-beacon",
    date: "2026-12-27",
    schemaVersion: "1.6",
    rows: [
      // US mobile: 1000 beacons, 100 unmapped (UC Browser)
      {
        country: "US",
        device: "Mobile",
        family: "Chrome Mobile",
        version: "132",
        os: "Android OS",
        osVersion: "15",
        beacons: 500,
      },
      {
        country: "US",
        device: "Mobile",
        family: "Mobile Safari",
        version: "18.2",
        os: "iOS",
        osVersion: "18.2",
        beacons: 300,
      },
      {
        country: "US",
        device: "Mobile",
        family: "Firefox Mobile",
        version: "132",
        os: "Android OS",
        osVersion: "15",
        beacons: 100,
      },
      {
        country: "US",
        device: "Mobile",
        family: "UC Browser",
        version: "13",
        os: "Android OS",
        osVersion: "13",
        beacons: 100,
      },
      // US desktop: 1000 beacons, 100 unmapped
      {
        country: "US",
        device: "Desktop",
        family: "Chrome",
        version: "132.0",
        os: "Windows",
        osVersion: "11",
        beacons: 600,
      },
      {
        country: "US",
        device: "Desktop",
        family: "Safari",
        version: "18.2",
        os: "macOS",
        osVersion: "15.2",
        beacons: 300,
      },
      {
        country: "US",
        device: "Desktop",
        family: "Unknown",
        version: "1",
        os: "Windows",
        osVersion: "11",
        beacons: 100,
      },
      // US tablet
      {
        country: "US",
        device: "Tablet",
        family: "Mobile Safari",
        version: "18.2",
        os: "iPadOS",
        osVersion: "18.2",
        beacons: 50,
      },
      // DE mobile: Chrome iOS maps through osVersion; Samsung Internet maps to samsung
      {
        country: "DE",
        device: "Mobile",
        family: "Chrome Mobile",
        version: "132",
        os: "Android OS",
        osVersion: "15",
        beacons: 200,
      },
      {
        country: "DE",
        device: "Mobile",
        family: "Chrome Mobile iOS",
        version: "132",
        os: "iOS",
        osVersion: "17.4",
        beacons: 100,
      },
      {
        country: "DE",
        device: "Mobile",
        family: "Samsung Internet",
        version: "27.0",
        os: "Android OS",
        osVersion: "15",
        beacons: 100,
      },
      // ZZ is not a caniuse region: excluded from country slices, included in global
      {
        country: "ZZ",
        device: "Desktop",
        family: "Chrome",
        version: "132",
        os: "Linux",
        osVersion: "6",
        beacons: 400,
      },
    ],
  };
}

test("maps known RUM user-agent families and leaves unlisted combinations unattributed", () => {
  expect(
    mapRumAgent({
      device: "Mobile",
      family: "Chrome Mobile",
      version: "132",
      os: "Android OS",
      osVersion: "15",
    }),
  ).toEqual({ agent: "and_chr", version: "132" });
  expect(
    mapRumAgent({
      device: "Desktop",
      family: "Chrome",
      version: "132.0",
      os: "Windows",
      osVersion: "11",
    }),
  ).toEqual({ agent: "chrome", version: "132" });
  expect(
    mapRumAgent({
      device: "Mobile",
      family: "Chrome Mobile iOS",
      version: "132",
      os: "iOS",
      osVersion: "17.4",
    }),
  ).toEqual({ agent: "ios_saf", version: "17.4" });
  expect(
    mapRumAgent({
      device: "Tablet",
      family: "Mobile Safari",
      version: "18.2",
      os: "iPadOS",
      osVersion: "18.2",
    }),
  ).toEqual({ agent: "ios_saf", version: "18.2" });
  expect(
    mapRumAgent({
      device: "Mobile",
      family: "Chrome Mobile",
      version: "132",
      os: "iOS",
      osVersion: "18.2",
    }),
  ).toEqual({ agent: "ios_saf", version: "18.2" });
  expect(
    mapRumAgent({
      device: "Mobile",
      family: "Chrome Mobile Webview",
      version: "132",
      os: "Android OS",
      osVersion: "15",
    }),
  ).toEqual({ agent: "android", version: "132" });
  expect(
    mapRumAgent({
      device: "Mobile",
      family: "Mobile Safari Webview",
      version: "18.2",
      os: "iOS",
      osVersion: "18.2",
    }),
  ).toEqual({ agent: "ios_saf", version: "18.2" });
  expect(
    mapRumAgent({
      device: "Desktop",
      family: "Safari",
      version: "18.2",
      os: "macOS",
      osVersion: "15.2",
    }),
  ).toEqual({ agent: "safari", version: "18.2" });
  expect(
    mapRumAgent({
      device: "Mobile",
      family: "Firefox Mobile",
      version: "132",
      os: "Android OS",
      osVersion: "15",
    }),
  ).toEqual({ agent: "and_ff", version: "132" });
  expect(
    mapRumAgent({
      device: "Desktop",
      family: "Edge",
      version: "132",
      os: "Windows",
      osVersion: "11",
    }),
  ).toEqual({ agent: "edge", version: "132" });
  expect(
    mapRumAgent({
      device: "Mobile",
      family: "Samsung Internet",
      version: "27.0",
      os: "Android OS",
      osVersion: "15",
    }),
  ).toEqual({ agent: "samsung", version: "27" });
  expect(
    mapRumAgent({
      device: "Desktop",
      family: "Opera",
      version: "120",
      os: "macOS",
      osVersion: "15",
    }),
  ).toEqual({ agent: "opera", version: "120" });
  expect(
    mapRumAgent({
      device: "Mobile",
      family: "Opera Mobile",
      version: "84",
      os: "Android OS",
      osVersion: "15",
    }),
  ).toEqual({ agent: "op_mob", version: "84" });
  expect(
    mapRumAgent({
      device: "Mobile",
      family: "Android WebView",
      version: "132",
      os: "Android OS",
      osVersion: "15",
    }),
  ).toEqual({ agent: "android", version: "132" });
  expect(
    mapRumAgent({
      device: "Mobile",
      family: "Chrome Mobile iOS",
      version: "132",
      os: "iOS",
      osVersion: "",
    }),
  ).toBeNull();
  expect(
    mapRumAgent({
      device: "Mobile",
      family: "UC Browser",
      version: "13",
      os: "Android OS",
      osVersion: "13",
    }),
  ).toBeNull();
  expect(
    mapRumAgent({
      device: "Mobile",
      family: "Edge Mobile",
      version: "132",
      os: "Android OS",
      osVersion: "15",
    }),
  ).toBeNull();
  expect(RUM_AGENT_RULES.length).toBeGreaterThan(10);
});

test("mergeRumUsage builds separate RUM slices without mixing caniuse values", () => {
  const before = structuredClone(CANIUSE_ONLY_USAGE);
  const result = mergeRumUsage(CANIUSE_ONLY_USAGE, fixtureContract());
  const { regions } = result.usage;

  // caniuse all slices are untouched; alt-eu gets no RUM slices
  expect(regions.global!.devices.all).toEqual(before.regions.global!.devices.all);
  expect(regions.US!.devices.all).toEqual(before.regions.US!.devices.all);
  expect(regions.DE!.devices.all).toEqual(before.regions.DE!.devices.all);
  expect(Object.keys(regions["alt-eu"]!.devices)).toEqual(["all"]);
  expect(regions.ZZ).toBeUndefined();

  // US mobile: mapped share is 90%, UC Browser stays unattributed in the denominator
  expect(regions.US!.devices.mobile).toEqual({
    and_chr: { "132": 50 },
    and_ff: { "132": 10 },
    ios_saf: { "18.2": 30 },
  });
  expect(regions.US!.devices.desktop).toEqual({
    chrome: { "132": 60 },
    safari: { "18.2": 30 },
  });
  expect(regions.US!.devices.tablet).toEqual({ ios_saf: { "18.2": 100 } });

  // DE: Chrome iOS maps to ios_saf 17.4 via osVersion; Samsung Internet -> samsung
  expect(regions.DE!.devices.mobile).toEqual({
    and_chr: { "132": 50 },
    ios_saf: { "17.4": 25 },
    samsung: { "27": 25 },
  });

  // global includes ZZ in denominators/numerators
  expect(regions.global!.devices.mobile).toEqual({
    and_chr: { "132": 50 },
    and_ff: { "132": 7.14286 },
    ios_saf: { "17.4": 7.14286, "18.2": 21.42857 },
    samsung: { "27": 7.14286 },
  });
  expect(regions.global!.devices.desktop).toEqual({
    chrome: { "132": 71.42857 },
    safari: { "18.2": 21.42857 },
  });
  expect(regions.global!.devices.tablet).toEqual({ ios_saf: { "18.2": 100 } });

  expect(result.stats).toEqual({
    rumDate: "2026-12-27",
    rumCountryCount: 2,
    rumUnmappedSharePct: 7.02,
    deviceSliceCount: 7,
  });
  expect(result.topUnmappedFamilies.map((entry) => entry.family).sort()).toEqual([
    "UC Browser",
    "Unknown",
  ]);
  expect(CANIUSE_ONLY_USAGE).toEqual(before);
});

test("mergeRumUsage caps country slices at the top 50 and excludes countries without a caniuse key", () => {
  const regions: Snapshot["usage"]["regions"] = {
    global: { devices: { all: { chrome: { "132": 100 } } } },
  };
  const rows: RumUsageContract["rows"] = [];
  for (let index = 0; index < 51; index++) {
    const country = `R${String(index + 1).padStart(2, "0")}`;
    regions[country] = { devices: { all: { chrome: { "132": 100 } } } };
    rows.push({
      country,
      device: "Desktop",
      family: "Chrome",
      version: "132",
      os: "Windows",
      osVersion: "11",
      beacons: 1000 - index,
    });
  }
  const usage: Snapshot["usage"] = { regions };
  const result = mergeRumUsage(usage, {
    source: "cloudflare-beacon",
    date: "2026-12-27",
    schemaVersion: "1.6",
    rows,
  });
  expect(result.stats.rumCountryCount).toBe(50);
  expect(result.stats.deviceSliceCount).toBe(51);
  expect(result.usage.regions.R01!.devices.desktop).toEqual({ chrome: { "132": 100 } });
  expect(result.usage.regions.R50!.devices.desktop).toEqual({ chrome: { "132": 100 } });
  expect(result.usage.regions.R51!.devices.desktop).toBeUndefined();
});

test("parseRumUsage rejects malformed contracts and accepts integer-string beacons", () => {
  const valid = fixtureContract();
  expect(parseRumUsage(valid).rows).toHaveLength(valid.rows.length);
  expect(() => parseRumUsage({ ...valid, source: "other" })).toThrow(/unsupported source/);
  expect(() => parseRumUsage({ ...valid, date: "2026-02-30" })).toThrow(/date must be/);
  expect(() => parseRumUsage({ ...valid, rows: [] })).toThrow(/no rows/);
  expect(() =>
    parseRumUsage({
      ...valid,
      rows: [{ ...valid.rows[0]!, device: "TV" }],
    }),
  ).toThrow(/device unsupported/);
  expect(() =>
    parseRumUsage({
      ...valid,
      rows: [{ ...valid.rows[0]!, beacons: "not-a-number" }],
    }),
  ).toThrow(/positive integer/);
  const strings = parseRumUsage({
    ...valid,
    rows: [{ ...valid.rows[0]!, beacons: "500" }],
  });
  expect(strings.rows[0]!.beacons).toBe(500);
});

test("compileSnapshot keeps the caniuse-only snapshot byte-identical when no RUM file is configured", async () => {
  const snapshot = compileSnapshot({});
  expect(snapshot.sources.some((source) => source.id === "rum-archive")).toBe(false);
  expect(snapshot.stats.rumDate).toBeUndefined();
  expect(snapshot.stats.deviceSliceCount).toBeUndefined();
  const envelope = await createSnapshotEnvelope(snapshot, {
    schemaVersion: SNAPSHOT_SCHEMA_VERSION,
    publishedAt: "2026-12-27T17:32:11.989Z",
  });
  expect(envelope.contentHash).toBe(
    "63e5023993536990a0f9fd88ddf0660fe6b86e00d46284083b10d7b2daf14a17",
  );
});

test("compileSnapshot compiles a deterministic hybrid snapshot with licence metadata and stats", async () => {
  const dir = mkdtempSync(join(tmpdir(), "shiptarget-rum-"));
  const file = join(dir, "usage-2026-12-27.json");
  try {
    writeFileSync(file, JSON.stringify(fixtureContract()), "utf8");
    const first = compileSnapshot({ rumUsageFile: file });
    const second = compileSnapshot({ rumUsageFile: file });
    expect(JSON.stringify(first)).toBe(JSON.stringify(second));
    expect(JSON.stringify(first).length).toBeLessThan(5_000_000);

    const caniuse = first.sources.find((source) => source.id === "caniuse-lite")!;
    expect(caniuse).toMatchObject({
      license: "CC-BY-4.0",
      usageLicense: "CC-BY-SA-4.0",
      usageLicenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
    });
    expect(caniuse.usageAttribution).toContain(
      "Statcounter Global Stats (https://gs.statcounter.com/)",
    );
    expect(caniuse.usageAttribution).toContain("caniuse.com (https://caniuse.com/)");
    expect(caniuse.usageAttribution).toContain("RUM Archive (https://rumarchive.com/)");
    expect(caniuse.usageAttribution).toContain("Cloudflare RUM / Cloudflare BEACON");
    expect(caniuse.usageLicenseNotes).toContain("CC-BY-SA-3.0");
    expect(caniuse.usageLicenseNotes).toContain("CC-BY-SA-4.0");
    expect(caniuse.notes).toContain("CC-BY-SA-4.0");

    const rum = first.sources.find((source) => source.id === "rum-archive")!;
    expect(rum).toMatchObject({
      name: "RUM Archive (Cloudflare BEACON)",
      version: "2026-12-27",
      url: "https://rumarchive.com/",
      license: "CC-BY-SA-4.0",
      licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
    });
    expect(rum.attribution).toContain("RUM Archive (https://rumarchive.com/)");
    expect(rum.attribution).toContain("Cloudflare RUM / Cloudflare BEACON");
    expect(rum.notes).toContain("schema 1.6");
    expect(rum.notes).toContain("top 50 countries");
    expect(rum.notes).toContain("CC-BY-SA-4.0");

    expect(first.stats).toMatchObject({
      rumDate: "2026-12-27",
      rumCountryCount: 2,
      rumUnmappedSharePct: 7.02,
      deviceSliceCount: 7,
    });
    const base = compileSnapshot({});
    expect(first.usage.regions.global!.devices.mobile!.and_chr?.["132"]).toBe(50);
    expect(first.usage.regions.US!.devices.mobile!.ios_saf?.["18.2"]).toBe(30);
    expect(first.usage.regions.global!.devices.all).toEqual(base.usage.regions.global!.devices.all);
    expect(first.usage.regions.US!.devices.all).toEqual(base.usage.regions.US!.devices.all);
    expect(first.usage.regions["alt-eu"]!.devices.mobile).toBeUndefined();

    const envelope = await createSnapshotEnvelope(first, {
      schemaVersion: SNAPSHOT_SCHEMA_VERSION,
      publishedAt: "2026-12-28T12:00:00.000Z",
    });
    expect(envelope.contentHash).toMatch(/^[0-9a-f]{64}$/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
