/* Four more shelves for Start by format, each picked from 2026 to 2027 trend reports for how well it
   fits the studio and what it can earn. With them the home page has 18 shelves: 6 even rows of 3 on a
   phone and 3 rows of 6 on a computer.
   - Wedding day: the day-of pieces (welcome sign, seating chart, order of the day) that sit beside the
     invitations, from StationeryHQ's Wedding Stationery Trends 2027 (seating chart boards, one look
     from save-the-date to reception).
   - Vision board: board page, word cards and goal cards; Michaels' 2026 Creativity Trend Report put
     vision board searches at +61% year on year. Bought each new year.
   - Art prints: larger prints of the studio's paintings, sold singly or as a gallery wall set.
   - Seasons & holidays: heart and ornament cards beside the folded cards, envelopes and tags; the
     occasions the Important dates tab reminds people about. */

FORMATS.push(
  // Wedding day
  { id: 'welcomesign', cat: 'weddingday', kind: 'stack', name: 'Welcome sign', size: 'Easel sign · 9 × 12 in · 229 × 305 mm', pose: 'lie', oneSided: true,
    panels: FLAT(229, 305, 'arch'), hinges: [], roles: FR, paper: { min: 300, max: 400, rec: 350 }, copy: 'welcomesign',
    guide: ['Mount it on foam board for an easel, or frame it.'] },
  { id: 'seatingchart', cat: 'weddingday', kind: 'stack', name: 'Seating chart', size: 'Easel sign · 9 × 12 in · 229 × 305 mm', pose: 'lie', oneSided: true,
    panels: FLAT(229, 305), hinges: [], roles: FR, paper: { min: 300, max: 400, rec: 350 }, copy: 'seatingchart',
    guide: ['Write each table and its guests on the lines, then mount it beside the welcome sign.'] },
  { id: 'orderofday', cat: 'weddingday', kind: 'stack', name: 'Order of the day', size: '5 × 7 in · 127 × 178 mm', pose: 'lie',
    panels: FLAT(127, 178, 'scalloptop'), hinges: [], roles: FR, paper: { min: 250, max: 350, rec: 300 }, copy: 'orderofday' },
  // Vision board
  { id: 'visionboard', cat: 'vision', kind: 'stack', name: 'Vision board page', size: 'A4 · 210 × 297 mm', pose: 'lie', oneSided: true,
    panels: FLAT(210, 297), hinges: [], roles: FR, paper: { min: 160, max: 300, rec: 250 }, copy: 'visionboard',
    guide: ['Glue your pictures and word cards around the year, or pin it up as it is.'] },
  { id: 'wordcard', cat: 'vision', kind: 'stack', name: 'Word card', size: 'Rounded · 70 × 30 mm', pose: 'lie', oneSided: true,
    panels: FLAT(70, 30, 'rounded'), hinges: [], roles: FR, paper: { min: 160, max: 300, rec: 220 }, copy: 'wordcard' },
  { id: 'goalcard', cat: 'vision', kind: 'stack', name: 'Goal card', size: 'A7 · 89 × 127 mm', pose: 'lie',
    panels: FLAT(89, 127), hinges: [], roles: FR, paper: { min: 250, max: 350, rec: 300 }, copy: 'goalcard' },
  // Art prints
  { id: 'print8x10', cat: 'artprints', kind: 'stack', name: 'Art print, 8 × 10', size: '8 × 10 in · 203 × 254 mm', pose: 'lie', oneSided: true,
    panels: FLAT(203, 254), hinges: [], roles: FR, paper: { min: 250, max: 350, rec: 300 }, copy: 'bigprint' },
  { id: 'printa4', cat: 'artprints', kind: 'stack', name: 'Art print, A4', size: 'A4 · 210 × 297 mm', pose: 'lie', oneSided: true,
    panels: FLAT(210, 297), hinges: [], roles: FR, paper: { min: 250, max: 350, rec: 300 }, copy: 'bigprint' },
  { id: 'roundprint', cat: 'artprints', kind: 'stack', name: 'Round art print', size: 'Round · 200 mm', pose: 'lie', oneSided: true,
    panels: FLAT(200, 200, 'circle'), hinges: [], roles: FR, paper: { min: 250, max: 350, rec: 300 }, copy: 'roundprint' },
  // Seasons & holidays
  { id: 'heartcard', cat: 'seasons', kind: 'stack', name: 'Heart card', size: 'Die-cut · 120 × 110 mm', pose: 'lie',
    panels: FLAT(120, 110, 'heart'), hinges: [], roles: FR, paper: { min: 300, max: 400, rec: 350 }, copy: 'heartcard' },
  { id: 'ornamentcard', cat: 'seasons', kind: 'tag', name: 'Ornament card', size: 'Round · 90 mm, hole for a ribbon', pose: 'lie',
    panels: FLAT(90, 90, 'circle'), hinges: [], holes: [{ x: 45, y: 9, r: 3.5 }], roles: FR, paper: { min: 300, max: 400, rec: 350 } },
);
const NEW_SHELF_FORMATS = ['welcomesign', 'seatingchart', 'orderofday', 'visionboard', 'wordcard', 'goalcard', 'print8x10', 'printa4', 'roundprint', 'heartcard', 'ornamentcard'];
for (const id of NEW_SHELF_FORMATS) FORMAT[id] = FORMATS.find(f => f.id === id);
PREMIUM.formats.push('welcomesign', 'seatingchart', 'print8x10', 'printa4', 'roundprint');

