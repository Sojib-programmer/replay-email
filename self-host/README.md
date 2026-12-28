# Self-host Replay with Docker

Run your own Replay instance: dashboard, API, MCP, mailbox, delivery logs.
You bring a Supabase project (auth + Postgres) and a delivery engine
(Amazon SES or Postal). You are the data controller for your instance —
publish your own privacy/retention pages; do not present it as the
official Replay service. Code is AGPL-3.0; the Replay name/logo are
trademarks of MarketSync Global.

## 1. Supabase project

Create a project at supabase.com (or self-host Supabase). Note the project
URL, publishable key, service-role key, and the Postgres connection string
(Settings → Database). Enable email auth; add Google/Microsoft providers in
Supabase Auth if you want social sign-in (the managed service's Lovable
Cloud OAuth does not carry over).

Apply the schema once, in order:

```sh
DATABASE_URL='postgresql://postgres:...@db.<ref>.supabase.co:5432/postgres' \
  ./self-host/apply-schema.sh
# add --with-retention only after you approve retention periods;
# the purge itself stays off until REPLAY_RETENTION_ENABLED=true
```

## 2. Configure

```sh
cp .env.example .env
```

Fill in your values. Required: `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`,
`SUPABASE_SERVICE_ROLE_KEY`, the matching `VITE_SUPABASE_*` pair (public
client config, baked into the browser bundle at build time — rebuild the
image if they change), one delivery engine (`AWS_*` for SES or
`POSTAL_*`), `LOVABLE_CRON_SECRET` (any long random value; historical name,
it is the cron bearer secret), `REPLAY_INBOUND_SECRET` and
`REPLAY_PAYMENT_WEBHOOK_SECRET` (generate your own). Everything else is
optional and documented in `.env.example`.

## 3. Run

```sh
docker compose up -d --build
curl -I http://localhost:3000/
```

Compose starts the app on `${REPLAY_PORT:-3000}` plus a cron sidecar that
calls the retry worker every 5 minutes and the retention worker daily
(retention deletes nothing unless enabled). Put a TLS reverse proxy
(Caddy, Nginx, Cloudflare Tunnel) in front before exposing it publicly;
set your Supabase Auth site URL / redirect URLs to your public origin.

## 4. Delivery + DNS

- **SES:** verify your sending domain in SES, publish DKIM/SPF/DMARC and
  the MAIL FROM records Replay shows on the Domains page, point the SNS
  topic at `https://<your-host>/api/public/ses-events`, and set
  `AWS_SES_SNS_TOPIC_ARN`. See `docs/aws-ses.md`.
- **Postal:** run Postal per `docs/postal-self-host.md` (needs port 25,
  reverse DNS, its own DNS), then set `POSTAL_API_URL` +
  `POSTAL_SERVER_API_KEY`. Postal bounce/complaint intake is not built yet.

## 5. Backup, upgrade, security

- **Backup:** Supabase PITR/backups cover the database; back up `.env`
  separately (secrets are not in the image or repo). Test a restore.
- **Upgrade:** `git pull && docker compose up -d --build`. Apply any new
  SQL file named in the release notes before starting the new image.
- **Security:** keep the service-role key server-only, rotate
  `LOVABLE_CRON_SECRET` / inbound / payment secrets if leaked, keep
  Turnstile on for signup (`docs/turnstile-signup.md`), and never expose
  port 3000 directly to the internet without TLS in front.

## 6. SMTP submission (optional)

Any SMTP-speaking app can send through your instance. Put a TLS
certificate for your SMTP hostname in `smtp-certs/fullchain.pem` +
`smtp-certs/privkey.pem` (for example Let's Encrypt), point
`smtp.<your-domain>` DNS at this host, set `SMTP_HOSTNAME` in `.env`, then:

```sh
docker compose --profile smtp up -d --build
```

Clients connect to port 587 (STARTTLS) or 465 (implicit TLS), username
`replay`, password = their Replay API key (`rp_...`). AUTH is refused
before TLS and there is no open relay: sends go through the app API, so
verified-domain, quota, rate-limit, suppression, log, webhook and
Powered-by-footer rules apply. Text/HTML only, max 50 recipients, 2 MB.
Details: `packages/smtp-server/README.md`.

## Honest limits

Inbound receiving needs
the SES receipt + relay setup in `docs/mailbox-ses-inbound-setup.md`.
Forwarding aliases are managed setup, not self-serve. Billing rails are
optional for self-hosters — leave checkout links empty for invoice flow.
