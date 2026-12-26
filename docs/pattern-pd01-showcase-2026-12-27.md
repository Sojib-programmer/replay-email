# PD01 — Replay public showcase pattern (27 Dec 2026)

1:1 pattern adoption: structure and design mechanics copied as a reusable
page-builder pattern; every word, colour, metric and proof is Replay's own.
Reference mechanics: tilted device with floating panels (shared screenshots)
+ guide page structure (intro, then numbered chapters) from Think with
Google's retail guide. No Google branding, numbers or copy.

## Blocks (in order, homepage)
1. Hero split — eyebrow pill, plain-words H1, one-line promise, 2 CTAs,
   pricing pills; right side the 3D dashboard device (`DashboardMock`).
2. 3D device — white bezel, `perspective` + `rotateX/rotateY`, floating
   glass proof panels at `translateZ`, floor shadow, hover straightens,
   float animation off under `prefers-reduced-motion`, gentler tilt mobile.
3. Proof wall — one email layer, everyday workflows.
4. Guide chapters — eyebrow, intro pain paragraph, numbered 1/2/3 cards,
   each one promise + one link (docs / use-cases / pricing).
5. Showcase tabs — code left, API/SMTP-roadmap/Webhooks/Domains tabs right.
6. Capabilities grid, use-case cards, architecture flow, compare table
   (swipe cue mobile), pricing cards, vision, FAQ, brand stack, final CTA.

## Page-builder rules
- Blocks are data-driven maps (chapters, tabs, features, plans) — add a
  block by adding data, not new layout code.
- Tokens only (`--navy`, `--primary`, `--mint`, gradients in styles.css);
  glass cards scoped to homepage via `.home-glass-cards`.
- Honest showcase: "Example activity" label, no invented counts/revenue/
  rates, roadmap labelled roadmap, Powered by Replay visible.
- A11y: device is one `role="img"` with a plain summary; decorative inner
  `aria-hidden`; 44px targets; no horizontal overflow at 390px.
- Guard test: `src/test/dashboard-3d.test.ts` (3D mechanics, guide
  chapters, banned borrowed metrics).

## Proof
- Tests 267/267, tsc clean, build green (27 Dec 2026).
- Screenshots: docs/screenshots/dashboard-3d-desktop-2026-12-27.png,
  dashboard-3d-mobile-scene-2026-12-27.png,
  guide-chapters-desktop-2026-12-27.png (local render of same source).
- Commit 9699647; Lovable latest_commit_sha matched.
