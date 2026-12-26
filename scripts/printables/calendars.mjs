// Makes the yearly and monthly calendar PDFs in A4 and A5, using Google Chrome.
// Usage: node scripts/printables/calendars.mjs
// For a new year: change YEAR and HOLIDAYS (from https://www.gov.uk/bank-holidays).
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const YEAR = 2027;
// A third value names the places that have the day off, when it isn't the whole UK.
const HOLIDAYS = {
  '1-1': ['New Year’s Day'],
  '1-4': ['2nd January holiday', 'Scotland'],
  '3-17': ['St Patrick’s Day', 'N. Ireland'],
  '3-26': ['Good Friday'],
  '3-29': ['Easter Monday', 'Not Scotland'],
  '5-3': ['Early May bank holiday'],
  '5-31': ['Spring bank holiday'],
  '7-12': ['Battle of the Boyne', 'N. Ireland'],
  '8-2': ['Summer bank holiday', 'Scotland'],
  '8-30': ['Summer bank holiday', 'Not Scotland'],
  '11-30': ['St Andrew’s Day', 'Scotland'],
  '12-27': ['Christmas Day holiday'],
  '12-28': ['Boxing Day holiday'],
};

const CHROME = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const root = fileURLToPath(new URL('../../', import.meta.url));
const font = (path) => pathToFileURL(join(root, 'node_modules/@fontsource', path)).href;
const logo = readFileSync(join(root, 'scripts/printables/logo.svg'), 'utf8');

