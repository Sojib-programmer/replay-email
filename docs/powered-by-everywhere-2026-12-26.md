# Powered by Replay everywhere — 26 Dec 2026

Decision: Sojib, 26 Dec 2026 05:05 Dhaka — "powerd by for sure", then
"Powered by everywhere". This **supersedes explicitly**:

- 20 Dec 2026: "Powered by Replay" never; no Replay footer in
  brand/customer email; press/partner "Email partner" mention only.
- 21 Dec 2026: free-template-only footer exception, paid removes it.

New rule: **Powered by Replay everywhere.** Every email sent through
Replay carries a small linked "Powered by Replay" footer
(https://replay.email), every plan, no paid removal. Replay sites carry
it in the footer. Ecosystem product sites add it to their site footer
(lane rollout); their sent email already carries it centrally.

## Implemented (Replay repo)

- `src/lib/powered-by.ts` — one footer, HTML + text, idempotent,
  inserts inside `</body>`, missing body part stays missing.
- `src/lib/email-api.server.ts` — `acceptEmail` applies it before
  storage/delivery, so API, MCP, Compose, Mailbox and test sends all
  carry it and the audit row matches delivery. Retry path re-applies
  idempotently, so rows queued before 26 Dec also deliver with it.
- `src/lib/mailbox.server.ts` — Sent copy shows the delivered footer.
- `src/lib/email-templates.ts` — every template copy (text, Minimal,
  Enterprise, legacy `htmlPaid`) carries it; broken logo PNG (404 live)
  removed from the footer.
- `src/lib/template-compose.ts` — loaded template text carries it once.
- `src/components/public-layout.tsx` — site footer "Powered by Replay"
  on every public page.
- Disclosure: `/docs`, `/pricing` (note + comparison row "Yes" all
  plans), `/tools/email-templates`, `/press` usage rules, `README.md`,
  `docs/brand-kit-checklist.md`.

## Proof (pre-deploy)

- Tests 244/244 (37 files), incl. new `powered-by.test.ts` 6/6;
  `tsc --noEmit` clean; production build green; build output contains
  "Powered by Replay" in public + server chunks; no zero-byte files.
- Forbidden-leftover search: no paid-removal / no-footer promise left
  in `src/` (only the guard regex in narrative test).

## Live proof

- GitHub commit `c43f036d99e627e03afb730f710776b98fd3d670` (19 files),
  Lovable `latest_commit_sha` matched, deployment
  `fe62dfd8-44a1-5462-b161-4d430dd1e81f`.
- Live: `/tools/email-templates` SSR contains "Powered by Replay" ×9,
  `/press` ×2; home/pricing/docs JS chunks contain it (public-layout
  chunk ×1, pricing chunk ×2, docs chunk ×1). All 200.
- MCP unauthenticated POST/GET correctly 401, OPTIONS 204, emails API
  401 — after a brief deploy-settling 500 that cleared on recheck.

## Unproven / next

- A real delivered email carrying the footer: internal MCP test send
  blocked — connector access token expired (1h; reconnect was 00:41
  Dhaka) and refresh is rejected through the egress proxy (HTTP 500
  from helper). Needs reconnect approval or a dashboard test send in
  Sojib's Chrome, then Gmail arrival check. Code path is central and
  test-covered; do not claim delivered proof until that lands.
- Ecosystem product **sites** footer rollout is per-lane work; sent
  email from those products is already covered centrally.
- Memory: parent agent records the supersession in MEMORY.md
  (subagent memory files are read-only).
