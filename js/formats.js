/* Letterstage Studio — formats as parametric dielines.
   Millimetres throughout. Net coordinates: x → right, y → down, seen from the
   INSIDE face of the flat sheet. The OUTSIDE print is the net mirrored left↔right
   (what you see after turning the sheet over). Panel 0 is the one that stays put;
   every hinge folds a child panel onto its parent (valley-positive angles). */

/* Christmas rests between seasons (Dec 2026): its themes, sets and pictures show from 1 November to Christmas Day,
   then step aside until the next November, by themselves. Nothing is deleted: projects already made with them still
   open, edit and print. Add ?christmas to the address to see them out of season. */
const XMAS = {
  themes: new Set(['w-merry', 'holiday', 'candy', 'bauble']),
  sets: new Set(['merry-set', 'christmas-kitchen']),
  art: new Set(['holly', 'wreath', 'bauble', 'bauble-pink', 'bauble-stripe', 'candy-cane', 'bauble-blue-vine', 'bauble-pink-dots', 'bauble-pink-rays', 'bauble-red-swirl',
    'ornament-blue-daisy', 'ornament-red-ring', 'ornament-brown-wreath', 'ornament-gingerbread-house', 'ornament-green-tree', 'ornament-santa-beard', 'ornament-pink-gift']),
  on(d = new Date()) { try { if (new URLSearchParams(location.search).has('christmas')) return true; } catch { } return d.getMonth() === 10 || (d.getMonth() === 11 && d.getDate() <= 25); },
};
const xmasAway = (kind, key) => !XMAS.on() && XMAS[kind].has(key);


const BLEED = 3;   // artwork past the cut line
const SAFE = 4;    // keep words this far inside cuts and folds
const PT = 0.3528; // mm per point

const PAL = {
  cobalt: '#183DA4', paper: '#FFF2DD', coral: '#F57579', marigold: '#F5B52F',
  cornflower: '#8DA7D4', sunlight: '#FBE2A0', blush: '#FCE3DC', white: '#FFFCF6', sage: '#C9D3A8', ink: '#13286B',
};

const CATEGORIES = [
  { id: 'cards', name: 'Cards', blurb: 'Folded, shaped and flat cards' },
  { id: 'invites', name: 'Invitations', blurb: 'Invitations, RSVP and details cards' },
  { id: 'table', name: 'Table', blurb: 'Menus, place cards and table numbers' },
  { id: 'tags', name: 'Tags & labels', blurb: 'Gift tags, name tags, stickers and labels' },
  { id: 'gifting', name: 'Food gifts', blurb: 'Wraps, jar bonnets and labels, sleeves, boxes, recipes and notes for homemade gifts', isNew: true },
  { id: 'planning', name: 'Paper & planning', blurb: 'Calendars, planners, notepads, journals, lists and habit trackers', isNew: true },
  { id: 'editorial', name: 'Editorial & booklets', blurb: 'Newsletters, programmes, recipe cards and folded guides', isNew: true },
  { id: 'wrap', name: 'Envelopes & wrapping', blurb: 'Envelopes, liners, ribbon and wrapping paper' },
  { id: 'business', name: 'Business stationery', blurb: 'Business cards, letterheads and slips' },
  { id: 'digital', name: 'Digital stationery', blurb: 'Emails and invitations to send online' },
];

const R = (x, y, w, h, shape = 'rect') => ({ x, y, w, h, shape });
const FLAT = (w, h, shape = 'rect') => [R(0, 0, w, h, shape)];
const FR = { front: ['outside', 0], rear: ['inside', 0] };

// Envelope net: body in the middle, flaps fold onto the inside face.
function envelopeNet(bw, bh, side, top, bottom, topShape) {
  return {
    panels: [R(side, top, bw, bh), R(side, 0, bw, top, 'flap-t-' + topShape), R(side, top + bh, bw, bottom, 'flap-b-bottom'), R(0, top, side, bh, 'flap-l-tab'), R(side + bw, top, side, bh, 'flap-r-tab')],
    hinges: [
      { p: 0, c: 3, closed: 179.4, open: 179.4 }, { p: 0, c: 4, closed: 179.4, open: 179.4 },
      { p: 0, c: 2, closed: 178.8, open: 178.8 }, { p: 0, c: 1, closed: 178.2, open: 2, delay: 0.25 },
    ],
    roles: { front: ['outside', 0], flap: ['outside', 1], liner: ['inside', 1], back: ['outside', 2] },
  };
}

