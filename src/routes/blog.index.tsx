import { Link, createFileRoute } from "@tanstack/react-router";
import { ArticleCover } from "@/components/article-cover";
import { ArrowRight } from "lucide-react";
import { CtaBand, PageHero, PublicPage } from "@/components/public-layout";
import { seo } from "@/lib/seo";
import { POSTS } from "@/lib/site-content";

const d =
  "Guides on transactional email, self-hosting roadmap, deliverability, observability and message recovery from Replay.";
export const Route = createFileRoute("/blog/")({
  head: () => seo("/blog", "Blog — Replay", d),
  component: Page,
});
function Page() {
  return (
    <PublicPage wide>
      <PageHero eyebrow="Blog" title="Building email you own" lead={d} />
      <div className="grid gap-6 pb-4 sm:grid-cols-2">
        {POSTS.map((p) => (
          <article key={p.slug} className="group overflow-hidden rounded-2xl border bg-card shadow-[0_1px_2px_rgba(16,27,56,0.05),0_18px_40px_-30px_rgba(16,27,56,0.45)] transition duration-200 hover:-translate-y-1 hover:border-primary/30 hover:shadow-[0_24px_48px_-30px_rgba(99,91,255,0.5)]">
            <Link to="/blog/$slug" params={{ slug: p.slug }} aria-label={p.title}>
              <ArticleCover
                slug={p.slug}
                className="aspect-[1200/630] w-full transition duration-300 group-hover:scale-[1.02] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
              />
            </Link>
            <div className="p-6">
              <p className="text-xs font-semibold tracking-[0.12em] text-primary uppercase">Guide · {p.date}</p>
              <h2 className="mt-2 text-[1.35rem] leading-snug font-semibold tracking-[-0.02em] text-balance">
                <Link to="/blog/$slug" params={{ slug: p.slug }} className="hover:text-primary">
                  {p.title}
                </Link>
              </h2>
              <p className="mt-2 line-clamp-3 text-[15px] leading-relaxed text-muted-foreground">{p.excerpt}</p>
              <Link to="/blog/$slug" params={{ slug: p.slug }} className="mt-4 inline-flex min-h-9 items-center gap-1.5 text-sm font-semibold text-primary">
                Read guide <ArrowRight className="size-4 transition group-hover:translate-x-0.5" />
              </Link>
            </div>
          </article>
        ))}
      </div>
      <CtaBand />
    </PublicPage>
  );
}
