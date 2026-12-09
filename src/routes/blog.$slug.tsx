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
      ? seo(
          `/blog/${loaderData.post.slug}`,
          `${loaderData.post.title} — Replay.email`,
          loaderData.post.excerpt,
        )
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
        <p className="mt-10 text-sm">
          <Link to="/blog" className="text-primary underline-offset-4 hover:underline">
            Back to blog
          </Link>
        </p>
      </article>
      <CtaBand />
    </PublicPage>
  );
}
