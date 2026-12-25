import { describe, expect, it } from "vitest";

import {
  DEFAULT_RETENTION_SETTINGS,
  accountDeletionConfirmed,
  isRetentionDue,
  resolveRetentionSettings,
  retentionSettingsSchema,
} from "@/lib/retention";
import {
  cancelAccountDeletionFor,
  executeAccountDeletion,
  exportAccountDataFor,
  getRetentionSettingsFor,
  hashAddress,
  isAccountDeletionOpen,
  requestAccountDeletionFor,
  runRetentionPurge,
  updateRetentionSettingsFor,
  type RetentionDb,
  type Row,
} from "@/lib/retention.server";

const NOW = new Date("2026-12-25T12:00:00.000Z");
const daysAgo = (days: number) => new Date(NOW.getTime() - days * 86_400_000).toISOString();
const daysAhead = (days: number) => new Date(NOW.getTime() + days * 86_400_000).toISOString();

const ID_COLUMN: Record<string, string> = {
  mcp_oauth_codes: "code_hash",
  mcp_oauth_tokens: "token_hash",
  retention_settings: "user_id",
  account_plans: "user_id",
};

/** In-memory RetentionDb fake; missingTables simulate unapplied migration. */
class FakeDb implements RetentionDb {
  tables: Record<string, Row[]> = {};
  missingTables = new Set<string>();
  suppressionHashes: { address_hash: string; reason: string }[] = [];
  purgeRuns: Row[] = [];
  deletedAuthUsers: string[] = [];
  bannedAuthUsers: string[] = [];
  failAuthDelete = false;
  private seq = 0;

  seed(table: string, rows: Row[]) {
    this.tables[table] = [...(this.tables[table] ?? []), ...rows];
    return this;
  }
  rows(table: string): Row[] {
    return this.tables[table] ?? [];
  }
  private err(table: string) {
    return this.missingTables.has(table)
      ? { message: `relation "public.${table}" does not exist`, code: "42P01" }
      : null;
  }
  private idOf(table: string, row: Row) {
    return String(row[ID_COLUMN[table] ?? "id"]);
  }

