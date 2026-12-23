# Airexpay × Replay integration record
Started 23 Dec 2026. Case-study source record; publish only proven rows.

## Design
4th rail `airexpay` in payment.ts/UI, USD exact ($9/$19/$49, packs $5/$10), hosted link env `REPLAY_AIREXPAY_<PLAN>_URL` https-only, unset = honest invoice fallback. Activation via existing verified webhook (x-replay-payment-secret, exact plan/rail/amount/currency, duplicate no-op) or poll-verified relay translating to same schema. Gated internal: no customer-live claim until merchant verification + $2 test + settlement proven. No registration, no payment, no secrets in this step.

## §9 Proof table
| Step | Status | Evidence | Date |
|---|---|---|---|
| Rail code + UI + tests | done | tests below | 23 Dec 2026 |
| DB rail constraint widened | pending check | Lovable query | |
| Merchant verification | pending | Airexpay lane | |
| Checkout link env configured | pending | name only | |
| $2 test payment | pending — Sojib money go | | |
| Webhook/poll activation | pending | | |
| Settlement seen | pending | | |
| Customer live | NO | gated | |
| Case study publish | pending proof | | |
