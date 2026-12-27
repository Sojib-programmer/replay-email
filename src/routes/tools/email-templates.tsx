import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { CtaBand, PageHero, PublicPage } from "@/components/public-layout";
import { breadcrumbSchema, jsonLd, seo } from "@/lib/seo";
import { EMAIL_TEMPLATES } from "@/lib/email-templates";
import { BrandText } from "@/components/logo";
import { EmailTypeIcon, type EmailType } from "@/components/email-type-icons";

const PATH = "/tools/email-templates";
const TITLE = "Free email templates: OTP, welcome, invoice, order — Replay";
const DESC =
  "Copy-paste transactional email templates — OTP, welcome, password reset, invoice, order confirmation, alert and newsletter. Free, plain words, HTML and text.";

export const Route = createFileRoute("/tools/email-templates")({
  head: () => {
    const base = seo(PATH, TITLE, DESC);
    return {
      ...base,
      scripts: [
        jsonLd(breadcrumbSchema([{ name: "Home", path: "/" }, { name: "Email templates", path: PATH }])),
        jsonLd({
          "@context": "https://schema.org",
          "@type": "ItemList",
          name: "Free transactional email templates",
          itemListElement: EMAIL_TEMPLATES.map((t, i) => ({
            "@type": "ListItem",
            position: i + 1,
            name: t.name,
            url: `https://replay.email/tools/email-templates#${t.id}`,
          })),
        }),
      ],
    };
  },
  component: Page,
});

function CopyButton({ label, value }: { label: string; value: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        await navigator.clipboard.writeText(value);
        setDone(true);
        setTimeout(() => setDone(false), 1600);
      }}
      className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border px-3 text-sm font-medium hover:border-primary"
    >
      {done ? <Check className="size-4 text-success" aria-hidden /> : <Copy className="size-4" aria-hidden />}
      {done ? "Copied" : label}
    </button>
  );
}

function Page() {
  return (
    <PublicPage wide>
      <PageHero eyebrow="Free templates" title="Email templates you can copy today" lead={DESC} />
      <nav aria-label="Template list" className="flex flex-wrap gap-2 pb-2">
        {EMAIL_TEMPLATES.map((t) => (
          <a key={t.id} href={`#${t.id}`} className="inline-flex items-center gap-2 rounded-full border border-border py-1 pr-3.5 pl-1 text-sm hover:border-primary">
            <EmailTypeIcon type={t.id as EmailType} className="size-7" />
            {t.name}
          </a>
        ))}
      </nav>
      <div className="grid gap-6 py-8">
        {EMAIL_TEMPLATES.map((t) => (
          <article key={t.id} id={t.id} className="scroll-mt-24 rounded-2xl border border-border bg-card p-5 sm:p-6">
            <div className="flex items-center gap-3">
              <EmailTypeIcon type={t.id as EmailType} className="size-12" />
              <h2 className="text-xl font-semibold">{t.name}</h2>
            </div>
            <p className="mt-1 text-sm text-muted-foreground">{t.use}</p>
            <p className="mt-4 text-sm"><span className="text-muted-foreground">Subject:</span> <strong>{t.subject}</strong></p>
            <pre className="mt-3 overflow-x-auto rounded-xl bg-background p-4 text-sm whitespace-pre-wrap">{t.text}</pre>
            <div className="mt-4 flex flex-wrap gap-2">
              <CopyButton label="Copy text" value={t.text} />
              <CopyButton label="Copy HTML · Minimal" value={t.html} />
              <CopyButton label="Copy HTML · Enterprise" value={t.htmlEnterprise} />
              <Link to="/pricing" className="rounded-full border border-border px-3.5 py-1.5 text-sm hover:border-primary"><BrandText text="Send with Replay — see plans" /></Link>
              <CopyButton label="Copy subject" value={t.subject} />
            </div>
          </article>
        ))}
      </div>
      <p className="max-w-3xl pb-4 text-sm leading-relaxed text-muted-foreground">
        Two designs each — Minimal and Enterprise. Every copy carries a small “Powered by Replay” footer, on every plan — the same footer Replay adds to every email it sends. Replace the {"{{placeholders}}"}, then send from your own verified domain so the mail
        actually arrives — check your setup with the free{" "}
        <Link to="/tools/email-auth-checker" className="text-primary underline">SPF, DKIM and DMARC checker</Link>,
        read the <Link to="/guides/email-deliverability" className="text-primary underline">deliverability guide</Link>,
        or start the <Link to="/pricing" className="text-primary underline">200-email free trial</Link> (no card).
      </p>
      <CtaBand />
    </PublicPage>
  );
}