const FORMATS = [
  { id: 'bifold', cat: 'cards', kind: 'card', name: 'Folded card', size: 'A6 · 105 × 148 mm', pose: 'stand',
    panels: [R(105, 0, 105, 148), R(0, 0, 105, 148)], hinges: [{ p: 0, c: 1, closed: 178, open: 48 }],
    roles: { cover: ['outside', 1], back: ['outside', 0], inL: ['inside', 1], inR: ['inside', 0] },
    paper: { min: 200, max: 300, rec: 250 } },
  { id: 'arch', cat: 'cards', kind: 'card', name: 'Arch card', size: 'Die-cut · 100 × 150 mm', pose: 'stand',
    panels: [R(100, 0, 100, 150, 'arch'), R(0, 0, 100, 150, 'arch')], hinges: [{ p: 0, c: 1, closed: 178, open: 48 }],
    roles: { cover: ['outside', 1], back: ['outside', 0], inL: ['inside', 1], inR: ['inside', 0] },
    paper: { min: 250, max: 300, rec: 270 } },
  { id: 'gatefold', cat: 'cards', kind: 'gatefold', name: 'Gatefold card', size: 'Opens from the middle · 100 × 150 mm', pose: 'stand',
    panels: [R(50, 0, 100, 150), R(0, 0, 50, 150), R(150, 0, 50, 150)],
    hinges: [{ p: 0, c: 1, closed: 178, open: 38, delay: 0 }, { p: 0, c: 2, closed: 176, open: 38, delay: 0.12 }],
    roles: { flapL: ['outside', 1], flapR: ['outside', 2], back: ['outside', 0], inL: ['inside', 1], inC: ['inside', 0], inR: ['inside', 2] },
    paper: { min: 200, max: 270, rec: 230 } },
  { id: 'accordion', cat: 'cards', kind: 'accordion', name: 'Accordion card', size: '4 panels · 60 × 125 mm', pose: 'stand',
    panels: [R(180, 0, 60, 125), R(120, 0, 60, 125), R(60, 0, 60, 125), R(0, 0, 60, 125)],
    hinges: [{ p: 0, c: 1, closed: 178, open: 50, delay: 0.28 }, { p: 1, c: 2, closed: -178, open: -50, delay: 0.14 }, { p: 2, c: 3, closed: 178, open: 50, delay: 0 }],
    roles: { cover: ['outside', 3], back: ['outside', 0], pages: ['inside', [3, 2, 1, 0]] },
    paper: { min: 160, max: 250, rec: 200 } },
  { id: 'postcard', cat: 'cards', kind: 'flat', name: 'Postcard', size: 'A6 · 148 × 105 mm', pose: 'lie',
    panels: FLAT(148, 105), hinges: [], roles: FR, postcard: true, extras: ['postal'],
    paper: { min: 250, max: 350, rec: 300 } },

  { id: 'invite', cat: 'invites', kind: 'invite', name: 'Invitation', size: '5 × 7 in · 127 × 178 mm', pose: 'lie',
    panels: FLAT(127, 178), hinges: [], roles: FR, paper: { min: 250, max: 350, rec: 300 } },
  { id: 'scallop', cat: 'invites', kind: 'invite', name: 'Scalloped invitation', size: 'Die-cut · 127 × 178 mm', pose: 'lie',
    panels: FLAT(127, 178, 'scallop'), hinges: [], roles: FR, paper: { min: 270, max: 350, rec: 300 } },
  { id: 'rsvp', cat: 'invites', kind: 'stack', name: 'RSVP card', size: 'A7 · 89 × 127 mm', pose: 'lie',
    panels: FLAT(89, 127), hinges: [], roles: FR, paper: { min: 250, max: 350, rec: 300 }, copy: 'rsvp' },
  { id: 'details', cat: 'invites', kind: 'stack', name: 'Details card', size: 'A7 · 89 × 127 mm', pose: 'lie',
    panels: FLAT(89, 127, 'arch'), hinges: [], roles: FR, paper: { min: 250, max: 350, rec: 300 }, copy: 'details' },

  { id: 'menu', cat: 'table', kind: 'menu', name: 'Menu', size: 'DL · 99 × 210 mm', pose: 'lie',
    panels: FLAT(99, 210), hinges: [], roles: FR, paper: { min: 200, max: 300, rec: 250 } },
  { id: 'menu57', cat: 'table', kind: 'menu', name: 'Menu, wide', size: '5 × 7 in · 127 × 178 mm', pose: 'lie',
    panels: FLAT(127, 178), hinges: [], roles: FR, paper: { min: 200, max: 300, rec: 250 } },
  { id: 'archmenu', cat: 'table', kind: 'menu', name: 'Arch menu', size: 'Die-cut · 105 × 220 mm', pose: 'lie',
    panels: FLAT(105, 220, 'arch'), hinges: [], roles: FR, paper: { min: 250, max: 300, rec: 270 } },
  { id: 'placecard', cat: 'table', kind: 'tent', name: 'Place card', size: 'Tent · 90 × 50 mm folded', pose: 'tent',
    panels: [R(0, 0, 90, 50), R(0, 50, 90, 50)], hinges: [{ p: 0, c: 1, closed: 178, open: 118 }],
    roles: { front: ['outside', 1], back: ['outside', 0] },
    paper: { min: 250, max: 300, rec: 270 } },
  { id: 'tablenumber', cat: 'table', kind: 'stack', name: 'Table number', size: 'A6 · 105 × 148 mm', pose: 'lie',
    panels: FLAT(105, 148), hinges: [], roles: FR, paper: { min: 300, max: 400, rec: 350 }, copy: 'tablenumber' },
  { id: 'recipe', cat: 'table', kind: 'stack', name: 'Recipe card', size: '6 × 4 in · 152 × 102 mm', pose: 'lie',
    panels: FLAT(152, 102), hinges: [], roles: FR, paper: { min: 250, max: 350, rec: 300 }, copy: 'recipe', also: ['editorial'] },
  { id: 'coaster', cat: 'table', kind: 'stack', name: 'Coaster', size: 'Round · 95 mm', pose: 'lie',
    panels: FLAT(95, 95, 'circle'), hinges: [], roles: FR, paper: { min: 350, max: 400, rec: 400 }, copy: 'coaster' },

  { id: 'tag', cat: 'tags', kind: 'tag', name: 'Gift tag', size: 'Die-cut · 60 × 100 mm', pose: 'lie',
    panels: FLAT(60, 100, 'tag'), hinges: [], holes: [{ x: 30, y: 13, r: 3.5 }],
    roles: FR, paper: { min: 300, max: 400, rec: 350 } },
  { id: 'nametag', cat: 'tags', kind: 'badge', name: 'Name tag', size: 'Badge · 90 × 60 mm', pose: 'lie',
    panels: FLAT(90, 60, 'rounded'), hinges: [], slots: [{ x: 45, y: 7.5, w: 14, h: 3.4 }],
    roles: FR, paper: { min: 300, max: 400, rec: 350 } },
  { id: 'sticker', cat: 'tags', kind: 'stack', name: 'Round sticker', size: 'Die-cut · 60 mm', pose: 'lie', sticker: true, oneSided: true,
    panels: FLAT(60, 60, 'circle'), hinges: [], roles: FR, paper: { min: 80, max: 160, rec: 120 }, copy: 'sticker' },
  { id: 'stampsticker', cat: 'tags', kind: 'stack', name: 'Stamp sticker', size: 'Perforated · 50 × 62 mm', pose: 'lie', sticker: true, oneSided: true,
    panels: FLAT(50, 62, 'stamp'), hinges: [], roles: FR, paper: { min: 80, max: 160, rec: 120 }, copy: 'stampsticker' },
  { id: 'bottlelabel', cat: 'tags', kind: 'stack', name: 'Bottle label', size: 'Rounded · 90 × 110 mm', pose: 'lie', sticker: true, oneSided: true,
    panels: FLAT(90, 110, 'rounded'), hinges: [], roles: FR, paper: { min: 80, max: 160, rec: 120 }, copy: 'bottle' },

  { id: 'letter', cat: 'planning', kind: 'stack', name: 'Letter', size: 'A5 · 148 × 210 mm', pose: 'lie',
    panels: FLAT(148, 210), hinges: [], roles: FR, paper: { min: 100, max: 160, rec: 120 }, copy: 'letter' },
  { id: 'notepad', cat: 'planning', also: ['business'], kind: 'stack', name: 'Notepad', size: 'A6 pad · 105 × 148 mm', pose: 'lie', stack: 9, oneSided: true,
    panels: FLAT(105, 148), hinges: [], roles: FR, paper: { min: 90, max: 120, rec: 100 }, copy: 'notepad' },
  { id: 'scallopnote', cat: 'planning', kind: 'stack', name: 'Scalloped notepad', size: 'Die-cut pad · 100 × 150 mm', pose: 'lie', stack: 9, oneSided: true,
    panels: FLAT(100, 150, 'bumps'), hinges: [], roles: FR, paper: { min: 90, max: 120, rec: 100 }, copy: 'notepad' },
  { id: 'bookmark', cat: 'planning', kind: 'stack', name: 'Bookmark', size: '50 × 170 mm', pose: 'lie',
    panels: FLAT(50, 170, 'tag'), hinges: [], holes: [{ x: 25, y: 9, r: 2.5 }], roles: FR, paper: { min: 300, max: 400, rec: 350 }, copy: 'bookmark' },

  { id: 'envelope', cat: 'wrap', kind: 'envelope', name: 'Envelope', size: 'C6 · fits A6 cards · 162 × 114 mm', pose: 'lie', extras: ['postal'],
    ...envelopeNet(162, 114, 24, 66, 56, 'point'), paper: { min: 90, max: 160, rec: 120 } },
  { id: 'minienvelope', cat: 'wrap', kind: 'envelope', name: 'Scalloped mini envelope', size: 'C7 · fits tags & notes · 114 × 81 mm', pose: 'lie', extras: ['postal'],
    ...envelopeNet(114, 81, 18, 48, 40, 'scallop'), paper: { min: 90, max: 160, rec: 120 } },
  { id: 'liner', cat: 'wrap', kind: 'stack', name: 'Envelope liner', size: 'For C6 envelopes · 150 × 150 mm', pose: 'lie', oneSided: true,
    panels: FLAT(150, 150, 'liner'), hinges: [], roles: FR, paper: { min: 80, max: 120, rec: 90 }, copy: 'liner' },
  { id: 'ribbon', cat: 'wrap', kind: 'ribbon', name: 'Ribbon', size: 'Printed strip · 240 × 25 mm', pose: 'lie', oneSided: true,
    panels: FLAT(240, 25, 'ribbon'), hinges: [], roles: FR, paper: { min: 80, max: 120, rec: 90 } },
  { id: 'wrapping', cat: 'wrap', kind: 'wrap', name: 'Wrapping paper', size: 'Repeating sheet · 245 × 168 mm', pose: 'lie', oneSided: true, tile: [49, 42],
    panels: FLAT(245, 168), hinges: [], roles: FR, paper: { min: 80, max: 120, rec: 90 } },

  { id: 'bizcard', cat: 'business', kind: 'stack', copy: 'biz', name: 'Business card', size: '85 × 55 mm', pose: 'lie',
    panels: FLAT(85, 55), hinges: [], roles: FR, paper: { min: 300, max: 400, rec: 350 } },
  { id: 'stampbiz', cat: 'business', kind: 'stack', copy: 'biz', name: 'Stamp-edge business card', size: 'Perforated · 85 × 55 mm', pose: 'lie',
    panels: FLAT(85, 55, 'stamp'), hinges: [], roles: FR, paper: { min: 300, max: 400, rec: 350 } },
  { id: 'letterhead', cat: 'business', kind: 'stack', name: 'Letterhead', size: 'A5 · 148 × 210 mm', pose: 'lie', oneSided: true, also: ['planning'],
    panels: FLAT(148, 210), hinges: [], roles: FR, paper: { min: 100, max: 160, rec: 120 }, copy: 'letterhead' },
  { id: 'compliment', cat: 'business', kind: 'stack', name: 'Compliment slip', size: 'DL · 210 × 99 mm', pose: 'lie', oneSided: true,
    panels: FLAT(210, 99), hinges: [], roles: FR, paper: { min: 100, max: 160, rec: 120 }, copy: 'compliment' },

  /* Paper & planning: calendars are pages, so they print edge to edge on the paper they are named after (no trim marks) */
  { id: 'cal-month', cat: 'planning', kind: 'calendar', cal: 'month', name: 'Monthly calendar', size: 'A4 page · 210 × 297 mm', page: 'a4', pose: 'lie', oneSided: true,
    panels: FLAT(210, 297), hinges: [], roles: FR, paper: { min: 120, max: 250, rec: 160 } },
  { id: 'cal-month-letter', cat: 'planning', kind: 'calendar', cal: 'month', name: 'Monthly calendar (US)', size: 'US Letter page · 8.5 × 11 in', page: 'letter', pose: 'lie', oneSided: true,
    panels: FLAT(215.9, 279.4), hinges: [], roles: FR, paper: { min: 120, max: 250, rec: 160 } },
  { id: 'cal-a5', cat: 'planning', kind: 'calendar', cal: 'month', name: 'Little monthly calendar', size: 'A5 · 148 × 210 mm', pose: 'lie', oneSided: true,
    panels: FLAT(148, 210), hinges: [], roles: FR, paper: { min: 160, max: 300, rec: 250 } },
  { id: 'cal-year', cat: 'planning', kind: 'calendar', cal: 'year', name: 'Year at a glance', size: 'A4 landscape page · 297 × 210 mm', page: 'a4', pose: 'lie', oneSided: true,
    panels: FLAT(297, 210), hinges: [], roles: FR, paper: { min: 120, max: 250, rec: 160 } },
  { id: 'cal-perpetual', cat: 'planning', kind: 'calendar', cal: 'perpetual', name: 'Birthday calendar', size: 'Undated · A4 landscape page', page: 'a4', pose: 'lie', oneSided: true,
    panels: FLAT(297, 210), hinges: [], roles: FR, paper: { min: 120, max: 250, rec: 160 } },
  { id: 'planner-week', cat: 'planning', kind: 'calendar', cal: 'week', name: 'Weekly planner', size: 'Undated · A4 landscape page', page: 'a4', pose: 'lie', oneSided: true,
    panels: FLAT(297, 210), hinges: [], roles: FR, paper: { min: 100, max: 160, rec: 120 } },
  { id: 'planner-habit', cat: 'planning', kind: 'calendar', cal: 'habit', name: 'Habit tracker', size: 'A5 · 148 × 210 mm', pose: 'lie', oneSided: true,
    panels: FLAT(148, 210), hinges: [], roles: FR, paper: { min: 100, max: 250, rec: 160 } },
  { id: 'planner-meal', cat: 'planning', kind: 'calendar', cal: 'meal', name: 'Meal planner', size: 'Undated · A5 · 148 × 210 mm', pose: 'lie', oneSided: true,
    panels: FLAT(148, 210), hinges: [], roles: FR, paper: { min: 100, max: 250, rec: 160 } },

  /* Editorial: single sheets and simple folds the engine can already print and fold-check */
  { id: 'newsletter', cat: 'editorial', kind: 'stack', copy: 'newsletter', name: 'Family newsletter', size: 'A4 page · 210 × 297 mm', page: 'a4', pose: 'lie', oneSided: true,
    panels: FLAT(210, 297), hinges: [], roles: FR, paper: { min: 90, max: 160, rec: 120 } },
  { id: 'programme', cat: 'editorial', kind: 'programme', name: 'Event programme', size: 'Folded A5 · 148 × 210 mm', pose: 'stand',
    panels: [R(148, 0, 148, 210), R(0, 0, 148, 210)], hinges: [{ p: 0, c: 1, closed: 178, open: 52 }],
    roles: { cover: ['outside', 1], back: ['outside', 0], inL: ['inside', 1], inR: ['inside', 0] }, paper: { min: 160, max: 250, rec: 200 }, copy: 'programme' },
  { id: 'trifold', cat: 'editorial', kind: 'accordion', name: 'Folded guide', size: 'Z-fold · 3 panels · 99 × 210 mm', pose: 'stand',
    panels: [R(198, 0, 99, 210), R(99, 0, 99, 210), R(0, 0, 99, 210)],
    hinges: [{ p: 0, c: 1, closed: 178, open: 40, delay: 0.14 }, { p: 1, c: 2, closed: -178, open: -40, delay: 0 }],
    roles: { cover: ['outside', 2], back: ['outside', 0], pages: ['inside', [2, 1, 0]] }, paper: { min: 120, max: 200, rec: 160 } },

  { id: 'email', cat: 'digital', also: ['editorial'], kind: 'stack', name: 'Email', size: '600 px wide', pose: 'lie', digital: true, oneSided: true,
    panels: FLAT(150, 240), hinges: [], roles: FR, paper: { min: 0, max: 0, rec: 0 }, copy: 'email' },
  { id: 'evite', cat: 'digital', kind: 'stack', name: 'Digital invitation', size: 'Phone · 1080 × 1920 px', pose: 'lie', digital: true, oneSided: true,
    panels: FLAT(90, 160), hinges: [], roles: FR, paper: { min: 0, max: 0, rec: 0 }, copy: 'evite' },
];
// Food gifts: everything to wrap and label a homemade present, from the jar to the ingredients.
FORMATS.push(
  { id: 'jarlid', cat: 'gifting', kind: 'stack', name: 'Jar lid label', size: 'Round sticker · 64 mm', pose: 'lie', sticker: true, oneSided: true,
    panels: FLAT(64, 64, 'circle'), hinges: [], roles: FR, paper: { min: 80, max: 160, rec: 120 }, copy: 'jarlid',
    guide: ['Smooth it onto a clean, dry lid from the middle out. For a fabric cover, cut a circle about 30 mm wider than the lid, tie it with twine and stick the label on top.'] },
  { id: 'jarlabel', cat: 'gifting', kind: 'stack', name: 'Jar label', size: 'Sticker · 95 × 55 mm', pose: 'lie', sticker: true, oneSided: true,
    panels: FLAT(95, 55, 'rounded'), hinges: [], roles: FR, paper: { min: 80, max: 160, rec: 120 }, copy: 'jarlabel',
    guide: ['Stick it on once the jar has cooled, so the label stays flat.'] },
  { id: 'bagtopper', cat: 'gifting', kind: 'topper', name: 'Bag topper', size: 'Folds over a bag · 100 × 65 mm folded', pose: 'tent', oneSided: true, noShapes: true,
    panels: [R(0, 0, 100, 65), R(0, 65, 100, 65)], hinges: [{ p: 0, c: 1, closed: 178, open: 150 }],
    holes: [{ x: 38, y: 55, r: 2.5 }, { x: 62, y: 55, r: 2.5 }, { x: 38, y: 75, r: 2.5 }, { x: 62, y: 75, r: 2.5 }],
    roles: { front: ['outside', 1], back: ['outside', 0] }, paper: { min: 200, max: 300, rec: 250 },
    guide: ['Fold the top of a paper bag over twice, slip the topper over it and staple through the holes, or thread twine through them and tie a bow.'] },
  { id: 'fudgeband', cat: 'gifting', kind: 'stack', name: 'Box band', size: 'Wraps a box · 210 × 40 mm', pose: 'lie', oneSided: true, noShapes: true,
    panels: FLAT(210, 40), hinges: [], roles: FR, paper: { min: 100, max: 160, rec: 120 }, copy: 'band',
    guide: ['Wrap the band round the box or parcel and glue the plain end under the printed end.'] },
  { id: 'ingredients', cat: 'gifting', kind: 'stack', name: 'Ingredients card', size: 'What’s inside · 85 × 55 mm', pose: 'lie',
    panels: FLAT(85, 55), hinges: [], roles: FR, paper: { min: 250, max: 350, rec: 300 }, copy: 'ingredients',
    guide: ['Check every ingredient and allergen against your own recipe before you give it.'] },
);
// Custom die-cut shapes: our difference from square-only stationery sites.
FORMATS.push(
  { id: 'wavyinvite', cat: 'invites', kind: 'invite', name: 'Wavy invitation', size: 'Die-cut · 127 × 178 mm', pose: 'lie',
    panels: FLAT(127, 178, 'wavy'), hinges: [], roles: FR, paper: { min: 270, max: 350, rec: 300 } },
  { id: 'cloudrsvp', cat: 'invites', kind: 'stack', name: 'Cloud RSVP', size: 'Die-cut · 120 × 88 mm', pose: 'lie',
    panels: FLAT(120, 88, 'cloud'), hinges: [], roles: FR, paper: { min: 250, max: 350, rec: 300 }, copy: 'rsvp' },
  { id: 'ticket', cat: 'invites', kind: 'stack', name: 'Ticket details card', size: 'Die-cut · 127 × 80 mm', pose: 'lie',
    panels: FLAT(127, 80, 'ticket'), hinges: [], roles: FR, paper: { min: 250, max: 350, rec: 300 }, copy: 'details' },
  { id: 'butterfly', cat: 'cards', kind: 'stack', name: 'Butterfly card', size: 'Die-cut · 150 × 112 mm', pose: 'lie',
    panels: FLAT(150, 112, 'butterfly'), hinges: [], roles: FR, paper: { min: 300, max: 400, rec: 350 }, copy: 'butterfly' },
  { id: 'pear', cat: 'cards', kind: 'stack', name: 'Pear card', size: 'Die-cut · 100 × 140 mm', pose: 'lie',
    panels: FLAT(100, 140, 'pear'), hinges: [], roles: FR, paper: { min: 300, max: 400, rec: 350 }, copy: 'pear' },
  { id: 'tiered', cat: 'cards', kind: 'gatefold', name: 'Arched gatefold', size: 'Stands open · 180 × 140 mm', pose: 'stand',
    panels: [R(45, 0, 90, 140, 'arch'), R(0, 34, 45, 106, 'arch'), R(135, 34, 45, 106, 'arch')],
    hinges: [{ p: 0, c: 1, closed: 178, open: 34, delay: 0 }, { p: 0, c: 2, closed: 176, open: 34, delay: 0.12 }],
    roles: { flapL: ['outside', 1], flapR: ['outside', 2], back: ['outside', 0], inL: ['inside', 1], inC: ['inside', 0], inR: ['inside', 2] },
    paper: { min: 250, max: 300, rec: 270 } },
  { id: 'wavymenu', cat: 'table', kind: 'menu', name: 'Wavy menu', size: 'Die-cut · 105 × 210 mm', pose: 'lie',
    panels: FLAT(105, 210, 'wavy'), hinges: [], roles: FR, paper: { min: 250, max: 300, rec: 270 } },
  { id: 'archtag', cat: 'tags', kind: 'tag', name: 'Arch tag', size: 'Die-cut · 60 × 100 mm', pose: 'lie',
    panels: FLAT(60, 100, 'arch'), hinges: [], holes: [{ x: 30, y: 14, r: 3.5 }], roles: FR, paper: { min: 300, max: 400, rec: 350 } },
);
// keep each category's die-cuts next to its plain pieces
{ const order = CATEGORIES.map(c => c.id); FORMATS.sort((a, b) => order.indexOf(a.cat) - order.indexOf(b.cat)); }
const FORMAT = Object.fromEntries(FORMATS.map(f => [f.id, f]));

