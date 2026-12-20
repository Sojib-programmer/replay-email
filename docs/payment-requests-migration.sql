-- Replay payment requests (Whop / Contra / EPS). Idempotent.
-- Apply via Lovable, verify table exists. NOT applied by code build.
-- Also widens account_plans.source to allow 'payment'.
create table if not exists public.payment_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  plan text not null check (plan in ('starter','growth')),
  rail text not null check (rail in ('whop','contra','eps')),
  amount numeric not null check (amount > 0),
  currency text not null check (currency in ('USD','BDT')),
  status text not null default 'requested'
    check (status in ('requested','paid','activated','failed','cancelled')),
  provider_event_id text unique,
  proof_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists payment_requests_user_idx
  on public.payment_requests (user_id, created_at desc);
alter table public.payment_requests enable row level security;
drop policy if exists payment_requests_owner_read on public.payment_requests;
create policy payment_requests_owner_read on public.payment_requests
  for select using (auth.uid() = user_id);
grant select on public.payment_requests to authenticated;
grant all on public.payment_requests to service_role;

alter table public.account_plans drop constraint if exists account_plans_source_check;
alter table public.account_plans add constraint account_plans_source_check
  check (source in ('coupon','manual','checkout','payment'));
notify pgrst, 'reload schema';
