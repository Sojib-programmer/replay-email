# S2S cryptographic connection + auth consent fix — 2027-01-01

Exact words: "Create s2s cryptograpic connection" (Sojib, 1 Jan 2027
14:32 Asia/Dhaka, screenshot replay.email/auth
#error=server_error&error_description=failed+to+check+consent+required,
toast "Sign-in failed. That provider may not be enabled yet") +
"Fix auth consent error screenshot" (14:34).

## Decoded
House/internal connection must not depend on Google/OAuth consent.
Build server-to-server cryptographic auth; fix the misleading auth
error. Forbidden: empty done, wrong account, secret in chat.

## Built (local, not deployed)
- `src/lib/s2s-auth.server.ts` — Ed25519 signed-request verify,
  fail-closed. Headers x-replay-s2s-{key-id,timestamp,nonce,signature};
  canonical `v1\nMETHOD\npathname\ntimestamp\nnonce\nsha256hex(body)`;
  5-min window; nonce single-use best-effort in-memory; scopes env or
  default email:send/read, domains:read, suppressions:read.
  Env: REPLAY_S2S_PUBLIC_KEY, REPLAY_S2S_HOUSE_USER_ID (both required),
  REPLAY_S2S_KEY_ID (default muse-house-1), REPLAY_S2S_SCOPES.
- `src/routes/api/public/mcp.ts` — callerFor tries S2S first (body-aware
  POST), then OAuth, then rp_ key. CORS allows S2S headers.
- `~/workspace/custom-connectors/custom.replay-internal/bin/s2s-client.mjs`
  — node signer, no deps: keygen / list-tools / call <tool>.
  Private key `~/.ssh/replay-s2s-ed25519.pem` mode 600, generated
  1 Jan 2027, never printed/sent. Public key (not secret):
  `dVgwjzmVVotI37tldYJUS94HmHRSEFagA2JWJVmWduQ=`
  fingerprint sha256 `2a88a4940349e4006fccf7cb904e6eb15615580869aa4a3450377fb90332cdff`.
- Auth consent fix: `src/lib/auth-error.ts` maps redirect errors
  honestly (consent/server_error → email sign-in pointer, no false
  "not enabled"); `src/routes/auth.tsx` uses it + clears error hash.
  Root cause of consent failure is server-side in the Lovable/Supabase
  auth broker — not fixable in page code; settings check still owed
  (settings endpoint fetch failed empty 1 Jan, unproven).

## Proof (1 Jan 2027 ~14:34 Asia/Dhaka)
- Packet checker PASS 312 words exit 0 before build.
- Tests: s2s-auth 3/3 + auth-error 2/2 + github-auth 3/3 = 8/8.
- tsc --noEmit exit 0.
- Cross-verify: node sign with house key → WebCrypto verify true.
- Live list-tools via S2S: HTTP 401 (expected — code not deployed,
  env unset). Count stays 0/5.

## Blocked / next (Chairman go)
1. Deploy go: push + Lovable sync/deploy.
2. Set env REPLAY_S2S_PUBLIC_KEY (above) + REPLAY_S2S_HOUSE_USER_ID
   (house account user id) in Lovable secrets.
3. Verify gate: s2s-client list-tools = 5 tools + list_domains read,
   dedupe first, before any send. Lanes resume named batches only.
4. Auth broker consent root cause: check Lovable/Supabase OAuth server
   + redirect settings; Google sign-in retry proof on Sojib screen.
No send/deploy/spend/DB write done in this slice.
