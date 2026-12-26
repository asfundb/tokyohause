import type { APIRoute } from 'astro';
import { printables, READER_COOKIE, readPrintable } from '../../../lib/printables';
import { countDownload } from '../../../lib/signups';

export const prerender = false;

export const GET: APIRoute = async ({ params, cookies, redirect }) => {
  const printable = printables.find(({ slug }) => slug === params.slug);
  if (!printable) return redirect('/free');
  if (!cookies.has(READER_COOKIE)) return redirect(`/free/${printable.slug}#get`);
  const file = await readPrintable(printable.slug, params.size ?? '');
  if (!file) return redirect(`/free/${printable.slug}`);

  await countDownload(printable.slug, params.size!);
  return new Response(new Uint8Array(file), {
    headers: {
      'content-type': 'application/pdf',
      'content-disposition': `attachment; filename="tokyohause-${printable.slug}-${params.size}.pdf"`,
      'cache-control': 'private, no-store',
    },
  });
};
