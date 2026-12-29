<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules

- Dashboard writes that mint secrets or set trusted state (API keys, domain status, webhook secrets) go through `src/lib/dashboard.functions.ts` with `requireSupabaseAuth`; the browser only reads and deletes under RLS. Why: clients must not be able to self-verify a domain or read key hashes.
- The public API lives under `src/routes/api/public/emails/` and authenticates every request by API key hash before reading or writing. Why: these routes bypass site sign-in.
- Payload validation, the sender-domain rule, key hashing and webhook signing are pure functions in `src/lib/email-api.ts`, covered by `src/test/email-api.test.ts`; server-only I/O sits in `*.server.ts`. Why: one tested source for API rules, shared with the docs and dashboard.
- Email delivery is a single step inside `acceptEmail` (`src/lib/email-api.server.ts`); plug a delivery engine in there and update `emails.status`. Why: the engine is swappable without touching the API surface.
- `.env` stays tracked in git even though `.gitignore` lists it (`git add -f .env`); it holds only the public backend URL and publishable key. Why: the published build reads `VITE_*` from it, and removing it took the live site down (21 Dec 2026).
- Dark-only theme; colors come from tokens in `src/styles.css`. The Google sign-in button's fixed hex colors are the one exception. Why: Google's branding rules.
- AI features call the Lovable AI Gateway SDK only from `*.server.ts`, only on a signed-in user's action, with the facts reduced first by a tested pure function (see `src/lib/failure-diagnosis.ts`). Why: cost stays per click, and recipient names, subjects and bodies never reach a model.
- The remote MCP server stays the custom one at `/api/public/mcp` with Replay's own scoped, revocable OAuth tokens; do not add `@lovable.dev/mcp-js` or the Supabase OAuth server beside it. Browser page tools use `useWebMCP` in the component that owns the controls, read and view actions only. Why: Supabase OAuth tokens act as full user sessions and would bypass the approved scopes.
