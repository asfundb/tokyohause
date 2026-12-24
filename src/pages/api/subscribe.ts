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

// A failure here only gets logged: the address is already saved.
async function resend(path: string, body: object, what: string) {
  try {
    const response = await fetch(`https://api.resend.com/${path}`, {
      method: 'POST',
      headers: { authorization: `Bearer ${RESEND_API_KEY}`, 'content-type': 'application/json' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) console.error(`Could not ${what}`, response.status, await response.text());
  } catch (error) {
    console.error(`Could not ${what}`, error);
  }
}

// Adds a new sign-up to your Resend contacts and emails you about it.
async function tell(email: string, wanted: string, isNew: boolean) {
  if (!RESEND_API_KEY) return;
  await Promise.all([
    // Needs an API key with full access; a sending-only key can't add contacts.
    isNew && resend('contacts', { email, unsubscribed: false }, 'add the sign-up to Resend contacts'),
    // Resend's shared sender only delivers to the address that owns the Resend account.
    NOTIFY_EMAIL && resend('emails', { from: 'tokyohause <onboarding@resend.dev>', to: NOTIFY_EMAIL, subject: wanted ? `Notify me: ${wanted}` : 'New sign-up on tokyohause', text: wanted ? `${email} wants to know when ${wanted} arrives.` : `${email} just signed up.` }, 'send the sign-up alert'),
  ]);
}

// Which products people asked about, one line each. Kept beside the sign-up list.
const INTEREST = join(dirname(FILE), 'interest.csv');

// Only plain text reaches the spreadsheet: no commas, line breaks or formula characters.
const plain = (value: FormDataEntryValue | null) =>
  String(value ?? '').replace(/[^\p{L}\p{N} .'’&/()+-]/gu, '').replace(/^[^\p{L}\p{N}]+/u, '').trim().slice(0, 100);

// Adds a line unless one already starts the same way. Says whether it was added.
async function addOnce(file: string, start: string) {
  await mkdir(dirname(file), { recursive: true });
  const existing = await readFile(file, 'utf8').catch((error) => {
    if (error.code === 'ENOENT') return '';
    throw error;
  });
  if (existing.split('\n').some((line) => line.startsWith(start))) return false;
  await appendFile(file, `${start}${new Date().toISOString()}\n`, { mode: 0o600 });
  return true;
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

  const product = plain(form.get('product'));
  const option = plain(form.get('option'));
  const success = product
    ? `Thanks. We’ll email you when ${product} arrives.`
    : COMING_SOON === 'true'
      ? 'You’re on the list. We’ll email you when we open.'
      : 'You’re on the list. We’ll be in touch with news from the shop.';
  // Hidden field that only bots fill in.
  if (form.get('website')) return reply(200, success);

  const email = String(form.get('email') ?? '').trim().toLowerCase();
  if (email.length > 254 || !EMAIL.test(email)) {
    return reply(400, 'That email address doesn’t look right. Check it and try again.');
  }

  try {
    const isNew = await addOnce(FILE, `${email},`);
    const isNewInterest = product ? await addOnce(INTEREST, `${email},${product},${option},`) : false;
    // Not awaited, so the visitor isn't kept waiting for Resend.
    if (isNew || isNewInterest) void tell(email, [product, option].filter(Boolean).join(', '), isNew);
  } catch (error) {
    console.error('Could not save signup', error);
    return reply(500, 'We couldn’t save your email just now. Please try again in a few minutes.');
  }

  return reply(200, success);
};
