# Self-host Docker pack (beta) — proof, 28 Dec 2026

Sojib: "For the self-hosted things what we should need… Uh can you do?"

## Built

- `Dockerfile` — Bun 1.4.4 build stage (`bun install --frozen-lockfile`,
  `NITRO_PRESET=node-server`), Node 24-slim runtime, non-root `node`,
  healthcheck, only `.output` + LICENSE/README in final image.
  `VITE_SUPABASE_*` are build args (public client config); server secrets
  are runtime env only, never baked.
- `docker-compose.yml` — app on `${REPLAY_PORT:-3000}` + cron sidecar
  (retry worker every 5 min, retention worker daily, bearer
  `LOVABLE_CRON_SECRET` from `.env`).
- `self-host/apply-schema.sh` — applies the existing schema SQL files to
  the operator's own Supabase Postgres in dependency order (drizzle base →
  plans/coupons → suppressions → webhook deliveries → hardening → mailbox
  → MCP OAuth → payments → credit packs → login attempts → DB perf;
  retention only with `--with-retention`). No second copy of the schema.
- `self-host/README.md` — Supabase setup, configure, run, SES/Postal DNS,
  backup/upgrade/security, honest limits.
- Public copy sweep: "Docker pack roadmap" → "Docker pack in the repo
  (beta)" across site/llms/agent-card/README; `/self-hosting` gains
  Install (beta) steps. Changelog launch entry left historical.

## Clean test (exact Dockerfile steps; no Docker daemon on this VM)

Fresh copy without `node_modules`/`.output`/`.env`:
`bun install --frozen-lockfile` (547 packages) →
`NITRO_PRESET=node-server VITE_SUPABASE_URL=https://example.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_selfhost_test bun run build`
(preset `node-server`, `.output` 7.0 MB) →
`node .output/server/index.mjs` on 127.0.0.1:3107:
`/` `/docs` `/pricing` `/self-hosting` 200, `/api/public/emails` and
`/api/public/mcp` 401 JSON unauthenticated, self-hosting page renders
"Docker pack in the repo (beta)" + "Install (beta)".

## Proof

- Tests 281/281 (44 files, incl. new `self-host-pack.test.ts` 4/4),
  tsc clean.
- Commit `ceb27bcf`, Lovable `latest_commit_sha` matched, deploy
  `a49b63d3` (first deploy `84bab7f0` did not propagate; redeploy landed).
- Live https://replay.email/self-hosting 200 with beta copy rendered.

## Unproven

- Actual `docker build`/`docker compose up` on a Docker host (no daemon
  here) — steps proven natively, image build itself not.
- Fresh-Supabase schema apply + first signup/send on a self-hosted
  instance; SES/Postal delivery from a self-hosted instance.
- SMTP submission, inbound receiving relay, forwarding self-serve remain
  roadmap/managed as documented.
