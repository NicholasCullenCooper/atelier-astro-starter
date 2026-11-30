# AGENTS.md — Repository Conventions for AI Maintainers

This repository is a **100% static, zero-backend** personal website built with **Astro 5 + TypeScript + Tailwind CSS v4 + React islands + MDX + Three.js**, deployable to GitHub Pages or GitLab Pages. Follow these rules on every change.

## 1. Hard Architectural Constraints
- **Zero external services:** Never add external APIs, hosted CMSs, Google Fonts CDNs, SaaS search, analytics scripts, or server-side endpoints. Use build-time tools (`pagefind`, static JSON endpoints, self-hosted `.woff2` fonts in `src/assets/fonts/`) and browser APIs (`localStorage`, Canvas, WebGL, Web Audio).
- **100% permissive open-source (MIT/Apache/BSD) dependencies only:** Never install proprietary or restricted-license libraries (no GSAP). Use **Anime.js v4** (MIT), **Motion** (MIT), **Three.js** (MIT), **@xyflow/react** (MIT), and native CSS / Astro `<ClientRouter />`.
- **Single-branch discipline:** Keep all themes, heroes, and features on `main` behind build-time config (`src/config/site.ts`) rather than maintaining diverging aesthetic branches.
- **Asset budget (< 1 GB total site):** Compress raster images to WebP/AVIF, Draco/KTX2-compress any `.glb` models in `public/models/`, and keep game bundles lean.
- **Deploy workflow stays disabled until requested:** Keep `.github/templates/deploy-pages.yml` outside `.github/workflows/` unless explicitly asked to enable GitHub Pages deployment.

## 2. Build-Time Theme & Hero Configuration (`src/config/site.ts`)
All visual themes and homepage heroes live on `main` and are selected at **build time** so only one hero and one WebGL context ever mount on `/`:
- **Themes** (modular CSS files in `src/styles/themes/`, applied via `data-aesthetic` on `<html>`):
  - `bauhaus-farm` (`src/styles/themes/bauhaus-farm.css`) — Swiss typography-forward, Drafting Vellum, Bauhaus primary accents, sharp `0px` corners, Cyanotype Blueprint dark mode.
  - `solarpunk-farm` (`src/styles/themes/solarpunk-farm.css`) — Sunlit Limestone, Terracotta / Verdigris / Honey Amber, pill controls, Firefly Night mode.
  - `atelier-shader` (`src/styles/themes/atelier-shader.css`) — Minimal studio paper & crisp monochrome editorial palette.
- **Heroes** (conditionally rendered in `src/pages/index.astro`, with all 3D heroes built on the shared `src/lib/three/` toolkit):
  - `bauhaus-farm` → `src/components/BauhausFarm.astro` (FLW × Bauhaus blueprint farm, `Model [M]` / `Blueprint [B]` / `Drafting [W]`, `Explode [E]`, `Ortho [O]`, `PNG [P]`, 3D Heliodon sun arch & Cardinal Compass).
  - `solarpunk-farm` → `src/components/SolarpunkHomestead.astro` (sculpted terraced valley, GLSL water, instanced wind-animated grass, local-time Sun Arc, `Ortho [O]`, `PNG [P]`, Cardinal Compass).
  - `shader` → `src/components/ShaderHero.astro` (full-bleed GLSL fragment shader: `Topography`, `Flow Field`, `Dither`).
  - `blueprint-house` → `src/components/BlueprintHouse.astro` (Fallingwater-inspired 3D wireframe residence, `Explode [E]`, `Ortho [O]`, `PNG [P]`, Cardinal Compass).
  - `orrery` → `src/components/OrreryObservatory.astro` (steampunk mechanical brass orrery & refractor with `Drive` speed dial, interlocking toothed gears, `Brass [M]` / `Chart [B]` / `Patent [W]`, `Explode [E]`, `Ortho [O]`, `PNG [P]`).
