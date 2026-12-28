const WEEK_MS = 7 * 24 * 60 * 60 * 1000;
const SNAPSHOT_PREFIX = "snapshots/";
const SNAPSHOT_KEY =
  /^snapshots\/v\d+\/(\d{4})(\d{2})(\d{2})-(\d{2})(\d{2})(\d{2})(\d{3})Z-[0-9a-f]{64}\.json$/;
const DELETE_BATCH = 1000;

export interface RetentionResult {
  kept: number;
  deleted: number;
}

function publishedAtFromKey(key: string): string | null {
  const match = SNAPSHOT_KEY.exec(key);
  if (!match) return null;
  const [, year, month, day, hour, minute, second, millis] = match;
  const publishedAt = `${year}-${month}-${day}T${hour}:${minute}:${second}.${millis}Z`;
  return Number.isNaN(Date.parse(publishedAt)) ? null : publishedAt;
}

/** Keep the trailing 7-day feed window plus the boundary snapshot it compares against (feed.ts selectFeedRefs). */
export function snapshotsToPrune(keys: string[]): string[] {
  const snapshots = keys
    .map((key) => ({ key, publishedAt: publishedAtFromKey(key) }))
    .filter((entry): entry is { key: string; publishedAt: string } => entry.publishedAt !== null)
    .sort(
      (left, right) =>
        Date.parse(left.publishedAt) - Date.parse(right.publishedAt) ||
        left.key.localeCompare(right.key),
    );
  if (snapshots.length <= 1) return [];
  const latest = snapshots[snapshots.length - 1]!;
  const windowStart = Date.parse(latest.publishedAt) - WEEK_MS;
  let boundary = 0;
  for (let index = 0; index < snapshots.length - 1; index++) {
    if (Date.parse(snapshots[index]!.publishedAt) <= windowStart) boundary = index;
  }
  return snapshots.slice(0, boundary).map((entry) => entry.key);
}

export async function pruneSnapshots(bucket: R2Bucket): Promise<RetentionResult> {
  const keys: string[] = [];
  let cursor: string | undefined;
  do {
    const page = await bucket.list({ prefix: SNAPSHOT_PREFIX, ...(cursor ? { cursor } : {}) });
    for (const object of page.objects) keys.push(object.key);
    cursor = page.truncated ? page.cursor : undefined;
  } while (cursor);

  const prune = snapshotsToPrune(keys);
  for (let index = 0; index < prune.length; index += DELETE_BATCH) {
    await bucket.delete(prune.slice(index, index + DELETE_BATCH));
  }
  return { kept: keys.length - prune.length, deleted: prune.length };
}
