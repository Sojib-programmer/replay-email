-- Apply via Lovable (schema owner). IDEMPOTENT: safe to re-run if a previous
-- attempt partially applied (14 Dec 2026 live check: none of the 3 tables
-- existed, so billing redeem failed). Do not hand-edit supabase/migrations/.
-- Coupon ewsrdtfyg: 100% free Starter activation, 30 days, seeded by SHA-256
-- hash only (plaintext never stored). Change duration/max before applying if
-- Sojib wants a different term.

create table if not exists public.account_plans (
  user_id uuid primary key references auth.users (id) on delete cascade,
  plan text not null check (plan in ('trial', 'starter', 'growth')),
  status text not null default 'active' check (status in ('active', 'expired', 'cancelled')),
  source text not null check (source in ('coupon', 'manual', 'checkout')),
  coupon_id uuid,
  current_period_end timestamptz, -- null = no expiry (manual grant)
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.coupons (
  id uuid primary key default gen_random_uuid(),
  code_hash text not null unique, -- SHA-256 hex of lower-cased code
  plan text not null check (plan in ('starter', 'growth')),
  percent_off int not null check (percent_off between 1 and 100),
  duration_days int not null default 30 check (duration_days > 0),
  max_redemptions int check (max_redemptions > 0), -- null = unlimited
  redeemed_count int not null default 0,
  expires_at timestamptz,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.coupon_redemptions (
  id uuid primary key default gen_random_uuid(),
  coupon_id uuid not null references public.coupons (id),
  user_id uuid not null unique references auth.users (id) on delete cascade, -- one per account
  domain text not null unique, -- one per verified domain
  redeemed_at timestamptz not null default now()
);

do $$ begin
  alter table public.account_plans
    add constraint account_plans_coupon_fk
    foreign key (coupon_id) references public.coupons (id);
exception when duplicate_object then null;
end $$;

-- RLS: owner reads own plan/redemption; all writes via service role
-- (dashboard.functions.ts + requireSupabaseAuth). Coupons: no client access.
alter table public.account_plans enable row level security;
alter table public.coupons enable row level security;
alter table public.coupon_redemptions enable row level security;

drop policy if exists "owner reads plan" on public.account_plans;
create policy "owner reads plan" on public.account_plans
  for select using (auth.uid() = user_id);
drop policy if exists "owner reads redemption" on public.coupon_redemptions;
create policy "owner reads redemption" on public.coupon_redemptions
  for select using (auth.uid() = user_id);

grant select on public.account_plans, public.coupon_redemptions to authenticated;
grant all on public.account_plans, public.coupons, public.coupon_redemptions to service_role;

-- Seed: ewsrdtfyg = 100% off Starter, 30 days, max 100 redemptions.
insert into public.coupons (code_hash, plan, percent_off, duration_days, max_redemptions)
values ('1e8dd309917039d684dbb46089461f377ee44fcde79b4634350e362fb6452eb8', 'starter', 100, 30, 100)
on conflict (code_hash) do nothing;

-- Make PostgREST see the new tables immediately.
notify pgrst, 'reload schema';
