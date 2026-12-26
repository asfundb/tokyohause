// Makes the lined, dot grid, grid and to-do list PDFs in A4 and A5.
// Usage: node scripts/printables/papers.mjs
// Everything is drawn in real millimetres, so 5mm is 5mm on both sizes.
import { font, footer, makePdfs, range } from './pdf.mjs';

const PAPER = { a4: { w: 210, h: 297 }, a5: { w: 148, h: 210 } };
// Clear of the edge most home printers can't reach, with room for the footer.
const EDGE = 9;
const FOOT = 17;

// `inset` lines the footer up with the drawing.
const sheet = ({ w, h }, inset, drawing, note) =>
  `<section style="--inset:${inset}mm"><svg class="art" viewBox="0 0 ${w} ${h}">${drawing}</svg>${footer(note)}</section>`;

const lined = (paper, gap, name) => {
  const top = 24;
  const lines = Math.floor((paper.h - FOOT - top) / gap) + 1;
  return sheet(paper, EDGE, range(lines).map((i) => `<path d="M${EDGE} ${top + i * gap}H${paper.w - EDGE}"/>`).join(''), `${name}, ${gap}mm`);
};

// The most whole squares that fit, centred across the page.
const squares = ({ w, h }, gap = 5) => {
  const cols = Math.floor((w - 2 * EDGE) / gap);
  const rows = Math.floor((h - EDGE - FOOT) / gap);
  return { cols, rows, gap, x: (w - cols * gap) / 2, y: EDGE };
};
const dots = (paper) => {
  const { cols, rows, gap, x, y } = squares(paper);
  return sheet(paper, x, range(rows + 1).flatMap((r) => range(cols + 1).map((c) => `<circle cx="${x + c * gap}" cy="${y + r * gap}" r="0.2"/>`)).join(''), '5mm');
};
const grid = (paper) => {
  const { cols, rows, gap, x, y } = squares(paper);
  const across = range(rows + 1).map((r) => `<path d="M${x} ${y + r * gap}H${x + cols * gap}"/>`);
  const down = range(cols + 1).map((c) => `<path d="M${x + c * gap} ${y}V${y + rows * gap}"/>`);
  return sheet(paper, x, `<g class="fine">${[...across, ...down].join('')}</g>`, '5mm');
};

const todo = (paper) => {
  const edge = paper.w === 210 ? 15 : 11;
  const gap = paper.w === 210 ? 10 : 9;
  const box = paper.w === 210 ? 4.6 : 4.2;
  const title = paper.w === 210 ? 17 : 12.5;
  const base = edge + title * 0.85;
  const top = base + gap * 1.7;
  const rows = Math.floor((paper.h - FOOT - top) / gap) + 1;
  return sheet(paper, edge, `
    <text x="${edge - 0.5}" y="${base}" font-size="${title}" class="title">To do</text>
    <text x="${paper.w * 0.62}" y="${base}" font-size="3.4">Date</text>
    <path d="M${paper.w * 0.62 + 9} ${base + 0.6}H${paper.w - edge}"/>
    ${range(rows).map((i) => `<rect x="${edge}" y="${top + i * gap - box - 0.6}" width="${box}" height="${box}"/><path d="M${edge + box + 4} ${top + i * gap}H${paper.w - edge}"/>`).join('')}`);
};

const html = (title, draw) => (size) => {
  const paper = PAPER[size];
  return `<!doctype html><html lang="en-GB"><meta charset="utf-8"><title>${title} | tokyohause</title>
<link rel="stylesheet" href="${font('shippori-mincho/500.css')}">
<link rel="stylesheet" href="${font('zen-kaku-gothic-new/400.css')}">
<style>
@page { size: ${paper.w}mm ${paper.h}mm; margin: 0; }
* { box-sizing: border-box; margin: 0; padding: 0; }
body { color: #222320; font: 400 2.6mm/1 'Zen Kaku Gothic New'; -webkit-print-color-adjust: exact; }
section { position: relative; width: ${paper.w}mm; height: ${paper.h}mm; overflow: hidden; break-after: page; }
section:last-child { break-after: auto; }
.art { position: absolute; inset: 0; width: 100%; height: 100%; }
.art path, .art rect { fill: none; stroke: #7fa394; stroke-width: 0.2; }
.art rect { stroke: #35665a; stroke-width: 0.25; }
.art .fine path { stroke: #9dbbae; stroke-width: 0.13; }
.art circle { fill: #6f9184; }
.art text { fill: #222320; }
.art .title { font-family: 'Shippori Mincho'; font-weight: 500; letter-spacing: -0.015em; }
footer { position: absolute; left: var(--inset); right: var(--inset); bottom: 8.5mm; display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; color: #5b5f58; }
footer svg { height: 2.8mm; justify-self: start; color: #222320; }
footer span:last-child { grid-column: 3; justify-self: end; }
</style>${draw(paper)}</html>`;
};

makePdfs([
  ['lined-paper', html('Lined paper', (paper) => [[6, 'Narrow'], [7, 'Medium'], [8, 'Wide']].map(([gap, name]) => lined(paper, gap, name)).join(''))],
  ['dot-grid-paper', html('Dot grid paper', dots)],
  ['grid-paper', html('Grid paper', grid)],
  ['to-do-list', html('To-do list', todo)],
]);
