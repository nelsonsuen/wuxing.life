import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';

const siteUrl = (process.env.PUBLIC_SITE_URL || 'https://wuxing.life').replace(/\/+$/, '');

export default defineConfig({
  site: siteUrl,
  trailingSlash: 'never',
  devToolbar: {
    enabled: false,
  },
  build: {
    inlineStylesheets: 'always',
  },
  integrations: [
    react(),
    mdx(),
    sitemap({
      // Keep internal v2 concepts, draft template previews, and draft skeleton pages out of search sitemaps.
      filter: (page) =>
        !page.includes('/v2') &&
        !page.includes('sample-five-elements-draft') &&
        !page.endsWith('/methodology') &&
        !page.endsWith('/about') &&
        !page.endsWith('/privacy'),
      changefreq: 'weekly',
      priority: 0.8,
      lastmod: new Date(),
    }),
  ],
  vite: {
    plugins: [tailwindcss()],
    optimizeDeps: {
      include: [
        'react',
        'react-dom',
        'react/jsx-runtime',
        'react/jsx-dev-runtime',
        'lucide-react',
      ],
    },
  },
});
