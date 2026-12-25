# Test drift + DB performance — proof, 26 Dec 2026

Source: forensic audit dump 26 Dec 2026 (data, cross-checked live).

## Cross-check verdicts

- Audit "246/249, 3 failures": stale count, real drift. Local suite
  passed 244/244 only because local copies of `proof-wall.tsx`,
  `case-studies.index.tsx` and `showcase.tsx` were stale; GitHub main
  (Lovable cleanup) already had the workflow proof wall ("One email
  layer. Everyday workflows."), "Sending workflows in practice" case
  studies and "Example activity" showcase. The narrative test still
  imported removed `PROOF_WALL_*` exports and expected "Real
  products. Real mail. Delivered." — it would fail against main.
- Logo test read `public/logo-wordmark-black.png`, a binary absent
  from the text-only GitHub sync; it would fail in a clean clone/CI.
  The shipped asset is `logo-wordmark-black.svg` embedding the
  transparent PNG.
- DB claims verified live before applying: 17 policies all bare
  `auth.uid() = user_id`; 6 FK columns without a leading index;
  `pg_net` in `public`; RLS on all 17 public tables.

## Fixes

1. Synced the three remote files locally (no revert of Lovable's
   honesty cleanup; not re-pushed, already on main).
2. `src/test/narrative.test.tsx`: workflow/mail-type assertions,
   honest Delivered definition, no sister-brand wall, current
   case-studies/showcase copy.
3. `src/test/logo-wordmark.test.ts`: decode the SVG-embedded PNG and
   assert RGBA 856x176.
4. DB migration `docs/db-perf-migration-2026-12-26.sql` applied via
   Lovable `query_database` (23/23 statements OK): 6 FK indexes +
   17 policies altered to `((select auth.uid()) = user_id)`.

## Proof

- Targeted: narrative 5/5, logo 3/3, retention 20/20.
- Full suite: 244/244, 37 files. `tsc --noEmit` clean. Build green.
- DB readback: policies 17, InitPlan form 17/17
  (`(( SELECT auth.uid() AS uid) = user_id)`); all 6 new indexes
  present by name.
- Retention stays gated: no retention cron job (only
  `replay-retry-worker` `*/5`), `REPLAY_RETENTION_ENABLED` not set,
  worker returns `retention_not_enabled` for real purges.
- `pg_net` deliberately not moved: cron `net.http_post` reference
  risk; needs its own checked change.

## Unproven / next

- CI green run still blocked (GitHub App Workflows permission);
  local suite is the proof until then.
- Signed-in dashboard read under new policies not click-tested;
  semantics unchanged, service-role paths unaffected.
