import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import slideSections from './src/lib/slide-sections.mjs';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  // Update to your GitHub Pages or GitLab Pages URL (or custom domain)
  site: 'https://username.github.io',
  // If deploying to https://username.github.io/<repo-name>, uncomment base:
  // base: '/repo-name',
  output: 'static',
  markdown: { rehypePlugins: [slideSections] },
  integrations: [react(), mdx(), sitemap()],
  vite: {
    // Keep a production build from replacing the running dev server’s React runtime.
    cacheDir: process.env.NODE_ENV === 'production' ? 'node_modules/.vite-build' : 'node_modules/.vite-dev',
    plugins: [tailwindcss()],
  },
});
