# Backgroundless envelope + replay-arrow icon — proof, 28 Dec 2026

Sojib supplied an envelope + replay-arrow reference (white flap, blue
body/arrow on navy) and approved ("ok") a backgroundless version beside
the unchanged REPLAY typography wordmark. This supersedes the black/mint
speed-envelope icon applied earlier the same day.

## Built

- `public/logo-icon.svg`, `public/favicon.svg`, `public/press/replay-icon.svg`
  — identical coded SVG, transparent, no tile/background: white flap,
  blue `#2E2BFF` envelope body (left/bottom) and circular replay arrow
  bottom-right. Inspired by Sojib's reference, not a copied asset.
- Spreads everywhere via the shared `Logo` lockup (header, footer,
  dashboard, auth, OAuth, 404, proof wall) plus splash loader, homepage
  3D dashboard topbar and Airexpay cobrand lockup — all already pointed
  at `/logo-icon.svg`. REPLAY wordmark artwork untouched.
- Copy swept: press icon card + kit line, README icon alt, `docs/brand.md`
  palette (Replay blue added) and lockup line. Speed-mail wording: 0 left
  in `src/`, README, brand doc.
- PNGs regenerated locally transparent: favicon-32, apple-touch 180,
  icon-192/512, press replay-icon-512, ChatGPT plugin icon/icon-dark 512;
  plugin ZIP rebuilt, JSON validated.

## Proof

- Targeted tests `logo-wordmark` 5/5 (guard: blue + white flap, no navy
  tile, speed-line mint retired), tsc clean, build green.
- Commit `97d0146`; Lovable `latest_commit_sha` matched at push time.
- Deploy: 5 Lovable deploys requested (`456c1795`, `2fd515f0`,
  `fd6e6be2`, `b7de8851`, `f54a7271`); live `replay.email/logo-icon.svg`
  still served the old speed icon at last check (~30 min), home/press
  200 on the old build. Concurrent lanes were also pushing/deploying.
  **Not live yet** — next deploy that lands carries it; re-verify
  `2E2BFF` in the live SVG + press copy before claiming live.
- Preview (light + dark, 32/16px):
  `docs/screenshots/envelope-replay-icon-preview-2026-12-28.png`

## Unproven

- Binary PNG icons are local only — GitHub text push cannot carry them;
  live SVG favicon/lockup carry the new mark, PNG favicon/apple/PWA
  still need a binary upload.
- Social avatars unchanged; Sojib own-screen check pending.
