---
title: "Zero-Backend Publishing Notes"
description: "How one static repository on GitHub or GitLab Pages handles essays, presentations, games, and full-text search without external services."
date: 2026-11-24
gear: md
tags: ["static-sites", "architecture", "pagefind"]
---

Eliminating external services forces healthy architectural discipline. Instead of wiring together a hosted CMS, a third-party search SaaS, and an external slide platform, every piece of the site lives in plain version-controlled files.

## Build-Time Work vs. Browser-Time Work

Static hosting does not cap interactivity—it simply shifts computation into two places you completely own:

- **Build time (CI):** Astro compiles Markdown and MDX into static HTML, splits slide decks on `---` rules via a 20-line rehype plugin, generates RSS and sitemaps, and runs Pagefind to emit a chunked WebAssembly search index right beside the pages.
- **Browser time (Client):** Three.js renders the interactive 3D wireframe residence, HTML5 Canvas runs mini-games, Web Audio synthesizes tactile feedback, and `localStorage` remembers preferences and high scores.

## Zero-JS Reading Routes

This post is written in plain `.md` (Gear 1). It imports zero React components and ships no client-side framework bundle—proving that rich interactive wings and instant plain-text writing can share the exact same repository without taxing each other.
