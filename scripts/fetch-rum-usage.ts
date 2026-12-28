import { sign } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, relative, resolve } from "node:path";

const BIGQUERY_TABLE = "cf-open-web-performance.rumarchive.rumarchive_page_loads";
const BIGQUERY_SCOPE = "https://www.googleapis.com/auth/bigquery";
const DEFAULT_MAX_BYTES_BILLED = 20 * 1024 * 1024 * 1024; // 20 GiB, well inside the 1 TiB/month Sandbox free tier

interface ServiceAccount {
  client_email: string;
  private_key: string;
  token_uri?: string;
}

interface QueryField {
  name: string;
}

interface QueryRow {
  f?: Array<{ v?: string | null }>;
}

interface QueryResponse {
  jobComplete?: boolean;
  jobReference?: { jobId?: string; location?: string };
  schema?: { fields?: QueryField[] };
  rows?: QueryRow[];
  pageToken?: string;
  totalBytesProcessed?: string;
  totalBytesBilled?: string;
  cacheHit?: boolean;
  errors?: Array<{ message?: string }>;
}

interface RumContractRow {
  country: string;
  device: string;
  family: string;
  version: string;
  os: string;
  osVersion: string;
  beacons: number;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolveSleep) => setTimeout(resolveSleep, ms));
}

function fail(message: string): never {
  throw new Error(message);
}

function parseArgs(argv: string[]): Map<string, string> {
  const options = new Map<string, string>();
  for (let index = 0; index < argv.length; index++) {
    const arg = argv[index]!;
    if (!arg.startsWith("--")) fail(`Unexpected argument: ${arg}`);
    const name = arg.slice(2);
    if (name === "help") {
      options.set("help", "1");
      continue;
    }
    if (!["date", "out", "max-bytes-billed", "print-query"].includes(name)) {
      fail(`Unknown option: --${name}`);
    }
    if (name === "print-query") {
      options.set("print-query", "1");
      continue;
    }
    const value = argv[index + 1];
    if (value === undefined || value.startsWith("--")) fail(`Missing value for --${name}`);
    options.set(name, value);
    index += 1;
  }
  return options;
}

function helpText(): string {
  return `Fetch aggregated RUM Archive (Cloudflare BEACON) usage from BigQuery and write the contract file.

Usage:
  node scripts/fetch-rum-usage.ts [options]

Options:
  --date YYYY-MM-DD          UTC day to fetch (default: yesterday UTC; env RUM_USAGE_DATE)
  --out PATH                 Output contract path (default: data/rum/usage-<date>.json)
  --max-bytes-billed BYTES   BigQuery maximumBytesBilled guard (default: 20 GiB; env RUM_MAX_BYTES_BILLED)
  --print-query              Print the BigQuery SQL and exit (no credentials needed)
  --help                     Show this help

Required env for fetching:
  GCP_SERVICE_ACCOUNT_JSON  Service account key JSON (keep in Worker secret or env, never in the repo)
  GCP_PROJECT_ID             Google Cloud project ID with the BigQuery API enabled and no billing account
Optional env:
  GCP_BQ_LOCATION            BigQuery location (default: US)

The output contract is aggregated counts only, with no user data.`;
}

function yesterdayUtc(now = new Date()): string {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - 1))
    .toISOString()
    .slice(0, 10);
}

function assertDate(date: string): string {
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
    new Date(`${date}T00:00:00Z`).toISOString().slice(0, 10) !== date
  ) {
    fail(`date must be a valid YYYY-MM-DD date, got: ${date}`);
  }
  return date;
}

function buildRumQuery(date: string): string {
  return `SELECT
  COUNTRY AS country,
  DEVICETYPE AS device,
  USERAGENTFAMILY AS family,
  USERAGENTVERSION AS version,
  OS AS os,
  OSVERSION AS osVersion,
  SUM(BEACONS) AS beacons
FROM \`${BIGQUERY_TABLE}\`
WHERE DATE = DATE '${date}'
  AND DEVICETYPE IN ('Mobile', 'Desktop', 'Tablet')
GROUP BY COUNTRY, DEVICETYPE, USERAGENTFAMILY, USERAGENTVERSION, OS, OSVERSION`;
}

