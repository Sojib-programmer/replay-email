# Replay Mailbox — SES inbound setup (blocker exact)

Status 21 Dec 2026: Mailbox UI + drafts + send + ingest endpoint live in code.
**Inbound NOT live.** AWS root sign-in currently 400-loops in Sojib Chrome
(same blocker as Fredeem IAM ARN), so receipt rule cannot be created yet.

## To activate (AWS console, account 608744603238, eu-north-1)
1. SES → Email receiving → Create receipt rule set `replay-inbound` (active).
2. Rule per mailbox domain: recipient domain, spam/virus scan ON,
   actions: S3 bucket `replay-inbound-mail` (private, lifecycle 90d) +
   SNS topic `replay-ses-inbound`.
3. Lambda/SNS relay: parse raw .eml (postal-mime), POST JSON
   {from,to,subject,text,html,messageId,inReplyTo,spamVerdict,virusVerdict}
   to https://replay.email/api/public/ses-inbound with header
   x-replay-inbound-secret = REPLAY_INBOUND_SECRET (Lovable Secrets, ferry only).
4. DNS per mailbox domain: MX 10 inbound-smtp.eu-north-1.amazonaws.com
   (apex only when mailbox replaces existing mail; never break root MX blindly).
5. Proof: send from external Gmail to hello@<domain>, message appears Inbox,
   spam test lands Spam, reply threads. Only then claim receiving live.

Owner resolution: recipient domain must be a verified Replay domain.
Duplicate messageId = no-op. Unknown domain = 404, stored nowhere.
