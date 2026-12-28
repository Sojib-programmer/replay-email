# Inbound mailbox receiving — proof (29 Dec 2026)

Sojib go 29 Dec 2026 05:21 Dhaka: "build inbound mailbox receiving".
Same sitting also fixed: mailbox send failure (exact cause) and
`/email-activity` 404.

## What was built

- **Relay package** `packages/inbound-relay/`: Cloudflare Email
  Worker + SES Lambda, postal-mime parse, Ed25519-signed POST to
  `/api/public/ses-inbound`. Private key only in the relay secret
  store; server verifies against the baked-in public key
  (`REPLAY_INBOUND_PUBLIC_KEY` env rotates it). Legacy shared-secret
  auth kept for the SES route.
- **Ingest hardening**: 2 MB body cap (413), signature replay window
  5 min, multi-recipient fan-out to every verified-domain owner,
  stored-message plan quota, cc + SPF/DKIM/DMARC verdicts + virus
  verdict + attachment metadata stored (migration
  `docs/mailbox-inbound-migration-2026-12-29.sql`, applied live;
  columns read back). Attachment bodies not stored yet — noted in
  the message, honest limit.
- **Live route**: Cloudflare worker `replay-inbound-relay` deployed;
  Email Routing rules `hello@replay.email` + `support@replay.email`
  → worker. Existing `sync@replay.email` forward untouched. MX was
  already Cloudflare routing; no root mail broken.
- **Mailbox UI**: receiving setup card with the exact MX record
  (`10 inbound-smtp.eu-north-1.amazonaws.com`) + ask-first warning.
  Banner hides itself once inbound mail exists (existing logic).
- **Send failure root cause**: 29 Dec 05:21 Dhaka mailbox send from
  `hello@tx.interactalk.com` failed — domain verified in Replay but
  its identity is not in the SES sender IAM policy
  (`ses:SendEmail` not authorized, email log id
  `9ea0413d-5fb4-464e-a861-fa8e1d67d899`). Mailbox now names this
  exactly ("Sending is not activated for tx.interactalk.com yet…")
  with no provider internals. Activating that identity needs the
  AWS IAM policy edit (browser sitting) — still open.
- **`/email-activity`** now redirects to `/emails` (was 404).

## Proof (live, 29 Dec 2026)

- Tests 303/303, tsc clean, build green. Commit `720034f`,
  deploy `2a64552a`.
- Signed ingest: 201 stored inbox; same messageId again: 200
  duplicate, one copy; unknown domain: 404 stored nowhere;
  unsigned: 401.
- **Real external mail**: Gmail → `hello@replay.email` landed in
  Mailbox Inbox (DB row 23:36 UTC, auth dkim/dmarc pass) through
  Cloudflare MX → worker → signed ingest. Receiving is live for
  replay.email addresses.
- `/email-activity` → 307 → `/emails` live.

## Claim gate (exact scope)

Receiving live on replay.email; customer domains = managed
per-domain enablement (SES receipt rule + Lambda relay + customer
MX) — package and runbook ready in `packages/inbound-relay/README.md`,
AWS side not yet provisioned (spend/IAM sitting). Do not claim
self-serve receiving or attachment storage.

## Next

1. AWS sitting: add `tx.interactalk.com` (+ any other verified-but-
   unactivated identities) to the sender IAM policy; SES receiving
   bucket/Lambda/receipt rule for customer domains.
2. Attachment storage + virus scan before selling receiving.
3. Sojib own-screen: Mailbox inbox shows the proof mail; reply
   threads.
