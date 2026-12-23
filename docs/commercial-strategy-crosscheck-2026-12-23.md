# Commercial strategy dump — cross-check 23 Dec 2026

Local only. No deploy/publish. Dump = data, not orders.
Checked: live replay.email /, /pricing, /features, /compare, /docs, /inbox, /case-studies (23 Dec fetch) + code src/routes, src/lib/email-api.server.ts + lane memory.

## Verdicts per claim

| # | Dump claim | Verdict | Evidence / correction |
|---|---|---|---|
|1|Not another Resend/Brevo/AI-agent email; ops layer for multi-product studios, South Asia first|ADAPT|Direction matches Sojib narrative (ecosystem, $9 South Asia Launch, EPS BDT). But do not drop non-technical mailbox/founder story Sojib ordered 23 Dec; dual audience stands. Headline change needs Sojib go, just shipped proof-wall hero today.|
|2|Managed SES, HTTP API, verified domains, log, HMAC webhooks, OAuth MCP live|ADOPT|True. MCP 5 tools OAuth delivered-proven 21 Dec.|
|3|SDK/CLI repo not npm; SMTP roadmap; Docker pack not released|ADOPT|True, already disclosed live.|
|4|Full inbound mailbox not implemented; aliases ≠ mailboxes|ADAPT — dump stale|Mailbox UI live 21 Dec: /mailbox sent/drafts/search/threads/compose, /inbox showcase honest receiving not live. Pricing Mailboxes 1/2/3/10 = mailbox allowance (domains used), separate row forwarding aliases 2/5/25 managed. Real gap: docs.tsx:272 still says "no mailbox, inbox UI or storage" — contradicts live mailbox. Fix docs, not pricing label removal. Receiving SES/MX not live — never claim inbox arrival.|
|5|Domain provisioning partly assisted|ADAPT|SES auto-setup live 19 Dec provisions identity + shows DNS; IAM identity ARN still manual (Fredeem proof), DNS publish customer-side. Say automated checks + assisted IAM/DNS, exact split.|
|6|Proof early, internal ecosystem, Kyify small dataset, need 3-5 external paid pilots|ADOPT|True, disclosure already live on proof wall/case-studies. First payment still unproven. This is #1 commercial milestone.|
|7|Self-host language misleading: your infrastructure/server/IP|ADAPT|Partly fixed already: homepage table "Managed today; own IP self-host roadmap", compare table same, FAQ self-host not available. Remaining offenders: slogan "Your email. Your infrastructure. Your control." (Sojib-approved brand line — keep, add managed qualifier near it, do not delete without go), compare.tsx:330 "your server, your sending IP" verdict paragraph, about.tsx:41, docs.tsx:70 self-hosted region line, homepage marquee "Self-hosted architecture". Fix those 4 spots, keep slogan with qualifier.|
|8|Pricing mailboxes vs aliases|REJECT as stated|See #4. Two distinct rows live. Only docs contradiction real.|
|9|Docs idempotency in-process vs durable DB; paid activation contact-led vs payment routes|ADOPT — real, verified|docs.tsx:196-210 live: "Keys are currently held in-process… best-effort" + "activated via contact page; no self-serve checkout". Code email-api.server.ts:45 durable Postgres replay_claim_send unique (user,idempotency) 24h, hardening 21 Dec. Billing Whop/Contra/EPS + Airexpay rail building. Docs must update. Highest trust fix, small.|
|10|Proof it arrived too broad; SES delivered = server accepted, not inbox/open|ADAPT|Technically correct. Phrase is Sojib-approved hero shipped today. Keep headline, add precise definition under wall/log: "Delivered = receiving server accepted; not inbox placement/open." Do not silently rebrand.|
|11|Competitor pricing table, MCP not moat, price not wedge|ADOPT as planning|Unverified competitor figures in dump, recheck before public use. Internal strategy only.|
|12|Target buyer / who not pursue; no Gmail replacement, no newsletter, no enterprise first|ADOPT|Matches revenue focus. Note mailbox is showcase/retention, not Gmail replacement — already honest.|
|13|Narrative pillars, founder story with disclosure|ADOPT|Already largely live 23 Dec narrative spread.|
|14|Suggested headline "Transactional email your team can actually inspect"|ADAPT|Good sub-headline candidate; replacing today's hero needs Sojib go + 5-sec test.|
|15|Brand colours/typography, hero timeline, 5 visual assets, body 16-18px|ADAPT|Check canonical tokens vs live before change; screenshots real/redacted only. Body size audit needed, dump extraction unverified.|
|16|Phase0 truth fixes, .env tracked, green CI|ADAPT|.env: public Supabase config only, REQUIRED by Lovable build — deleting broke production 21 Dec. Reject removal until build env proven elsewhere + live bundle check. CI workflow blocked GitHub App workflows permission, known.|
|17|Phase1 first-send, webhook retry scheduler, SDK npm, quota warnings 70/85/95|ADOPT|Retry cron wired 21 Dec */5, verify run history. Quota warnings new, good. npm publish needs Sojib account/go.|
|18|Phase2-3 pilots, proof library metrics|ADOPT|Aligns first-payment goal. Outreach batches need named go per batch.|
|19|Phase4 workspaces/projects, Docker, inbound conditional; don't build Gmail mailbox now|ADAPT|Mailbox UI already built (sunk, live, showcase value). Do not expand inbound until receiving proof + paying demand. Workspaces only on evidence.|
|20|Acquisition: 100 prospects, founder-led, communities, SEO tools, directories after pilots|ADAPT|SEO checker/templates live, article1 draft unpublished. No outreach/directory without named go. G2 caution.|
|21|Pricing keep, trial 200 small, test mode/quota clarity|ADAPT|Trial is 200 recipients total, 30-day, no card, verified domain — dump correct. Test-mode sandbox new build, weigh vs pilot effort. Do not raise free cap without abuse/cost check (SES 50k/day shared).|
|22|Unit economics SES $0.16/1k example, Growth margin thin|ADOPT internal|Planning example only, verify actual AWS bill. Airexpay fee rail cost+1.5% adds cost, include.|
|23|90-day scorecard, funnel, weekly review|ADOPT|Targets are proposals, not promises. Primary metric external paid workspaces active 30d — correct.|
|24|Cloudflare no Worker route replay.email|ADAPT|Verify DNS/proxy/hosting before any change; Lovable hosts app. No DNS change on dump alone.|

