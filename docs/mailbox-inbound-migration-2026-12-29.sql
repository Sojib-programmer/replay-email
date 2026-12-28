-- Inbound receiving build (29 Dec 2026). Idempotent, additive.
-- Apply via Lovable query_database. Ingest falls back gracefully
-- pre-migration, so order vs deploy does not break storing mail.
alter table public.mailbox_messages
  add column if not exists cc_addresses text[] not null default '{}',
  add column if not exists virus_verdict text,
  add column if not exists auth_verdicts jsonb,
  add column if not exists attachments_meta jsonb not null default '[]'::jsonb;
notify pgrst, 'reload schema';
