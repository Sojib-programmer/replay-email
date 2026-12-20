# Grok — custom MCP connector pack (Replay)

Prepare-only. **Catalog intake unknown. Custom connector only.**

## What is proven vs unknown (21 Dec 2026)
- Search returned **no official xAI catalog submission route** and no official xAI URL in result lists that can be cited verbatim here. Per pack rule (official URLs only), this file cites nothing for Grok rather than dressing secondary guides as official.
- Secondary guides consistently describe: grok.com/connectors → New Connector → Custom → paste MCP server URL → complete OAuth/API-key auth → Grok discovers tools. Built-in + catalog (pre-configured) + custom MCP are the three kinds; Business/Enterprise team admin provisions connectors first via cloud console. Server must be public-internet reachable (localhost/private ranges rejected).
- **Treat every step above as to-verify live** in a real Grok account before publishing user instructions. Do not claim a Grok catalog listing, partner status, or review timeline.

## Replay values (custom connector)
- Name: `Replay`
- MCP server URL: `https://replay.email/api/public/mcp`
- Auth: OAuth 2.1 DCR + PKCE, scopes `email:send email:read domains:read suppressions:read offline_access` (legacy API key only if Grok's dialog offers header/key auth and user chooses it — OAuth preferred)
- Values ready: `manifests/grok-custom-connector.json`
- Privacy https://replay.email/privacy · Terms https://replay.email/terms · Support https://replay.email/contact

## User instructions draft (publish only after live verify)
1. Open Grok connectors page, choose New Connector → Custom.
2. Name it Replay, paste `https://replay.email/api/public/mcp`.
3. Sign in to Replay and approve scopes. Grant `email:send` only if you want Grok to send; read scopes are enough to inspect mail/domains/suppressions.
4. Ask: "List my recent Replay emails" / "Check my Replay domains" — confirm before any send.
Business/Enterprise: your team admin may need to add the connector first.

## Blockers
B1 OAuth live proof (Grok OAuth client behaviour unverified — DCR redirect URIs, refresh) · B2 tool accuracy · B3 annotations (confirmation UX unknown) · **B9 Grok catalog intake unknown** — monitor xAI documentation; if a catalog/partner intake appears, this pack's listing copy/test cases transfer directly.