## Phase 0 issue set (local, GitHub-ready, acceptance criteria)

1. **Docs idempotency + activation truth** — docs.tsx idempotency durable DB 24h, remove in-process; activation Whop/Contra/EPS (+Airexpay when live), remove contact-only/no-checkout. Accept: live /docs matches code, grep in-process=0, tests pass.
2. **Docs mailbox contradiction** — docs.tsx:272 forwarding section: aliases ≠ mailbox, mailbox UI live sending/drafts, receiving not live. Accept: /docs, /inbox, /features, /pricing same story.
3. **Self-host leftover spots** — compare verdict, about, docs region, homepage marquee qualify roadmap/managed SES. Slogan kept + managed qualifier. Accept: grep your server/sending IP only with roadmap qualifier, live check.
4. **Delivered definition** — add under proof wall + docs status: delivered=receiving server accepted, not inbox/open. Accept: visible /, /docs.
5. **Domain onboarding split** — automated SES identity/DNS records vs assisted IAM ARN/DNS publish, exact. Accept: /docs + /developers match Fredeem reality.
6. **Retry scheduler + CI proof** — verify cron run history; CI needs GitHub App workflows permission (Sojib). Accept: run log evidence, CI green or blocker named.
7. **.env guard** — keep public .env, regression test exists; rotation only after build-env proof. Accept: live bundle contains VITE_SUPABASE_URL.
8. **Quota visibility** — usage % + 70/85/95 warnings design. Accept: dashboard shows, no auto-spend.
9. **External pilot pack** — 1-flow pilot process, fallback, measurement table. Accept: ready before outreach, named go per batch.

## Next one thing
Phase0 #1+#2 docs truth fix — smallest, highest trust. Needs Sojib go to deploy.
