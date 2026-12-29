# OTP article publish proof — 29 Dec 2026

Sojib go 29 Dec 2026 21:46 Dhaka: "next", after Wave 1 brief sheet
named publish go for #1 as the next one thing. Article published live:
https://replay.email/blog/otp-email-not-received

## What shipped

- Wave 1 #1 article "OTP email not received: 7 causes and fixes",
  refreshed from `docs/seo-article-01-otp-email-not-received-draft.md`
  against current truth before publish: answer-first AEO block,
  7 causes, 10-minute diagnostic checklist, honest Replay section,
  visible FAQ with matching FAQPage schema, Article + Breadcrumb
  schema through the existing blog route.
- Claim refresh: Delivered = receiving-server acceptance, not inbox
  placement; no delivery-time or inbox-placement guarantee; trial
  200 recipients / 30 days / verified domain / 25 outside recipients
  per day; Launch $9, Starter $19, Growth $49, yearly $90/$190/$490;
  hard cap, no surprise overage; linked Powered by Replay footer on
  every send and plan; controlled early access. No backend provider
  name in the article.
- Blog renderer now supports structured sections, bullets, internal
  links, answer block, FAQ and related-article selection without
  changing older posts. Internal links: email-auth checker, spam-fix
  article, deliverability guide, auth-and-OTP pillar, OTP template,
  pricing. Auth-and-OTP pillar links down to the article.
- Coded OTP DELIVERY cover scene + `public/covers/otp-email-not-received.svg`.
- Discovery: sitemap entry (blog lastmod refreshed), llms.txt and
  llms-full.txt entries. Remote-only trial-limit lines in
  `src/lib/site-content.ts` and `public/llms-full.txt` were merged
  back before push so nothing newer was overwritten.
- Guard test `src/test/otp-article.test.ts` (5 tests): structure,
  honest/current claims, internal links, FAQ/schema support,
  sitemap/llms/cover discovery.

## Proof

- Tests 308/308 full suite, TypeScript clean, production build green
  before first push. Answer-section fix re-tested (5/5), tsc clean,
  build green before second push.
- Commits: `861ad52de74f89fd5d0a50bfc5c676ba411cd343` (article),
  `dac7a711f7155334efef48c092c808d96200e18f` (answer as section so
  crawlers extract it). Lovable head matched GitHub before each deploy.
- Deploys: `9dfb216b-298f-5838-bd2b-23200f6949db`,
  `848cac53-aac9-5cc1-a205-96565d1e3a4d`.
- Live fresh crawls 29 Dec 2026 15:54–15:56 UTC: article title,
  Short answer, all 7 cause headings, checklist, honest pricing/
  footer lines and FAQ visible; blog index lists it first dated
  2026-12-29; sitemap contains the URL with lastmod 2026-12-29;
  llms.txt and llms-full.txt contain the entry; auth-and-OTP pillar
  shows the article link. Cover SVG fetched (no extractable text,
  as expected for artwork).

## Unproven / next

- Search indexing, impressions, ranking and trial clicks are not
  proven by publishing; measure in GSC/Bing before Wave 2 unlocks.
- Distribution (guest blog G1 + X thread per brief) not sent/posted;
  each channel still needs its named go.
- Sojib own-screen check pending.
- Next Wave 1 production item per brief order: #36
  "email delivered but not in inbox" trust article, or GSC export
  sitting to re-score with real queries.
