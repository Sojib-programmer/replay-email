export const FAQS = [
  {
    q: "Is Replay available today?",
    a: "Replay gives you the HTTP API, API keys, verified domains, signed webhooks and a full email log — managed by Replay today (the AGPL source repo is public; the Docker self-host pack is on the roadmap).",
  },
  {
    q: "Is it open source?",
    a: "Replay is built for self-hosting; the source repository is public under AGPL-3.0; the Docker install pack is on the roadmap. Managed Replay is live today — contact us for self-hosting access.",
  },
  {
    q: "What does self-hosted mean here?",
    a: "Roadmap only, not available yet: running the Replay app, its database, and a mail engine such as Postal on infrastructure you control. The Docker install pack is not released yet; the AGPL source repository is public; managed Replay is live today.",
  },
  {
    q: "Does Replay support SMTP?",
    a: "Not yet. Sending is HTTP API (plus SDK, CLI and MCP) today; SMTP submission is on the roadmap.",
  },
  {
    q: "Can I buy a managed plan?",
    a: "Launch is $9/month with 10,000 emails/month included (built for South Asia startups), Managed Starter is $19/month with 50,000, and Managed Growth is $49/month with 200,000. All plans are a monthly hard cap: sending pauses at the limit, with no overage charge. Pay via Whop or Contra in USD, or EPS in BDT (Bangladesh card, bKash, Nagad) from Billing; your plan activates after verified payment.",
  },
  {
    q: "Is there a free trial?",
    a: "Yes — start a 30-day free trial with 200 emails total maximum per customer. No card required. A verified sending domain is required, and the trial is limited to one per workspace and domain, with suppression and rate-limit abuse controls.",
  },
  {
    q: "Is self-hosting available today?",
    a: "No. The Docker install pack is on the roadmap; the AGPL source repository is public, so there is no self-hosted plan to buy or download today. Managed Replay is live: free trial, then $9, $19 or $49/month.",
  },
  {
    q: "How do I pay, and are taxes included?",
    a: "No card is charged on Replay itself: payment happens on Whop, Contra or EPS, and activation follows verified payment. Managed plan prices are in USD and exclude taxes; VAT or sales tax may apply depending on your country and will be shown before any payment is taken. The free trial needs no card.",
  },
  {
    q: "Can I cancel anytime?",
    a: "Yes. Cancel anytime; a paid managed plan stays active until the end of the current billing period and does not renew after that. Your data export and deletion rights are described in the privacy policy and DPA.",
  },
  {
    q: "How are API keys stored?",
    a: "Keys are shown once at creation and stored only as a hash. Webhook deliveries are signed with HMAC-SHA256 so your endpoint can verify the sender.",
  },
] as const;

export const PLANS = [
  {
    name: "Free trial",
    price: "$0",
    period: "30 days, managed",

    points: [
      "200 emails total maximum per customer",
      "No card, verified domain required",
      "One trial per workspace/domain",
      "HTTP API, mailbox, domains, webhooks, email log",
      "Open source AGPL repo public; Docker self-host pack roadmap",
    ],
    cta: "Start free trial",
  },
  {
    name: "Launch",
    plan: "launch" as const,
    price: "$9",
    period: "/month",
    points: [
      "10,000 emails/month included",
      "Built for South Asia startups — Bangladesh, India, Pakistan, Nepal, Sri Lanka",
      "Monthly hard cap — no overage charge",
      "Pay in BDT via EPS (৳1,098, labelled ৳122/$ assumption) or USD via Whop",
      "HTTP API, mailbox (2), domains, signed webhooks, email log",
      "MCP server for AI agents (send, list, inspect)",
      "Inbound forwarding: 2 aliases to verified Gmail (paid, managed onboarding)",
    ],
    cta: "Start 30-day free trial",
  },
  {
    name: "Managed Starter",
    plan: "starter" as const,
    price: "$19",
    period: "/month",

    points: [
      "50,000 emails/month included",
      "Monthly hard cap — no overage charge",
      "30-day free trial — 200 emails total maximum per customer, no card, verified domain required, one per workspace/domain",
      "Hosted Replay workspace",
      "Managed sending infrastructure",
      "Suppressions and bounce handling",
      "Verified domains and signed webhooks",
      "MCP server for AI agents (send, list, inspect)",
      "Inbound forwarding: 5 aliases to verified Gmail (paid, managed onboarding)",
    ],
    cta: "Start 30-day free trial",
  },
  {
    name: "Managed Growth",
    plan: "growth" as const,
    price: "$49",
    period: "/month",

    points: [
      "200,000 emails/month included",
      "Monthly hard cap — no overage charge",
      "30-day free trial — 200 emails total maximum per customer, no card, verified domain required, one per workspace/domain",
      "Everything in Starter",
      "Higher volume and limits",
      "Suppressions and bounce handling",
      "Inbound forwarding: 25 aliases to verified Gmail (paid, managed onboarding)",
    ],
    cta: "Start 30-day free trial",
  },
] as const;

