# WP-000 — Baseline and gap audit (10 Dec 2026)

Status: DISCOVERED. Read-only audit against live reality; no backend, DNS,
Supabase, or production-data changes in this work package. The only code change
is the transparent logo asset swap approved with WP-000.

## Repository and stack (VERIFIED)
- Repo: Sojib-programmer/replay-email (private), branch main.
- Baseline commit before WP-000: 0b5db08367ff872860515828906cb8f392b82271.
- Local copy: ~/workspace/replay-email (not a git checkout; pushes are
  selective GitHub API commits on top of remote main, never history rewrites).
- Framework: TanStack Start + React + TypeScript, Tailwind CSS v4, shadcn/ui,
  Lucide icons. Package manager: npm (bun.lock also present).
- Commands: `./node_modules/.bin/tsc --noEmit`, `npm test` (vitest),
  `npm run build` (vite). Lint script exists; full lint baseline NOT RUN.
- Deploy: Lovable project 33e62434-b057-492e-83a7-406eaa3f9331 publishes to
  replay.email (Cloudflare DNS). GitHub push syncs Lovable; publish is separate.

## Implemented (VERIFIED live 10 Dec 2026)
- Public site: home, product, features, how-it-works, self-hosting, docs,
  pricing (planned), FAQ, roadmap, changelog, blog, about, security, privacy,
  terms, early-access. SEO metadata, sitemap.xml, robots.txt.
- Auth: Google and Microsoft via Lovable Cloud. GitHub OAuth NOT supported by
  Lovable Cloud Auth (no provider setting); requires own Supabase backend.
- Dashboard (real data): overview counts, email activity + message detail,
  API keys, domains, webhooks, settings.
- Public API: POST/GET /api/public/emails, API-key-hash auth, verified-domain
  sender rule, HMAC-signed webhooks, email log.
- Postal client integration in acceptEmail; delivery activates only when
  POSTAL_API_URL and POSTAL_SERVER_API_KEY secrets are set. No Postal server
  is hosted yet; no test email has been sent.

## Planned / not implemented (labelled as such in UI)
- SMTP submission, templates backend, suppressions backend, team members,
  billing, managed plans, open-source release, message replay action,
  workspaces, delivery events (bounce/complaint) processing.

## Backends (VERIFIED, values never recorded)
- Live app backend: Lovable Cloud (project ref in supabase/config.toml).
- Own Supabase project quimzlkabcwkpqmyqrnn: schema applied
  (api_keys, domains, emails, webhooks), not the live backend. Owner decision:
  keep both. Supabase is read-only unless a WP explicitly authorizes a write.
- Env names read by code: SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY,
  SUPABASE_SERVICE_ROLE_KEY, VITE_SUPABASE_URL, VITE_SUPABASE_PUBLISHABLE_KEY,
  POSTAL_API_URL, POSTAL_SERVER_API_KEY.

## Blockers and risks
- BLOCKED: Postal hosting. Docker cannot run on the agent VM (namespace join
  blocked). Oracle SSO account exists; no OCI tenancy found yet — Free Tier
  signup (incl. card verification) must be completed by the owner. Oracle
  blocks outbound port 25 by default on new tenancies; exemption or relay
  may be required. Compose pack: ~/workspace/postal/.
- RISK: tracked .env in GitHub repo (values not read). Removal/rotation is a
  separate owner decision.
- RISK: GitHub repo is private while public copy positions open-source as
  planned; keep that labelling until release is verified.
- NOT TESTED: signed-in visual walk of new dashboard pages; Microsoft
  end-to-end sign-in by owner; lint baseline; accessibility audit.

## Recommended next WP
WP-001: signed-in dashboard QA walk + accessibility/design QA fixes, or
Oracle tenancy completion by owner followed by Postal host readiness audit
(read-only). Owner chooses; do not start without approval.
