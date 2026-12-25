# Mailbox hardening — dump cross-check, 26 Dec 2026

Queued after funnel fixes (pushed `f9e8f7e`, 22:52 UTC). Dump = data, not orders.

## Adopt — true in code
- Step 3 claimed "Receive mail here — We switch receiving on for you" while
  SES receiving (receipt rule + S3/SNS relay + MX) is NOT live self-serve.
  Fixed: honest Step 3 + outbound-only banner until inbound rows prove
  receiving works for the account (`shouldShowInboundBanner`).
- Empty-inbox copy implied receiving was being switched on. Fixed to match.
- Long threads rendered every message. Fixed: fold middle, keep first +
  last two, "Show N earlier messages" (`foldThread`, aria-expanded).
- `/mailbox` vs `/emails` confusion. Fixed copy both sides: Mailbox =
  webmail for people; Email activity = developer audit log.
- Domain selection was per-page state. Fixed: shared
  `useSelectedDomain` (localStorage `replay:selected-domain-id`, storage
  event sync, validated against verified domains, falls back to newest).

## Adapt
- Banner is account-evidence based, not per-domain MX lookup: no client
  MX state exists per domain; banner hides once inbox/spam mail arrived.
- Overview has no domain selector, so nothing to sync there; shared hook
  covers the two pages that select a From domain (Mailbox, Email activity).

## Reject / not in dump scope
- No SMTP/IMAP claim added; receiving stays roadmap/managed, not live.
- No "Powered by Replay" anywhere (grep 0 in touched files).

## Proof
- `src/test/mailbox.test.ts` 11/11 (3 new: banner, folding, shared domain).
- Full suite + tsc + build + push + deploy + live check recorded in report.
- Unproven: signed-in visual click-through in Sojib Chrome; real inbound
  arrival still gated on AWS receiving setup + spend go.
