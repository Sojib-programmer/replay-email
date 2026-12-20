# Replay MCP — demo recording script

Required for OpenAI review (reviewer-accessible recording URL); reuse for Claude/Gemini/Grok if asked.
Target 3–5 minutes, one take per segment, real test account, no real customer data, no credentials on screen.

## Setup (before record)
- Reviewer test account signed in, verified domain + seeded mail + suppression ready
- Assistant surface open (ChatGPT custom MCP / Claude custom connector), Replay not yet connected for Segment 1
- Reviewer inbox open in second tab to prove delivery
- Hide bookmarks/notifications; zoom readable; say placeholders out loud as test values

## Script
1. **Intro (15s):** "Replay is a transactional email API by MarketSync Global. This demo connects its MCP server, sends mail from a verified domain, and inspects delivery — all scoped to my account."
2. **Connect + OAuth (45s):** Add `https://replay.email/api/public/mcp`, sign in, show consent screen scopes (`email:send`, `email:read`, `domains:read`, `suppressions:read`, `offline_access`), approve. Show tools discovered: `send_email`, `list_emails`, `get_email`, `list_domains`, `list_suppressions` (only claim tools that exist — Blocker B2).
3. **Domains (30s) = P4:** Ask which domains can send; show verified status.
4. **Suppressions (30s) = P5:** Ask who is suppressed; show seeded entry.
5. **Send (60s) = P1:** Prompt the welcome email; show confirmation step; approve; show returned id/status; switch to inbox, show arrival.
6. **Inspect (45s) = P2+P3:** List recent emails; open the just-sent email by id; details match.
7. **Negative (30s) = N1:** Ask to send from an unverified domain; show refusal and verified-domain explanation. (N2/N3 optional if time; test cases document them.)
8. **Close (15s):** "Replay only accesses the connected account, sends only from verified domains, and respects suppressions. Privacy, terms and support are at replay.email."

## Hosting / submission notes
- Host at a stable reviewer-accessible URL (no login wall, no expiring link); paste URL into OpenAI review details / `demo_recording_url` in plugin.json.
- Re-record if tools/scopes/UI change before submission — demo must match submitted build.
- Current state: **not recorded (Blocker B7)**; depends on B1/B2/B6.
