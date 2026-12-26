-- Login guard failure ledger (26 Dec 2026). Applied via Lovable
-- query_database, not hand-edited into supabase/migrations/.
-- Hashed email/IP only: no PII, no passwords. RLS on with no policies:
-- service-role server code only, anon/authenticated get nothing.
create table if not exists public.auth_login_attempts (
  id uuid primary key default gen_random_uuid(),
  email_hash text not null,
  ip_hash text not null,
  success boolean not null,
  created_at timestamptz not null default now()
);
create index if not exists auth_login_attempts_email_idx
  on public.auth_login_attempts (email_hash, created_at desc);
create index if not exists auth_login_attempts_ip_idx
  on public.auth_login_attempts (ip_hash, created_at desc);
create index if not exists auth_login_attempts_created_idx
  on public.auth_login_attempts (created_at);
alter table public.auth_login_attempts enable row level security;
