// Turns the sign-up list into a file for Shopify admin, under Customers > Import.
// Usage: node scripts/signups-to-shopify.mjs signups.csv
import { readFileSync, writeFileSync } from 'node:fs';

const source = process.argv[2];
if (!source) {
  console.error('Give the sign-up file downloaded from Hostinger: node scripts/signups-to-shopify.mjs signups.csv');
  process.exit(1);
}
const emails = [...new Set(readFileSync(source, 'utf8').split('\n').map((line) => line.split(',')[0].trim()).filter((value) => value.includes('@')))];
const rows = emails.map((email) => `${email},yes,coming-soon`);
writeFileSync('shopify-customers.csv', ['Email,Accepts Email Marketing,Tags', ...rows, ''].join('\n'), { mode: 0o600 });
console.log(`${emails.length} sign-ups written to shopify-customers.csv`);
