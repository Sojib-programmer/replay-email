# Replay — Signed DPA process (repeatable, internal)

Status: 25 Dec 2026. Internal operating process only.
**This document is not legal advice, has not been reviewed by counsel, and
creates no contract.** The public `/dpa` page is a summary, not a signed
agreement (it says so). The contract text lives in
`DATA_PROCESSING_AGREEMENT.md`, which is still a DRAFT with open founder /
counsel gates (contracting entity Gate B, exact name/address Gate A,
personnel/access Gate D, notice periods, liability cap, SCC module choice —
see that file and `CORPORATE_STRUCTURE.md`).

Rule zero: **do not sign, countersign, or promise a signed DPA until the
contracting entity is decided (Gate B) and the draft's bracketed items are
closed or explicitly accepted by the founder in writing.** Until then, run
steps 1–3 only (intake, verify, honest holding reply) and log the request —
a logged, honestly-answered request is the deliverable, not a signature.

## 1. Intake (same business day target — internal, not a public promise)

Channel today: `hello@replay.email` per `/dpa` and `/contact`.
Caution: inbound receiving for that mailbox is **not proven live**
(see `../mailbox-ses-inbound-setup.md`). Before relying on this channel,
confirm a test message actually arrives; if it does not, use an already
proven official route and fix the public pages — never let DPA requests
land in an unread box.

Capture on intake (register row, step 6):
- Requester name, company legal name, country, role.
- Replay account email (must match an existing account) and plan.
- Their controller/processor position and what data they send
  (recipient types, categories, any special-category data — flag if yes).
- Regions involved (their establishment, data subjects, any transfer
  concern), whether they ask for SCCs / UK addendum / their own paper.
- Deadline they state and whether production processing is blocked on it.
- Security questionnaire attached? Route separately; answer only from
  verified controls (DPA draft Annex II), never invent certifications.

## 2. Verify before drafting

- Account exists and requester controls the account email (reply-to check
  or signed-in dashboard confirmation). No account → trial first, DPA
  follows account creation; do not sign with non-customers.
- Signatory authority: name + title of their signatory; for larger
  customers, ask for evidence of authority if anything looks off.
- No red flags: sanctioned use, AUP-prohibited content, special-category
  data at scale, or demands (audit on-site, unlimited liability, bespoke
  retention) the service cannot meet → escalate to founder before replying
  with terms. Declining or deferring honestly beats signing unmeetable paper.

## 3. Holding reply (use while gates are open)

> Thanks for asking. Replay's DPA summary is at replay.email/dpa and our
> subprocessors at replay.email/subprocessors. We arrange signed DPAs in
> writing before production processing; there is no self-serve signing yet.
> To prepare yours, please confirm: company legal name and country, your
> Replay account email, signatory name/title, and whether you need SCCs or
> your own paper reviewed. We will confirm the exact contracting entity and
> draft version in our next reply — we would rather give you the correct
> entity once than paper you would have to re-sign.

Do not add dates, entity names, or counsel claims to this template until
they are true. "Our lawyers are reviewing" is forbidden unless counsel is
actually engaged.

## 4. Drafting (only after Gate B + brackets closed)

1. Start from the current `DATA_PROCESSING_AGREEMENT.md`; never edit the
   master for one customer — copy to a per-customer draft named
   `DPA-<customer-slug>-v<master-version>-<YYYY-MM-DD>`.
2. Fill: both parties' exact legal names/addresses, account email,
   effective date (= signature date or service start, state which),
   Annex I processing details for their actual use, Annex III subprocessor
   snapshot dated that day (from the published register, not memory).
3. Retention wording must match what is engineered at signing time
   (current honest state is in the draft Annex I). Never contract to
   unbuilt deletion periods.
4. Transfers/SCCs: include only the module/annexes counsel or the founder
   has approved for that customer's situation; if unsure, escalate —
   do not copy SCC text from the internet into a contract.
5. Their paper instead of ours: line-by-line check against the same gates
   (entity, subprocessors, retention reality, liability, audit scope,
   breach-notification timing we can actually meet). Any clause we cannot
   operationally meet is a redline or a decline, never a silent signature.
6. Founder approves the final draft (entity, liability, any deviation from
   master) before it leaves. Deviations are logged in the register.

## 5. Signing and storage

- Method: whichever e-signature route the founder has approved at the time
  (none is claimed live today), or countersigned PDF exchanged by email.
  Both parties sign; a one-sided signature is not "signed".
- Store the executed copy **outside the public repo** (private storage,
  access limited to founder + whoever operates legal). Customer legal
  names, signatory emails and signatures are personal/confidential data —
  never commit them, never paste them into tickets or chats.
- Send the customer their countersigned copy and confirm receipt.
- Only after both signatures exist may anyone say "signed DPA in place"
  for that customer, in sales, support, or case studies.

## 6. Register (one row per request, private)

Fields: date received · company · account email · plan · status
(intake / verifying / holding / drafting / founder-review / sent /
signed / declined / withdrawn) · master version used · deviations ·
SCCs yes/no · signed date · executed-copy location · renewal/termination
trigger · breach-notification contact · next action + owner.
Review open rows weekly; a holding reply older than 14 days gets a fresh
honest update, not silence.

## 7. After signing — living obligations

- Subprocessor changes: update published register first, then notify
  signed-DPA customers per the notice period in their signed text;
  objections follow the signed clause, not this process doc.
- Breach: notify per signed text ("without undue delay" today); use the
  captured breach contact; facts known so far, mitigation, updates —
  no speculation, no admission language beyond the signed wording.
- Data-subject requests: customer is controller; assist per signed text,
  log what was exported/deleted and when.
- Termination/closure: export then delete per Annex I schedule; record
  completion in the register; suppression/billing records only as the
  signed text allows.
- Master changes: new master version never silently amends signed DPAs;
  amendments are written and countersigned or follow the signed
  change clause.

## 8. Escalation triggers (stop, founder decides)

Contracting entity or governing law asked before Gate B closes · special-
category or children's data · on-site audit demand · liability above
master cap · retention/deletion promise beyond engineered reality ·
SCC/transfer structure unclear · regulator inquiry · any request to
backdate, or to state counsel review / certification that has not happened.

## Open items this process depends on

1. Gate B contracting entity + Gate A exact name/address (founder).
2. Counsel review of master draft, or explicit founder acceptance of
   signing without it (recorded, dated).
3. Proven receiving for the intake mailbox, or a proven alternative route
   published on `/dpa` + `/contact`.
4. Approved e-signature route (or countersigned-PDF default) + private
   executed-copy storage location.
5. Published subprocessor register kept current — Annex III snapshots are
   only as honest as that page.
