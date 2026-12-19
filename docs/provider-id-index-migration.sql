-- APPLIED 19 Dec 2026 via Lovable; verified provider_idx=1 in DB.
-- Originally proposal only. Re-apply is idempotent.
-- Do not hand-edit supabase/migrations/ or drizzle/. Idempotent.
--
-- Why: SES bounce/complaint/delivery intake (applySesEvent) looks emails up
-- by provider_id on every SNS event; without an index that is a seq scan
-- that grows with the log. Monthly quota counting filters by
-- (user_id, created_at) on every paid send.
-- Verify after apply: select indexname from pg_indexes
--   where tablename = 'emails' and indexname like 'emails_%_idx';

create index if not exists emails_provider_id_idx
  on public.emails (provider_id)
  where provider_id is not null;

create index if not exists emails_user_created_idx
  on public.emails (user_id, created_at desc);

notify pgrst, 'reload schema';
