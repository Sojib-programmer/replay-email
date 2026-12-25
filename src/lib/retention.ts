import { z } from "zod";

/**
 * Retention & account-deletion rules (pure; I/O in retention.server.ts).
 *
 * Source: docs/legal/DATA_RETENTION_MATRIX.md. The periods below are the
 * matrix proposals (30d body / 12mo metadata). They are NOT in force
 * until: founder approves the periods, docs/retention-deletion-migration.sql
 * is applied via Lovable, this code is deployed, the daily cron is
 * scheduled, and REPLAY_RETENTION_ENABLED=true. Public copy must not
 * claim these periods before all of that is proven live.
 */

/** Message body (emails.html / text_body): shortest life, carries OTPs. */
export const BODY_RETENTION_DEFAULT_DAYS = 30;
export const BODY_RETENTION_MIN_DAYS = 1;
export const BODY_RETENTION_MAX_DAYS = 90;

/** Message metadata row (from/to/subject/status/provider id): longer. */
export const METADATA_RETENTION_DEFAULT_DAYS = 365;
export const METADATA_RETENTION_MIN_DAYS = 30;
export const METADATA_RETENTION_MAX_DAYS = 730;

/** Webhook delivery rows; payload (duplicates subject/recipients) dies sooner. */
export const WEBHOOK_DELIVERY_RETENTION_DAYS = 90;
export const WEBHOOK_PAYLOAD_GRACE_DAYS = 7;

/** Mailbox trash auto-purge, counted from trashed_at (not created_at). */
export const MAILBOX_TRASH_RETENTION_DAYS = 30;

/** Account deletion grace: sending disabled, cancel/export still possible. */
export const ACCOUNT_DELETION_GRACE_DAYS = 30;

/** Revoked/expired MCP tokens kept this long past expiry/revoke, then purged. */
export const MCP_TOKEN_RETENTION_DAYS = 30;

export type RetentionSettings = { bodyDays: number; metadataDays: number };

export const DEFAULT_RETENTION_SETTINGS: RetentionSettings = {
  bodyDays: BODY_RETENTION_DEFAULT_DAYS,
  metadataDays: METADATA_RETENTION_DEFAULT_DAYS,
};

export const retentionSettingsSchema = z
  .object({
    bodyDays: z.number().int().min(BODY_RETENTION_MIN_DAYS).max(BODY_RETENTION_MAX_DAYS),
    metadataDays: z
      .number()
      .int()
      .min(METADATA_RETENTION_MIN_DAYS)
      .max(METADATA_RETENTION_MAX_DAYS),
  })
  .refine((s) => s.metadataDays >= s.bodyDays, {
    message: "Metadata retention must be at least body retention.",
    path: ["metadataDays"],
  });

const clampInt = (value: unknown, min: number, max: number, fallback: number): number => {
  if (value === null || value === undefined || value === "") return fallback;
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.trunc(n)));
};

/**
 * Defensive resolve for a stored row (or null): never trust DB values
 * blindly — a corrupt row must not widen retention past the ceiling or
 * shrink it below the floor. Metadata is raised to at least body days.
 */
export function resolveRetentionSettings(
  row: { body_days?: unknown; metadata_days?: unknown } | null | undefined,
): RetentionSettings {
  const bodyDays = clampInt(
    row?.body_days,
    BODY_RETENTION_MIN_DAYS,
    BODY_RETENTION_MAX_DAYS,
    BODY_RETENTION_DEFAULT_DAYS,
  );
  const metadataDays = Math.max(
    bodyDays,
    clampInt(
      row?.metadata_days,
      METADATA_RETENTION_MIN_DAYS,
      METADATA_RETENTION_MAX_DAYS,
      METADATA_RETENTION_DEFAULT_DAYS,
    ),
  );
  return { bodyDays, metadataDays };
}

export const DAY_MS = 86_400_000;

/** Instant before which (inclusive) a record of `days` retention is due. */
export function retentionCutoff(now: Date, days: number): Date {
  return new Date(now.getTime() - days * DAY_MS);
}

/**
 * Due when age >= retention period: a body created exactly 30 days ago
 * is purged by today's run. Unparseable timestamps are never due here;
 * the scan query only returns rows older than the widest cutoff, and a
 * bad timestamp must not cause deletion.
 */
export function isRetentionDue(createdAt: string, days: number, now: Date): boolean {
  const created = Date.parse(createdAt);
  if (!Number.isFinite(created)) return false;
  return created <= retentionCutoff(now, days).getTime();
}

/** Account-deletion confirmation: typed phrase + exact account email. */
export const ACCOUNT_DELETION_PHRASE = "DELETE";

export function accountDeletionConfirmed(
  input: { phrase?: unknown; email?: unknown },
  accountEmail: string | null | undefined,
): boolean {
  if (!accountEmail) return false;
  const phrase = typeof input.phrase === "string" ? input.phrase.trim() : "";
  const email = typeof input.email === "string" ? input.email.trim().toLowerCase() : "";
  return phrase === ACCOUNT_DELETION_PHRASE && email === accountEmail.trim().toLowerCase();
}