const KANJI = ['一', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二'];
const range = (count) => Array.from({ length: count }, (_, i) => i);
const month = (index, year = YEAR) => {
  const first = new Date(Date.UTC(year, index, 1));
  return {
    name: first.toLocaleDateString('en-GB', { month: 'long', timeZone: 'UTC' }),
    offset: (first.getUTCDay() + 6) % 7, // Monday first
    days: new Date(Date.UTC(year, index + 1, 0)).getUTCDate(),
    number: first.getUTCMonth() + 1,
    year: first.getUTCFullYear(),
  };
};

const small = (m, marked) => `<div class="mini">${['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d) => `<i>${d}</i>`).join('')}${range(m.days).map((d) => {
  const holiday = marked && HOLIDAYS[`${m.number}-${d + 1}`];
  const weekend = (d + m.offset) % 7 > 4;
  return `<b class="${weekend ? 'weekend' : ''} ${holiday ? (holiday[1] ? 'some' : 'all') : ''}"${d ? '' : ` style="grid-column:${m.offset + 1}"`}><span>${d + 1}</span></b>`;
}).join('')}</div>`;

const footer = `<footer>${logo}<span>tokyohause.com</span></footer>`;

const yearPage = () => `<section class="page year">
  <header><h1>${YEAR}</h1></header>
  <div class="months">${range(12).map((i) => `<div><h2>${month(i).name}<em lang="ja">${KANJI[i]}月</em></h2>${small(month(i), true)}</div>`).join('')}</div>
  <div class="key">
    <h3>Bank holidays</h3>
    <ul>${Object.entries(HOLIDAYS).map(([date, [name, where]]) => {
      const [m, d] = date.split('-').map(Number);
      return `<li><span>${d} ${month(m - 1).name.slice(0, 3)}</span> ${name}${where ? ` <small>${where}</small>` : ''}</li>`;
    }).join('')}</ul>
    <p><b class="all"><span>1</span></b> Across the UK <b class="some"><span>1</span></b> Some nations only</p>
  </div>
  ${footer}
</section>`;

const monthPage = (index) => {
  const m = month(index);
  const weeks = Math.ceil((m.offset + m.days) / 7);
  return `<section class="page month">
  <header>
    <h1>${m.name}</h1><p><em lang="ja">${KANJI[index]}月</em>${YEAR}</p>
    <aside>${[index - 1, index + 1].map((i) => `<div><h2>${month(i).name}</h2>${small(month(i), false)}</div>`).join('')}</aside>
  </header>
  <div class="heads">${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => `<span>${d}</span>`).join('')}</div>
  <div class="days" style="grid-template-rows:repeat(${weeks},1fr)">${range(weeks * 7).map((cell) => {
    const day = cell - m.offset + 1;
    if (day < 1 || day > m.days) return '<div></div>';
    const holiday = HOLIDAYS[`${m.number}-${day}`];
    return `<div class="${cell % 7 > 4 ? 'weekend' : ''}"><b>${day}</b>${holiday ? `<p>${holiday[0]}${holiday[1] ? `<br><small>${holiday[1]}</small>` : ''}</p>` : ''}</div>`;
  }).join('')}</div>
  <div class="notes">Notes</div>
  ${footer}
</section>`;
};

// Lengths are in --u, 1mm on A4. A5 uses a slightly larger --t for text, so it stays readable.
const html = (size, title, pages) => `<!doctype html><html lang="en-GB"><meta charset="utf-8"><title>${title}</title>
<link rel="stylesheet" href="${font('shippori-mincho/500.css')}">
<link rel="stylesheet" href="${font('zen-kaku-gothic-new/400.css')}">
<link rel="stylesheet" href="${font('zen-kaku-gothic-new/700.css')}">
<style>
@page { size: ${size === 'a4' ? '210mm 297mm' : '148mm 210mm'}; margin: 0; }
:root { --u: ${size === 'a4' ? '1mm' : '0.7047mm'}; --t: ${size === 'a4' ? '1mm' : '0.79mm'}; --ink: #222320; --green: #35665a; --line: #7fa394; }
* { box-sizing: border-box; margin: 0; padding: 0; }
body { color: var(--ink); font: 400 calc(3.4 * var(--t))/1.35 'Zen Kaku Gothic New'; -webkit-print-color-adjust: exact; }
.page { display: flex; flex-direction: column; width: ${size === 'a4' ? 210 : 148}mm; height: ${size === 'a4' ? 297 : 210}mm; padding: calc(15 * var(--u)) calc(15 * var(--u)) calc(11 * var(--u)); break-after: page; overflow: hidden; }
.page:last-child { break-after: auto; }
h1, h2, em { font-family: 'Shippori Mincho'; font-weight: 500; font-style: normal; }
em { color: var(--green); }
footer { display: flex; justify-content: space-between; align-items: center; margin-top: calc(6 * var(--u)); font-size: calc(2.7 * var(--t)); }
footer svg { height: calc(3.1 * var(--t)); }
.mini { display: grid; grid-template-columns: repeat(7, 1fr); text-align: center; }
.mini i { font-style: normal; color: var(--green); }
.mini b { font-weight: 400; }
.weekend { color: var(--green); }

.year h1 { font-size: calc(22 * var(--u)); line-height: 1; letter-spacing: -0.02em; margin-left: calc(-1 * var(--u)); }
.months { flex: 1; display: grid; grid-template-columns: repeat(3, 1fr); grid-template-rows: repeat(4, 1fr); gap: calc(2.5 * var(--u)) calc(9 * var(--u)); margin-top: calc(6 * var(--u)); }
.months h2 { display: flex; justify-content: space-between; align-items: baseline; padding-bottom: calc(1 * var(--u)); margin-bottom: calc(1.2 * var(--u)); border-bottom: 0.2mm solid var(--line); font-size: calc(5 * var(--t)); line-height: 1.2; }
.months em { font-size: calc(3.3 * var(--t)); }
.year .mini { font-size: calc(3.1 * var(--t)); }
.year .mini i { font-size: calc(2.4 * var(--t)); line-height: calc(4.6 * var(--u)); }
.year .mini b { line-height: calc(5.4 * var(--u)); }
.year b span { display: inline-block; width: calc(5.1 * var(--u)); height: calc(5.1 * var(--u)); line-height: calc(5.1 * var(--u)); border-radius: 50%; text-align: center; }
.year b.all span { background: var(--ink); color: #fff; }
.year b.some span { box-shadow: inset 0 0 0 0.25mm var(--ink); color: var(--ink); }
.key { display: grid; grid-template-columns: 1fr auto; gap: calc(2 * var(--u)) 0; margin-top: calc(4 * var(--u)); padding-top: calc(3 * var(--u)); border-top: 0.2mm solid var(--line); font-size: calc(2.6 * var(--t)); }
.key h3 { font-size: calc(3 * var(--t)); }
.key ul { grid-column: 1 / -1; grid-row: 2; columns: 3; column-gap: calc(6 * var(--u)); list-style: none; }
.key li { break-inside: avoid; white-space: nowrap; line-height: 1.6; }
.key li span { display: inline-block; width: calc(10.5 * var(--t)); font-weight: 700; }
.key small { font-size: 0.88em; color: var(--green); }
.key b { font-weight: 400; margin-left: calc(4 * var(--u)); }

.month header { position: relative; display: flex; align-items: flex-end; gap: calc(5 * var(--u)); height: calc(31 * var(--u)); }
.month h1 { font-size: calc(17 * var(--u)); line-height: 0.95; letter-spacing: -0.015em; margin-left: calc(-0.6 * var(--u)); }
.month header > p { font-size: calc(3.6 * var(--t)); line-height: 1.35; }
.month header em { display: block; font-size: calc(4.2 * var(--t)); }
.month aside { display: flex; gap: calc(6 * var(--u)); margin-left: auto; align-self: flex-start; }
.month aside > div { width: calc(29 * var(--u)); }
.month aside h2 { font-size: calc(3 * var(--t)); line-height: 1.3; }
.month aside .mini { font-size: calc(2.3 * var(--t)); line-height: calc(3.5 * var(--u)); }
.heads { display: grid; grid-template-columns: repeat(7, 1fr); margin-top: calc(6 * var(--u)); font-size: calc(3 * var(--t)); font-weight: 700; }
.heads span { padding: 0 0 calc(1.5 * var(--u)) calc(1.8 * var(--u)); }
.heads span:nth-child(n + 6) { color: var(--green); }
.days { flex: 1; display: grid; grid-template-columns: repeat(7, 1fr); border: solid var(--line); border-width: 0.2mm 0 0 0.2mm; }
.days > div { min-width: 0; padding: calc(1.4 * var(--u)) calc(1.8 * var(--u)); border: solid var(--line); border-width: 0 0.2mm 0.2mm 0; }
.days b { display: block; font: 500 calc(5.2 * var(--t))/1.1 'Shippori Mincho'; }
.days p { margin-top: calc(1 * var(--u)); font-size: calc(2.45 * var(--t)); line-height: 1.25; color: var(--ink); }
.days small { font-size: 1em; color: var(--green); }
.notes { height: calc(27 * var(--u)); padding-top: calc(3.5 * var(--u)); font-size: calc(3 * var(--t)); font-weight: 700; }
</style>${pages.join('')}</html>`;

const work = mkdtempSync(join(tmpdir(), 'calendars-'));
for (const size of ['a4', 'a5']) {
  for (const [slug, title, pages] of [
    [`${YEAR}-year-calendar`, `${YEAR} year calendar`, [yearPage()]],
    [`${YEAR}-monthly-calendar`, `${YEAR} monthly calendar`, range(12).map(monthPage)],
  ]) {
    const page = join(work, `${slug}-${size}.html`);
    const out = join(root, 'src/printables', `${slug}-${size}.pdf`);
    writeFileSync(page, html(size, `${title} | tokyohause`, pages));
    execFileSync(CHROME, ['--headless=new', '--disable-gpu', '--allow-file-access-from-files', `--user-data-dir=${join(work, 'chrome')}`, '--no-pdf-header-footer', `--print-to-pdf=${out}`, pathToFileURL(page).href], { stdio: 'ignore', timeout: 60000 });
    console.log(out);
  }
}
rmSync(work, { recursive: true, force: true });