  async getSettingsRow(userId: string) {
    const error = this.err("retention_settings");
    if (error) return { data: null, error };
    return {
      data: this.rows("retention_settings").find((r) => r["user_id"] === userId) ?? null,
      error: null,
    };
  }
  async upsertSettings(userId: string, settings: { bodyDays: number; metadataDays: number }) {
    const error = this.err("retention_settings");
    if (error) return { data: null, error };
    const row = {
      user_id: userId,
      body_days: settings.bodyDays,
      metadata_days: settings.metadataDays,
    };
    this.tables["retention_settings"] = [
      ...this.rows("retention_settings").filter((r) => r["user_id"] !== userId),
      row,
    ];
    return { data: null, error: null };
  }
  async listSettingsRows(limit: number, offset: number) {
    const error = this.err("retention_settings");
    if (error) return { data: [], error };
    return { data: this.rows("retention_settings").slice(offset, offset + limit), error: null };
  }
  async scanEmailCandidates(beforeIso: string, bodyOnly: boolean, limit: number, offset: number) {
    const error = this.err("emails");
    if (error) return { data: [], error };
    const data = this.rows("emails")
      .filter((r) => String(r["created_at"]) < beforeIso)
      .filter((r) => !bodyOnly || r["html"] != null || r["text_body"] != null)
      .sort((a, b) => String(a["created_at"]).localeCompare(String(b["created_at"])))
      .slice(offset, offset + limit)
      .map((r) => ({ id: r["id"], user_id: r["user_id"], created_at: r["created_at"] }));
    return { data, error: null };
  }
  async nullEmailBodies(ids: string[]) {
    let count = 0;
    for (const row of this.rows("emails"))
      if (ids.includes(String(row["id"]))) {
        row["html"] = null;
        row["text_body"] = null;
        count += 1;
      }
    return { data: count, error: null };
  }
  async selectIds(
    table: string,
    filters: { op: string; column: string; value?: string }[],
    limit: number,
  ) {
    const error = this.err(table);
    if (error) return { data: [], error };
    const match = (row: Row) =>
      filters.every((f) => {
        const v = row[f.column];
        if (f.op === "eq") return String(v) === f.value;
        if (f.op === "neq") return String(v) !== f.value;
        if (f.op === "lt") return v != null && String(v) < (f.value ?? "");
        if (f.op === "notNull") return v != null;
        return v == null; // isNull
      });
    return {
      data: this.rows(table)
        .filter(match)
        .slice(0, limit)
        .map((r) => this.idOf(table, r)),
      error: null,
    };
  }
  async deleteRowsByIds(table: string, ids: string[]) {
    const error = this.err(table);
    if (error) return { data: 0, error };
    const before = this.rows(table).length;
    this.tables[table] = this.rows(table).filter((r) => !ids.includes(this.idOf(table, r)));
    return { data: before - this.rows(table).length, error: null };
  }
  async updateRowsByIds(table: string, ids: string[], values: Row) {
    let count = 0;
    for (const row of this.rows(table))
      if (ids.includes(this.idOf(table, row))) {
        Object.assign(row, values);
        count += 1;
      }
    return { data: count, error: null };
  }
  async selectUserIds(table: string, userColumn: string, userId: string, limit: number) {
    const error = this.err(table);
    if (error) return { data: [], error };
    return {
      data: this.rows(table)
        .filter((r) => r[userColumn] === userId)
        .slice(0, limit)
        .map((r) => this.idOf(table, r)),
      error: null,
    };
  }
  async countUserRows(table: string, userColumn: string, userId: string) {
    const error = this.err(table);
    if (error) return { data: 0, error };
    return { data: this.rows(table).filter((r) => r[userColumn] === userId).length, error: null };
  }
  async exportRows(
    table: string,
    _columns: readonly string[],
    userColumn: string,
    userId: string,
    limit: number,
  ) {
    const error = this.err(table);
    if (error) return { data: [], error };
    // Return full rows on purpose: the allowlist pick must strip secrets.
    return {
      data: this.rows(table)
        .filter((r) => r[userColumn] === userId)
        .slice(0, limit),
      error: null,
    };
  }
  async listSuppressions(userId: string, limit: number, offset: number) {
    const error = this.err("suppressions");
    if (error) return { data: [], error };
    return {
      data: this.rows("suppressions")
        .filter((r) => r["user_id"] === userId)
        .slice(offset, offset + limit),
      error: null,
    };
  }
  async insertSuppressionHashes(rows: { address_hash: string; reason: string }[]) {
    const error = this.err("suppression_hashes");
    if (error) return { data: null, error };
    for (const row of rows)
      if (
        !this.suppressionHashes.some(
          (h) => h.address_hash === row.address_hash && h.reason === row.reason,
        )
      )
        this.suppressionHashes.push(row);
    return { data: null, error: null };
  }
  async getOpenDeletionRequest(userId: string) {
    const error = this.err("account_deletion_requests");
    if (error) return { data: null, error };
    const open = this.rows("account_deletion_requests")
      .filter((r) => r["user_id"] === userId && ["pending", "failed"].includes(String(r["status"])))
      .at(-1);
    return { data: open ?? null, error: null };
  }
  async insertDeletionRequest(row: Row) {
    const error = this.err("account_deletion_requests");
    if (error) return { data: null, error };
    const stored = { id: `del-${++this.seq}`, ...row };
    this.seed("account_deletion_requests", [stored]);
    return { data: stored, error: null };
  }
  async updateDeletionRequest(id: string, values: Row) {
    const row = this.rows("account_deletion_requests").find((r) => r["id"] === id);
    if (!row) return { data: 0, error: null };
    Object.assign(row, values);
    return { data: 1, error: null };
  }
  async listDueDeletionRequests(nowIso: string, limit: number) {
    const error = this.err("account_deletion_requests");
    if (error) return { data: [], error };
    return {
      data: this.rows("account_deletion_requests")
        .filter(
          (r) =>
            ["pending", "failed"].includes(String(r["status"])) &&
            String(r["execute_after"]) <= nowIso,
        )
        .slice(0, limit),
      error: null,
    };
  }
  async insertPurgeRun(row: Row) {
    const error = this.err("retention_purge_runs");
    if (error) return { data: null, error };
    this.purgeRuns.push(row);
    return { data: null, error: null };
  }
  async deleteAuthUser(userId: string) {
    if (this.failAuthDelete) return { data: null, error: { message: "auth admin unavailable" } };
    this.deletedAuthUsers.push(userId);
    return { data: null, error: null };
  }
  async banAuthUser(userId: string) {
    this.bannedAuthUsers.push(userId);
    return { data: null, error: null };
  }
}

