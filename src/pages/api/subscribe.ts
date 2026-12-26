import type { APIRoute } from 'astro';
import { COMING_SOON } from 'astro:env/server';
import { readEmail, saveSignup } from '../../lib/signups';

export const prerender = false;

// Only plain text reaches the spreadsheet: no commas, line breaks or formula characters.
const plain = (value: FormDataEntryValue | null) =>
  String(value ?? '').replace(/[^\p{L}\p{N} .'’&/()+-]/gu, '').replace(/^[^\p{L}\p{N}]+/u, '').trim().slice(0, 100);

export const POST: APIRoute = async ({ request }) => {
  const wantsJson = request.headers.get('accept')?.includes('application/json');
  const reply = (status: number, message: string) =>
    wantsJson
      ? Response.json({ message }, { status })
      : new Response(`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>tokyohause</title><p>${message}</p><p><a href="/">Back to tokyohause</a></p>`, {
          status,
          headers: { 'content-type': 'text/html; charset=utf-8' },
        });

  const form = await request.formData().catch(() => null);
  if (!form) return reply(400, 'Enter your email address and try again.');

  const product = plain(form.get('product'));
  const option = plain(form.get('option'));
  const success = product
    ? `Thanks. We’ll email you when ${product} arrives.`
    : COMING_SOON === 'true'
      ? 'You’re on the list. We’ll email you when we open.'
      : 'You’re on the list. We’ll be in touch with news from the shop.';
  // Hidden field that only bots fill in.
  if (form.get('website')) return reply(200, success);

  const email = readEmail(form.get('email'));
  if (!email) return reply(400, 'That email address doesn’t look right. Check it and try again.');

  try {
    await saveSignup(email, { product, option });
  } catch (error) {
    console.error('Could not save signup', error);
    return reply(500, 'We couldn’t save your email just now. Please try again in a few minutes.');
  }

  return reply(200, success);
};
