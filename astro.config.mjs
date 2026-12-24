// @ts-check
import { defineConfig, envField } from 'astro/config';
import node from '@astrojs/node';

export default defineConfig({
  site: 'https://tokyohause.com',
  adapter: node({ mode: 'standalone' }),
  security: {
    // Lets the no-JavaScript form post work behind the host's proxy.
    allowedDomains: [{ hostname: 'tokyohause.com' }, { hostname: 'www.tokyohause.com' }, { hostname: 'preview.tokyohause.com' }],
  },
  devToolbar: { enabled: false },
  env: {
    schema: {
      // Leave these unset to use the demo catalogue.
      SHOPIFY_STORE_DOMAIN: envField.string({ context: 'server', access: 'secret', optional: true }),
      SHOPIFY_PRIVATE_TOKEN: envField.string({ context: 'server', access: 'secret', optional: true }),
      // The hosted sign-in page from Shopify admin, under Settings > Customer accounts.
      SHOPIFY_ACCOUNT_URL: envField.string({ context: 'server', access: 'secret', optional: true }),
    },
  },
  // Listen on all interfaces so the host's proxy can reach the app.
  server: { host: true },
});