// Any shape can go on any single sheet; folded cards take shaped tops (the fold needs straight sides).
const SHAPE_LIB = [
  { id: 'rect', name: 'Classic' }, { id: 'rounded', name: 'Rounded' }, { id: 'arch', name: 'Arch', fold: true },
  { id: 'scallop', name: 'Scalloped' }, { id: 'bigscallop', name: 'Big scallops' }, { id: 'wavy', name: 'Wavy frame' },
  { id: 'cloud', name: 'Cloud' }, { id: 'ticket', name: 'Ticket' }, { id: 'deckle', name: 'Deckled edge' },
  { id: 'stamp', name: 'Stamp edge' }, { id: 'circle', name: 'Round' }, { id: 'tag', name: 'Tag' },
  { id: 'scalloptop', name: 'Scallop top', fold: true }, { id: 'wavytop', name: 'Wavy top', fold: true }, { id: 'cloudtop', name: 'Tiered top', fold: true },
  { id: 'butterfly', name: 'Butterfly' }, { id: 'pear', name: 'Pear' }, { id: 'heart', name: 'Heart' }, { id: 'lemonshape', name: 'Lemon' },
];
function shapeOptions(f) {
  if (f.digital || f.noShapes || ['envelope', 'ribbon', 'wrap', 'tent'].includes(f.kind) || f.id === 'liner') return [];
  if (f.hinges.length) return SHAPE_LIB.filter(s => s.fold || s.id === 'rect');
  return SHAPE_LIB;
}
// A piece's own format: the catalogue format with the shape the person picked.
const _pieceFmt = new Map();
function pieceFormat(pc) {
  let f = FORMAT[pc.formatId];
  // Food gifts that follow your measurements (jar lid, loaf, bar…) rebuild their dieline from pc.dims.
  if (f.build && pc.dims) {
    const dims = clampDims(f, pc.dims), dkey = f.id + '#' + JSON.stringify(dims);
    if (!_pieceFmt.has(dkey)) _pieceFmt.set(dkey, { ...f, ...f.build(dims), dimsKey: dkey });
    f = _pieceFmt.get(dkey);
  }
  if (!pc.shape || !shapeOptions(f).some(s => s.id === pc.shape)) return f;
  const key = (f.dimsKey || f.id) + ':' + pc.shape;
  if (!_pieceFmt.has(key)) _pieceFmt.set(key, { ...f, baseShape: f.panels[0].shape, panels: f.panels.map(p => ({ ...p, shape: pc.shape })) });
  return _pieceFmt.get(key);
}
// Measurements stay inside what can be folded and printed.
function clampDims(f, dims) {
  const out = {};
  for (const d of f.dims || []) { const v = +dims[d.k]; out[d.k] = Number.isFinite(v) ? Math.min(d.max, Math.max(d.min, Math.round(v * 2) / 2)) : d.def; }
  return out;
}

