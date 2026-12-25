import { createHash } from "node:crypto";

import { supabaseAdmin } from "@/integrations/supabase/client.server";

import {
  ACCOUNT_DELETION_GRACE_DAYS,
  ACCOUNT_TABLES,
  BILLING_TABLES,
  BODY_RETENTION_MIN_DAYS,
  DEFAULT_RETENTION_SETTINGS,
  EXPORT_ROW_CAP,
  MAILBOX_TRASH_RETENTION_DAYS,
  MCP_TOKEN_RETENTION_DAYS,
  METADATA_RETENTION_MIN_DAYS,
  PERSONAL_TABLES,
  WEBHOOK_DELIVERY_RETENTION_DAYS,
  WEBHOOK_PAYLOAD_GRACE_DAYS,
  accountDeletionConfirmed,
  isRetentionDue,
  pickExportColumns,
  resolveRetentionSettings,
  retentionCutoff,
  type RetentionSettings,
} from "./retention";

/**
 * Retention purge + account export/deletion (server I/O).
 *
 * NOT IN FORCE until all of: founder approves periods, the migration in
 * docs/retention-deletion-migration.sql is applied via Lovable, this is
 * deployed, a daily cron calls /api/public/retention-worker, and
 * REPLAY_RETENTION_ENABLED=true. The worker refuses real purges without
 * that env flag; dry-run counts are always available to the cron secret.
 *
 * All DB access goes through the injectable RetentionDb interface so the
 * purge/deletion logic is unit-tested against an in-memory fake. The
 * default adapter is the service-role Supabase client (bypasses RLS);
 * every query is explicitly account-scoped where it touches user data.
 * Logs/audit rows carry counts only — never bodies, subjects or addresses.
 */

export type DbError = { message: string; code?: string };
export type Row = Record<string, unknown>;
type Result<T> = { data: T; error: DbError | null };

export type IdFilter = {
  op: "eq" | "neq" | "lt" | "notNull" | "isNull";
  column: string;
  value?: string;
};

export interface RetentionDb {
  getSettingsRow(userId: string): Promise<Result<Row | null>>;
  upsertSettings(userId: string, settings: RetentionSettings): Promise<Result<null>>;
  listSettingsRows(limit: number, offset: number): Promise<Result<Row[]>>;
  /** Emails older than beforeIso, oldest first; bodyOnly = body still present. */
  scanEmailCandidates(
    beforeIso: string,
    bodyOnly: boolean,
    limit: number,
    offset: number,
  ): Promise<Result<Row[]>>;
  nullEmailBodies(ids: string[]): Promise<Result<number>>;
  selectIds(
    table: string,
    filters: IdFilter[],
    limit: number,
    idColumn?: string,
  ): Promise<Result<string[]>>;
  deleteRowsByIds(table: string, ids: string[], idColumn?: string): Promise<Result<number>>;
  updateRowsByIds(table: string, ids: string[], values: Row): Promise<Result<number>>;
  selectUserIds(
    table: string,
    userColumn: string,
    userId: string,
    limit: number,
    idColumn?: string,
  ): Promise<Result<string[]>>;
  countUserRows(table: string, userColumn: string, userId: string): Promise<Result<number>>;
  exportRows(
    table: string,
    columns: readonly string[],
    userColumn: string,
    userId: string,
    limit: number,
  ): Promise<Result<Row[]>>;
  listSuppressions(userId: string, limit: number, offset: number): Promise<Result<Row[]>>;
  insertSuppressionHashes(rows: { address_hash: string; reason: string }[]): Promise<Result<null>>;
  getOpenDeletionRequest(userId: string): Promise<Result<Row | null>>;
  insertDeletionRequest(row: Row): Promise<Result<Row | null>>;
  updateDeletionRequest(id: string, values: Row): Promise<Result<number>>;
  listDueDeletionRequests(nowIso: string, limit: number): Promise<Result<Row[]>>;
  insertPurgeRun(row: Row): Promise<Result<null>>;
  deleteAuthUser(userId: string): Promise<Result<null>>;
  banAuthUser(userId: string): Promise<Result<null>>;
}

/** Table/column not there yet = migration not applied; feature not in force. */
export function isMissingSchema(error: DbError | null): boolean {
  if (!error) return false;
  if (error.code === "42P01" || error.code === "42703" || error.code === "PGRST205") return true;
  return /does not exist|schema cache|could not find the table/i.test(error.message);
}

