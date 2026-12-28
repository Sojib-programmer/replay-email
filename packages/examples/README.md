# Replay examples — every language, one API

`POST https://replay.email/api/public/emails` with `Authorization: Bearer rp_…`.
The sender domain must be verified in Replay. Every send carries a small
“Powered by Replay” footer, on every plan. Full guide: https://replay.email/docs

| Language | Route |
|---|---|
| TypeScript / JavaScript | SDK in `packages/sdk` (`@replay-email/sdk`, repo install; not on npm yet) |
| Python | SDK in `packages/sdk-python` (stdlib only; not on PyPI yet) |
| Go | `send.go` in this folder (stdlib only) |
| PHP | `send.php` in this folder (cURL) |
| Ruby | `send.rb` in this folder (stdlib only) |
| Any other language | Plain HTTPS + JSON — see the cURL example in the docs |
| AI agents / other apps | Remote MCP + OAuth 2.1: `https://replay.email/api/public/mcp` |
