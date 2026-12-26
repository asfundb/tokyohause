// The sign-up list: saves addresses on the host, adds them to Resend contacts and emails you.
import { NOTIFY_EMAIL, RESEND_API_KEY } from 'astro:env/server';
import { appendFile, mkdir, readFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';

// Kept outside the app folder so a redeploy doesn't wipe the list.
const FILE = process.env.SIGNUPS_FILE ?? join(homedir(), 'tokyohause-data', 'signups.csv');
// Which products people asked about, one line each. Kept beside the sign-up list.
const INTEREST = join(dirname(FILE), 'interest.csv');
// One line for each free PDF downloaded, without the address.
const DOWNLOADS = join(dirname(FILE), 'downloads.csv');

// Must start with a letter or number, so a cell can't run as a spreadsheet formula.
const EMAIL = /^[a-z0-9][a-z0-9._%+-]*@[a-z0-9-]+(\.[a-z0-9-]+)+$/;

// The tidied address, or null if it doesn't look like one.
export function readEmail(value: FormDataEntryValue | null) {
  const email = String(value ?? '').trim().toLowerCase();
  return email.length <= 254 && EMAIL.test(email) ? email : null;
}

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
async function tell(email: string, alert: { subject: string; text: string }, isNew: boolean) {
  if (!RESEND_API_KEY) return;
  await Promise.all([
    // Needs an API key with full access; a sending-only key can't add contacts.
    isNew && resend('contacts', { email, unsubscribed: false }, 'add the sign-up to Resend contacts'),
    // Resend's shared sender only delivers to the address that owns the Resend account.
    NOTIFY_EMAIL && resend('emails', { from: 'tokyohause <onboarding@resend.dev>', to: NOTIFY_EMAIL, ...alert }, 'send the sign-up alert'),
  ]);
}

// Adds a line unless one already starts the same way. Says whether it was added.
async function addOnce(file: string, start: string, end = '') {
  await mkdir(dirname(file), { recursive: true });
  const existing = await readFile(file, 'utf8').catch((error) => {
    if (error.code === 'ENOENT') return '';
    throw error;
  });
  if (existing.split('\n').some((line) => line.startsWith(start))) return false;
  await appendFile(file, `${start}${new Date().toISOString()}${end}\n`, { mode: 0o600 });
  return true;
}

interface Details {
  // Something they want to hear about when it arrives.
  product?: string;
  option?: string;
  // The free PDF they signed up to download.
  download?: string;
  // Kept with the address, and used as the customer's tag in Shopify.
  source?: string;
}

// Throws if the address couldn't be saved.
export async function saveSignup(email: string, { product = '', option = '', download, source }: Details = {}) {
  const isNew = await addOnce(FILE, `${email},`, source ? `,${source}` : '');
  const isNewInterest = product ? await addOnce(INTEREST, `${email},${product},${option},`) : false;
  if (!isNew && !isNewInterest) return;
  const wanted = [product, option].filter(Boolean).join(', ');
  const alert = wanted
    ? { subject: `Notify me: ${wanted}`, text: `${email} wants to know when ${wanted} arrives.` }
    : { subject: 'New sign-up on tokyohause', text: download ? `${email} signed up to download ${download}.` : `${email} just signed up.` };
  // Not awaited, so the visitor isn't kept waiting for Resend.
  void tell(email, alert, isNew);
}

// Shows which PDFs are popular. A failure must not stop the download.
export async function countDownload(slug: string, size: string) {
  try {
    await mkdir(dirname(DOWNLOADS), { recursive: true });
    await appendFile(DOWNLOADS, `${slug},${size},${new Date().toISOString()}\n`, { mode: 0o600 });
  } catch (error) {
    console.error('Could not count the download', error);
  }
}
