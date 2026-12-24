// With COMING_SOON=true, visitors get the coming soon page at every address.
// Opening /?preview=PREVIEW_KEY once lets that browser into the shop.
import { createHash } from 'node:crypto';
import { defineMiddleware } from 'astro:middleware';
import { COMING_SOON, PREVIEW_KEY } from 'astro:env/server';

const COOKIE = 'preview';
const hash = (value: string) => createHash('sha256').update(value).digest('hex');
// Stops the host's cache handing one visitor's version of a page to another.
const uncached = (response: Response) => {
  response.headers.set('cache-control', 'private, no-store');
  return response;
};

export const onRequest = defineMiddleware(async ({ url, cookies, redirect }, next) => {
  if (COMING_SOON !== 'true') return url.pathname === '/coming-soon' ? redirect('/') : next();

  const pass = PREVIEW_KEY ? hash(PREVIEW_KEY) : null;
  const given = url.searchParams.get('preview');
  if (pass && given !== null && hash(given) === pass) {
    cookies.set(COOKIE, pass, { path: '/', httpOnly: true, sameSite: 'lax', secure: import.meta.env.PROD, maxAge: 60 * 60 * 24 * 90 });
    return uncached(redirect(url.pathname));
  }
  if (pass && cookies.get(COOKIE)?.value === pass) return uncached(await next());

  if (url.pathname === '/api/subscribe') return next();
  if (url.pathname === '/') return uncached(await next('/coming-soon'));
  if (url.pathname.startsWith('/api/')) return new Response('Not found', { status: 404 });
  return uncached(redirect('/'));
});
