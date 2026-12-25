# Replay — Retention & Deletion Design + Matrix (Milestone 2)
Status: IMPLEMENTED IN CODE 2026-12-25, NOT IN FORCE, NOT published. Current live truth remains (verified 2026-12-21): message bodies + logs retained while account active, no automatic expiry; deletion manual written request; backups expire on provider cycles (period unverified). The periods below are still PROPOSALS requiring founder approval (Gate: retention periods) + counsel review. They take effect only after ALL of: (1) founder approves periods, (2) `docs/retention-deletion-migration.sql` applied via Lovable, (3) code deployed, (4) daily cron scheduled on `/api/public/retention-worker`, (5) `REPLAY_RETENTION_ENABLED=true` set (real purges are env-gated; dry-run counts work before that), (6) a dry-run + first real run verified against `retention_purge_runs`. Do not publish these periods in public copy until then; `/data-retention` copy stays as-is until step 6.

## Principles
1. Body ≠ metadata: bodies carry OTP/reset links/PII — shortest life. Metadata needed for delivery proof, billing disputes, abuse.
2. Suppressions outlive logs: deleting a suppression re-enables harmful mail; keep hashed/minimal where lawful.
3. Customer-configurable within floor/ceiling; default is the proposal below.
4. Deletion must be verifiable: job log with counts, no body content in logs.
5. Legal hold / abuse evidence exception, documented per case, time-boxed.

## Proposed matrix (approval pending)
| Data | Store (verified) | Proposed retention | Deletion trigger | Notes |
|---|---|---|---|---|
| Message body (html/text) | `emails` | 30 days default (config 1–90) | Auto-expiry job nulls body, keeps metadata | Highest risk; reset/OTP links die fast |
| Message metadata (from/to/cc/bcc/subject/status/provider id/timestamps/recipient_count) | `emails` | 12 months | Auto-delete row | Subject may contain PII — consider 6 months |
| Delivery/bounce/complaint events | `emails` status + SNS intake | With metadata, 12 months | With row | Aggregate stats may persist anonymised |
| Webhook deliveries (payload on retry rows) | `webhook_deliveries` | 90 days; payload nulled after final attempt +7 days | Auto | Payload duplicates body — treat as body |
| Suppressions | `suppressions` | Until customer removes; on account closure keep hashed address + reason [COUNSEL: lawful basis/period] | Manual/customer | Never auto-expire silently |
| Mailbox messages/drafts/threads | `mailbox_*` | While account active; trash auto-purge 30 days [PROPOSED]; drafts until sent/deleted | Customer + closure | Inbound receiving not live yet |
| API key hashes / webhook secrets | `api_keys`, `webhooks` | Until revoked/deleted; hash removed on delete (verified UI path) | Customer | Secret show-once, rotate supported |
| MCP OAuth clients/codes/tokens | `mcp_oauth_*` | Codes minutes; tokens until expiry/revoke [VERIFY TTL in code before publish] | Expiry/revoke | Scoped, revocable |
| Account profile / domains | Supabase auth + `domains` | While active; delete on closure +30 days grace [PROPOSED] | Closure request | Grace allows undo/export |
| Payment requests / plan / coupon | `payment_requests`, `account_plans`, `coupons*` | Billing records per tax law of contracting entity [GATE B/E — period unknown] | Legal schedule | No card data on Replay (hosted rails) |
| Security/abuse logs | Provider + app logs [INVENTORY PENDING] | 90 days [PROPOSED] | Auto | IPs/device — verify what exists first |
| Backups | Lovable/Supabase provider | Provider cycle [UNVERIFIED — obtain written period] | Provider expiry | Deletion propagates only after cycle; disclose honestly |

## Engineering implementation (built 2026-12-25, not in force — see Status)
- `src/lib/retention.ts` (pure rules) + `src/lib/retention.server.ts` (injectable DB adapter, unit-tested with in-memory fake in `src/test/retention.test.ts`).
- `retention_settings` per account: body_days (1–90, default 30), metadata_days (30–730, default 365, ≥ body_days); no row = defaults. Plan-based ceiling still [FOUNDER] — not implemented.
- Daily idempotent purge `POST /api/public/retention-worker` (cron-secret like retry-worker, real runs env-gated): metadata rows deleted past metadata_days, bodies nulled past body_days (metadata kept), webhook payloads nulled 7 days after final/stale attempt, webhook rows deleted at 90 days, mailbox trash purged 30 days after `trashed_at`, expired MCP codes and 30-day-old expired/revoked tokens deleted, due account deletions executed. Batch/scan caps with `hasMore`, dry-run counts, counts-only `retention_purge_runs` audit. No advisory lock: every step re-selects still-due rows, so concurrent/restarted runs are safe (deletes/nulls are idempotent).
- Account deletion (Settings UI + server functions): typed DELETE + exact account email → 30-day grace (sending disabled via `acceptEmail` gate, cancel + export available) → cascade delete of personal tables (children first) → verification counts (0 rows) → suppressions moved to `suppression_hashes` (SHA-256 + reason) → billing tables (`payment_requests`, `credit_grants`, `coupon_redemptions`, `account_plans`) retained: with billing rows the auth user is banned, not deleted, status `personal_data_deleted_billing_retained`; without billing the auth user is deleted, status `completed`. Audit row holds email hash + counts only. Confirmation email NOT built [requires proven sending identity].
- Account export (Settings): owner-scoped JSON, allowlisted columns (no key hashes, webhook secrets, MCP tokens/codes, webhook payloads), 1000-row/section cap with `truncated` flag, missing tables marked `unavailable`.
- NOT built: customer-initiated per-message/date-range log deletion; plan ceilings; legal-hold flag; security/abuse log retention (inventory still pending); backup-period disclosure update.
- Migration via Lovable only (house rule): `docs/retention-deletion-migration.sql` (prepared, not applied).

## Gates
Founder: approve periods + grace + plan ceilings. Counsel: suppression/billing retention, subject-line PII. Ops: provider backup period in writing. Until then live copy stays as-is (honest: no auto-expiry yet).
