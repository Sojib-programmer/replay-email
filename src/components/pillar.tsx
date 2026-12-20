import { Link } from "@tanstack/react-router";

import { CtaBand, PageHero, PublicPage } from "@/components/public-layout";
import { breadcrumbSchema, jsonLd } from "@/lib/seo";

export type PillarSection = { id: string; title: string; body: string[] };
export function PillarPage({
  eyebrow,
  title,
  lead,
  sections,
  faqs,
  articles,
}: {
  eyebrow: string;
  title: string;
  lead: string;
  sections: PillarSection[];
  faqs: { q: string; a: string }[];
  articles: { slug: string; title: string }[];
}) {
  return (
    <PublicPage wide>
      <nav aria-label="Breadcrumb" className="pt-6 text-sm text-muted-foreground">
        <ol className="flex flex-wrap gap-1.5">
          <li>
            <Link to="/" className="hover:text-foreground">
              Home
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li>Guides</li>
          <li aria-hidden="true">/</li>
          <li aria-current="page" className="font-medium text-foreground">
            {eyebrow}
          </li>
        </ol>
      </nav>
      <PageHero eyebrow={eyebrow} title={title} lead={lead} />
      <div className="grid gap-10 pb-4 lg:grid-cols-[240px_1fr]">
        <nav aria-label="Table of contents" className="lg:sticky lg:top-24 lg:self-start">
          <h2 className="text-sm font-semibold">Contents</h2>
          <ul className="mt-3 grid gap-2 text-sm text-muted-foreground">
            {sections.map((s) => (
              <li key={s.id}>
                <a href={`#${s.id}`} className="hover:text-foreground">
                  {s.title}
                </a>
              </li>
            ))}
            <li>
              <a href="#faq" className="hover:text-foreground">
                FAQ
              </a>
            </li>
          </ul>
        </nav>
        <article className="grid gap-10 text-[15px] leading-relaxed text-muted-foreground">
          {sections.map((s) => (
            <section key={s.id} id={s.id} className="scroll-mt-24">
              <h2 className="text-2xl font-semibold text-foreground">{s.title}</h2>
              {s.body.map((p) => (
                <p key={p.slice(0, 32)} className="mt-3">
                  {p}
                </p>
              ))}
            </section>
          ))}
          <section aria-label="Related articles">
            <h2 className="text-2xl font-semibold text-foreground">Go deeper</h2>
            <ul className="mt-3 grid gap-2">
              {articles.map((a) => (
                <li key={a.slug}>
                  <Link
                    to="/blog/$slug"
                    params={{ slug: a.slug }}
                    className="text-primary underline-offset-4 hover:underline"
                  >
                    {a.title}
                  </Link>
                </li>
              ))}
              <li>
                <Link to="/tools/email-auth-checker" className="text-primary underline-offset-4 hover:underline">
                  Free SPF, DKIM and DMARC checker
                </Link>
              </li>
              <li>
                <Link to="/docs" className="text-primary underline-offset-4 hover:underline">
                  Replay API documentation
                </Link>
              </li>
              <li>
                <Link to="/pricing" className="text-primary underline-offset-4 hover:underline">
                  Replay pricing
                </Link>
              </li>
            </ul>
          </section>
          <section id="faq" className="scroll-mt-24">
            <h2 className="text-2xl font-semibold text-foreground">FAQ</h2>
            {faqs.map((f) => (
              <div key={f.q} className="mt-4">
                <h3 className="font-semibold text-foreground">{f.q}</h3>
                <p className="mt-1">{f.a}</p>
              </div>
            ))}
          </section>
        </article>
      </div>
      <CtaBand />
    </PublicPage>
  );
}
export function pillarHead(
  path: string,
  title: string,
  description: string,
  faqs: { q: string; a: string }[],
  seoFn: (p: string, t: string, d: string) => object,
) {
  return {
    ...seoFn(path, title, description),
    scripts: [
      jsonLd(
        breadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Guides", path: "/blog" },
          { name: title.replace(/ — Replay$/, ""), path },
        ]),
      ),
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: faqs.map((f) => ({
            "@type": "Question",
            name: f.q,
            acceptedAnswer: { "@type": "Answer", text: f.a },
          })),
        }),
      },
    ],
  };
}
