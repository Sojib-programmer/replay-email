import { Link, createFileRoute, notFound } from "@tanstack/react-router";
import { CtaBand, PublicPage } from "@/components/public-layout";
import { seo } from "@/lib/seo";
import { POSTS } from "@/lib/site-content";

export const Route = createFileRoute("/blog/$slug")({
  loader: ({ params }) => {
    const post = POSTS.find((p) => p.slug === params.slug);
    if (!post) throw notFound();
    return { post };
  },
  head: ({ loaderData }) =>
    loaderData
      ? {
          ...seo(
            `/blog/${loaderData.post.slug}`,
            `${loaderData.post.title} — Replay.email`,
            loaderData.post.excerpt,
          ),
          scripts: [
            {
              type: "application/ld+json",
              children: JSON.stringify({
                "@context": "https://schema.org",
                "@type": "Article",
                headline: loaderData.post.title,
                description: loaderData.post.excerpt,
                datePublished: loaderData.post.date,
                author: { "@type": "Organization", name: "Replay.email" },
                publisher: { "@type": "Organization", name: "Replay.email" },
              }),
            },
          ],
        }
      : seo("/blog", "Blog — Replay.email", "Replay.email blog."),
  component: Page,
});
function Page() {
  const { post } = Route.useLoaderData();
  return (
    <PublicPage>
      <article className="py-14">
        <p className="font-mono text-xs text-muted-foreground">{post.date}</p>
        <h1 className="mt-2 text-4xl font-semibold text-balance">{post.title}</h1>
        <p className="mt-4 text-lg text-muted-foreground">{post.excerpt}</p>
        <div className="mt-8 grid gap-5 text-[15px] leading-relaxed text-muted-foreground">
          {post.body.map((para) => (
            <p key={para.slice(0, 24)}>{para}</p>
          ))}
        </div>
        <nav aria-label="Related" className="mt-10 flex flex-wrap gap-4 text-sm">
          <Link to="/docs" className="text-primary underline-offset-4 hover:underline">
            API documentation
          </Link>
          <Link to="/pricing" className="text-primary underline-offset-4 hover:underline">
            Pricing
          </Link>
          <Link
            to="/guides/email-deliverability"
            className="text-primary underline-offset-4 hover:underline"
          >
            Deliverability guide
          </Link>
          <Link
            to="/guides/email-authentication"
            className="text-primary underline-offset-4 hover:underline"
          >
            SPF/DKIM/DMARC guide
          </Link>
          <Link to="/self-hosting" className="text-primary underline-offset-4 hover:underline">
            Self-hosting guide
          </Link>
          <Link to="/blog" className="text-primary underline-offset-4 hover:underline">
            More articles
          </Link>
        </nav>
        <p className="mt-6 text-sm">
          <Link to="/blog" className="text-primary underline-offset-4 hover:underline">
            Back to blog
          </Link>
        </p>
      </article>
      <CtaBand />
    </PublicPage>
  );
}
