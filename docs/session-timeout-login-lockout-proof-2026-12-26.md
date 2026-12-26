# Session timeout + login lockout — proof (26 Dec 2026)

Dump cross-checked, not obeyed blindly. Adaptations recorded below.

## Phase 1 — session lifetime (live)

- Idle timeout **30 minutes**, warning modal with live countdown in the
  final **2 minutes** ("Still there?" / Stay signed in), then sign-out to
  `/auth?reason=timeout` with a plain notice.
- Absolute cap **12 hours** from sign-in start regardless of activity,
  sign-out to `/auth?reason=absolute`. Start time from JWT `auth_time` /
  `amr` timestamp when present (refresh-proof), else first-seen stored
  per user. Existing sessions at deploy start their 12h clock at first
  load if no claim is present.
- Activity (`pointerdown`/`keydown`/`scroll`/`touchstart`, broadcast
  throttled to 5s) and logout sync across tabs via
  `BroadcastChannel("replay:session")`; manual sign-out also broadcasts.
- Pure rules in `src/lib/session-guard.ts`, UI in
  `src/components/session-guard.tsx`, wired in the authenticated layout.

## Phase 2 — login throttling (live)

- Password sign-in now posts to a server function
  (`src/lib/auth.functions.ts` → `src/lib/login-guard.server.ts`) instead
  of calling GoTrue from the browser. The server checks the failure
  ledger, enforces the gate, performs the password grant against
  Supabase Auth (client IP forwarded), and returns session tokens for
  `supabase.auth.setSession`. Passwords are never stored or logged.
- Ledger `public.auth_login_attempts`: SHA-256 hashed email + IP only,
  success flag, timestamp; RLS on, **0 policies** (service-role only);
  4 indexes; rows older than 30 days deleted opportunistically.
  Applied via Lovable `query_database` and read back
  (relrowsecurity=true, policies=0, indexes=4). Schema change is not in
  Drizzle migrations (Lovable warning on record; do not add a migration
  file for it).
- Rules (`src/lib/login-guard.ts`): challenge (Turnstile, action
  `login`) after **2** failures in 15 min; progressive server delay
  **1s/2s/4s** on failures 3/4/5+; **5 failures → 15-min lock**;
  **10 failures → 60-min lock**. Counts are max(per-email, per-IP) in
  the window, reset by a success. One generic error for every failure:
  no account enumeration.
- Infrastructure failure (server fn unreachable / auth grant network
  error) falls back to direct browser sign-in so a guard outage cannot
  lock everyone out. Credential and lock verdicts never fall back.
  Ledger outage = untracked attempt, verdict still enforced by GoTrue.

## Adapted / rejected from the dump

- Hard lock "until password reset" → 60-minute time-boxed lock: Replay
  runs no auth hook that can observe a completed reset, so a
  reset-only unlock would be fake or attacker-clearable.
- `rp_live_` prefix in the dump is wrong (keys are `rp_`); not used.
- Turnstile secret is still unferried, so the login challenge renders
  after 2 failures but verification reports unconfigured (same rollout
  state as signup) until `TURNSTILE_SECRET_KEY` lands in Lovable
  Secrets. Lockout + delay enforce regardless.
- Honest limit: the publishable key is public, so direct GoTrue calls
  bypass this gate; Supabase auth rate limits are the backstop. Hard
  enforcement needs Supabase project captcha/auth-hook settings.

## Proof

- Tests **256/256** (38 files), incl. new `session-login-guard` 12/12
  (idle warn/expire, absolute cap, JWT start claims, challenge/lock/
  hard-lock/delay, login-vs-signup Turnstile action isolation).
- `tsc --noEmit` clean, production build green.
- GitHub commit `72b4cfe9608a18d95dc0911f1e219e7fd1a95ff6` (12 files),
  Lovable `latest_commit_sha` matched before deploy
  `6b74eecb-cd8b-51e5-aff9-39e10e138393`.
- Live 200: `/`, `/auth`, `/auth?reason=timeout`, `/overview`.
  Live auth chunk contains "signed out after 30 minutes" ×1 and
  "12-hour limit" ×1; live authenticated-route chunk contains
  "Still there" ×1, "Stay signed in" ×1, `replay:session` ×2.
  Generic lockout error is server-side only (absent from client chunk,
  as designed).

## Unproven / next

- Signed-in click-through in Sojib's Chrome: warning modal countdown,
  cross-tab logout, real password sign-in through the guard, and a
  deliberate 5-failure lock on a throwaway account.
- Turnstile secret ferry turns the adaptive challenge from rendered to
  enforced.
- Supabase project-level captcha / auth rate-limit review for the
  direct-GoTrue bypass.
