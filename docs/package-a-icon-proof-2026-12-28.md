# Package A icon everywhere — proof, 28 Dec 2026

Sojib picked **Package A — navy + mint replay**. Rule kept: REPLAY
typography wordmark artwork unchanged; only the clean colorful email
icon added beside it.

## Applied
- `public/logo-icon.svg` — navy tile `#0B1F4B`, white mail mark, mint
  `#2EE6A8` replay badge.
- Shared `Logo` lockup (header, footer, dashboard, auth, OAuth, 404,
  proof wall): icon + unchanged wordmark, icon decorative `alt=""`.
- Splash loader, homepage 3D dashboard topbar, Airexpay cobrand lockup.
- `public/favicon.svg` and `public/press/replay-icon.svg` now Package A;
  press copy updated (navy/mint icon, no R-only claim).
- PNGs regenerated locally: favicon-32, apple-touch 180, icon-192/512,
  press icon 512, ChatGPT plugin `icon.png`/`icon-dark.png` 512;
  plugin ZIP rebuilt (root plugin.json/mcp.json/assets, JSON validated).

## Proof
- Tests **282/282** (44 files, incl. new Package A guard in
  `logo-wordmark.test.ts` 5/5), tsc clean, build green.
- Commit `d85bb2a40f9e0530540b48a00ab1169c426a233d`; Lovable
  `latest_commit_sha` matched; deploy `cc36cff3` did not propagate,
  redeploy `d62d9b34` landed.
- Live https://replay.email/ 200 with `logo-icon.svg` in SSR (×2);
  `/logo-icon.svg` and `/favicon.svg` 200 containing mint `#2EE6A8`;
  `/press` renders navy/mint icon copy.
- Screenshots (local dev render of same source; headless egress to live
  is blocked on this VM): `docs/screenshots/package-a-icon-desktop-2026-12-28.png`,
  `package-a-icon-mobile-2026-12-28.png` — 5 icon instances, overflow 0
  at 1440px and 390px, no page errors.

## Unproven / pending
- Binary PNGs (favicon-32/apple/PWA/press/plugin) are generated locally;
  GitHub text push cannot carry them, so live PNG icons still need the
  binary upload route. Live SVG favicon + lockup are Package A now.
- Sojib own-screen look/feel check; social avatars (X/LinkedIn/Medium)
  not changed in this batch.
