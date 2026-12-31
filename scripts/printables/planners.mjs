// Makes the undated planner PDFs in A4 and A5: three daily trackers (street scene, station sign, simple) and the weekly planner.
// Usage: node scripts/printables/planners.mjs
import { font, footer, makePdfs, range } from './pdf.mjs';

const INK = '#1f3a50';
const RED = '#c0432e';

// cols: left and right edge of each column. row: height of a writing line.
const PAPER = {
  a4: { w: 210, h: 297, edge: 12, top: 25, scale: 1, cols: [[12, 52], [64, 126], [136, 198]], row: 8.6, small: 2.5, label: 4.2, hours: [6, 21], habits: 5, notes: 4 },
  a5: { w: 148, h: 210, edge: 9, top: 18, scale: 95 / 134, cols: [[9, 37], [44, 87], [94, 139]], row: 6.6, small: 2.15, label: 3.3, hours: [7, 20], habits: 4, notes: 3 },
};

// Drawn on a 134 x 80 board: 118 of street, then a 16 band for the vertical line of text.
const scene = `
  <clipPath id="view"><rect width="118" height="80"/></clipPath>
  <g clip-path="url(#view)">
    <rect width="118" height="80" fill="#eef1f1"/>
    <circle cx="67" cy="31" r="15" fill="${RED}"/>
    <path d="M-12 66C14 61 27 49 35.500 36.500L37.500 35.800L40 36.400L42.500 35.700L44.500 36.500C53 49 68 61 96 66Z" fill="#b9c6ce"/>
    <path d="M35.500 36.500L37.500 35.800L40 36.400L42.500 35.700L44.500 36.500C46 38.700 47.600 41 49.400 43.200L46.800 42.200L45.200 45.200L42.600 42.400L40.400 46.600L38 42.600L35.200 45L33.600 42.200L30.600 43.200C32.400 41 34 38.700 35.500 36.500Z" fill="#fff"/>
    <path d="M0 63Q12 59.500 24 62T50 61.500T78 61T118 59V80H0Z" fill="#8da1ae"/>
    <g fill="${INK}">
      <path d="M-2 62.500Q5 60 9 53.500H27Q31 60 38 62.500V64H35V80H-2Z"/><rect x="8" y="52.300" width="20" height="1.700"/>
      <path d="M36.500 66H52V80H36.500Z"/><path d="M35.800 65H52.700V66.400H35.800Z"/>
      <path d="M57 69.500L68.500 61L80 69.500V71H78V80H59V71H57Z"/>
      <path d="M91 66Q98 63.500 102 57H122V80H93.500V67.500H91Z"/><rect x="101" y="55.800" width="20" height="1.700"/>
      <path d="M86.300 12H87.700V80H86.300Z"/><rect x="78" y="16" width="18" height="1"/><rect x="80" y="21" width="14" height="1"/>
      <rect x="88.200" y="26" width="3.600" height="6" rx=".6"/><rect x="87" y="28" width="2" height=".8"/>
      <path d="M53.600 45H54.400V80H53.600Z"/><rect x="50" y="47" width="8" height=".6"/><rect x="51" y="49.400" width="6" height=".6"/>
      ${[78.6, 82.4, 90.8, 94.6].map((x) => `<rect x="${x}" y="14.400" width=".9" height="1.700"/>`).join('')}
      <path d="M101.500 14.700q1.400-1.700 2.700-.4l1.400.3-1.200.5q-.6 1.300-2 1.300l-2 .9z"/>
    </g>
    <g fill="none" stroke="${INK}" stroke-width=".28">
      <path d="M79 14.600Q60 31 50.500 47M94.800 14.600Q70 32 57.500 47M80.500 21Q61 37 51.500 49.400"/>
      <path d="M50.500 47Q24 53 0 48M57.500 47Q26 55.500 0 51"/>
      <path d="M79 14.600Q100 19 118 8M94.800 14.600Q107 17 118 11.500M93.500 21Q106 24 118 19"/>
    </g>
    <g fill="#f3e3c2"><rect x="8" y="68" width="4" height="4.500"/><rect x="13" y="68" width="4" height="4.500"/><rect x="66" y="72" width="5" height="4"/><rect x="104" y="70.500" width="3.600" height="4.500"/><rect x="108.400" y="70.500" width="3.600" height="4.500"/><rect x="41" y="70" width="3" height="3"/></g>
  </g>
  <rect x="119" width="15" height="80" fill="${INK}"/>
  <text x="126.500" y="8" class="down" font-size="5.400" fill="#fff">今日も、いい一日を。</text>`;

