import type { APIRoute } from 'astro';
import { COMING_SOON, NOTIFY_EMAIL, RESEND_API_KEY } from 'astro:env/server';
import { appendFile, mkdir, readFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';

export const prerender = false;

// Kept outside the app folder so a redeploy doesn't wipe the list.
const FILE = process.env.SIGNUPS_FILE ?? join(homedir(), 'tokyohause-data', 'signups.csv');

// Must start with a letter or number, so a cell can't run as a spreadsheet formula.
const EMAIL = /^[a-z0-9][a-z0-9._%+-]*@[a-z0-9-]+(\.[a-z0-9-]+)+$/;

// Emails you about a new sign-up. The address is already saved, so a failure here only gets logged.
async function notify(email: string) {
  if (!RESEND_API_KEY || !NOTIFY_EMAIL) return;
  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { authorization: `Bearer ${RESEND_API_KEY}`, 'content-type': 'application/json' },
      // Resend's shared sender only delivers to the address that owns the Resend account.
      body: JSON.stringify({ from: 'tokyohause <onboarding@resend.dev>', to: NOTIFY_EMAIL, subject: 'New sign-up on tokyohause', text: `${email} just signed up.` }),
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) console.error('Could not send the sign-up alert', response.status, await response.text());
  } catch (error) {
    console.error('Could not send the sign-up alert', error);
  }
}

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

  const success = COMING_SOON === 'true'
    ? 'You’re on the list. We’ll email you when we open.'
    : 'You’re on the list. We’ll be in touch with news from the shop.';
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
      // Not awaited, so the visitor isn't kept waiting for the email.
      void notify(email);
    }
  } catch (error) {
    console.error('Could not save signup', error);
    return reply(500, 'We couldn’t save your email just now. Please try again in a few minutes.');
  }

  return reply(200, success);
};
