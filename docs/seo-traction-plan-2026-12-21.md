# Replay SEO traction plan — 21 Dec 2026

Rule: people search the pain moment, not the product. Self-SEO spreading,
not affiliate-only. No fake traffic, no invented metrics. Articles below
are a plan — nothing publishes without Sojib's go per batch.

## Audit (21 Dec, live + codebase)

- Live: 10 blog articles, 4 pillar guides (deliverability, transactional
  API, self-hosted, authentication), /compare, /use-cases, /case-studies,
  /partnership (startup 5k), /inbox showcase, llms.txt/llms-full.txt,
  robots + sitemap (49 URLs, stale lastmod, missing /inbox — fixed in
  this change, checker added).
- Gaps: no free tool (now built: /tools/email-auth-checker), no email
  template library, no pain-keyword articles beyond spam/auth basics,
  guides link only to blog/docs/pricing (checker link added to pillar
  template), no directory/backlink tracker, GSC/Bing submitted earlier
  (verify impressions before claiming traction).

## Pillar

**Pillar page:** /guides/email-deliverability — "why your app's email
doesn't arrive, and how to fix it." Every pain article links up to the
pillar + checker; pillar links down to each article as published.

## 20 pain keywords

| # | Pain keyword | Intent | Landing |
|---|---|---|---|
| 1 | emails going to spam fix | urgent fix | article (exists) → checker |
| 2 | otp email not received | urgent fix | article → /use-cases |
| 3 | spf record check | tool | /tools/email-auth-checker |
| 4 | dmarc record generator/check | tool | checker + guide |
| 5 | dkim not aligned | fix | article → checker |
| 6 | transactional email api cheap | buy | /pricing |
| 7 | resend alternative | compare | /compare |
| 8 | sendgrid alternative small startup | compare | /compare |
| 9 | email api for startups free | buy | /partnership (5k) |
| 10 | how to send email from my app | learn | guide transactional-api |
| 11 | welcome email not sending | fix | article → docs |
| 12 | invoice email template | template | template library (planned) |
| 13 | password reset email not arriving | urgent fix | article → checker |
| 14 | email bounce rate too high | fix | article (exists: bounce guide) |
| 15 | ses sandbox exit / production access | fix | article → self-hosting |
| 16 | custom domain email for startup | buy | /inbox + pricing |
| 17 | gmail alternative for business domain | compare | /inbox |
| 18 | mcp email server / ai agent send email | learn/buy | /developers |
| 19 | webhook email delivery events | learn | article (exists) → docs |
| 20 | email deliverability checklist | learn | article (exists) → pillar |

## First 10 articles — order, intent, CTA, internal links

Publish order = pain urgency × existing proof. Each: plain-words first
screen, labelled visual/flow, one CTA, links to pillar + checker + one
money page. No publish without go.

1. **OTP email not received: 7 causes and fixes** — urgent-fix intent.
   CTA: checker. Links: pillar, /use-cases, /pricing.
2. **Password reset email not arriving** — urgent-fix. CTA: checker.
   Links: pillar, spam-fix article, /docs.
3. **DKIM alignment failed: what it means** — fix. CTA: checker.
   Links: authentication guide, pillar.
4. **SPF too many DNS lookups** — fix. CTA: checker. Links: auth guide.
5. **DMARC p=none to p=reject safely** — fix/learn. CTA: checker.
   Links: auth guide, pillar.
6. **Resend vs Replay vs SES: honest cost at 50k/mo** — compare/buy.
   CTA: /pricing. Links: /compare, partnership. Verified numbers only.
7. **Free email API for startups: what 5,000 emails covers** — buy.
   CTA: /partnership apply. Links: pricing, case-studies.
8. **Send email from your app in 10 minutes (API + MCP)** — learn/buy.
   CTA: /auth trial. Links: /developers, /docs.
9. **Welcome + invoice email templates that arrive** — template intent.
   CTA: template copy + trial. Links: /use-cases, pricing.
10. **SES sandbox: why your mail only reaches verified addresses** —
    fix. CTA: managed Replay (no sandbox). Links: self-hosting, pricing.

## Templates (planned, after articles 1–5 go)

OTP, welcome, password reset, invoice, order confirmation, alert —
copy-paste HTML + plain text, each page CTA trial. Real templates only,
no fake open-rate claims.

## Directories / backlinks (genuine only)

Product Hunt (not yet — needs go), AlternativeTo, SaaSHub, G2/Capterra
(caution: labour.bd G2 suspended — check before any login), Indie
Hackers product page, startup directories, press partner backlinks
already rolling (Email partner only, no Powered by). Track each in a
table: submitted date, live URL, referral clicks. No paid links.

## Measure (weekly, real numbers only)

GSC impressions/clicks per pain keyword, checker runs (privacy-safe
count only if added), trial signups by landing page, partnership
applications. Report ranges externally; exact counts internal only.
Kill/keep rule: article with 0 impressions after 60 days gets title/
intent rewrite once, then merged into pillar.

## Multi-geo + audience + image SEO rules

- Geo: write global English first (US/EU/IN/BD pain searches), price in
  USD with EPS BDT noted only on pricing; no geo doorway pages, no fake
  local offices. BD angle only where true (EPS, .bd case studies).
- Two audiences per article: plain-words founder opening (what broke,
  what to click), AI-developer depth below (API/MCP/CLI, headers, DNS).
  Visual alone must answer what/who/price/next click in 5 seconds.
- Enterprise visuals: labelled screenshots of real dashboard/checker,
  before/after, flow diagrams. Licensed/own images only — no stock
  people, no competitor logos/screenshots without licence.
- Image SEO: descriptive filenames (spf-checker-result-replay.png),
  real alt text, OG image per pillar/article, width/height set,
  compressed WebP/PNG, schema ImageObject where it is the main visual.
- Backlinks: press Email-partner sections, genuine directories,
  template/tool pages as linkable assets; anchor = pain phrase, never
  exact-match spam, never paid.