// Drawing helpers shared by the three looks, for one paper size.
const kit = ({ small, label, row }) => {
  const line = (x1, x2, y, cls = '') => `<path class="${cls}" d="M${x1} ${y}H${x2}"/>`;
  const box = row * 0.42;
  return {
    line,
    head: (x, x2, y, ja, en) => `<text x="${x}" y="${y}" font-size="${label}" class="bold">${ja}</text><text x="${x2}" y="${y}" font-size="${small}" class="caps" text-anchor="end">${en}</text>${line(x, x2, y + label * 0.55, 'strong')}`,
    checks: (x, x2, y, count) => range(count).map((i) => `<rect x="${x}" y="${y + i * row - box - 1.2}" width="${box}" height="${box}"/>${line(x + box + 2.5, x2, y + i * row)}`).join(''),
    // Weekdays to circle, ending at x2.
    week: (x2, y, day) => [...'月火水木金土日'].map((ja, i) => {
      const x = x2 - day / 2 - (6 - i) * day * 1.08;
      return `<circle class="ring" cx="${x}" cy="${y}" r="${day * 0.42}"/><text x="${x}" y="${y + day * 0.17}" font-size="${day * 0.46}" text-anchor="middle">${ja}</text><text x="${x}" y="${y + day * 0.74 + small * 0.6}" font-size="${small * 0.9}" text-anchor="middle" class="soft">${'MTWTFSS'[i]}</text>`;
    }).join(''),
    date: (x1, y, under, blank) => ['月', '日'].map((ja, i) => {
      const x = x1 + i * (blank + label * 1.6);
      return `${line(x, x + blank, y + 0.8, 'strong')}<text x="${x + blank + 0.8}" y="${y}" font-size="${label}">${ja}</text><text x="${x}" y="${under}" font-size="${small * 0.9}" class="soft">${['MONTH', 'DAY'][i]}</text>`;
    }).join(''),
    // Mood: a sun coming up over the horizon, low to full.
    suns: (a, width, y, r) => range(5).map((i) => {
      const x = a + (width / 5) * (i + 0.5);
      return `<clipPath id="sun${i}"><rect x="${x - r * 1.2}" y="${y - r * 3}" width="${r * 2.4}" height="${r * 3}"/></clipPath><circle class="sun" clip-path="url(#sun${i})" cx="${x}" cy="${y + r * (0.65 - i * 0.45)}" r="${r}"/>${line(x - r * 1.15, x + r * 1.15, y, 'strong')}`;
    }).join(''),
  };
};