// Ready-made sets: pick one style, fill in details once, get every piece.
const COLLECTIONS = [
  { id: 'giving', name: 'Homemade gifts', blurb: 'Jar lid, jar label, bag topper, box band, gift tag, ingredients card and recipe card', formats: ['jarlid', 'jarlabel', 'bagtopper', 'fudgeband', 'tag', 'ingredients', 'recipe'], style: 'folkmarket' },
  { id: 'business-set', name: 'Business set', blurb: 'Business card, notepad and letterhead that match', formats: ['bizcard', 'notepad', 'letterhead', 'compliment'], details: true, style: 'atelier' },
  { id: 'wedding-suite', name: 'The wedding edit', blurb: 'Invitation, RSVP, details card and envelope', formats: ['invite', 'rsvp', 'details', 'envelope'], style: 'poppy' },
  { id: 'dinner-party', name: 'Dinner party', blurb: 'Invitation, menu, place card and table number', formats: ['invite', 'menu', 'placecard', 'tablenumber'], style: 'tomato' },
  { id: 'gift-set', name: 'Gift wrap set', blurb: 'Wrapping paper, ribbon, gift tag and sticker', formats: ['wrapping', 'ribbon', 'tag', 'sticker'], style: 'bauble' },
  { id: 'easter', name: 'Easter egg hunt', blurb: 'Egg hunt invitation, Easter card, gift tag, treat bag topper and place card', formats: ['invite', 'bifold', 'tag', 'bagtopper', 'placecard'], style: 'w-easter', words: 'easter egg eggs hunt bunny bunnies rabbit rabbits chick spring daffodil basket april' },
  { id: 'year-planner', name: 'Year of planning', blurb: 'Monthly calendar, year at a glance, weekly planner and habit tracker', formats: ['cal-month', 'cal-year', 'planner-week', 'planner-habit'], style: 'garden' },
];
// out of season the gift wrap set wears ribbons, not baubles
if (!XMAS.on()) { const g = COLLECTIONS.find(c => c.id === 'gift-set'); if (g) g.style = 'w-ribbon'; }
// the sets people can see today (Christmas ones rest out of season)
const shownSets = () => COLLECTIONS.filter(c => !xmasAway('sets', c.id));

