import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { CheckCircle2, HelpCircle, ShieldAlert, TriangleAlert } from "lucide-react";
import { CtaBand, PageHero, PublicPage } from "@/components/public-layout";
import { breadcrumbSchema, jsonLd, seo } from "@/lib/seo";
import {
  COMMON_DKIM_SELECTORS,
  gradeDkim,
  gradeDmarc,
  gradeMx,
  gradeSpf,
  normalizeDomain,
  type CheckResult,
} from "@/lib/dns-check";

const PATH = "/tools/email-auth-checker";
const TITLE = "Free SPF, DKIM and DMARC checker — Replay";
const DESC =
  "Check any domain's SPF, DKIM, DMARC and MX records in seconds. Free, no sign-up, plain-words results with the exact fix for each problem.";

const FAQS: [string, string][] = [
  ["Is this checker free?", "Yes. No sign-up, no card. Lookups run from your browser against public DNS, so the domain you check is never sent to our servers."],
  ["Why does DKIM say unknown?", "DKIM keys hide under a selector name only your sending provider chooses. We probe the common selectors; if none answer, DKIM may still exist under a custom selector."],
  ["My mail goes to spam. Where do I start?", "Fix SPF and DMARC first, make sure DKIM signing is on, then read our guide on emails going to spam. Authentication is the baseline receivers check before content."],
];

export const Route = createFileRoute("/tools/email-auth-checker")({
  head: () => {
    const base = seo(PATH, TITLE, DESC);
    return {
      ...base,
      scripts: [
        jsonLd(breadcrumbSchema([{ name: "Home", path: "/" }, { name: "SPF DKIM DMARC checker", path: PATH }])),
        jsonLd({
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: FAQS.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })),
        }),
      ],
    };
  },
  component: Page,
});

async function doh(name: string, type: "TXT" | "MX" | "CNAME"): Promise<string[]> {
  const res = await fetch(
    `https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(name)}&type=${type}`,
    { headers: { accept: "application/dns-json" } },
  );
  if (!res.ok) throw new Error("DNS lookup failed");
  const json = (await res.json()) as { Answer?: { type: number; data: string }[] };
  const want = type === "TXT" ? 16 : type === "MX" ? 15 : 5;
  return (json.Answer ?? []).filter((a) => a.type === want).map((a) => a.data);
}

const ICON = {
  pass: <CheckCircle2 className="size-5 text-success" aria-hidden />,
  warn: <TriangleAlert className="size-5 text-warning" aria-hidden />,
  fail: <ShieldAlert className="size-5 text-destructive" aria-hidden />,
  unknown: <HelpCircle className="size-5 text-muted-foreground" aria-hidden />,
} as const;

function Page() {
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [checked, setChecked] = useState<string | null>(null);
  const [results, setResults] = useState<{ label: string; r: CheckResult }[] | null>(null);

  async function run(e: React.FormEvent) {
    e.preventDefault();
    const domain = normalizeDomain(input);
    if (!domain) {
      setError("Enter a domain like example.com");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const [txt, dmarcTxt, mx, dkimHits] = await Promise.all([
        doh(domain, "TXT"),
        doh(`_dmarc.${domain}`, "TXT"),
        doh(domain, "MX"),
        Promise.all(
          COMMON_DKIM_SELECTORS.map(async (selector) => {
            const [records, cnames] = await Promise.all([
              doh(`${selector}._domainkey.${domain}`, "TXT").catch(() => [] as string[]),
              doh(`${selector}._domainkey.${domain}`, "CNAME").catch(() => [] as string[]),
            ]);
            const record = records[0] ?? (cnames[0] ? `CNAME → ${cnames[0]} (provider-hosted key)` : "");
            return record ? { selector, record } : null;
          }),
        ).then((hits) => hits.flatMap((h) => (h ? [{ selector: h.selector as string, record: h.record }] : []))),
      ]);
      setChecked(domain);
      setResults([
        { label: "SPF", r: gradeSpf(txt) },
        { label: "DKIM", r: gradeDkim(dkimHits) },
        { label: "DMARC", r: gradeDmarc(dmarcTxt) },
        { label: "MX (receiving)", r: gradeMx(mx) },
      ]);
    } catch {
      setError("DNS lookup failed — check the domain and try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <PublicPage wide>
      <PageHero eyebrow="Free tool" title="SPF, DKIM and DMARC checker" lead={DESC} />
      <form onSubmit={run} className="flex max-w-2xl flex-col gap-3 sm:flex-row">
        <label className="sr-only" htmlFor="domain">Domain to check</label>
        <input
          id="domain"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="example.com"
          inputMode="url"
          autoComplete="off"
          className="h-12 flex-1 rounded-xl border border-input bg-card px-4 text-base outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-ring"
        />
        <button
          type="submit"
          disabled={busy}
          className="h-12 rounded-xl bg-primary px-6 font-semibold text-primary-foreground disabled:opacity-60"
        >
          {busy ? "Checking…" : "Check domain"}
        </button>
      </form>
      {error && <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}
      {results && checked && (
        <section aria-label={`Results for ${checked}`} className="mt-10 grid max-w-3xl gap-4">
          <h2 className="text-2xl font-semibold">Results for {checked}</h2>
          {results.map(({ label, r }) => (
            <article key={label} className="rounded-2xl border border-border bg-card p-5">
              <div className="flex items-center gap-2.5">
                {ICON[r.status]}
                <h3 className="font-semibold">{label}: {r.headline}</h3>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{r.detail}</p>
              {r.record && (
                <code className="mt-3 block overflow-x-auto rounded-lg bg-background px-3 py-2 text-xs break-all">{r.record}</code>
              )}
            </article>
          ))}
          <p className="text-sm text-muted-foreground">
            Want this fixed for you? Replay sets up SPF, DKIM and DMARC when you verify a domain —
            see the{" "}
            <Link to="/guides/email-authentication" className="text-primary underline">authentication guide</Link>,{" "}
            <Link to="/blog/$slug" params={{ slug: "emails-going-to-spam-fix" }} className="text-primary underline">spam fix guide</Link>{" "}
            or <Link to="/pricing" className="text-primary underline">pricing</Link> (trial: 200 emails, no card).
          </p>
        </section>
      )}
      <section className="mt-14 grid max-w-3xl gap-6 pb-4">
        <h2 className="text-2xl font-semibold">Common questions</h2>
        {FAQS.map(([q, a]) => (
          <div key={q}>
            <h3 className="font-semibold">{q}</h3>
            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{a}</p>
          </div>
        ))}
      </section>
      <CtaBand />
    </PublicPage>
  );
}
