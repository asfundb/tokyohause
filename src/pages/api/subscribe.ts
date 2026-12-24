import type { APIRoute } from 'astro';
import { appendFile, mkdir, readFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';

export const prerender = false;

// Kept outside the app folder so a redeploy doesn't wipe the list.
const FILE = process.env.SIGNUPS_FILE ?? join(homedir(), 'tokyohause-data', 'signups.csv');

// Must start with a letter or number, so a cell can't run as a spreadsheet formula.
const EMAIL = /^[a-z0-9][a-z0-9._%+-]*@[a-z0-9-]+(\.[a-z0-9-]+)+$/;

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

  const success = 'You’re on the list. We’ll be in touch with news from the shop.';
  // Hidden field that only bots fill in.
  if (form.get('website')) return reply(200, success);

  const email = String(form.get('email') ?? '').trim().toLowerCase();
  if (email.length > 254 || !EMAIL.test(email)) {
    return reply(400, 'That email address doesn’t look right. Check it and try again.');
  }

  try {
    await mkdir(dirname(FILE), { recursive: true });
    const existing = await readFile(FILE, 'utf8').catch((error) => {
      if (error.code === 'ENOENT') return '';
      throw error;
    });
    if (!existing.split('\n').some((line) => line.startsWith(`${email},`))) {
      await appendFile(FILE, `${email},${new Date().toISOString()}\n`, { mode: 0o600 });
    }
  } catch (error) {
    console.error('Could not save signup', error);
    return reply(500, 'We couldn’t save your email just now. Please try again in a few minutes.');
  }

  return reply(200, success);
};
