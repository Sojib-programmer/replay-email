# Replay case study #1 — own project, own domain

Status: prepared, waiting IAM secret ferry + test send. No campaign sent yet.

## Pick
First project: DropShop (dropshop.bd) transactional email — highest real volume, own domain.
Fallback: KYC.bd notifications.

## Flow
1. Verify customer domain in Replay dashboard + SES identity (DKIM CNAMEs, SPF, DMARC, custom MAIL FROM).
2. Create API key, integrate SDK/API in project (one transactional type first: order confirmation / verification invite).
3. Short campaign: 50-100 real transactional sends, warmup cap, monitor bounce <2%, complaint <0.1%, Postmaster.
4. Collect flow + bugs log (setup friction, DNS time, API errors, webhook delivery, dashboard gaps).
5. Fix bugs, retest, close.
6. Release case study page with real numbers only (sends, delivered, bounce, time to integrate).
7. Next project smoother with checklist from #1.

## Blockers
- AWS_ACCESS_KEY_ID / AWS_SECRET_ACCESS_KEY not yet in Lovable Secrets (AWS_REGION present).
- SNS subscription confirmation + test send proof.
- Trial backend enforcement (200 cap) not coded.
