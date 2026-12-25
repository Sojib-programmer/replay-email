# Sentry connect — Replay (23 Dec 2026)

Audit: no Sentry SDK/DSN/env in src/package.json/.env.example (grep 23 Dec; only SNS topic matches). Existing error path: src/lib/error-capture.ts + lovable-error-reporting.ts.

Connector: custom.sentry-replay read-only, org marketsync-global-llc, us.sentry.io, projects [], token expires 22 Jan 2027 — ROTATE BEFORE 22 Jan 2027 (roadmap). Alerts/Release no access — no alerting promise. Helper cannot create projects.

Plan (browser step, parent): create Sentry project `replay-web` (React/TanStack) in Sojib Chrome, copy DSN (public) tab-to-tab into Lovable env VITE_SENTRY_DSN + server SENTRY_DSN. Never service token in app.
Wiring: @sentry/react browser + server capture in error-capture hook, tracesSampleRate 0.1, sendDefaultPii false, beforeSend scrub via src/lib/sentry-scrub.ts (emails/secrets removed, no bodies/recipients/breadcrumbs with payloads), release = git short SHA if available.
Deploy boundary: local code+tests first, deploy needs Sojib go.
Proof: throw labelled test error, read back via sentry.py issues, report shortId/title/project.

## Update 23 Dec 23:50
Developer Plan, 5K errors/month, $0 spend, no payment method. Sampling/noise control required day one. No upgrade/billing without Sojib go.

## Update 25 Dec 2026 — wiring landed locally (SDK-free, supersedes @sentry/react line above)
Helper re-checked read-only 25 Dec: org marketsync-global-llc (us.sentry.io), projects [] — still no project/DSN, so capture is a complete no-op until env is set. No deploy/push/spend in this step.
- `src/lib/sentry.ts`: hand-rolled envelope sender (no @sentry/* dep, no tracing/breadcrumbs/session replay). Allowlisted fields only (type, scrubbed message, stack frames, source/route tags, environment/release) — no user, request, headers, cookies, bodies, recipients, arbitrary context. Noise: sampleRate env-tunable (default 1), identical fingerprint deduped 60s, hard cap 50 events/rolling hour per process/session, 3s send timeout, never throws.
- `src/lib/sentry-scrub.ts`: expanded scrub (emails, Bearer/JWT/known secret shapes, password/token/api_key assignments, URL query strings; route = path only) + DSN parser (https + public key + numeric project; legacy DSN password dropped, never sent).
- `src/lib/sentry-client.ts` (VITE_SENTRY_DSN): window error/unhandledrejection listeners installed once from root component; root error boundary also captures. `src/lib/sentry.server.ts` (SENTRY_DSN from bindings env or process.env): SSR h3-swallowed + fetch-catch capture in `src/server.ts`.
- Env documented in `.env.example` (DSN + optional sample rate/environment/release, both VITE_ and server forms). DSN is public; service-account token never goes in app env.
- Tests: `src/test/sentry.test.ts` (14) + existing scrub tests (2) green; tsc clean; eslint clean on touched files. Full suite: 188/190 — 2 failures in a concurrent lane's retention tests, unrelated (no Sentry import).
Remaining (parent/browser + Sojib go): create Sentry project `replay-web`, ferry DSN into Lovable env VITE_SENTRY_DSN + SENTRY_DSN, deploy, throw labelled test error, read back via `sentry.py issues`. Rotate service token before 22 Jan 2027.
