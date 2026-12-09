import { Link, createFileRoute } from "@tanstack/react-router";
import { CtaBand, PageHero, PublicPage } from "@/components/public-layout";
import { Button } from "@/components/ui/button";
import { seo } from "@/lib/seo";

const d =
  "How Replay.email works: create a key, verify a domain, send through the API, track activity and receive signed webhooks.";
export const Route = createFileRoute("/how-it-works")({
  head: () => seo("/how-it-works", "How it works — Replay.email", d),
  component: Page,
});
const STEPS = [
  [
    "1. Create an API key",
    "Sign in and create a key per environment. It is shown once and stored only as a hash.",
    false,
  ],
  [
    "2. Verify your sending domain",
    "Publish one TXT record and press Verify. Unverified domains cannot send.",
    false,
  ],
  [
    "3. Send through the HTTP API",
    "POST the message with your key. Replay validates it, stores it and queues it for delivery.",
    false,
  ],
  [
    "4. Delivery engine sends",
    "A self-hosted mail engine such as Postal delivers to the recipient. This connection is being completed; until then mail is reported as queued.",
    true,
  ],
  [
    "5. Track and recover",
    "Watch status in the email log and receive signed webhooks. One-click replay of a stored message is planned.",
    true,
  ],
] as const;
function Page() {
  return (
    <PublicPage>
      <PageHero eyebrow="How it works" title="From API call to inbox, on your stack" lead={d} />
      <ol className="grid gap-4 pb-4">
        {STEPS.map(([t, b, planned]) => (
          <li key={t} className="rounded-xl border bg-card p-5">
            <h2 className="font-semibold">
              {t}
              {planned ? (
                <span className="ml-2 text-xs font-medium text-muted-foreground">
                  (in progress / planned)
                </span>
              ) : null}
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{b}</p>
          </li>
        ))}
      </ol>
      <Button asChild>
        <Link to="/docs">Read the quickstart</Link>
      </Button>
      <CtaBand />
    </PublicPage>
  );
}
