# Replay inbound relay

Parses raw mail and POSTs it, Ed25519-signed, to
`POST https://replay.email/api/public/ses-inbound`. The ingest stores
it in the mailbox of every recipient whose domain is verified in
Replay. Unknown domains store nothing (404). Duplicate `messageId`
per owner is a no-op. Spam/virus FAIL lands in Spam, never Inbox.

Auth: relay signs `${timestamp}.${body}`; server verifies against the
relay public key (env `REPLAY_INBOUND_PUBLIC_KEY` or the baked-in
key). The private key lives only in the relay secret store
(`REPLAY_INBOUND_PRIVATE_KEY`, base64 raw 32-byte seed). Never commit
it, never paste it in chat. Rotate: generate a new pair, set the
server env to the new public key, set the relay secret, redeploy.

## Route A — Cloudflare Email Worker (zones we run)

1. Build: `npm run build:worker` (esbuild bundle, postal-mime inside).
2. Deploy the worker with secret binding `REPLAY_INBOUND_PRIVATE_KEY`.
3. Email Routing on the zone: rule per address (or catch-all) →
   action `worker`. Keep existing forward rules untouched; a literal
   rule beats catch-all.
4. Proof: external mail to the address lands in Mailbox → Inbox;
   redelivery stores one copy; mail to an unverified domain rejects.

## Route B — SES receiving (customer domains)

Customer points MX `10 inbound-smtp.eu-north-1.amazonaws.com` at SES
**only after we enable the domain** (receipt rule + relay must exist
first, or mail bounces). AWS side, in order:

1. Private S3 bucket (block public access, encryption, lifecycle =
   retention decision) for raw `.eml`.
2. Lambda from `src/ses-lambda.ts` (bundle with esbuild; add
   `@aws-sdk/client-s3`), env `REPLAY_INBOUND_PRIVATE_KEY` from
   Secrets Manager, DLQ + alarm on failures. IAM: `s3:GetObject` on
   that bucket only.
3. SES receipt rule set (active), rule per enabled domain, spam +
   virus scan ON, actions: S3 then Lambda.
4. Domain identity verified for receiving in eu-north-1.
5. Customer adds the MX record shown in Mailbox. Never replace
   existing root MX without a migration plan for current mail.

Retry contract both routes: 5xx/network = retry (sender or
Lambda/SNS+DLQ); 400/401/403/404 = never retry.

## Limits today (honest)

- Attachments: metadata only (name/type/size noted in the message);
  bodies are not stored until attachment storage + virus scan ship.
- Catch-all per verified domain: any local part is accepted.
- Stored-message plan quota enforced on ingest; oversize (>2 MB
  JSON / >10 MB raw on the worker) is rejected visibly, not stored.
