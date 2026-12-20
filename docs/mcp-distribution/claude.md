# Claude — Connectors Directory pack (Replay)

Prepare-only. Fastest directory of the four; recommended first submission (on Sojib go).

## How Anthropic distribution works now
Submit a remote MCP server through the developer portal (claude.ai/directory/manage), choose **MCP connector**, work through 10 steps. Anyone on a paid Claude plan can submit (Pro/Max/Ultra/Team/Enterprise; Team/Enterprise Owner or Directory permission). Automated policy scan; by default listed as **Community**; Anthropic may escalate to **Verified** human review. You select Publish yourself after approval. No partner program, no identity verification, no domain token, no demo video in portal steps.
Sources: https://claude.com/docs/directory/publish · https://claude.com/docs/connectors/building/submission · https://claude.com/docs/connectors/building/review-criteria · https://claude.com/docs/connectors/building/authentication

## Replay values
- Server URL: `https://replay.email/api/public/mcp` (remote, HTTPS, no cross-host redirect)
- Auth: OAuth 2.0 — `oauth_dcr` (Dynamic Client Registration, supported by default). Alternatives documented: CIMD, Anthropic-held credentials (enter client in portal), static headers (custom connectors only — not our directory route), none (not us).
  - 401 must start sign-in (Claude ignores WWW-Authenticate on 200); discovery/registration/token endpoints answer within 10s, refresh within 30s; PKCE; Claude callback must be allowed by DCR.
  - Scopes: `email:send email:read domains:read suppressions:read offline_access`
- Listing: name `Replay` (≤100), one-liner ≤200, description ≤2000, 1–5 categories, docs URL, privacy https://replay.email/privacy, support https://replay.email/contact, icon, permanent URL slug (choose `replay` — permanent once published).
- Field values ready: `manifests/claude-connector-listing.json`
- Data handling answers: first-party API (Replay's own), reads + writes, no health data, no sponsored content.

## Portal steps mapped to Replay
1. Connection — paste MCP URL (single URL for all users; per-customer URLs need Verified before publish — not us)
2. Tools — sync from server; fix flagged titles/annotations on server first (**Blocker B3**)
3. Listing — values from manifest; slug `replay`
4. Use cases — send transactional mail, inspect sent mail, check domains/suppressions; prerequisite: Replay account + verified sending domain
5. Company — MarketSync Global, https://replay.email, primary contact
6. Authentication — required, OAuth (DCR)
7. Data handling — own first-party API
8. Test & launch — confirm every tool run via MCP Inspector / custom connector in Claude; **do not put credentials in portal** (Verified reviewer asks by email — test account **Blocker B6**)
9. Compliance — 7 policy acknowledgments, all required
10. Review and submit → automated scan → Publish

## Review criteria Replay must pass
- Separate read/write tools (we do — no catch-all `api_request`); names ≤64 chars; narrow accurate descriptions; no prompt-injection patterns in descriptions (describe the tool, never instruct Claude).
- Every tool `title` + `readOnlyHint: true` (reads) or `destructiveHint: true` (`send_email`).
- Valid calls succeed; bad input returns actionable errors (never bare "Internal Server Error").
- Unsupported use cases: money/crypto transfer, AI media generation — not Replay. Email sending itself is not listed as unsupported; keep anti-abuse story clear (verified-domain sender, suppressions, account-scoped).
- Public documentation live by publish date; privacy policy complete (missing/incomplete = immediate rejection for local; treat as required for remote too).

## Custom-connector path (no review, ship first)
Anyone can add Replay today as a custom connector by URL (OAuth sign-in, or API key via request headers for legacy users).
Source: https://claude.com/docs/connectors/custom/add-unlisted
Publish steps on replay.email/docs before/without directory listing.

## Blockers for Claude specifically
B1 OAuth live proof · B2 tool list accuracy · B3 annotations · B6 test account (only if Verified escalation) · B10 paid plan/Owner to submit. No B4/B5/B7 — that is why Claude goes first.