const email = (id: string, user: string, ageDays: number, body: string | null = "secret body") => ({
  id,
  user_id: user,
  from_address: "hello@example.com",
  to_addresses: ["user@example.net"],
  subject: "Reset your password",
  html: body,
  text_body: body,
  status: "sent",
  created_at: daysAgo(ageDays),
});

describe("retention rules (pure)", () => {
  it("defaults are 30d body / 365d metadata", () => {
    expect(DEFAULT_RETENTION_SETTINGS).toEqual({ bodyDays: 30, metadataDays: 365 });
    expect(resolveRetentionSettings(null)).toEqual(DEFAULT_RETENTION_SETTINGS);
  });

  it("schema enforces bounds and metadata >= body", () => {
    expect(retentionSettingsSchema.safeParse({ bodyDays: 1, metadataDays: 30 }).success).toBe(true);
    expect(retentionSettingsSchema.safeParse({ bodyDays: 90, metadataDays: 730 }).success).toBe(
      true,
    );
    expect(retentionSettingsSchema.safeParse({ bodyDays: 0, metadataDays: 365 }).success).toBe(
      false,
    );
    expect(retentionSettingsSchema.safeParse({ bodyDays: 91, metadataDays: 365 }).success).toBe(
      false,
    );
    expect(retentionSettingsSchema.safeParse({ bodyDays: 30, metadataDays: 29 }).success).toBe(
      false,
    );
    expect(retentionSettingsSchema.safeParse({ bodyDays: 60, metadataDays: 30 }).success).toBe(
      false,
    );
    expect(retentionSettingsSchema.safeParse({ bodyDays: 30.5, metadataDays: 365 }).success).toBe(
      false,
    );
  });

  it("stored rows are clamped, never trusted blindly", () => {
    expect(resolveRetentionSettings({ body_days: 9999, metadata_days: 9999 })).toEqual({
      bodyDays: 90,
      metadataDays: 730,
    });
    expect(resolveRetentionSettings({ body_days: 60, metadata_days: 30 })).toEqual({
      bodyDays: 60,
      metadataDays: 60,
    });
    expect(resolveRetentionSettings({ body_days: "x", metadata_days: null })).toEqual(
      DEFAULT_RETENTION_SETTINGS,
    );
  });

  it("due boundary: exactly at the period is due, bad timestamps never are", () => {
    expect(isRetentionDue(daysAgo(30), 30, NOW)).toBe(true);
    expect(isRetentionDue(daysAgo(29), 30, NOW)).toBe(false);
    expect(isRetentionDue("not-a-date", 30, NOW)).toBe(false);
  });

  it("deletion confirmation needs phrase + exact account email", () => {
    expect(
      accountDeletionConfirmed({ phrase: "DELETE", email: "A@Example.com" }, "a@example.com"),
    ).toBe(true);
    expect(
      accountDeletionConfirmed({ phrase: "delete", email: "a@example.com" }, "a@example.com"),
    ).toBe(false);
    expect(
      accountDeletionConfirmed({ phrase: "DELETE", email: "b@example.com" }, "a@example.com"),
    ).toBe(false);
    expect(accountDeletionConfirmed({ phrase: "DELETE", email: "a@example.com" }, null)).toBe(
      false,
    );
  });
});

