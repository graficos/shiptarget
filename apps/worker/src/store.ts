import {
  createSnapshotEnvelope,
  type SnapshotEnvelope,
  type SnapshotRef,
  type SnapshotStore,
} from "@graficos/herald";
import { hashEmail } from "./tokens.ts";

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

export type WaitlistStatus = "pending" | "confirmed";

export interface WaitlistSignup {
  email: string;
  company: string;
  consent: boolean;
}

export interface PendingWaitlistSignup extends WaitlistSignup {
  confirmTokenHash: string;
  unsubscribeTokenHash: string;
  confirmExpiresAt: string;
  now: string;
}

export interface WaitlistCleanupResult {
  pending: number;
  confirmed: number;
}

export interface WaitlistStore {
  find(email: string): Promise<{ status: WaitlistStatus } | null>;
  isSuppressed(emailHash: string): Promise<boolean>;
  upsertPending(signup: PendingWaitlistSignup): Promise<void>;
  deletePending(email: string): Promise<void>;
  confirm(confirmTokenHash: string, now: string): Promise<boolean>;
  unsubscribe(unsubscribeTokenHash: string, now: string): Promise<boolean>;
  cleanup(now: string): Promise<WaitlistCleanupResult>;
}

export interface WaitlistStatement {
  bind(...values: unknown[]): {
    run(): Promise<unknown>;
    first<T = unknown>(): Promise<T | null>;
  };
}

export interface WaitlistDatabase {
  prepare(query: string): WaitlistStatement;
}

function changesOf(result: unknown): number {
  if (typeof result !== "object" || result === null) return 0;
  const meta = (result as { meta?: { changes?: unknown } }).meta;
  if (meta && typeof meta.changes === "number") return meta.changes;
  const direct = (result as { changes?: unknown }).changes;
  return typeof direct === "number" ? direct : 0;
}

function oneYearBefore(now: string): string {
  const date = new Date(now);
  date.setUTCFullYear(date.getUTCFullYear() - 1);
  return date.toISOString();
}

/** D1-backed waitlist store with double opt-in, unsubscribe suppression and retention cleanup. */
export class D1WaitlistStore implements WaitlistStore {
  readonly #db: WaitlistDatabase;

  constructor(db: WaitlistDatabase) {
    this.#db = db;
  }

  async find(email: string): Promise<{ status: WaitlistStatus } | null> {
    return await this.#db
      .prepare("SELECT status FROM waitlist_signups WHERE email = ?")
      .bind(email)
      .first<{ status: WaitlistStatus }>();
  }

  async isSuppressed(emailHash: string): Promise<boolean> {
    const row = await this.#db
      .prepare("SELECT 1 AS present FROM waitlist_suppressions WHERE email_hash = ?")
      .bind(emailHash)
      .first<{ present: number }>();
    return row !== null;
  }

  async upsertPending(signup: PendingWaitlistSignup): Promise<void> {
    await this.#db
      .prepare(
        `INSERT INTO waitlist_signups
          (email, company, consent, status, confirm_token_hash, unsubscribe_token_hash, confirm_expires_at, last_email_at)
         VALUES (?, ?, ?, 'pending', ?, ?, ?, ?)
         ON CONFLICT(email) DO UPDATE SET
          company = excluded.company,
          consent = excluded.consent,
          status = 'pending',
          confirm_token_hash = excluded.confirm_token_hash,
          unsubscribe_token_hash = excluded.unsubscribe_token_hash,
          confirm_expires_at = excluded.confirm_expires_at,
          confirmed_at = NULL,
          last_email_at = excluded.last_email_at
         WHERE waitlist_signups.status <> 'confirmed'`,
      )
      .bind(
        signup.email,
        signup.company,
        signup.consent ? 1 : 0,
        signup.confirmTokenHash,
        signup.unsubscribeTokenHash,
        signup.confirmExpiresAt,
        signup.now,
      )
      .run();
  }

  async deletePending(email: string): Promise<void> {
    await this.#db
      .prepare("DELETE FROM waitlist_signups WHERE email = ? AND status = 'pending'")
      .bind(email)
      .run();
  }

  async confirm(confirmTokenHash: string, now: string): Promise<boolean> {
    const result = await this.#db
      .prepare(
        `UPDATE waitlist_signups
         SET status = 'confirmed', confirmed_at = ?, confirm_token_hash = NULL, confirm_expires_at = NULL
         WHERE confirm_token_hash = ? AND status = 'pending' AND confirm_expires_at > ?`,
      )
      .bind(now, confirmTokenHash, now)
      .run();
    return changesOf(result) > 0;
  }

  async unsubscribe(unsubscribeTokenHash: string, now: string): Promise<boolean> {
    const row = await this.#db
      .prepare("SELECT email FROM waitlist_signups WHERE unsubscribe_token_hash = ?")
      .bind(unsubscribeTokenHash)
      .first<{ email: string }>();
    if (!row) return false;
    const emailHash = await hashEmail(row.email);
    await this.#db
      .prepare(
        `INSERT INTO waitlist_suppressions (email_hash, unsubscribed_at) VALUES (?, ?)
         ON CONFLICT(email_hash) DO UPDATE SET unsubscribed_at = excluded.unsubscribed_at`,
      )
      .bind(emailHash, now)
      .run();
    await this.#db.prepare("DELETE FROM waitlist_signups WHERE email = ?").bind(row.email).run();
    return true;
  }

  async cleanup(now: string): Promise<WaitlistCleanupResult> {
    const pendingResult = await this.#db
      .prepare(
        `DELETE FROM waitlist_signups
         WHERE status = 'pending' AND (confirm_expires_at IS NULL OR confirm_expires_at <= ?)`,
      )
      .bind(now)
      .run();
    const confirmedResult = await this.#db
      .prepare(
        `DELETE FROM waitlist_signups
         WHERE status = 'confirmed' AND COALESCE(last_email_at, confirmed_at, created_at) <= ?`,
      )
      .bind(oneYearBefore(now))
      .run();
    return { pending: changesOf(pendingResult), confirmed: changesOf(confirmedResult) };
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
