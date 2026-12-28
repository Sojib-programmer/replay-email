alter table public.webhooks add column if not exists verified_at timestamptz;
update public.webhooks set verified_at = created_at where verified_at is null;
comment on column public.webhooks.verified_at is
  'Server-written once the endpoint proved it wants the events. Null = never sent any event.';

-- No foreign key on webhook_id: rows must outlive a deleted webhook, or
-- delete-and-recreate would reset the hourly limit on challenge requests.
create table public.webhook_challenges (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  webhook_id uuid not null,
  code_hash text not null,
  created_at timestamptz not null default now()
);
create index webhook_challenges_user_idx on public.webhook_challenges (user_id, created_at desc);
create index webhook_challenges_webhook_idx on public.webhook_challenges (webhook_id, created_at desc);
revoke all on public.webhook_challenges from anon, authenticated;
grant all on public.webhook_challenges to service_role;
alter table public.webhook_challenges enable row level security;

-- Takes one of the account's hourly challenge slots, or returns false.
create or replace function public.replay_claim_webhook_challenge(
  p_user uuid, p_webhook uuid, p_code_hash text, p_max integer)
returns boolean
language plpgsql
security invoker
set search_path = public
as $$
begin
  perform pg_advisory_xact_lock(hashtextextended('webhook-challenge:' || p_user::text, 0));
  delete from public.webhook_challenges where created_at < now() - interval '1 day';
  if (select count(*) from public.webhook_challenges
       where user_id = p_user and created_at > now() - interval '1 hour') >= p_max then
    return false;
  end if;
  insert into public.webhook_challenges (user_id, webhook_id, code_hash)
  values (p_user, p_webhook, p_code_hash);
  return true;
end;
$$;
revoke all on function public.replay_claim_webhook_challenge(uuid, uuid, text, integer) from public, anon, authenticated;
grant execute on function public.replay_claim_webhook_challenge(uuid, uuid, text, integer) to service_role;

create or replace function public.replay_bare_address(p text)
returns text language sql immutable
set search_path = public
as $$ select lower(btrim(coalesce(substring(p from '<([^<>]+)>\s*$'), p))) $$;

-- replay_claim_send for unpaid accounts: same claim, plus a cap on distinct
-- outside recipients per rolling 24 hours, checked under the same lock.
create or replace function public.replay_claim_send_capped(
  p_user uuid, p_api_key uuid, p_idempotency_key text, p_from text,
  p_to text[], p_cc text[], p_bcc text[], p_subject text, p_html text, p_text text,
  p_recipient_count integer, p_quota integer, p_quota_start timestamptz,
  p_quota_end timestamptz, p_rate_max integer,
  p_outside_cap integer, p_own_email text, p_own_domains text[])
returns jsonb
language plpgsql
security invoker
set search_path = public
as $$
declare
  outside integer;
  added integer;
begin
  perform pg_advisory_xact_lock(hashtextextended(p_user::text, 0));
  -- A repeat of an accepted send is answered by replay_claim_send below.
  if p_idempotency_key is null or not exists (
    select 1 from public.emails where user_id = p_user
      and idempotency_key = p_idempotency_key and created_at > now() - interval '24 hours'
  ) then
    with fresh as (
      select distinct public.replay_bare_address(a) addr
        from unnest(p_to || coalesce(p_cc, '{}') || coalesce(p_bcc, '{}')) a
    ), past as (
      select distinct public.replay_bare_address(a) addr
        from public.emails e, unnest(e.to_addresses || e.cc_addresses || e.bcc_addresses) a
       where e.user_id = p_user and e.created_at > now() - interval '24 hours'
    ), tagged as (
      select addr, false is_past from fresh union all select addr, true from past
    ), counted as (
      select addr, bool_or(is_past) seen from tagged
       where addr is distinct from lower(p_own_email)
         and not (split_part(addr, '@', 2) = any (coalesce(p_own_domains, '{}')))
       group by addr
    )
    select count(*), count(*) filter (where not seen) into outside, added from counted;
    if added > 0 and outside > p_outside_cap then
      return jsonb_build_object('verdict', 'recipient_cap');
    end if;
  end if;
  return public.replay_claim_send(p_user, p_api_key, p_idempotency_key, p_from, p_to, p_cc,
    p_bcc, p_subject, p_html, p_text, p_recipient_count, p_quota, p_quota_start,
    p_quota_end, p_rate_max);
end;
$$;
revoke all on function public.replay_bare_address(text) from public, anon, authenticated;
grant execute on function public.replay_bare_address(text) to service_role;
revoke all on function public.replay_claim_send_capped(uuid, uuid, text, text, text[], text[], text[], text, text, text, integer, integer, timestamptz, timestamptz, integer, integer, text, text[]) from public, anon, authenticated;
grant execute on function public.replay_claim_send_capped(uuid, uuid, text, text, text[], text[], text[], text, text, text, integer, integer, timestamptz, timestamptz, integer, integer, text, text[]) to service_role;