# Replay public GitHub release — readiness and owner decisions

Status 21 Dec 2026: owner picked **AGPL-3.0** and approved going public.
LICENSE added, site copy updated (AGPL repo public; Docker pack roadmap).
Visibility flip + topics/description/social preview via GitHub settings.

## Secret / history scan (21 Dec 2026)

- Local tree pattern scan (AWS keys, GitHub tokens, `sk-`, Slack tokens,
  private keys, JWTs, `sb_secret_` values, credential assignments):
  **no secret values found** — only the `service_role` Postgres role name
  in SQL grants and `sb_secret_` prefix checks in auth code.
- No personal mailbox addresses in the tree.
- GitHub code search for `AKIA`, `sb_secret_`, `ghp_`, `PRIVATE KEY`,
  `SERVICE_ROLE`, `AWS_SECRET`, `LOVABLE_API_KEY`: 0 results (private-repo
  indexing is partial, so this is supporting evidence, not the only check).
- Tracked `.env`: present at HEAD, touched by exactly one early commit
  (8 Dec 2026, Lovable bot). Prior audit verified its keys are public
  Supabase config only (project URL + publishable key + VITE mirrors) —
  no service-role, AWS or other privileged secret. The publishable key is
  public by design (it ships in browser bundles).
- `.gitignore` already covers `.env` / `.env.*` except `.env.example`.

### Required before public flip

1. Delete tracked `.env` from HEAD (done in the public-readiness commit).
   History still contains that one early version: because it holds only
   public-by-design config, the owner options are (a) accept + optionally
   rotate the Supabase publishable key, or (b) history purge — which
   Lovable warns against (rewrites project history). Recommendation: (a).
2. Owner picks a license (below) and adds `LICENSE`.
3. CI workflow pushed and green (GitHub App needs `workflows` permission —
   previously blocked 403; file is ready at `.github/workflows/ci.yml`).
4. Social preview image set in repo settings (use
   `public/press/replay-social-card-1200x630.png`, 1200×630) — settings
   change, owner/agent in GitHub UI; cannot be done from code.
5. Final claim sweep: README/site must keep self-host/SMTP/npm as roadmap
   until each is real.

## License decision: MIT vs AGPL (owner pick required)

| | MIT | AGPL-3.0 |
| --- | --- | --- |
| Anyone can use/modify/sell | Yes, incl. closed-source SaaS | Yes, but network use triggers source offer |
| Competitor can host Replay as paid SaaS without contributing | Yes | Only if they publish their modifications |
| Adoption / ecosystem distribution (MCP directories, SDKs) | Maximum, zero friction | Some companies ban AGPL internally |
| Protects managed-service moat | No — moat is operations, deliverability, brand | Partially — deters closed hosted clones |
| Dual-license / sell commercial license later | Hard (code already permissive) | Possible (owner can offer commercial terms) |
| Contributor expectations | Simple | CLA needed for clean dual-licensing |

Recommendation: **AGPL-3.0 for the app** if the goal is distribution
without giving hosted competitors a free closed clone (the n8n/Postal
pattern); **MIT** if the goal is maximum adoption and the managed service
wins on operations alone. Either way the Replay name/logo stay trademark —
license covers code, not brand. No `LICENSE` file is added until the
owner picks; until then all rights reserved.

## Docker / self-host, honestly

- No production Docker/compose pack for the Replay app today. The app
  builds with Nitro targeting Cloudflare-style hosting; auth couples to
  Lovable Cloud managed OAuth (self-hoster needs own Supabase Auth).
- Postal (delivery engine) has its own Docker guide in
  `docs/postal-self-host.md`; that is not a Replay install pack.
- Do not ship an untested Dockerfile to look complete. Public self-host
  release needs: tested compose (app + Supabase + Postal), self-host auth
  docs, upgrade/backup story. Until then: roadmap wording everywhere.

## Already in place

- Branded README (banner, logo, badges, social links), `CONTRIBUTING.md`,
  `SECURITY.md`, complete `.env.example`, Node 22+ engines + `.nvmrc`.
- CI definition (Node 24 + Bun, test/tsc/build, read-only permissions) —
  push pending GitHub App `workflows` permission.
