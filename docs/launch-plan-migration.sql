-- Launch $9/10k plan (21 Dec 2026): widen plan checks. Idempotent.
-- Apply via Lovable query tool; not recorded in Drizzle migrations.
alter table public.account_plans drop constraint if exists account_plans_plan_check;
alter table public.account_plans add constraint account_plans_plan_check
  check (plan in ('trial','launch','starter','growth'));
alter table public.coupons drop constraint if exists coupons_plan_check;
alter table public.coupons add constraint coupons_plan_check
  check (plan in ('launch','starter','growth'));
alter table public.payment_requests drop constraint if exists payment_requests_plan_check;
alter table public.payment_requests add constraint payment_requests_plan_check
  check (plan in ('launch','starter','growth'));
notify pgrst, 'reload schema';
