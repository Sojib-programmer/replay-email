# Rotating border glow card — 1 Jan 2027

Exact words (Sojib, 1 Jan 2027 18:59 Asia/Dhaka, homepage tab shared):
"Create a parent container for my card with a conic-gradient background and
`overflow: hidden`. Inside, place the card with a solid background that
matches the page exactly, using positioning to leave a consistent gap.
Define a custom property for the angle using `@property`, then apply
keyframes to rotate it three hundred sixty degrees continuously to create
that rotating border glow."

Decoded: implement that exact structure on homepage cards, local proof,
no deploy without Chairman go. Forbidden: empty done.

## Implemented (local, not deployed)

- `src/styles.css`
  - `@property --glow-angle { syntax: "<angle>"; inherits: false; initial-value: 0deg; }`
  - `@keyframes glow-border-rotate { to { --glow-angle: 360deg; } }`
  - `.glow-border` parent: `position: relative; display: flex; overflow: hidden;
    border-radius: 1rem; background: conic-gradient(from var(--glow-angle),
    transparent, var(--primary), var(--mint), transparent …);
    animation: glow-border-rotate 6s linear infinite;`
  - `.glow-border-card` inner: `position: relative; flex: 1;
    margin: var(--glow-gap)` (`--glow-gap: 2px`, consistent every side);
    `background: var(--background)` — solid, the exact page/body background
    token; `border-radius: calc(1rem - var(--glow-gap))`.
  - `prefers-reduced-motion: reduce` → animation none.
  - Browsers without `@property`: static conic edge, no rotation (fallback).
- `src/routes/index.tsx` — homepage guide cards (3 chapters) now
  `Reveal.glow-border` parent → `article.glow-border-card` inner.
  Hero 3D device untouched (tilt scene, wrapping would break it);
  AI-agents gradient CTA untouched (white text on corporate gradient).
- `src/test/glow-border.test.ts` — 4 guard tests.

Note: homepage main carries soft radial ambient glows over the page
background, so inner solid `--background` matches the page base exactly
per instruction; ambient wash does not show through the card.

## Proof (1 Jan 2027 ~19:00 Asia/Dhaka)

- vitest glow-border 4/4 + glass-home 3/3 = 7/7 exit 0.
- `tsc --noEmit` exit 0.
- `vite build` exit 0; built CSS contains `@property --glow-angle`,
  conic-gradient from var(--glow-angle), `animation:6s linear infinite
  glow-border-rotate`, keyframes to 360deg, inner `background:var(--background)`,
  overflow hidden. No zero-byte output found.
- Proof image: `~/workspace/your_files/glow-border-proof-2027-01-01.png`
  (rendered proof card, visually read back; not a live screenshot).

## Unproven / next

- Not pushed/deployed — Chairman deploy go needed, then live rendered
  check + Sojib screen verdict (rotation visible, gap consistent, mobile).
- Live rotation in Sojib Chrome unproven until deploy.
- Count stays 0/5. No send/spend/secret/DB write done.
