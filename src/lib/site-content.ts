export const FAQS = [
  {
    q: "Is Replay available today?",
    a: "Yes. Send through the HTTP API or dashboard, use your verified domain, inspect message history, and receive signed webhooks. Replay operates the managed sending service.",
  },
  {
    q: "Is it open source?",
    a: "Yes. The source repository is public under AGPL-3.0. The managed service is available today; the Docker self-host install pack is in the repo (beta).",
  },
  {
    q: "What does self-hosted mean here?",
    a: "Self-hosting means operating the app, database, and mail engine on your own infrastructure. Replay’s Docker self-host pack is in the repo (beta) — you run app, database and mail engine yourself; managed is the supported path today.",
  },
  {
    q: "Does Replay support SMTP?",
    a: "Yes — SMTP submission (STARTTLS 587 / TLS 465, username replay, password = your API key) ships in the self-host Docker pack (beta); the managed smtp.replay.email endpoint is in provisioning. HTTP API, SDKs and MCP are live today.",
  },
  {
    q: "Can I buy a managed plan?",
    a: "Yes. Launch is $9/month for 10,000 emails, Starter is $19/month for 50,000, and Growth is $49/month for 200,000. Sending pauses at your available limit, with no automatic overage charges. Choose a payment option in Billing; your plan starts once payment is confirmed, for one 30-day billing period — or choose a yearly pack for 365 days.",
  },
  {
    q: "Is there a yearly pack?",
    a: "Yes. Launch yearly is $90/year, Starter yearly is $190/year and Growth yearly is $490/year — 2 months free versus paying monthly. One payment covers 365 days at the same monthly quota, resetting each calendar month with the same hard cap and no overage charge. Choose it in Billing after your free trial; the exact total, tax and fees included, is shown before you pay, and invoice or local payment never auto-renews.",
  },
  {
    q: "Is there a free trial?",
    a: "Yes. You get 200 emails over 30 days, with no card required. During the trial you can email up to 25 different people outside your own domains per day. Verify your sending domain first. The trial is limited to one per workspace and domain; rate limits and suppression rules apply.",
  },
  {
    q: "Is self-hosting available today?",
    a: "The source and Docker self-host pack (beta) are public in the repo. There is no self-hosted plan to buy — self-hosting is free, you run it.",
  },
  {
    q: "How do I pay, and are taxes included?",
    a: "Choose card, invoice or local payment in Billing. Managed plan prices are in USD and exclude taxes; VAT or sales tax may apply depending on your country, and the exact total is shown before you pay. The free trial needs no card.",
  },
  {
    q: "Does a paid plan auto-renew, and can I cancel?",
    a: "A monthly plan runs for one 30-day billing period; a yearly pack runs for 365 days. Invoice and local-payment options are renewed manually each period, with no automatic charge; if a card option renews, its terms are shown before you pay. Not renewing simply lets the period end. Your data export and deletion rights are described in the privacy policy and DPA.",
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
    period: "for 30 days",
    points: [
      "200 emails total",
      "No card — verify your domain",
      "API, mailbox, webhooks, full log",
      "One trial per workspace + domain",
      "AGPL source public · Docker pack beta",
    ],
    cta: "Start free trial",
  },
  {
    name: "Launch",
    plan: "launch" as const,
    price: "$9",
    period: "/month",
    points: [
      "10,000 emails/month",
      "Built for South Asia teams",
      "Hard cap — no surprise overage",
      "Card, invoice or local BDT payment",
      "2 mailboxes · 120 sends/minute",
      "API + MCP for AI agents",
      "2 forwarding aliases (concierge pilot)",
    ],
    cta: "Start 30-day free trial",
  },
  {
    name: "Managed Starter",
    plan: "starter" as const,
    price: "$19",
    period: "/month",
    points: [
      "50,000 emails/month",
      "Everything in Launch",
      "Hard cap — no surprise overage",
      "3 mailboxes · 300 sends/minute",
      "Suppressions + bounce handling",
      "5 forwarding aliases (concierge pilot)",
    ],
    cta: "Start 30-day free trial",
  },
  {
    name: "Managed Growth",
    plan: "growth" as const,
    price: "$49",
    period: "/month",
    points: [
      "200,000 emails/month",
      "Everything in Starter",
      "Hard cap — no surprise overage",
      "10 mailboxes · 600 sends/minute",
      "Suppressions + bounce handling",
      "25 forwarding aliases (concierge pilot)",
    ],
    cta: "Start 30-day free trial",
  },
] as const;

