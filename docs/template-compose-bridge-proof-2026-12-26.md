# Template → Compose bridge proof — 2026-12-26

Sojib ask (dump, option C): bridge the 7 existing templates into the
in-app Compose modals, after funnel + mailbox hardening.

## Built

- `src/lib/template-compose.ts` — pure bridge: load subject + plain
  text, unique `{{placeholder}}` list in first-appearance order,
  unreplaced-placeholder detection + block message.
- `src/components/template-picker.tsx` — shared "Load template"
  dropdown (all 7: OTP, welcome, password reset, invoice, order,
  alert, newsletter) with plain-words status line naming the
  placeholders to replace.
- Mounted in both Compose sheets: Email activity (`/emails`) and
  Mailbox (`/mailbox`). Loading fills Subject + Message, keeps To and
  From untouched.
- Send guard both sheets: sending is blocked while any
  `{{placeholder}}` remains, with the exact list shown. Saving a
  mailbox draft with placeholders is allowed (still being written).
- Dashboard `/templates` rebuilt honest: 7 starter templates listed,
  Load template in Compose explained, saved templates with template
  ID + variables = roadmap, API is `POST /api/public/emails` (dump's
  `/send` suffix was wrong).
- Public copy precision: `/features` "Saved templates (roadmap)" and
  site-content blog line now say starter templates load into Compose
  today; saved/dynamic engine stays roadmap.

## Adapt / reject

- Plain-text load only: Compose is plain-text today and mailbox
  drafts have no HTML column, so designed HTML variants stay
  copy-paste in Tools / sendable via API. Picker copy says exactly
  that — no silent HTML drop, no DB migration.
- No server-side template engine / `template_id` + vars in this
  batch (option B stays roadmap).
- Footer: built under the 21 Dec free-template rule, then Sojib's
  26 Dec "Powered by Replay everywhere" supersession landed mid-work;
  that lane updated template text + tests so loaded text carries the
  footer once, centrally idempotent on send. See
  `docs/powered-by-everywhere-2026-12-26.md`.

## Proof

- Targeted: `template-compose.test.ts` 5/5, `email-templates.test.ts`
  3/3, `powered-by.test.ts` 6/6; `tsc --noEmit` clean.
- Full suite 244/244 (37 files) + build green recorded by the
  powered-by lane with these files in tree.
- GitHub: picker + bridge + tests + templates page shipped in mailbox
  commit `b165a91688bc` (template picker in Compose), footer update in
  `c43f036d99e6`; features/site-content copy + this doc in the
  follow-up commit recorded in the lane report.
- Live: `/mailbox`, `/emails`, `/templates` shells 200; shared live
  chunk imported by both mailbox and emails chunks contains
  "Load template", "Start blank", "Replace the template placeholders
  before sending"; templates chunk contains "Seven starter templates
  load straight into Compose".

## Unproven

- Signed-in visual click-through (load each template, placeholder
  block, draft save, send) in Sojib Chrome.
- No real send made in this batch; first template-loaded Delivered
  proof still open.
