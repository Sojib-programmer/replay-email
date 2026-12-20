# Turnstile signup gate — state + secret ferry runbook

21 Dec 2026. Free Cloudflare Turnstile on email signup final step.
No spend. Signup must not break at any stage below.

## Done (proof)

- Widget created via Cloudflare API (Global key connector,
  `custom.cloudflare-global`, harmless verify first):
  name `replay-email-signup`, mode `managed`,
  domains `replay.email`, `www.replay.email`,
  sitekey `0x4AAAAAAG5oCEFoCDtQ2-n3` (public by design),
  created 2026-12-20T23:40:27Z. Secret exists in Cloudflare
  (presence/length checked only; value never printed, logged, or filed).
- Zone `replay.email` active in same account; apex/www are DNS-only
  (not proxied) — Turnstile does not need proxying; WAF claims would.
- Code behind env:
  - `src/lib/turnstile.ts` — public sitekey default,
    `VITE_TURNSTILE_SITE_KEY` override (empty = widget off),
    hostname gate (widget renders only on replay.email/www, so
    preview/localhost signup untouched).
  - `src/components/turnstile-widget.tsx` — explicit-render managed
    widget, action `signup`, token cleared on expiry/error, remounted
    after each attempt (tokens single-use, ~5 min).
  - `src/lib/turnstile.server.ts` + `turnstile.functions.ts` —
    server siteverify. `TURNSTILE_SECRET_KEY` unset = unconfigured,
    signup proceeds (pre-ferry state). Set = missing/invalid/expired
    token fails closed; wrong action rejected. Browser gets only
    `{ ok }`, never error codes or config state.
  - `src/routes/auth.tsx` — signup step 3 only. Sign-in, password
    reset, Google/Microsoft OAuth untouched. Verification-endpoint
    transport error fails open so the gate cannot break signup.
  - Tests: `src/test/turnstile.test.ts`.

## Exact blocker: secret ferry (browser, tab-to-tab)

Lovable MCP/connector has **no secrets tool** (tool list checked
21 Dec 2026: projects/messages/database/connectors, no secrets), and
this lane has no live browser. So enforcement is not live until the
secret moves Cloudflare → Lovable Secrets by browser ferry
(dashboard-secret-ferry skill). Secret value must never pass through
chat, a report, a file, or git.

Ferry sitting (parent/browser agent, ~2 minutes):

1. Cloudflare dashboard → Turnstile → `replay-email-signup` →
   copy the secret key (do not paste anywhere except step 2).
2. Lovable → Replay project → Secrets → add
   `TURNSTILE_SECRET_KEY` → paste → save.
   (No `VITE_TURNSTILE_SITE_KEY` needed; public default is in code.)
3. Redeploy/publish Replay so the server picks up the secret.
4. Verify by name/behaviour only: secret name present in Lovable
   Secrets list; then live signup test on replay.email (fresh email)
   completes step 3 with widget visible; a second attempt after
   removing/blocking the widget token is refused with
   "Complete the verification below…". Report names + behaviour,
   never the value.

Alternative API retrieval exists (Global key
`GET /accounts/{id}/challenges/widgets/{sitekey}` returns the secret)
but there is no API destination for Lovable Secrets, so it does not
remove the browser ferry; do not print the value to "carry" it.

## Rollback

- Remove `TURNSTILE_SECRET_KEY` from Lovable Secrets + redeploy:
  gate returns to unconfigured, signup proceeds, widget still renders.
- Or set `VITE_TURNSTILE_SITE_KEY=` (empty) + redeploy: widget off.
- Deleting the Cloudflare widget is last resort (sitekey in code
  would point at a dead widget until redeployed).

## Residual risk (honest)

This gates the Replay signup UI path. A determined attacker can call
Supabase Auth `signUp` directly with the publishable key and bypass
it. Stronger enforcement is Supabase Auth native CAPTCHA (Turnstile)
with the same secret — but that also gates sign-in and password
reset, so it needs widgets on those flows first, and its settings
route in Lovable Cloud is unverified. Decide separately; do not
enable native CAPTCHA with only the signup widget in place, and do
not pass `captchaToken` to `signUp` while our server also verifies
(tokens are single-use — double verification fails).
