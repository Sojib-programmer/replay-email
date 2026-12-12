# Replay automation — long execution, phased

Local code + tests only in this pass. No DB/DNS/deploy/send/payment.

## Phase 1 — built local
- SES identity automation API: `src/lib/ses-identity.ts` (DNS record set,
  unlock gate ownership+DKIM+MAIL FROM) + `ses-identity.server.ts`
  (SigV4 CreateEmailIdentity → MAIL FROM → feedback SNS). **Default OFF**:
  needs `AWS_SES_AUTOMATION_ENABLED=1`, `AWS_SES_SNS_TOPIC_ARN`, and a
  separate IAM key scoped to identity APIs (send-only key cannot call it).
- Checkout manual/coupon: coupon live path exists (`plan.ts`); manual
  state machine `src/lib/checkout.ts` — requested → confirmed (written
  price/tax/period) → active only after payment proof. No silent charge.
- Forwarding self-serve rules: `src/lib/forwarding.ts` — paid quota
  5/25, verified domain, Gmail click-verify, no catch-all/reserved/loop.
  Cloudflare rule creation = phase 2 (zones we control / delegated inbox.).
- Durable webhook log: migration proposal exists
  (`docs/webhook-deliveries-migration.sql`, apply via Lovable);
  `src/lib/webhook-log.ts` row builder + due-retry poller selection +
  auto-disable ≥3 dead. Wire into `webhook.server.ts` onAttempt after apply.
- Onboarding automation: `src/lib/onboarding.ts` checklist/next-step/
  percent/forwarding-eligibility for dashboard summary.

## Phase 2 — needs named go
1. Apply webhook_deliveries migration via Lovable; wire log insert + poller.
2. Provision SES automation IAM key (ferry) + SNS topic env; dashboard
   domain-add calls provision + DNS poller; sending unlock gate in acceptEmail.
3. Forwarding: Cloudflare Email Routing API on controlled zones, alias
   table migration, Gmail destination verification flow.
4. Checkout: payment provider decision, then self-serve; manual stays fallback.
5. Dashboard onboarding card + summary/alerts (automation-rules.md §5).

## Proof
Tests: `src/test/automation.test.ts` (6). Run tsc + full suite + build.
