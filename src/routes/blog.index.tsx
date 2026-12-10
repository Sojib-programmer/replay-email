import { Link, createFileRoute } from "@tanstack/react-router";
import { ArticleCover } from "@/components/article-cover";
import { CtaBand, PageHero, PublicPage } from "@/components/public-layout";
import { seo } from "@/lib/seo";
import { POSTS } from "@/lib/site-content";

const d =
  "Guides on self-hosted transactional email, deliverability, observability and message recovery from Replay.";
export const Route = createFileRoute("/blog/")({
  head: () => seo("/blog", "Blog — Replay", d),
  component: Page,
});
function Page() {
  return (
    <PublicPage wide>
      <PageHero eyebrow="Blog" title="Building email you own" lead={d} />
      <div className="grid gap-5 sm:grid-cols-2">
        {POSTS.map((p) => (
          <article key={p.slug} className="glass-card group overflow-hidden rounded-2xl border">
            <Link to="/blog/$slug" params={{ slug: p.slug }} aria-label={p.title}>
              <ArticleCover
                slug={p.slug}
                className="aspect-[1200/630] w-full transition duration-300 group-hover:scale-[1.02] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
              />
            </Link>
            <div className="p-6">
              <p className="font-mono text-xs text-muted-foreground">{p.date}</p>
              <h2 className="mt-1.5 text-xl font-semibold tracking-tight text-balance">
                <Link to="/blog/$slug" params={{ slug: p.slug }} className="hover:text-primary">
                  {p.title}
                </Link>
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{p.excerpt}</p>
            </div>
          </article>
        ))}
      </div>
      <CtaBand />
    </PublicPage>
  );
}
