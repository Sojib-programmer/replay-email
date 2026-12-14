export type CaseStatus = "live" | "seed-sent" | "onboarding";

export interface CaseStudy {
  slug: string;
  name: string;
  useCase: string;
  status: CaseStatus;
  statusLabel: string;
  domain: string;
  headline: string;
  description: string;
  pain: string;
  solution: string[];
  proof: string[];
  notProven: string[];
  next: string;
}

export const CASE_STUDIES: CaseStudy[] = [
  {
    slug: "kyify",
    name: "Kyify",
    useCase: "Authentication & verification invitations",
    status: "live",
    statusLabel: "Live — pilot Delivered",
    domain: "tx.kyify.com",
    headline: "Kyify sends its first pilot email through Replay",
    description:
      "Strict outsider review, dedicated tx.kyify.com subdomain with DKIM, SPF, DMARC and MAIL FROM, one pilot email Delivered — real numbers, honest limits.",
    pain: "A verification product lives or dies on one email: the invitation link. If it lands in spam or never arrives, the customer cannot start.",
    solution: [
      "Dedicated sending subdomain tx.kyify.com, separate from apex reputation",
      "SES identity eu-north-1, Easy DKIM RSA 2048, custom MAIL FROM",
      "Exact DNS published: DKIM CNAMEs, MAIL FROM MX/SPF, SPF, DMARC p=none, ownership TXT",
      "Send-only IAM scoped to named identities; suppression, rate-limit and idempotency guardrails",
    ],
    proof: [
      "Pilot hello@tx.kyify.com sent 11 Dec 2026 17:58 UTC",
      "Status Delivered — SNS delivery event recorded",
      "3 production emails total at publication",
    ],
    notProven: [
      "Inbox placement or deliverability at volume",
      "Campaign readiness — transactional pilot only",
      "Automated onboarding — pattern proven manually",
    ],
    next: "Small consented transactional pilot, then publish volume numbers.",
  },
  {
    slug: "affilayer",
    name: "AffiLayer",
    useCase: "SaaS activation, approved & guide emails",
    status: "seed-sent",
    statusLabel: "Seed Sent — delivery pending",
    domain: "tx.affilayer.com",
    headline: "AffiLayer moves activation email off a quota bottleneck",
    description:
      "AffiLayer hit Resend free-tier quota at 80% of 100/day. Replay pilot: tx.affilayer.com DKIM verified, domain Verified in-product, one seed email Sent.",
    pain: "Activation and approved emails delayed when a free daily quota fills. Low-value inactive/promo mail competes with signup mail that makes money.",
    solution: [
      "Dedicated tx.affilayer.com SES identity, Easy DKIM, custom MAIL FROM, SNS bounce/complaint/delivery",
      "Exact DNS published in Cloudflare; DKIM success reported 14 Dec 2026",
      "Replay ownership TXT published; tx.affilayer.com Verified in dashboard",
      "Priority order: activation/approved/guide first, defer inactive/promo; no duplicate sends",
    ],
    proof: [
      "DKIM success for tx.affilayer.com",
      "Domain Verified in Replay dashboard",
      "One seed test from hello@tx.affilayer.com — status Sent",
    ],
    notProven: [
      "Delivered status for the seed — not yet shown",
      "Coupon paid activation — redeem returned “not available yet”, plan stayed Free trial",
      "Production stream switch — guide stream routing not yet live",
      "Bounce/complaint rates — no volume yet",
    ],
    next: "Confirm Delivered, fix coupon activation, route one guide stream exclusively, compare 7 days.",
  },
  {
    slug: "resale",
    name: "Resale.bd",
    useCase: "Marketplace account & listing notifications",
    status: "onboarding",
    statusLabel: "Onboarding — DNS published, verifying",
    domain: "tx.resale.bd",
    headline: "Resale.bd migrates transactional email to Replay, proof first",
    description:
      "Resale.bd email migration pilot: tx.resale.bd SES identity created, DKIM/MAIL FROM/SPF/DMARC DNS published, Resend fallback kept until delivered proof.",
    pain: "Marketplace trust depends on account, listing and buyer/seller notifications arriving. Migrating sender without proof risks breaking a working flow.",
    solution: [
      "Dedicated tx.resale.bd SES identity eu-north-1, Easy DKIM, custom MAIL FROM mail.tx.resale.bd",
      "SNS bounce/complaint/delivery to replay-ses-events; send-only IAM expanded to the identity",
      "7 DNS records published: 3 DKIM CNAMEs, MAIL FROM MX/SPF, SPF -all, DMARC p=none",
      "Resend fallback stays until one admin test is Delivered; no bulk, no campaign",
    ],
    proof: [
      "SES identity created, verification pending at creation",
      "All 7 DNS records published successfully",
    ],
    notProven: [
      "SES DKIM/MAIL FROM verified status — not yet re-checked",
      "Replay domain verification and seed send — not yet done",
      "Any production notification migrated",
    ],
    next: "Verify identity + Replay domain, one admin test, Delivered proof, then migrate one stream.",
  },
  {
    slug: "marketplaces",
    name: "Marketplaces.bd",
    useCase: "Operator claim outreach (named batch)",
    status: "onboarding",
    statusLabel: "Onboarding — DNS published, batch not sent",
    domain: "tx.marketplaces.bd",
    headline: "Marketplaces.bd prepares operator claim email on Replay",
    description:
      "Phase 3 Batch 1: 10 marketplace operators, personalised free-claim drafts with opt-out. tx.marketplaces.bd identity + DNS ready; seed proof before any send.",
    pain: "A registry with 103 listings, 6 affiliated claimed and 0 independent claimed needs operator outreach that is personal, honest and deliverable — not a blast.",
    solution: [
      "Dedicated tx.marketplaces.bd SES identity, Easy DKIM, custom MAIL FROM, SNS feedback",
      "7 DNS records published: DKIM CNAMEs, MAIL FROM MX/SPF, SPF -all, DMARC p=none",
      "10-operator named batch, official contact routes checked, two routes flagged for re-confirmation",
      "Drafts: free claim, claimed ≠ verified, no pricing quote, no document request, opt-out honoured",
    ],
    proof: [
      "SES identity created; send-only IAM expanded",
      "All 7 DNS records published successfully",
      "Batch prepared with tracking — state prepared-not-sent",
    ],
    notProven: [
      "Seed Delivered proof — not yet sent",
      "Any operator email sent or replied",
      "Rokomari/PriyoShop contact routes — re-confirm before send",
    ],
    next: "Seed test Delivered, re-confirm two contacts, send named batch, report per-recipient delivery.",
  },
  {
    slug: "cyber",
    name: "Cyber.bd",
    useCase: "Security enquiry & service notifications",
    status: "onboarding",
    statusLabel: "Onboarding — queued, not started",
    domain: "tx.cyber.bd",
    headline: "Cyber.bd connects enquiry email to Replay, proof first",
    description:
      "Cyber.bd onboarding plan: tx.cyber.bd subdomain, enquiry@cyber.bd sender, one admin test, delivered/bounce/log proof, current route as fallback.",
    pain: "Security enquiries are high-trust, low-volume email. A missed or spam-foldered reply loses the client and the credibility.",
    solution: [
      "Planned dedicated tx.cyber.bd SES identity with Easy DKIM and custom MAIL FROM",
      "Exact DNS named before publishing; send-only IAM; SNS bounce/complaint/delivery",
      "API key by secure ferry, never in chat; one admin test only",
      "Fallback current route until Delivered proof; no bulk, no duplicate sends",
    ],
    proof: ["Onboarding scope agreed 14 Dec 2026; queued after Marketplaces identity"],
    notProven: [
      "SES identity — not yet created",
      "DNS, domain verification, seed send — none yet",
      "Any production enquiry email on Replay",
    ],
    next: "Create identity, publish exact DNS, verify, one admin test, publish proof.",
  },
];

export const caseBySlug = (slug: string) => CASE_STUDIES.find((c) => c.slug === slug);
