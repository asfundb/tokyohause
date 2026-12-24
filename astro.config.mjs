// @ts-check
import { defineConfig } from 'astro/config';
import node from '@astrojs/node';

export default defineConfig({
  site: 'https://tokyohause.com',
  adapter: node({ mode: 'standalone' }),
  security: {
    // Lets the no-JavaScript form post work behind the host's proxy.
    allowedDomains: [{ hostname: 'tokyohause.com' }, { hostname: 'www.tokyohause.com' }],
  },
  devToolbar: { enabled: false },
  // Listen on all interfaces so the host's proxy can reach the app.
  server: { host: true },
});
