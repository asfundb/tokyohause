// Turns the sign-up list into a file for Shopify admin, under Customers > Import.
// Usage: node scripts/signups-to-shopify.mjs signups.csv
import { readFileSync, writeFileSync } from 'node:fs';

const source = process.argv[2];
if (!source) {
  console.error('Give the sign-up file downloaded from Hostinger: node scripts/signups-to-shopify.mjs signups.csv');
  process.exit(1);
}
// Each line is email,date and, for people who came for a free PDF, a third column used as their tag.
const people = new Map(
  readFileSync(source, 'utf8').split('\n')
    .map((line) => line.trim().split(','))
    .filter(([email]) => email.includes('@'))
    .map(([email, , tag]) => [email.trim(), tag || 'coming-soon']),
);
const rows = [...people].map(([email, tag]) => `${email},yes,${tag}`);
writeFileSync('shopify-customers.csv', ['Email,Accepts Email Marketing,Tags', ...rows, ''].join('\n'), { mode: 0o600 });
console.log(`${people.size} sign-ups written to shopify-customers.csv`);
