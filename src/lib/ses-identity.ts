/** SES identity automation rules. Pure; I/O in ses-identity.server.ts.
 * Sending unlocks only when ownership + DKIM + MAIL FROM are all verified.
 * When automation is off, none of this gates sending (legacy behaviour). */
export type DnsRecord = {
  type: "TXT" | "CNAME" | "MX";
  name: string;
  value: string;
  priority?: number;
  purpose: string;
};

export const domainRe = /^(?=.{1,253}$)([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}$/;

export function normalizeDomain(d: string) {
  const v = d.trim().toLowerCase().replace(/\.$/, "");
  return domainRe.test(v) ? v : null;
}

/** Exact DNS set a customer publishes for one sending domain. */
export function dnsRecordsFor(
  domain: string,
  ownershipToken: string,
  dkimTokens: string[] = [],
  region = "eu-north-1",
): DnsRecord[] {
  const records: DnsRecord[] = [
    {
      type: "TXT",
      name: `_replay.${domain}`,
      value: `replay-verify=${ownershipToken}`,
      purpose: "ownership",
    },
    { type: "TXT", name: domain, value: "v=spf1 include:amazonses.com -all", purpose: "spf" },
    { type: "TXT", name: `_dmarc.${domain}`, value: "v=DMARC1; p=none;", purpose: "dmarc" },
    {
      type: "MX",
      name: `mail.${domain}`,
      value: `feedback-smtp.${region}.amazonses.com`,
      priority: 10,
      purpose: "mail-from",
    },
    {
      type: "TXT",
      name: `mail.${domain}`,
      value: "v=spf1 include:amazonses.com ~all",
      purpose: "mail-from-spf",
    },
  ];
  for (const t of dkimTokens)
    records.push({
      type: "CNAME",
      name: `${t}._domainkey.${domain}`,
      value: `${t}.dkim.amazonses.com`,
      purpose: "dkim",
    });
  return records;
}

export type IdentityState = { ownership: boolean; dkim: boolean; mailFrom: boolean };

export const sendingUnlocked = (s: IdentityState) => s.ownership && s.dkim && s.mailFrom;

export function missingStep(s: IdentityState) {
  return !s.ownership ? "ownership" : !s.dkim ? "dkim" : !s.mailFrom ? "mail-from" : null;
}

export function createIdentityPayload(domain: string) {
  return {
    EmailIdentity: domain,
    DkimSigningAttributes: { NextSigningKeyLength: "RSA_2048_BIT" },
  };
}

export function mailFromPayload(domain: string) {
  return { MailFromDomain: `mail.${domain}`, BehaviorOnMxFailure: "USE_DEFAULT_VALUE" };
}

export function feedbackPayload(topicArn: string) {
  return {
    BounceTopicArn: topicArn,
    ComplaintTopicArn: topicArn,
    DeliveryTopicArn: topicArn,
    IncludeOriginalHeaders: false,
  };
}

/** Parsed SES GetEmailIdentity / CreateEmailIdentity response. */
export type SesIdentityStatus = {
  exists: boolean;
  verifiedForSending: boolean;
  dkimStatus: string | null;
  dkimTokens: string[];
  mailFromDomain: string | null;
  mailFromStatus: string | null;
};

type SesIdentityJson = {
  VerifiedForSendingStatus?: boolean;
  DkimAttributes?: { Status?: string; Tokens?: string[] };
  MailFromAttributes?: { MailFromDomain?: string; MailFromDomainStatus?: string };
};

export function parseIdentityStatus(json: unknown): SesIdentityStatus {
  const j = (json ?? {}) as SesIdentityJson;
  return {
    exists: true,
    verifiedForSending: j.VerifiedForSendingStatus === true,
    dkimStatus: j.DkimAttributes?.Status ?? null,
    dkimTokens: Array.isArray(j.DkimAttributes?.Tokens) ? j.DkimAttributes.Tokens : [],
    mailFromDomain: j.MailFromAttributes?.MailFromDomain ?? null,
    mailFromStatus: j.MailFromAttributes?.MailFromDomainStatus ?? null,
  };
}

/** DKIM + MAIL FROM must both report SUCCESS; anything else stays locked. */
export function identityState(ownership: boolean, status: SesIdentityStatus): IdentityState {
  return {
    ownership,
    dkim: status.dkimStatus === "SUCCESS",
    mailFrom: status.mailFromStatus === "SUCCESS",
  };
}
