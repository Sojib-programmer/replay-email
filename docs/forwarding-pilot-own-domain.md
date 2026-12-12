# Forwarding pilot — own domain first (Phase 0 runbook)

Status: **steps only, 12 Dec 2026. Nothing executed, no DNS changed.**
Parent plan: `docs/forwarding-plan.md` (paid only, Cloudflare Email
Routing inbound, SES sending stays separate). Rules:
`docs/automation-rules.md` §2. This runbook proves forwarding on a domain
we control before any customer is sold anything.

## Pilot shape

- **Domain:** `replay.email` apex aliases — `hello@replay.email`,
  `support@replay.email` → one verified Gmail destination.
  Why apex here: it demonstrates the exact customer pattern
  (`hello@customer.com`), and the apex currently carries no MX, so
  nothing existing breaks. Sending identity is untouched: SES sends
  from `hello@replay.email` / `hello@tx.kyify.com` via DKIM + MAIL FROM
  subdomains; inbound MX on the apex does not affect outbound.
- **Fallback if apex feels risky:** `inbox.replay.email` delegated zone,
  aliases `hello@inbox.replay.email`. Same steps, longer addresses.
- **Not in pilot:** catch-all, reply-from, multi-destination, customer
  domains, public copy change. Pricing already describes forwarding as
  paid/managed; pilot proof comes before any stronger claim.

## Permissions (who approves what)

| Step | Actor | Approval |
| --- | --- | --- |
| DNS writes in `replay.email` zone (MX, SPF merge) | crab via Cloudflare global route | Sojib named go for this pilot |
| Enable Email Routing on the zone | crab | same go |
| Destination Gmail click-verify | Sojib (his inbox, his click) | — |
| Test sends from outside accounts | crab, to own aliases only | covered by pilot go |
| Rollback (disable routing / remove MX) | crab | no ask — restore first, report after |

No customer data, no real-user sends, no spend. Cloudflare Email Routing
is free on the existing account; destination count uses 1 of the
200-per-account ceiling.

## Steps

### 0. Pre-checks (read-only, record before touching anything)

```bash
dig +short MX replay.email            # expect: none today
dig +short TXT replay.email           # root SPF + Google verification
dig +short TXT _dmarc.replay.email    # p=none today
dig +short MX mail.replay.email       # SES MAIL FROM — must stay untouched
```

Snapshot the full zone record list first (Cloudflare API list) so
rollback is exact. Confirm root SPF is the single record
`v=spf1 include:amazonses.com -all` before merging.

### 1. Enable Email Routing on the zone

Cloudflare dashboard/API: Email → Email Routing → enable for
`replay.email`. Cloudflare proposes MX records
(`route1/2/3.mx.cloudflare.net`, priorities 66/75/90 or current values —
use exactly what it shows) and an SPF include
`include:_spf.mx.cloudflare.net`.

**SPF merge rule:** never two SPF TXT records. Edit the existing root
SPF to one record:
`v=spf1 include:amazonses.com include:_spf.mx.cloudflare.net -all`
Keep `-all` (sending is SES-only). DKIM CNAMEs and `_dmarc` unchanged.

### 2. Destination + aliases

1. Add destination Gmail → Cloudflare sends a verification email →
   Sojib clicks verify. No rule delivers before this.
2. Create named rules only:
   `hello@replay.email → <verified Gmail>`,
   `support@replay.email → <verified Gmail>`.
3. Catch-all: leave **disabled** (or set to drop). Unknown aliases must
   bounce/reject, never silently collect.

### 3. Verify DNS propagation

```bash
dig +short MX replay.email
dig +short TXT replay.email    # exactly one SPF record, both includes
```

Wait until MX answers from a public resolver before test sends.

### 4. Test matrix (own inboxes only)

| # | From | To | Expect |
| --- | --- | --- | --- |
| 1 | outside Gmail | `hello@replay.email` | arrives in destination Gmail, seconds |
| 2 | Outlook/other | `support@replay.email` | arrives; check spam folder too |
| 3 | outside Gmail | `nope@replay.email` | rejected/bounced, not delivered |
| 4 | Replay dashboard Send test | own Gmail | still **Delivered** (SES path unaffected) |
| 5 | outside Gmail, attachment ~5 MB | `hello@replay.email` | arrives (25 MiB limit documented) |

For #1/#2 save full headers: check `Authentication-Results`
(SPF/DKIM/DMARC of original sender), ARC chain present, no rewriting
of From. Note spam-folder behaviour honestly — forwarded mail landing
in Gmail spam is a known expectation to set with customers, not hide.

### 5. Evidence + gate

- Screenshots: routing rules, destination verified, test arrivals.
- Header dump (own test mail only) + dig output before/after.
- One-line verdict: works / works-with-caveats / blocked, with the
  exact caveat list feeding customer onboarding copy.
- **Gate:** Sojib reviews proof → only then Phase 1 concierge pilot
  (3–5 paid customers, delegated `inbox.` subdomain default) and the
  legal updates (`/subprocessors`, DPA, acceptable-use) before first sale.

## Rollback (any step fails)

1. Disable the two rules (or Email Routing) in Cloudflare — inbound
   stops immediately, sending never depended on it.
2. Remove the routing MX records; restore root SPF to
   `v=spf1 include:amazonses.com -all`.
3. Re-run step 0 digs; confirm SES Send test still Delivered.
4. Report what failed with evidence; do not retry blind.

## Privacy / abuse notes for the pilot

- Replay stores alias/destination metadata only, never bodies
  (Cloudflare + Gmail hold the mail; add Cloudflare Email Routing to
  `/subprocessors` before customer use, not needed for own-domain proof).
- Aliases on our own domain are brand addresses — monitor for spam
  volume; kill switch is rule disable (step: rollback 1).
- Destination address stays out of public copy/docs; it is Sojib's
  inbox, not a published contact.