- **Composable 3D Toolkit (`src/lib/three/` + `docs/3d-hero-playbook.md`):**
  - `src/lib/three/stage.ts` (`createArchitecturalStage` — WebGL setup, ACES Filmic, 2048×2048 soft shadows, optional `alpha`, Perspective ↔ Orthographic Axonometric toggle, damped orbit presets, raycast picking, `ResizeObserver`, `exportPng`, `dispose`).
  - `src/lib/three/textures.ts` (procedural zero-asset `CanvasTexture` generators: limestone, solar PV, timber, glass grid, glow sprite, brushed brass, board-formed concrete, halftone print plate).
  - `src/lib/three/primitives.ts` (`addOutlinedMesh`, `registerExplodable`, `createCardinalCompass`, `createHeliodonRig`, `createGearMesh`).
  - Follow `docs/3d-hero-playbook.md` when adding new 3D heroes or interactive stages.
- **Switching:** Edit `DEFAULT_THEME` / `DEFAULT_HERO` in `src/config/site.ts`, or override via env vars:
  - `SITE_THEME=solarpunk-farm npm run dev`
  - `SITE_THEME=bauhaus-farm SITE_HERO=shader npm run build`
- **Rule:** Never render multiple WebGL hero components simultaneously on `/` (even with `hidden`); always gate them at build time via `siteConfig.hero`.

## 3. Three Authoring Gears
1. **Plain Markdown (`.md`)** in `src/content/blog/` or `src/content/slides/` — ships 0 KB JS.
2. **Interactive MDX (`.mdx`)** in `src/content/blog/` or `src/content/slides/` — import interactive islands from `src/components/` with `client:visible` or `client:load`.
3. **Full Custom Routes (`.astro`)** in `src/pages/blog/`, `src/pages/slides/`, or `src/pages/games/` — use whenever a piece needs bespoke layout, custom grids, or standalone interaction.

## 4. Core Interactive Primitives & Data Sources
- **Blog & Essays (`BaseLayout.astro`, `src/pages/blog/index.astro`, `src/pages/blog/[...slug].astro`):**
  - Frontmatter supports `stage` (`sketch` | `study` | `monograph`), `updatedDate`, `epistemicStatus`, `gear`, and `tags`, with instant stage filtering on `/blog`.
  - Automatic build-time backlinks via `src/lib/backlinks.ts` ("Referenced in" footer) and build-time Swiss OG social cards via `src/pages/og/[...slug].svg.ts`.
  - Sticky rail Reading Controls (font size, Sans/Serif/Mono, Focus Mode, opt-in Web Audio SFX via `src/lib/tactile-audio.ts`), desktop right-margin sidenotes (`src/components/Sidenote.astro`), and Gwern-style hover link previews (`src/components/LinkPreview.astro` + `src/pages/link-previews.json.ts`).
  - Reusable MDX primitives: `Figure.astro` (Distill-style `width="wide"`/`"full"` breakouts using `overflow: clip` so nested `position: sticky` stages work cleanly), `CompareSlider.tsx`, `InteractiveLab.tsx`, `ReactiveProseLab.tsx` (`<ScrubNumber />`), `ProseDiagramLink.tsx`, `ScrollyEssay.tsx`, `Scrolly3D.tsx`, and `ModelStage.astro` (`.glb` viewer).
- **Explorable Graphs (`@xyflow/react` + `src/components/graphs/` + `src/styles/xyflow-atelier.css`):**
  - `StateMachineExplorer.tsx` — Executable finite-state machine with 4-way orthogonal routing (`smoothstep`), time-travel trace scrubber, `Auto-Walk`, `interaction` (`'locked' | 'explore'`), and optional `syncKey` for dual-window slide sync.
  - `DataflowWorkbench.tsx` — Rewireable pipeline simulator (drag handles to connect, click edges to cut, inline node sliders, live p95 latency & overload telemetry).
  - `ScrollyGraph.tsx` — Sticky scroll-driven XYFlow walkthrough with `IntersectionObserver` camera choreography, spotlight dimming, live per-step telemetry badges, and `Guided Camera` / `Unlocked: Pan/Drag` toggle.
  - **XYFlow v12 rules:** Import `'@xyflow/react/dist/style.css'` directly in TSX (not via CSS `@import`), always manage nodes with `useNodesState` so internal `measured` dimensions are preserved, use distinct `s-*`/`t-*` handle IDs on multi-port nodes, and set `zoomOnScroll={false}` inside essays.
