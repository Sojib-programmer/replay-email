-- Yearly pack (28 Dec 2026): Launch $90/yr, Starter $190/yr, Growth $490/yr
-- (10x monthly, 2 months free; 365 days, same monthly quota).
-- Widen payment_requests plan check only; account_plans still stores the
-- base plan (launch/starter/growth) with a 365-day current_period_end.
-- Idempotent.
alter table public.payment_requests drop constraint if exists payment_requests_plan_check;
alter table public.payment_requests add constraint payment_requests_plan_check
  check (plan in ('launch','starter','growth','launch_yearly','starter_yearly','growth_yearly','pack5k','pack15k'));