export type BlogPost = {
  slug: string;
  title: string;
  seoTitle?: string;
  date: string;
  excerpt: string;
  answer?: string;
  body: string[];
  sections?: {
    heading: string;
    paragraphs: string[];
    bullets?: string[];
    links?: { label: string; href: string }[];
  }[];
  faqs?: { q: string; a: string }[];
  relatedSlugs?: string[];
};

export const POSTS: BlogPost[] = [
  {
    slug: "otp-email-not-received",
    title: "OTP email not received: 7 causes and fixes",
    seoTitle: "OTP Email Not Received? 7 Causes and Fixes — Replay",
    date: "2026-12-29",
    excerpt:
      "Your OTP email is not arriving? Check these 7 causes in order — spam, SPF/DKIM/DMARC, suppression, sandbox, queue delay — and fix the real one fast.",
    answer:
      "Short answer: check spam first, then SPF/DKIM/DMARC alignment, suppression, provider production access and quota, your queue timestamps, the exact From domain, and code expiry. A Delivered status means the receiving mail server accepted the message; it does not prove inbox placement.",
    body: [
      "A user taps “send code”, waits, and nothing arrives. They tap again. Now two codes are in flight, the first one lands late, and they type the expired one. OTP email is time-critical: a late code is a failed login, not just a slow email.",
      "Do not guess. Work through these seven causes in order; most OTP failures are one of them, and each has a concrete check. Start with your sending domain’s authentication, then read the delivery log before changing code.",
    ],
    sections: [
      {
        heading: "1. It arrived — in spam or promotions",
        paragraphs: [
          "The fastest check is also the most skipped. Ask the user, or test yourself, to search the spam folder for your app name, not just look at the inbox. Short messages with a code, a link and little text can look like phishing to filters, especially from a new domain.",
          "Send OTP from a dedicated subdomain such as auth.yourdomain.com so login mail builds its own reputation. Keep the subject plain, such as “Your sign-in code”, put the code in the body as text rather than only inside an image or button, and add one honest line: “If you did not request this, ignore this email.”",
        ],
        links: [{ label: "Read the wider spam-fix guide", href: "/blog/emails-going-to-spam-fix" }],
      },
      {
        heading: "2. SPF, DKIM or DMARC is broken or misaligned",
        paragraphs: [
          "Receivers check three things: SPF asks whether the server is allowed to send for the domain, DKIM checks whether the message is signed, and DMARC checks whether those identities align with the visible From domain. One missing DNS record, a DKIM selector from an old provider, or a mismatched From domain is enough for a receiver to folder or reject the code.",
          "Fix every red authentication result before anything else. Publish exactly one SPF record, confirm the DKIM selector your current sender signs with exists in DNS, and start DMARC at p=none to collect reports before tightening it.",
        ],
        links: [
          { label: "Run the free email-auth checker", href: "/tools/email-auth-checker" },
          { label: "Read the email deliverability guide", href: "/guides/email-deliverability" },
        ],
      },
      {
        heading: "3. The address is on a suppression list",
        paragraphs: [
          "If that mailbox hard-bounced once — a typo at signup, an invalid address or a spam complaint — many providers suppress it and stop later mail, including OTPs. Your app may think it sent while the sending service correctly refused to try again.",
          "Check the delivery log and webhook events for that exact address before resending. Correct typos with the user and remove a suppression only when you know the address is valid now. Never bulk-remove suppressions to “fix” delivery; that trades one login for your domain’s reputation.",
        ],
      },
      {
        heading: "4. Your provider is still in sandbox mode or out of quota",
        paragraphs: [
          "Several email providers start new accounts with limits: mail may reach only verified test addresses, daily volume may be capped, or production access may need approval. Everything can work in your tests while real users receive nothing.",
          "Confirm production access is granted, compare the account quota with real signup volume, and send a test code to an address outside your own domain before launch. Also check plan, trial and rate-limit errors in the log instead of treating every failure as a spam problem.",
        ],
        links: [
          {
            label: "See how authentication email works with Replay",
            href: "/use-cases/auth-and-otp",
          },
        ],
      },
      {
        heading: "5. The code is stuck in your own queue",
        paragraphs: [
          "Sometimes email is fine and the delay is yours: a background job that runs every minute, a retry loop with long backoff, or an API call that waits on slow work before sending. The user sees “not received”; the message simply had not left yet.",
          "Send OTP on the fast path: accept the request, store the message, hand it to the sender immediately and process slow work afterwards. Log requested, handed-over and provider-event timestamps so you can prove which side delayed. Retry temporary failures with short backoff; never retry a hard bounce as if it were temporary.",
        ],
      },
      {
        heading: "6. The From address does not match the verified domain",
        paragraphs: [
          "Sending from support@yourapp.com while only mail.yourapp.com is verified, or from a free-mail address your app does not own, can fail alignment even when SPF and DKIM look green for the wrong domain. Reply-To does not fix a mismatched From identity.",
          "Verify the exact domain or subdomain in the From address. Keep From, DKIM signing domain and Return-Path aligned, and use a recognisable sender name — your product name, not “noreply” alone.",
        ],
      },
      {
        heading: "7. The email arrived, but the code had already expired",
        paragraphs: [
          "A five-minute code plus receiver throttling, greylisting or a retry can produce a correct code that no longer works. Users then request a second code, both arrive together, and they enter the wrong one.",
          "Match expiry to real delivery behaviour. Ten minutes is a common, still-cautious window for many products; accept only the newest code, state the expiry in the email itself, and rate-limit resends instead of blocking them completely.",
        ],
        links: [{ label: "Use the free OTP email template", href: "/tools/email-templates#otp" }],
      },
      {
        heading: "A 10-minute OTP delivery check",
        paragraphs: ["Run the checks in this order and record what each one proves:"],
        bullets: [
          "Send a test code to Gmail and Outlook addresses you control; search spam as well as inbox.",
          "Run the sending domain through the email-auth checker and fix red results first.",
          "Read the delivery log for one failing user: accepted, bounced, suppressed, rate-limited, or never handed over?",
          "Confirm production access, quota and trial limits with the sending account.",
          "Compare requested-versus-sent timestamps for queue delay.",
          "Confirm the From domain is the exact verified and aligned domain.",
          "Confirm code expiry survives a delayed email and only the newest code works.",
        ],
        links: [{ label: "Check SPF, DKIM and DMARC now", href: "/tools/email-auth-checker" }],
      },
      {
        heading: "Where Replay fits — honestly",
        paragraphs: [
          "Replay is managed transactional email in controlled early access: verified sending domain, HTTP API and MCP sending, a stored message log and signed webhooks, so an OTP failure is something you can inspect instead of guess at. Delivered means the receiving mail server accepted the message; it does not prove inbox placement or that the recipient opened it.",
          "Replay does not claim a delivery-time guarantee or an inbox-placement rate. OTP latency percentiles and inbox placement are not measured yet, and any universal promise would ignore receiver throttling and greylisting.",
          "Pricing is plain: a free trial of 200 recipients over 30 days, no card and a verified domain required, with up to 25 different recipients outside your own domains per day during the trial. Launch is $9/month for 10,000 emails, Managed Starter is $19/month for 50,000, and Managed Growth is $49/month for 200,000. Yearly packs are $90, $190 and $490. Sending pauses at the hard cap with no surprise overage charge, and every send on every plan carries a linked “Powered by Replay” footer.",
        ],
        links: [
          { label: "See Replay pricing", href: "/pricing" },
          { label: "Start with the free checker", href: "/tools/email-auth-checker" },
        ],
      },
    ],
    faqs: [
      {
        q: "Why is my OTP email not received?",
        a: "The common causes are spam-folder placement, broken SPF/DKIM/DMARC alignment, a suppressed recipient address, provider sandbox or quota limits, a slow sending queue, a mismatched From domain, or the code expiring before a delayed email arrives. Check them in that order.",
      },
      {
        q: "How long should an OTP email take to arrive?",
        a: "There is no universal guarantee because receiver throttling and greylisting can delay any sender. Design for delay: keep the code valid long enough, accept only the newest code, allow rate-limited resend, and log every send so you can see where it stopped.",
      },
      {
        q: "How do I check if my domain can send OTP email?",
        a: "Run your sending domain through a free SPF, DKIM and DMARC checker, send a test code to Gmail and Outlook addresses you control, and read the delivery log and bounce reason before changing anything else.",
      },
    ],
    relatedSlugs: [
      "emails-going-to-spam-fix",
      "spf-dkim-dmarc-setup-guide",
      "email-queue-retries-and-backoff",
    ],
  },
  {
    slug: "why-self-hosted-email",
    title: "Why self-hosted transactional email",
    date: "2026-12-10",
    excerpt: "Control over IP reputation, data and cost is why Replay is infrastructure you own.",
    body: [
      "Transactional email sits on the critical path of signups, receipts and password resets. When a hosted provider owns the sending IP, the logs and the pricing, your product inherits their limits.",
      "Replay is built toward that ownership path: managed sending is live today, and the Docker self-host pack (app, database and a mail engine such as Postal on your server) is in the repo (beta); the AGPL source repository is public.",
      "Suppressions are live; SMTP submission ships in the self-host pack (beta) and saved templates are roadmap. Starter templates load into Compose and copy-ready HTML is in Tools today.",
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
];
