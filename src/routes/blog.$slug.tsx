import { Link, createFileRoute, notFound } from "@tanstack/react-router";
import { CtaBand, PublicPage } from "@/components/public-layout";
import { ORGANIZATION, SITE, breadcrumbSchema, jsonLd, seo } from "@/lib/seo";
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
            `${loaderData.post.title} — Replay`,
            loaderData.post.excerpt,
          ),
          scripts: [
            jsonLd(
              breadcrumbSchema([
                { name: "Home", path: "/" },
                { name: "Blog", path: "/blog" },
                { name: loaderData.post.title, path: `/blog/${loaderData.post.slug}` },
              ]),
            ),
            jsonLd({
              "@context": "https://schema.org",
              "@type": "Article",
              headline: loaderData.post.title,
              description: loaderData.post.excerpt,
              image: `${SITE}/og-image.png`,
              datePublished: loaderData.post.date,
              dateModified: loaderData.post.date,
              author: ORGANIZATION,
              publisher: ORGANIZATION,
              mainEntityOfPage: `${SITE}/blog/${loaderData.post.slug}`,
            }),
          ],
        }
      : seo("/blog", "Blog — Replay", "Replay blog."),
  component: Page,
});
function Page() {
  const { post } = Route.useLoaderData();
  return (
    <PublicPage>
      <article className="py-14">
        <nav aria-label="Breadcrumb" className="text-sm text-muted-foreground">
          <ol className="flex flex-wrap gap-1.5">
            <li>
              <Link to="/" className="hover:text-foreground">
                Home
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li>
              <Link to="/blog" className="hover:text-foreground">
                Blog
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li aria-current="page" className="font-medium text-foreground">
              {post.title}
            </li>
          </ol>
        </nav>
        <p className="mt-6 font-mono text-xs text-muted-foreground">
          By Replay (replay.email) · Published <time dateTime={post.date}>{post.date}</time> ·
          Updated <time dateTime={post.date}>{post.date}</time>
        </p>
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
