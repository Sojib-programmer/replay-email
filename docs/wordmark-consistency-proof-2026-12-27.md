# Wordmark consistency — headings & buttons (27 Dec 2026)

Sojib: "Join Replay" (Inter) vs REPLAY wordmark — "need consistancy",
then "Spread everywhere wording happening headings buttons".

## Fix
- `WordmarkInline` (black/white) in `src/components/logo.tsx`: actual REPLAY
  artwork inline in a heading, cap-height sized (0.78em), baseline-aligned,
  alt="Replay" so headings still read/search as "… Replay …".
- `BrandText`: swaps every "Replay" in a heading/button string for the
  wordmark. Body copy stays plain text (readability/SEO).
- Spread: FinalCta "Join REPLAY" (shared CTA, ~28 public pages), every
  PageHero title (Contact/Partner/Where/press kit/apps/vs hosted APIs/
  pain points/case-study + pillar heroes), FeatureGrid titles, homepage
  Explore/Hosted-API-vs + table header, compare heading + table header,
  About What/Self-host, Early-access Self-host, Auth h1 + welcome (white on
  dark), OAuth h1 + Sign-in button (white on primary), Auth-OTP card h3,
  templates "Send with REPLAY" pill, changelog titles, blog post h1.
- Press typography specimen: shows the artwork, copy now "never retype it
  in a font" (was Inter Bold "Replay" — the inconsistency source).
- Kept plain text: body sentences, micro mono labels (12px), prose links,
  SEO/meta titles (text only by nature).

## Proof
- tsc clean, build green, tests 268/268 (logo-wordmark guard extended;
  dashboard-3d assertion updated to wordmark form).
- Local render screenshots: docs/screenshots/join-replay-wordmark-2026-12-27.png,
  contact-replay-wordmark-2026-12-27.png — baseline/cap-height aligned,
  0 horizontal overflow, no page errors.
- Live deploy + SSR check recorded in commit/deploy IDs in lane report.

## Unproven
- Sojib own-screen look/feel; signed-in dashboard headings unchanged
  (no Replay wording in dashboard PageHeader titles).