function purgeFixture() {
  const db = new FakeDb();
  db.seed("retention_settings", [
    { user_id: "user-b", body_days: 90, metadata_days: 730 },
    { user_id: "user-c", body_days: 1, metadata_days: 30 },
  ]);
  db.seed("emails", [
    email("a-31", "user-a", 31), // default: body due, metadata kept
    email("a-30", "user-a", 30), // boundary: body due
    email("a-10", "user-a", 10), // kept whole
    email("a-400", "user-a", 400), // metadata due: row deleted
    email("b-31", "user-b", 31), // custom 90d: kept
    email("b-91", "user-b", 91), // custom 90d: body due
    email("c-2", "user-c", 2), // custom 1d: body due
    email("c-31", "user-c", 31), // custom metadata 30d: row deleted
  ]);
  db.seed("webhook_deliveries", [
    {
      id: "w-final",
      user_id: "user-a",
      outcome: "dead",
      payload: "p",
      next_attempt_at: null,
      created_at: daysAgo(8),
    },
    {
      id: "w-retry-live",
      user_id: "user-a",
      outcome: "retry",
      payload: "p",
      next_attempt_at: daysAhead(1),
      created_at: daysAgo(8),
    },
    {
      id: "w-retry-stale",
      user_id: "user-a",
      outcome: "retry",
      payload: "p",
      next_attempt_at: daysAgo(8),
      created_at: daysAgo(9),
    },
    {
      id: "w-old",
      user_id: "user-a",
      outcome: "delivered",
      payload: null,
      next_attempt_at: null,
      created_at: daysAgo(91),
    },
    {
      id: "w-young",
      user_id: "user-a",
      outcome: "delivered",
      payload: null,
      next_attempt_at: null,
      created_at: daysAgo(10),
    },
  ]);
  db.seed("mailbox_messages", [
    {
      id: "m-trash-old",
      user_id: "user-a",
      folder: "trash",
      trashed_at: daysAgo(31),
      created_at: daysAgo(90),
    },
    {
      id: "m-trash-young",
      user_id: "user-a",
      folder: "trash",
      trashed_at: daysAgo(10),
      created_at: daysAgo(90),
    },
    {
      id: "m-inbox-old",
      user_id: "user-a",
      folder: "inbox",
      trashed_at: null,
      created_at: daysAgo(900),
    },
  ]);
  db.seed("mcp_oauth_codes", [
    { code_hash: "code-expired", user_id: "user-a", expires_at: daysAgo(1) },
    { code_hash: "code-live", user_id: "user-a", expires_at: daysAhead(1) },
  ]);
  db.seed("mcp_oauth_tokens", [
    { token_hash: "tok-expired", user_id: "user-a", expires_at: daysAgo(31), revoked_at: null },
    {
      token_hash: "tok-revoked",
      user_id: "user-a",
      expires_at: daysAhead(30),
      revoked_at: daysAgo(31),
    },
    { token_hash: "tok-active", user_id: "user-a", expires_at: daysAhead(30), revoked_at: null },
  ]);
  return db;
}

