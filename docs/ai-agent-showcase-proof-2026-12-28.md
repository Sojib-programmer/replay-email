# AI agent showcase — proof (28 Dec 2026)

Sojib direction: AI agents can use Replay; that is the hot trend — showcase it
with marketing, sales intelligence and conversion power.

## Built + live

- New pillar page **https://replay.email/use-cases/ai-agents**
  - Hero: “Your AI agent can send email. You stay in control.”
  - Coded example-flow chat: prompt → list_domains → send_email → get_email →
    Delivered, labelled example, Delivered defined exactly.
  - Without/With contrast; four jobs (onboarding follow-up, support paper
    trail, billing/ops in chat, integration testing); consent boundary —
    transactional, not cold spam.
  - Connect in 3 steps + copy-paste agent prompt with the real MCP URL.
  - Five tools table (send_email, list_emails, get_email, list_domains,
    list_suppressions) — “no extra powers”.
  - Controls: OAuth scopes, verified domain only, quota/rate caps,
    suppressions, full log, revoke. Powered by Replay footer disclosed,
    every plan, no paid removal.
  - Proof status honest: MCP OAuth live, real OAuth send Delivered in
    ecosystem use, directory listings in preparation (connect by URL today),
    no external agent-customer / latency / inbox claim.
  - FAQ + FAQ schema, breadcrumb schema, canonical, free-trial CTA
    (200 recipients, no card), pricing from $9 hard cap.
- Homepage AI-agent showcase band directly after the proof wall, CTA to the
  pillar page + free start.
- Linked from /use-cases; sitemap (55 URLs) + llms.txt updated.
- IndexNow submitted: pillar page, home, use-cases — all 200.

## Proof

- Tests **287/287** (45 files, incl. new ai-agents-use-case 5/5 honesty
  guard), tsc clean, build green.
- Commit `3e4cde0`; Lovable deploy `1c9c7001` (first deploy `d334d758` did
  not propagate, redeploy landed).
- Live 200: `/`, `/use-cases`, `/use-cases/ai-agents`, `/sitemap.xml`,
  `/llms.txt` — agent headline/link present in each; title + canonical
  verified in SSR. MCP unauthenticated POST still 401 JSON.
- Screenshots (local render, same source): desktop + mobile pillar page,
  home desktop + mobile — 0 horizontal overflow, 0 page errors.
  - docs/screenshots/ai-agents-desktop-2026-12-28.png
  - docs/screenshots/ai-agents-mobile-2026-12-28.png
  - docs/screenshots/ai-agents-home-desktop-2026-12-28.png
  - docs/screenshots/ai-agents-home-mobile-2026-12-28.png

## Unproven / next

- Sojib own-screen look/feel check.
- Conversion effect (signups from the page) — measure via analytics/GSC.
- ChatGPT directory listing still gated: identity verification, reviewer
  account, demo video, domain challenge.
- Sales follow-through ready to prepare next: X/LinkedIn/Medium native
  posts for the agent angle, MCP directory submissions, pilot outreach
  segment for AI builders/agencies — each needs named go before sending.
