# Contributing to Replay

Thanks for your interest. Replay is built by MarketSync Global; the managed
service at [replay.email](https://replay.email) is the production product.

## Before you start

- Read [docs/self-hosting.md](docs/self-hosting.md) for what works today
  and what is roadmap. Please don't build on roadmap claims.
- Security issues: never open a public issue — see [SECURITY.md](SECURITY.md).
- Never include real API keys, tokens, customer data or email bodies in
  issues, PRs, tests or screenshots.

## Setup

Requires Node.js 22+ (24 LTS recommended) or Bun.

```sh
cp .env.example .env   # your own Supabase project values
npm install
npm run dev
npm test
npm run build
```

## Ground rules

- Pure API rules (validation, sender-domain rule, key hashing, webhook
  signing) live in `src/lib/email-api.ts` with tests in `src/test/`.
  Change a rule → change its test in the same PR.
- Delivery is a single step inside `acceptEmail`
  (`src/lib/email-api.server.ts`); keep the engine swappable.
- Dashboard writes that mint secrets go through
  `src/lib/dashboard.functions.ts` with `requireSupabaseAuth`.
- Do not hand-edit `supabase/migrations/`, `drizzle/` or generated files.
- Honest claims only: no invented metrics, customers, uptime or
  deliverability numbers in code, docs or copy.
- Brand is the single word **Replay** with the REPLAY wordmark and the
  backgroundless black + mint speed-mail icon; MarketSync Global is the
  holding brand. Every email sent through Replay carries a small
  "Powered by Replay" footer, on every plan — do not remove it.
- Be kind and direct: see [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md).
  Contributors are credited in [CONTRIBUTORS.md](CONTRIBUTORS.md).

## Pull requests

- One change per PR, with tests passing (`npm test`, `npx tsc --noEmit`,
  `npm run build`).
- Describe what changed, why, and how you verified it.
- By contributing you agree your contribution is licensed under the
  repository license, AGPL-3.0-only (see [LICENSE](LICENSE)). Ask first
  before large contributions so effort is not wasted.
