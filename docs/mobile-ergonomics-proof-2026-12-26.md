# Mobile ergonomics — proof, 26 Dec 2026

Commit `ac9fbe96d32720b07d326267b875960ba1703425`, deployed in Lovable
deployment `299e60a5` (head `306c0e2`, includes this commit + API-fix proof doc).

## Built
- Hero pricing run-on string → 4 badge pills (Free trial 200/no card,
  Launch $9/10,000, Starter $19/50,000, Growth $49/200,000); dashboard mock
  now starts inside the first mobile fold.
- New `ScrollTable` (src/components/scroll-table.tsx): mobile-only
  "Swipe…" hint + right-edge fade, pointer-events-none. Applied to home
  compare, /compare both matrices, dashboard DNS records table.
- ProofWall compact on mobile (36px chips, tighter padding/gaps, one-line
  centre summary); desktop size restored at sm.
- Home section spacing py-14 → py-10 on mobile; hero py-16/gap-12 → py-10/gap-8.
- FAQ summaries 44px touch targets.
- Dashboard: emails search + domains form labels/select no longer force
  224px min-width on phones (w-full min-w-0, sm:min-w-56); emails table
  hides Sent column below sm, narrower To column; mailbox folder nav
  snap-scroll with padding.

## Proof
- Tests 262/262 (39 files) incl. new mobile-ergonomics 5/5; tsc clean;
  production build green, no zero-byte output.
- Live https://replay.email/ + /compare 200; SSR contains "Pricing at a
  glance", pill text, "Swipe to compare", "Swipe to compare all providers",
  Powered by Replay.
- Screenshots (local dev render of same source; headless egress to live is
  blank on this VM): docs/screenshots/mobile-home-2026-12-26.png,
  mobile-home-proofwall-2026-12-26.png, mobile-compare-2026-12-26.png,
  desktop-home-2026-12-26.png. Measured scrollWidth == innerWidth at
  390px and 1280px (no horizontal overflow).

## Unproven
- Signed-in dashboard mobile click-through in Sojib's Chrome (mailbox
  folders, emails table, domains DNS swipe).
- Mobile page is still long by design (12 sections); accordions for
  secondary sections not done — spacing/pills/cues were this batch.
