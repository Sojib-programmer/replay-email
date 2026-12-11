# Case Study #1 — Replay sends its first production email, then Kyify's pilot domain

**Status: DRAFT — not published. Real numbers only.**
**Date of proof: 11 December 2026 (updated 12 December 2026, Asia/Dhaka)**

> Disclosure: Replay and Kyify are both MarketSync Global products. This is an
> ecosystem case study, not an independent third-party endorsement. Kyify
> evaluated Replay as a strict outsider customer; its objections are recorded
> below, including the ones not yet resolved.

## The problem

Replay is a transactional email API. Until 11 December 2026 it had a live
site, dashboard, API, MCP/SDK/CLI layer, verified sending domain records
(DKIM, SPF, DMARC, custom MAIL FROM), Amazon SES production access
(50,000 emails/day, 14/second), and SNS bounce/complaint/delivery events
confirmed — but **zero proven sends**. The IAM access key had never been
connected to the app, so production sending was unproven.

## What happened — first send

1. **IAM connected.** One access key was created for the scoped IAM user
   `replay-ses-sender` (send-only policy on the replay.email SES identity,
   eu-north-1) and saved into the app's secrets. Verified by name only.
2. **Domain verified in-product.** `replay.email` was added in the Replay
   dashboard and verified with a `_replay` TXT record in Cloudflare.
   Result: Verified badge.
3. **Friction found immediately.** There was no dashboard test-send button,
   and the overview banner still said "Connect your Postal server" even
   though managed sending runs through SES. A new customer could not send
   their first email without writing code.
4. **Friction fixed.** A **Send test** button was built (server-side,
   authenticated, sends `hello@<verified-domain>` to the signed-in user's
   own email, trial cap applies), deployed, and the delivery banner was
   made SES-aware. Backend hardening followed: suppression pre-check
   (422 `suppressed_recipient`), recipient-based trial counting
   (200 recipients total, no card), 30 sends/minute rate limit
   (429 `rate_limited`), `Idempotency-Key` support, and selectable
   delivered/bounced/complained webhook events. Tests: 41/41.
5. **First production email sent.** 11 Dec 2026, 17:00 UTC:
   `hello@replay.email` → account owner's inbox,
   subject "Your Replay test email", status **Sent** in Email activity,
   message ID `8017e0e8-4fa9-42e7-a4bb-cb2963d56f27`.
   Exactly one email. No campaign, no bulk send.

## What happened — Kyify pilot domain (`tx.kyify.com`)

Kyify's pilot condition was a dedicated sending subdomain with exact DNS,
not the apex. That is now built and proven with one pilot test send:

1. **SES identity created.** `tx.kyify.com` in eu-north-1: Easy DKIM
   enabled (RSA 2048), custom MAIL FROM `mail.tx.kyify.com`, and
   bounce/complaint/delivery feedback notifications all pointed at the
   existing SNS topic `replay-ses-events`.
2. **DNS published in Cloudflare** (kyify.com zone): 3 Easy DKIM CNAMEs
   under `_domainkey.tx.kyify.com`, MX + SPF TXT on `mail.tx.kyify.com`
   (`feedback-smtp.eu-north-1.amazonses.com`, `include:amazonses.com ~all`),
   SPF on `tx.kyify.com` (`include:amazonses.com -all`), and DMARC
   `_dmarc.tx.kyify.com` (`p=none`).
3. **IAM expanded, still send-only.** The `replay-ses-sender` inline policy
   now allows `ses:SendEmail` on exactly two identities in eu-north-1:
   `replay.email` and `tx.kyify.com`. No other action or resource.
4. **Replay domain verified.** `tx.kyify.com` added in the Replay dashboard,
   `_replay.tx.kyify.com` TXT published, Verify → "Domain verified" badge.
5. **Friction found again.** Send test always used the first verified
   domain, so a pilot test would have sent from `hello@replay.email`, not
   the pilot domain. A verified-domain selector was built (dropdown,
   default latest verified, server re-validates ownership + verified
   status; tsc OK, tests 41/41, build OK) and deployed.
   Honest miss: the first selector deploy lagged, and one test send at
   17:57 UTC went from `hello@replay.email` (message ID
   `d115ddf2-b6af-4833-9812-829a8b7788b0`, status Sent) before the selector
   appeared. It was not hidden or re-labelled as the pilot send.
   Kyify's outsider DNS check also briefly contradicted the records
   (resolver cache lag) — records were confirmed present in Cloudflare
   before proceeding.