// First look: a poster with big kanji and a small Tokyo street scene.
const street = (p) => {
  const { edge, top, scale, cols: [[a, a2], [b, b2], [c, c2]], row, small, label } = p;
  const right = p.w - edge;
  const artBottom = top + 80 * scale;
  const kanji = 40 * scale;
  const { line, head, checks, week, date, suns } = kit(p);

  // Name, date and weekday.
  const band = artBottom + 15 * scale;
  const day = 8.2 * Math.max(scale, 0.8);
  const under = band + day * 0.42 + small * 0.6;

  const start = band + 21 * scale;
  const first = start + label * 0.55 + row;

  // Hours down the middle. Its last line sets where the other columns end.
  const [from, to] = p.hours;
  const hours = range(to - from + 1).map((i) => `<text x="${b}" y="${first + i * row - 1.4}" font-size="${small * 1.15}" class="num">${from + i}</text>${line(b + small * 3, b2, first + i * row)}`).join('');
  const end = first + (to - from) * row;

  // Sleep, water and mood on the left, spread over the same height.
  const width = a2 - a;
  const bubbles = (y, count, perRow) => range(count).map((i) => `<circle class="ring" cx="${a + (width / perRow) * ((i % perRow) + 0.5)}" cy="${y + Math.floor(i / perRow) * (width / 5.2)}" r="${width / 15}"/>`).join('');
  const third = (end - start) / 3;
  const mark = label * 0.55 + width / 5.2;
  const r = width / 12;
  const track = `${head(a, a2, start, '睡眠', 'Sleep, hours')}${bubbles(start + mark, 10, 5)}
    ${head(a, a2, start + third, '水', 'Water, glasses')}${bubbles(start + third + mark, 10, 5)}
    ${head(a, a2, start + third * 2, '気分', 'Mood')}${suns(a, width, start + third * 2 + mark + r * 1.7, r)}`;

  // Three things, habits and a note on the right.
  const lines = 3 + p.habits + p.notes;
  const gap = (end - start - 3 * (label * 0.55) - lines * row) / 2;
  const habitsAt = first + 2 * row + gap;
  const habitsFirst = habitsAt + label * 0.55 + row;
  const noteAt = habitsFirst + (p.habits - 1) * row + gap;
  const side = `${head(c, c2, start, '三つ', 'Three things')}${checks(c, c2, first, 3)}
    ${head(c, c2, habitsAt, '習慣', 'Habits')}${checks(c, c2, habitsFirst, p.habits)}
    ${head(c, c2, noteAt, 'ひとこと', 'A few words')}${range(p.notes).map((i) => line(c, c2, noteAt + label * 0.55 + row * (i + 1))).join('')}`;

  return `
    <text x="${edge}" y="${top - 7 * scale}" font-size="${small}" class="caps">Daily tracker</text>
    <text x="${b}" y="${top - 7 * scale}" font-size="${small}" class="caps">Make today a good one</text>
    <text x="${right}" y="${top - 7 * scale}" font-size="${small * 1.1}" text-anchor="end">毎日の記録</text>
    ${line(edge, right, top - 4.5 * scale, 'strong')}
    <text x="${a + kanji * 0.005}" y="${top + kanji * 0.87}" font-size="${kanji}" class="black">今</text>
    <text x="${a + kanji * 0.005}" y="${top + kanji * 1.89}" font-size="${kanji}" class="black">日</text>
    <g transform="translate(${b} ${top}) scale(${scale})">${scene}</g>
    <text x="${a}" y="${band}" font-size="${10.5 * scale}" class="today">TODAY</text>
    ${date(b, band, under, 13 * Math.max(scale, 0.8))}${week(right, band - 2.6 * scale, day)}
    ${track}${head(b, b2, start, '時間', 'Hours')}${hours}${side}
`;
};

