import { DurableObject, WorkerEntrypoint } from "cloudflare:workers";
import { MARKER_KEY, R2_VIRTUAL_HOST, allowedR2Key } from "./r2-paths.ts";
import { pruneSnapshots, type RetentionResult } from "./retention.ts";

export interface Env {
  SNAPSHOTS: R2Bucket;
  SYNC_CONTAINER: DurableObjectNamespace<SyncContainer>;
  SYNC_TRIGGER_TOKEN?: string;
  SYNC_REPO_URL?: string;
  SYNC_BRANCH?: string;
  GCP_SERVICE_ACCOUNT_JSON?: string;
  GCP_PROJECT_ID?: string;
  RUM_USAGE_DATE?: string;
}

export interface SyncRunResult {
  trigger: string;
  startedAt: string;
  finishedAt: string;
  exitCode: number;
  stdout: string;
  stderr: string;
  retention?: RetentionResult;
}

const SYNC_SCRIPT = `
set -eu
export DEBIAN_FRONTEND=noninteractive
apt-get update -qq
apt-get install -y -qq --no-install-recommends git ca-certificates
npm install --global pnpm@12.31.0 --silent
mkdir -p /workspace
rm -rf /workspace/shiptarget
git clone --depth 1 --branch "$SYNC_BRANCH" "$SYNC_REPO_URL" /workspace/shiptarget
cd /workspace/shiptarget
pnpm install --frozen-lockfile --prod
if [ -n "$GCP_SERVICE_ACCOUNT_JSON" ] && [ -n "$GCP_PROJECT_ID" ]; then
  RUM_DATE="\${RUM_USAGE_DATE:-$(date -u -d 'yesterday' +%F)}"
  echo "Fetching RUM Archive usage for $RUM_DATE"
  RUM_USAGE_DATE="$RUM_DATE" node scripts/fetch-rum-usage.ts
  RUM_USAGE_FILE="data/rum/usage-$RUM_DATE.json" node scripts/sync-data.ts
else
  echo "RUM Archive not configured; compiling caniuse-only snapshot"
  node scripts/sync-data.ts
fi
node apps/sync/scripts/upload-snapshot.ts
`.trim();

function clip(value: string): string {
  return value.length > 12_000 ? `…[truncated]\n${value.slice(-12_000)}` : value;
}

/** R2 binding gateway for the container. Credentials stay in the Worker. */
export class R2Gateway extends WorkerEntrypoint<Env> {
  async fetch(request: Request): Promise<Response> {
    const key = allowedR2Key(new URL(request.url).pathname);
    if (!key) return new Response("Not found", { status: 404 });
    if (request.method === "GET") {
      const object = await this.env.SNAPSHOTS.get(key);
      if (!object) return new Response("Not found", { status: 404 });
      return new Response(object.body, {
        headers: { "content-type": "text/plain; charset=utf-8" },
      });
    }
    if (request.method === "PUT") {
      const body = key === MARKER_KEY ? await request.text() : await request.arrayBuffer();
      await this.env.SNAPSHOTS.put(key, body, {
        httpMetadata: {
          contentType: key === MARKER_KEY ? "text/plain; charset=utf-8" : "application/json",
        },
      });
      return new Response("ok");
    }
    return new Response("Method not allowed", { status: 405, headers: { allow: "GET, PUT" } });
  }
}

export class SyncContainer extends DurableObject<Env> {
  private currentRun: Promise<SyncRunResult> | undefined;

  run(trigger: string, usageDate?: string): Promise<SyncRunResult> {
    this.currentRun ??= this.runOnce(trigger, usageDate).finally(() => {
      this.currentRun = undefined;
    });
    return this.currentRun;
  }