function parseServiceAccount(raw: string): ServiceAccount {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    fail("GCP_SERVICE_ACCOUNT_JSON is not valid JSON");
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    fail("GCP_SERVICE_ACCOUNT_JSON must be a service account JSON object");
  }
  const account = parsed as Record<string, unknown>;
  if (typeof account.client_email !== "string" || account.client_email.trim() === "") {
    fail("GCP_SERVICE_ACCOUNT_JSON has no client_email");
  }
  if (typeof account.private_key !== "string" || account.private_key.trim() === "") {
    fail("GCP_SERVICE_ACCOUNT_JSON has no private_key");
  }
  return {
    client_email: account.client_email,
    private_key: account.private_key,
    ...(typeof account.token_uri === "string" ? { token_uri: account.token_uri } : {}),
  };
}

function base64url(value: string | Buffer): string {
  return Buffer.from(value).toString("base64url");
}

async function accessToken(account: ServiceAccount): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  const tokenUri = account.token_uri ?? "https://oauth2.googleapis.com/token";
  const header = base64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claim = base64url(
    JSON.stringify({
      iss: account.client_email,
      scope: BIGQUERY_SCOPE,
      aud: tokenUri,
      iat: now,
      exp: now + 3600,
    }),
  );
  const unsigned = `${header}.${claim}`;
  let signature: string;
  try {
    signature = sign("RSA-SHA256", Buffer.from(unsigned), account.private_key).toString(
      "base64url",
    );
  } catch {
    fail("Could not sign the Google OAuth JWT with the service account private_key");
  }
  const body = new URLSearchParams({
    grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
    assertion: `${unsigned}.${signature}`,
  });
  const response = await fetch(tokenUri, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body,
  });
  const text = await response.text();
  let payload: Record<string, unknown> = {};
  try {
    payload = JSON.parse(text) as Record<string, unknown>;
  } catch {
    // Handled below; never echo the response body because it may contain credentials.
  }
  if (!response.ok || typeof payload.access_token !== "string") {
    const reason =
      typeof payload.error_description === "string"
        ? payload.error_description
        : typeof payload.error === "string"
          ? payload.error
          : `HTTP ${response.status}`;
    fail(`Google OAuth token request failed: ${reason}`);
  }
  return payload.access_token;
}

async function bigQueryRequest<T>(token: string, url: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  headers.set("authorization", `Bearer ${token}`);
  if (!headers.has("content-type")) headers.set("content-type", "application/json");
  const response = await fetch(url, { ...init, headers });
  const text = await response.text();
  let payload: unknown;
  try {
    payload = JSON.parse(text);
  } catch {
    fail(`BigQuery returned non-JSON HTTP ${response.status}`);
  }
  const data = payload as QueryResponse & { error?: { message?: string } };
  if (!response.ok) {
    const reason = data.error?.message ?? data.errors?.[0]?.message ?? `HTTP ${response.status}`;
    fail(`BigQuery request failed: ${reason}`);
  }
  if (data.errors && data.errors.length > 0) {
    fail(`BigQuery query failed: ${data.errors[0]?.message ?? "unknown error"}`);
  }
  return data as T;
}

