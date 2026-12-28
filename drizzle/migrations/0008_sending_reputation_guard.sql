alter table public.emails add column if not exists reputation_event text
  check (reputation_event in ('hard_bounce', 'complaint'));
comment on column public.emails.reputation_event is
  'Sticky, server-written. Unlike status it survives later delivery events, and unlike suppressions the owner cannot delete it.';

update public.emails e
   set reputation_event = case when s.reason = 'complaint' then 'complaint' else 'hard_bounce' end
  from public.suppressions s
 where s.email_id = e.id and s.reason in ('permanent_bounce', 'complaint') and e.reputation_event is null;

create or replace function public.replay_sending_health(p_user uuid)
returns jsonb
language sql
stable
security invoker
set search_path = public
as $$
  select jsonb_build_object(
    'handed_off', count(*) filter (where provider_id is not null),
    'hard_bounces', count(*) filter (where reputation_event = 'hard_bounce'),
    'complaints', count(*) filter (where reputation_event = 'complaint'))
  from public.emails
  where user_id = p_user and created_at > now() - interval '7 days';
$$;
revoke all on function public.replay_sending_health(uuid) from public, anon, authenticated;
grant execute on function public.replay_sending_health(uuid) to service_role;

create or replace function public.replay_reverse_payment(p_request uuid)
returns text
language plpgsql
security invoker
set search_path = public
as $$
declare
  req record;
begin
  select id, user_id, plan, status into req
    from public.payment_requests where id = p_request for update;
  if not found then return 'not_found'; end if;
  if req.status = 'refunded' then return 'duplicate'; end if;

  -- Same per-account lock as replay_claim_send: no send can spend these
  -- credits while they are being taken back.
  perform pg_advisory_xact_lock(hashtextextended(req.user_id::text, 0));
  update public.credit_grants set remaining = 0, expires_at = least(expires_at, now())
   where payment_request_id = req.id;
  -- Second branch: plans activated by code that did not record the request.
  update public.account_plans set status = 'cancelled', updated_at = now()
   where source = 'payment'
     and (payment_request_id = req.id
       or (payment_request_id is null and user_id = req.user_id
           and req.status = 'activated' and plan = replace(req.plan, '_yearly', '')));
  update public.payment_requests set status = 'refunded', updated_at = now()
   where id = req.id;
  return 'ok';
end;
$$;