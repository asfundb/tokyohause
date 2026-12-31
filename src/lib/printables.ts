// The free PDFs. Add one here, then put its files in src/printables/ as
// <slug>-a4.pdf and <slug>-a5.pdf. Until a file is there, the page offers to
// email people when it's ready. The full plan is in docs/free-pdfs.md.
export type PreviewKind = 'year' | 'month' | 'lined' | 'dots' | 'grid' | 'list' | 'daily' | 'station' | 'simple' | 'week';

export interface Printable {
  slug: string;
  title: string;
  summary: string;
  details: string;
  preview: PreviewKind;
  shelf: { href: string; title: string };
}

const notebooks = { href: '/collections/notebooks', title: 'Notebooks and planners' };
const pens = { href: '/collections/pens', title: 'Pens and pencils' };
const paper = { href: '/collections/paper', title: 'Paper and letters' };

export const printables: Printable[] = [
  { slug: '2027-year-calendar', title: '2027 year calendar', summary: 'The whole year on one page.', details: 'All twelve months on a single sheet, with weeks starting on Monday and UK bank holidays marked. Pin it up or tuck it into the back of a notebook.', preview: 'year', shelf: notebooks },
  { slug: '2027-monthly-calendar', title: '2027 monthly calendar', summary: 'Twelve pages, one for each month.', details: 'A page for every month, with weeks starting on Monday, UK bank holidays and room to write in each day.', preview: 'month', shelf: notebooks },
  { slug: 'lined-paper', title: 'Lined paper', summary: 'Narrow, medium and wide lines.', details: 'Three pages in one file: narrow (6mm), medium (7mm) and wide (8mm). Print the one that suits your handwriting.', preview: 'lined', shelf: pens },
  { slug: 'dot-grid-paper', title: 'Dot grid paper', summary: 'Light dots, 5mm apart.', details: 'Dots 5mm apart, light enough to disappear behind your writing. Good for journals, layouts and lettering.', preview: 'dots', shelf: pens },
  { slug: 'grid-paper', title: 'Grid paper', summary: 'A fine 5mm grid.', details: 'A 5mm grid in a fine line, for sketches, sums and neat notes.', preview: 'grid', shelf: pens },
  { slug: 'to-do-list', title: 'To-do list', summary: 'A plain checklist for the day.', details: 'A space for the date, boxes to tick and lines to write on. Nothing else.', preview: 'list', shelf: paper },
  { slug: 'daily-tracker', title: 'Daily tracker', summary: 'One undated page for any day.', details: 'Write in the date and circle the weekday, then fill in your hours, three things to do, habits, sleep, water and mood. Print a fresh page whenever you need one.', preview: 'daily', shelf: notebooks },
  { slug: 'daily-tracker-station', title: 'Station sign daily tracker', summary: 'Your day as a train line.', details: 'An undated page styled like a Japanese station sign. Each hour is a stop to fill in as you go, with room for three things to do, habits, sleep, water, mood and a few words.', preview: 'station', shelf: notebooks },
  { slug: 'daily-tracker-simple', title: 'Simple daily tracker', summary: 'A quick check-in for any day.', details: 'An undated page with three things to do, five habits, your mood and lines for a few words. No hours to fill in.', preview: 'simple', shelf: paper },
  { slug: 'weekly-planner', title: 'Weekly planner', summary: 'Seven days, seven stops.', details: 'An undated week styled like a Japanese station sign. Write in the starting date, then plan Monday to Sunday, with room for three things to do, daily habits, jobs for next week and a few words.', preview: 'week', shelf: notebooks },
];

export const sizes = ['a4', 'a5'] as const;

// Packed into the server, not the public folder, so a file is only sent after a sign-up.
const files = import.meta.glob<string>('../printables/*.pdf', { query: '?inline', import: 'default' });
const path = (slug: string, size: string) => `../printables/${slug}-${size}.pdf`;

export const sizesReady = (slug: string) => sizes.filter((size) => path(slug, size) in files);

export async function readPrintable(slug: string, size: string) {
  const data = await files[path(slug, size)]?.();
  return data ? Buffer.from(data.slice(data.indexOf(',') + 1), 'base64') : null;
}

// Set once someone has given their email, so they aren't asked again for the next PDF.
export const READER_COOKIE = 'free_pdfs';
