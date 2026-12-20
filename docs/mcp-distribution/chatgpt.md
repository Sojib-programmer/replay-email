# ChatGPT — OpenAI plugin directory pack (Replay)

Prepare-only. No submission without Sojib go + identity verification.

## How OpenAI distribution works now
ChatGPT Apps are submitted as **plugins**: one ZIP containing `plugin.json` + `mcp.json` (Agent Plugins format) pointing at one remote MCP server, uploaded in the OpenAI Platform Plugins portal, automated scan, human review, then you choose when to publish. One listing serves ChatGPT and Codex. Only one MCP server can be connected per plugin, and it must be in the first ZIP (adding MCP to a skills-only plugin later is not supported).
Sources: https://developers.openai.com/plugins/deploy/submission · https://developers.openai.com/plugins/build/plugins · https://developers.openai.com/plugins/deploy/app-review

## Replay values
- Endpoint: `https://replay.email/api/public/mcp` (stable public HTTPS — never a testing/local endpoint)
- Auth: `oauth`, client mode `dcr`
  - authorizationUrl: `https://replay.email/oauth/authorize`
  - tokenUrl: `https://replay.email/api/public/oauth/token`
  - registrationUrl: `https://replay.email/api/public/oauth/register`
  - Scopes: `email:send email:read domains:read suppressions:read offline_access`
- **API keys are not supported** for public remote MCP submissions (no fixed bearer tokens / nonempty headers). Legacy API key stays out of this pack entirely.
- Manifests ready: `manifests/openai-plugin.json`, `manifests/openai-mcp.json`
- Listing URLs: website https://replay.email · support https://replay.email/contact · privacy https://replay.email/privacy · terms https://replay.email/terms
- Display name `Replay` (≤30 chars), short description ≤30 chars, long ≤4000, developer name set automatically from verified identity, category Developer Tools (confirm exact dashboard category title at upload), up to 3 default prompts ≤128 chars, no @mentions.

## Submission sequence (when approved)
1. Confirm org/project; submitter is org owner or has Apps Management Write. Use a project with global data residency (EU-residency projects cannot submit MCP plugins — per app-review page).
2. Complete **individual or business verification** in organization settings. Directory shows the verified name — decide "MarketSync Global" (business) vs personal name before starting. **Blocker B4.**
3. Build ZIP: root `plugin.json` + `mcp.json` + `assets/` icons (composer, composer-dark, logo, logo-dark). No credentials/secrets in ZIP. No app references/hooks (not submittable).
4. Upload ZIP in Plugins portal, choose verified developer identity.
5. Connect MCP server: check URL + auth, complete **domain challenge** — host exact token as plain text (not JSON) at `https://replay.email/.well-known/openai-apps-challenge`. **Blocker B5** (token issued in portal; hosting it needs a separate approved site change).
6. Automated tool scan: fix findings (annotations first — **Blocker B3**), rescan.
7. Review details: 5 positive + 3 negative test cases (`test-cases.md`, already embedded in plugin.json), demo recording URL (`demo-script.md` — **Blocker B7**), release notes, reviewer test account credentials entered in portal only, never ZIP (**Blocker B6**; no MFA/email/SMS/magic links).
8. Submit for review + policy attestations. One active review per plugin; feedback by email; no published timeline — do not contact support to expedite.
9. On approval: **Publish plugin** manually. After that, hosted tool changes are rescanned (daily / on request); metadata/skill changes need a new ZIP. MCP URL changes are not supported in update flow — contact support. That is why the endpoint must stay `https://replay.email/api/public/mcp` permanently.

## Pre-submission gates specific to Replay
- [ ] B1 OAuth live proof (DCR + PKCE) — portal connect step will fail otherwise
- [ ] B2 five tools live, or cut listing/test cases to three
- [ ] B3 annotations: every tool explicit `readOnlyHint`/`destructiveHint`/`openWorldHint` matching behaviour
- [ ] Run all 8 test cases by hand in ChatGPT as custom MCP server first; record demo from that run
- [ ] Privacy policy discloses exactly what tools return (sent-mail metadata/content, domains, suppressions)
- [ ] Commerce = false (plugin sells nothing in ChatGPT; Replay billing stays on replay.email)

## Custom-connector path (no review, ship first)
Users/workspace admins can add `https://replay.email/api/public/mcp` as a custom MCP server in ChatGPT Plugins (OAuth). Publish these steps on replay.email/docs — distribution without directory approval. Note plan/workspace restrictions apply on OpenAI's side.
