# Replay on ChatGPT — how to get listed + submission pack

Date: 28 Dec 2026. Status: **pack prepared, NOT submitted.** Submission needs Sojib go + identity verification (his hand).

## Short answer
ChatGPT listing today = **OpenAI Plugin Directory** (shared ChatGPT + Codex). Not a form/email pitch:
package Replay's existing MCP server as a plugin ZIP → upload at platform.openai.com/plugins →
connect MCP + domain challenge → automated scan → review (5 positive + 3 negative cases, demo video,
reviewer test account) → approval → **we press Publish** (approval alone does not list).

Official: https://developers.openai.com/plugins/deploy/submission ·
https://developers.openai.com/plugins/deploy/app-review

## Pack ready
- ZIP: `replay-chatgpt-plugin.zip` (plugin.json + mcp.json + assets/icon, icon-dark, logo, logo-dark)
- Source: `chatgpt-plugin/` — listing name Replay, short "Send transactional email" (≤30),
  category Developer Tools, 3 starter prompts, website/support/privacy/terms URLs (all live 200, checked 28 Dec)
- MCP: `https://replay.email/api/public/mcp`, OAuth DCR (authorize/token/register URLs in mcp.json).
  API keys NOT supported by OpenAI public submissions — OAuth only, which Replay already has.
- Test cases: `test-cases.md` (5+3, embedded in plugin.json). Demo script: `demo-script.md`.

## Verified live 28 Dec
- MCP unauth → 401 + WWW-Authenticate OAuth discovery. Authorization-server metadata live
  (DCR, PKCE S256, refresh, revoke, scopes email:send/read, domains:read, suppressions:read, offline_access).
- 5 tools with annotations in code: send_email, list_emails, get_email, list_domains, list_suppressions.
- Privacy/terms/contact pages 200.

## Gaps before submit (exact)
1. **Identity verification** — Sojib in OpenAI Platform org settings: business "MarketSync Global"
   (directory shows verified name) or individual. Org owner or Apps Management Write; project must be
   global data residency (EU-residency projects cannot submit MCP plugins).
2. **Reviewer test account** — dedicated, seeded verified domain + sample mail + 1 suppression,
   no MFA/email/SMS/magic-link. Credentials entered in portal only, never ZIP/chat.
3. **Demo video** — record from demo-script.md, reviewer-accessible URL; replace
   `REPLACE_WITH_REVIEWER_ACCESSIBLE_DEMO_URL` in plugin.json, rebuild ZIP.
4. **Domain challenge** — token issued in portal; host exact plain text at
   `https://replay.email/.well-known/openai-apps-challenge` (site change at submission sitting).
5. ~~**Annotation fix**~~ — DONE 28 Dec: `destructiveHint:true` + notification-execution guard +
   consent unverified-name/redirect-host + privacy MCP section + footer disclosure in listing.
   Proof: `docs/chatgpt-final-audit-fix-proof-2026-12-28.md`.
6. Run all 8 test cases in ChatGPT as custom MCP first; privacy policy must disclose exactly
   what tools return. Countries in manifest US/GB/BD — confirm wider list at upload.

## Submission sitting (one session, after go)
Upload ZIP → choose verified identity → Connect MCP (URL+OAuth) → host challenge token →
scan tools, fix findings → review details (credentials, cases, video, release notes) →
policy attestations → Submit → track Review status (feedback by email, no expedite) →
on approval press Publish → verify by exact-name search in directory (main-page placement is
OpenAI-selected, not guaranteed).

## Meanwhile (no review needed)
Custom MCP: users/admins add `https://replay.email/api/public/mcp` in ChatGPT Plugins today.
Keep docs install steps public — distribution before directory approval.