const NOT_AVAILABLE =
  "Retention and account deletion are not available yet (database update pending). " +
  "Request export or deletion via the contact page in the meantime.";

/* ------------------------------------------------------------------ */
/* Default Supabase adapter (lazy: importing this module touches no DB) */
/* ------------------------------------------------------------------ */

type Chain = {
  select: (cols: string, opts?: object) => Chain;
  insert: (values: Row | Row[]) => Chain;
  upsert: (values: Row | Row[], opts?: object) => Chain;
  update: (values: Row) => Chain;
  delete: () => Chain;
  eq: (c: string, v: unknown) => Chain;
  neq: (c: string, v: unknown) => Chain;
  lt: (c: string, v: unknown) => Chain;
  lte: (c: string, v: unknown) => Chain;
  in: (c: string, v: unknown[]) => Chain;
  is: (c: string, v: null) => Chain;
  not: (c: string, op: string, v: null) => Chain;
  or: (filter: string) => Chain;
  order: (c: string, opts?: object) => Chain;
  limit: (n: number) => Chain;
  range: (from: number, to: number) => Chain;
  maybeSingle: () => Promise<{ data: Row | null; error: DbError | null }>;
  then: Promise<{ data: Row[] | null; error: DbError | null; count?: number | null }>["then"];
};

let cachedDb: RetentionDb | undefined;