/* ---------- shapes ---------- */

function arcPts(cx, cy, r, a0, a1, n) {
  const out = [];
  for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; out.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); }
  return out;
}

// More die-cut outlines (jar bonnets, cones, cupcake collars…) register here: id → (w, h, inset) → points.
const SHAPE_EXTRA = {};
// Polygon of a panel shape in panel-local coords (y down), shrunk by `i`.
function shapePoly(shape, w, h, i = 0) {
  if (shape === 'arch') {
    const r = w / 2;
    return [...arcPts(w / 2, r, r - i, Math.PI, 2 * Math.PI, 48), [w - i, h - i], [i, h - i]];
  }
  if (shape === 'tag') {
    const c = Math.min(14, w * 0.25) + i * 0.414;
    return [[i, c], [c, i], [w - c, i], [w - i, c], [w - i, h - i], [i, h - i]];
  }
  if (shape === 'rounded') {
    const r = Math.max(0.6, 6 - i * 0.5), x0 = i, y0 = i, x1 = w - i, y1 = h - i, P = Math.PI;
    return [...arcPts(x0 + r, y0 + r, r, P, 1.5 * P, 8), ...arcPts(x1 - r, y0 + r, r, 1.5 * P, 2 * P, 8),
      ...arcPts(x1 - r, y1 - r, r, 0, 0.5 * P, 8), ...arcPts(x0 + r, y1 - r, r, 0.5 * P, P, 8)];
  }
  if (shape === 'scallop') return scallopPoly(w, h, i, 9);
  if (false) {
    const B = 4.5 + i, x0 = B, y0 = B, x1 = w - B, y1 = h - B, P = Math.PI, pts = [];
    const edge = (len) => { const n = Math.max(3, Math.round(len / 9)); return { n, s: len / n }; };
    let e = edge(x1 - x0); for (let k = 0; k < e.n; k++) pts.push(...arcPts(x0 + (k + 0.5) * e.s, y0, e.s / 2, P, 2 * P, 10).slice(k ? 1 : 0));
    e = edge(y1 - y0); for (let k = 0; k < e.n; k++) pts.push(...arcPts(x1, y0 + (k + 0.5) * e.s, e.s / 2, -P / 2, P / 2, 10).slice(1));
    e = edge(x1 - x0); for (let k = 0; k < e.n; k++) pts.push(...arcPts(x1 - (k + 0.5) * e.s, y1, e.s / 2, 0, P, 10).slice(1));
    e = edge(y1 - y0); for (let k = 0; k < e.n; k++) pts.push(...arcPts(x0, y1 - (k + 0.5) * e.s, e.s / 2, P / 2, 1.5 * P, 10).slice(1));
    return pts;
  }
  { const [k, prm] = String(shape).split(':'); if (SHAPE_EXTRA[k]) return SHAPE_EXTRA[k](w, h, i, prm); }
  if (shape === 'circle') return arcPts(w / 2, h / 2, Math.min(w, h) / 2 - i, 0, Math.PI * 2, 96).slice(0, -1);
  if (shape === 'stamp') return stampPoly(w, h, i);
  if (shape === 'ribbon') { const n = h * 0.42; return [[i, i], [w - i, i], [w - n - i, h / 2], [w - i, h - i], [i, h - i], [n + i, h / 2]]; }
  if (shape === 'bumps') {
    // rounded top, a row of small scallops along the bottom (old two-bump version read as a bat)
    const n = Math.max(3, Math.round((w - 2 * i) / 20)), s = (w - 2 * i) / n, r = s / 2, P = Math.PI, t = 6, pts = [];
    pts.push(...arcPts(i + t, i + t, t, P, 1.5 * P, 6), ...arcPts(w - i - t, i + t, t, 1.5 * P, 2 * P, 6));
    for (let k = n - 1; k >= 0; k--) pts.push(...arcPts(i + (k + 0.5) * s, h - i - r, r, 0, P, 14).slice(k === n - 1 ? 0 : 1));
    return pts;
  }
  if (shape === 'bigscallop') return scallopPoly(w, h, i, 17);
  if (shape === 'wavy') return wavyPoly(w, h, i, { waves: true });
  if (shape === 'ticket') return wavyPoly(w, h, i, { waves: false });
  if (shape === 'deckle') return deckle(w, h, i);
  if (shape === 'cloud') return cloudPoly(w, h, i);
  if (shape === 'scalloptop' || shape === 'wavytop' || shape === 'cloudtop') return topPoly(shape, w, h, i);
  if (shape === 'butterfly' || shape === 'pear' || shape === 'heart' || shape === 'lemonshape') return inset(fitSpline(shape, w, h), i);
  if (shape === 'liner') { const k = Math.min(w * 0.42, h * 0.4); return [[i, h - i], [i, k + i * 0.5], [w / 2, i * 1.4 + 2], [w - i, k + i * 0.5], [w - i, h - i]]; }
  if (shape.startsWith('flap-')) return inset(flapPoly(shape, w, h), i);
  return [[i, i], [w - i, i], [w - i, h - i], [i, h - i]];
}

