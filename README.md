<p align="center">
  <img src="public/logo-icon.svg" alt="Replay envelope and replay-arrow icon" width="72" />
  <img src="public/logo-wordmark-black.svg" alt="REPLAY" width="300" />
</p>

<h1 align="center">Replay — email for apps and AI agents</h1>

<p align="center">
  <strong>Your product's email, sent from your domain — with proof it arrived.</strong><br />
  Your email. Your infrastructure. Your control.
</p>

<p align="center">
  The email behind our whole ecosystem — now yours.<br />
  Live MarketSync ecosystem products sending today: Kyify · Cyber.bd ·
  Marketplaces.bd · Resale.bd · Labour.bd · KYC.bd · Vehicle.bd · DropShop ·
  Telecom.bd · Foods.bd — OTP, welcome, invoice, order, claim and enquiry
  mail, delivered from each product's own domain.<br />
  <a href="https://replay.email/case-studies">Real products. Real mail. Delivered.</a>
  · <a href="https://replay.email/press">Press kit</a>
  · <a href="https://replay.email/pricing">Pricing</a>
</p>

<p align="center">
  <a href="https://replay.email"><img alt="Website" src="https://img.shields.io/badge/website-replay.email-111827" /></a>
  <a href="https://replay.email/docs"><img alt="Docs" src="https://img.shields.io/badge/docs-replay.email%2Fdocs-2563eb" /></a>
  <a href="https://x.com/replayemail"><img alt="X" src="https://img.shields.io/badge/X-%40replayemail-000000?logo=x" /></a>
  <a href="https://www.linkedin.com/company/replay-email/"><img alt="LinkedIn" src="https://img.shields.io/badge/LinkedIn-Replay-0a66c2?logo=linkedin" /></a>
  <img alt="Node 22+" src="https://img.shields.io/badge/node-%3E%3D22-339933?logo=node.js" />
  <a href="LICENSE"><img alt="License AGPL-3.0" src="https://img.shields.io/badge/license-AGPL--3.0-111827" /></a>
  <a href="https://github.com/Sojib-programmer/replay-email/releases"><img alt="Latest release" src="https://img.shields.io/github/v/release/Sojib-programmer/replay-email?color=2EE6A8" /></a>
  <a href="https://github.com/Sojib-programmer/replay-email/stargazers"><img alt="GitHub stars" src="https://img.shields.io/github/stars/Sojib-programmer/replay-email?style=social" /></a>
</p>

<p align="center">
  <a href="https://replay.email/docs">Docs</a> ·
  <a href="https://replay.email/developers">Developers</a> ·
  <a href="https://replay.email/developers#tutorials">Tutorials</a> ·
  <a href="https://replay.email/use-cases/ai-agents">AI agents</a> ·
  <a href="https://replay.email/self-hosting">Self-hosting</a> ·
  <a href="CONTRIBUTORS.md">Contributors</a>
</p>

Replay is email infrastructure for apps and AI agents — API, MCP, mailbox
and delivery logs — managed by MarketSync Global. Launched 10 December 2026,
Replay sends production email for a growing ecosystem of live products, from
identity and marketplaces to commerce and services. The products named above
are MarketSync Global ecosystem products, not external customers. Managed
sending is live at [replay.email](https://replay.email). For developers: one API, full delivery log, signed webhooks —
the email API you own.

> **Status, honestly:** the managed service is live and used in production
> across the MarketSync ecosystem. Self-hosting is an ownership path in
> progress — the Docker self-host pack is in the repo (beta, see
> self-host/README.md), SMTP submission is in the self-host pack (beta; managed endpoint provisioning), and the SDK/CLI in `packages/` are not on npm yet. See
> [docs/self-hosting.md](docs/self-hosting.md) and
> [docs/public-release.md](docs/public-release.md) for exactly what works
> today and what does not.

## What it does

- Send transactional email via `POST /api/public/emails` (API-key auth,
  verified-domain sender rule, 200-email free trial, no card).
- Connect AI tools via OAuth MCP: send email, check delivery logs, list
  domains and suppressions — scoped per grant.
- Delivery events, suppressions, and HMAC-signed webhooks with durable
  retries — every send leaves a delivery record you can inspect.
- Dashboard: mailbox, domains, API keys, email log, webhooks, billing.
- Free tools: SPF/DKIM/DMARC checker and email templates at
  [replay.email/tools](https://replay.email/tools).

## Pricing (managed)

| Plan | Price | Emails/month |
| --- | --- | --- |
| Free trial | $0 | 200 total, no card |
| Launch | $9/mo | 10,000 |
| Starter | $19/mo | 50,000 |
| Growth | $49/mo | 200,000 |
| Pay as you go | $5 / $10 | 5,000 / 15,000 credits |
| Yearly pack | $90 / $190 / $490 per year | Launch / Starter / Growth quota, 2 months free |

Monthly hard cap — no surprise overage charge. Paid plans have no daily
plan limit. Every email sent through Replay carries a small
“Powered by Replay” footer linking to replay.email, on every plan
(Sojib, 26 Dec 2026 — supersedes the earlier no-footer rule).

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
Never commit real secret values.

## Docs

- [Self-hosting readiness](docs/self-hosting.md)
- [Public release checklist](docs/public-release.md)
- [Postal delivery engine](docs/postal-self-host.md)
- [AWS SES setup](docs/aws-ses.md)
- [Brand](docs/brand.md)
- [Contributing](CONTRIBUTING.md)
- Security reports: see [SECURITY.md](SECURITY.md)

## Contributors

Built in the open by **Sojib Ahmmed**
([@Sojib-programmer](https://github.com/Sojib-programmer)), founder of
MarketSync Global — with room for you. Real humans only, credited for
what they actually did: see [CONTRIBUTORS.md](CONTRIBUTORS.md) and the
[Code of Conduct](CODE_OF_CONDUCT.md). Docs, tutorials, templates,
translations, tests, and bug reports count, not only code.

<a href="https://github.com/Sojib-programmer/replay-email/graphs/contributors">
  <img src="https://contrib.rocks/image?repo=Sojib-programmer/replay-email" alt="Replay contributors" />
</a>

## License

Replay is open source under the [GNU Affero General Public License
v3.0](LICENSE) (AGPL-3.0-only). Copyright (C) 2026 MarketSync Global.
The Replay name and logo are trademarks of MarketSync Global; the license
covers the code, not the brand. The Docker self-host install pack is in the repo (beta) — see
[self-host/README.md](self-host/README.md).
