import { readFileSync } from "node:fs";
import { join } from "node:path";

interface Manifest {
  key: string;
  contentHash: string;
}

// shortcut: the sync Worker intercepts this virtual host, so the container needs no R2 credentials.
const R2_GATEWAY = "http://shiptarget.r2";

const outDir = join(process.cwd(), "data", "out");
const manifest = JSON.parse(readFileSync(join(outDir, "manifest.json"), "utf8")) as Manifest;

const markerResponse = await fetch(`${R2_GATEWAY}/state/latest-content-hash`);
const liveHash = markerResponse.ok ? (await markerResponse.text()).trim() : "";
if (liveHash === manifest.contentHash) {
  console.log(`Snapshot content unchanged (${manifest.contentHash}); skipping upload.`);
  process.exit(0);
}

const put = await fetch(`${R2_GATEWAY}/${manifest.key}`, {
  method: "PUT",
  headers: { "content-type": "application/json" },
  body: readFileSync(join(outDir, manifest.key)),
});
if (!put.ok) throw new Error(`Snapshot upload failed: HTTP ${put.status} ${await put.text()}`);

const markerPut = await fetch(`${R2_GATEWAY}/state/latest-content-hash`, {
  method: "PUT",
  body: `${manifest.contentHash}\n`,
});
if (!markerPut.ok) {
  throw new Error(`Marker upload failed: HTTP ${markerPut.status} ${await markerPut.text()}`);
}
console.log(`Published ${manifest.key}`);
