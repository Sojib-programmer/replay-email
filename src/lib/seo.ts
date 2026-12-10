export const SITE = "https://replay.email";
export const BRAND = "Replay";
export const GITHUB_URL = "https://github.com/Sojib-programmer/replay-email";
export const PARENT_URL = "https://marketsyncglobal.com";

/** Per-page SEO head: title, description, canonical, Open Graph, Twitter. */
export function seo(path: string, title: string, description: string) {
  const url = `${SITE}${path}`;
  return {
    meta: [
      { title },
      { name: "description", content: description },
      { name: "author", content: "Replay (replay.email), a MarketSync Global product" },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { property: "og:site_name", content: BRAND },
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

export const ORGANIZATION = {
  "@type": "Organization",
  "@id": `${SITE}/#organization`,
  name: BRAND,
  alternateName: "replay.email",
  url: SITE,
  logo: `${SITE}/logo.png`,
  foundingDate: "2026-12-10",
  slogan: "Your email. Your infrastructure. Your control.",
  description:
    "Replay (replay.email) is self-hosted transactional email infrastructure for developers, a MarketSync Global product.",
  founder: {
    "@type": "Person",
    name: "Sojib Ahmmed",
    jobTitle: "Founder & CEO",
    url: "https://sojibahmmed.com",
    sameAs: ["https://sojibahmmed.com", "https://github.com/Sojib-programmer"],
    worksFor: {
      "@type": "Organization",
      name: "MarketSync Global",
      url: PARENT_URL,
    },
  },
  parentOrganization: {
    "@type": "Organization",
    name: "MarketSync Global",
    url: PARENT_URL,
    founder: {
      "@type": "Person",
      name: "Sojib Ahmmed",
      jobTitle: "Founder & CEO",
      url: "https://sojibahmmed.com",
      sameAs: ["https://sojibahmmed.com", "https://github.com/Sojib-programmer"],
    },
  },
  sameAs: [PARENT_URL, GITHUB_URL],
  contactPoint: {
    "@type": "ContactPoint",
    contactType: "customer support",
    url: `${SITE}/contact`,
  },
} as const;

export function breadcrumbSchema(items: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      item: `${SITE}${item.path}`,
    })),
  };
}

export function jsonLd(data: object) {
  return { type: "application/ld+json", children: JSON.stringify(data) };
}
