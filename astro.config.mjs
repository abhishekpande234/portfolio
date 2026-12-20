import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';

// The canonical URL feeds the sitemap, Open Graph tags and structured data.
// Set SITE_URL (for example in Vercel's environment variables) when you move to a custom domain.
const site = process.env.SITE_URL || 'https://abhishekpande.vercel.app';

export default defineConfig({
  site,
  integrations: [mdx(), sitemap()],
  vite: { plugins: [tailwindcss()] },
  build: { inlineStylesheets: 'auto' },
});
