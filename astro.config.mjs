import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://toyhe.art',
  output: 'static',
  trailingSlash: 'never',
  integrations: [sitemap()],
});
