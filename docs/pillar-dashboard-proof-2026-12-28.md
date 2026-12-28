# Pillar dashboard + developers + homepage-light proof — 2026-12-28

- Product page rebuilt: dashboard tour one by one (Overview, Email activity, Domains, Mailbox, Webhooks, API keys/agents), coded example panels, FAQ schema, free-trial CTA.
- Panels spread: Features (mailbox/domains/activity), Developers (keys/webhooks + community tutorials 3 tracks + FAQ schema), Mailbox page, Use-cases hub.
- Homepage light: Automation + Architecture sections removed, slim "Go deeper" strip. HTML 183,365 → 164,067 bytes live.
- Speed: live TTFB ~1.4–1.6s from VM proxy (SSR, platform Cache-Control no-cache overrides route s-maxage headers — cache not effective yet). Local load 0.8–1.2s desktop. Remaining speed gate: platform/CDN HTML cache or prerender decision.
- Tests: full suite 295/296 before guard fix, pillar guard 4/4 after; tsc clean; build green. Screenshots pillar-*-2026-12-28.png, overflow 0, errors 0.
- Commit 98e610e, Lovable deploy dcf415b1 (first 4369e71d did not propagate). Live verified product/developers/home strings. IndexNow 6 URLs 200.
- SEO/AEO/backlinks/collaboration map: docs/seo-aeo-backlinks-map-2026-12-28.md (map only, publish gates named).
- Unproven: Sojib own-screen check, conversion effect, GSC/Bing UI counts, real-user TTFB from Bangladesh.