async function fetchRumRows(
  token: string,
  projectId: string,
  date: string,
  maxBytesBilled: number,
  location: string,
): Promise<{
  rows: RumContractRow[];
  totalBytesProcessed?: string;
  totalBytesBilled?: string;
  cacheHit?: boolean;
}> {
  const baseUrl = `https://bigquery.googleapis.com/bigquery/v2/projects/${encodeURIComponent(projectId)}/queries`;
  const initial = await bigQueryRequest<QueryResponse>(token, baseUrl, {
    method: "POST",
    body: JSON.stringify({
      query: buildRumQuery(date),
      useLegacySql: false,
      maximumBytesBilled: String(maxBytesBilled),
      location,
      timeoutMs: 30_000,
    }),
  });

  let schema = initial.schema;
  let page: QueryResponse | undefined = initial;
  const rawRows: QueryRow[] = [];
  const seenPageTokens = new Set<string>();
  for (let guard = 0; page && guard < 10_000; guard++) {
    if (!schema && page.schema) schema = page.schema;
    if (page.rows?.length) rawRows.push(...page.rows);
    if (page.jobComplete === false) {
      const jobId = page.jobReference?.jobId ?? initial.jobReference?.jobId;
      if (!jobId) fail("BigQuery query is incomplete but returned no job id");
      await sleep(1000);
      const url = new URL(`${baseUrl}/${encodeURIComponent(jobId)}`);
      const pageLocation =
        page.jobReference?.location ?? initial.jobReference?.location ?? location;
      if (pageLocation) url.searchParams.set("location", pageLocation);
      if (page.pageToken) url.searchParams.set("pageToken", page.pageToken);
      page = await bigQueryRequest<QueryResponse>(token, url.toString());
      continue;
    }
    if (page.pageToken) {
      if (seenPageTokens.has(page.pageToken)) fail("BigQuery pagination did not advance");
      seenPageTokens.add(page.pageToken);
      const jobId = page.jobReference?.jobId ?? initial.jobReference?.jobId;
      if (!jobId) fail("BigQuery returned a page token but no job id");
      const url = new URL(`${baseUrl}/${encodeURIComponent(jobId)}`);
      const pageLocation =
        page.jobReference?.location ?? initial.jobReference?.location ?? location;
      if (pageLocation) url.searchParams.set("location", pageLocation);
      url.searchParams.set("pageToken", page.pageToken);
      page = await bigQueryRequest<QueryResponse>(token, url.toString());
      continue;
    }
    page = undefined;
  }
  if (page) fail("BigQuery pagination limit reached");

  const fields = schema?.fields?.map((field) => field.name.toLowerCase()) ?? [];
  const required = ["country", "device", "family", "version", "os", "osversion", "beacons"];
  const indexes = new Map(required.map((name) => [name, fields.indexOf(name)]));
  for (const [name, index] of indexes) {
    if (index === -1) fail(`BigQuery result is missing column ${name}`);
  }
  const rows = rawRows.map((row, index): RumContractRow => {
    const get = (name: string): string => {
      const value = row.f?.[indexes.get(name)!]?.v;
      return value === null || value === undefined ? "" : String(value);
    };
    const beacons = Number(get("beacons"));
    if (!Number.isSafeInteger(beacons) || beacons <= 0) {
      fail(`BigQuery returned invalid BEACONS at row ${index}`);
    }
    return {
      country: get("country").trim().toUpperCase(),
      device: get("device").trim(),
      family: get("family").trim(),
      version: get("version").trim(),
      os: get("os").trim(),
      osVersion: get("osversion").trim(),
      beacons,
    };
  });
  if (rows.length === 0) {
    fail(
      `No RUM Archive rows for ${date}. RUM Archive publishes prior-day data daily (often around 12:00 UTC); check the date or try again later.`,
    );
  }
  return {
    rows,
    ...(initial.totalBytesProcessed !== undefined
      ? { totalBytesProcessed: initial.totalBytesProcessed }
      : {}),
    ...(initial.totalBytesBilled !== undefined
      ? { totalBytesBilled: initial.totalBytesBilled }
      : {}),
    ...(initial.cacheHit === true ? { cacheHit: true } : {}),
  };
}

