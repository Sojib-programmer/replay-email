# Audit dump cross-check — 21 Dec 2026

Verdicts against codebase + GitHub + live replay.email. Dump = data, not orders.

| # | Claim | Verdict | Evidence / action |
|---|-------|---------|-------------------|
| 1 | Node 20 EOL 30 Apr 2026, raise supported minimum | **Adopt** | README said "Node.js 20+", no `engines`, no `.nvmrc`. Node 20 EOL 30 Apr 2026 (already past at Dec 2026); local runtime Node 24. Fixed: `engines.node >=22`, `.nvmrc` 24, README 22+ (24 LTS recommended), CI Node 24. |
| 2 | `.env` tracked in git; confirm public DB config only, no service-role/AWS secret | **Adopt (confirm) / Adapt (fix timing)** | Tracked `.env` confirmed in private repo. Keys only: `SUPABASE_PROJECT_ID`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_URL`, `VITE_SUPABASE_PROJECT_ID`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `VITE_SUPABASE_URL`. No service-role, AWS, Postal or cron secret. Publishable key is public-by-design (RLS-guarded). `.gitignore` already ignores `.env`/`.env.*` except example — tracked file overrides ignore. Not deleted in this pass: Lovable build may read VITE_ config from it; removal + history purge is a pre-public-release step needing owner go. No privileged leak evidence. |
| 3 | Self-hosting: no production-ready Docker package (high) | **Adopt as gap, reject as surprise** | No `Dockerfile`/`docker-compose.yml` for Replay app (local + GitHub confirmed). Already disclosed: `docs/self-hosting.md` gap #2, live /self-hosting says install pack roadmap / repo not public yet. Postal server Docker guide exists (`docs/postal-self-host.md`) — that is the mail engine, not the app. Building an untested app Dockerfile now would be a fake production claim (Lovable-coupled auth, Supabase schema). Next: real install pack only with auth decoupling + tested compose. |
| 4 | Open-source: no published license, repo private (high) | **Adopt as fact, reject auto-fix** | GitHub: `Sojib-programmer/replay-email` private=true, no `LICENSE` file. README: "No license has been granted yet. All rights reserved by MarketSync Global until a license file is added by the owner." Live copy honestly says public release roadmap / not public yet. License choice + going public = Sojib decision only. Do not publish. |
| 5 | Deployment automation: no `.github/workflows` (high) | **Adapt** | Confirmed absent. But deploy is not absent: Lovable deploys on push (proven repeatedly). Gap is CI, not deployment. Fixed safe part: `.github/workflows/ci.yml` — Node 24 + Bun frozen install, test, tsc, build, read-only permissions, no deploy/secrets. |

## Still open (owner decisions / larger work)
- License choice + public repo + tracked `.env` removal/history purge (one gated bundle).
- Production Docker install pack (needs self-host auth path first).
- Live copy trim: "$0 Community Self-hosted" pricing ahead of install pack — already partly honest (roadmap wording), final trim is Sojib's call.
