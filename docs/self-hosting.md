# Self-hosting Replay — Docker pack (beta, 28 Dec 2026)

Install guide: [`self-host/README.md`](../self-host/README.md).
Pack: `Dockerfile` (Bun build, Node 24 runtime, non-root, healthcheck),
`docker-compose.yml` (app + retry/retention cron sidecar + opt-in `smtp` profile),
`self-host/apply-schema.sh` (schema files applied in dependency order to
your own Supabase Postgres).

## Works

- App builds as a Nitro `node-server` bundle (`NITRO_PRESET=node-server`)
  and serves dashboard/API/MCP from one container on port 3000.
- Delivery engines: Amazon SES or Postal (`docs/postal-self-host.md`).
- All secrets via environment variables (`.env.example`); none in the repo
  or image. `VITE_SUPABASE_*` are public client config baked at build time.
- AGPL-3.0 license; brand/trademark stays with MarketSync Global.

## Honest limits (beta)

- You bring Supabase (auth + Postgres) and configure its Auth providers;
  the managed service's Lovable Cloud OAuth does not carry over.
- SMTP submission is in the pack (`packages/smtp-server`, compose profile
  `smtp`, STARTTLS 587 / TLS 465, AUTH = Replay API key; you supply the
  certificate + DNS). Inbound receiving needs the SES receipt +
  relay setup (`docs/mailbox-ses-inbound-setup.md`); forwarding aliases
  are managed setup, not self-serve; Postal bounce/complaint intake is
  not built.
- Retention purge stays off until migration applied + periods approved +
  `REPLAY_RETENTION_ENABLED=true`.
- Managed Replay remains the supported deployment; self-hosters are their
  own data controller and publish their own privacy/retention pages.
