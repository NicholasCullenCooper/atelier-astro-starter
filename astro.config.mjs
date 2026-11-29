import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  // Update to your GitHub Pages or GitLab Pages URL (or custom domain)
  site: 'https://username.github.io',
  // If deploying to https://username.github.io/<repo-name>, uncomment base:
  // base: '/repo-name',
  output: 'static',
  integrations: [react(), mdx(), sitemap()],
  vite: {
    plugins: [tailwindcss()],
  },
});
