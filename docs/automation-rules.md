# Replay automation rules — seamless, permissioned, quiet

**Status: local plan only. No code, DB, DNS, deploy, or sends from this doc.**
Sojib direction (12 Dec 2026): make everything seamlessly automated with rules
and access permissions; he checks occasionally only — smooth, privacy-friendly,
alerts only when important, one dashboard summary.

## 0. Operating principle

Automate the repeatable, gate the irreversible, stay silent otherwise.

- **Auto (no ask):** read-only checks, DNS verification polling, status sync,
  retries with backoff, suppression writes from verified events, quota counting,
  health probes, summary generation.
- **Ask once (named approval):** new SES identity for a customer domain, DNS
  writes in a customer zone, plan/coupon changes, forwarding alias creation on
  a paid account, webhook endpoint changes, kill-switch release.
- **Never auto:** sends to real users beyond an approved test/pilot, payments,
  refunds, public claims, repo visibility change, secret creation/rotation
  without the ferry rule (read-and-type, values never in chat/files/reports).
- **Privacy:** metadata only in logs/summaries (counts, domains, statuses).
  No email bodies, no recipient lists, no secrets in alerts, docs, or reports.
  Case-study/screenshot material carries zero user information.

## 1. SES identity automation (per customer domain)

Today: manual (Kyify pilot proved the path: identity + Easy DKIM + custom
MAIL FROM `mail.<domain>` + SNS feedback + Cloudflare DNS + IAM send-only
expansion + Replay `_replay` TXT verify). Automate in this order:

1. Customer adds domain in dashboard → system generates exact record set:
   `_replay` TXT (ownership), 3 DKIM CNAMEs, MAIL FROM MX + SPF, root SPF,
   DMARC `p=none` starter. Shown once, copyable, also via API/MCP.
2. Poller checks DNS every 5 min (backoff to hourly, stop after 7 days);
   on full match → mark verified, no human step.
3. SES identity creation via API (not console) with the existing send-only
   IAM scope extended per identity; feedback notifications → existing SNS
   topic `replay-ses-events`. Guard: only for verified-ownership domains,
   max identities/day cap, every creation logged (domain, time, actor).
4. Sending unlocks only when: ownership TXT ✅ + DKIM ✅ + MAIL FROM ✅.
   Partial state = dashboard shows the one missing record, nothing else.
5. DMARC ramp: `p=none` → `quarantine` after 2 weeks aligned + bounce <2% +
   complaint <0.1% → `reject` later. Each step needs named approval.
6. Deprovision: domain removed → SES identity deleted, IAM scope shrunk,
   DNS records listed for customer removal (never delete customer DNS silently).

## 2. Forwarding automation (paid aliases → Gmail)

Per `docs/forwarding-plan.md`: paid only, Cloudflare Email Routing, sending
stays on SES subdomain, never touches sending reputation.

1. Eligibility auto-check: paid plan active + verified domain + alias quota
   (Starter 5 / Growth 25, +10 = $5/mo). Trial/free = blocked with upgrade CTA.
2. Destination Gmail must click-verify before the rule activates.
3. Rule creation via Cloudflare API only on zones we control (delegated
   `inbox.` subdomain default; managed apex only with written consent).
