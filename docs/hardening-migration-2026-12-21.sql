-- Replay hardening gates (21 Dec 2026 audit P1): durable idempotency,
-- rate limit, quota accounting, recipient counts, delivery/webhook retry.
-- Apply via Lovable query_database. Idempotent. Do not hand-edit
-- supabase/migrations/ or drizzle/; schema change is not in Drizzle
-- history (same caveat as payment_requests / mailbox tables).

-- 1. Recipient accounting: persist cc/bcc + total count (SES 50 combined).
alter table public.emails
  add column if not exists cc_addresses text[] not null default '{}',
  add column if not exists bcc_addresses text[] not null default '{}',
  add column if not exists recipient_count int,
  add column if not exists idempotency_key text,
  add column if not exists delivery_attempts int not null default 0,
  add column if not exists next_attempt_at timestamptz;

update public.emails
  set recipient_count = cardinality(to_addresses)
  where recipient_count is null;

alter table public.emails
  alter column recipient_count set not null,
  alter column recipient_count set default 1;

create unique index if not exists emails_user_idempotency_uidx
  on public.emails (user_id, idempotency_key)
  where idempotency_key is not null;

create index if not exists emails_due_retry_idx
  on public.emails (next_attempt_at)
  where status in ('queued', 'failed') and next_attempt_at is not null;

create index if not exists emails_user_created_idx
  on public.emails (user_id, created_at desc);

-- 2. Webhook retry payload: stored only on retry rows, cleared by the
-- row builder once delivered/dead. No secrets in payload.
alter table public.webhook_deliveries
  add column if not exists payload text;

-- 3. Atomic send claim: idempotency + rate limit + quota + insert in one
-- transaction under a per-account advisory lock. This replaces the
-- in-process maps (single-instance only) in email-api.server.ts.
create or replace function public.replay_claim_send(
  p_user uuid,
  p_api_key uuid,
  p_idempotency_key text,
  p_from text,
  p_to text[],
  p_cc text[],
  p_bcc text[],
  p_subject text,
  p_html text,
  p_text text,
  p_recipient_count int,
  p_quota int,
  p_quota_start timestamptz,
  p_quota_end timestamptz,
  p_rate_max int
) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  existing record;
  recent int;
  used int;
  new_id uuid;
  new_created timestamptz;
begin
  perform pg_advisory_xact_lock(hashtextextended(p_user::text, 0));

  if p_idempotency_key is not null then
    select id, status, created_at into existing
      from public.emails
      where user_id = p_user and idempotency_key = p_idempotency_key;
    if found then
      if existing.created_at > now() - interval '24 hours' then
        return jsonb_build_object(
          'verdict', 'duplicate', 'id', existing.id, 'status', existing.status,
          'created_at', existing.created_at);
      end if;
      -- Key expired (24h TTL): free it for reuse.
      update public.emails set idempotency_key = null where id = existing.id;
    end if;
  end if;

  select count(*) into recent
    from public.emails
    where user_id = p_user and created_at > now() - interval '60 seconds';
  if recent >= p_rate_max then
    return jsonb_build_object('verdict', 'rate_limited');
  end if;

  select coalesce(sum(recipient_count), 0) into used
    from public.emails
    where user_id = p_user
      and created_at >= p_quota_start and created_at < p_quota_end;
  if used + p_recipient_count > p_quota then
    return jsonb_build_object('verdict', 'quota_reached', 'used', used);
  end if;

  insert into public.emails (
    user_id, api_key_id, from_address, to_addresses, cc_addresses,
    bcc_addresses, recipient_count, idempotency_key, subject, html,
    text_body, status
  ) values (
    p_user, p_api_key, p_from, p_to, coalesce(p_cc, '{}'),
    coalesce(p_bcc, '{}'), p_recipient_count, p_idempotency_key,
    p_subject, p_html, p_text, 'queued'
  )
  returning id, created_at into new_id, new_created;

  return jsonb_build_object(
    'verdict', 'ok', 'id', new_id, 'created_at', new_created);
end;
$$;

-- 4. Webhook secret column: owners can no longer read it back through
-- the client API (shown once on create/rotate via server functions).
-- Service role (dispatcher/rotation) is unaffected.
revoke select on public.webhooks from anon, authenticated;
grant select (id, user_id, url, events, last_delivery_status,
  last_delivery_at, created_at, consecutive_dead, disabled_at)
  on public.webhooks to authenticated;

revoke all on function public.replay_claim_send(
  uuid, uuid, text, text, text[], text[], text[], text, text, text,
  int, int, timestamptz, timestamptz, int
) from public, anon, authenticated;
grant execute on function public.replay_claim_send(
  uuid, uuid, text, text, text[], text[], text[], text, text, text,
  int, int, timestamptz, timestamptz, int
) to service_role;
