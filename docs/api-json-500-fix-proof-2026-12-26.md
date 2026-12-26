# API JSON-only 500 — root cause, fix, proof (26 Dec 2026)

## Report
Any `/api/` request with JSON-only Accept (OAuth token exchange, MCP,
public emails API, OAuth register/revoke) failed 500 HTML before handler
code ran; ~48 occurrences across three deploys.

## Reproduced live (pre-fix)
- `POST /api/public/mcp` Accept `application/json, text/event-stream` → 500 HTML
- `POST /api/public/emails`, `/oauth/register`, `/oauth/revoke` Accept
  `application/json` → 500 HTML
- Same MCP request Accept `*/*` or `text/html` → 401 JSON (correct)

## Root cause
The 25 Dec 406 fix (`apiAcceptMiddleware`) mutated the incoming request:
`request.headers.set("accept", …)`. On workerd incoming headers are
immutable, so `set()` throws TypeError — and that middleware ran OUTSIDE
`errorMiddleware`, so the throw became the framework HTML 500 page.
Node/local Headers are mutable, so unit tests passed while live failed.
Exact server-route handlers bypass TanStack's SSR Accept check
(`executeRouter` 406 only when no handler matches), so the mutation was
never needed for these routes.

## Fix (commit 616282a9c0a0fbe725849a6d65284e6c006c6628)
- `src/lib/api-accept.ts`: `withAcceptFallback` best-effort, try/catch —
  never throws on immutable headers.
- `src/start.ts`: `errorMiddleware` outermost, so any `/api/*` throw
  returns JSON 500, never HTML.
- `src/test/oauth-token-accept.test.ts`: immutable-headers regression
  test + middleware-order assertion (4/4).

## Proof
- Full suite 257/257 (38 files), `tsc --noEmit` clean, build green,
  no zero-byte output.
- Lovable `latest_commit_sha` matched 616282a9 before deploy;
  deployment `c7e2cceb-2998-500e-9e3a-614250f9a6c8`.
- Live post-deploy, JSON-only Accept:
  - POST/GET `/api/public/mcp` → 401 JSON; OPTIONS → 204
  - POST/GET `/api/public/emails` → 401 JSON
  - POST `/api/public/oauth/register` → 400 JSON
  - POST `/api/public/oauth/revoke` → 200
  - GET `/` → 200 HTML (site unaffected)

## Unproven
- Direct live `POST /api/public/oauth/token` from this VM: egress proxy
  intercepts token-refresh paths (502 `refresh_rejected`) before the
  origin. Same middleware chain proven via register/revoke/MCP/emails;
  a real OAuth client reconnect is the final token-exchange proof.
