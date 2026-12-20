# Replay MCP — distribution submission packs

Status: **prepare-only. No submission, no spend, no account creation.**
Date prepared: 21 Dec 2026. Owner: Replay (A MarketSync Global product).

## 1. What exists today (audit)

| Item | State | Evidence / note |
|---|---|---|
| Managed email | Live | Replay managed sending live; MCP is a distribution surface on top, not a new product |
| MCP endpoint | `https://replay.email/api/public/mcp` | Public HTTPS, stable URL — required by every directory below |
| Auth upgrade in progress | OAuth 2.1, Dynamic Client Registration (DCR), PKCE | Scopes: `email:send`, `email:read`, `domains:read`, `suppressions:read`, `offline_access` |
| OAuth endpoints in code | authorize `https://replay.email/oauth/authorize`, token `https://replay.email/api/public/oauth/token`, register `https://replay.email/api/public/oauth/register`, revoke `https://replay.email/api/public/oauth/revoke` | Read from `src/lib/mcp-oauth.ts` 21 Dec 2026; **live proof still required before any submission** |
| Tools intended | `send_email`, `list_emails`, `get_email`, `list_domains`, `list_suppressions` | Scope map covers all five in `mcp-oauth.ts` |
| Tools in code today | `send_email`, `list_emails`, `get_email` only | `src/lib/mcp.ts` read 21 Dec 2026 — `list_domains` / `list_suppressions` not yet exposed. **Blocker for listing copy that promises them** |
| Tool annotations | **Missing** | No `title`, `readOnlyHint`, `destructiveHint`, `openWorldHint` found in `src/lib/mcp.ts`. Claude and OpenAI both flag/reject missing annotations (see platform files) |
| API key | Legacy only | Keep for existing API/SDK/CLI users. Do **not** present API-key auth to OpenAI/Claude/Gemini directory review — OpenAI public MCP submissions do not support API keys/fixed bearer tokens |
| Privacy / Terms / Support | Existing | https://replay.email/privacy · https://replay.email/terms · https://replay.email/contact (support) · https://replay.email (website) |
| Brand assets | Existing | Logo `/logo.png`, PWA icon `/icon-512.png`, navy `#101B38`, indigo `#635BFF` (docs/brand.md). Square icon ≥512×512 needed for Google; OpenAI needs composer/logo assets in ZIP |
| Test account / demo recording | **Not ready** | See blockers — both are review requirements, neither exists yet |

### Honest claim boundary
- Say: send transactional email from a verified domain, inspect sent mail, check domains/suppressions (once those two tools ship).
- Do not say: inbox/receiving, marketing campaigns, deliverability guarantees, uptime/customer counts. No invented metrics (brand rule).
- `send_email` is a write with external effect: mark `destructiveHint: true` (Claude/OpenAI/Google confirmation flows key off this), `readOnlyHint: false`, `openWorldHint: true`. Read tools: `readOnlyHint: true`, `destructiveHint: false`.

## 2. Strategy — order matters

1. **Custom-connector first, directory second (all platforms).** Every platform lets a user paste the MCP URL today with no review. Publish install instructions on replay.email/docs first; that is distribution that needs no approval, identity check, or spend.
2. **Claude directory first.** Lowest gate: paid Claude plan to submit, automated scan, Community listing by default, publish yourself. No identity verification, no domain challenge token, no demo video in the portal steps.
3. **ChatGPT (OpenAI plugin) second.** Highest value, highest gate: verified individual/business identity, domain challenge token, ZIP package, 5+3 test cases, demo recording, reviewer test account, human review. Prepare everything here so submission is one sitting once Sojib approves identity verification.
4. **Gemini Connected Apps third.** Catalog path exists (Google Connected Console, preview) but intake/access is not proven for us, and custom apps for end users are US/18+/personal-account/English gated. Prepare pack, apply only on explicit go.
5. **Grok last / custom-only.** Custom MCP connector path is documented in secondary sources; **no official catalog intake found** in search 21 Dec 2026. Ship custom-connector instructions only; do not promise a Grok catalog listing.

One server, one listing identity everywhere: name **Replay**, developer **MarketSync Global**, same endpoint, same scopes, same privacy/terms/support URLs. Never a second MCP URL per platform (Google snapshots tools per version; OpenAI rescans the hosted server — a forked URL forks maintenance).

## 3. Shared checklist (before ANY submission)

