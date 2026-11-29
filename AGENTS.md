# AGENTS.md — Repository Conventions for AI Maintainers

This repository is a **100% static, zero-backend** personal website deployed to GitHub Pages or GitLab Pages. Follow these rules on every change.

## 1. Hard Architectural Constraints
- **Zero external services:** Never add external APIs, hosted CMSs, SaaS search, analytics scripts, or server-side endpoints. Use build-time tools (`pagefind`, `@astrojs/rss`, `@astrojs/sitemap`) and browser APIs (`localStorage`, `IndexedDB`, Canvas, WebGL, Web Audio).
- **100% permissive open-source (MIT/Apache/BSD) dependencies only:** Do not install proprietary or restricted-license animation libraries. Use **Anime.js v4** (MIT) for split-text, SVG path drawing, and scroll timelines, **Motion** (MIT) for React island spring/layout UI, and native CSS / Astro `<ClientRouter />` for baseline motion.
- **Asset budget (< 1 GB total site):** Compress images to WebP/AVIF and keep standalone game bundles tidy.

## 2. Three Authoring Gears
1. **Plain Markdown (`.md`)** in `src/content/blog/` or `src/content/slides/` — ships 0 KB JS.
2. **Interactive MDX (`.mdx`)** in `src/content/blog/` or `src/content/slides/` — import React/Canvas/Three.js components from `src/components/` with `client:visible` or `client:load`.
3. **Full Custom Routes (`.astro`)** in `src/pages/blog/`, `src/pages/slides/`, or `src/pages/games/` — use whenever a piece needs bespoke art direction, custom grids, or non-linear presentation controls.

## 3. Route Isolation
- Blog pages use `BaseLayout.astro` (never import slide or game stylesheets globally).
- Presentations use `SlideLayout.astro` so viewport locking and keyboard shortcuts never leak into articles.
- Mini-games use `GameLayout.astro` (in-repo) or live as static folders in `public/games/<slug>/`.

## 4. Visual System (Bauhaus × Frank Lloyd Wright × Swiss Design)
- **Themes:** `limestone` (`#F3EFE6` paper, `#141413` ink) and `slate` (`#121312` charcoal, `#F3EFE6` ink) via `data-theme`.
- **Accents:** Cherokee Red (`--red`), Bauhaus Cobalt (`--blue`), Ochre Brass (`--ochre`). Use structurally, never as noisy gradients.
- **Typography:** `Space Grotesk` (oversized, tight-tracked display), `Inter` (body), `JetBrains Mono` (coordinates, indices, metadata).
- **Grid:** Exposed 12-column modular grid with `1px` hairlines, `1.5px` structural rules, and asymmetric Prairie-style horizontal cantilevers.
