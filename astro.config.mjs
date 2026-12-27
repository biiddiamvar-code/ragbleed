import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://www.ragbleed.com',
  integrations: [
    sitemap({
      // Post-submit pages have no search value.
      filter: (page) => !/\/(thank-you|welcome)\/?$/.test(page),
    }),
  ],
});