// Perforated postage-stamp edge: little half-circle bites all the way round.
function stampPoly(w, h, i = 0) {
  const r = 1.5, pts = [], P = Math.PI;
  const edge = (x0, y0, x1, y1, a0) => {
    const len = Math.hypot(x1 - x0, y1 - y0), n = Math.max(2, Math.round(len / 4.4)), s = len / n, ux = (x1 - x0) / len, uy = (y1 - y0) / len;
    for (let k = 0; k < n; k++) {
      const cx = x0 + ux * (k + 0.5) * s, cy = y0 + uy * (k + 0.5) * s;
      pts.push([x0 + ux * (k + 0.5) * s - ux * r, y0 + uy * (k + 0.5) * s - uy * r]);
      pts.push(...arcPts(cx, cy, r, a0 + P, a0, 6).slice(1, -1));
      pts.push([cx + ux * r, cy + uy * r]);
    }
  };
  const x0 = i, y0 = i, x1 = w - i, y1 = h - i;
  pts.push([x0, y0]); edge(x0, y0, x1, y0, 0); pts.push([x1, y0]); edge(x1, y0, x1, y1, P / 2);
  pts.push([x1, y1]); edge(x1, y1, x0, y1, P); pts.push([x0, y1]); edge(x0, y1, x0, y0, 1.5 * P);
  return pts;
}