4. Blocks: catch-all (phase 1), loops (alias → alias), impersonation names
   (admin/billing/support on domains the customer doesn't own), reply-from.
5. Metadata-only log: alias, destination domain, count, last-seen. No bodies.
6. Kill: alias disabled instantly on abuse signal or plan expiry; customer
   notified in dashboard, Sojib only if pattern repeats.

## 3. Coupon / plan automation

Per `docs/plan-coupon-migration.sql` (applied) + `src/lib/plan.ts`:
coupon stored as SHA-256 hash only, 100% Starter, 30 days, max 100.

1. Redeem auto-checks: signed in + verified domain + one per account +
   one per domain + not already paid + slots remain + not expired.
2. On redeem: plan activates, 200-recipient trial cap lifts, period end set,
   dashboard billing card shows plan + expiry. No card, no charge.
3. Expiry: 7-day and 1-day dashboard notice; on expiry plan → trial rules
   again automatically (sending pauses at cap, data kept). No silent renewal,
   no silent charge — ever.
4. Monthly quota (Starter 50k / Growth 200k) counting is the follow-up build;
   until then exemption lifts trial cap only — state this honestly in UI.
5. New coupons: Sojib-only creation, hash-seeded, named term/cap/expiry,
   every redemption logged (account, domain, time — no code plaintext).

## 4. Webhook retry automation

Today: HMAC-signed, 6 selectable events, fire-once. Target:

1. Delivery attempts: immediate → 1m → 5m → 30m → 2h → 12h → 24h, then dead.
   Retry only on 5xx/timeout; 4xx (except 408/429) = dead immediately.
2. Every event carries `event_id` (idempotent receiver), timestamp, signature;
   replay from dashboard for 7 days.
3. Endpoint auto-disable after 3 consecutive dead events; dashboard banner +
   one email to account owner; re-enable is one click after a test ping passes.
4. SSRF guard stays: HTTPS only, no private/loopback/link-local targets,
   re-validate on redirect. Delivery log = status codes + latency, no bodies.
5. SNS intake stays RSA-verified; add TopicArn allowlist before scale.

## 5. Monitoring — quiet by design

Sojib checks occasionally. So: **one summary, alerts only when important.**

- **Dashboard summary (single screen):** sends today/7d, delivered/bounced/
  complained counts, trial vs paid accounts, coupon redemptions, forwarding
  aliases active, webhook dead count, SES quota headroom, last incident.
  Counts and domains only — privacy-friendly, no bodies/recipients.
- **Daily digest (optional, one message):** same numbers, one line each.
  No digest when nothing changed and nothing is wrong.
- **Alert immediately (only these):** bounce ≥2% or complaint ≥0.1% in a day;
  SES quota >80% or sending paused by AWS; webhook dead-letter spike;
  kill switch triggered; auth/secret failure; site/API down >5 min;
  coupon redemption anomaly (velocity or domain pattern).
- **Never alert:** single bounce, single signup, routine deploys, test sends,
  DNS pending within normal propagation.
- Probes: homepage + API health + unsigned SNS POST must stay 401; Postmaster
  checked after real volume exists, not before.

## 6. Permissions matrix

| Actor | Can auto | Needs approval | Never |
|---|---|---|---|
| System (cron/poller) | DNS verify, status sync, retries, suppression, quota, summary | — | sends, payments, DNS writes in customer zones |
| Customer (dashboard/API key) | own domains, keys, webhooks, test send, coupon redeem, aliases within quota | paid activation beyond coupon, apex forwarding | other accounts' data, cap bypass, catch-all |
| MCP/AI agent (customer key) | read docs/status, propose config, one test send | real-user sends, domain/alias creation | secret access, plan changes |
| Crab (operator) | read-only checks, local builds, named-scope execution | deploy, DB, DNS, sends, outreach — per named go | account creation, card/money steps, secret values in chat |
| Sojib | everything | — | — (his hands: signup/card/exact approval only) |

API keys: hashed at rest, shown once, scoped per account, revocable instantly;
rate limit 30/min/account and 24h idempotency stay until durable versions land.

## 7. Abuse kill switch

Triggers (any one): complaint ≥0.1%, bounce ≥5% on an account, spam-trap hit,
forwarding loop/flood, coupon farming pattern, SES warning.

1. **Account level:** sending + forwarding paused instantly, dashboard shows
   reason + appeal route; data kept; Sojib alerted once.
2. **Domain level:** identity sending disabled, DNS untouched, customer told
   exactly which signal fired.
3. **Global:** all sending paused (SES reputation emergency) — Sojib-only
   release, after root cause + one clean test send.
4. Suppressions are permanent until manually removed by the account owner;
   permanent bounce + complaint auto-suppress (already live), pre-send check
   blocks suppressed recipients (already live).
5. Release rule: fix proven → small test → watch 24h → full restore.
   No auto-release. Every trigger/release logged with counts, not content.

## 8. Build order (each: verify → test → deploy, named go)

1. Webhook retry + event_id + dead-letter (pure backend, no customer impact).
2. SES identity API automation + DNS poller (removes manual pilot steps).
3. Monthly quota counting (closes coupon-exemption gap).
4. Forwarding phase 0 on own domains → concierge pilot → self-serve.
5. Dashboard summary screen + alert rules above.
6. Durable rate/idempotency (schema via Lovable), SNS TopicArn allowlist.

Nothing here changes pricing, claims, or public copy. Forwarding and
automation are described publicly only at the honesty level already live.
