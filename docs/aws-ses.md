# Amazon SES backend (Phase 1)

Status 10 Dec 2026: code implemented, **not live**. SES identity
`replay.email` is verified in eu-north-1 (Easy DKIM + DMARC in Cloudflare),
account is in the SES sandbox (200/day, 1/sec), production access request
under review (AWS said up to 96h). No AWS credentials are in the repo or
this doc — secret **names** only.

## How delivery selection works

`acceptEmail` → `deliverEmail` (`src/lib/delivery.server.ts`):

1. **SES** when `AWS_REGION` + `AWS_ACCESS_KEY_ID` + `AWS_SECRET_ACCESS_KEY`
   are set in Lovable Secrets.
2. **Postal** when `POSTAL_API_URL` + `POSTAL_SERVER_API_KEY` are set.
3. Neither → email stays `queued` (never a fake "sent").

SES send is the v2 API (`POST https://email.{region}.amazonaws.com/v2/email/outbound-emails`),
SigV4-signed with WebCrypto in `src/lib/ses.server.ts` — no AWS SDK dependency.
The SES `MessageId` is stored as `emails.provider_id`.

## AWS setup still needed (console, by hand)

1. IAM user/policy for Replay with least privilege, e.g. only
   `ses:SendEmail` on the `replay.email` identity ARN in eu-north-1.
   Create its access key and put the three env names above into Lovable
   Secrets (tab-to-tab, never chat/repo).
2. SNS topic (eu-north-1) → HTTPS subscription to
   `https://replay.email/api/public/ses-events`. The endpoint verifies the
   SNS signature and auto-confirms the subscription.
3. SES identity `replay.email` → Notifications: point Bounce, Complaint and
   Delivery to that SNS topic (or use a configuration set event destination
   to the same topic). Events update `emails.status` to
   `bounced` / `complained` / `delivered` and fire the matching
   `email.bounced` / `email.complained` / `email.delivered` webhooks.
4. Apply `docs/aws-ses-suppressions-migration.sql` via Lovable so permanent
   bounces and complaints also write `suppressions` rows. Until then the
   endpoint logs the failed insert and still updates status.
5. Sandbox: sends only succeed to verified recipient identities until
   production access is approved. First test must use a verified recipient.

## Custom MAIL FROM + SPF (DNS — not yet added, needs exact-record approval)

In SES, set custom MAIL FROM domain `mail.replay.email` for the
`replay.email` identity, then add in Cloudflare (DNS-only, not proxied):

| Type | Name | Value |
| --- | --- | --- |
| MX | `mail.replay.email` | `10 feedback-smtp.eu-north-1.amazonses.com` |
| TXT | `mail.replay.email` | `v=spf1 include:amazonses.com ~all` |

Notes:

- The MX host is region-specific: `feedback-smtp.{region}.amazonses.com`.
- This SPF record belongs on the MAIL FROM subdomain only. Do **not** add a
  second SPF TXT at the root; if a root SPF ever exists, merge
  `include:amazonses.com` into that single record instead.
- Wait for SES to show MAIL FROM status "Successful" before sending at
  volume; DKIM (already verified) keeps alignment in the meantime.

## Guardrails

- $100 AWS credit only, $5 budget alert already created; no EC2, no
  dedicated IP, no paid plan.
- SES à la carte pricing applies after credit; sandbox limits apply until
  production access is approved.
