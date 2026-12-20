/** Pure parsing/grading for the free SPF/DKIM/DMARC checker.
 * Lookups run in the visitor's browser via DNS-over-HTTPS, so there is
 * no server endpoint to abuse and no domain ever reaches our backend. */

export type CheckStatus = "pass" | "warn" | "fail" | "unknown";
export interface CheckResult {
  status: CheckStatus;
  headline: string;
  detail: string;
  record?: string;
}

/** Accept "example.com", "https://example.com/x", "user@example.com". */
export function normalizeDomain(input: string): string | null {
  let d = input.trim().toLowerCase();
  if (!d) return null;
  if (d.includes("@")) d = d.split("@").pop() ?? "";
  d = d.replace(/^[a-z][a-z0-9+.-]*:\/\//, "").split(/[/?#]/)[0] ?? "";
  d = d.replace(/:\d+$/, "").replace(/\.$/, "");
  if (!/^(?=.{4,253}$)([a-z0-9-]+\.)+[a-z]{2,}$/.test(d)) return null;
  if (d.split(".").some((p) => p.startsWith("-") || p.endsWith("-"))) return null;
  return d;
}

const unquote = (s: string) => s.replace(/"\s*"/g, "").replace(/^"|"$/g, "").trim();

export function gradeSpf(txtRecords: string[]): CheckResult {
  const spf = txtRecords.map(unquote).filter((r) => /^v=spf1(\s|$)/i.test(r));
  if (spf.length === 0)
    return { status: "fail", headline: "No SPF record", detail: "Receivers cannot tell which servers may send for this domain. Add one TXT record starting with v=spf1." };
  if (spf.length > 1)
    return { status: "fail", headline: `${spf.length} SPF records — that breaks SPF`, detail: "A domain may publish exactly one SPF record. Merge them into one.", record: spf[0] ?? "" };
  const rec = spf[0] ?? "";
  const lookups = (rec.match(/\b(include:|a[:\s]|mx[:\s]|exists:|redirect=)/g) ?? []).length;
  if (lookups > 10)
    return { status: "fail", headline: "SPF over the 10-lookup limit", detail: `This record needs about ${lookups} DNS lookups; receivers stop at 10 and SPF fails. Remove unused senders.`, record: rec };
  if (/\s\+all\b/.test(rec))
    return { status: "fail", headline: "SPF allows anyone (+all)", detail: "This says every server on the internet may send as you. End the record with -all or ~all instead.", record: rec };
  if (/\s\?all\b/.test(rec) || !/\s[-~]all\b/.test(rec))
    return { status: "warn", headline: "SPF found, but weak ending", detail: "End the record with -all (strict) once every real sender is listed, so spoofed mail fails.", record: rec };
  return { status: "pass", headline: "SPF looks good", detail: "One record, within the lookup limit, with a strict ending.", record: rec };
}

export function gradeDmarc(txtRecords: string[]): CheckResult {
  const rec = txtRecords.map(unquote).find((r) => /^v=dmarc1(\s|;|$)/i.test(r));
  if (!rec)
    return { status: "fail", headline: "No DMARC record", detail: "Without DMARC at _dmarc, receivers have no policy for spoofed mail and you get no reports. Start with v=DMARC1; p=none; and a reporting address." };
  const p = /;\s*p=(\w+)/i.exec(rec)?.[1]?.toLowerCase() ?? "none";
  if (p === "none")
    return { status: "warn", headline: "DMARC is monitor-only (p=none)", detail: "Good first step. After reports show every real sender passing, move to p=quarantine, then p=reject.", record: rec };
  if (p === "quarantine" || p === "reject")
    return { status: "pass", headline: `DMARC enforcing (p=${p})`, detail: "Receivers are told to act on mail that fails alignment. Keep watching the reports.", record: rec };
  return { status: "warn", headline: "DMARC record found, policy unclear", detail: "Check the p= tag — it should be none, quarantine or reject.", record: rec };
}

/** DKIM needs a selector, which only the sender knows. We probe the
 * selectors common providers use and say honestly what that proves. */
export const COMMON_DKIM_SELECTORS = ["google", "selector1", "selector2", "default", "mail", "dkim", "s1", "s2", "k1", "resend", "amazonses"] as const;

export function gradeDkim(found: { selector: string; record: string }[]): CheckResult {
  const real = found.filter((f) => /v=dkim1|p=[a-z0-9+/=]{20,}|^CNAME/i.test(f.record));
  if (real.length === 0)
    return { status: "unknown", headline: "No DKIM key under common selectors", detail: "DKIM keys live under a selector name only your sender chooses, so this probe cannot prove DKIM is missing. Check the selector in your sending provider, or send yourself a test and read its Authentication-Results header." };
  const f = real[0] ?? { selector: "", record: "" };
  if (/p=\s*(;|$)/.test(f.record))
    return { status: "fail", headline: `DKIM key revoked (selector ${f.selector})`, detail: "The public key is empty, which tells receivers the key is revoked. Publish a fresh key.", record: f.record };
  return { status: "pass", headline: `DKIM key found (selector ${f.selector})`, detail: "A public DKIM key is published. Signing still has to be switched on at your sender.", record: f.record };
}

export function gradeMx(mxRecords: string[]): CheckResult {
  if (mxRecords.length === 0)
    return { status: "warn", headline: "No MX records", detail: "This domain cannot receive mail. That is fine for a send-only subdomain; a main domain usually needs MX." };
  return { status: "pass", headline: `${mxRecords.length} MX record${mxRecords.length > 1 ? "s" : ""}`, detail: "Mail for this domain has somewhere to land.", record: mxRecords.join(" · ") };
}
