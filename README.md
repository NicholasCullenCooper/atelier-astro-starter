# ATELIER // 01 — Architectural Static Personal Site

An all-MIT, zero-backend personal website starter built with **Astro**, **React islands**, **MDX**, **Tailwind CSS v4**, **Anime.js v4**, **Motion**, and **Pagefind**—designed around a **Bauhaus × Frank Lloyd Wright × Swiss International Typographic** aesthetic and ready to deploy to **GitHub Pages** or **GitLab Pages**.

## Quickstart

```bash
npm install
npm run dev
```

Build the static site + Pagefind WebAssembly search index:

```bash
npm run build
npm run preview
```

## Deploying (Zero External Services)

### GitHub Pages

Publishing is disabled. The manual deployment template is stored at `.github/templates/deploy-pages.yml`.

When you choose to publish, commit a `package-lock.json`, configure the site URL and any repository path prefix in both Astro and the site's links, and test the production build. Then move the template to `.github/workflows/deploy.yml`, select **GitHub Actions** in **Settings → Pages**, and run the workflow manually.

### GitLab Pages
1. Update `site` (and `base` if needed) in `astro.config.mjs`.
2. Push to `main`—`.gitlab-ci.yml` builds into `public/` and publishes to GitLab Pages.

## Authoring Gears

- **Gear 1 (Plain `.md`):** Drop Markdown posts in `src/content/blog/` or slide decks in `src/content/slides/`.
- **Gear 2 (Interactive `.mdx`):** Import React, Canvas, or Three.js components directly inside `.mdx` essays or slides (`client:visible` / `client:load`).
- **Gear 3 (Custom `.astro` Escape Hatch):** Build totally bespoke essays, non-linear presentations, or mini-games in `src/pages/blog/`, `src/pages/slides/`, or `src/pages/games/`.
- **Drop-In Standalone Games:** Copy any pre-built HTML5 / WASM / Godot export into `public/games/<slug>/`.
