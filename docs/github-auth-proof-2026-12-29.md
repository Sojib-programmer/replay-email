# GitHub sign-up/sign-in — 2026-12-29

Sojib asked: "can you add Github on sing-up system?" (auth page, signup mode).

## Built

- `src/routes/auth.tsx`: "Continue with GitHub" button beside Google and
  Microsoft, shown in sign-in and signup step 1, coded GitHub mark,
  same provider-button style.
- Route: `supabase.auth.signInWithOAuth({ provider: "github", scopes:
  "read:user user:email", redirectTo: <origin>/auth })`. Lovable Cloud Auth
  (`@lovable.dev/cloud-auth-js`) only wraps google/apple/microsoft/lovable,
  so GitHub cannot go through the Lovable wrapper.
- Return path already handled: `/auth` reads the session on load and sends
  the user to `/overview` (or the stored OAuth return-to).
- Honest failure: while the provider is disabled, the click shows
  "GitHub sign-in is not enabled yet — try Google or Microsoft."

## Provider gate (not code)

Live Supabase Auth settings checked 2026-12-29: `google: true`,
`azure: true`, `github: false`. Enabling needs a GitHub OAuth App
(client ID + secret, secret never in chat) configured in the project's
Auth provider settings, with callback
`https://bgkctexaliykqcxqqzvn.supabase.co/auth/v1/callback` and site URL
`https://replay.email`. Lovable `send_message` route tried first:
workspace out of credits, so Lovable's agent cannot enable it either.
Until enabled, do not claim GitHub sign-in works; docs/security copy
still says Google and Microsoft only.

## Proof

- Guard test `src/test/github-auth.test.ts` 3/3.
- `tsc --noEmit` clean, production build green.
- Remote `src/routes/auth.tsx` byte-equal to local before edit.

## Unproven

- Provider enablement, real GitHub account creation/sign-in, account
  linking when the GitHub email matches an existing account, deploy
  landing, Sojib own-screen check.
