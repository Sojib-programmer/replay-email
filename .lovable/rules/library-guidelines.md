# Replay Email — Guidelines

## Components

The design system exports these components — import them from `@ws-68942b27c36f942985fb/33e62434-b057-492e-83a7-406eaa3f9331` and compose them before building anything from scratch:

`Badge`, `Button`, `CodeBlock`, `Constants`, `CopyButton`, `CtaBand`, `EmptyState`, `FeatureGrid`, `LiveBadge`, `Logo`, `PageHeader`, `PageHero`, `PlannedBadge`, `PublicPage`, `QueryError`, `SiteFooter`, `SiteHeader`

Per-component details (import stanzas, props, variants, examples) live in `.lovable/rules/libraries/{slug}/components.md` — on disk, not auto-loaded. Read that file or the component source when the name alone isn't enough.

## Theme Files

The design system's theme is delivered through the following files. The author's original source files carry the full wiring the design system needs — variable declarations, framework-specific directives, provider objects, etc. — and are the canonical import target.

- `@ws-68942b27c36f942985fb/33e62434-b057-492e-83a7-406eaa3f9331/styles.css` (source — preferred import)
- `@ws-68942b27c36f942985fb/33e62434-b057-492e-83a7-406eaa3f9331/dist/tokens.css` (auto-generated flat list of CSS custom properties — a raw-values fallback only; does NOT carry framework-specific wiring that the source files above provide)