export function defaultRetentionDb(): RetentionDb {
  if (cachedDb) return cachedDb;
  const admin = supabaseAdmin as unknown as {
    from: (t: string) => Chain;
    auth: {
      admin: {
        deleteUser: (id: string) => Promise<{ error: DbError | null }>;
        updateUserById: (id: string, attrs: Row) => Promise<{ error: DbError | null }>;
      };
    };
  };
  const from = (table: string) => admin.from(table);
  const rows = async (q: Chain): Promise<Result<Row[]>> => {
    const { data, error } = await q;
    return { data: data ?? [], error };
  };
  const countOf = async (q: Chain, idColumn = "id"): Promise<Result<number>> => {
    const { data, error } = await q.select(idColumn);
    return { data: data?.length ?? 0, error };
  };
  const applyFilters = (q: Chain, filters: IdFilter[]): Chain => {
    let out = q;
    for (const f of filters) {
      if (f.op === "eq") out = out.eq(f.column, f.value);
      else if (f.op === "neq") out = out.neq(f.column, f.value);
      else if (f.op === "lt") out = out.lt(f.column, f.value);
      else if (f.op === "notNull") out = out.not(f.column, "is", null);
      else out = out.is(f.column, null);
    }
    return out;
  };

  cachedDb = {
    async getSettingsRow(userId) {
      const { data, error } = await from("retention_settings")
        .select("user_id, body_days, metadata_days, updated_at")
        .eq("user_id", userId)
        .maybeSingle();
      return { data, error };
    },
    async upsertSettings(userId, settings) {
      const { error } = await from("retention_settings").upsert(
        {
          user_id: userId,
          body_days: settings.bodyDays,
          metadata_days: settings.metadataDays,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "user_id" },
      );
      return { data: null, error };
    },
    listSettingsRows: (limit, offset) =>
      rows(
        from("retention_settings")
          .select("user_id, body_days, metadata_days")
          .order("user_id", { ascending: true })
          .range(offset, offset + limit - 1),
      ),
    scanEmailCandidates(beforeIso, bodyOnly, limit, offset) {
      let q = from("emails").select("id, user_id, created_at").lt("created_at", beforeIso);
      if (bodyOnly) q = q.or("html.not.is.null,text_body.not.is.null");
      return rows(q.order("created_at", { ascending: true }).range(offset, offset + limit - 1));
    },
    nullEmailBodies: (ids) =>
      countOf(from("emails").update({ html: null, text_body: null }).in("id", ids)),
    async selectIds(table, filters, limit, idColumn = "id") {
      const { data, error } = await applyFilters(from(table).select(idColumn), filters).limit(
        limit,
      );
      return { data: (data ?? []).map((r) => String(r[idColumn])), error };
    },
    deleteRowsByIds: (table, ids, idColumn = "id") =>
      countOf(from(table).delete().in(idColumn, ids), idColumn),
    updateRowsByIds: (table, ids, values) => countOf(from(table).update(values).in("id", ids)),
    async selectUserIds(table, userColumn, userId, limit, idColumn = "id") {
      const { data, error } = await from(table)
        .select(idColumn)
        .eq(userColumn, userId)
        .limit(limit);
      return { data: (data ?? []).map((r) => String(r[idColumn])), error };
    },
    async countUserRows(table, userColumn, userId) {
      const { count, error } = await from(table)
        .select(userColumn, { count: "exact", head: true })
        .eq(userColumn, userId);
      return { data: count ?? 0, error };
    },
    exportRows: (table, columns, userColumn, userId, limit) =>
      rows(from(table).select(columns.join(", ")).eq(userColumn, userId).limit(limit)),
    listSuppressions: (userId, limit, offset) =>
      rows(
        from("suppressions")
          .select("address, reason")
          .eq("user_id", userId)
          .order("created_at", { ascending: true })
          .range(offset, offset + limit - 1),
      ),
    async insertSuppressionHashes(hashRows) {
      if (!hashRows.length) return { data: null, error: null };
      const { error } = await from("suppression_hashes").upsert(hashRows, {
        onConflict: "address_hash,reason",
        ignoreDuplicates: true,
      });
      return { data: null, error };
    },
    async getOpenDeletionRequest(userId) {
      const { data, error } = await from("account_deletion_requests")
        .select("id, user_id, status, requested_at, execute_after, completed_at, detail")
        .eq("user_id", userId)
        .in("status", ["pending", "failed"])
        .order("requested_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      return { data, error };
    },
    async insertDeletionRequest(row) {
      const { data, error } = await from("account_deletion_requests")
        .insert(row)
        .select("id, user_id, status, requested_at, execute_after")
        .maybeSingle();
      return { data, error };
    },
    updateDeletionRequest: (id, values) =>
      countOf(from("account_deletion_requests").update(values).eq("id", id)),
    listDueDeletionRequests: (nowIso, limit) =>
      rows(
        from("account_deletion_requests")
          .select("id, user_id, status, requested_at, execute_after, detail")
          .in("status", ["pending", "failed"])
          .lte("execute_after", nowIso)
          .order("execute_after", { ascending: true })
          .limit(limit),
      ),
    async insertPurgeRun(row) {
      const { error } = await from("retention_purge_runs").insert(row);
      return { data: null, error };
    },
    async deleteAuthUser(userId) {
      const { error } = await admin.auth.admin.deleteUser(userId);
      return { data: null, error };
    },
    async banAuthUser(userId) {
      // ~100 years: effectively permanent until an operator unbans.
      const { error } = await admin.auth.admin.updateUserById(userId, {
        ban_duration: "876000h",
      });
      return { data: null, error };
    },
  };
  return cachedDb;
}

/* ------------------------------------------------------------------ */
/* Per-account settings                                                */
/* ------------------------------------------------------------------ */

export async function getRetentionSettingsFor(
  userId: string,
  db: RetentionDb = defaultRetentionDb(),
): Promise<{ settings: RetentionSettings; persisted: boolean; available: boolean }> {
  const { data, error } = await db.getSettingsRow(userId);
  if (error) {
    // Missing table (not in force) or transient failure: show defaults,
    // honestly marked unpersisted/unavailable rather than pretending.
    return {
      settings: { ...DEFAULT_RETENTION_SETTINGS },
      persisted: false,
      available: !isMissingSchema(error),
    };
  }
  return { settings: resolveRetentionSettings(data), persisted: data !== null, available: true };
}

export async function updateRetentionSettingsFor(
  userId: string,
  settings: RetentionSettings,
  db: RetentionDb = defaultRetentionDb(),
): Promise<{ ok: true; settings: RetentionSettings } | { ok: false; error: string }> {
  const { error } = await db.upsertSettings(userId, settings);
  if (error)
    return {
      ok: false,
      error: isMissingSchema(error) ? NOT_AVAILABLE : "Could not save retention settings.",
    };
  return { ok: true, settings };
}

/**
 * Send gate: an account with an open deletion request cannot send
 * (grace-period rule). Fail-open on missing schema/errors — until the
 * migration lands the feature is not in force and sending must not break.
 */
export async function isAccountDeletionOpen(
  userId: string,
  db: RetentionDb = defaultRetentionDb(),
): Promise<boolean> {
  try {
    const { data, error } = await db.getOpenDeletionRequest(userId);
    if (error) return false;
    return data !== null;
  } catch {
    return false;
  }
}

/* ------------------------------------------------------------------ */
/* Account export                                                      */
/* ------------------------------------------------------------------ */

export type AccountExport = {
  exportedAt: string;
  account: { userId: string; email: string | null };
  notes: string[];
  sections: Record<string, { rows: Row[]; truncated: boolean; unavailable?: boolean }>;
};

/**
 * Owner-scoped export of everything in ACCOUNT_TABLES with an allowlist.
 * Secrets/hashes are excluded by construction (allowlist + pick). A
 * section whose table is missing/erroring is marked unavailable — never
 * silently omitted.
 */
export async function exportAccountDataFor(
  userId: string,
  email: string | null,
  db: RetentionDb = defaultRetentionDb(),
  now: Date = new Date(),
): Promise<AccountExport> {
  const sections: AccountExport["sections"] = {};
  for (const spec of ACCOUNT_TABLES) {
    if (!spec.exportColumns) continue;
    const { data, error } = await db.exportRows(
      spec.table,
      spec.exportColumns,
      spec.userColumn,
      userId,
      EXPORT_ROW_CAP + 1,
    );
    if (error) {
      sections[spec.table] = { rows: [], truncated: false, unavailable: true };
      continue;
    }
    sections[spec.table] = {
      rows: data.slice(0, EXPORT_ROW_CAP).map((r) => pickExportColumns(r, spec.exportColumns!)),
      truncated: data.length > EXPORT_ROW_CAP,
    };
  }
  return {
    exportedAt: now.toISOString(),
    account: { userId, email },
    notes: [
      "API key hashes, webhook secrets and MCP tokens/codes are never exported; rotate or revoke them instead.",
      "Webhook delivery payloads are excluded; delivery metadata is included.",
      `Each section is capped at ${EXPORT_ROW_CAP} rows; truncated:true means more rows exist — request a full export via the contact page.`,
      "Backups held by providers expire on provider cycles and are not part of this export.",
    ],
    sections,
  };
}

/* ------------------------------------------------------------------ */
/* Account deletion: request / cancel / execute                        */
/* ------------------------------------------------------------------ */

export type DeletionStatus = {
  status: string;
  requestedAt: string;
  executeAfter: string;
} | null;

const toDeletionStatus = (row: Row | null): DeletionStatus =>
  row
    ? {
        status: String(row["status"]),
        requestedAt: String(row["requested_at"]),
        executeAfter: String(row["execute_after"]),
      }
    : null;

export async function getAccountDeletionStatusFor(
  userId: string,
  db: RetentionDb = defaultRetentionDb(),
): Promise<{ deletion: DeletionStatus; available: boolean }> {
  const { data, error } = await db.getOpenDeletionRequest(userId);
  if (error) return { deletion: null, available: !isMissingSchema(error) };
  return { deletion: toDeletionStatus(data), available: true };
}

export const hashAddress = (address: string): string =>
  createHash("sha256").update(address.trim().toLowerCase(), "utf8").digest("hex");

export async function requestAccountDeletionFor(
  userId: string,
  accountEmail: string | null | undefined,
  confirmation: { phrase?: unknown; email?: unknown },
  db: RetentionDb = defaultRetentionDb(),
  now: Date = new Date(),
): Promise<{ ok: true; deletion: DeletionStatus } | { ok: false; error: string }> {
  if (!accountDeletionConfirmed(confirmation, accountEmail))
    return {
      ok: false,
      error: `Type DELETE and your exact account email to confirm account deletion.`,
    };
  const existing = await db.getOpenDeletionRequest(userId);
  if (existing.error)
    return {
      ok: false,
      error: isMissingSchema(existing.error) ? NOT_AVAILABLE : "Could not check deletion status.",
    };
  if (existing.data) return { ok: true, deletion: toDeletionStatus(existing.data) };

  const executeAfter = new Date(now.getTime() + ACCOUNT_DELETION_GRACE_DAYS * 86_400_000);
  const { data, error } = await db.insertDeletionRequest({
    user_id: userId,
    // Hash only: the audit row outlives the account without holding the address.
    email_hash: hashAddress(accountEmail!),
    status: "pending",
    requested_at: now.toISOString(),
    execute_after: executeAfter.toISOString(),
  });
  if (error || !data)
    return {
      ok: false,
      error: error && isMissingSchema(error) ? NOT_AVAILABLE : "Could not record deletion request.",
    };
  return { ok: true, deletion: toDeletionStatus(data) };
}

export async function cancelAccountDeletionFor(
  userId: string,
  db: RetentionDb = defaultRetentionDb(),
): Promise<{ ok: true; cancelled: boolean } | { ok: false; error: string }> {
  const existing = await db.getOpenDeletionRequest(userId);
  if (existing.error)
    return {
      ok: false,
      error: isMissingSchema(existing.error) ? NOT_AVAILABLE : "Could not check deletion status.",
    };
  if (!existing.data) return { ok: true, cancelled: false };
  // Only a pending (not yet executing/failed) request can be cancelled.
  if (existing.data["status"] !== "pending") return { ok: true, cancelled: false };
  const { data: updated, error } = await db.updateDeletionRequest(String(existing.data["id"]), {
    status: "cancelled",
    completed_at: new Date().toISOString(),
  });
  if (error || updated === 0) return { ok: false, error: "Could not cancel deletion request." };
  return { ok: true, cancelled: true };
}

const DELETE_BATCH = 1000;
const MAX_DELETION_ATTEMPTS = 5;

async function deleteAllUserRows(
  db: RetentionDb,
  table: string,
  userColumn: string,
  userId: string,
  idColumn = "id",
): Promise<{ count: number; error: DbError | null }> {
  let count = 0;
  for (;;) {
    const { data: ids, error } = await db.selectUserIds(
      table,
      userColumn,
      userId,
      DELETE_BATCH,
      idColumn,
    );
    if (error) return { count, error };
    if (!ids.length) return { count, error: null };
    const deleted = await db.deleteRowsByIds(table, ids, idColumn);
    if (deleted.error) return { count, error: deleted.error };
    count += deleted.data;
    if (deleted.data === 0)
      return { count, error: { message: `delete made no progress on ${table}` } };
  }
}

export type DeletionOutcome = {
  requestId: string;
  status: string;
  counts: Record<string, number>;
  billingCounts: Record<string, number>;
  error?: string;
};

/**
 * Executes one due deletion. Idempotent and resumable: every step can
 * re-run after a crash. Suppressions are hashed before any deletion so
 * a failure there aborts with nothing deleted. Billing rows are kept
 * (counsel gate on period); with billing present the auth user is
 * banned, not deleted, and the status says so plainly.
 */
export async function executeAccountDeletion(
  request: Row,
  db: RetentionDb = defaultRetentionDb(),
  now: Date = new Date(),
): Promise<DeletionOutcome> {
  const requestId = String(request["id"]);
  const userId = String(request["user_id"]);
  const counts: Record<string, number> = {};
  const billingCounts: Record<string, number> = {};
  const detail = (request["detail"] as Row | null) ?? {};
  const attempts = Number(detail["attempts"] ?? 0) + 1;

  const fail = async (message: string): Promise<DeletionOutcome> => {
    const terminal = attempts >= MAX_DELETION_ATTEMPTS;
    await db.updateDeletionRequest(requestId, {
      status: terminal ? "failed" : "pending",
      detail: { attempts, counts, billingCounts, last_error: message },
    });
    return {
      requestId,
      status: terminal ? "failed" : "pending",
      counts,
      billingCounts,
      error: message,
    };
  };

  // 1. Suppressions -> hashed retention (never silently re-enable mail).
  const hashRows: { address_hash: string; reason: string }[] = [];
  for (let offset = 0; ; offset += DELETE_BATCH) {
    const { data, error } = await db.listSuppressions(userId, DELETE_BATCH, offset);
    if (error) {
      if (isMissingSchema(error)) break; // table may not exist on old installs
      return fail(`suppressions read failed: ${error.message}`);
    }
    for (const row of data)
      hashRows.push({
        address_hash: hashAddress(String(row["address"])),
        reason: String(row["reason"]),
      });
    if (data.length < DELETE_BATCH) break;
  }
  if (hashRows.length) {
    const { error } = await db.insertSuppressionHashes(hashRows);
    if (error) return fail(`suppression hashing failed: ${error.message}`);
  }
  counts["suppressions_hashed"] = hashRows.length;

  // 2. Personal data cascade, children first (ACCOUNT_TABLES order).
  for (const spec of PERSONAL_TABLES) {
    const { count, error } = await deleteAllUserRows(
      db,
      spec.table,
      spec.userColumn,
      userId,
      spec.idColumn ?? "id",
    );
    counts[spec.table] = count;
    if (error && !isMissingSchema(error))
      return fail(`${spec.table} delete failed: ${error.message}`);
  }

  // 3. Verification: zero personal rows remain.
  for (const spec of PERSONAL_TABLES) {
    const { data: remaining, error } = await db.countUserRows(spec.table, spec.userColumn, userId);
    if (error && !isMissingSchema(error))
      return fail(`${spec.table} verify failed: ${error.message}`);
    if (!error && remaining > 0)
      return fail(`${spec.table} still has ${remaining} rows after delete`);
  }

  // 4. Billing records: retained; decides auth-user fate.
  let hasBilling = false;
  for (const spec of BILLING_TABLES) {
    const { data: n, error } = await db.countUserRows(spec.table, spec.userColumn, userId);
    if (error && !isMissingSchema(error))
      return fail(`${spec.table} count failed: ${error.message}`);
    billingCounts[spec.table] = error ? 0 : n;
    if (!error && n > 0) hasBilling = true;
  }

  if (hasBilling) {
    const { error: banError } = await db.banAuthUser(userId);
    const status = "personal_data_deleted_billing_retained";
    await db.updateDeletionRequest(requestId, {
      status,
      completed_at: now.toISOString(),
      detail: { attempts, counts, billingCounts, auth_banned: !banError },
    });
    return { requestId, status, counts, billingCounts };
  }

  const { error: authError } = await db.deleteAuthUser(userId);
  if (authError) return fail(`auth user delete failed: ${authError.message}`);
  await db.updateDeletionRequest(requestId, {
    status: "completed",
    completed_at: now.toISOString(),
    detail: { attempts, counts, billingCounts },
  });
  return { requestId, status: "completed", counts, billingCounts };
}

/* ------------------------------------------------------------------ */
/* Retention purge                                                     */
/* ------------------------------------------------------------------ */

export type PurgeResult = {
  ok: boolean;
  dryRun: boolean;
  startedAt: string;
  finishedAt: string;
  counts: Record<string, number>;
  /** True when a batch/scan cap stopped a step with work likely remaining. */
  hasMore: boolean;
  errors: { step: string; message: string }[];
  warnings: string[];
};

export type PurgeOptions = {
  now?: Date;
  dryRun?: boolean;
  /** Max rows mutated per step per run. */
  batchLimit?: number;
  /** Max candidate rows scanned per email step per run. */
  scanLimit?: number;
  db?: RetentionDb;
};

const PAGE = 1000;

async function loadSettingsMap(
  db: RetentionDb,
): Promise<{ map: Map<string, RetentionSettings>; error: DbError | null }> {
  const map = new Map<string, RetentionSettings>();
  for (let offset = 0; offset < 100_000; offset += PAGE) {
    const { data, error } = await db.listSettingsRows(PAGE, offset);
    if (error) return { map, error };
    for (const row of data) map.set(String(row["user_id"]), resolveRetentionSettings(row));
    if (data.length < PAGE) break;
  }
  return { map, error: null };
}

/**
 * One purge run. Idempotent: re-running after a crash re-selects what is
 * still due and nothing else. Per-account body/metadata periods come
 * from retention_settings; accounts without a row get the defaults.
 * Candidate scan is oldest-first and bounded; hasMore tells the cron
 * operator the backlog needs another run (daily schedule drains it).
 */
export async function runRetentionPurge(options: PurgeOptions = {}): Promise<PurgeResult> {
  const now = options.now ?? new Date();
  const dryRun = options.dryRun ?? false;
  const batchLimit = Math.min(Math.max(options.batchLimit ?? 1000, 1), 10_000);
  const scanLimit = Math.min(Math.max(options.scanLimit ?? 10_000, batchLimit), 100_000);
  const db = options.db ?? defaultRetentionDb();
  const counts: Record<string, number> = {};
  const errors: { step: string; message: string }[] = [];
  const warnings: string[] = [];
  let hasMore = false;

  const step = async (name: string, fn: () => Promise<void>) => {
    try {
      await fn();
    } catch (error) {
      errors.push({ step: name, message: error instanceof Error ? error.message : String(error) });
    }
  };
  const failIf = (name: string, error: DbError | null) => {
    if (error) errors.push({ step: name, message: error.message });
    return error !== null;
  };

  const { map: settingsByUser, error: settingsError } = await loadSettingsMap(db);
  if (settingsError) {
    // Without settings we cannot honour per-account periods; purging on
    // defaults could delete earlier than a customer configured. Abort.
    errors.push({ step: "load_settings", message: settingsError.message });
    return finish();
  }
  const settingsFor = (userId: string) => settingsByUser.get(userId) ?? DEFAULT_RETENTION_SETTINGS;

  const scanDueEmails = async (kind: "metadata" | "body"): Promise<string[]> => {
    const minDays = kind === "metadata" ? METADATA_RETENTION_MIN_DAYS : BODY_RETENTION_MIN_DAYS;
    const beforeIso = retentionCutoff(now, minDays).toISOString();
    const due: string[] = [];
    let scanned = 0;
    let exhausted = false;
    for (let offset = 0; scanned < scanLimit && due.length < batchLimit; offset += PAGE) {
      const { data, error } = await db.scanEmailCandidates(
        beforeIso,
        kind === "body",
        PAGE,
        offset,
      );
      if (failIf(`scan_${kind}`, error)) break;
      if (!data.length) {
        exhausted = true;
        break;
      }
      scanned += data.length;
      let processedAll = true;
      for (const row of data) {
        const settings = settingsFor(String(row["user_id"]));
        const days = kind === "metadata" ? settings.metadataDays : settings.bodyDays;
        if (isRetentionDue(String(row["created_at"]), days, now)) {
          due.push(String(row["id"]));
          if (due.length >= batchLimit) {
            processedAll = false;
            break;
          }
        }
      }
      if (processedAll && data.length < PAGE) exhausted = true;
      if (exhausted) break;
    }
    if (!exhausted && (due.length >= batchLimit || scanned >= scanLimit)) hasMore = true;
    counts[`${kind}_scanned`] = scanned;
    return due;
  };

  // Metadata first: a row past metadata retention is deleted whole and
  // must not also count as a body purge.
  await step("metadata_delete", async () => {
    const due = await scanDueEmails("metadata");
    if (dryRun) return void (counts["metadata_deleted"] = due.length);
    let deleted = 0;
    for (let i = 0; i < due.length; i += 500) {
      const { data, error } = await db.deleteRowsByIds("emails", due.slice(i, i + 500));
      if (failIf("metadata_delete", error)) break;
      deleted += data;
    }
    counts["metadata_deleted"] = deleted;
  });

  await step("body_null", async () => {
    const due = await scanDueEmails("body");
    if (dryRun) return void (counts["bodies_nulled"] = due.length);
    let nulled = 0;
    for (let i = 0; i < due.length; i += 500) {
      const { data, error } = await db.nullEmailBodies(due.slice(i, i + 500));
      if (failIf("body_null", error)) break;
      nulled += data;
    }
    counts["bodies_nulled"] = nulled;
  });

  const deleteBefore = async (
    name: string,
    table: string,
    filters: IdFilter[],
    idColumn = "id",
  ): Promise<void> => {
    let total = 0;
    while (total < batchLimit) {
      const { data: ids, error } = await db.selectIds(
        table,
        filters,
        Math.min(PAGE, batchLimit - total),
        idColumn,
      );
      if (failIf(name, error)) break;
      if (!ids.length) break;
      if (dryRun) {
        total += ids.length;
        if (total >= batchLimit) hasMore = true;
        break; // dry-run cannot page past undeleted rows; count is a floor
      }
      const { data: deleted, error: deleteError } = await db.deleteRowsByIds(table, ids, idColumn);
      if (failIf(name, deleteError)) break;
      total += deleted;
      if (deleted === 0) break;
    }
    if (total >= batchLimit) hasMore = true;
    counts[name] = total;
  };

  // Webhook payloads: final-attempt rows plus stale retry rows past grace.
  await step("webhook_payloads_nulled", async () => {
    const beforeIso = retentionCutoff(now, WEBHOOK_PAYLOAD_GRACE_DAYS).toISOString();
    const idSets = await Promise.all([
      db.selectIds(
        "webhook_deliveries",
        [
          { op: "notNull", column: "payload" },
          { op: "lt", column: "created_at", value: beforeIso },
          { op: "neq", column: "outcome", value: "retry" },
        ],
        batchLimit,
      ),
      db.selectIds(
        "webhook_deliveries",
        [
          { op: "notNull", column: "payload" },
          { op: "lt", column: "created_at", value: beforeIso },
          { op: "eq", column: "outcome", value: "retry" },
          { op: "lt", column: "next_attempt_at", value: beforeIso },
        ],
        batchLimit,
      ),
      db.selectIds(
        "webhook_deliveries",
        [
          { op: "notNull", column: "payload" },
          { op: "lt", column: "created_at", value: beforeIso },
          { op: "eq", column: "outcome", value: "retry" },
          { op: "isNull", column: "next_attempt_at" },
        ],
        batchLimit,
      ),
    ]);
    const ids = [...new Set(idSets.flatMap((s) => s.data))].slice(0, batchLimit);
    for (const s of idSets) failIf("webhook_payloads_nulled", s.error);
    if (ids.length >= batchLimit) hasMore = true;
    if (dryRun) return void (counts["webhook_payloads_nulled"] = ids.length);
    let nulled = 0;
    for (let i = 0; i < ids.length; i += 500) {
      const { data, error } = await db.updateRowsByIds(
        "webhook_deliveries",
        ids.slice(i, i + 500),
        {
          payload: null,
        },
      );
      if (failIf("webhook_payloads_nulled", error)) break;
      nulled += data;
    }
    counts["webhook_payloads_nulled"] = nulled;
  });

  await step("webhook_deliveries_deleted", () =>
    deleteBefore("webhook_deliveries_deleted", "webhook_deliveries", [
      {
        op: "lt",
        column: "created_at",
        value: retentionCutoff(now, WEBHOOK_DELIVERY_RETENTION_DAYS).toISOString(),
      },
    ]),
  );

  await step("mailbox_trash_deleted", () =>
    deleteBefore("mailbox_trash_deleted", "mailbox_messages", [
      { op: "eq", column: "folder", value: "trash" },
      {
        op: "lt",
        column: "trashed_at",
        value: retentionCutoff(now, MAILBOX_TRASH_RETENTION_DAYS).toISOString(),
      },
    ]),
  );

  await step("mcp_codes_deleted", () =>
    deleteBefore(
      "mcp_codes_deleted",
      "mcp_oauth_codes",
      [{ op: "lt", column: "expires_at", value: now.toISOString() }],
      "code_hash",
    ),
  );

  await step("mcp_tokens_deleted", async () => {
    const beforeIso = retentionCutoff(now, MCP_TOKEN_RETENTION_DAYS).toISOString();
    const [expired, revoked] = await Promise.all([
      db.selectIds(
        "mcp_oauth_tokens",
        [{ op: "lt", column: "expires_at", value: beforeIso }],
        batchLimit,
        "token_hash",
      ),
      db.selectIds(
        "mcp_oauth_tokens",
        [{ op: "lt", column: "revoked_at", value: beforeIso }],
        batchLimit,
        "token_hash",
      ),
    ]);
    failIf("mcp_tokens_deleted", expired.error);
    failIf("mcp_tokens_deleted", revoked.error);
    const ids = [...new Set([...expired.data, ...revoked.data])].slice(0, batchLimit);
    if (ids.length >= batchLimit) hasMore = true;
    if (dryRun) return void (counts["mcp_tokens_deleted"] = ids.length);
    const { data, error } = ids.length
      ? await db.deleteRowsByIds("mcp_oauth_tokens", ids, "token_hash")
      : { data: 0, error: null };
    failIf("mcp_tokens_deleted", error);
    counts["mcp_tokens_deleted"] = data;
  });

  // Due account deletions (grace expired). Dry-run only counts them.
  await step("account_deletions", async () => {
    const { data: due, error } = await db.listDueDeletionRequests(now.toISOString(), 20);
    if (failIf("account_deletions", error)) return;
    counts["account_deletions_due"] = due.length;
    if (due.length >= 20) hasMore = true;
    if (dryRun) return void (counts["account_deletions_executed"] = 0);
    let executed = 0;
    for (const request of due) {
      const outcome = await executeAccountDeletion(request, db, now);
      if (
        outcome.status === "completed" ||
        outcome.status === "personal_data_deleted_billing_retained"
      )
        executed += 1;
      else
        errors.push({
          step: "account_deletions",
          message: `request ${outcome.requestId}: ${outcome.error ?? outcome.status}`,
        });
    }
    counts["account_deletions_executed"] = executed;
  });

  return finish();

  async function finish(): Promise<PurgeResult> {
    const result: PurgeResult = {
      ok: errors.length === 0,
      dryRun,
      startedAt: now.toISOString(),
      finishedAt: new Date().toISOString(),
      counts,
      hasMore,
      errors,
      warnings,
    };
    const { error } = await db.insertPurgeRun({
      started_at: result.startedAt,
      finished_at: result.finishedAt,
      dry_run: dryRun,
      counts,
      errors,
    });
    if (error)
      result.warnings.push(
        isMissingSchema(error)
          ? "audit table missing (migration not applied); counts returned but not persisted"
          : `audit insert failed: ${error.message}`,
      );
    return result;
  }
}
