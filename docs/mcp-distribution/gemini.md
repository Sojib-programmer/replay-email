# Gemini — Connected Apps / custom apps pack (Replay)

Prepare-only. Two different Gemini routes — do not mix them.

## Route A: custom apps (user-side, no catalog)
End users connect a custom app by pasting an MCP server URL in the Gemini web app (Settings → Connected Apps → Custom apps), then invoke with `@`. Google's help page gates this: **18 or over and in the US, personal Google Account (not work/school), History on, English only, connect on web** (then available on mobile). Google does not control/monitor/secure third-party MCP servers.
Source: https://support.google.com/gemini/answer/17209137

Replay action: publish install instructions (URL `https://replay.email/api/public/mcp`, OAuth sign-in) with the US/personal-account caveat stated plainly. No submission, no approval. Test in Gemini Developer Mode before publishing instructions:
Source: https://developers.google.com/connected-apps/mcp/dev-mode/usage

## Route B: Connected Apps Platform catalog (developer-side, preview)
Google's platform brings apps into Gemini app and Search via remote MCP server + OAuth, registered/tested/published in Google Connected Console, reviewed by Google before public availability.
Sources: https://developers.google.com/connected-apps · https://developers.google.com/connected-apps/gpc/perform-the-steps · https://developers.google.com/connected-apps/gpc/troubleshooting

### Catalog sequence mapped to Replay
1. Get Connected Console access (preview — **intake unknown for us, Blocker B8**; apply only on Sojib go). Account administrator accepts Connected Apps Terms.
2. Create connected app: name `Replay` (this is the `@Replay` mention name), category, connection type **MCP server** (cannot change later).
3. App details: icon JPG/PNG 512×512 ≤1MB, description single sentence <30 words, ≥3 capabilities, ≥3 example prompts (≥2 starting `@Replay`, ≥1 mentioning Replay naturally, no numbering/quotes), Terms https://replay.email/terms, Policy https://replay.email/privacy, Website https://replay.email.
4. MCP endpoint `https://replay.email/api/public/mcp` + **domain verification**: host downloaded JSON token at `https://replay.email/.well-known/google-connected-apps`, HTTP 200, no redirect. **Blocker B5.**
5. Access credentials: user-delegated (Authorization Code), **Client ID metadata or Dynamic client registration (recommended)**; allowlist the exact app-specific Google redirect URIs shown in console; sign in with developer credentials to fetch tools.
6. Test account: seeded, realistic sample data, 2FA disabled, instructions to Google representative — if Google cannot fully test, may be rejected. **Blocker B6.**
7. Sync tools (snapshot per version; publish freezes tool schema — new version for changes; Google recommends new endpoint per version, weigh against our one-URL rule and confirm at intake).
8. Availability: countries/regions, languages, products (Gemini/Search); per-tool enable + **user confirmation required** for `send_email` (auto-preselected when `destructiveHint: true` — **Blocker B3**).
9. Testers: `@gmail.com` accounts only; test `@Replay` + natural prompts, auth, confirmation.
10. Send for review → fix issues or Publish when Ready to publish.

### Technical notes from Google troubleshooting
Streamable HTTP POST endpoint (legacy SSE rejected, HTTP 405), public internet reachable, `/.well-known/oauth-protected-resource` must exist for authenticated servers, protected-resource metadata host must match endpoint host.
Source: https://developers.google.com/connected-apps/gpc/troubleshooting

## Replay values
Field values ready: `manifests/gemini-connected-app.json`
Scopes: `email:send email:read domains:read suppressions:read offline_access`. Refresh-token behaviour: verify Google's current OAuth guide at intake (secondary sources claim no-rotation/persistent linking — **unverified here, check before engineering**).

## Exact blockers
B1 OAuth live proof · B2 tool accuracy · B3 annotations/confirmation · B5 Google domain token hosting · B6 seeded test account · **B8 preview/catalog intake + US/catalog availability unknown** — do not promise a Gemini catalog date. Route A instructions can ship without B8, with US gating disclosed.
