# Homepage free-trial only + yearly pack — 28 Dec 2026

Sojib: remove pricing pills from the very front page, showcase free trial
only; add yearly pack pricing, honest.

## Homepage
- Hero pricing pills (Launch $9 / Starter $19 / Growth $49) removed.
- One impactful pill only: "Free trial · 200 emails · no card".
- Hero/meta description no longer says "$9 when you grow" — free trial only.
- Pricing detail stays on /pricing and lower homepage sections.

## Yearly pack (honest)
- Launch $90/year · Starter $190/year · Growth $490/year = 10x monthly,
  2 months free vs paying monthly. No invented discount beyond that math.
- One payment, 365 days, same monthly quota resetting each calendar month,
  same hard cap, no overage. Exact total (tax/fees) shown in Billing before
  pay; invoice/local payment never auto-renew.
- Real purchasable in code: `launch_yearly` / `starter_yearly` /
  `growth_yearly` in `src/lib/payment.ts`, price per rail (EPS BDT at the
  labelled ৳122/$ assumption, Contra +$15 fee), activation grants the base
  plan for 365 days (`basePlanFor`), Billing yearly buttons added.
- No yearly checkout links configured yet, so Billing honestly records the
  request and sends invoice/payment link — no fake checkout, no charge now.
  Env when links exist: `REPLAY_<RAIL>_<PLAN>_YEARLY_URL`.
- DB: `payment_requests_plan_check` widened live via Lovable query and read
  back with the three yearly values. Schema change is not in Drizzle
  migrations (same pattern as prior payment tables; do not add a migration
  file — if a later Lovable migration conflicts, contact Lovable support).
  Record: `docs/yearly-pack-migration.sql`.
- Surfaces updated: /pricing yearly section + compare row + FAQ, docs
  plans table, llms.txt, llms-full.txt, Billing copy/buttons.

## Proof
- Tests 297/297 (47 files; new yearly payment test + pricing copy guard +
  homepage free-trial guard), tsc clean, build green.
- Commit `a429ce2`, Lovable latest_commit_sha matched.
- Screenshots (local dev render, same source): home-free-trial-desktop /
  mobile, pricing-yearly-desktop / mobile (2026-12-28) — overflow 0,
  page errors 0, pricing pill absent, yearly section present.
- Deploy: 4 deploy_project calls (b8591170, 002c8a9f, b7dc7eaf, d8566c58)
  returned pending; live x-deployment-id stayed dcf415b1 (previous pillar
  deploy) for ~20 min while a concurrent brand lane pushed on top
  (97d0146, our a429ce2 is its ancestor). Live SSR still showed old pills
  at last check — deploy propagation is the open gate, re-deploy + verify
  "Pay yearly" on /pricing and pill absence on / before claiming live.

## Unproven
- First real yearly payment / activation / settlement.
- Yearly checkout links per rail (invoice fallback until configured).
- Sojib own-screen check.