describe("runRetentionPurge", () => {
  it("purges per-account periods; body null keeps metadata", async () => {
    const db = purgeFixture();
    const result = await runRetentionPurge({ now: NOW, db });
    expect(result.ok).toBe(true);
    expect(result.counts["metadata_deleted"]).toBe(2); // a-400, c-31
    expect(result.counts["bodies_nulled"]).toBe(4); // a-31, a-30, b-91, c-2

    const byId = Object.fromEntries(db.rows("emails").map((r) => [r["id"], r]));
    expect(byId["a-400"]).toBeUndefined();
    expect(byId["c-31"]).toBeUndefined();
    expect(byId["a-31"]!["html"]).toBeNull();
    expect(byId["a-31"]!["subject"]).toBe("Reset your password"); // metadata kept
    expect(byId["a-10"]!["html"]).toBe("secret body");
    expect(byId["b-31"]!["html"]).toBe("secret body"); // cross-account isolation
    expect(byId["b-91"]!["html"]).toBeNull();

    const hooks = Object.fromEntries(db.rows("webhook_deliveries").map((r) => [r["id"], r]));
    expect(hooks["w-final"]!["payload"]).toBeNull();
    expect(hooks["w-retry-live"]!["payload"]).toBe("p"); // still replayable
    expect(hooks["w-retry-stale"]!["payload"]).toBeNull();
    expect(hooks["w-old"]).toBeUndefined();
    expect(hooks["w-young"]).toBeDefined();

    expect(
      db
        .rows("mailbox_messages")
        .map((r) => r["id"])
        .sort(),
    ).toEqual(["m-inbox-old", "m-trash-young"]);
    expect(db.rows("mcp_oauth_codes").map((r) => r["code_hash"])).toEqual(["code-live"]);
    expect(db.rows("mcp_oauth_tokens").map((r) => r["token_hash"])).toEqual(["tok-active"]);
    expect(db.purgeRuns).toHaveLength(1);
    expect(JSON.stringify(db.purgeRuns)).not.toContain("secret body");
  });

  it("dry-run counts without mutating", async () => {
    const db = purgeFixture();
    const result = await runRetentionPurge({ now: NOW, db, dryRun: true });
    expect(result.ok).toBe(true);
    expect(result.counts["bodies_nulled"]).toBeGreaterThan(0);
    expect(db.rows("emails")).toHaveLength(8);
    expect(db.rows("emails").every((r) => r["html"] === "secret body")).toBe(true);
    expect(db.rows("webhook_deliveries")).toHaveLength(5);
  });

  it("is idempotent: second run purges nothing", async () => {
    const db = purgeFixture();
    await runRetentionPurge({ now: NOW, db });
    const second = await runRetentionPurge({ now: NOW, db });
    expect(second.ok).toBe(true);
    expect(second.counts["bodies_nulled"]).toBe(0);
    expect(second.counts["metadata_deleted"]).toBe(0);
    expect(second.counts["webhook_payloads_nulled"]).toBe(0);
    expect(second.counts["mailbox_trash_deleted"]).toBe(0);
  });

  it("batch cap bounds a run and reports hasMore", async () => {
    const db = new FakeDb();
    db.seed(
      "emails",
      Array.from({ length: 10 }, (_, i) => email(`e-${i}`, "user-a", 40)),
    );
    const result = await runRetentionPurge({ now: NOW, db, batchLimit: 3 });
    expect(result.counts["bodies_nulled"]).toBe(3);
    expect(result.hasMore).toBe(true);
    expect(db.rows("emails").filter((r) => r["html"] === null)).toHaveLength(3);
  });

  it("aborts without deleting when settings cannot be loaded", async () => {
    const db = purgeFixture();
    db.missingTables.add("retention_settings");
    const result = await runRetentionPurge({ now: NOW, db });
    expect(result.ok).toBe(false);
    expect(db.rows("emails")).toHaveLength(8);
    expect(db.rows("emails").every((r) => r["html"] === "secret body")).toBe(true);
  });
});

describe("settings server functions", () => {
  it("missing migration: defaults shown unavailable, save refuses honestly", async () => {
    const db = new FakeDb();
    db.missingTables.add("retention_settings");
    expect(await getRetentionSettingsFor("user-a", db)).toEqual({
      settings: DEFAULT_RETENTION_SETTINGS,
      persisted: false,
      available: false,
    });
    const saved = await updateRetentionSettingsFor("user-a", { bodyDays: 7, metadataDays: 90 }, db);
    expect(saved.ok).toBe(false);
  });

  it("save then read back per account", async () => {
    const db = new FakeDb();
    expect(
      (await updateRetentionSettingsFor("user-a", { bodyDays: 7, metadataDays: 90 }, db)).ok,
    ).toBe(true);
    expect(await getRetentionSettingsFor("user-a", db)).toEqual({
      settings: { bodyDays: 7, metadataDays: 90 },
      persisted: true,
      available: true,
    });
    expect((await getRetentionSettingsFor("user-b", db)).settings).toEqual(
      DEFAULT_RETENTION_SETTINGS,
    );
  });
});

