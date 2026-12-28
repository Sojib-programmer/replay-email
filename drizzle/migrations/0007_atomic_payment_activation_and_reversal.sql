alter table public.account_plans
  add column if not exists payment_request_id uuid
  references public.payment_requests(id) on delete set null;
create index if not exists account_plans_payment_request_id_idx
  on public.account_plans (payment_request_id);

-- Grant + status change in one transaction, under a lock on the request, so
-- a refund arriving at the same moment can never be overtaken by the grant.
create or replace function public.replay_activate_payment(
  p_request uuid, p_event_id text, p_base_plan text, p_credits integer, p_period_end timestamptz)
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
  if req.status = 'activated' then return 'duplicate'; end if;
  if req.status not in ('requested', 'paid') then return 'bad_state'; end if;

  if p_credits is not null then
    insert into public.credit_grants (user_id, pack, credits, remaining, expires_at, payment_request_id)
    values (req.user_id, req.plan, p_credits, p_credits, p_period_end, req.id)
    on conflict (payment_request_id) do nothing;
  else
    insert into public.account_plans
      (user_id, plan, status, source, current_period_end, payment_request_id, updated_at)
    values (req.user_id, p_base_plan, 'active', 'payment', p_period_end, req.id, now())
    on conflict (user_id) do update set
      plan = excluded.plan, status = excluded.status, source = excluded.source,
      current_period_end = excluded.current_period_end,
      payment_request_id = excluded.payment_request_id, updated_at = excluded.updated_at;
  end if;

  update public.payment_requests
     set status = 'activated', provider_event_id = p_event_id, updated_at = now()
   where id = req.id;
  return 'ok';
end;
$$;

-- Refund/dispute: close the request for good and take back what it bought.
create or replace function public.replay_reverse_payment(p_request uuid)
returns text
language plpgsql
security invoker
set search_path = public
as $$
declare
  req record;
begin
  select id, user_id, status into req
    from public.payment_requests where id = p_request for update;
  if not found then return 'not_found'; end if;
  if req.status = 'refunded' then return 'duplicate'; end if;

  -- Same per-account lock as replay_claim_send: no send can spend these
  -- credits while they are being taken back.
  perform pg_advisory_xact_lock(hashtextextended(req.user_id::text, 0));
  update public.credit_grants set remaining = 0, expires_at = least(expires_at, now())
   where payment_request_id = req.id;
  update public.account_plans set status = 'cancelled', updated_at = now()
   where payment_request_id = req.id and source = 'payment';
  update public.payment_requests set status = 'refunded', updated_at = now()
   where id = req.id;
  return 'ok';
end;
$$;

revoke all on function public.replay_activate_payment(uuid, text, text, integer, timestamptz) from public, anon, authenticated;
revoke all on function public.replay_reverse_payment(uuid) from public, anon, authenticated;
grant execute on function public.replay_activate_payment(uuid, text, text, integer, timestamptz) to service_role;
grant execute on function public.replay_reverse_payment(uuid) to service_role;