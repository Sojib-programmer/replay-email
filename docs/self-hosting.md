# Self-hosting Replay — readiness (honest state, 11 Dec 2026)

## Works today

- App runs from source: `npm install && npm run dev` with your own Supabase
  project (schema: `drizzle/migrations/` + `docs/aws-ses-suppressions-migration.sql`).
- Delivery engines: Amazon SES (managed, proven live) or Postal
  (see `postal-self-host.md` for the full Postal server/DNS guide).
- All secrets via environment variables (`.env.example`); none in the repo.

## Not ready yet (gaps before a public self-host release)

1. **No license** — owner must choose (e.g. MIT/AGPL) before any public repo.
2. **No Dockerfile / compose for the Replay app itself** (Postal has one;
   the app currently deploys via Lovable/Cloudflare-style hosting).
3. **Lovable coupling** — auth uses Lovable Cloud managed OAuth
   (Google/Microsoft); a self-hoster needs own Supabase Auth providers.
   GitHub OAuth is not available on Lovable Cloud.
4. **Tracked `.env` in git history** — must be removed/rotated before the
   repo can ever go public.
5. **SES identity automation** — customer-domain DKIM/MAIL FROM is issued
   manually in onboarding today, not automated per domain.
6. **In-process rate limit / idempotency** — single-instance only; durable
   version needs DB-backed counters.
7. Postal bounce/complaint intake for the self-hosted path is not built
   (SES/SNS path is).

## Privacy / branding rules for self-hosters

- Brand is **Replay** (domain replay.email); envelope logo; see `brand.md`.
  Do not present a self-hosted instance as the official Replay service.
- You are the data controller for your instance: publish your own privacy,
  retention and subprocessor pages (templates: the live /privacy, /dpa,
  /data-retention, /subprocessors pages).
