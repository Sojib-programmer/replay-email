# Replay forwarding (inbound aliases → Gmail) — plan

Status: **proposal only, 12 Dec 2026. Not built, not sold, no code/deploy.**
Decision needed from Sojib before any build or public claim.

## Verdict: yes, we can do it — paid only, with one hard constraint

Forwarding is a good paid add-on for Replay: customers get
`hello@`, `support@`, `billing@` on their own domain landing in the Gmail
inbox they already read, without buying Google Workspace seats.

Our stack already has both halves:

- **Inbound:** Cloudflare Email Routing (+ an Email Worker when we need
  logic) receives mail and forwards it to a verified destination inbox.
- **Outbound:** Amazon SES (eu-north-1, production access granted) stays
  the sending engine, exactly as proven live. Forwarding never sends
  through SES and never touches the sending reputation path.

**Hard constraint, stated plainly:** Cloudflare Email Routing only works
on a zone inside a Cloudflare account we control. A customer who keeps
DNS elsewhere cannot just point an MX record at us and get Cloudflare
forwarding. So phase 1 is a *managed onboarding* product (below), not a
self-serve toggle for any domain. Selling it as self-serve before that
is solved would be a false claim.

Second constraint: Cloudflare limits are account-shaped — 200 routing
rules per domain, **200 verified destination addresses per Cloudflare
account (shared across all domains)**, 25 MiB max inbound message
(https://developers.cloudflare.com/email-service/platform/limits).
That is fine for a paid pilot and early customers; it is a ceiling we
must plan around before scale (Phase 3).

## Architecture

```
sender ──► MX (apex or inbox subdomain)
             │
             ▼
      Cloudflare Email Routing ──► rule per alias ──► verified Gmail
             │                                              ▲
             └──► Email Worker (phase 2: multi-destination,
                  filters, logging, abuse checks) ──────────┘

Replay app (Lovable Cloud / Supabase) ──► Cloudflare API (scoped token)
   dashboard: aliases, destinations, status      │
                                                  ▼
                                        rules created/removed

Outbound (unchanged, separate):
app ──► Replay API ──► SES eu-north-1 ──► inbox
        from hello@tx.customer.com (DKIM + MAIL FROM mail.tx.…)
```

### Domain separation (non-negotiable)

- **Sending** stays on a dedicated subdomain, e.g. `tx.customer.com`,
  with its own SES identity, Easy DKIM, custom MAIL FROM
  (`mail.tx.customer.com`), SPF and DMARC — the pattern already proven
  with `tx.kyify.com`.
- **Forwarding** lives on the apex (`hello@customer.com`) or an inbound
  subdomain (`hello@inbox.customer.com`). Its MX records point at
  Cloudflare Email Routing.
- The two never share MX/SPF records, so a forwarding/spam problem can
  never damage transactional sending reputation, and vice versa.
- Apex SPF must be merged into **one** TXT record if the customer also
  sends from the apex (Cloudflare adds `include:_spf.mx.cloudflare.net`);
  never two SPF records.

### Onboarding modes (in order of preference)

1. **Delegated inbound subdomain (pilot default).** Customer adds one NS
   delegation for `inbox.customer.com` to a Replay-managed Cloudflare
   zone. Aliases are `hello@inbox.customer.com`. Zero risk to their
   existing DNS/mail; reversible by deleting the NS records.
2. **Managed apex zone.** Customer moves the whole domain's DNS to a
   Replay-managed Cloudflare zone (we already run our own zones this
   way). Aliases are `hello@customer.com`. Only with written customer
   consent and a DNS export/backup first — this is a trust-heavy step.
3. **Customer's own Cloudflare account (assisted setup).** We guide them
   to enable Email Routing themselves. No Replay control, no recurring
   value — offer as a paid setup service only, not the product.

Explicitly **not** in phase 1: "point your MX at Replay" for arbitrary
domains. That needs our own inbound SMTP service (or SES receiving in a
supported region + SRS rewriting), which is a different build with real
spam/abuse surface. Revisit only if paid demand proves it (Phase 3).

## Product rules

- **Paid only.** No forwarding on the free trial (200-recipient cap,
  no card). Forwarding activates only after paid plan activation is
  confirmed in writing — same manual-activation honesty as today,
  until checkout + plan state exist.
- **Aliases, not mailboxes.** No inbox UI, no storage, no reading mail
  in Replay. Mail lands in the customer's Gmail. Say this on the
  pricing page in plain words.
- **Verified destination.** Every Gmail destination must click
  Cloudflare's verification link before any rule delivers to it.
  One destination per alias in phase 1; multi-destination via Worker
  in phase 2.
- **No catch-all in phase 1.** Named aliases only. Catch-all is a spam
  magnet and a support burden; add it later as a Growth-only option
  with Worker filtering, if customers ask.
- **Reply-from is not included in phase 1.** Replying from Gmail shows
  the Gmail address unless the customer configures Gmail "Send as"
  with an SMTP relay. Phase 2 option: issue SES SMTP credentials
  scoped to the customer's verified identity so "Send as
  hello@customer.com" works — needs its own abuse review first.
- **Size limit** 25 MiB inbound (Cloudflare) — document it; larger
  mail is rejected by Cloudflare, not silently dropped by us.

## Pricing (proposal, fits current plans)

Current plans: Starter $19/mo (50k sends), Growth $49/mo (200k sends),
overage $0.50/1k, trial 200 recipients total, no card, no self-serve
checkout yet.

| | Starter $19 | Growth $49 |
| --- | --- | --- |
| Forwarding domains | 1 | 3 |
| Aliases | 5 | 25 |
| Destinations | 1 Gmail per alias | up to 3 per alias (Worker) |
| Catch-all | — | later, if built |

- Extra alias pack: +10 aliases for $5/mo (manual activation).
- Forwarding volume: no per-message charge in phase 1 (Cloudflare
  inbound is unlimited/free on our account today); fair-use cap in
  terms (e.g. 10k forwarded/mo per domain) to stop abuse, enforced
  by review, not surprise billing.
- Cost to us: near zero per customer until the 200-destination account
  ceiling or Worker CPU limits force a Workers Paid plan ($5/mo
  account-level). Margin is healthy; the real cost is onboarding
  support time, which is why it is paid-only and managed.

## Abuse, spam and safety controls

- Paid + verified sending domain + verified destination before any
  rule goes live. No anonymous forwarding, ever.
- Block forwarding loops (destination domain == alias domain),
  block aliases that impersonate Replay/MarketSync brands, reserved
  names list (`postmaster`, `abuse` handled by us, not forwarded
  blindly).
- Rate/abuse monitoring: Cloudflare Email Routing activity log +
  Worker counters (phase 2) for volume spikes; kill switch = disable
  rule via API, documented runbook.
- Spam: Cloudflare applies its inbound checks; Gmail filters on top.
  We never promise inbox placement for forwarded mail. DMARC/SPF/DKIM
  of the *original sender* is preserved by Cloudflare's forwarding
  (ARC), but forwarded mail can still land in Gmail spam — set that
  expectation in onboarding copy.
- Acceptable-use terms update: no forwarding for bulk/marketing
  inbound, no resale of aliases, termination for spam complaints.
- Privacy: Replay stores alias/destination metadata only, **never
  message bodies**. Add Cloudflare Email Routing to /subprocessors
  and the DPA before first customer. Log retention: routing metadata
  30 days max, then delete.

## Build plan (phases, each gated)

### Phase 0 — prove it on our own domains (no customer, no claim)
- Enable Email Routing on a Replay-owned test zone/subdomain,
  2–3 aliases → verified Gmail, send from outside accounts
  (Gmail/Outlook), check headers (SPF/DKIM/DMARC/ARC), spam folder
  behaviour, bounce behaviour for unknown alias.
- Confirm SES sending from `tx.` subdomain is unaffected.
- Evidence: screenshots + header dump in `docs/evidence/`.
- Gate: Sojib reviews proof before Phase 1.

### Phase 1 — paid concierge pilot (manual, first 3–5 customers)
- Manual onboarding per mode 1 or 2 above; rules created by hand/API
  by us; destination verification clicked by customer.
- Dashboard: read-only "Forwarding" page listing aliases/destinations/
  status (no self-serve editing yet) — or even a status email first,
  if dashboard work would delay the pilot.
- Pricing page copy added only when pilot is actually sellable,
  with the honest limits above. No checkout change.
- Success metric: 3 paying customers forwarding real mail for
  2 weeks, zero sending-reputation impact, support time measured.

### Phase 2 — self-serve automation
- Schema (via Lovable, exact approval): `forwarding_domains`,
  `forwarding_aliases`, `forwarding_destinations` with RLS owner
  policies; plan-state check in server functions (paid only).
- Dashboard CRUD through `dashboard.functions.ts` +
  `requireSupabaseAuth` (house rule: trusted writes server-side),
  calling the Cloudflare API with a scoped token stored as a secret
  (Email Routing + DNS edit on managed zones only).
- Email Worker for multi-destination, per-alias counters, loop and
  abuse checks; webhook `forwarding.received` metadata-only event
  (no body) if customers want it.
- Optional SES SMTP "Send as" credentials, after abuse review.
- Tests: pure rule-validation functions beside `email-api.ts` tests;
  API integration test against a test zone.

### Phase 3 — scale decision (only on proven demand)
- The 200-destination-per-account ceiling: request a Cloudflare
  limit increase, shard across accounts (operationally ugly), or
  build our own inbound (SES receiving region / Postal inbound)
  with SRS + spam filtering. Decide with real customer numbers,
  not now.
- Catch-all, subaddressing (`hello+tag@`), and per-alias filters
  only if customers ask and pay.

## Risks / open decisions for Sojib

1. **Trust ask:** managed DNS (mode 2) is a big customer trust step;
   delegated subdomain (mode 1) is safer but aliases look longer.
   Pilot default = mode 1. Confirm.
2. **Support load:** "my forwarded mail went to spam" will be the
   top ticket. Paid-only + honest copy keeps it bounded.
3. **Plan state:** forwarding needs paid-plan enforcement in code;
   today every account is capped at 200 sends with no paid exemption.
   Forwarding launch is blocked on the same paid-activation work.
4. **Brand:** sell as "Replay Forwarding" add-on inside Starter/
   Growth, not a separate product. Confirm naming.
5. **Legal pages:** /subprocessors, DPA, acceptable-use and pricing
   copy must update before first sale — no silent launch.

## What we will not claim

- Not a mailbox, not Google Workspace replacement, no storage/search.
- No inbox-placement guarantee for forwarded mail.
- No self-serve setup for domains whose DNS we do not manage.
- No free forwarding, no catch-all, no reply-from — until built and
  proven, they do not appear in public copy.
