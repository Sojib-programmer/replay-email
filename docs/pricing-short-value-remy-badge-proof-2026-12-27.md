# Pricing short value + payment capability copy + Remy badge — 27 Dec 2026

Sojib: pricing payment section was exposing backend; then "pricing sections
hyper converting short value"; then "Talk Remy Powered by Interactalk logo".

## Backend exposure removed (capability only)
- Pricing payment cards were provider names (Whop / Contra / EPS) with
  internal mechanics ("checkout link is not shown yet, Billing starts an
  invoice request", "verified payment", manual re-checkout).
- Now: **Card (USD) / Invoice (USD) / Local payment (BDT)** — exact total
  shown in Billing before pay, plan starts once payment is confirmed,
  invoice/local renew manually, card renewal terms shown before pay.
- Same sweep: pricing FAQ (site-content), credit-pack copy, features,
  compare, contact, roadmap, llms.txt, llms-full.txt.
- Kept intentionally: provider names in Billing checkout (customer sees who
  charges them at payment time) and DPA legal disclosure; payment code/tests
  unchanged. No claim level raised: local BDT wording matches prior copy.

## Pricing sections shortened (value first)
- Hero: "Simple pricing. No surprise bills." + one-line lead
  (200 free, no card, $9/10,000, hard cap pauses instead of overage).
- Plan cards trimmed to value points (volume, hard cap, mailboxes/rate,
  forwarding concierge pilot); filler ("Hosted workspace", "Managed sending
  infrastructure") removed. AGPL/Docker-roadmap honesty kept on free card.
- Compare labels shortened; section spacing py-14/16 → py-10/12.
- Pay-as-you-go: "Need more? Top up, don't upgrade." (3 short lines).
- Payment: "Pay your way" + 3 short cards.
- FAQ: "Questions, answered" + short honest-limits footnote.
- Generic AutomationShowcase + AgentFlow removed from pricing only.
- Powered by Replay footer disclosure kept on pricing.

## Talk to Remy — Powered by Interactalk
- Widget button is rendered by the external Interactalk script, so a coded
  badge sits fixed above it (homepage only, bottom-right, 44px target):
  "Powered by" + Interactalk logo lockup linking to interactalk.com.
- Logo coded SVG per Interactalk press brand spec: blue speech bubble
  #2B84F6 with white T, cyan #22D3EE live dot, wordmark interac (ink) +
  talk (blue), Inter ExtraBold lowercase, shared single t.
- `src/components/interactalk-badge.tsx`, rendered in `src/routes/index.tsx`.

## Proof
- Tests **275/275** (42 files; new payment-copy guard 4/4, remy badge guard),
  tsc clean, build green.
- Local render: pricing Pay-your-way present, providers absent, overflow 0
  desktop + mobile, badge 192×44 bottom-right, no page errors.
- Screenshots: pricing-short-value-desktop/mobile, pricing-pay-your-way,
  remy-powered-by-interactalk (docs/screenshots/*2026-12-27.png).
- Commit `2caf715b5e53b9592c6ef981fc4739dc2b90f62e`; Lovable
  latest_commit_sha matched; deploy `e3f5182d` (first deploy `43d64d56`
  did not propagate, redeploy landed).
- Live 200: `/`, `/pricing`, `/features`, `/compare`, `/contact`,
  `/roadmap`, `/llms.txt` — provider names 0 on all; pricing SSR has
  "Simple pricing. No surprise bills." + "Pay your way"; homepage SSR has
  `data-interactalk-badge`.

## Unproven
- Sojib own-screen look/feel; Remy widget button + badge together in his
  Chrome (headless local render does not load the external widget);
  conversion effect (no A/B data).
