# Backgroundless black/mint speed icon — proof, 28 Dec 2026

Sojib correction after Package A: website icon/logo beside the wordmark
must be **backgroundless**, inspired by his black speed-envelope
reference; he picked **black + mint speed envelope**. REPLAY typography
wordmark artwork unchanged.

## Applied
- `public/logo-icon.svg`, `public/favicon.svg`,
  `public/press/replay-icon.svg` — transparent, no tile/background:
  black mail mark `#050505`, white flap lines, mint `#2EE6A8` speed
  lines. Coded SVG inspired by the reference, not a copied asset.
- Shared `Logo` lockup unchanged in structure (header, footer,
  dashboard, auth, OAuth, 404, proof wall) + splash loader, homepage
  3D dashboard topbar, Airexpay cobrand — all read `/logo-icon.svg`,
  so the new mark spreads everywhere at once.
- Press copy: "Backgroundless black speed-mail mark with mint speed
  lines"; no navy-tile claim left.
- PNGs regenerated locally (transparent): favicon-32, apple-touch 180,
  icon-192/512, press icon 512, ChatGPT plugin `icon.png` (black/mint)
  + `icon-dark.png` (white mark for dark), plugin ZIP rebuilt.
- Preview: `docs/screenshots/speed-icon-preview-2026-12-28.png`
  (light + dark lockup, 64/32/16px).

## Proof
- Targeted tests `logo-wordmark.test.ts` 5/5 (new guard: black + mint,
  no `#0B1F4B` tile), tsc clean, build green. Full suite not re-run in
  this batch — concurrent SMTP/showcase lanes were landing commits;
  their proof records carry their own suite runs.
- Commit `83544071b312d70f116cdcb0a2ef9fabd28cea54`; Lovable
  `latest_commit_sha` matched; deploy `c4671b29`.
- Live: `/logo-icon.svg` mint ×3, navy ×0, black present (propagated on
  second check); home + `/press` 200, press renders new copy,
  `/favicon.svg` black + mint, homepage SSR `logo-icon.svg` ×6.

## Unproven / pending
- Binary PNG icons are local only (GitHub text push cannot carry them);
  live SVG favicon + lockup are the new mark now. PNG favicon/apple/PWA
  still need the binary upload route.
- On very dark surfaces the black mark reads mainly via white flap +
  mint lines (shown in preview); site header is light.
- Sojib own-screen look/feel check; social avatars not changed.
