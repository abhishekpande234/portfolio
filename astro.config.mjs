import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';

// The canonical URL feeds the sitemap, Open Graph tags and structured data.
// Set SITE_URL once you have a domain. Until then Vercel and Cloudflare Pages
// provide a preview URL, which is used as a fallback.
const site =
  process.env.SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL && `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`) ||
  process.env.CF_PAGES_URL ||
  'http://localhost:4321';

export default defineConfig({
  site,
  integrations: [mdx(), sitemap()],
  vite: { plugins: [tailwindcss()] },
  build: { inlineStylesheets: 'auto' },
});
