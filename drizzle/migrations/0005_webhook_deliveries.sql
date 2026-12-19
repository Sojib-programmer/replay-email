-- MIGRATION 2 webhook-deliveries --
-- PROPOSAL ONLY — not applied. Apply via Lovable (schema owner) after approval.
-- Do not hand-edit supabase/migrations/ or drizzle/.
--
-- Durable webhook delivery log: one row per attempt. Today retries are
-- in-process timers (src/lib/webhook-dispatch.ts) and only the latest
-- status lands on webhooks.last_delivery_status. This table makes retries
-- survive restarts (a poller replays rows where outcome='retry' and
-- next_attempt_at <= now()), powers a dashboard delivery log + 7-day
-- replay, and feeds the dead-letter alert (docs/automation-rules.md §4–5).
--
-- Privacy: status codes and latency only. No request/response bodies,
-- no secrets, no recipient data.

create table public.webhook_deliveries (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null, -- same across every retry of one event occurrence
  webhook_id uuid not null references public.webhooks (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  event_type text not null check (event_type in (
    'email.queued', 'email.sent', 'email.failed',
    'email.delivered', 'email.bounced', 'email.complained'
  )),
  attempt int not null check (attempt between 1 and 7),
  status_code int not null, -- HTTP status; 0 = unreachable/timeout
  outcome text not null check (outcome in ('delivered', 'retry', 'dead')),
  latency_ms int check (latency_ms >= 0),
  next_attempt_at timestamptz, -- set only when outcome = 'retry'
  created_at timestamptz not null default now(),
  unique (event_id, webhook_id, attempt)
);

-- Poller: due retries. Dashboard: recent attempts per account/endpoint.
create index webhook_deliveries_due_idx
  on public.webhook_deliveries (next_attempt_at)
  where outcome = 'retry';
create index webhook_deliveries_user_created_idx
  on public.webhook_deliveries (user_id, created_at desc);
create index webhook_deliveries_event_idx
  on public.webhook_deliveries (event_id);

-- Endpoint auto-disable after 3 consecutive dead events (§4.3) needs state
-- on the endpoint itself; re-enable is a dashboard action after a test ping.
alter table public.webhooks
  add column if not exists consecutive_dead int not null default 0,
  add column if not exists disabled_at timestamptz;

-- RLS: owners read their own delivery log; writes are service-role only
-- (webhook.server.ts onAttempt). No client insert/update/delete.
alter table public.webhook_deliveries enable row level security;

create policy "owner reads webhook deliveries" on public.webhook_deliveries
  for select using (auth.uid() = user_id);

grant select on public.webhook_deliveries to authenticated;
grant all on public.webhook_deliveries to service_role;

-- Retention (runbook, not a trigger): delete rows older than 30 days;
-- dashboard replay window is 7 days. Bodies are never stored, so replay
-- re-sends from the stored payload reference only if a payload column is
-- added later with its own privacy review — default is no replay payload.