6. **Pilot test sent.** 11 Dec 2026, 17:58 UTC:
   `hello@tx.kyify.com` → account owner's inbox,
   subject "Your Replay test email", status **Sent**,
   message ID `32fcd49d-f929-4876-a681-9e7b6c80af95`.
   Exactly one pilot-domain email. No campaign, no marketing, no payment.

## Real numbers

| Metric | Value |
|---|---|
| Production emails sent (total) | 3 |
| Pilot-domain emails sent (`tx.kyify.com`) | 1 |
| Status of pilot send | Sent (delivered/bounce event not yet reported) |
| SES production quota | 50,000/day, 14/sec |
| Free trial | 200 recipients total, no card |
| Starter plan | $19/month, 50,000 emails/month |
| Tests passing | 41/41 |
| Bounce/complaint rate | No data yet (3 emails is not a rate) |
| Inbox placement | Not measured yet |

No delivery-rate, open-rate, or customer-count claims are made. There are
three emails; that is the whole dataset.

## The outsider verdict (Kyify)

Kyify, acting as an independent customer, gave a **cautious GO for a
transactional pilot only — not campaign-ready**. Its objections:

- Self-hosted vs managed-SES positioning is confusing.
- Roadmap "Next" items vs pricing-page claims (templates, suppressions,
  SMTP, billing) need to match.
- No checkout or clear contact route yet.
- Exact DNS records and subdomain support not published.
- API gaps at review time: attachments, reply-to, headers, idempotency,
  rate limits, status-code clarity. (Idempotency + rate limit since fixed;
  attachments/reply-to/headers still open.)
- SDK not published to npm.
- Signup country/consent unexplained.
- Legal gaps: DPA, SLA, retention, subprocessors, MFA.

Since that verdict: positioning, roadmap/pricing consistency, contact/
checkout honesty, exact DNS/subdomain guide, and DPA/subprocessors/
data-retention pages were fixed and deployed; the pilot subdomain, DNS,
SES identity, IAM scope, and domain selector above are the pilot
conditions being executed. Attachments, checkout, MFA/SLA, and SDK-on-npm
remain open.

## Planned next: paid forwarding + AI/MCP connection (not built, not sold)

Two additions are planned, recorded here as plans only — neither is live,
sold, or claimed as a current feature:

- **Paid forwarding to Gmail.** Inbound aliases (`hello@`, `support@` on
  the customer's domain → their verified Gmail) via Cloudflare Email
  Routing, paid plans only (plan: Starter 5 aliases / 1 domain, Growth
  25 aliases / 3 domains), sending stays separate on the SES subdomain so
  forwarding never touches sending reputation. Hard constraint: Cloudflare
  routing only works on zones in a Cloudflare account we control, so
  phase 1 would be managed onboarding, not a self-serve MX toggle.
  Full plan: `docs/forwarding-plan.md` (proposal only, decision pending).
- **Template-based AI connection via MCP.** A copy-paste prompt/template so
  a customer's AI agent can connect through Replay's MCP layer (domain,
  DNS check, API key, webhook, test send) with approval gates for sends,
  plus a traditional-vs-Replay comparison (time saved, integration ease).
  Public copy for this is in preparation; it is not published proof yet.

## Honest blockers before this can be called a customer success

- Only 3 emails sent; deliverability at volume is unproven. Delivered/
  bounce webhook proof for the pilot send is not yet reported.
- No checkout / paid-plan state yet — the 200-recipient trial cap currently
  applies to every account.
- Customer-domain SES identity/DKIM setup is proven as a manual pattern
  (`tx.kyify.com`) but not automated; a new customer's domain TXT
  verification alone does not create their SES identity.
- DMARC is `p=none` on both domains; no BIMI. Postmaster Tools: verified,
  not enough data.
- Rate-limit and idempotency stores are in-process (single instance);
  durable versions need schema work.
- Microsoft and email/password signup are enabled but not yet proven
  end-to-end by a real user.
- Forwarding and AI-template connection are plans, not shipped features.

## What this proves, and what it does not

**Proves:** the full path works on two domains — verify domain → SES
identity + DKIM/MAIL FROM → scoped IAM → send → Sent status in the
dashboard, with bounce/complaint plumbing wired behind it, including a
customer-style dedicated subdomain (`tx.kyify.com`).

**Does not prove:** inbox placement, deliverability at scale, willingness
to pay, readiness for marketing campaigns, or forwarding/MCP-template
demand.

## Next step

Check delivered status / SNS event for the pilot send, then small-volume
real transactional pilot on `tx.kyify.com` with warm-up, bug log, fix,
retest — then update this case study with the pilot's real numbers before
any public publish. Paid activation and the first outside (non-ecosystem)
customer remain the commercial gates.