CATEGORIES.push(
  { id: 'weddingday', name: 'Wedding day', blurb: 'Welcome sign, seating chart, order of the day, place cards, menus and table numbers in one look', isNew: true },
  { id: 'vision', name: 'Vision board', blurb: 'A board page, word cards, goal cards and a year at a glance for the year ahead', isNew: true },
  { id: 'artprints', name: 'Art prints', blurb: 'Our paintings as prints for the wall, alone or as a gallery wall set', isNew: true },
  { id: 'seasons', name: 'Seasons & holidays', blurb: 'Cards, ornaments, tags and wrapping for the holidays and every season between', isNew: true },
);
Object.assign(CAT_ICON, {
  weddingday: '<path d="M6 21V10a6 6 0 0112 0v11z"/><path d="M9 14h6M9 17h6"/>',
  vision: '<rect x="3" y="4" width="18" height="16" rx="1.5"/><path d="M7 9h4M7 12h3"/><rect x="13" y="8" width="5" height="7"/>',
  artprints: '<rect x="4" y="3" width="16" height="18" rx="1"/><rect x="7" y="6" width="10" height="9"/><path d="M8 18h8"/>',
  seasons: '<circle cx="12" cy="14" r="6"/><path d="M12 8V4M10 4h4"/>',
});
// the Seasons shelf shows its wreath card in Christmas season, and a spring card the rest of the year
Object.assign(CAT_ART, { weddingday: 'weddingday', vision: 'vision', artprints: 'artprints', seasons: XMAS.on() ? 'seasons' : 'seasons-spring' });

const ALSO = {
  weddingday: ['placecard', 'tablenumber', 'menu', 'wavymenu', 'programme', 'coaster', 'bottlelabel', 'nametag', 'tag'],
  vision: ['cal-year', 'planner-habit', 'sticker', 'notepad', 'artprint'],
  artprints: ['artprint', 'postcard', 'bookmark', 'bellyband'],
  seasons: ['bifold', 'postcard', 'tag', 'archtag', 'wrapping', 'envelope', 'liner', 'sticker', 'sealsticker'],
};
for (const [cat, ids] of Object.entries(ALSO)) for (const id of ids) if (FORMAT[id]) FORMAT[id].also = [...(FORMAT[id].also || []), cat];