- [ ] OAuth 2.1 live-proven end to end: discovery metadata, DCR, PKCE S256, authorize → token → refresh (`offline_access`), revoke, 401 + `WWW-Authenticate` on unauthenticated call
- [ ] All five tools exposed, or listing copy cut to the three that exist
- [ ] Every tool: `title`, narrow description, `readOnlyHint`/`destructiveHint` (+ `openWorldHint` for OpenAI/Google)
- [ ] Scope enforcement proven: read-only token cannot `send_email`; send token cannot read another account's mail
- [ ] Verified-domain sender rule enforced in `send_email` (no spoofed From)
- [ ] Suppression check on send (suppressed recipient is refused/flagged, never silently sent)
- [ ] Dedicated reviewer test account: seeded verified domain + sample sent mail + one suppression, no MFA/email/SMS/magic-link, not a real user
- [ ] Demo recording hosted at a reviewer-accessible URL (script in `demo-script.md`)
- [ ] Privacy policy covers MCP/OAuth data: what tools read, token storage/retention, third-party sharing, contact — re-read https://replay.email/privacy against this before submitting
- [ ] Support route staffed: https://replay.email/contact
- [ ] Sojib explicit go per platform (identity verification + submission are his call; no spend without go)

## 4. Exact blockers (named, not generic)

| # | Blocker | Blocks | Who/what unblocks |
|---|---|---|---|
| B1 | OAuth upgrade not yet live-proven | All directories | Engineering proof run (discovery/DCR/PKCE/refresh/revoke) |
| B2 | `list_domains`, `list_suppressions` not in `tools/list` yet | Listing copy accuracy | Ship tools or cut copy to 3 tools |
| B3 | Tool annotations missing (`title`/hints) | Claude portal flags; OpenAI scan findings; Google confirmation | Add annotations in `src/lib/mcp.ts` (separate approved job — not done here) |
| B4 | Identity verification (OpenAI individual/business; publish name = verified name) | ChatGPT submission | Sojib, in OpenAI Platform organization settings |
| B5 | Domain challenge token not hosted: OpenAI plain-text token at `/.well-known/openai-apps-challenge`; Google JSON at `/.well-known/google-connected-apps` | ChatGPT + Gemini verification | Token issued inside each portal at submission time, then hosted (needs src/public change — separate go) |
| B6 | Reviewer test account does not exist | OpenAI + Google review; Claude Verified review if escalated | Create seeded account, no MFA, sample data |
| B7 | Demo recording does not exist | OpenAI review (required) | Record from `demo-script.md`, host reviewer-accessible URL |
| B8 | Gemini: Connected Apps preview/catalog intake + US gating unknown for us | Gemini catalog listing | Apply for preview access on Sojib go; custom-app path is user-side US/18+/personal/English only |
| B9 | Grok: catalog intake unknown — no official submission route found | Grok catalog listing | Monitor xAI docs; custom connector only until a route is published |
| B10 | Paid Claude plan + Owner/Directory permission to submit | Claude submission | Confirm submitting account/plan before portal sitting |

## 5. Files in this pack

- `chatgpt.md` — OpenAI plugin directory pack
- `claude.md` — Claude Connectors Directory pack
- `gemini.md` — Gemini Connected Apps / custom apps pack
- `grok.md` — Grok custom MCP connector pack (catalog unknown)
- `test-cases.md` — 5 positive + 3 negative, shared across platforms
- `demo-script.md` — recording script (OpenAI-required, reusable)
- `manifests/openai-plugin.json` — plugin listing + review fields (ZIP root `plugin.json`)
- `manifests/openai-mcp.json` — OpenAI `mcp.json` (DCR OAuth)
- `manifests/claude-connector-listing.json` — Claude portal field values
- `manifests/gemini-connected-app.json` — Google Connected Console field values
- `manifests/grok-custom-connector.json` — Grok custom connector values
- `manifests/generic-mcp.json` — generic MCP client config (custom-connector installs)

## 6. Official sources used (verbatim, checked 21 Dec 2026)

- OpenAI: https://developers.openai.com/plugins/deploy/submission
- OpenAI: https://developers.openai.com/plugins/build/plugins
- OpenAI: https://developers.openai.com/plugins/deploy/app-review
- Anthropic: https://claude.com/docs/directory/publish
- Anthropic: https://claude.com/docs/connectors/building/submission
- Anthropic: https://claude.com/docs/connectors/building/review-criteria
- Anthropic: https://claude.com/docs/connectors/building/authentication
- Anthropic: https://claude.com/docs/connectors/custom/add-unlisted
- Google: https://developers.google.com/connected-apps
- Google: https://developers.google.com/connected-apps/gpc/perform-the-steps
- Google: https://developers.google.com/connected-apps/mcp/dev-mode/usage
- Google: https://developers.google.com/connected-apps/gpc/troubleshooting
- Google: https://support.google.com/gemini/answer/17209137
- xAI/Grok: **no official catalog-intake URL returned in search** — see `grok.md`. Nothing cited for Grok rather than citing secondary sources as official.

## Update 21 Dec 2026 (same-day build)
- B2 resolved in code: `list_domains` + `list_suppressions` shipped in tools/list.
- B3 resolved in code: every tool carries title/readOnlyHint/destructiveHint/idempotentHint/openWorldHint.
- OAuth layer built: DCR, PKCE S256, consent page with per-scope checkboxes, opaque hashed tokens, refresh rotation + family revoke on reuse, revocation endpoint, RFC 9728/8414 metadata. Live E2E proof recorded in the lane report; directory submission still needs Sojib go (B4-B10 remain).
