import { Link, createFileRoute } from "@tanstack/react-router";
import { ArrowRight, Globe, KeyRound, ScrollText, Webhook } from "lucide-react";

import { CodeBlock } from "@/components/code-block";
import { SiteHeader } from "@/components/site-header";
import { Button } from "@/components/ui/button";
import { useOrigin } from "@/hooks/use-origin";

const description = "One endpoint to send email, with API keys, verified sending domains, signed webhooks and a log of everything you send.";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Replay — Email API for developers" },
      { name: "description", content: description },
      { property: "og:title", content: "Replay — Email API for developers" },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const FEATURES = [
  { icon: KeyRound, title: "API keys", body: "Create a key per environment. Keys are shown once and stored only as a hash." },
  { icon: Globe, title: "Verified domains", body: "Prove a domain is yours with one TXT record before anything can be sent from it." },
  { icon: Webhook, title: "Signed webhooks", body: "Every event is signed with HMAC-SHA256 so your endpoint can trust the sender." },
  { icon: ScrollText, title: "Email log", body: "See each accepted email with its recipients, status and rendered body." },
];

function Index() {
  const origin = useOrigin();
  const snippet = `curl -X POST ${origin}/api/public/emails \\
  -H "Authorization: Bearer rp_your_api_key" \\
  -H "Content-Type: application/json" \\
  -d '{
    "from": "Acme <hello@acme.com>",
    "to": "ada@example.com",
    "subject": "Welcome aboard",
    "html": "<p>Glad you are here.</p>"
  }'`;

  return (
    <div className="min-h-screen bg-(image:--glow-primary) bg-no-repeat">
      <SiteHeader />
      <main className="mx-auto max-w-6xl px-5 pb-24">
        <section className="grid items-center gap-12 pt-14 pb-20 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
          <div>
            <p className="font-mono text-xs tracking-widest text-primary uppercase">replay.email</p>
            <h1 className="mt-4 text-5xl leading-[1.02] font-semibold text-balance sm:text-6xl">Email, as one API call.</h1>
            <p className="mt-5 max-w-md text-lg text-muted-foreground">{description}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild size="lg">
                <Link to="/auth">
                  Get your API key
                  <ArrowRight />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link to="/docs">Read the docs</Link>
              </Button>
            </div>
          </div>
          <CodeBlock code={snippet} title="POST /api/public/emails" />
        </section>

        <section className="grid gap-px overflow-hidden rounded-xl border bg-border sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map(({ icon: Icon, title, body }) => (
            <div key={title} className="bg-card p-6">
              <Icon className="size-5 text-primary" />
              <h2 className="mt-4 text-base font-semibold">{title}</h2>
              <p className="mt-1.5 text-sm text-muted-foreground">{body}</p>
            </div>
          ))}
        </section>
      </main>
      <footer className="border-t">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-5 py-6 text-sm text-muted-foreground">
          <span>Replay</span>
          <Link to="/docs" className="hover:text-foreground">
            Documentation
          </Link>
        </div>
      </footer>
    </div>
  );
}