- **Presentations (`src/layouts/SlideLayout.astro` + `src/components/slides/`):**
  - Locked `1280×720` keynote **Fit** stage (`Fit` toggle, ON by default via `ResizeObserver` so Presenter Console and audience displays share identical layout and pixel-accurate coordinates), `---` slide splits (`src/lib/slide-sections.mjs`), FLIP Auto-Animate (`data-morph`), progressive fragment builds (`data-step`), Dual-Window Presenter Console (`W` via `BroadcastChannel` + `localStorage` fallback), synced Draw (`D`/`1-3`/`Z`/`C`), Laser (`L`), Spotlight (`X`), and draggable PiP Webcam (`C` — expands full-frame on Blackout `B` when camera is on), Spatial Blueprint Canvas (`M`), 2D vertical deep-dive branching (`↓`/`↑` via `data-branch-slide` & `data-jump`), Blackout (`B`), Handout Scroll Mode (`V`), Fullscreen (`F`), Grid Overview (`G`), Speaker Notes + Talk Timer (`S`), and `MagicMoveCode.tsx`.
  - Reusable slide primitives: `SlideSplit.astro`, `SlideMetric.astro`, `SlideQuote.astro`, `SlideGrid.astro`, `Slide3DStage.astro` (persistent Three.js stage synced to `slideviewer:change`), and `src/lib/slide-sync.ts` (dual-window sync for live interactive islands).
- **Global Command Palette (`src/components/SiteSearch.astro`):**
  - Triggered via `⌘K` / `Ctrl+K`; supports keyboard navigation (`↑`/`↓`/`Enter`), site actions (lighting, grid, random post, copy URL), instant static index search in dev/prod, and Pagefind full-text hits in prod builds.
- **Mini-Games (`src/data/games.ts` + `src/layouts/GameLayout.astro` + `src/pages/games/`):**
  - Static Arcade index (`src/pages/games/index.astro`) with architectural SVG previews and live `localStorage` personal-best hydration, plus a shared top game switcher in `GameLayout.astro`.
  - In-repo games: `Sungrid` (Freeform + Daily Seeded outcrops, live synergy badges, Undo `Z`), `Cantilever` (beam stacking + Blueprint PNG export), and `Lightwell` (6×6 architectural daylight/louver optics puzzle with 5 floorplans + Daily Seed). Drop standalone static builds in `public/games/<slug>/` if needed.
- **JSON-Driven Lists (`/reading` & `/resources`):**
  - Data lives in `src/data/reading.json` and `src/data/resources.json`.
  - `/reading` features a pinned Currently Reading shelf, **List / Grid** views, generative Swiss covers, and rich filters.
  - `/resources` features a pinned Essential Workbench strip, **List / Grid** views, category/format/`#tag`/`★ Essentials` filters, one-click copyable CLI/config snippets, and `/` search focus.
  - Both pages provide localhost-only `+ Add` forms (`src/scripts/reading.js`, `src/scripts/resources.js`) that export updated JSON files ready to save into `src/data/`.

## 5. Route Isolation & Cleanup
- Blog & index pages use `BaseLayout.astro`; slide decks use `SlideLayout.astro`; games use `GameLayout.astro`. Never leak slide/game global keyboard shortcuts into articles.
- Because Astro `<ClientRouter />` persists across navigations, all custom elements and scripts must clean up event listeners and `requestAnimationFrame` loops via `AbortController` in `disconnectedCallback()` and guard registrations with `if (!customElements.get(...))`.
- Always respect `prefers-reduced-motion: reduce` and use `sitePath()` (`src/lib/site.ts`) for internal links so subpath deployments (e.g. GitHub Pages project URLs) work cleanly.
