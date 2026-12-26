import type { APIRoute } from 'astro';
import { printables, READER_COOKIE, sizesReady } from '../../lib/printables';
import { readEmail, saveSignup } from '../../lib/signups';

export const prerender = false;

// Takes the email for a free PDF, then sends the visitor back to its page to download it.
export const POST: APIRoute = async ({ request, cookies, redirect }) => {
  const form = await request.formData().catch(() => null);
  const printable = printables.find(({ slug }) => slug === form?.get('slug'));
  if (!form || !printable) return redirect('/free', 303);

  const back = (result: string) => redirect(`/free/${printable.slug}?${result}#get`, 303);
  const ready = sizesReady(printable.slug);
  // Hidden field that only bots fill in.
  if (form.get('website')) return back('done=later');

  const email = readEmail(form.get('email'));
  if (!email) return back('error=email');

  try {
    await saveSignup(email, { source: 'free-pdf', ...(ready.length ? { download: printable.title } : { product: `Free PDF ${printable.title}` }) });
  } catch (error) {
    console.error('Could not save signup', error);
    return back('error=save');
  }
  if (!ready.length) return back('done=later');

  cookies.set(READER_COOKIE, 'yes', { path: '/', httpOnly: true, sameSite: 'lax', secure: import.meta.env.PROD, maxAge: 60 * 60 * 24 * 365 });
  const size = ready.find((value) => value === form.get('size')) ?? ready[0];
  return back(`done=${size}`);
};
