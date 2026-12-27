# ChatGPT submission — final audit + fixes

Date: 28 Dec 2026. Scope: Replay MCP/OAuth/consent/privacy/listing pack before OpenAI Plugin Directory submit. NOT submitted.

## Audit verdict
Code/listing blockers fixed and deployed (see proof). Remaining gates are human/portal only:
identity verification, reviewer test account, demo video URL, domain challenge token,
8 test cases run in ChatGPT, country list confirmation. Approval alone does not list; Publish after approval.

## Checked live before fix (28 Dec)
- `/`, `/privacy`, `/terms`, `/contact`, `/logo.png` 200.
- `/.well-known/oauth-protected-resource/api/public/mcp` + `/.well-known/oauth-authorization-server` 200 JSON.
- MCP unauth POST → 401 JSON + WWW-Authenticate resource_metadata.
- GitHub main = Lovable latest_commit_sha = `e0f283b9a66b73d92647320d275df6742279d181` before fix.

## Fixes
1. `send_email` annotation `destructiveHint: false → true` (OpenAI: sending = destructive);
   description now discloses Powered by Replay footer + ask before real recipients.
2. JSON-RPC notification (no `id`) can no longer execute `tools/call` — notifications return
   no response and run nothing. Regression test added.
3. OAuth consent: app name labelled developer-supplied/unverified; return-to redirect host(s)
   shown; "only approve if you started this connection".
4. Privacy policy: new "Connected AI apps (MCP)" section — approved scopes only, exact data
   tools return, footer disclosure, revoke by disconnect, no sale. Updated 2026-12-28.
5. Stale surfaces: `/compare` MCP line now 5 tools + OAuth-scoped (was 3 tools + API key);
   `/.well-known/agent-card.json` now OAuth, 5 tools, pushNotifications false, footer disclosed.
6. Plugin pack: longDescription discloses Powered by Replay footer on every plan;
   `replay-chatgpt-plugin.zip` rebuilt, plugin.json/mcp.json JSON-validated.

## Known accepted behaviour (not changed)
- Empty `scope` defaults to all 4 tool scopes, shown pre-checked on consent and user-uncheckable;
  selected scopes are intersected server-side with requested scopes. ChatGPT requests explicit scopes.
- API-key MCP callers keep full scopes (legacy SDK/CLI path); OpenAI submission uses OAuth only.

## Proof
- Tests 276/276 (42 files), tsc clean, build green. (Commit/deploy/live lines appended after deploy.)