const GREEN = '#2f7a5c';
// A railway station sign: today or this week in the middle, the ones before and after at each end.
const stationSign = (p, { left, kana, name, english, before, after, note = '', nudge = 0 }) => {
  const { w, edge, small, label } = p;
  const a4 = w === 210;
  const k = a4 ? 1 : 0.705;
  const right = w - edge;
  const top = a4 ? 16 : 13;
  const middle = w / 2;
  const track = top + 42 * k;
  const boxW = a4 ? 34 : 27;
  const boxH = a4 ? 19 : 14.5;
  const next = (x, anchor, [ja, en]) => `<text x="${x}" y="${track + 15.5 * k}" font-size="${label * 1.15}" class="bold" text-anchor="${anchor}">${ja}</text><text x="${x}" y="${track + 15.5 * k + small * 1.7}" font-size="${small}" class="caps" text-anchor="${anchor}">${en}</text>`;
  const drawing = `
    ${left(top, k)}
    <text x="${middle}" y="${top + 4.5 * k}" font-size="${5 * k}" class="bold" text-anchor="middle">${kana}</text>
    <text x="${middle + nudge * k}" y="${top + 28 * k}" font-size="${25 * k}" class="sign" text-anchor="middle">${name}</text>
    <text x="${middle}" y="${top + 37 * k}" font-size="${6 * k}" class="bold" text-anchor="middle">${english}</text>
    <rect x="${right - boxW + 0.5}" y="${top + 0.5}" width="${boxW - 1}" height="${boxH - 1}" rx="${2.6 * k}" style="stroke:${GREEN};stroke-width:1"/>
    <path class="strong" d="M${right - boxW * 0.42} ${top + boxH * 0.25}L${right - boxW * 0.58} ${top + boxH * 0.75}"/>
    <text x="${right - boxW * 0.76}" y="${top + boxH + small * 1.5}" font-size="${small * 0.9}" class="soft" text-anchor="middle">DAY</text>
    <text x="${right - boxW * 0.24}" y="${top + boxH + small * 1.5}" font-size="${small * 0.9}" class="soft" text-anchor="middle">MONTH</text>
    ${note && `<text x="${right - boxW / 2}" y="${top + boxH + small * 3.3}" font-size="${small}" class="caps" text-anchor="middle">${note}</text>`}
    <path d="M${edge} ${track}H${right - 5 * k}L${right} ${track + 3.5 * k}L${right - 5 * k} ${track + 7 * k}H${edge}Z" style="fill:${GREEN};stroke:none"/>
    <rect x="${middle - 3.5 * k}" y="${track - 0.2}" width="${7 * k}" height="${7 * k + 0.4}" style="fill:#fff;stroke:none"/>
    ${next(edge, 'start', before)}${next(right, 'end', after)}`;
  return { track, drawing };
};

