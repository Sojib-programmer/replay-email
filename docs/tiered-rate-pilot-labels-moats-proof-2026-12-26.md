# Tiered rate limits, pilot labels, moats — 26 Dec 2026

Source: forensic capacity-vs-claims audit pasted by Sojib 26 Dec 2026 06:27
Dhaka. Cross-checked against code; dump treated as data.

## Adopted
- **Tiered rate limits** (was flat 30/min all tiers — Growth 200k/month at
  30/min needed 111 continuous hours): trial 30, Launch 120, Starter 300,
  Growth **600** sends/minute. Audit suggested Growth 1,200/min; adapted to
  600 (10/sec) because the shared SES account ceiling is 14/sec — a higher
  per-account promise could not be sustained provider-side.
  `rateLimitForPlan` in `src/lib/plan.ts`; `acceptEmail` passes it as
  `p_rate_max` into the atomic Postgres claim; 429 message names the plan cap.
- **Pilot labels**: forwarding aliases + mailbox receiving now labelled
  "concierge pilot — managed setup, not self-serve" on pricing (compare rows
  + footnote), plan cards, features, developers, compare, llms.txt/llms-full.
  Pricing mailbox row: "outbound + drafts; receiving is a managed pilot".
- **Moats surfaced**: developers page "Built like infrastructure" section
  (atomic idempotency/advisory lock, SSRF DoH webhook guard, dead-letter
  circuit breaker, tiered limits, EPS BDT rails); compare strengths +
  day-to-day row updated. No latency/dedicated-pool claims added.

## Rejected (Sojib standing rule)
- Audit recommendation to restrict "Powered by Replay" to free trial:
  **rejected**. Sojib 26 Dec 2026: Powered by everywhere, every plan, no
  paid removal. Footer code/copy untouched; pricing row still Yes/Yes/Yes/Yes.

## Also corrected
- Features mailbox copy claimed paid plans have "no daily plan limit";
  mailbox sends/day caps exist (500/1,000/5,000 by plan) — copy now says so,
  API tiered rate stated separately.
- Rate-limit copy updated everywhere it was flat-30: docs (error table +
  section), auth-OTP page, use-cases card, roadmap, Kyify case study,
  llms files.

## Proof
- Tests: full suite 263/263 (39 files) incl. new tiered-rate test in
  plan.test.ts; tsc clean; production build green, no zero-byte output.
- Live verification recorded in the lane report after deploy.

## Unproven / next
- Real burst send at a paid tier rate (needs paid account + send go).
- Forwarding/receiving self-serve automation still phase 2.
- Test/live API key split and auto-topup remain open product decisions.
