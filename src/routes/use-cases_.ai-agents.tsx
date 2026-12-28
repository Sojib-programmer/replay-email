import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  Bot,
  Check,
  Eye,
  KeyRound,
  MailCheck,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";

import { CodeBlock } from "@/components/code-block";
import { WordmarkInline } from "@/components/logo";
import { CtaBand, PublicPage } from "@/components/public-layout";
import { Button } from "@/components/ui/button";
import { breadcrumbSchema, jsonLd, seo } from "@/lib/seo";

const d =
  "Connect ChatGPT, Claude or your own AI agent to Replay over MCP with OAuth approval. Your agent sends from your verified domain, checks delivery proof, and you keep control of scopes, quota and revoke.";

const FAQS = [
  {
    q: "Can my AI agent really send email through Replay?",
    a: "Yes. Connect the Replay MCP server by URL, sign in and approve the scopes you choose. The agent can then call send_email from your exact verified domain, list recent mail, inspect one message, list domains and check suppressions — the same quota, rate limit and suppression rules as the HTTP API.",
  },
  {
    q: "Does the agent get my password or API key?",
    a: "No. MCP sign-in uses OAuth 2.1 with PKCE: you approve named scopes on Replay's consent screen and the agent receives a scoped, revocable token. Disconnecting the app revokes its access. An API key route also exists for your own backend code.",
  },
  {
    q: "Can the agent email anyone it wants?",
    a: "Only within the guardrails you approved: a verified From domain, your plan quota and rate limit, suppression checks, and the scopes you granted. Replay's tool guidance tells agents to ask before emailing real recipients, and every send is recorded in your log. You remain responsible for consent and content — Replay is not for cold spam.",
  },
  {
    q: "Which AI tools can connect?",
    a: "Any MCP client that supports remote servers with OAuth can connect by URL today, including ChatGPT and Claude custom connectors. Directory listings are in preparation; connecting by URL works now without waiting for a listing.",
  },
  {
    q: "What does Delivered mean when my agent reports it?",
    a: "Delivered means the receiving mail server accepted the message. It does not prove inbox placement or that the recipient opened it. Bounced, complained and failed states are recorded separately for the agent and your team to inspect.",
  },
] as const;

export const Route = createFileRoute("/use-cases_/ai-agents")({
  head: () => ({
    ...seo("/use-cases/ai-agents", "Email for AI agents — MCP send with proof | Replay", d),
    scripts: [
      jsonLd(
        breadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Use cases", path: "/use-cases" },
          { name: "Email for AI agents", path: "/use-cases/ai-agents" },
        ]),
      ),
      jsonLd({
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: FAQS.map((faq) => ({
          "@type": "Question",
          name: faq.q,
          acceptedAnswer: { "@type": "Answer", text: faq.a },
        })),
      }),
    ],
  }),
  component: Page,
});

const TOOLS = [
  ["send_email", "Send from your verified domain", "Welcome, receipt, reset, alert — rendered by your agent or app."],
  ["list_emails", "See recent activity", "Queued, sent, delivered, bounced — without opening a dashboard."],
  ["get_email", "Inspect one message", "The full record behind a single send, by ID."],
  ["list_domains", "Check what can send", "Verified domains the agent is allowed to use."],
  ["list_suppressions", "Respect do-not-send", "Bounced and complained addresses stay blocked."],
] as const;

const JOBS = [
  {
    title: "Onboarding that follows up itself",
    pain: "Signups stall when nobody sends the second email.",
    body: "Your agent sends the welcome, checks the delivery record, and drafts the follow-up for your approval — from your domain, not a shared sender.",
  },
  {
    title: "Support answers with a paper trail",
    pain: "“Did we reply?” should never need a search through inboxes.",
    body: "The agent sends the approved reply and reports the exact status back. Every message sits in your log for the next teammate or agent.",
  },
  {
    title: "Billing and ops, handled in chat",
    pain: "Invoice reminders and incident alerts die in manual checklists.",
    body: "Ask in plain words. The agent sends the reminder or alert, then proves what happened — delivered, bounced or failed.",
  },
  {
    title: "Integration testing without busywork",
    pain: "Wiring email usually means days of dashboard clicking.",
    body: "Your coding agent reads the docs, connects over MCP, sends one test to you and shows the log. You verify the domain and approve — minutes, not days.",
  },
] as const;