export const POSTS = [
  {
    slug: "why-self-hosted-email",
    title: "Why self-hosted transactional email",
    date: "2026-12-10",
    excerpt: "Control over IP reputation, data and cost is why Replay is infrastructure you own.",
    body: [
      "Transactional email sits on the critical path of signups, receipts and password resets. When a hosted provider owns the sending IP, the logs and the pricing, your product inherits their limits.",
      "Replay is built toward that ownership path: managed sending is live today, while the Docker self-host pack (app, database and a mail engine such as Postal on your server) is on the roadmap; the AGPL source repository is public.",
      "Suppressions are live; SMTP submission and templates are roadmap, not live yet.",
    ],
  },
  {
    slug: "message-replay-and-recovery",
    title: "Message replay and recovery, explained",
    date: "2026-12-10",
    excerpt:
      "Every accepted message is stored with its payload and status, so a failed send can be inspected instead of lost; one-click replay action is roadmap.",
    body: [
      "Most email failures are discovered after the fact: a webhook missed, a domain misconfigured, a delivery engine down. If the original payload is gone, the message is gone.",
      "Replay stores each accepted email with sender, recipients, subject, body and status, with message detail in the dashboard; one-click replay action is on the roadmap, not live yet.",
      "That record is also the audit trail: what was accepted, when, and what state it reached.",
    ],
  },
  {
    slug: "emails-going-to-spam-fix",
    title: "Emails going to spam? How to fix deliverability",
    date: "2026-12-10",
    excerpt:
      "Why transactional emails land in spam and the checks that fix it: authentication, reputation, content and list hygiene.",
    body: [
      "Spam placement is usually authentication or reputation, not one magic word. Check SPF, DKIM and DMARC alignment first, then reverse DNS and the sending IP's history.",
      "Keep transactional mail on its own subdomain, honor bounces and complaints with suppressions, and watch the email log for failure patterns.",
      "Replay keeps the full message record so you can inspect and fix instead of guessing.",
    ],
  },
  {
    slug: "spf-dkim-dmarc-setup-guide",
    title: "SPF, DKIM and DMARC setup guide",
    date: "2026-12-10",
    excerpt:
      "Set up SPF, DKIM and DMARC for your sending domain step by step, with alignment checks.",
    body: [
      "SPF lists servers allowed to send for your domain — publish one valid record. DKIM signs each message with a key whose public half lives in DNS. DMARC tells receivers what to do when alignment fails.",
      "Start DMARC in monitoring mode, read reports, fix legitimate senders, then strengthen the policy.",
      "Verify your domain in Replay and keep records aligned with the managed sending engine (Amazon SES today).",
    ],
  },
  {
    slug: "transactional-email-api-guide",
    title: "Transactional email API guide for developers",
    date: "2026-12-10",
    excerpt:
      "How a transactional email API works: keys, verified domains, webhooks, logs and replay.",
    body: [
      "A transactional API accepts a message over HTTPS, validates the sender domain, stores and queues it, delivers through a mail engine, and reports status by webhook.",
      "Use per-environment API keys, idempotent sends where possible, and signed webhooks to update your product state.",
      "Replay documents the full flow in its API reference.",
    ],
  },
  {
    slug: "self-hosted-email-vs-resend-sendgrid",
    title: "Self-hosted email vs Resend and SendGrid: cost and control",
    date: "2026-12-10",
    excerpt:
      "Compare self-hosted transactional email with hosted APIs on cost, IP reputation, data and control.",
    body: [
      "Hosted APIs are fast to start and bill per message on shared infrastructure. Self-hosting trades server operations for your own IP reputation, data and flat infrastructure cost.",
      "The right choice depends on volume, compliance and how much of the stack your team wants to own.",
      "Managed Replay is live today ($9/$19/$49 per month after a free trial); a public self-host release is on the roadmap and not available yet, so do not plan a deployment around it today.",
    ],
  },
  {
    slug: "bounce-handling-guide",
    title: "Email bounce handling: hard, soft and complaints",
    date: "2026-12-10",
    excerpt: "Handle hard bounces, soft bounces and spam complaints to protect sender reputation.",
    body: [
      "Hard bounces mean the address is invalid — suppress immediately. Soft bounces are temporary; retry with backoff and suppress repeat failures.",
      "Complaints signal unwanted mail: suppress and review consent sources.",
      "Track every status in the Replay log and act on webhook events automatically.",
    ],
  },
  {
    slug: "email-deliverability-checklist",
    title: "Email deliverability checklist",
    date: "2026-12-10",
    excerpt:
      "A practical deliverability checklist: DNS, IP, content, lists, monitoring and recovery.",
    body: [
      "Authenticate with SPF, DKIM and DMARC; set reverse DNS; warm new IPs with real, consented mail gradually — never artificial engagement.",
      "Keep lists clean, suppress bounces and complaints, and monitor provider feedback.",
      "Store every message so failures can be inspected and replayed with Replay.",
    ],
  },
  {
    slug: "webhook-signing-and-idempotency",
    title: "Webhook signing and idempotency for email events",
    date: "2026-12-10",
    excerpt:
      "Verify signed email webhooks, handle retries safely and make event processing idempotent.",
    body: [
      "Email webhooks drive product state: delivered, bounced, complained. Because anyone can POST to a public endpoint, every Replay webhook is signed with HMAC-SHA256 — verify the signature against the raw request body before trusting an event.",
      "Delivery is at-least-once, so handlers must be idempotent: store the event ID, ignore duplicates, and make state transitions safe to repeat. Return a fast 2xx and process heavy work in a queue.",
      "Pair signed webhooks with the Replay email log: when an event looks wrong, inspect the stored message, fix the cause instead of guessing.",
    ],
  },
  {
    slug: "email-queue-retries-and-backoff",
    title: "Email queues, retries and backoff explained",
    date: "2026-12-10",
    excerpt:
      "How sending queues, retry schedules and exponential backoff keep transactional email reliable.",
    body: [
      "A queue separates accepting a message from delivering it. Your API call returns fast with the message stored, while workers hand mail to the delivery engine at a controlled rate that respects receiver limits.",
      "Temporary failures — greylisting, throttling, a receiver outage — should retry with exponential backoff and jitter, while hard bounces stop immediately and land on the suppression list.",
      "Replay stores every accepted message with its status, so queued, sent and failed mail stays observable and recoverable from one log.",
    ],
  },
] as const;
