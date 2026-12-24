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
      // Set COMING_SOON to true to hide the shop. See src/middleware.ts.
      COMING_SOON: envField.string({ context: 'server', access: 'secret', optional: true }),
      PREVIEW_KEY: envField.string({ context: 'server', access: 'secret', optional: true }),
      // Both set: each new sign-up is emailed to NOTIFY_EMAIL through resend.com.
      RESEND_API_KEY: envField.string({ context: 'server', access: 'secret', optional: true }),
      NOTIFY_EMAIL: envField.string({ context: 'server', access: 'secret', optional: true }),
      // Buying stays off, with "Notify me" in its place, until this is true.
      SHOP_OPEN: envField.string({ context: 'server', access: 'secret', optional: true }),
      SHOPIFY_STORE_DOMAIN: envField.string({ context: 'server', access: 'secret', optional: true }),
      SHOPIFY_PRIVATE_TOKEN: envField.string({ context: 'server', access: 'secret', optional: true }),
      // The hosted sign-in page from Shopify admin, under Settings > Customer accounts.
      SHOPIFY_ACCOUNT_URL: envField.string({ context: 'server', access: 'secret', optional: true }),
    },
  },
  // Listen on all interfaces so the host's proxy can reach the app.
  server: { host: true },
});
