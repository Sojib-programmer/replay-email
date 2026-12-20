# Replay Mailbox — plan only

21 Dec 2026. Sojib idea: Gmail-like full mailbox in Replay.
Status: **plan only, no build/deploy/claim.**

## Verdict
Yes, buildable on current stack. Best route: **SES receiving (eu-north-1 has inbound endpoint `inbound-smtp.eu-north-1.amazonaws.com`) → S3 raw .eml → SNS/Lambda or poller → parse → Supabase index + storage attachments → Replay dashboard mailbox UI. Sending stays SES existing `acceptEmail`.**

Why SES over Cloudflare/Postal:
- Cloudflare Email Routing: free/unlimited, Worker→R2/D1 possible, but only zones in our Cloudflare account, 200 rules/domain, 200 destinations/account, 25MiB, Workers Free 10ms CPU parse risk. Good pilot for own domains, bad self-serve customer domains.
- Postal: full SMTP/inbound, but needs paid VPS 2CPU/4GB, port25/rDNS, MariaDB, spam stack. Blocked money/server, ops heavy.
- SES receiving: any customer domain points MX to SES, receipt rules per domain/recipient, spam/virus verdicts, S3 store. Same AWS account/region as sending, reputation separation by subdomain identity still.

## Current audit
- Sending live: SES eu-north-1 50k/day, DKIM/MAIL FROM, suppressions, webhooks, Compose, dashboard upgraded, payment Whop/Contra/EPS.
- Inbound: none. Forwarding plan/rules only (`forwarding.ts`, paid-only, no catch-all), no mailbox/storage/drafts/threads/attachments code.
- Auth: Supabase/Lovable Cloud, dashboard server functions `requireSupabaseAuth`, RLS pattern.
- Storage: Supabase tables; no object storage wired for mail bodies/attachments yet.

## Architecture
```
MX hello@customer.com → SES receiving eu-north-1
 receipt rule: spam/virus scan, store raw MIME S3 (private, lifecycle)
 SNS event → Replay /api/public/ses-inbound (signed verify)
 parse MIME (postal-mime) → mailbox_messages index Supabase
 attachments → Supabase Storage/R2/S3 signed URLs, virus scan gate
UI /mailbox: folders inbox/sent/drafts/trash/spam/starred, labels, search, threads
Send/reply/forward → existing acceptEmail SES, save sent copy, threading headers
Drafts autosave Supabase. Realtime Supabase channel new mail.
```
Domain rule: mailbox apex `hello@customer.com` MX SES; sending identity `tx.customer.com` unchanged, or apex identity separate DKIM. Never mix transactional reputation blindly: mailbox send rate limits per user/domain.

## Data model
mailboxes(owner,address,domain,quota_bytes,plan), messages(mailbox,folder,thread_id,message_id,in_reply_to,from,to,cc,subject,snippet,body_text,body_html_sanitized,raw_s3_key,spam_verdict,read,starred,labels[],size,received_at), drafts, attachments(message,filename,mime,size,storage_key,scan_status), labels, filters. RLS owner-only, service-role ingest only. Full-text index subject/body/from. HTML sanitize, remote images blocked default, link warning.

## Phases
0 Proof own domain: SES receipt rule replay.email test subdomain, S3+SNS, parse 10 mails incl attachment/spam, cost measure. Gate Sojib.
1 MVP paid: 1 mailbox/domain Starter, inbox/sent/drafts/trash/spam/star/search/thread/reply/forward/attachments 10MB, quota 2GB, manual onboarding MX.
2 Production: self-serve MX verify, labels/filters, signatures, aliases, catch-all Growth, realtime, mobile UI, export .eml/mbox, retention/delete, abuse dashboard.
3 Scale: IMAP/SMTP access (big build, separate decision), shared/team mailbox, calendar/contacts only if demand.

## Abuse/spam/cost
Paid only, verified domain, per-mailbox send cap, outbound scan, complaint/bounce suppression existing, inbound spam folder by SES verdict + DMARC fail quarantine, attachment type/size block, rate limit ingest, storage quota hard cap.
Cost: SES receiving ~$0.10/1k mails + S3 storage; Supabase free tier pilot, attachments main cost. Workers Paid $5 only if Cloudflare pilot route. No VPS.

## Blockers/decisions Sojib
1. Route SES (recommended) vs Cloudflare own-domain pilot first?
2. Pricing: include Starter 1 mailbox/2GB, Growth 5/10GB, extra mailbox $?
3. Address model: customer domain only, or @replay.email addresses too (abuse/brand risk)?
4. IMAP needed or webmail only MVP?
5. Legal: privacy/DPA/subprocessors AWS S3, retention, law-enforcement/export/delete policy before sale.
6. AWS IAM: receipt rule/S3/SNS permissions + root sign-in blocker currently for Fredeem ARN.

No public claim until Phase0 proof + Phase1 sellable.