// Second look: a station sign, with the day as a line of stops.
const railway = (p) => {
  const { w, edge, small, label, row } = p;
  const a4 = w === 210;
  const right = w - edge;
  const { line, head, checks, week } = kit(p);
  const { track, drawing: sign } = stationSign(p, {
    left: (top, k) => week(edge + (a4 ? 7.4 : 5.7) * 7.48, top + 6 * k, a4 ? 7.4 : 5.7),
    nudge: 3.5, kana: 'きょう', name: '今日', english: 'Today', before: ['昨日', 'Yesterday'], after: ['明日', 'Tomorrow'],
  });

  // The stops. Each hour is a station to fill in as the day goes by.
  const start = track + (a4 ? 34 : 25);
  const first = start + label * 0.55 + row;
  const [from, stops, step] = a4 ? [6, 18, 9.6] : [7, 16, 7.35];
  const split = a4 ? 114 : 80;
  const rail = edge + small * 4.2;
  const end = first + (stops - 1) * step;
  const dot = a4 ? 1.9 : 1.5;
  const lift = 1.8;
  const hours = `${head(edge, split, start, '時間', 'Hours')}
    <path d="M${rail} ${first - lift}V${end - lift}" style="stroke:${GREEN};stroke-width:${dot * 1.5}"/>
    ${range(stops).map((i) => `<text x="${rail - dot - 2}" y="${first + i * step - lift + small * 0.4}" font-size="${small * 1.15}" class="num" text-anchor="end">${from + i}</text><circle cx="${rail}" cy="${first + i * step - lift}" r="${dot}" fill="#fff" stroke="${INK}" stroke-width=".5"/>${line(rail + dot + 3, split, first + i * step)}`).join('')}`;

  // Tasks, habits and notes, then three short rows to mark.
  const x = split + (a4 ? 12 : 8);
  const under = label * 0.55;
  const strip = a4 ? 10.5 : 7.6;
  const stripsAt = end - strip * 2;
  const gap = (stripsAt - strip * 0.9 - start - 3 * under - (3 + p.habits + p.notes) * row) / 2.4;
  const habits = start + under + 3 * row + gap;
  const notes = habits + under + p.habits * row + gap;
  const from2 = x + (a4 ? 24 : 17.5);
  const spots = (y, count, draw) => range(count).map((i) => draw(from2 + ((right - from2) / count) * (i + 0.5), y)).join('');
  const strips = [['睡眠', 'Sleep, hrs'], ['水', 'Water'], ['気分', 'Mood']].map(([ja, en], n) => {
    const y = stripsAt + n * strip;
    const r = a4 ? 2 : 1.55;
    const marks = n === 2
      ? range(5).map((i) => {
        const mx = from2 + ((right - from2) / 5) * (i + 0.5);
        const face = r * 1.35;
        const my = y - r * 0.6;
        const bend = (i - 2) * face * 0.28;
        return `<circle class="ring" cx="${mx}" cy="${my}" r="${face}"/><circle cx="${mx - face * 0.36}" cy="${my - face * 0.2}" r="${face * 0.1}" fill="${INK}"/><circle cx="${mx + face * 0.36}" cy="${my - face * 0.2}" r="${face * 0.1}" fill="${INK}"/><path class="strong" d="M${mx - face * 0.42} ${my + face * 0.42 - bend * 0.3}Q${mx} ${my + face * 0.42 + bend} ${mx + face * 0.42} ${my + face * 0.42 - bend * 0.3}"/>`;
      }).join('')
      : spots(y - r * 0.6, 8, (mx, my) => n === 0
        ? `<circle class="ring" cx="${mx}" cy="${my}" r="${r}"/>`
        : `<path class="strong" d="M${mx - r * 0.85} ${my - r}L${mx - r * 0.6} ${my + r}H${mx + r * 0.6}L${mx + r * 0.85} ${my - r}"/>`);
    return `<text x="${x}" y="${y}" font-size="${label}" class="bold">${ja}</text><text x="${x + label * 2.25}" y="${y}" font-size="${small * 0.95}" class="soft">${en}</text>${marks}`;
  }).join('');
  return `${sign}${hours}
    ${head(x, right, start, '三つ', 'Three things')}${checks(x, right, first, 3)}
    ${head(x, right, habits, '習慣', 'Habits')}${checks(x, right, habits + under + row, p.habits)}
    ${head(x, right, notes, 'ひとこと', 'A few words')}${range(p.notes).map((i) => line(x, right, notes + under + row * (i + 1))).join('')}
    ${strips}`;
};

// Third look: the first one pared back to a sun, a few wires and four sections.
const simple = (paper) => {
  const a4 = paper.w === 210;
  const p = { ...paper, row: a4 ? 10 : 7.6 };
  const { w, edge, small, label, row } = p;
  const k = a4 ? 1 : 0.705;
  const right = w - edge;
  const { line, head, checks, week, date, suns } = kit(p);
  const top = a4 ? 18 : 14;
  const kanji = 34 * k;
  const picture = `<g transform="translate(${edge} ${top}) scale(${(w - 2 * edge) / 186})">
    <circle cx="122" cy="33" r="19" fill="${RED}"/>
    <g fill="none" stroke="${INK}" stroke-width=".35">
      <path d="M157 16V72M147.500 20H166.500M150 25H164M88 42V72M83.500 44H92.500M85 46.500H91"/>
      <path d="M148 20Q112 38 84 44M166 20Q124 42 92 44M150.500 25Q116 43 85.500 46.500"/>
      <path d="M84 44Q66 47 54 41M92 44Q70 51 54 45"/>
      <path d="M148 20Q172 27 186 16M166 20Q178 23 186 19.500M163.500 25Q176 28 186 24"/>
      <path d="M54 72H186"/>
    </g>
  </g>`;
  const band = top + 86 * k;
  const day = 8.2 * Math.max(k, 0.8);
  const start = band + 27 * k;
  const under = label * 0.55;
  const gutter = a4 ? 12 : 8;
  const half = (w - 2 * edge - gutter) / 2;
  const x = edge + half + gutter;
  const first = start + under + row;
  const habits = 5;
  const mood = first + 2 * row + (a4 ? 15 : 11.5);
  const notes = first + (habits - 1) * row + (a4 ? 20 : 14.5);
  const lines = a4 ? 6 : 5;
  const r = a4 ? 3.6 : 2.6;
  return `
    <text x="${edge}" y="${top + kanji * 0.87}" font-size="${kanji}" class="black">今</text>
    <text x="${edge}" y="${top + kanji * 1.87}" font-size="${kanji}" class="black">日</text>
    ${picture}
    <text x="${edge}" y="${band}" font-size="${10.5 * k}" class="today">TODAY</text>
    ${date(edge + 54 * k, band, band + day * 0.42 + small * 0.6, 13 * Math.max(k, 0.8))}${week(right, band - 2.6 * k, day)}
    ${head(edge, edge + half, start, '三つ', 'Three things')}${checks(edge, edge + half, first, 3)}
    <text x="${edge}" y="${mood}" font-size="${label}" class="bold">気分</text><text x="${edge + label * 2.4}" y="${mood}" font-size="${small}" class="caps">Mood</text>
    ${suns(edge + half * 0.42, half * 0.58, mood, r)}
    ${head(x, right, start, '習慣', 'Habits')}${checks(x, right, first, habits)}
    ${head(edge, right, notes, 'ひとこと', 'A few words')}${range(lines).map((i) => line(edge, right, notes + under + row * (i + 1))).join('')}`;
};

