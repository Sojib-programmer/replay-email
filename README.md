# Replay

Transactional email API for developers. Your email. Your infrastructure. Your control.

Live: https://replay.email · A MarketSync Global product. Launched 10 December 2026.

> **Status:** managed sending is live (Amazon SES, eu-north-1). Self-hosting
> is an ownership path in progress — see [docs/self-hosting.md](docs/self-hosting.md)
> for exactly what works today and what does not. This repository is private;
> no public open-source release has been made yet.

## What it does

- Send transactional email via `POST /api/public/emails` (API-key auth,
  verified-domain sender rule, 200-recipient free trial, no card).
- Delivery via Amazon SES (managed) or Postal (self-hosted engine), selected
  in `acceptEmail`; bounce/complaint/delivery events via SNS intake,
  suppressions, and HMAC-signed webhooks.
- Dashboard: domains, API keys, email log, webhooks, test send.
- MCP endpoint, TypeScript SDK and CLI in `packages/`.

## Develop

Requires Node.js 22+ (24 LTS recommended; Node 20 reached end of life
30 April 2026) or Bun.

```sh
cp .env.example .env   # fill in your own Supabase project values
npm install
npm run dev
npm test
npm run build
```

## Configuration

All configuration is environment variables — see [.env.example](.env.example).
Never commit real values; `.env` is git-ignored.

## Docs

- [Self-hosting readiness](docs/self-hosting.md)
- [Postal delivery engine](docs/postal-self-host.md)
- [AWS SES setup](docs/aws-ses.md)
- [Brand](docs/brand.md)
- Security reports: see [SECURITY.md](SECURITY.md)

## License

No license has been granted yet. All rights reserved by MarketSync Global
until a license file is added by the owner.
