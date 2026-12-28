# Outbound MCP + SDKs + docs A-Z — proof

Date: 28 Dec 2026. Sojib order: outbound system other companies/apps connect
through MCP for development, Google OAuth, TypeScript/Python/other languages;
documentation A-Z compact, converting, institution level. Plus: site footer
Powered by Replay + brand copyright bar removed (email footer unchanged);
skip-content popup hidden.

## Built
- Outbound MCP already live: `POST /api/public/mcp`, OAuth 2.1 + PKCE + DCR,
  5 tools, 4 scopes, Google/Microsoft/email sign-in on consent. Docs now
  present it as the partner/agent connect route.
- Python SDK `packages/sdk-python` (stdlib only, send/list/get, idempotency,
  typed ReplayError) + 3 unit tests OK. Not on PyPI yet — stated.
- TS SDK: idempotencyKey option + deduplicated result.
- Examples `packages/examples`: Go, PHP, Ruby (stdlib/cURL) + index.
  Not on npm yet — stated.
- Docs page rebuilt compact A-Z: hero + CTA, TOC anchors, quickstart,
  3 connect routes, SDKs TS/Python code, API/fields, domain/DNS,
  webhooks, MCP OAuth, mailbox/templates/forwarding, plans/limits,
  errors, security, FAQ, final CTA. Honesty kept: footer every plan,
  hard cap, concierge pilot, receiving not live, SMTP roadmap,
  registry installs not yet.
- Site footer: bottom brand bar removed entirely (Powered by Replay +
  "Replay — Your email…" + launched line). Sent-email Powered by Replay
  footer rule unchanged (`src/lib/powered-by.ts` untouched).
- Skip link: cause was `focus:not-sr-only` popping on any focus; now
  `.skip-link` fully hidden, shows only on keyboard `:focus-visible`.

## Proof
- Tests 277/277 (43 files, incl. new docs-az), tsc clean, build green.
- Python SDK tests 3/3.
- Commit/deploy/live: see final report.