// Scallops all the way round; `size` is the rough bump width in mm.
function scallopPoly(w, h, i, size) {
  const B = size / 2 + i, x0 = B, y0 = B, x1 = w - B, y1 = h - B, P = Math.PI, pts = [];
  const edge = len => { const n = Math.max(2, Math.round(len / size)); return { n, s: len / n }; };
  let e = edge(x1 - x0); for (let k = 0; k < e.n; k++) pts.push(...arcPts(x0 + (k + 0.5) * e.s, y0, e.s / 2, P, 2 * P, 12).slice(k ? 1 : 0));
  e = edge(y1 - y0); for (let k = 0; k < e.n; k++) pts.push(...arcPts(x1, y0 + (k + 0.5) * e.s, e.s / 2, -P / 2, P / 2, 12).slice(1));
  e = edge(x1 - x0); for (let k = 0; k < e.n; k++) pts.push(...arcPts(x1 - (k + 0.5) * e.s, y1, e.s / 2, 0, P, 12).slice(1));
  e = edge(y1 - y0); for (let k = 0; k < e.n; k++) pts.push(...arcPts(x0, y1 - (k + 0.5) * e.s, e.s / 2, P / 2, 1.5 * P, 12).slice(1));
  return pts;
}
// Vintage frame: concave quarter-circle corners, edges that ripple gently (or run straight: a ticket).
function wavyPoly(w, h, i, { waves }) {
  const c = Math.min(w, h) * 0.12, P = Math.PI, pts = [], amp = waves ? Math.min(w, h) * 0.022 : 0;
  const x0 = i, y0 = i, x1 = w - i, y1 = h - i;
  const run = (ax, ay, bx, by, nx, ny) => {
    const len = Math.hypot(bx - ax, by - ay), n = Math.max(1, Math.round(len / 26)), steps = Math.max(8, Math.round(len / 1.5));
    for (let k = 1; k < steps; k++) { const u = k / steps, o = amp * (1 - Math.cos(2 * P * n * u)) / 2; pts.push([ax + (bx - ax) * u + nx * o, ay + (by - ay) * u + ny * o]); }
  };
  const corner = (cx, cy, a0, a1) => pts.push(...arcPts(cx, cy, c, a0, a1, 10));
  corner(x0, y0, P / 2, 0); run(x0 + c, y0, x1 - c, y0, 0, 1);
  corner(x1, y0, P, P / 2); run(x1, y0 + c, x1, y1 - c, -1, 0);
  corner(x1, y1, 1.5 * P, P); run(x1 - c, y1, x0 + c, y1, 0, -1);
  corner(x0, y1, 2 * P, 1.5 * P); run(x0, y1 - c, x0, y0 + c, 1, 0);
  return pts;
}
// Hand-torn (deckled) paper edge: small seeded jitter so it is the same every time.
function deckle(w, h, i) {
  let s = Math.round(w * 13 + h * 7);
  const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const pts = [], a = 0.9, x0 = i + a, y0 = i + a, x1 = w - i - a, y1 = h - i - a;
  const run = (ax, ay, bx, by, nx, ny) => { const len = Math.hypot(bx - ax, by - ay), n = Math.round(len / 1.3); for (let k = 0; k < n; k++) { const u = k / n, o = (rnd() - 0.5) * 2 * a * (0.5 + rnd() * 0.5); pts.push([ax + (bx - ax) * u + nx * o, ay + (by - ay) * u + ny * o]); } };
  run(x0, y0, x1, y0, 0, 1); run(x1, y0, x1, y1, 1, 0); run(x1, y1, x0, y1, 0, 1); run(x0, y1, x0, y0, 1, 0);
  return pts;
}
// Cloud: a rounded box whose outline puffs out in soft bumps.
function cloudPoly(w, h, i) {
  const pts = [], P = Math.PI, N = 360, k = 11, cx = w / 2, cy = h / 2, rx = w / 2 - i, ry = h / 2 - i;
  for (let n = 0; n < N; n++) {
    const t = n / N * 2 * P, ct = Math.cos(t), st = Math.sin(t);
    const sx = Math.sign(ct) * Math.pow(Math.abs(ct), 0.45), sy = Math.sign(st) * Math.pow(Math.abs(st), 0.45); // squircle base
    const bump = 0.9 + 0.1 * Math.pow(Math.abs(Math.sin(k * t / 2)), 0.6);
    pts.push([cx + sx * rx * bump, cy + sy * ry * bump]);
  }
  return pts;
}
// Shaped tops for cards that fold or stand: straight sides and bottom, a decorative top.
const topDepth = (shape, w) => shape === 'scalloptop' ? w / Math.max(3, Math.round(w / 22)) / 2 : shape === 'wavytop' ? w * 0.07 : shape === 'cloudtop' ? w * 0.36 : 0;
function topPoly(shape, w, h, i) {
  const P = Math.PI, d = topDepth(shape, w), pts = [[i, h - i]];
  if (shape === 'scalloptop') {
    const n = Math.max(3, Math.round(w / 22)), s = (w - 2 * i) / n;
    for (let k = 0; k < n; k++) pts.push(...arcPts(i + (k + 0.5) * s, d + i, s / 2, P, 2 * P, 14).slice(k ? 1 : 0));
  } else if (shape === 'wavytop') {
    for (let k = 0; k <= 90; k++) { const u = k / 90; pts.push([i + (w - 2 * i) * u, i + d * (0.5 + 0.5 * Math.cos(2 * P * 3 * u))]); }
  } else { // cloudtop: a tall middle bump between two lower shoulders ("a little gathering")
    const side = w * 0.27, mid = w - 2 * side;
    pts.push(...arcPts(i + side / 2, d * 0.55 + i, side / 2 - i * 0.5, P, 1.75 * P, 14));
    pts.push(...arcPts(w / 2, mid / 2 + i, mid / 2, 1.12 * P, 1.88 * P, 24));
    pts.push(...arcPts(w - i - side / 2, d * 0.55 + i, side / 2 - i * 0.5, 1.25 * P, 2 * P, 14));
  }
  pts.push([w - i, h - i]);
  return pts;
}
// Figurative die-cuts drawn as smooth curves through points in a unit box (x right, y down).
const SPLINES = {
  butterfly: [[0.5,0.2],[0.515,0.13],[0.55,0.04],[0.575,0.035],[0.545,0.15],[0.6,0.13],[0.72,0.04],[0.86,0.02],[0.96,0.08],[0.99,0.2],[0.95,0.36],[0.84,0.47],[0.7,0.53],[0.64,0.56],[0.74,0.62],[0.84,0.72],[0.85,0.85],[0.77,0.95],[0.65,0.96],[0.57,0.86],[0.535,0.8],[0.5,0.9],[0.465,0.8],[0.43,0.86],[0.35,0.96],[0.23,0.95],[0.15,0.85],[0.16,0.72],[0.26,0.62],[0.36,0.56],[0.3,0.53],[0.16,0.47],[0.05,0.36],[0.01,0.2],[0.04,0.08],[0.14,0.02],[0.28,0.04],[0.4,0.13],[0.455,0.15],[0.425,0.035],[0.45,0.04],[0.485,0.13]],
  pear: [[0.5, 0.11], [0.52, 0.02], [0.56, 0.0], [0.57, 0.04], [0.55, 0.12], [0.63, 0.15], [0.68, 0.27], [0.7, 0.4], [0.82, 0.53], [0.92, 0.69], [0.9, 0.86], [0.77, 0.97], [0.6, 1.0], [0.4, 1.0], [0.23, 0.97], [0.1, 0.86], [0.08, 0.69], [0.18, 0.53], [0.3, 0.4], [0.32, 0.27], [0.37, 0.15], [0.45, 0.12]],
  heart: [[0.5, 0.22], [0.62, 0.06], [0.8, 0.02], [0.96, 0.14], [0.98, 0.36], [0.86, 0.6], [0.66, 0.8], [0.5, 0.98], [0.34, 0.8], [0.14, 0.6], [0.02, 0.36], [0.04, 0.14], [0.2, 0.02], [0.38, 0.06]],
  lemonshape: [[0.03, 0.5], [0.1, 0.36], [0.24, 0.16], [0.5, 0.06], [0.76, 0.16], [0.9, 0.36], [0.97, 0.5], [0.9, 0.64], [0.76, 0.84], [0.5, 0.94], [0.24, 0.84], [0.1, 0.64]],
};
// Die-cut outlines keep (close to) their own proportions on any card, centred, instead of stretching to fill it.
const SPLINE_ASPECT = { butterfly: 1.3, heart: 1.05, pear: 0.82, lemonshape: 1.35 };
function fitSpline(shape, w, h) {
  const nat = SPLINE_ASPECT[shape] || w / h, a = Math.min(nat * 1.08, Math.max(nat / 1.08, w / h));
  const bw = Math.min(w, h * a), bh = bw / a, ox = (w - bw) / 2, oy = (h - bh) / 2;
  return splineShape(SPLINES[shape], bw, bh).map(([x, y]) => [x + ox, y + oy]);
}
function splineShape(ctrl, w, h, seg = 10) {
  const n = ctrl.length, out = [];
  for (let k = 0; k < n; k++) {
    const p0 = ctrl[(k - 1 + n) % n], p1 = ctrl[k], p2 = ctrl[(k + 1) % n], p3 = ctrl[(k + 2) % n];
    for (let s = 0; s < seg; s++) {
      const t = s / seg, t2 = t * t, t3 = t2 * t;
      const f = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      out.push([f(p0[0], p1[0], p2[0], p3[0]) * w, f(p0[1], p1[1], p2[1], p3[1]) * h]);
    }
  }
  return out;
}

