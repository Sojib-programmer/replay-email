# Replay Mailbox — SES inbound setup (blocker exact)

Status 25 Dec 2026 (code re-verified this date): **receiving NOT live.**
Mailbox UI + drafts + send + ingest endpoint exist in code; no SES receipt
rule, S3 bucket, SNS topic, relay, or MX exists yet, and no real inbound
message has ever landed. Public copy already says this honestly
(`/inbox`, `/features`, `/dpa`, `/data-retention`) — keep it that way until
the proof matrix below passes. Nothing in this file authorises AWS spend,
DNS changes, or a deploy; each gated step needs Sojib's named go.

## Code-ready (verified 25 Dec 2026, read-only)

- `POST /api/public/ses-inbound` (`src/routes/api/public/ses-inbound.ts`):
  fail-closed shared-secret check (`x-replay-inbound-secret` vs
  `REPLAY_INBOUND_SECRET`; missing env = 401 for everyone), JSON parse
  guard, zod validation, `cache-control: no-store`.
- Schema (`src/lib/mailbox.ts` `inboundMailSchema`): from/to (1–50),
  subject ≤500, text ≤500k, html ≤1M, messageId/inReplyTo,
  spam/virus verdict enums. Secret compare is constant-shape.
  `inboundFolder`: spam or virus FAIL → `spam`, else `inbox`.
- Ingest (`src/lib/mailbox.server.ts` `ingestInbound`): owner = owner of
  the **first recipient's verified domain**; unknown/unverified domain =
  404, stored nowhere; plan mailbox-domain allowance enforced (403);
  duplicate `message_id` = 200 no-op (backed by unique partial index in
  `docs/mailbox-migration.sql`); thread key from In-Reply-To else
  normalised subject; RLS owner-only select on `mailbox_*`.
- Tests: `src/test/mailbox.test.ts` (8 tests: secret check, verdict
  folder, threading, allowance, draft From) passing in the 25 Dec local
  run — see `docs/ci-local-proof-2026-12-25.md`. Ingest itself has no
  integration test (needs DB); first proof is the live matrix below.

## Known code gaps (decide before or during activation — not blockers to a
## test-subdomain proof, blockers to selling receiving)

1. **No relay code in repo.** The SES→S3→SNS/Lambda parser (raw .eml →
   JSON POST) does not exist anywhere in this codebase; it must be built
   and owned (Lambda code, deploy route, logs, retry/DLQ behaviour).
2. **No attachments, cc/bcc, or auth verdicts.** Schema carries no
   attachments and no SPF/DKIM/DMARC results; `virus_verdict` is used for
   foldering but not persisted (only `spam_verdict` column exists).
   GRAY / PROCESSING_FAILED verdicts land in Inbox.
3. **First-recipient-only routing.** Multi-recipient mail is stored once,
   under the first recipient's domain owner; other Replay recipients on
   other domains/accounts get nothing. Any local part on a verified domain
   is accepted (catch-all per domain) — no mailbox-existence check.
4. **No ingest rate limit or request-size cap** before `request.text()`
   is parsed; stored-message quota (`storedMessages`) is not enforced on
   ingest. Static shared secret: no HMAC timestamp/replay window, rotation
   = change env + relay together.
5. **Raw mail retention undecided.** S3 lifecycle (90d proposed), who can
   read raw .eml, and deletion on account closure must match the privacy
   policy / DPA / retention pages before customer domains point MX here.

## AWS-gated checklist (in order; ⛔ = stop for Sojib's named go)

Pre-flight (no AWS, no spend):
- [ ] Pick proof domain: a dedicated test subdomain first, never an apex
      with working mail. Snapshot existing MX/SPF/DKIM/DMARC for rollback.
- [ ] Decide gaps 2–5 above for the proof scope; write the decision here.
- [ ] Cost check: SES receiving + S3 + SNS + Lambda pricing at expected
      volume, written down. ⛔ Spend approval before creating anything
      billable.
- [ ] Confirm AWS account/region: eu-north-1 (same as sending; inbound
      endpoint `inbound-smtp.eu-north-1.amazonaws.com`). Account ID is
      deliberately not recorded in this public repo. Root sign-in was
      400-looping in Sojib's Chrome (21 Dec note) — use an IAM identity
      with least-privilege SES/S3/SNS/Lambda rights, not root, if available.

Activation (each step reversible; record names/ARNs privately, not here):
- [ ] ⛔ Create private S3 bucket for raw mail (block public access,
      encryption on, lifecycle per retention decision).
- [ ] ⛔ Create SNS topic + Lambda relay: parse .eml, POST
      {from,to,subject,text,html,messageId,inReplyTo,spamVerdict,
      virusVerdict} to https://replay.email/api/public/ses-inbound with
      `x-replay-inbound-secret`. Relay must retry on 5xx, never on
      400/401/403/404, and dead-letter after N attempts with an alert.
- [ ] Secret ferry: generate `REPLAY_INBOUND_SECRET`, set it in Lovable
      Secrets and in the relay by the dashboard-ferry route — value never
      in chat, repo, or this file. Negative proof: wrong secret = 401,
      missing secret = 401, before any MX exists.
- [ ] ⛔ SES → Email receiving: receipt rule set (active), rule for the
      proof domain only, spam/virus scan ON, actions S3 + SNS/Lambda.
      Verify the domain identity is verified for receiving in eu-north-1.
- [ ] ⛔ DNS: MX 10 `inbound-smtp.eu-north-1.amazonaws.com` on the proof
      subdomain only. Apex/customer MX only per-domain, later, with the
      domain owner's explicit go and existing-mail migration plan —
      never break root MX blindly.

Proof matrix (all must pass before any "receiving live" claim):
- [ ] External Gmail → hello@<proof-domain> lands in Inbox, correct
      from/subject/body, thread key sane; reply from mailbox threads.
- [ ] Spam-test message lands in Spam; virus-test (EICAR) never Inbox.
- [ ] Same message redelivered (SNS retry) = one stored copy (duplicate
      messageId no-op proven, not assumed).
- [ ] Mail to unverified domain = 404, stored nowhere; mail beyond plan
      mailbox allowance = 403.
- [ ] Large message near schema caps handled; oversize fails visibly in
      relay logs/DLQ, not silently.
- [ ] Rollback rehearsed: remove MX + deactivate rule set, confirm
      sending (SES outbound) unaffected — inbound and outbound must
      never share a failure mode.
- [ ] Only then: update `/inbox`, `/features`, `/dpa`, `/data-retention`,
      subprocessor register (AWS S3/Lambda purpose + region), and this
      file's status, in one change, with the proof date.

## Claim gate

Until the matrix passes: "mailbox sending/drafts live, receiving in setup"
is the only approved wording. After proof on a test subdomain: claim
exactly that scope. Customer-domain receiving is a separate per-domain
activation with its own MX go — not implied by the proof.
