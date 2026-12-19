# SES auto-setup (new sending domains)

Built local 19 Dec 2026. **Not deployed, automation OFF** until the ferry
step below is done and Sojib gives deploy go.

## How it works

1. User adds a domain in Dashboard → Domains. Server inserts the domain,
   then (automation on) creates the SES identity (Easy DKIM RSA_2048),
   sets custom MAIL FROM `mail.<domain>`, and points bounce/complaint/
   delivery feedback at the Replay SNS topic. Idempotent: re-checking an
   existing identity re-asserts MAIL FROM + feedback and returns status.
2. Domains UI shows exact DNS records with copy buttons: ownership TXT
   `_replay.<domain>`, SPF TXT, DMARC TXT `p=none`, MAIL FROM MX (10) +
   SPF TXT, and the 3 DKIM CNAMEs. Status badges: Ownership / DKIM /
   MAIL FROM, plus Sending locked/unlocked. "Check sending setup" polls.
3. Unlock gate in `acceptEmail`: automation on + SES identity exists +
   DKIM or MAIL FROM not `SUCCESS` => 403 `ses_identity_not_ready` with
   the missing step. Automation off, no SES identity (legacy/manual or
   Postal domain), or SES unreachable => allowed, current behaviour.
   Existing verified domains are not locked by this change.
4. No schema change: status is read live from SES `GetEmailIdentity`
   (gate cached 5 min unlocked / 30 s locked per domain).

## Env (Lovable Secrets, names only)

- `AWS_SES_AUTOMATION_ENABLED=1`
- `AWS_SES_SNS_TOPIC_ARN=arn:aws:sns:eu-north-1:608744603238:replay-ses-events`
- `AWS_SES_AUTOMATION_ACCESS_KEY_ID` / `AWS_SES_AUTOMATION_SECRET_ACCESS_KEY`
  (preferred, separate scoped user). Without them the code falls back to
  `AWS_ACCESS_KEY_ID`/`AWS_SECRET_ACCESS_KEY`; the current send-only user
  cannot provision and will fail honestly (`ses_identity_failed`).

## Exact IAM policy for the ferry step

New IAM user e.g. `replay-ses-automation`, no console access, one inline
policy `replay-ses-identity-automation`:

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "ReplaySesIdentityAutomation",
      "Effect": "Allow",
      "Action": [
        "ses:CreateEmailIdentity",
        "ses:GetEmailIdentity",
        "ses:PutEmailIdentityMailFromAttributes",
        "ses:PutEmailIdentityFeedbackAttributes"
      ],
      "Resource": "arn:aws:ses:eu-north-1:608744603238:identity/*"
    }
  ]
}
```

**Resource-scope hypothesis (19 Dec 2026, tx.artefector.com):** ownership
verified, but Check sending setup returned a generic error with no DKIM
tokens — `CreateEmailIdentity` may be denied because the identity does
not exist yet, so IAM cannot match `identity/*` for a create call and
may require `Resource: "*"` (or a separate statement: Create on `*`,
Get/Put on `identity/*`). Unproven until the surfaced SES error detail
(status + type + message, shown in Domains UI since this fix) confirms
an AccessDenied on create. Do not widen blindly: read the exact error
first, then split statements if confirmed. No IAM change in this fix.

Deliberately no `ses:SendEmail` (send user stays separate), no delete,
no list, no other region/account. Note: sending from a newly created
identity also requires that identity ARN on the existing
`replay-ses-sender` / `replay-ses-send-only` policy — until that is
automated (needs `iam:PutUserPolicy`, not granted here), add the new
identity ARN to the send policy during onboarding, or SES rejects the
send honestly. Decide separately before granting IAM-write power.

## Ferry + enable order (needs Sojib go)

1. Create IAM user + policy above in Sojib's Chrome, read-and-type the
   access key into Lovable Secrets (values never in chat/files).
2. Set the three env names above in Lovable Secrets.
3. Deploy, verify live, add one test domain, publish its DNS, watch
   DKIM/MAIL FROM reach SUCCESS, one test send Delivered.
4. Rollback: set `AWS_SES_AUTOMATION_ENABLED=0` (or remove it) — gate
   and provisioning turn off, manual onboarding resumes, no data loss.
