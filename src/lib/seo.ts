export const SITE = "https://replay.email";
export const GITHUB_URL = "https://github.com/Sojib-programmer/replay-email";

/** Per-page SEO head: title, description, canonical, Open Graph, Twitter. */
export function seo(path: string, title: string, description: string) {
  const url = `${SITE}${path}`;
  return {
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { property: "og:site_name", content: "Replay.email" },
      { property: "og:locale", content: "en_US" },
      { property: "og:url", content: url },
      { property: "og:image", content: `${SITE}/og-image.png` },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: title },
      { name: "twitter:description", content: description },
      { name: "twitter:image", content: `${SITE}/og-image.png` },
    ],
    links: [{ rel: "canonical", href: url }],
  };
}