async function main(): Promise<void> {
  const options = parseArgs(process.argv.slice(2));
  if (options.has("help")) {
    console.log(helpText());
    return;
  }
  const date = assertDate(
    options.get("date") ?? process.env.RUM_USAGE_DATE?.trim() ?? yesterdayUtc(),
  );
  const query = buildRumQuery(date);
  if (options.has("print-query")) {
    console.log(query);
    return;
  }

  const serviceAccountRaw = process.env.GCP_SERVICE_ACCOUNT_JSON?.trim();
  if (!serviceAccountRaw) fail("GCP_SERVICE_ACCOUNT_JSON is not set");
  const projectId = process.env.GCP_PROJECT_ID?.trim();
  if (!projectId) fail("GCP_PROJECT_ID is not set");
  const location = process.env.GCP_BQ_LOCATION?.trim() || "US";
  const rawMaxBytes = optionOrEnv(options.get("max-bytes-billed"), "RUM_MAX_BYTES_BILLED");
  const maxBytesBilled = rawMaxBytes ? Number(rawMaxBytes) : DEFAULT_MAX_BYTES_BILLED;
  if (!Number.isSafeInteger(maxBytesBilled) || maxBytesBilled <= 0) {
    fail("max bytes billed must be a positive integer number of bytes");
  }
  const outPath = resolve(process.cwd(), options.get("out") ?? `data/rum/usage-${date}.json`);

  const account = parseServiceAccount(serviceAccountRaw);
  const token = await accessToken(account);
  const result = await fetchRumRows(token, projectId, date, maxBytesBilled, location);
  const totalBeacons = result.rows.reduce((sum, row) => sum + row.beacons, 0);
  const byDevice = new Map<string, number>();
  const byFamily = new Map<string, number>();
  const byCombination = new Map<string, number>();
  for (const row of result.rows) {
    byDevice.set(row.device, (byDevice.get(row.device) ?? 0) + row.beacons);
    const family = row.family || "(empty)";
    byFamily.set(family, (byFamily.get(family) ?? 0) + row.beacons);
    const combination = `${family} / ${row.os || "(empty)"} / ${row.device}`;
    byCombination.set(combination, (byCombination.get(combination) ?? 0) + row.beacons);
  }
  const topFamilies = [...byFamily.entries()]
    .sort((left, right) => right[1] - left[1] || left[0].localeCompare(right[0]))
    .slice(0, 15)
    .map(([family, beacons]) => `${family}=${((beacons / totalBeacons) * 100).toFixed(2)}%`)
    .join(", ");
  const devices = [...byDevice.entries()]
    .sort((left, right) => right[1] - left[1])
    .map(([device, beacons]) => `${device}=${((beacons / totalBeacons) * 100).toFixed(2)}%`)
    .join(", ");
  const topCombinations = [...byCombination.entries()]
    .sort((left, right) => right[1] - left[1] || left[0].localeCompare(right[0]))
    .slice(0, 25)
    .map(
      ([combination, beacons]) => `${combination}=${((beacons / totalBeacons) * 100).toFixed(2)}%`,
    )
    .join(", ");

  const contract = {
    source: "cloudflare-beacon",
    date,
    schemaVersion: "1.6",
    rows: result.rows,
  };
  mkdirSync(dirname(outPath), { recursive: true });
  writeFileSync(outPath, `${JSON.stringify(contract)}\n`, "utf8");

  console.log(
    `rum fetch: date=${date} rows=${result.rows.length} beacons=${totalBeacons} cacheHit=${result.cacheHit ?? false}`,
  );
  console.log(`rum fetch: devices ${devices}`);
  console.log(`rum fetch: top families ${topFamilies}`);
  console.log(`rum fetch: top family/os/device ${topCombinations}`);
  console.log(
    `rum fetch: bytesProcessed=${result.totalBytesProcessed ?? "unknown"} bytesBilled=${result.totalBytesBilled ?? "unknown"} maxBytesBilled=${maxBytesBilled}`,
  );
  console.log(`rum fetch: wrote ${relative(process.cwd(), outPath)}`);
}

function optionOrEnv(cliValue: string | undefined, envName: string): string | undefined {
  return cliValue ?? process.env[envName]?.trim();
}

try {
  await main();
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
}
