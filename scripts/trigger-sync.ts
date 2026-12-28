import { spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { resolve } from "node:path";

interface SyncRunResult {
  trigger: string;
  startedAt: string;
  finishedAt: string;
  exitCode: number;
  stdout: string;
  stderr: string;
}

const syncUrl = (
  process.env.SYNC_TRIGGER_URL ?? "https://shiptarget-sync.graficos-net.workers.dev"
).replace(/\/+$/, "");

function sleep(ms: number): Promise<void> {
  return new Promise((resolveSleep) => setTimeout(resolveSleep, ms));
}

async function rotateSecret(token: string): Promise<void> {
  const syncDir = resolve(process.cwd(), "apps", "sync");
  const result = spawnSync("pnpm", ["exec", "wrangler", "secret", "put", "SYNC_TRIGGER_TOKEN"], {
    cwd: syncDir,
    input: token,
    encoding: "utf8",
    env: { ...process.env, WRANGLER_HIDE_BANNER: "true" },
  });
  if (result.status !== 0) {
    throw new Error(
      `Could not set SYNC_TRIGGER_TOKEN. Is wrangler logged in?\n${result.stderr || result.stdout || result.error}`,
    );
  }
}

async function main(): Promise<void> {
  const usageDate = process.env.RUM_USAGE_DATE?.trim();
  if (usageDate && !/^\d{4}-\d{2}-\d{2}$/.test(usageDate)) {
    throw new Error("RUM_USAGE_DATE must be YYYY-MM-DD");
  }
  const runUrl = usageDate
    ? `${syncUrl}/run?date=${encodeURIComponent(usageDate)}`
    : `${syncUrl}/run`;
  let token = process.env.SYNC_TRIGGER_TOKEN?.trim() ?? "";
  if (token) {
    console.log("Using SYNC_TRIGGER_TOKEN from the environment (secret not rotated).");
  } else {
    token = randomBytes(32).toString("hex");
    console.log(
      "SYNC_TRIGGER_TOKEN is not set; rotating the Worker secret with a fresh random value (not saved).",
    );
    await rotateSecret(token);
  }

  const deadline = Date.now() + 120_000;
  let response: Response | undefined;
  while (Date.now() < deadline) {
    try {
      response = await fetch(runUrl, {
        method: "POST",
        headers: { authorization: `Bearer ${token}` },
        signal: AbortSignal.timeout(10 * 60 * 1000),
      });
    } catch (error) {
      throw new Error(
        `Could not reach ${runUrl}: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
    if (response.status === 200) break;
    if (response.status === 401 || response.status === 404) {
      // Secret changes and new workers.dev routes take a few seconds to propagate.
      await response.text();
      await sleep(3000);
      continue;
    }
    const body = await response.text();
    let message = body;
    try {
      const parsed = JSON.parse(body) as { error?: string };
      if (parsed.error) message = parsed.error;
    } catch {
      // Keep raw body for non-JSON errors.
    }
    throw new Error(`POST /run failed with HTTP ${response.status}: ${message}`);
  }
  if (!response || response.status !== 200) {
    throw new Error("Timed out waiting for the rotated secret to propagate; try again.");
  }

  const result = (await response.json()) as SyncRunResult;
  console.log(
    `sync ${result.trigger}${usageDate ? ` date=${usageDate}` : ""} exit=${result.exitCode} (${result.startedAt} -> ${result.finishedAt})`,
  );
  const stdout = result.stdout.trim();
  const stderr = result.stderr.trim();
  if (result.exitCode === 0) {
    console.log(stdout);
    return;
  }
  console.error([stderr, stdout].filter(Boolean).join("\n"));
  process.exit(result.exitCode);
}

try {
  await main();
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
}
