import { Link, createFileRoute, notFound } from "@tanstack/react-router";
import { ArticleCover } from "@/components/article-cover";
import { CtaBand, PublicPage } from "@/components/public-layout";
import { ORGANIZATION, SITE, breadcrumbSchema, jsonLd, seo } from "@/lib/seo";
import { POSTS } from "@/lib/site-content";
import { BrandText } from "@/components/logo";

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
            loaderData.post.seoTitle ?? `${loaderData.post.title} — Replay`,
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
              image: `${SITE}/covers/${loaderData.post.slug}.svg`,
              datePublished: loaderData.post.date,
              dateModified: loaderData.post.date,
              author: ORGANIZATION,
              publisher: ORGANIZATION,
              mainEntityOfPage: `${SITE}/blog/${loaderData.post.slug}`,
            }),
            ...(loaderData.post.faqs?.length
              ? [
                  jsonLd({
                    "@context": "https://schema.org",
                    "@type": "FAQPage",
                    mainEntity: loaderData.post.faqs.map((faq) => ({
                      "@type": "Question",
                      name: faq.q,
                      acceptedAnswer: { "@type": "Answer", text: faq.a },
                    })),
                  }),
                ]
              : []),
          ],
        }
      : seo("/blog", "Blog — Replay", "Replay blog."),
  component: Page,
});
function Page() {
  const { post } = Route.useLoaderData();
  const related = post.relatedSlugs?.length
    ? post.relatedSlugs
        .map((slug) => POSTS.find((p) => p.slug === slug))
        .filter((p) => p !== undefined)
    : POSTS.filter((p) => p.slug !== post.slug).slice(0, 3);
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
        <h1 className="mt-2 text-4xl font-semibold tracking-tight text-balance"><BrandText text={post.title} /></h1>
        <p className="mt-4 text-lg leading-relaxed text-muted-foreground">{post.excerpt}</p>
        <ArticleCover
          slug={post.slug}
          className="mt-8 aspect-[1200/630] w-full rounded-2xl border shadow-xl shadow-primary/15"
        />
        {post.answer ? (
          <section
            aria-label="Short answer"
            className="glass-card mt-8 rounded-2xl border p-6 text-[15px] leading-relaxed"
          >
            <p>{post.answer}</p>
          </section>
        ) : null}
        <div className="mt-8 grid gap-5 text-[15px] leading-relaxed text-muted-foreground">
          {post.body.map((para) => (
            <p key={para.slice(0, 24)}>{para}</p>
          ))}
        </div>
        {post.sections?.map((section) => (
          <section key={section.heading} className="mt-10">
            <h2 className="text-2xl font-semibold tracking-tight text-balance">
              {section.heading}
            </h2>
            <div className="mt-4 grid gap-4 text-[15px] leading-relaxed text-muted-foreground">
              {section.paragraphs.map((para) => (
                <p key={para.slice(0, 24)}>{para}</p>
              ))}
              {section.bullets?.length ? (
                <ol className="grid list-decimal gap-2 pl-5">
                  {section.bullets.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ol>
              ) : null}
              {section.links?.length ? (
                <p className="flex flex-wrap gap-x-4 gap-y-2">
                  {section.links.map((link) => (
                    <a
                      key={link.href}
                      href={link.href}
                      className="font-semibold text-primary underline-offset-4 hover:underline"
                    >
                      {link.label}
                    </a>
                  ))}
                </p>
              ) : null}
            </div>
          </section>
        ))}
        {post.faqs?.length ? (
          <section aria-label="FAQ" className="mt-12">
            <h2 className="text-2xl font-semibold tracking-tight">FAQ</h2>
            <div className="mt-5 grid gap-4">
              {post.faqs.map((faq) => (
                <article key={faq.q} className="glass-card rounded-2xl border p-6">
                  <h3 className="font-semibold tracking-tight">{faq.q}</h3>
                  <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">{faq.a}</p>
                </article>
              ))}
            </div>
          </section>
        ) : null}
        <nav aria-label="Related" className="mt-10 flex flex-wrap gap-4 text-sm">
          <Link to="/product" className="text-primary underline-offset-4 hover:underline">
            Replay product
          </Link>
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
        <h2 className="mt-12 text-2xl font-semibold tracking-tight">Related articles</h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-3">
          {related.map((p) => (
            <article key={p.slug} className="glass-card group overflow-hidden rounded-2xl border">
              <Link to="/blog/$slug" params={{ slug: p.slug }} aria-label={p.title}>
                <ArticleCover slug={p.slug} className="aspect-[1200/630] w-full" />
              </Link>
              <div className="p-4">
                <h3 className="font-semibold tracking-tight text-balance">
                  <Link to="/blog/$slug" params={{ slug: p.slug }} className="hover:text-primary">
                    {p.title}
                  </Link>
                </h3>
              </div>
            </article>
          ))}
        </div>
        <p className="mt-8 text-sm">
          <Link to="/blog" className="text-primary underline-offset-4 hover:underline">
            Back to blog
          </Link>
        </p>
      </article>
      <CtaBand />
    </PublicPage>
  );
}
