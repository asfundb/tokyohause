// Shared by the scripts that make the free PDFs: fonts, footer and printing through Google Chrome.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const CHROME = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const root = fileURLToPath(new URL('../../', import.meta.url));
const logo = readFileSync(join(root, 'scripts/printables/logo.svg'), 'utf8');

export const font = (path) => pathToFileURL(join(root, 'node_modules/@fontsource', path)).href;
export const range = (count) => Array.from({ length: count }, (_, i) => i);
export const footer = (note = '') => `<footer>${logo}${note && `<span>${note}</span>`}<span>tokyohause.com</span></footer>`;

// Takes [slug, (size) => html] pairs and writes src/printables/<slug>-<size>.pdf for A4 and A5.
export function makePdfs(items) {
  const work = mkdtempSync(join(tmpdir(), 'printables-'));
  for (const size of ['a4', 'a5']) {
    for (const [slug, html] of items) {
      const page = join(work, `${slug}-${size}.html`);
      const out = join(root, 'src/printables', `${slug}-${size}.pdf`);
      writeFileSync(page, html(size));
      execFileSync(CHROME, ['--headless=new', '--disable-gpu', '--allow-file-access-from-files', `--user-data-dir=${join(work, 'chrome')}`, '--no-pdf-header-footer', `--print-to-pdf=${out}`, pathToFileURL(page).href], { stdio: 'ignore', timeout: 60000 });
      console.log(out);
    }
  }
  rmSync(work, { recursive: true, force: true });
}