/**
 * Tables that hold one account's data, in cascade-delete order
 * (children before parents where FKs require it). `exportColumns` is an
 * allowlist: secrets and hashes (api_keys.key_hash, webhooks.secret,
 * MCP codes/tokens) are never exported. `billing: true` rows are kept
 * for tax/abuse records (period is a counsel gate in the matrix), so a
 * due deletion with billing rows deletes personal data but does not
 * delete the auth user — see retention.server.ts.
 */
export type AccountTable = {
  table: string;
  /** Column that scopes the table to the account. */
  userColumn: string;
  /** Primary-key column for batched deletes (not every table has `id`). */
  idColumn?: string;
  exportColumns: readonly string[] | null; // null = never exported
  billing?: boolean;
  /** Suppressions move to hashed form instead of plain deletion. */
  hashSuppressions?: boolean;
};

export const ACCOUNT_TABLES: readonly AccountTable[] = [
  {
    table: "webhook_deliveries",
    userColumn: "user_id",
    // payload excluded: it duplicates subject/recipients and is purged early.
    exportColumns: [
      "id",
      "event_id",
      "webhook_id",
      "event_type",
      "attempt",
      "status_code",
      "outcome",
      "latency_ms",
      "created_at",
    ],
  },
  {
    table: "mailbox_messages",
    userColumn: "user_id",
    exportColumns: [
      "id",
      "folder",
      "thread_key",
      "message_id",
      "in_reply_to",
      "from_address",
      "to_addresses",
      "subject",
      "body_text",
      "body_html",
      "is_read",
      "is_starred",
      "created_at",
    ],
  },
  {
    table: "mailbox_drafts",
    userColumn: "user_id",
    exportColumns: [
      "id",
      "from_local",
      "from_domain",
      "to_address",
      "subject",
      "body",
      "in_reply_to",
      "created_at",
      "updated_at",
    ],
  },
  {
    table: "mailbox_threads",
    userColumn: "user_id",
    exportColumns: ["id", "thread_key", "subject", "last_at"],
  },
  {
    table: "emails",
    userColumn: "user_id",
    exportColumns: [
      "id",
      "from_address",
      "to_addresses",
      "cc_addresses",
      "bcc_addresses",
      "subject",
      "html",
      "text_body",
      "status",
      "provider_id",
      "error",
      "recipient_count",
      "created_at",
    ],
  },
  {
    table: "suppressions",
    userColumn: "user_id",
    exportColumns: ["id", "address", "reason", "detail", "created_at"],
    hashSuppressions: true,
  },
  { table: "mcp_oauth_codes", userColumn: "user_id", idColumn: "code_hash", exportColumns: null },
  { table: "mcp_oauth_tokens", userColumn: "user_id", idColumn: "token_hash", exportColumns: null },
  {
    table: "api_keys",
    userColumn: "user_id",
    // key_hash never leaves the server; prefix identifies the key.
    exportColumns: ["id", "name", "key_prefix", "created_at", "last_used_at"],
  },
  {
    table: "webhooks",
    userColumn: "user_id",
    // secret never leaves the server.
    exportColumns: [
      "id",
      "url",
      "events",
      "last_delivery_status",
      "last_delivery_at",
      "created_at",
    ],
  },
  {
    table: "domains",
    userColumn: "user_id",
    exportColumns: ["id", "name", "status", "verified_at", "created_at"],
  },
  {
    table: "retention_settings",
    userColumn: "user_id",
    idColumn: "user_id",
    exportColumns: ["body_days", "metadata_days", "updated_at"],
  },
  {
    table: "credit_grants",
    userColumn: "user_id",
    exportColumns: ["id", "pack", "credits", "remaining", "expires_at", "created_at"],
    billing: true,
  },
  {
    table: "payment_requests",
    userColumn: "user_id",
    exportColumns: [
      "id",
      "plan",
      "rail",
      "amount",
      "currency",
      "status",
      "created_at",
      "updated_at",
    ],
    billing: true,
  },
  {
    table: "coupon_redemptions",
    userColumn: "user_id",
    exportColumns: ["id", "domain", "redeemed_at"],
    billing: true,
  },
  {
    table: "account_plans",
    userColumn: "user_id",
    idColumn: "user_id",
    exportColumns: ["plan", "status", "source", "current_period_end", "created_at", "updated_at"],
    billing: true,
  },
] as const;

/** Personal-data tables deleted on account deletion (non-billing). */
export const PERSONAL_TABLES = ACCOUNT_TABLES.filter((t) => !t.billing);
export const BILLING_TABLES = ACCOUNT_TABLES.filter((t) => t.billing);

/** Pick only allowlisted columns from a row (export safety net). */
export function pickExportColumns(
  row: Record<string, unknown>,
  columns: readonly string[],
): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const column of columns) {
    if (column in row) out[column] = row[column];
  }
  return out;
}

/** Per-table export cap; truncation is reported, never silent. */
export const EXPORT_ROW_CAP = 1000;