// Envelope flaps. Drawn with the hinge along v = 0 and the flap reaching out to depth D,
// then placed so the hinge sits on the edge that touches the envelope body.
function flapPoly(shape, w, h) {
  const [, dir, type] = shape.split('-');
  const L = dir === 't' || dir === 'b' ? w : h, D = dir === 't' || dir === 'b' ? h : w;
  let c;
  if (type === 'point') c = [[0, 0], [L, 0], [L * 0.5 + 7, D - 2.2], ...arcPts(L * 0.5, D - 6, 6.2, 0.35, Math.PI - 0.35, 8), [L * 0.5 - 7, D - 2.2]];
  else if (type === 'bottom') c = [[0, 0], [L, 0], [L * 0.66, D], [L * 0.34, D]];
  else if (type === 'tab') { const t = Math.min(D * 0.45, L * 0.2); c = [[0, 0], [L, 0], [L - t, D - 1.5], [L - t - 2, D], [t + 2, D], [t, D - 1.5]]; }
  else { // scallop: a soft curve with scalloped edge
    c = [[0, 0], [L, 0]];
    for (let k = 1; k < 80; k++) { const a = k / 80 * Math.PI, rip = 1 + 0.05 * Math.abs(Math.sin(a * 9)); c.push([L / 2 + Math.cos(a) * L / 2 * (k > 2 && k < 78 ? rip : 1), Math.sin(a) * D * rip / 1.05]); }
  }
  const map = ([u, v]) => dir === 't' ? [u, h - v] : dir === 'b' ? [u, v] : dir === 'l' ? [w - v, u] : [v, u];
  return orient(c.map(map));
}
const area = pts => pts.reduce((a, p, k) => { const q = pts[(k + 1) % pts.length]; return a + p[0] * q[1] - q[0] * p[1]; }, 0);
const orient = pts => area(pts) < 0 ? pts.reverse() : pts;
// Rough inset toward the centroid (used only for the safe-area guide).
function inset(pts, i) {
  if (!i) return pts;
  const cx = pts.reduce((a, p) => a + p[0], 0) / pts.length, cy = pts.reduce((a, p) => a + p[1], 0) / pts.length;
  return pts.map(([x, y]) => { const d = Math.hypot(x - cx, y - cy) || 1, k = Math.max(0, 1 - i / d); return [cx + (x - cx) * k, cy + (y - cy) * k]; });
}
// Where the straight side of a shape starts (fold lines begin below the curve).
const sideStart = (shape, w) => shape === 'arch' ? w / 2 : shape === 'tag' ? Math.min(14, w * 0.25) : shape === 'cloudtop' ? w * 0.2 : shape === 'scalloptop' || shape === 'wavytop' ? topDepth(shape, w) : 0;

/* ---------- net geometry ---------- */

function geom(f) {
  let W = 0, H = 0;
  for (const p of f.panels) { W = Math.max(W, p.x + p.w); H = Math.max(H, p.y + p.h); }
  return { W, H, N: f.panels.length };
}

function hingeInfo(f, h) {
  const p = f.panels[h.p], c = f.panels[h.c], e = 0.01;
  if (Math.abs(c.x + c.w - p.x) < e) return { dir: 'v', side: 'left', pos: p.x, from: Math.max(p.y, c.y) + Math.max(sideStart(p.shape, p.w), sideStart(c.shape, c.w)), to: Math.min(p.y + p.h, c.y + c.h) };
  if (Math.abs(c.x - (p.x + p.w)) < e) return { dir: 'v', side: 'right', pos: c.x, from: Math.max(p.y, c.y) + Math.max(sideStart(p.shape, p.w), sideStart(c.shape, c.w)), to: Math.min(p.y + p.h, c.y + c.h) };
  if (Math.abs(c.y + c.h - p.y) < e) return { dir: 'h', side: 'above', pos: p.y, from: Math.max(p.x, c.x), to: Math.min(p.x + p.w, c.x + c.w) };
  return { dir: 'h', side: 'below', pos: c.y, from: Math.max(p.x, c.x), to: Math.min(p.x + p.w, c.x + c.w) };
}

const netPanelPoly = (f, k, inset = 0) => { const p = f.panels[k]; return shapePoly(p.shape, p.w, p.h, inset).map(([x, y]) => [x + p.x, y + p.y]); };

function netFolds(f) {
  return f.hinges.map(h => {
    const i = hingeInfo(f, h);
    return i.dir === 'v' ? { x1: i.pos, y1: i.from, x2: i.pos, y2: i.to, dir: 'v' } : { x1: i.from, y1: i.pos, x2: i.to, y2: i.pos, dir: 'h' };
  });
}

/* ---------- per printed side ---------- */
const mx = (f, side, x) => side === 'inside' ? x : geom(f).W - x;

function sidePanelPoly(f, side, k, inset = 0) {
  const pts = netPanelPoly(f, k, inset).map(([x, y]) => [mx(f, side, x), y]);
  return side === 'inside' ? pts : pts.reverse();
}
function sidePanelRect(f, side, k) {
  const p = f.panels[k];
  return { x: side === 'inside' ? p.x : geom(f).W - p.x - p.w, y: p.y, w: p.w, h: p.h };
}
function sideFolds(f, side) {
  return netFolds(f).map(l => ({ ...l, x1: mx(f, side, l.x1), x2: mx(f, side, l.x2) }));
}
function sideHoles(f, side) {
  return [
    ...(f.holes || []).map(h => ({ type: 'circle', ...h, x: mx(f, side, h.x) })),
    ...(f.slots || []).map(s => ({ type: 'slot', ...s, x: mx(f, side, s.x) })),
  ];
}
// Cut line = every panel edge that is not a fold.
function cutSegments(f, side) {
  const folds = sideFolds(f, side), segs = [], e = 0.05;
  const onFold = (a, b) => folds.some(l => l.dir === 'v'
    ? Math.abs(a[0] - l.x1) < e && Math.abs(b[0] - l.x1) < e && Math.min(a[1], b[1]) >= l.y1 - e && Math.max(a[1], b[1]) <= l.y2 + e
    : Math.abs(a[1] - l.y1) < e && Math.abs(b[1] - l.y1) < e && Math.min(a[0], b[0]) >= Math.min(l.x1, l.x2) - e && Math.max(a[0], b[0]) <= Math.max(l.x1, l.x2) + e);
  for (let k = 0; k < f.panels.length; k++) {
    const P = sidePanelPoly(f, side, k);
    for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; if (!onFold(a, b)) segs.push([a, b]); }
  }
  return segs;
}

// Where a role sits on a side: { side, rect } (or a list for multi-panel roles).
function roleRect(f, role) {
  const r = f.roles[role]; if (!r) return null;
  const [side, k] = r;
  return Array.isArray(k) ? k.map(i => ({ side, ...sidePanelRect(f, side, i) })) : { side, ...sidePanelRect(f, side, k) };
}

// Panel labels for the editor, per side.
function panelLabels(f, side) {
  const names = { cover: 'Front cover', back: 'Back', inL: 'Inside left', inR: 'Inside right', inC: 'Inside', flapL: 'Left flap', flapR: 'Right flap', front: 'Front', rear: 'Back', flap: 'Top flap', liner: 'Flap lining' };
  if (f.kind === 'envelope') Object.assign(names, { front: 'Front · address', back: 'Bottom flap' });
  const out = {};
  for (const [role, [s, k]] of Object.entries(f.roles)) {
    if (s !== side) continue;
    if (Array.isArray(k)) k.forEach((i, n) => out[i] = 'Page ' + (n + 1));
    else out[k] = names[role] || role;
  }
  if (f.id === 'placecard') { out[0] = side === 'outside' ? 'Back (prints upside down)' : 'Inside'; if (side === 'inside') out[1] = 'Inside'; }
  return out;
}

// Side names: folded pieces have an outside and an inside; flat ones a front and a back.
const sideNames = f => f.hinges.length ? { outside: 'Outside', inside: 'Inside' } : { outside: 'Front', inside: 'Back' };

const gsmToMm = gsm => +(gsm * 0.00118).toFixed(2);
const gsmToLb = gsm => Math.round(gsm * 0.37);