  private async runOnce(trigger: string, usageDate?: string): Promise<SyncRunResult> {
    const container = this.ctx.container;
    if (!container) throw new Error("SyncContainer has no container configured");
    const startedAt = new Date().toISOString();
    try {
      if (container.running) await container.destroy();
      // @cloudflare/workers-types does not infer loopback exports, so name the entrypoint here.
      const exports = this.ctx.exports as unknown as { R2Gateway: Fetcher };
      await container.interceptOutboundHttp(R2_VIRTUAL_HOST, exports.R2Gateway);
      container.start({
        image: "cloudflare/debian-trixie",
        entrypoint: ["sleep", "infinity"],
        instance: "basic",
        enableInternet: true,
      });
      const process = await container.exec(["sh", "-c", SYNC_SCRIPT], {
        cwd: "/",
        env: {
          SYNC_REPO_URL: this.env.SYNC_REPO_URL ?? "https://github.com/graficos/shiptarget.git",
          SYNC_BRANCH: this.env.SYNC_BRANCH ?? "main",
          GCP_SERVICE_ACCOUNT_JSON: this.env.GCP_SERVICE_ACCOUNT_JSON ?? "",
          GCP_PROJECT_ID: this.env.GCP_PROJECT_ID ?? "",
          RUM_USAGE_DATE: usageDate ?? this.env.RUM_USAGE_DATE ?? "",
        },
        signal: AbortSignal.timeout(10 * 60 * 1000),
      });
      const output = await process.output();
      const decoder = new TextDecoder();
      const stdout = clip(decoder.decode(output.stdout));
      const stderr = clip(decoder.decode(output.stderr));
      const result: SyncRunResult = {
        trigger,
        startedAt,
        finishedAt: new Date().toISOString(),
        exitCode: output.exitCode,
        stdout,
        stderr,
      };
      if (output.exitCode !== 0) {
        const details = [stderr.trim(), stdout.trim()].filter(Boolean).join("\n");
        throw new Error(`Sync command failed with exit code ${output.exitCode}:\n${details}`);
      }
      try {
        result.retention = await pruneSnapshots(this.env.SNAPSHOTS);
      } catch (error) {
        // Old snapshots are housekeeping; a prune failure must not fail an uploaded sync.
        console.error(
          `snapshot retention failed: ${error instanceof Error ? error.message : String(error)}`,
        );
      }
      return result;
    } finally {
      try {
        await container.destroy();
      } catch {
        // Best effort: the instance also stops when this Durable Object becomes inactive.
      }
    }
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === "/health") {
      return Response.json({ ok: true, service: "shiptarget-sync" });
    }
    if (url.pathname === "/run") {
      if (request.method !== "POST") {
        return new Response("Method not allowed", {
          status: 405,
          headers: { allow: "POST" },
        });
      }
      const token = (request.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
      if (!env.SYNC_TRIGGER_TOKEN || token !== env.SYNC_TRIGGER_TOKEN) {
        return new Response("Unauthorized", { status: 401 });
      }
      const date = url.searchParams.get("date")?.trim();
      if (date && !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        return Response.json({ error: "date must be YYYY-MM-DD" }, { status: 400 });
      }
      try {
        const result = await env.SYNC_CONTAINER.getByName("daily").run("manual", date || undefined);
        return Response.json(result);
      } catch (error) {
        return Response.json(
          { error: error instanceof Error ? error.message : String(error) },
          { status: 500 },
        );
      }
    }
    return new Response("shiptarget-sync", { status: 200 });
  },
  async scheduled(controller, env): Promise<void> {
    try {
      const result = await env.SYNC_CONTAINER.getByName("daily").run(`cron:${controller.cron}`);
      console.log(
        `sync run ${result.trigger} exit=${result.exitCode} retention_deleted=${result.retention?.deleted ?? 0} at ${result.finishedAt}\n${result.stdout.slice(-2000)}`,
      );
    } catch (error) {
      console.error(
        `sync run cron:${controller.cron} failed: ${error instanceof Error ? error.message : String(error)}`,
      );
      throw error;
    }
  },
} satisfies ExportedHandler<Env>;
