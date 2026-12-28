# SMTP submission — proof record (28 Dec 2026)

Sojib: "Also SMTP is activated" → "Okay can you do?"

## Built

- `packages/smtp-server/` — zero-dependency Node ≥ 22 SMTP submission server.
  - STARTTLS on 587, implicit TLS on 465; AUTH refused before TLS (538,
    and not advertised in EHLO until TLS is active).
  - Username `replay`, password = Replay API key (`rp_...`), verified
    against the Replay API at AUTH time; key never stored/logged (SHA-256
    hash cached 5 min). Auth-failure rate limit per IP (10 / 10 min → 421).
  - No open relay: MAIL FROM / RCPT TO refused until authenticated (530).
  - Every message forwards to `POST /api/public/emails`, so verified-domain,
    quota, tiered rate limit, suppressions, idempotency (from `Message-ID`),
    delivery log, signed webhooks and Powered-by-Replay footer apply exactly
    as API/MCP sends. No second sending path, no backend provider exposed.
  - MIME: multipart/alternative text+HTML, base64/quoted-printable,
    encoded-word headers, cc/bcc derived from envelope vs headers.
    Attachments and non-text parts rejected 552, never silently dropped.
    Max 50 recipients, 2 MB. From-header domain must match MAIL FROM domain.
  - Refuses to start without a TLS certificate (`SMTP_ALLOW_INSECURE=1` is
    local-test only).
- Self-host: `docker-compose.yml` opt-in `smtp` profile (587/465, certs in
  `./smtp-certs/`, forwards to the app service), `.env.example` SMTP names,
  `self-host/README.md` §6, `packages/smtp-server/README.md` + Dockerfile.
- Public copy sweep: docs gain an SMTP section (settings table), features /
  homepage / product / about / architecture / showcase / guide / FAQ /
  roadmap / llms updated from "SMTP (roadmap)" to self-host beta +
  managed endpoint provisioning. Roadmap page no longer names the backend
  sending provider.

## Proof

- Tests 292/292 (46 files), incl. new `smtp-server.test.ts` 5/5: MIME parse,
  attachment rejection, AUTH/MAIL refused pre-TLS, wrong key 535 after
  STARTTLS, authenticated send forwarded to API with to/bcc split +
  idempotency key. `tsc --noEmit` clean, `bun run build` green.
- Live-API proof (Python smtplib against the server pointed at
  https://replay.email/api/public/emails, self-signed local cert):
  EHLO 250 → AUTH not advertised pre-TLS → STARTTLS ok → fake key rejected
  535 by the live Replay API → unauthenticated MAIL 530 → implicit-TLS
  EHLO 250. No real email sent.
- Commit `4b8691e`, Lovable deploy `8f76f120`. Live 200 `/`, `/docs`
  (SMTP section, "587 STARTTLS · 465 implicit TLS"), `/features`
  ("SMTP submission (self-host beta)"), `/roadmap`, `/llms.txt`.

## Honest remainder — managed endpoint not live yet

`smtp.replay.email` has no DNS record and no public TCP host yet: the
managed app runs on a Worker platform that cannot listen on TCP 587/465,
and no VPS/TCP host exists in the access pool (Oracle tenancy never
completed, Render is HTTP-only, no-spend/no-card rule stands). The server
itself is done and tested; activating the managed endpoint needs exactly
one small always-on TCP host (any $0-credit/free-tier VM or a ~$5 VPS with
Sojib's spend go), then: DNS A `smtp.replay.email` → host, Let's Encrypt
cert for that name, `docker compose --profile smtp up` (or plain
`node packages/smtp-server/src/server.mjs` with `REPLAY_API_URL` default),
one real authenticated send + Delivered proof, then copy flips from
"in provisioning" to live. Until then public copy says provisioning —
never claim managed SMTP is live before that send proves it.