function accountFixture() {
  const db = new FakeDb();
  const u = "user-a";
  db.seed("emails", [email("e-1", u, 5), email("e-other", "user-b", 5)]);
  db.seed("api_keys", [
    {
      id: "k-1",
      user_id: u,
      name: "prod",
      key_prefix: "rp_ab",
      key_hash: "HASHSECRET",
      created_at: daysAgo(5),
    },
  ]);
  db.seed("webhooks", [
    {
      id: "wh-1",
      user_id: u,
      url: "https://example.com/h",
      events: ["email.sent"],
      secret: "WHSECRET",
      created_at: daysAgo(5),
    },
  ]);
  db.seed("webhook_deliveries", [
    {
      id: "wd-1",
      user_id: u,
      event_type: "email.sent",
      payload: "PAYLOADSECRET",
      created_at: daysAgo(5),
    },
  ]);
  db.seed("domains", [
    {
      id: "d-1",
      user_id: u,
      name: "example.com",
      status: "verified",
      verification_token: "TOK",
      created_at: daysAgo(5),
    },
  ]);
  db.seed("suppressions", [
    {
      id: "s-1",
      user_id: u,
      address: "Bounced@Example.net",
      reason: "permanent_bounce",
      created_at: daysAgo(5),
    },
  ]);
  db.seed("mailbox_messages", [
    {
      id: "m-1",
      user_id: u,
      folder: "inbox",
      subject: "hi",
      body_text: "hello",
      created_at: daysAgo(5),
    },
  ]);
  db.seed("mailbox_drafts", [
    { id: "dr-1", user_id: u, subject: "draft", body: "wip", created_at: daysAgo(5) },
  ]);
  db.seed("mailbox_threads", [{ id: "t-1", user_id: u, thread_key: "hi", subject: "hi" }]);
  db.seed("mcp_oauth_codes", [{ code_hash: "c-1", user_id: u, expires_at: daysAhead(1) }]);
  db.seed("mcp_oauth_tokens", [
    { token_hash: "tok-1", user_id: u, expires_at: daysAhead(30), revoked_at: null },
  ]);
  db.seed("retention_settings", [{ user_id: u, body_days: 30, metadata_days: 365 }]);
  return db;
}

describe("account export", () => {
  it("exports owner data with secrets stripped by allowlist", async () => {
    const db = accountFixture();
    const exported = await exportAccountDataFor("user-a", "a@example.com", db, NOW);
    const json = JSON.stringify(exported);
    expect(json).not.toContain("HASHSECRET");
    expect(json).not.toContain("WHSECRET");
    expect(json).not.toContain("PAYLOADSECRET");
    expect(json).not.toContain("e-other"); // cross-account isolation
    expect(exported.sections["emails"]!.rows).toHaveLength(1);
    expect(exported.sections["api_keys"]!.rows[0]).toMatchObject({
      name: "prod",
      key_prefix: "rp_ab",
    });
    expect(exported.sections["mcp_oauth_tokens"]).toBeUndefined();
  });

  it("marks missing tables unavailable instead of omitting them", async () => {
    const db = accountFixture();
    db.missingTables.add("mailbox_messages");
    const exported = await exportAccountDataFor("user-a", "a@example.com", db, NOW);
    expect(exported.sections["mailbox_messages"]).toEqual({
      rows: [],
      truncated: false,
      unavailable: true,
    });
  });
});

