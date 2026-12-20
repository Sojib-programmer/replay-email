-- Pay-as-you-go credit packs $5/5k, $10/15k (21 Dec 2026). Idempotent.
-- Apply via Lovable query tool; not in Drizzle history.
alter table public.account_plans drop constraint if exists account_plans_plan_check;
alter table public.account_plans add constraint account_plans_plan_check
  check (plan in ('trial','launch','starter','growth'));
alter table public.coupons drop constraint if exists coupons_plan_check;
alter table public.coupons add constraint coupons_plan_check
  check (plan in ('launch','starter','growth'));
alter table public.payment_requests drop constraint if exists payment_requests_plan_check;
alter table public.payment_requests add constraint payment_requests_plan_check
  check (plan in ('launch','starter','growth','pack5k','pack15k'));

create table if not exists public.credit_grants (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  pack text not null check (pack in ('pack5k','pack15k')),
  credits int not null check (credits > 0),
  remaining int not null check (remaining >= 0),
  expires_at timestamptz not null,
  payment_request_id uuid unique references public.payment_requests(id),
  created_at timestamptz not null default now()
);
create index if not exists credit_grants_user_idx
  on public.credit_grants (user_id, expires_at) where remaining > 0;
alter table public.credit_grants enable row level security;
drop policy if exists credit_grants_owner_read on public.credit_grants;
create policy credit_grants_owner_read on public.credit_grants
  for select using (auth.uid() = user_id);
grant select on public.credit_grants to authenticated;
grant all on public.credit_grants to service_role;

-- Claim: credits consumed only beyond quota, oldest grant first, atomic
-- under the same per-account advisory lock. Duplicate/rate-limited sends
-- consume nothing. Credits consumed on accepted send.
create or replace function public.replay_claim_send(
  p_user uuid, p_api_key uuid, p_idempotency_key text, p_from text,
  p_to text[], p_cc text[], p_bcc text[], p_subject text, p_html text,
  p_text text, p_recipient_count int, p_quota int,
  p_quota_start timestamptz, p_quota_end timestamptz, p_rate_max int
) returns jsonb language plpgsql security definer set search_path = public as $$
declare
  existing record; recent int; used int; need int; bal int;
  g record; take int; new_id uuid; new_created timestamptz;
begin
  perform pg_advisory_xact_lock(hashtextextended(p_user::text, 0));
  if p_idempotency_key is not null then
    select id, status, created_at into existing from public.emails
      where user_id = p_user and idempotency_key = p_idempotency_key;
    if found then
      if existing.created_at > now() - interval '24 hours' then
        return jsonb_build_object('verdict','duplicate','id',existing.id,
          'status',existing.status,'created_at',existing.created_at);
      end if;
      update public.emails set idempotency_key = null where id = existing.id;
    end if;
  end if;
  select count(*) into recent from public.emails
    where user_id = p_user and created_at > now() - interval '60 seconds';
  if recent >= p_rate_max then
    return jsonb_build_object('verdict','rate_limited');
  end if;
  select coalesce(sum(recipient_count),0) into used from public.emails
    where user_id = p_user and created_at >= p_quota_start and created_at < p_quota_end;
  need := greatest(0, used + p_recipient_count - p_quota);
  if need > 0 then
    select coalesce(sum(remaining),0) into bal from public.credit_grants
      where user_id = p_user and remaining > 0 and expires_at > now();
    if need > bal then
      return jsonb_build_object('verdict','quota_reached','used',used,'credits',bal);
    end if;
    for g in select id, remaining from public.credit_grants
      where user_id = p_user and remaining > 0 and expires_at > now()
      order by expires_at asc, created_at asc loop
      exit when need <= 0;
      take := least(need, g.remaining);
      update public.credit_grants set remaining = remaining - take where id = g.id;
      need := need - take;
    end loop;
  end if;
  insert into public.emails (user_id, api_key_id, from_address, to_addresses,
    cc_addresses, bcc_addresses, recipient_count, idempotency_key, subject,
    html, text_body, status)
  values (p_user, p_api_key, p_from, p_to, coalesce(p_cc,'{}'),
    coalesce(p_bcc,'{}'), p_recipient_count, p_idempotency_key, p_subject,
    p_html, p_text, 'queued')
  returning id, created_at into new_id, new_created;
  return jsonb_build_object('verdict','ok','id',new_id,'created_at',new_created);
end; $$;
revoke all on function public.replay_claim_send(uuid,uuid,text,text,text[],text[],text[],text,text,text,int,int,timestamptz,timestamptz,int) from public, anon, authenticated;
grant execute on function public.replay_claim_send(uuid,uuid,text,text,text[],text[],text[],text,text,text,int,int,timestamptz,timestamptz,int) to service_role;
notify pgrst, 'reload schema';
