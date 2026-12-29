-- Double opt-in, automated cleanup and suppression records for the waitlist.
-- Existing rows become pending; confirmed_at is only set after an emailed link is used.
ALTER TABLE waitlist_signups ADD COLUMN status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed'));
ALTER TABLE waitlist_signups ADD COLUMN confirm_token_hash TEXT;
ALTER TABLE waitlist_signups ADD COLUMN unsubscribe_token_hash TEXT;
ALTER TABLE waitlist_signups ADD COLUMN confirm_expires_at TEXT;
ALTER TABLE waitlist_signups ADD COLUMN confirmed_at TEXT;
ALTER TABLE waitlist_signups ADD COLUMN last_email_at TEXT;

CREATE INDEX IF NOT EXISTS idx_waitlist_confirm_token ON waitlist_signups(confirm_token_hash);
CREATE UNIQUE INDEX IF NOT EXISTS idx_waitlist_unsubscribe_token ON waitlist_signups(unsubscribe_token_hash);

-- Minimal record kept after unsubscribe/erasure so the same address is not emailed again.
CREATE TABLE IF NOT EXISTS waitlist_suppressions (
  email_hash TEXT PRIMARY KEY,
  unsubscribed_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
