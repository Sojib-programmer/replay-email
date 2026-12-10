# SEO authority notes (10 Dec 2026)

- Brand: wordmark is **Replay**; domain `replay.email` appears in meta
  (author, og:site_name is "Replay", alternateName "replay.email" in schema),
  canonical URLs, llms.txt and footer entity line.
- Entity: Organization schema (name Replay, alternateName replay.email,
  parentOrganization MarketSync Global, sameAs marketsyncglobal.com + GitHub)
  on home/about; ContactPage schema on /contact; Article author/publisher =
  the same Organization with dates; BreadcrumbList on guides + blog posts.
- Canonical: every public route uses `seo()` (canonical + OG + Twitter).
  Auth and dashboard routes are `noindex`; robots.txt disallows them and /api/.
- Sitemap: `public/sitemap.xml`, all public routes incl. /contact, blogs and
  guides, `<lastmod>2026-12-10</lastmod>`. Update lastmod when a page changes.
- IndexNow: key file `public/203cf02e1b1bf7b74eb8d15d489b00ac.txt` (content =
  key). After publishing, submit changed URLs to
  `https://api.indexnow.org/indexnow` with host `replay.email`, this key and
  `keyLocation: https://replay.email/203cf02e1b1bf7b74eb8d15d489b00ac.txt`.
  Not submitted yet — submission only makes sense once the key file is live.
- Search Console: verify the replay.email domain property, submit sitemap.xml,
  monitor coverage; no keyword stuffing, no fake metrics/reviews anywhere.
- Trust files: `/.well-known/security.txt`, `/humans.txt`, `/llms.txt`.