// Weekly planner: the same sign, with the seven days as stops.
const weekly = (p) => {
  const { w, edge, small, label, row } = p;
  const a4 = w === 210;
  const right = w - edge;
  const { line, head, checks } = kit(p);
  const { track, drawing: sign } = stationSign(p, {
    left: (top) => `<text x="${edge}" y="${top + small * 1.2}" font-size="${small}" class="caps">Weekly planner</text><text x="${edge}" y="${top + small * 1.2 + label * 1.4}" font-size="${label * 0.85}">週間予定</text>`,
    nudge: 1.7, kana: 'こんしゅう', name: '今週', english: 'This week', before: ['先週', 'Last week'], after: ['来週', 'Next week'], note: 'Week starting',
  });

  // Three lines a day. The last is darker, to close the day.
  const start = track + (a4 ? 28 : 21);
  const end = a4 ? 276 : 194.5;
  const split = a4 ? 114 : 80;
  const block = (end - start) / 7;
  const pitch = block / 3;
  const dot = a4 ? 4.2 : 3.2;
  const rail = edge + dot + 0.3;
  const writing = rail + dot + (a4 ? 13 : 10);
  const centre = (i) => start + i * block + block / 2;
  const names = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const days = `<path d="M${rail} ${centre(0)}V${centre(6)}" style="stroke:${GREEN};stroke-width:${dot * 0.72}"/>
    ${line(writing, split, start, 'strong')}
    ${names.map((en, i) => {
      const sunday = i === 6 ? RED : INK;
      return `<circle cx="${rail}" cy="${centre(i)}" r="${dot}" fill="#fff" stroke="${sunday}" stroke-width=".55"/>
      <text x="${rail}" y="${centre(i) + dot * 0.42}" font-size="${dot * 1.15}" class="bold" text-anchor="middle" style="fill:${sunday}">${'月火水木金土日'[i]}</text>
      <text x="${rail + dot + 1.6}" y="${centre(i) + small * 0.38}" font-size="${small}" class="caps">${en}</text>
      ${[1, 2, 3].map((n) => line(writing, split, start + i * block + n * pitch, n === 3 ? 'strong' : '')).join('')}`;
    }).join('')}`;

  // Three things, habits across the week, jobs to carry over and a note.
  const x = split + (a4 ? 12 : 8);
  const under = label * 0.55;
  const habitRows = p.habits;
  const later = a4 ? 3 : 2;
  const notes = a4 ? 4 : 3;
  // The first heading's rule lines up with Monday's first line, clear of the sign.
  const first = start + pitch - under;
  const gap = (end - first - 4 * under - (3 + habitRows + later + notes) * row) / 3;
  const habits = first + under + 3 * row + gap;
  const carry = habits + under + habitRows * row + gap;
  const words = carry + under + later * row + gap;
  const spot = a4 ? 5 : 3.75;
  const spots = right - spot * 7;
  const habitGrid = range(habitRows).map((r) => {
    const y = habits + under + row * (r + 1);
    return `${line(x, spots - 2, y)}${range(7).map((d) => `<circle class="ring" cx="${spots + spot * (d + 0.5)}" cy="${y - spot * 0.42}" r="${spot * 0.38}"/>`).join('')}`;
  }).join('');
  const initials = range(7).map((d) => `<text x="${spots + spot * (d + 0.5)}" y="${habits}" font-size="${small * 0.9}" class="soft" text-anchor="middle">${'MTWTFSS'[d]}</text>`).join('');
  return `${sign}${days}
    ${head(x, right, first, '三つ', 'Three things')}${checks(x, right, first + under + row, 3)}
    <text x="${x}" y="${habits}" font-size="${label}" class="bold">習慣</text><text x="${x + label * 2.3}" y="${habits}" font-size="${small}" class="caps">Habits</text>${initials}${line(x, right, habits + under, 'strong')}${habitGrid}
    ${head(x, right, carry, '来週へ', 'For next week')}${checks(x, right, carry + under + row, later)}
    ${head(x, right, words, 'ひとこと', 'A few words')}${range(notes).map((i) => line(x, right, words + under + row * (i + 1))).join('')}`;
};

