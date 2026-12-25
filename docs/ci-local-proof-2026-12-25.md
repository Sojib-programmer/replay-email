# Replay — CI alternative: local proof, 25 Dec 2026

Why: `.github/workflows/ci.yml` exists in repo but pushing it was blocked
(403, workflows permission — see `postmortem-crosscheck-2026-12-25.md`;
blocker is Sojib granting that permission). Until then, this file is the
repeatable local substitute: same steps as CI, run on this machine, with
exit codes recorded. It is **not** CI — no clean-room install, no branch
protection, nothing here proves the workflow file runs on GitHub.

CI steps mirrored (`ci.yml`): checkout → Node 24 → Bun →
`bun install --frozen-lockfile` → `bun run test` → `bunx tsc --noEmit` →
`bun run build`. Local deltas, stated plainly:
- `bun install --frozen-lockfile` NOT run (existing `node_modules` used;
  a stale/corrupt local install would not be caught). Run it before
  trusting this proof for a release.
- `bunx` is not on PATH on this machine; `./node_modules/.bin/tsc
  --noEmit` is the same compiler invocation.
- Repo is not a git checkout here, so no commit SHA can be recorded;
  timestamps below are the snapshot identity. Other lanes were editing
  this tree concurrently during the run (see anomalies) — re-run before
  any deploy decision.

Environment: Node v24.22.1, Bun 1.4.4, TypeScript 5.9.3, Vitest 4.1.12.
All times UTC, 25 Dec 2026 (Dhaka = UTC+6).

## Results

| Step | Command | Started | Exit | Evidence |
|---|---|---|---|---|
| Test (run 1) | `bun run test` | 13:12:42 | 1 | 23/24 files, 155/156 tests; 1 failure below |
| Typecheck (run 1) | `./node_modules/.bin/tsc --noEmit` | 13:13:16 | 0 | no errors, 62s |
| Build (run 1) | `bun run build` | 13:14:18 | 0 | built in 3.39s (36s wall); `.output` 380 files, 0 zero-byte; `ses-inbound` route present in server bundle |
| Test (run 2, full) | `bun run test` | 13:15:13 | 0 | **25/25 files, 170/170 tests**, 93s |
| Typecheck (run 2) | `./node_modules/.bin/tsc --noEmit` | 13:17:23 | 2 | 2 errors in concurrently-edited files, below |
| Build (run 2) | `bun run build` | ~13:19 | 0 | `.output` 382 files, 0 zero-byte |
| Typecheck (run 3) | `./node_modules/.bin/tsc --noEmit` | 13:21:01 | 0 | no errors |

Final state of the tree at 13:22 UTC: **tests 170/170, tsc clean, build
exit 0.** No deploy, push, or spend was performed.

## Anomalies (recorded, not hidden)

1. Test run 1 failed `sentry-scrub.test.ts > validates DSN shape`
   (expected true, got false). The same test passed standalone minutes
   later and in full run 2; the DSN parser also returns the correct
   result when invoked directly. Meanwhile `sentry.test.ts` (new) and an
   edit to `sentry-scrub.test.ts` landed mid-run from a concurrent lane,
   which also explains run 1 counting 24 files/156 tests vs run 2's
   25/170. Verdict: concurrent-edit artefact, not a reproduced failure —
   but if it recurs on a quiet tree, treat as order-dependent flake and
   investigate before trusting green.
2. Typecheck run 2 failed on `dashboard.functions.ts` (account-export
   serialisability) and `retention-worker.ts` (route not yet in
   `routeTree.gen.ts`) — both files were being edited concurrently
   (mtimes 13:15–13:19); run 3, after those edits settled, is clean.
   Verdict: in-flight work by another lane, since resolved in-tree.
3. Expected noise: webhook-dispatch tests log simulated failures
   (`Webhook wh_1 attempt 1 failed Error: blocked`) — assertions pass;
   not a defect.

## Repeat this proof

```sh
cd ~/workspace/replay-email
bun install --frozen-lockfile   # include for release-grade proof
bun run test                    # expect: all files/tests pass, exit 0
./node_modules/.bin/tsc --noEmit  # expect: silent, exit 0
bun run build                   # expect: exit 0
find .output -type f -size 0    # expect: no output
```

Record date, counts, and exit codes here (new dated file per run) until
GitHub CI is unblocked; then delete this ritual and let CI be the proof.
Lint (`bun run lint`) is not in `ci.yml` and was not run — add it to both
or neither, deliberately.