describe("account deletion lifecycle", () => {
  it("request validates confirmation, sets 30d grace, is idempotent, cancels", async () => {
    const db = accountFixture();
    const bad = await requestAccountDeletionFor(
      "user-a",
      "a@example.com",
      { phrase: "DELETE", email: "x@example.com" },
      db,
      NOW,
    );
    expect(bad.ok).toBe(false);

    const ok = await requestAccountDeletionFor(
      "user-a",
      "a@example.com",
      { phrase: "DELETE", email: "a@example.com" },
      db,
      NOW,
    );
    expect(ok.ok).toBe(true);
    if (ok.ok) expect(ok.deletion!.executeAfter).toBe(daysAhead(30));
    const stored = db.rows("account_deletion_requests")[0]!;
    expect(stored["email_hash"]).toBe(hashAddress("a@example.com"));
    expect(JSON.stringify(stored)).not.toContain("a@example.com");

    const again = await requestAccountDeletionFor(
      "user-a",
      "a@example.com",
      { phrase: "DELETE", email: "a@example.com" },
      db,
      NOW,
    );
    expect(again.ok).toBe(true);
    expect(db.rows("account_deletion_requests")).toHaveLength(1);

    expect(await isAccountDeletionOpen("user-a", db)).toBe(true); // sending disabled in grace
    expect(await cancelAccountDeletionFor("user-a", db)).toEqual({ ok: true, cancelled: true });
    expect(await isAccountDeletionOpen("user-a", db)).toBe(false);
  });

  it("missing migration: request refuses honestly, send gate stays open", async () => {
    const db = accountFixture();
    db.missingTables.add("account_deletion_requests");
    const result = await requestAccountDeletionFor(
      "user-a",
      "a@example.com",
      { phrase: "DELETE", email: "a@example.com" },
      db,
      NOW,
    );
    expect(result.ok).toBe(false);
    expect(await isAccountDeletionOpen("user-a", db)).toBe(false);
  });

  it("execute deletes personal data, hashes suppressions, deletes auth user", async () => {
    const db = accountFixture();
    await requestAccountDeletionFor(
      "user-a",
      "a@example.com",
      { phrase: "DELETE", email: "a@example.com" },
      db,
      NOW,
    );
    const request = db.rows("account_deletion_requests")[0]!;
    const outcome = await executeAccountDeletion(request, db, new Date(daysAhead(31)));

    expect(outcome.status).toBe("completed");
    expect(db.deletedAuthUsers).toEqual(["user-a"]);
    expect(db.suppressionHashes).toEqual([
      { address_hash: hashAddress("bounced@example.net"), reason: "permanent_bounce" },
    ]);
    for (const table of [
      "api_keys",
      "webhooks",
      "domains",
      "suppressions",
      "mailbox_messages",
      "mcp_oauth_tokens",
      "retention_settings",
    ])
      expect(db.rows(table).filter((r) => r["user_id"] === "user-a")).toHaveLength(0);
    expect(db.rows("emails").map((r) => r["id"])).toEqual(["e-other"]); // other account untouched
    expect(db.rows("account_deletion_requests")[0]!["status"]).toBe("completed");
  });

  it("billing rows retained: personal data deleted, auth banned not deleted", async () => {
    const db = accountFixture();
    db.seed("payment_requests", [
      {
        id: "p-1",
        user_id: "user-a",
        plan: "starter",
        rail: "whop",
        amount: 9,
        currency: "USD",
        status: "paid",
        created_at: daysAgo(5),
      },
    ]);
    db.seed("account_plans", [
      { user_id: "user-a", plan: "starter", status: "active", source: "payment" },
    ]);
    await requestAccountDeletionFor(
      "user-a",
      "a@example.com",
      { phrase: "DELETE", email: "a@example.com" },
      db,
      NOW,
    );
    const outcome = await executeAccountDeletion(
      db.rows("account_deletion_requests")[0]!,
      db,
      new Date(daysAhead(31)),
    );

    expect(outcome.status).toBe("personal_data_deleted_billing_retained");
    expect(db.deletedAuthUsers).toEqual([]);
    expect(db.bannedAuthUsers).toEqual(["user-a"]);
    expect(db.rows("payment_requests")).toHaveLength(1);
    expect(db.rows("emails").filter((r) => r["user_id"] === "user-a")).toHaveLength(0);
  });

  it("auth-delete failure stays pending and retries cleanly", async () => {
    const db = accountFixture();
    db.failAuthDelete = true;
    await requestAccountDeletionFor(
      "user-a",
      "a@example.com",
      { phrase: "DELETE", email: "a@example.com" },
      db,
      NOW,
    );
    const first = await executeAccountDeletion(
      db.rows("account_deletion_requests")[0]!,
      db,
      new Date(daysAhead(31)),
    );
    expect(first.status).toBe("pending");
    expect(first.error).toContain("auth user delete failed");

    db.failAuthDelete = false;
    const second = await executeAccountDeletion(
      db.rows("account_deletion_requests")[0]!,
      db,
      new Date(daysAhead(32)),
    );
    expect(second.status).toBe("completed");
    expect(db.deletedAuthUsers).toEqual(["user-a"]);
  });

  it("purge executes only due deletions", async () => {
    const db = accountFixture();
    await requestAccountDeletionFor(
      "user-a",
      "a@example.com",
      { phrase: "DELETE", email: "a@example.com" },
      db,
      NOW,
    );
    const early = await runRetentionPurge({ now: NOW, db });
    expect(early.counts["account_deletions_due"]).toBe(0);
    expect(db.deletedAuthUsers).toEqual([]);

    const due = await runRetentionPurge({ now: new Date(daysAhead(31)), db });
    expect(due.counts["account_deletions_executed"]).toBe(1);
    expect(db.deletedAuthUsers).toEqual(["user-a"]);
  });
});