const CONTROLS = [
  ["You approve the scopes", "email:send, email:read, domains:read, suppressions:read — grant only what the job needs."],
  ["Verified domain only", "Nothing sends from a domain you have not proven is yours."],
  ["Quota and rate caps", "Trial 200 recipients total; tiered sends-per-minute by plan. Hard cap, no surprise bill."],
  ["Suppressions enforced", "Bounced and complained recipients are blocked before sending."],
  ["Every send logged", "Sender, recipients, subject and status — inspectable by you and your agent."],
  ["Revoke any time", "Disconnect the app and its token stops working. No key to rotate."],
] as const;

const PROMPT = `Connect to Replay over MCP:
https://replay.email/api/public/mcp

1. List my verified domains.
2. Send one test email to me from my verified domain.
3. Check the delivery status and report it exactly.
Ask me before emailing any real recipient.`;

function Page() {
  return (
    <PublicPage wide>
      <section className="grid items-center gap-10 py-14 sm:py-20 lg:grid-cols-2">
        <div>
          <p className="inline-flex items-center gap-2 rounded-full border bg-card px-3 py-1 text-xs font-semibold tracking-wide text-muted-foreground">
            <Bot aria-hidden="true" className="size-4 text-primary" />
            Email for AI agents · MCP + OAuth · Live today
          </p>
          <h1 className="mt-5 text-4xl font-semibold tracking-[-0.03em] text-balance sm:text-[2.75rem] sm:leading-[1.08]">
            Your AI agent can send email. <span className="text-gradient">You stay in control.</span>
          </h1>
          <p className="mt-5 max-w-xl text-lg leading-relaxed text-muted-foreground">
            Connect ChatGPT, Claude or your own agent to <WordmarkInline /> over MCP. It sends from
            your verified domain, checks delivery proof, and reports back — while you approve the
            scopes, the quota and every real recipient.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Button asChild size="lg">
              <Link to="/auth" search={{ mode: "signup" }}>
                Start free — 200 emails, no card <ArrowRight aria-hidden="true" />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link to="/docs">Connect your agent</Link>
            </Button>
          </div>
          <ul className="mt-5 flex flex-wrap gap-1.5 text-[13px] font-medium text-muted-foreground">
            {["OAuth approval, no key sharing", "Verified domain only", "Delivery proof on every send", "Revoke any time"].map(
              (pill) => (
                <li key={pill} className="rounded-full border bg-card px-2.5 py-1">
                  {pill}
                </li>
              ),
            )}
          </ul>
        </div>

        <div aria-label="Example agent flow" className="glass-card rounded-3xl border p-5 sm:p-6">
          <p className="text-xs font-semibold tracking-[0.16em] text-primary uppercase">
            Example flow
          </p>
          <div className="mt-4 grid gap-3 text-sm leading-relaxed">
            <p className="max-w-[85%] justify-self-end rounded-2xl rounded-br-md bg-primary px-4 py-3 text-primary-foreground">
              Send the welcome email to our new signup and tell me if it arrived.
            </p>
            <div className="max-w-[92%] rounded-2xl rounded-bl-md border bg-card px-4 py-3">
              <p className="flex items-center gap-2 font-medium">
                <Sparkles aria-hidden="true" className="size-4 text-primary" /> Agent connected to
                Replay
              </p>
              <ul className="mt-2 grid gap-1.5 font-mono text-[13px] text-muted-foreground">
                <li>list_domains → tx.yourproduct.com verified</li>
                <li>send_email → hello@tx.yourproduct.com</li>
                <li>get_email → status check</li>
              </ul>
            </div>
            <p className="flex max-w-[92%] items-start gap-2 rounded-2xl rounded-bl-md border bg-card px-4 py-3">
              <MailCheck aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-primary" />
              <span>
                <strong>Delivered.</strong> The receiving server accepted it. Full record is in your
                Replay log — want me to draft the day-2 follow-up?
              </span>
            </p>
          </div>
          <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
            Example conversation. Delivered means the receiving mail server accepted the message —
            not inbox placement or an open.
          </p>
        </div>
      </section>

      <section aria-label="The gap" className="pb-14">
        <h2 className="max-w-3xl text-3xl font-semibold tracking-tight text-balance">
          Agents can think, write and code. Email was the missing hand.
        </h2>
        <div className="mt-6 grid gap-5 md:grid-cols-2">
          <article className="glass-card rounded-3xl border p-7">
            <h3 className="flex items-center gap-2 text-xl font-semibold tracking-tight">
              <X aria-hidden="true" className="size-5 text-primary" /> Without Replay
            </h3>
            <ul className="mt-4 grid gap-3 leading-relaxed text-muted-foreground">
              <li>The agent drafts — then a human copies, pastes and sends.</li>
              <li>Shared-sender tools put your brand behind someone else&apos;s domain.</li>
              <li>“Did it arrive?” has no answer the agent can check.</li>
              <li>Keys get pasted into chats, repos and prompts.</li>
            </ul>
          </article>
          <article className="glass-card rounded-3xl border p-7">
            <h3 className="flex items-center gap-2 text-xl font-semibold tracking-tight">
              <Check aria-hidden="true" className="size-5 text-primary" /> With <WordmarkInline />
            </h3>
            <ul className="mt-4 grid gap-3 leading-relaxed text-muted-foreground">
              <li>The agent sends from your verified domain, inside your approval.</li>
              <li>Every send returns a record: queued, delivered, bounced, complained.</li>
              <li>OAuth scopes instead of shared keys — revoke in one disconnect.</li>
              <li>Same log, quota and suppressions as your product&apos;s API mail.</li>
            </ul>
          </article>
        </div>
      </section>

      <section aria-label="Jobs your agent can do" className="pb-14">
        <p className="text-xs font-semibold tracking-[0.16em] text-primary uppercase">
          Sales, support, ops
        </p>
        <h2 className="mt-2 text-3xl font-semibold tracking-tight">Jobs your agent can finish</h2>
        <div className="mt-6 grid gap-5 sm:grid-cols-2">
          {JOBS.map((job) => (
            <article key={job.title} className="feature-card glass-card rounded-3xl border p-7">
              <h3 className="text-xl font-semibold tracking-tight">{job.title}</h3>
              <p className="mt-2 font-medium">{job.pain}</p>
              <p className="mt-2 leading-relaxed text-muted-foreground">{job.body}</p>
            </article>
          ))}
        </div>
        <p className="mt-4 leading-relaxed text-muted-foreground">
          For people who asked to hear from you — customers, signups, teammates. Replay is
          transactional email infrastructure, not a cold-spam cannon; consent and content stay
          yours.
        </p>
      </section>

      <section aria-label="Connect in three steps" className="pb-14">
        <h2 className="text-3xl font-semibold tracking-tight">Connect in three steps</h2>
        <ol className="mt-6 grid gap-5 md:grid-cols-3">
          {[
            ["1 · Create your account", "Free trial, 200 recipients, no card. Verify your sending domain with guided DNS."],
            ["2 · Add Replay to your agent", "Paste the MCP URL into ChatGPT, Claude or any MCP client. Sign in and approve only the scopes you want."],
            ["3 · One test, then real work", "The agent sends a test to you and shows the delivery record before any real recipient."],
          ].map(([title, body]) => (
            <li key={title} className="feature-card glass-card rounded-3xl border p-7">
              <h3 className="text-lg font-semibold tracking-tight">{title}</h3>
              <p className="mt-2 leading-relaxed text-muted-foreground">{body}</p>
            </li>
          ))}
        </ol>
        <CodeBlock code={PROMPT} title="Copy-paste prompt for your AI agent" className="mt-6" />
      </section>

      <section aria-label="Agent tools" className="pb-14">
        <h2 className="text-3xl font-semibold tracking-tight">Five tools. No extra powers.</h2>
        <p className="mt-3 max-w-3xl leading-relaxed text-muted-foreground">
          The agent gets exactly the sending surface your product uses — nothing more. It cannot
          verify domains, mint keys or change billing for you.
        </p>
        <div className="glass-card mt-6 overflow-x-auto rounded-3xl border">
          <table className="w-full min-w-[36rem] text-left">
            <thead>
              <tr className="border-b">
                <th scope="col" className="px-6 py-4 font-semibold">Tool</th>
                <th scope="col" className="px-6 py-4 font-semibold">What it does</th>
                <th scope="col" className="px-6 py-4 font-semibold">Why it matters</th>
              </tr>
            </thead>
            <tbody>
              {TOOLS.map(([tool, does, why]) => (
                <tr key={tool} className="border-b last:border-0">
                  <th scope="row" className="px-6 py-4 font-mono text-sm font-semibold">{tool}</th>
                  <td className="px-6 py-4">{does}</td>
                  <td className="px-6 py-4 text-muted-foreground">{why}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section aria-label="Controls" className="pb-14">
        <h2 className="flex items-center gap-2 text-3xl font-semibold tracking-tight">
          <ShieldCheck aria-hidden="true" className="size-7 text-primary" /> Power, with brakes
        </h2>
        <ul className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {CONTROLS.map(([title, body]) => (
            <li key={title} className="glass-card rounded-3xl border p-6">
              <h3 className="font-semibold tracking-tight">{title}</h3>
              <p className="mt-1.5 leading-relaxed text-muted-foreground">{body}</p>
            </li>
          ))}
        </ul>
        <p className="mt-4 flex items-start gap-2 leading-relaxed text-muted-foreground">
          <Eye aria-hidden="true" className="mt-1 size-5 shrink-0 text-primary" />
          Every Replay send, on every plan, carries a linked “Powered by Replay” footer. It is
          disclosed here, in pricing and in the docs — no paid removal, no surprise.
        </p>
      </section>

      <section aria-label="Proof status" className="pb-14">
        <div className="glass-card rounded-3xl border p-7 sm:p-8">
          <KeyRound aria-hidden="true" className="size-7 text-primary" />
          <h2 className="mt-4 text-3xl font-semibold tracking-tight">Proof status, honestly</h2>
          <ul className="mt-4 grid gap-3 leading-relaxed text-muted-foreground">
            <li><strong className="text-foreground">Live:</strong> MCP server with OAuth 2.1 + PKCE, scoped consent, five annotated tools, revoke by disconnect.</li>
            <li><strong className="text-foreground">Proven:</strong> a real OAuth MCP send recorded Delivered in our own ecosystem use; the same sending path serves our products daily.</li>
            <li><strong className="text-foreground">In preparation:</strong> ChatGPT and other directory listings. Connecting by URL works today — you do not need to wait for a listing.</li>
            <li><strong className="text-foreground">Not claimed:</strong> external agent-customer results, delivery-time or inbox-placement guarantees. Controlled early access.</li>
          </ul>
        </div>
      </section>

      <section aria-label="FAQ" className="pb-14">
        <h2 className="text-3xl font-semibold tracking-tight">FAQ</h2>
        <div className="mt-6 grid gap-5">
          {FAQS.map((faq) => (
            <article key={faq.q} className="glass-card rounded-3xl border p-6">
              <h3 className="text-lg font-semibold tracking-tight">{faq.q}</h3>
              <p className="mt-2 leading-relaxed text-muted-foreground">{faq.a}</p>
            </article>
          ))}
        </div>
      </section>

      <section aria-label="Next step" className="pb-4">
        <div className="glass-cta bg-gradient-corporate rounded-3xl p-8 text-primary-foreground sm:p-10">
          <h2 className="text-3xl font-semibold tracking-tight text-balance">
            Give your agent an email hand today
          </h2>
          <p className="mt-3 max-w-2xl leading-relaxed opacity-90">
            Free trial with 200 recipients and no card. Verify your domain, connect your agent,
            send one test to yourself — then decide with the delivery record in front of you.
            Plans from $9/month when you grow, hard cap, no surprise bills.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button asChild size="lg" variant="secondary">
              <Link to="/auth" search={{ mode: "signup" }}>
                Start free <ArrowRight aria-hidden="true" />
              </Link>
            </Button>
            <Button
              asChild
              size="lg"
              variant="outline"
              className="border-white/40 bg-white/10 text-white backdrop-blur hover:bg-white/20 hover:text-white"
            >
              <Link to="/pricing">See pricing</Link>
            </Button>
            <Button
              asChild
              size="lg"
              variant="outline"
              className="border-white/40 bg-white/10 text-white backdrop-blur hover:bg-white/20 hover:text-white"
            >
              <Link to="/developers">Developer guide</Link>
            </Button>
          </div>
        </div>
      </section>

      <CtaBand />
    </PublicPage>
  );
}