Object.assign(COPY, {
  welcomesign: { front: [['art', 0.3, 0.7, { h: 0.32 }], ['t', 'Welcome', 0.56, 'title', 72], ['t', 'to the wedding of', 0.64, 'serif-italic', 22],
    ['t', 'Ada & Sam', 0.73, 'script', 56, { accent: true }], ['t', 'SATURDAY 14 JUNE 2027', 0.84, 'sans', 13, { ls: 0.3 }]] },
  seatingchart: { front: [['small', 0.08, 0.3, { h: 0.08 }], ['t', 'Find your seat', 0.16, 'title', 48], ['line', 0.22, 0.3, { accent: true }],
    ['t', 'TABLE ONE', 0.3, 'sans', 10, { ls: 0.3, fx: 0.3 }], ['lines', 0.42, 0.36, 0.18, 6, { fx: 0.3 }],
    ['t', 'TABLE TWO', 0.3, 'sans', 10, { ls: 0.3, fx: 0.7 }], ['lines', 0.42, 0.36, 0.18, 6, { fx: 0.7 }],
    ['t', 'TABLE THREE', 0.6, 'sans', 10, { ls: 0.3, fx: 0.3 }], ['lines', 0.72, 0.36, 0.18, 6, { fx: 0.3 }],
    ['t', 'TABLE FOUR', 0.6, 'sans', 10, { ls: 0.3, fx: 0.7 }], ['lines', 0.72, 0.36, 0.18, 6, { fx: 0.7 }],
    ['t', 'Ada & Sam · 14 June 2027', 0.92, 'serif-italic', 14]] },
  orderofday: { front: [['small', 0.13, 0.26, { h: 0.12 }], ['t', 'The day', 0.24, 'title', 26],
    ['t', '2 pm  ceremony', 0.38, 'serif', 12], ['t', '3 pm  drinks on the lawn', 0.47, 'serif', 12], ['t', '5 pm  supper', 0.56, 'serif', 12],
    ['t', '8 pm  dancing', 0.65, 'serif', 12], ['t', '11 pm  carriages', 0.74, 'serif', 12], ['line', 0.84, 0.2, { accent: true }]],
    rear: [['art', 0.5, 0.6, { h: 0.5 }]] },
  visionboard: { front: [['t', 'my 2027', 0.08, 'title', 44], ['t', 'SLOW MORNINGS · MORE LETTERS · A GARDEN', 0.13, 'sans', 8, { ls: 0.28 }],
    ['art', 0.42, 0.62, { h: 0.42 }], ['lines', 0.8, 0.7, 0.16, 4], ['t', 'this year I want to…', 0.71, 'hand', 18, { accent: true }]] },
  wordcard: { front: [['t', 'bloom', 0.52, 'title', 20]] },
  goalcard: { front: [['small', 0.13, 0.28, { h: 0.12 }], ['t', 'one goal', 0.26, 'title', 20], ['lines', 0.56, 0.76, 0.3, 4],
    ['t', 'by when', 0.8, 'hand', 12, { accent: true }], ['line', 0.88, 0.5]], rear: [['t', 'first small step', 0.3, 'hand', 14], ['lines', 0.6, 0.76, 0.36, 5]] },
  bigprint: { front: [['frame', 10, 'line'], ['art', 0.44, 0.74, { h: 0.66 }], ['t', 'Iceland poppy', 0.86, 'title', 30], ['t', 'Papaver nudicaule', 0.91, 'serif-italic', 14]] },
  roundprint: { front: [['art', 0.46, 0.66, { h: 0.66 }], ['t', 'Iceland poppy', 0.86, 'title', 20]] },
  heartcard: { front: [['art', 0.4, 0.4, { h: 0.34 }], ['t', 'be mine', 0.66, 'title', 18]], rear: [['t', 'with love,\nJune', 0.5, 'hand', 16]] },
});

COLLECTIONS.splice(3, 0,
  { id: 'merry-set', name: 'Merry menagerie set', blurb: 'Folded card, envelope, gift tag, sticker and wrapping paper, with a bear in a jumper', formats: ['bifold', 'envelope', 'tag', 'sticker', 'wrapping'].filter(id => FORMAT[id]), style: 'w-merry', seasonal: true },
  { id: 'wedding-day', name: 'Wedding day set', blurb: 'Welcome sign, seating chart, order of the day, place cards, table numbers and menus that match', formats: ['welcomesign', 'seatingchart', 'orderofday', 'placecard', 'tablenumber', 'menu'].filter(id => FORMAT[id]), style: 'poppy' },
  { id: 'vision-kit', name: 'Vision board kit', blurb: 'Board page, word cards, goal cards, year at a glance and habit tracker', formats: ['visionboard', 'wordcard', 'goalcard', 'cal-year', 'planner-habit'].filter(id => FORMAT[id]), style: 'folkmarket' },
  { id: 'gallery-wall', name: 'Gallery wall set', blurb: 'Three prints in three sizes, made to hang together', formats: ['printa4', 'print8x10', 'artprint'].filter(id => FORMAT[id]), style: 'painted' },
);
