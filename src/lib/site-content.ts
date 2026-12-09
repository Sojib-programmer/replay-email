export const FAQS = [
  {
    q: "Is Replay.email available today?",
    a: "The HTTP API, API keys, verified domains, signed webhooks and email log are implemented in this early-access build. Delivery through a self-hosted Postal server is being connected; until that is live, accepted mail is stored and reported as queued. Planned features are labelled Planned across this site.",
  },
  {
    q: "Is it open source?",
    a: "An open-source release is planned. The repository is private during early access, so the GitHub link will not open publicly yet.",
  },
  {
    q: "What does self-hosted mean here?",
    a: "You run the sending stack on infrastructure you control: the Replay app, its database, and a mail engine such as Postal on a server with a public IP, outbound port 25 and reverse DNS. You own the IP reputation and the data.",
  },
  {
    q: "Does Replay support SMTP?",
    a: "SMTP submission is planned. Today the implemented interface is the HTTP API documented on the Documentation page.",
  },
  {
    q: "Can I buy a managed plan?",
    a: "No. Managed Starter and Managed Growth are proposed, planned plans and are not purchasable. Use Get early access instead of checkout.",
  },
  {
    q: "What does Community Self-hosted cost?",
    a: "The proposed software price is $0. You provide and pay for your own infrastructure: server, IP, DNS and any relay you choose.",
  },
  {
    q: "How are API keys stored?",
    a: "Keys are shown once at creation and stored only as a hash. Webhook deliveries are signed with HMAC-SHA256 so your endpoint can verify the sender.",
  },
] as const;

export const PLANS = [
  {
    name: "Community Self-hosted",
    price: "$0",
    period: "software price",
    planned: true,
    points: [
      "Run Replay on your own infrastructure",
      "HTTP API, domains, webhooks, email log",
      "You provide server, IP and DNS",
      "Community support (planned)",
    ],
    cta: "Join early access",
  },
  {
    name: "Managed Starter",
    price: "$19",
    period: "/month, proposed",
    planned: true,
    points: [
      "Hosted Replay workspace (planned)",
      "Managed sending infrastructure (planned)",
      "Templates and suppressions (planned)",
      "Not purchasable yet",
    ],
    cta: "Join early access",
  },
  {
    name: "Managed Growth",
    price: "$49",
    period: "/month, proposed",
    planned: true,
    points: [
      "Everything in Starter (planned)",
      "Team members and roles (planned)",
      "Higher sending limits (planned)",
      "Not purchasable yet",
    ],
    cta: "Join early access",
  },
  {
    name: "Business",
    price: "Custom",
    period: "planned",
    planned: true,
    points: [
      "Dedicated infrastructure options (planned)",
      "Custom limits and support (planned)",
      "Security review support (planned)",
      "Not purchasable yet",
    ],
    cta: "Join early access",
  },
] as const;

export const POSTS = [
  {
    slug: "why-self-hosted-email",
    title: "Why self-hosted transactional email",
    date: "2026-12-10",
    excerpt:
      "Control over IP reputation, data and cost is why Replay.email is being built as infrastructure you own.",
    body: [
      "Transactional email sits on the critical path of signups, receipts and password resets. When a hosted provider owns the sending IP, the logs and the pricing, your product inherits their limits.",
      "Replay.email is being built the other way: an HTTP API and dashboard you can run yourself, with a mail engine such as Postal on a server you control. The API, API keys, verified domains, signed webhooks and email log are implemented in the current early-access build.",
      "SMTP submission, templates, suppressions and the public open-source release are planned, and are labelled that way until they ship.",
    ],
  },
  {
    slug: "message-replay-and-recovery",
    title: "Message replay and recovery, explained",
    date: "2026-12-10",
    excerpt:
      "Every accepted message is stored with its payload and status, so a failed send can be inspected and replayed instead of lost.",
    body: [
      "Most email failures are discovered after the fact: a webhook missed, a domain misconfigured, a delivery engine down. If the original payload is gone, the message is gone.",
      "Replay stores each accepted email with sender, recipients, subject, body and status. The dashboard shows that log today; one-click retry and replay actions are planned on the message detail view.",
      "That record is also the audit trail: what was accepted, when, and what state it reached.",
    ],
  },
] as const;