const html = (title, draw) => (size) => {
  const p = PAPER[size];
  return `<!doctype html><html lang="en-GB"><meta charset="utf-8"><title>${title} | tokyohause</title>
${[400, 700, 900].map((weight) => `<link rel="stylesheet" href="${font(`zen-kaku-gothic-new/${weight}.css`)}">`).join('')}
<style>
@page { size: ${p.w}mm ${p.h}mm; margin: 0; }
* { box-sizing: border-box; margin: 0; padding: 0; }
body { color: ${INK}; font: 400 2.6mm/1 'Zen Kaku Gothic New'; -webkit-print-color-adjust: exact; }
section { position: relative; width: ${p.w}mm; height: ${p.h}mm; overflow: hidden; }
.art { position: absolute; inset: 0; width: 100%; height: 100%; }
.art text { fill: ${INK}; }
.art > path { fill: none; stroke: #a9b7c0; stroke-width: 0.18; }
.art > path.strong { stroke: ${INK}; stroke-width: 0.25; }
.art > rect, .art .ring { fill: none; stroke: ${INK}; stroke-width: 0.22; }
.art .sun { fill: none; stroke: ${RED}; stroke-width: 0.35; }
.art .black { font-weight: 900; }
.art .bold { font-weight: 700; }
.art .sign { font-weight: 900; letter-spacing: 0.12em; }
.art .caps { font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; }
.art .soft { fill: #5d707e; }
.art .num { font-weight: 700; }
.art .today { font-weight: 900; fill: ${RED}; letter-spacing: 0.02em; }
.art .down { writing-mode: vertical-rl; letter-spacing: 0.12em; fill: #fff; font-weight: 700; }
footer { position: absolute; left: var(--inset); right: var(--inset); bottom: 8.5mm; display: flex; justify-content: space-between; align-items: center; }
footer svg { height: 2.8mm; }
</style><section style="--inset:${p.edge}mm"><svg class="art" viewBox="0 0 ${p.w} ${p.h}">${draw(p)}</svg>${footer()}</section></html>`;
};

makePdfs([
  ['daily-tracker', html('Daily tracker', street)],
  ['daily-tracker-station', html('Station sign daily tracker', railway)],
  ['daily-tracker-simple', html('Simple daily tracker', simple)],
  ['weekly-planner', html('Weekly planner', weekly)],
]);
