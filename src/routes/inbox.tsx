import { createFileRoute, Link } from "@tanstack/react-router";
import { FilePen, Inbox, Reply, Search, Send, Star } from "lucide-react";
import { DashboardPanel } from "@/components/dashboard-showcase";
import { CtaBand, FeatureGrid, PageHero, PublicPage } from "@/components/public-layout";
import { seo } from "@/lib/seo";

const d = "Replay Mailbox: read, write, reply and save drafts for your own domain, in plain words. Sending and receiving are live; receiving is enabled per domain by us.";
export const Route = createFileRoute("/inbox")({
  head: () => seo("/inbox", "Mailbox — Replay", d),
  headers: () => ({ "cache-control": "public, max-age=0, s-maxage=300, stale-while-revalidate=3600" }),
  component: Page,
});
function Page() {
  return (
    <PublicPage wide>
      <PageHero eyebrow="Mailbox" title="Your email, without the technical part" lead={d} />
      <DashboardPanel variant="mailbox" className="mx-auto mb-10 max-w-2xl" />
      <FeatureGrid
        items={[
          { icon: <Inbox className="size-5" />, title: "One inbox for your domain", body: "Mail for your business address, organised in conversations you can follow." },
          { icon: <Send className="size-5" />, title: "Write and send", body: "Compose in plain words. Sending from your verified domain is live today." },
          { icon: <FilePen className="size-5" />, title: "Drafts that wait for you", body: "Start now, finish later. Drafts are saved to your account." },
          { icon: <Reply className="size-5" />, title: "Replies stay together", body: "Every conversation keeps its full history in one thread." },
          { icon: <Search className="size-5" />, title: "Find any mail fast", body: "Search by person, subject or words in the message." },
          { icon: <Star className="size-5" />, title: "Star what matters", body: "Mark important mail, move the rest to trash or spam." },
        ]}
      />
      <section className="mx-auto max-w-3xl px-4 py-10 text-sm leading-relaxed text-muted-foreground">
        <h2 className="mb-3 text-xl font-semibold text-foreground">Honest status</h2>
        <p>
          Mailbox sending, drafts, search and threads are live in the dashboard. Receiving is live on our own addresses and enabled per domain for customers: ask us to switch your domain on, add one MX record, and replies land in this inbox. We enable it by hand today so your existing mail is never broken by a blind MX change. Free includes 1 mailbox for yourself, up to about 150 sends a day — paid plans add more mailboxes and space, which keeps abuse out. Start with a free trial, verify your domain, and{" "}
          <Link to="/auth" className="text-primary underline">open your mailbox</Link>.
        </p>
      </section>
      <CtaBand />
    </PublicPage>
  );
}
