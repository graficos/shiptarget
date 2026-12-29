import {
  createSnapshotEnvelope,
  type SnapshotEnvelope,
  type SnapshotRef,
  type SnapshotStore,
} from "@graficos/herald";

const KEY_PATTERN =
  /^snapshots\/v(\d+)\/(\d{4})(\d{2})(\d{2})-(\d{2})(\d{2})(\d{2})(\d{3})Z-([0-9a-f]{64})\.json$/;

export function refFromKey(key: string): SnapshotRef | null {
  const match = KEY_PATTERN.exec(key);
  if (!match) return null;
  const [, version, year, month, day, hour, minute, second, millis, contentHash] = match;
  const publishedAt = `${year}-${month}-${day}T${hour}:${minute}:${second}.${millis}Z`;
  if (Number.isNaN(Date.parse(publishedAt))) return null;
  return { key, contentHash: contentHash!, publishedAt, schemaVersion: Number(version) };
}

export interface WaitlistSignup {
  email: string;
  company: string;
  consent: boolean;
}

export interface WaitlistStore {
  add(signup: WaitlistSignup): Promise<void>;
}

export interface WaitlistStatement {
  bind(...values: unknown[]): { run(): Promise<unknown> };
}

export interface WaitlistDatabase {
  prepare(query: string): WaitlistStatement;
}

/** D1-backed waitlist signup store. Duplicate emails are accepted without overwriting the first signup. */
export class D1WaitlistStore implements WaitlistStore {
  readonly #db: WaitlistDatabase;

  constructor(db: WaitlistDatabase) {
    this.#db = db;
  }

  async add(signup: WaitlistSignup): Promise<void> {
    await this.#db
      .prepare(
        "INSERT INTO waitlist_signups (email, company, consent) VALUES (?, ?, ?) ON CONFLICT(email) DO NOTHING",
      )
      .bind(signup.email, signup.company, signup.consent ? 1 : 0)
      .run();
  }
}

function refOf(envelope: SnapshotEnvelope): SnapshotRef {
  const { key, contentHash, publishedAt, schemaVersion } = envelope;
  return { key, contentHash, publishedAt, schemaVersion };
}

/** R2-backed snapshot store. Keys encode schema version, publish time and content hash, so list() needs no reads. */
export class R2SnapshotStore<T = unknown> implements SnapshotStore<T> {
  readonly #bucket: R2Bucket;
  readonly #prefix: string;

  constructor(bucket: R2Bucket, prefix = "snapshots/") {
    this.#bucket = bucket;
    this.#prefix = prefix;
  }

  async put(
    payload: T,
    options: { publishedAt: string; schemaVersion: number },
  ): Promise<{ ref: SnapshotRef; created: boolean }> {
    const envelope = await createSnapshotEnvelope(payload, options);
    const existing = (await this.list()).find((ref) => ref.contentHash === envelope.contentHash);
    if (existing) return { ref: existing, created: false };
    await this.#bucket.put(envelope.key, `${JSON.stringify(envelope)}\n`, {
      httpMetadata: { contentType: "application/json; charset=utf-8" },
    });
    return { ref: refOf(envelope), created: true };
  }

  async list(): Promise<SnapshotRef[]> {
    const refs: SnapshotRef[] = [];
    let cursor: string | undefined;
    do {
      const page = await this.#bucket.list({ prefix: this.#prefix, ...(cursor ? { cursor } : {}) });
      for (const object of page.objects) {
        const ref = refFromKey(object.key);
        if (ref) refs.push(ref);
      }
      cursor = page.truncated ? page.cursor : undefined;
    } while (cursor);
    return refs.sort(
      (left, right) =>
        Date.parse(left.publishedAt) - Date.parse(right.publishedAt) ||
        left.key.localeCompare(right.key),
    );
  }

  async get(ref: SnapshotRef): Promise<SnapshotEnvelope<T> | null> {
    const object = await this.#bucket.get(ref.key);
    if (!object) return null;
    const envelope = (await object.json()) as SnapshotEnvelope<T>;
    if (envelope.contentHash !== ref.contentHash || envelope.key !== ref.key) return null;
    return envelope;
  }
}
