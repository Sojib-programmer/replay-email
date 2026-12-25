-- Replay retention & account deletion (25 Dec 2026).
-- PREPARED, NOT APPLIED. Apply via Lovable query_database (schema owner);
-- do not hand-edit supabase/migrations/ or drizzle/ (AGENTS.md).
-- Idempotent. Periods are the DATA_RETENTION_MATRIX.md proposals
-- (body 30d default 1-90, metadata 365d default 30-730) and need founder
-- approval before REPLAY_RETENTION_ENABLED=true. Deploying code alone
-- deletes nothing: the purge worker is env-gated and cron-scheduled.
--
-- After applying: deploy code, schedule daily POST
-- /api/public/retention-worker with the cron secret, run
-- {"dryRun":true} and inspect counts, then set
-- REPLAY_RETENTION_ENABLED=true. Only then update public retention copy.

-- Per-account retention settings. No row = defaults (30 / 365).
create table if not exists public.retention_settings (
  user_id uuid primary key references auth.users(id) on delete cascade,
  body_days int not null default 30 check (body_days between 1 and 90),
  metadata_days int not null default 365 check (metadata_days between 30 and 730),
  updated_at timestamptz not null default now(),
  check (metadata_days >= body_days)
);
alter table public.retention_settings enable row level security;
drop policy if exists retention_settings_owner_read on public.retention_settings;
create policy retention_settings_owner_read on public.retention_settings
  for select using (auth.uid() = user_id);
grant select on public.retention_settings to authenticated;
grant all on public.retention_settings to service_role;

-- Account deletion requests. user_id is deliberately NOT a foreign key:
-- the audit row must outlive the auth user. email_hash only, never the
-- plaintext address. detail holds counts only.
create table if not exists public.account_deletion_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  email_hash text not null,
  status text not null default 'pending' check (status in (
    'pending', 'cancelled', 'failed', 'completed',
    'personal_data_deleted_billing_retained'
  )),
  requested_at timestamptz not null default now(),
  execute_after timestamptz not null,
  completed_at timestamptz,
  detail jsonb
);
create unique index if not exists account_deletion_open_uidx
  on public.account_deletion_requests (user_id)
  where status in ('pending', 'failed');
create index if not exists account_deletion_due_idx
  on public.account_deletion_requests (execute_after)
  where status in ('pending', 'failed');
alter table public.account_deletion_requests enable row level security;
drop policy if exists account_deletion_owner_read on public.account_deletion_requests;
create policy account_deletion_owner_read on public.account_deletion_requests
  for select using (auth.uid() = user_id);
grant select on public.account_deletion_requests to authenticated;
grant all on public.account_deletion_requests to service_role;

-- Counts-only purge audit (no bodies, subjects or addresses, ever).
create table if not exists public.retention_purge_runs (
  id uuid primary key default gen_random_uuid(),
  started_at timestamptz not null,
  finished_at timestamptz not null,
  dry_run boolean not null default false,
  counts jsonb not null default '{}'::jsonb,
  errors jsonb not null default '[]'::jsonb
);
create index if not exists retention_purge_runs_started_idx
  on public.retention_purge_runs (started_at desc);
alter table public.retention_purge_runs enable row level security;
grant all on public.retention_purge_runs to service_role;

-- Suppressions survive account deletion only as SHA-256 hashes + reason,
-- so deletion never silently re-enables mail to bounced/complained
-- addresses. Lawful basis/period for this table is a counsel gate.
create table if not exists public.suppression_hashes (
  address_hash text not null,
  reason text not null,
  created_at timestamptz not null default now(),
  primary key (address_hash, reason)
);
alter table public.suppression_hashes enable row level security;
grant all on public.suppression_hashes to service_role;

-- Mailbox trash retention counts from entering trash, not creation.
-- Existing trash gets a fresh 30 days from migration time (unknown
-- trash-entry date must not cause instant purge on enable).
alter table public.mailbox_messages
  add column if not exists trashed_at timestamptz;
update public.mailbox_messages
  set trashed_at = now()
  where folder = 'trash' and trashed_at is null;
create index if not exists mailbox_messages_trash_idx
  on public.mailbox_messages (trashed_at)
  where folder = 'trash';

-- Purge scan indexes (oldest-first candidate scans).
create index if not exists emails_created_idx
  on public.emails (created_at);
create index if not exists emails_body_retention_idx
  on public.emails (created_at)
  where html is not null or text_body is not null;
create index if not exists webhook_deliveries_created_idx
  on public.webhook_deliveries (created_at);
create index if not exists webhook_deliveries_payload_idx
  on public.webhook_deliveries (created_at)
  where payload is not null;
create index if not exists mcp_oauth_codes_expires_idx
  on public.mcp_oauth_codes (expires_at);
create index if not exists mcp_oauth_tokens_expires_idx
  on public.mcp_oauth_tokens (expires_at);

notify pgrst, 'reload schema';
