import { Link, createFileRoute } from "@tanstack/react-router";
import { CtaBand, PageHero, PublicPage } from "@/components/public-layout";
import { seo } from "@/lib/seo";
import { POSTS } from "@/lib/site-content";

const d =
  "Notes on self-hosted transactional email, observability and message recovery from the Replay.email build.";
export const Route = createFileRoute("/blog/")({
  head: () => seo("/blog", "Blog — Replay.email", d),
  component: Page,
});
function Page() {
  return (
    <PublicPage>
      <PageHero eyebrow="Blog" title="Building email you own" lead={d} />
      <div className="grid gap-4">
        {POSTS.map((p) => (
          <article key={p.slug} className="rounded-xl border bg-card p-6">
            <p className="font-mono text-xs text-muted-foreground">{p.date}</p>
            <h2 className="mt-1 text-xl font-semibold">
              <Link to="/blog/$slug" params={{ slug: p.slug }} className="hover:text-primary">
                {p.title}
              </Link>
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{p.excerpt}</p>
          </article>
        ))}
      </div>
      <CtaBand />
    </PublicPage>
  );
}
