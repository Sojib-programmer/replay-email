-- Replay DB performance migration, 26 Dec 2026.
-- Applied via Lovable query_database (schema is Lovable-managed; do not
-- hand-edit supabase/migrations/ or drizzle/ per AGENTS.md).
-- Source: forensic audit 26 Dec 2026, verified live against pg_policies /
-- pg_indexes / pg_constraint before applying.
--
-- 1) Foreign-key indexes (6). webhook_deliveries already has a unique
--    (event_id, webhook_id, attempt) index, but webhook_id is not the
--    leading column, so FK cascade checks cannot use it efficiently.
create index if not exists account_plans_coupon_id_idx
  on public.account_plans (coupon_id);
create index if not exists coupon_redemptions_coupon_id_idx
  on public.coupon_redemptions (coupon_id);
create index if not exists mcp_oauth_codes_client_id_idx
  on public.mcp_oauth_codes (client_id);
create index if not exists mcp_oauth_tokens_client_id_idx
  on public.mcp_oauth_tokens (client_id);
create index if not exists suppressions_email_id_idx
  on public.suppressions (email_id);
create index if not exists webhook_deliveries_webhook_id_idx
  on public.webhook_deliveries (webhook_id);

-- 2) RLS InitPlan optimisation (17 policies): wrap auth.uid() in a
--    scalar subquery so Postgres evaluates it once per query instead
--    of once per row. Semantics unchanged: owner-only access.
alter policy "owner reads plan" on public.account_plans
  using ((select auth.uid()) = user_id);
alter policy "Owners can delete their API keys" on public.api_keys
  using ((select auth.uid()) = user_id);
alter policy "Owners can view their API keys" on public.api_keys
  using ((select auth.uid()) = user_id);
alter policy "owner reads redemption" on public.coupon_redemptions
  using ((select auth.uid()) = user_id);
alter policy "credit_grants_owner_read" on public.credit_grants
  using ((select auth.uid()) = user_id);
alter policy "Owners can delete their domains" on public.domains
  using ((select auth.uid()) = user_id);
alter policy "Owners can view their domains" on public.domains
  using ((select auth.uid()) = user_id);
alter policy "Owners can view their emails" on public.emails
  using ((select auth.uid()) = user_id);
alter policy "mailbox_drafts_owner" on public.mailbox_drafts
  using ((select auth.uid()) = user_id);
alter policy "mailbox_messages_owner" on public.mailbox_messages
  using ((select auth.uid()) = user_id);
alter policy "mailbox_threads_owner" on public.mailbox_threads
  using ((select auth.uid()) = user_id);
alter policy "payment_requests_owner_read" on public.payment_requests
  using ((select auth.uid()) = user_id);
alter policy "Owners can delete their suppressions" on public.suppressions
  using ((select auth.uid()) = user_id);
alter policy "Owners can view their suppressions" on public.suppressions
  using ((select auth.uid()) = user_id);
alter policy "owner reads webhook deliveries" on public.webhook_deliveries
  using ((select auth.uid()) = user_id);
alter policy "Owners can delete their webhooks" on public.webhooks
  using ((select auth.uid()) = user_id);
alter policy "Owners can view their webhooks" on public.webhooks
  using ((select auth.uid()) = user_id);

-- Deliberately NOT done here:
-- * pg_net stays in public: moving it can break cron net.http_post
--   references; needs its own checked change.
-- * Retention worker stays gated OFF (REPLAY_RETENTION_ENABLED unset,
--   no cron job) until periods are approved.
--
-- Rollback: drop the six indexes above; alter each policy back to
-- using (auth.uid() = user_id).
