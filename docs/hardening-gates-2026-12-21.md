# Replay hardening gates — 21 Dec 2026

Cross-check of the revised audit (P0/P1/P2) against codebase + live DB.
Verdicts: adopt all; fixed where safe in one release, no redesign, no
scope expansion, repo stays private, no licence change.

## Fixed

- **P0 Webhook SSRF** — was hostname-shape only. Now every attempt
  resolves A/AAAA via DNS-over-HTTPS (CNAME-following), refuses if ANY
  answer is private/loopback/link-local/CGNAT/multicast/reserved/
  documentation/NAT64/mapped-v4, fails closed on empty/error, blocks
  credentials in URL and localhost/.local/.internal/.home.arpa, redirects
  stay manual, blocked = dead (never retried). `src/lib/ssrf.ts`.
  Residual: check-then-fetch TOCTOU (Workers fetch cannot pin IP+SNI).
- **P1 Recipients 50 combined** — schema now caps to+cc+bcc ≤ 50 (SES
  rule); cc/bcc/recipient_count persisted; quota counts recipient_count.
- **P1 Idempotency durable** — unique (user_id, idempotency_key), 24h
  TTL, enforced inside `replay_claim_send`.
- **P1 Rate limit durable** — 30/min counted in Postgres inside the same
  atomic claim (per-account advisory lock), not process memory.
- **P1 Quota atomic** — same claim function: idempotency + rate + quota
  + insert in one transaction. Trial 200 all-time; paid monthly hard cap.
- **P1 Delivery retry durable** — delivery_attempts/next_attempt_at;
  failed retries at 5m/30m, max 3 attempts; queued re-attempted.
  At-least-once stated (SES has no idempotency key).
- **P1 Webhook retry durable** — payload stored on retry rows only;
  poller claims due rows and replays with same event_id/body.
  `POST /api/public/retry-worker` (cron-secret) runs both pollers;
  opportunistic throttled polling on traffic is fallback. Scheduler
  still needs wiring every ~5 min (Lovable/Cloudflare cron).
- **P1 Pricing consistency** — overage $0.50/1k copy removed everywhere
  public; truth is monthly hard cap, sending pauses, no overage charge.
  Quota error message says the same.
- **P2 Webhook secret** — shown once on create/rotate, never listed;
  rotation endpoint + UI; DB column grant revoked for anon/authenticated
  (verified has_column_privilege=false), service role unaffected.

## Schema

`docs/hardening-migration-2026-12-21.sql` applied via Lovable
query_database and verified (6 new email columns, payload column,
replay_claim_send present, recipient_count backfilled, 0 nulls).
Caveat (Lovable): not recorded in Drizzle migrations — do not add a
migration file; later Lovable migration conflict → Lovable support.

## Still open / not claimed

- **P2 CI** — `.github/workflows/ci.yml` ready locally; push blocked
  (GitHub integration lacks workflows permission). Needs owner App
  permission or manual add. Local proof instead: tests + tsc + build.
- Retry-worker scheduler wiring (route live, cron not yet scheduled).
- SSRF TOCTOU residual above.
- High-volume production still gated on: scheduler, CI green in
  GitHub, first real payment/payout proof (separate lane state).
