/* Letterstage Studio — templates.
   A template = a visual style (palette + artwork + type) laid out by the
   format's kind (card, menu, place card…), so every format gets every style. */

let _id = Date.now() % 100000;
const uid = () => 'i' + (_id++).toString(36);

const STYLES = {
  garden:  { name: 'Garden party', bg: PAL.paper, inBg: PAL.paper, ink: PAL.cobalt, inInk: PAL.cobalt, art: 'bouquet', small: 'bow', accent: PAL.coral, title: 'serif-italic' },
  lemon:   { name: 'Lemon supper', bg: PAL.sunlight, inBg: PAL.paper, inPattern: 'gingham', ink: PAL.cobalt, inInk: PAL.cobalt, art: 'lemon-branch', small: 'vase', accent: PAL.coral, title: 'serif-italic' },
  evening: { name: 'Cobalt evening', bg: PAL.cobalt, inBg: PAL.paper, ink: PAL.paper, inInk: PAL.cobalt, art: 'bow-gold-ribbon', small: 'star', accent: PAL.marigold, title: 'serif-italic' },
  blossom: { name: 'Blush blossom', bg: PAL.blush, inBg: PAL.white, ink: PAL.cobalt, inInk: PAL.cobalt, art: 'flower', small: 'blossom', accent: PAL.coral, title: 'script' },
  picnic:  { name: 'Cherry picnic', bg: PAL.white, pattern: 'gingham', inBg: PAL.white, ink: PAL.cobalt, inInk: PAL.cobalt, art: 'cherries', small: 'lemon', accent: PAL.coral, title: 'hand' },
  painted: { name: 'Painted garden', bg: PAL.paper, inBg: PAL.paper, ink: PAL.cobalt, inInk: PAL.cobalt, full: 'painting-1', art: 'bouquet', small: 'bellflower', accent: PAL.coral, title: 'serif-italic' },
  holiday: { name: 'Merry little', seasonal: true, bg: '#F6EEDF', inBg: PAL.white, ink: '#2F4A3A', inInk: '#2F4A3A', art: 'wreath', small: 'bow-red', accent: '#C0312F', title: 'serif-italic', greet: 'merry & bright' },
  candy:   { name: 'Candy stripe', seasonal: true, bg: '#F8E1E6', pattern: 'stripes', inBg: PAL.white, ink: '#B8302F', inInk: '#2F4A3A', art: 'bauble-pink', small: 'candy-cane', accent: '#2F4A3A', title: 'script', greet: 'Merry Christmas' },
  meadow:  { name: 'Meadow ribbon', bg: PAL.cornflower, inBg: PAL.blush, ink: PAL.white, inInk: PAL.cobalt, full: 'painting-2', art: 'bellflower', small: 'wave', accent: PAL.cobalt, title: 'script', pattern: 'none' },
  // Suites where every piece is different but they still belong together: `vary` restyles a piece by its format, kind or category.
  fifty:    { name: 'Party fifty', bg: '#FFF8EE', inBg: '#FFF8EE', ink: '#E0452B', inInk: '#183DA4', art: 'cake', small: 'cherries', accent: '#F29AB4', title: 'didone',
    vary: { stack: { bg: '#E9DEF7', ink: '#183DA4', art: 'cherries', small: 'bow' }, menu: { ink: '#183DA4', art: 'dopamine-cherries-bow', small: 'fig' }, tag: { art: 'hydrangea', ink: '#183DA4' }, tent: { art: 'cherries' }, envelope: { bg: '#D9CCF2', ink: '#183DA4', inPattern: 'confetti' }, card: { art: 'bow' } } },
  provence: { name: 'Provence post', bg: '#F8EADB', inBg: '#F8EADB', ink: '#183DA4', inInk: '#183DA4', art: 'folk-pink-tulip-sprig', small: 'butterfly-yellow-watercolour', accent: '#E0452B', title: 'vibes',
    vary: { envelope: { bg: '#183DA4', ink: '#FFF2DD', inBg: '#F3B7B0' }, menu: { art: 'gouache-red-poppy-fern', ink: '#C8392B' }, stack: { art: 'butterfly-yellow-watercolour', small: 'laurel', ink: '#C8392B' }, tag: { art: 'laurel' }, tent: { art: 'folk-pink-tulip-sprig' } } },
  citrus:   { name: 'Citrus stripe', bg: '#FFF8EA', inBg: '#FFF8EA', ink: '#2B2A26', inInk: '#2B2A26', art: 'lemon-branch', small: 'lemon', accent: '#E5A21A', title: 'marker', inPattern: 'awning',
    vary: { tent: { pattern: 'awning', art: 'lemon' }, stack: { art: 'lemon' }, envelope: { inPattern: 'awning' } } },
  seasons:  { name: 'Seasons', bg: '#C9B6EC', inBg: '#FFF4E6', ink: '#4A1830', inInk: '#4A1830', art: 'fig', small: 'dopamine-cherries-bow', accent: '#E8541E', title: 'didone',
    vary: { invite: { bg: '#FFF4E6' }, tent: { bg: '#FFF4E6' }, stack: { bg: '#B7C2E8' }, envelope: { bg: '#8C9A3C', ink: '#FFF4E6', inPattern: 'awning' } } },
  jardin:   { name: 'Dîner au jardin', bg: '#FBEDE4', inBg: '#FBEDE4', ink: '#183DA4', inInk: '#183DA4', art: 'butterfly', small: 'bellflower', accent: '#E0452B', title: 'serif-italic',
    vary: { menu: { bg: '#6B3F2C', ink: '#FFF2DD', art: 'bloom' }, envelope: { bg: '#E9A9A0', ink: '#6B3F2C' }, tent: { art: 'bloom' }, stack: { art: 'bloom' } } },
  // ready-made sets each have their own painted look (sisters, not twins)
  poppy:   { name: 'Icelandic poppy', bg: '#FFF6EE', inBg: '#FBE6DC', ink: '#8E3424', inInk: '#8E3424', art: 'poppy-orange-stem', small: 'poppy-peach-head', accent: '#E07A4F', title: 'vibes',
    vary: { envelope: { bg: '#F3CDBD', inPattern: 'none' }, stack: { art: 'poppy-peach-head', small: 'poppy-bud' }, tag: { art: 'poppy-yellow-head' } } },
  atelier: { name: 'Atelier green', bg: '#F3F0E6', inBg: '#F3F0E6', ink: '#2F4A3A', inInk: '#2F4A3A', art: 'gouache-lily-stem', small: 'poppy-leaf', accent: '#C0623E', title: 'italiana',
    vary: { stack: { art: 'gouache-orange-tubular-blooms' } } },
  tomato:  { name: 'Tomato supper', bg: '#FFF8EC', inBg: '#FFF8EC', inPattern: 'check', ink: '#B8331F', inInk: '#B8331F', art: 'dopamine-tomatoes', small: 'dopamine-lemon-branch', accent: '#2F6B3A', title: 'fraunces',
    vary: { menu: { art: 'dopamine-lemon-branch', small: 'dopamine-tomatoes' }, tent: { art: 'dopamine-tomatoes' }, stack: { art: 'dopamine-cherry-cluster' } } },
  bauble:  { name: 'Painted baubles', seasonal: true, bg: '#F8E6EB', inBg: '#FFFAF6', ink: '#A82B2B', inInk: '#2F4A3A', art: 'bauble-pink-dots', small: 'ornament-strawberry', accent: '#2F4A3A', title: 'script', greet: 'Merry Christmas',
    vary: { wrap: { bg: '#FBEFF2' }, ribbon: { bg: '#A82B2B', ink: '#FFF4E6' }, tag: { art: 'bauble-blue-vine' }, stack: { art: 'bauble-red-swirl' } } },
  butter:  { name: 'Ooh Butter! table', bg: '#FFF3CF', inBg: '#FFFBEF', ink: '#24357A', inInk: '#24357A', art: 'dopamine-lemon-branch', small: 'folk-red-daisy-meadow', accent: '#D9472B', title: 'fraunces', brand: 'butter',
    vary: { menu: { art: 'dopamine-tomatoes', small: 'dopamine-lemon-branch' }, tent: { art: 'dopamine-lemon-branch' }, stack: { art: 'dopamine-cherries-bow' } } },
  // Folk market: the first collection theme. One palette, two typefaces and a wavy edge across a whole set of food gifts.
  folkmarket: { name: 'Folk market', bg: '#FFF6DC', inBg: '#FFFAEA', ink: '#1F2F8F', inInk: '#1F2F8F', art: 'dopamine-cherry-cluster', small: 'dopamine-cherries-bow', accent: '#E2402B', title: 'youngserif', hand: 'grapenuts', edge: 'wavy',
    swatches: ['#1F2F8F', '#E2402B', '#6F7A1E', '#F8B7C9', '#FFF6DC', '#FFFAEA'],
    vary: { jarlid: { art: 'dopamine-cherries-bow' }, jarlabel: { art: 'dopamine-cherry-cluster' }, bagtopper: { art: 'dopamine-lemon-branch', small: 'dopamine-cherries-bow' },
      fudgeband: { art: 'dopamine-cherries-bow', small: 'ornament-strawberry' }, tag: { art: 'ornament-strawberry', small: 'dopamine-cherries-bow' },
      ingredients: { art: 'dopamine-red-tulips', small: 'ornament-strawberry' }, recipe: { art: 'dopamine-cherry-cluster', small: 'dopamine-cherries-bow' },
      envelope: { bg: '#1F2F8F', ink: '#FFFAEA', inBg: '#F8B7C9', inPattern: 'none' }, tent: { art: 'dopamine-red-tulips' } } },
  blank:   { name: 'Blank', bg: PAL.paper, inBg: PAL.paper, ink: PAL.cobalt, inInk: PAL.cobalt, blank: true },
};
const STYLE_ORDER = ['folkmarket', 'garden', 'poppy', 'tomato', 'atelier', 'fifty', 'provence', 'citrus', 'seasons', 'jardin', 'lemon', 'evening', 'blossom', 'picnic', 'holiday', 'bauble', 'candy', 'painted', 'meadow', 'blank'];

const DETAILS_DEFAULT = { name: 'Ada Linden', title: 'Florist & stylist', company: 'Linden & Bloom', email: 'hello@lindenbloom.com', web: 'lindenbloom.com', phone: '+44 20 7946 0958', address: '12 Linden Row, London' };

// Event details: the sample words the templates start with, and how to swap them for the host's own.
const EVENT_SAMPLE = { occasion: 'June’s fortieth', host: 'June', date: 'Saturday 14 June', time: '7 PM', venue: '12 Linden Row, London', rsvp: '1 June', email: 'june@example.com' };
const EVENT_FIELDS = [['occasion', 'What it’s for', 'Sam’s thirtieth'], ['host', 'Host’s name', 'Sam'], ['date', 'Date', 'Saturday 14 June'], ['time', 'Time', '7 PM'],
  ['venue', 'Where', '12 Linden Row, London'], ['rsvp', 'Reply by', '1 June'], ['email', 'Replies to', 'sam@email.com']];
const shortDay = s => s.replace(/^(Mon|Tues|Wednes|Thurs|Fri|Satur|Sun)day\b/i, m => m.slice(0, 3));
function swapEvent(text, from, to) {
  if (!text || !to) return text;
  const rep = (a, b) => { if (!a || !b || a === b) return; text = text.split(a).join(b); const A = a.toUpperCase(), B = b.toUpperCase(); if (A !== a) text = text.split(A).join(B); };
  const pairs = (k, a, b) => {
    if (k === 'venue') return [[a, b], [a.split(',')[0], b.split(',')[0]]];
    if (k === 'date') return [[a, b], [shortDay(a), shortDay(b)]];
    if (k === 'rsvp') return [['by ' + a, 'by ' + b], ...(a === EVENT_SAMPLE.rsvp ? [['by the first of June', 'by ' + b]] : [])];
    if (k === 'host') return [['by ' + a + '\u0000', 'by ' + b + '\u0000'], [',\n' + a, ',\n' + b], [a + '’s kitchen', b + '’s kitchen'], ['from ' + a + ' ·', 'from ' + b + ' ·']];
    return [[a, b]];
  };
  text += '\u0000'; // marks the end, so "by June" at the very end can be told from "by 1 June"
  for (const k of ['occasion', 'venue', 'date', 'time', 'rsvp', 'email', 'host']) {
    const a = (from && from[k]) || EVENT_SAMPLE[k], b = (to[k] || '').trim();
    if (b) for (const [x, y] of pairs(k, a, b)) rep(x, y);
  }
  return text.slice(0, -1);
}

/* ---------- item helpers ---------- */
const img = (key, x, y, w, extra = {}) => ({ id: uid(), type: 'image', key, x, y, w, rot: 0, ...extra });
const txt = (text, x, y, font, size, color, extra = {}) => ({ id: uid(), type: 'text', text, x, y, font, size, color, align: 'center', ls: 0, rot: 0, ...extra });
const shape = (kind, x, y, w, h, color, extra = {}) => ({ id: uid(), type: 'shape', kind, x, y, w, h, color, fill: false, dash: false, rot: 0, ...extra });
const stamp = (art, x, y, w, color, extra = {}) => ({ id: uid(), type: 'stamp', art, x, y, w, color, value: '1st', rot: 0, ...extra });
const postmark = (x, y, w, color, extra = {}) => ({ id: uid(), type: 'postmark', x, y, w, color, text: 'LETTERSTAGE · WITH LOVE · ', date: '14 JUN', rot: 0, ...extra });
const frame = (x, y, w, h, color, style = 'line', extra = {}) => ({ id: uid(), type: 'shape', kind: 'frame', style, x, y, w, h, color, stroke: 0.35, radius: 0, rot: 0, ...extra });
const C = (r, fx = 0.5, fy = 0.5) => [r.x + r.w * fx, r.y + r.h * fy];
// Width for a picture so it fits a box (tall art like cherries must not run into the words below).
const aspectOf = key => (typeof ART !== 'undefined' && ART[key]?.aspect) || 1;
const fitW = (key, maxW, maxH) => Math.min(maxW, maxH * aspectOf(key));

function blankDesign(st) {
  return { outside: { bg: st.bg, pattern: st.pattern || 'none', items: [] }, inside: { bg: st.inBg, pattern: st.inPattern || 'none', items: [] } };
}

// Artwork for a panel: a full-bleed painting or a vignette.
function cover(st, r, fy = 0.4, scale = 0.86) {
  if (st.full) return [img(st.full, ...C(r, 0.5, 0.5), Math.max(r.w, r.h * 1.5) + 2 * BLEED)];
  return [img(st.art, ...C(r, 0.5, fy), r.w * scale)];
}
const isFull = st => !!st.full;
// When artwork fills the panel, put words on a small paper label so they stay readable.
function label(st, r, fy, h = 26) {
  return isFull(st) ? [shape('rect', r.x + r.w / 2, r.y + r.h * fy, r.w * 0.72, h, PAL.paper, { fill: true, radius: 2 })] : [];
}

const LAYOUTS = {
  card(f, st) {
    const d = blankDesign(st), c = roleRect(f, 'cover'), b = roleRect(f, 'back'), L = roleRect(f, 'inL'), Ri = roleRect(f, 'inR');
    d.outside.items.push(
      ...cover(st, c, 0.4), ...label(st, c, 0.8),
      txt(st.greet || 'thank you', ...C(c, 0.5, 0.8), st.title, f.id === 'arch' ? 30 : 34, isFull(st) ? PAL.cobalt : st.ink),
      img('asterisk', ...C(b, 0.5, 0.82), 8), txt('LETTERSTAGE', ...C(b, 0.5, 0.89), 'sans', 5.5, st.ink, { ls: 0.28 }),
    );
    d.inside.items.push(
      img(st.small, ...C(L, 0.5, 0.48), L.w * 0.5),
      txt('Dear friend,', ...C(Ri, 0.5, 0.3), 'hand', 22, st.inInk),
      txt('For a wonderful evening,\nand the kind of company\nthat makes it special.', ...C(Ri, 0.5, 0.48), 'serif', 12.5, st.inInk),
      txt('— with love', ...C(Ri, 0.5, 0.68), 'hand', 18, st.accent),
    );
    return d;
  },
  gatefold(f, st) {
    const d = blankDesign(st), W = geom(f).W, H = geom(f).H, b = roleRect(f, 'back'), Lc = roleRect(f, 'inC'), L = roleRect(f, 'inL'), Rr = roleRect(f, 'inR');
    // one picture spans both flaps when the card is closed: draw it twice, split at the seam
    const art = st.full || st.art, aw = st.full ? 160 : 92;
    d.outside.items.push(img(art, W, H * 0.42, aw), img(art, 0, H * 0.42, aw), img('seal', W, H * 0.62, 30), img('seal', 0, H * 0.62, 30),
      txt('LETTERSTAGE', ...C(b, 0.5, 0.9), 'sans', 5.5, st.ink, { ls: 0.28 }));
    d.inside.items.push(
      txt('You are\ninvited', ...C(Lc, 0.5, 0.3), st.title, 30, st.inInk),
      txt('A garden supper for\nJune’s fortieth', ...C(Lc, 0.5, 0.52), 'serif', 12, st.inInk),
      shape('line', ...C(Lc, 0.5, 0.63), 30, 0.3, st.accent),
      txt('SATURDAY 14 JUNE · 7 PM\n12 LINDEN ROW', ...C(Lc, 0.5, 0.72), 'sans', 6.5, st.inInk, { ls: 0.18 }),
      img(st.small, ...C(L, 0.5, 0.5), L.w * 0.7), img(st.art === 'bow-gold-ribbon' ? 'sprig' : st.art, ...C(Rr, 0.5, 0.5), Rr.w * 0.8),
    );
    return d;
  },
  accordion(f, st) {
    const d = blankDesign(st), c = roleRect(f, 'cover'), b = roleRect(f, 'back'), pages = roleRect(f, 'pages');
    d.outside.items.push(...cover(st, c, 0.35, 0.86), ...label(st, c, 0.68, 30),
      txt('a moment\nfor you', ...C(c, 0.5, 0.68), st.title, 22, isFull(st) ? PAL.cobalt : st.ink),
      img('asterisk', ...C(b, 0.5, 0.82), 7), txt('LETTERSTAGE', ...C(b, 0.5, 0.9), 'sans', 4.6, st.ink, { ls: 0.28 }));
    const story = [['flower', 'bloom'], ['lemon', 'gather'], ['cherries', 'savour'], ['bow', 'keep']];
    pages.forEach((r, i) => d.inside.items.push(img(story[i][0], ...C(r, 0.5, 0.4), r.w * (i === 2 ? 0.46 : 0.7)), txt(story[i][1], ...C(r, 0.5, 0.75), st.title, 19, st.inInk)));
    return d;
  },
  flat(f, st) {
    const d = blankDesign(st), fr = roleRect(f, 'front'), r = roleRect(f, 'rear');
    d.outside.items.push(...(st.full ? cover(st, fr) : [img(st.art, ...C(fr, 0.5, 0.42), tallFit(st.art, fr.h * 0.95, fr.h * 0.7))]),
      ...(st.full ? [] : [txt(st.greet || 'greetings from the garden', ...C(fr, 0.5, 0.86), st.title, 16, st.ink)]));
    d.inside.items.push(
      stamp(st.small === 'star' ? 'sprig' : st.small, ...C(r, 0.87, 0.24), 19, st.accent === PAL.coral ? PAL.cornflower : st.accent),
      postmark(...C(r, 0.66, 0.22), 15, PAL.cornflower),
      shape('lines', ...C(r, 0.76, 0.66), r.w * 0.38, 30, PAL.cornflower, { n: 4 }),
      shape('line', ...C(r, 0.52, 0.52), 0.3, r.h * 0.76, PAL.cornflower),
      txt('Wish you\nwere here.\n\nThe lemons\nare ripe!', ...C(r, 0.25, 0.46), 'hand', 16, st.inInk),
      txt('LETTERSTAGE', ...C(r, 0.15, 0.92), 'sans', 4.5, PAL.cornflower, { ls: 0.28 }));
    return d;
  },
  invite(f, st) {
    const d = blankDesign(st), fr = roleRect(f, 'front'), r = roleRect(f, 'rear');
    const arch = f.panels[0].shape === 'scallop';
    d.outside.items.push(...(st.full ? cover(st, fr) : [img(st.art, ...C(fr, 0.5, 0.27), fitW(st.art, fr.w * 0.62, fr.h * 0.4))]), ...label(st, fr, 0.66, 74),
      txt({ scallop: 'Supper in\nthe garden', wavyinvite: 'Join us\nfor supper' }[f.id] || 'You’re\ninvited', ...C(fr, 0.5, 0.56), st.title, 34, isFull(st) ? PAL.cobalt : st.ink),
      txt('in honour of June’s fortieth', ...C(fr, 0.5, 0.69), 'serif-italic', 14, isFull(st) ? PAL.cobalt : st.ink),
      txt('SATURDAY 14 JUNE · 7 PM\n12 LINDEN ROW, LONDON', ...C(fr, 0.5, 0.8), 'sans', 8, isFull(st) ? PAL.cobalt : st.ink, { ls: 0.18, lh: 1.5 }),
      ...(arch ? [] : []));
    d.inside.items.push(img(st.small, ...C(r, 0.5, 0.32), fitW(st.small, r.w * 0.4, r.h * 0.24)),
      txt('Kindly reply\nby 1 June', ...C(r, 0.5, 0.58), st.title, 24, st.inInk),
      txt('june@example.com', ...C(r, 0.5, 0.7), 'sans', 8.5, st.inInk, { ls: 0.08 }));
    return d;
  },
  menu(f, st) {
    const d = blankDesign(st), fr = roleRect(f, 'front'), r = roleRect(f, 'rear');
    const arch = f.panels[0].shape === 'arch', top = arch ? 0.2 : 0.12;
    const ink = st.full ? PAL.cobalt : st.ink;
    if (st.full) d.outside.items.push(img(st.full, ...C(fr, 0.5, 0.5), fr.h * 1.5 + 6), shape('rect', ...C(fr, 0.5, 0.56), fr.w * 0.8, fr.h * 0.74, PAL.paper, { fill: true, radius: 2 }));
    else d.outside.items.push(img(st.art, ...C(fr, 0.5, top), fr.w * 0.5));
    d.outside.items.push(
      txt('Supper', ...C(fr, 0.5, top + 0.13), st.title, 30, ink),
      txt('SATURDAY 14 JUNE', ...C(fr, 0.5, top + 0.2), 'sans', 5.5, ink, { ls: 0.28 }),
      shape('line', ...C(fr, 0.5, top + 0.245), 24, 0.3, st.accent),
      ...[['to begin', 'Burrata, blood orange,\nwild fennel'], ['the main', 'Slow lemon chicken,\ncharred greens'], ['to finish', 'Olive oil cake,\nmarigold cream']]
        .flatMap(([h, b], i) => [txt(h, ...C(fr, 0.5, top + 0.31 + i * 0.16), 'serif-italic', 15, ink), txt(b, ...C(fr, 0.5, top + 0.37 + i * 0.16), 'serif', 10.5, ink)]),
    );
    d.inside.items.push(img(st.small, ...C(r, 0.5, 0.45), r.w * 0.45), txt('with love, from our table', ...C(r, 0.5, 0.62), st.title, 14, st.inInk));
    return d;
  },
  tent(f, st) {
    const d = blankDesign(st), fr = roleRect(f, 'front'), b = roleRect(f, 'back');
    d.outside.items.push(
      img(st.full ? st.art : st.small === 'star' ? 'sprig' : st.art, ...C(fr, 0.2, 0.5), fitW(st.full ? st.art : st.small === 'star' ? 'sprig' : st.art, fr.h * 0.62, fr.h * 0.84)),
      txt('Maya', ...C(fr, 0.6, 0.5), st.title === 'hand' ? 'hand' : st.title, 30, st.ink),
      // the back panel prints upside down so it reads correctly from across the table
      txt('Maya', ...C(b, 0.5, 0.5), st.title === 'hand' ? 'hand' : st.title, 26, st.ink, { rot: 180 }),
    );
    // Ooh Butter! templates sign the inside of the place card, small and centred: keep it or delete it
    if (st.brand === 'butter') d.inside.items.push(txt('Ooh Butter!', ...C(roleRect(f, 'front'), 0.5, 0.5), 'vibes', 20, st.accent), txt('A TABLE FROM THE BOOK', ...C(roleRect(f, 'front'), 0.5, 0.68), 'sans', 6, st.ink, { ls: 0.3 }));
    return d;
  },
  // Bag topper: folds over the top of a paper bag. The front reads from the shop side,
  // the back half hangs behind the bag, so its words print upside down on the flat sheet.
  topper(f, st) {
    const d = blankDesign(st), fr = roleRect(f, 'front'), b = roleRect(f, 'back');
    d.outside.items.push(
      img(st.art, ...C(fr, 0.5, 0.45), fitW(st.art, fr.w * 0.5, fr.h * 0.34)),
      txt('Rosemary focaccia', ...C(fr, 0.5, 0.72), st.title, 18, st.ink),
      txt('baked this morning', ...C(fr, 0.5, 0.86), 'hand', 13, st.accent),
      img(st.small, ...C(b, 0.5, 0.6), fitW(st.small, b.w * 0.26, b.h * 0.22), { rot: 180 }),
      txt('Warm for 5 minutes at 180°C.', ...C(b, 0.5, 0.38), 'serif', 11, st.ink, { rot: 180 }),
      txt('Best eaten today.', ...C(b, 0.5, 0.24), 'hand', 13, st.accent, { rot: 180 }),
    );
    return d;
  },
  programme(f, st) {
    const d = blankDesign(st), c = roleRect(f, 'cover'), b = roleRect(f, 'back'), L = roleRect(f, 'inL'), Ri = roleRect(f, 'inR');
    d.outside.items.push(img(st.art, ...C(c, 0.5, 0.32), fitW(st.art, c.w * 0.6, c.h * 0.34)),
      txt('Order of\nthe day', ...C(c, 0.5, 0.64), st.title, 34, st.ink), txt('SATURDAY 14 JUNE 2027', ...C(c, 0.5, 0.79), 'sans', 7.5, st.accent, { ls: 0.3 }),
      img(st.small, ...C(b, 0.5, 0.45), fitW(st.small, b.w * 0.3, b.h * 0.2)), txt('thank you for being here', ...C(b, 0.5, 0.62), st.title, 16, st.ink));
    d.inside.items.push(txt('Welcome', ...C(L, 0.5, 0.2), st.title, 28, st.inInk),
      txt('We are so glad you could join us\nfor a day in the garden. Find your\nname at the long table, and stay\nfor dancing under the lights.', ...C(L, 0.5, 0.42), 'serif', 12, st.inInk),
      img(st.small, ...C(L, 0.5, 0.75), fitW(st.small, L.w * 0.3, L.h * 0.18)),
      txt('The day', ...C(Ri, 0.5, 0.15), st.title, 26, st.inInk),
      ...[['3 PM', 'Ceremony in the garden'], ['4 PM', 'Drinks on the lawn'], ['6 PM', 'Supper at the long table'], ['8 PM', 'Toasts & cake'], ['9 PM', 'Dancing']]
        .flatMap(([t, w], i) => [txt(t, ...C(Ri, 0.5, 0.28 + i * 0.13), 'sans', 7.5, st.accent, { ls: 0.28 }), txt(w, ...C(Ri, 0.5, 0.33 + i * 0.13), 'serif-italic', 13, st.inInk)]));
    return d;
  },
  tag(f, st) {
    const d = blankDesign(st), fr = roleRect(f, 'front'), r = roleRect(f, 'rear');
    d.outside.items.push(...(st.full ? cover(st, fr) : [img(st.art, ...C(fr, 0.5, 0.52), fr.w * 0.62)]),
      ...label(st, fr, 0.82, 12),
      txt('WITH LOVE', ...C(fr, 0.5, 0.82), 'sans', 7, isFull(st) ? PAL.cobalt : st.ink, { ls: 0.3 }));
    d.inside.items.push(txt('To', ...C(r, 0.22, 0.42), 'serif-italic', 15, st.inInk), shape('line', ...C(r, 0.6, 0.45), r.w * 0.5, 0.3, PAL.cornflower),
      txt('From', ...C(r, 0.25, 0.62), 'serif-italic', 15, st.inInk), shape('line', ...C(r, 0.63, 0.65), r.w * 0.44, 0.3, PAL.cornflower),
      img(st.small, ...C(r, 0.5, 0.84), r.w * 0.36));
    return d;
  },
  badge(f, st) {
    const d = blankDesign(st), fr = roleRect(f, 'front'), r = roleRect(f, 'rear');
    if (st.full) d.outside.items.push(...cover(st, fr), shape('rect', ...C(fr, 0.5, 0.6), fr.w * 0.8, fr.h * 0.56, PAL.paper, { fill: true, radius: 2 }));
    else d.outside.items.push(img(st.small === 'star' ? 'sprig' : st.small, ...C(fr, 0.86, 0.72), fr.h * 0.42));
    const ink = isFull(st) ? PAL.cobalt : st.ink;
    d.outside.items.push(
      txt('HELLO, MY NAME IS', ...C(fr, 0.5, 0.36), 'sans', 5.5, ink, { ls: 0.28 }),
      txt('Alex', ...C(fr, 0.5, 0.6), st.title, 30, ink),
      txt('Garden supper · 2027', ...C(fr, 0.5, 0.82), 'serif-italic', 9, ink));
    d.inside.items.push(img('asterisk', ...C(r, 0.5, 0.5), 9));
    return d;
  },
  envelope(f, st) {
    const d = blankDesign(st), fr = roleRect(f, 'front'), fl = roleRect(f, 'flap'), ln = roleRect(f, 'liner'), bk = roleRect(f, 'back');
    const k = fr.w / 162;
    d.outside.items.push(
      stamp(st.full ? st.art : st.small === 'star' ? 'sprig' : st.small, ...C(fr, 0.86, 0.27), 20 * k, st.accent === PAL.coral ? PAL.cornflower : st.accent),
      postmark(...C(fr, 0.66, 0.24), 17 * k, PAL.cornflower),
      txt('Maya Linden\n12 Linden Row\nLondon N1 2AB', ...C(fr, 0.5, 0.64), 'hand', 17 * k, st.ink),
      img(st.small === 'star' ? 'sprig' : st.art, ...C(fr, 0.13, 0.78), fr.w * 0.18),
      img('seal', ...C(fl, 0.5, 0.78), 18 * k),
      txt('from June · 4 Orchard Lane', ...C(bk, 0.5, 0.4), 'serif-italic', 9 * k, st.ink),
    );
    // the lining shows when the flap opens
    d.inside.pattern = st.inPattern || (st.full ? 'none' : 'gingham');
    d.inside.items.push(st.full ? img(st.full, ...C(ln, 0.5, 0.62), ln.w * 1.05) : img(st.art, ...C(ln, 0.5, 0.6), ln.w * 0.62));
    return d;
  },
  ribbon(f, st) {
    const d = blankDesign(st), r = roleRect(f, 'front');
    const words = st.greet ? st.greet : 'with love';
    for (let x = 22, i = 0; x < r.w - 10; x += 46, i++) {
      d.outside.items.push(i % 2 ? img(st.small === 'star' ? 'sprig' : st.small, x, r.h / 2, 15) : txt(words, x, r.h / 2, st.title, st.title === 'script' ? 15 : 13, st.ink));
    }
    return d;
  },
  wrap(f, st) {
    const d = blankDesign(st), g = geom(f), [tx, ty] = f.tile;
    const A = st.full ? st.art : st.art, B = st.small === 'star' ? 'sprig' : st.small;
    const motifs = [[A, 0.27, 0.3, 0.46, -8], [B, 0.77, 0.8, 0.3, 14]];
    for (let i = 0; i < Math.round(g.W / tx); i++) for (let j = 0; j < Math.round(g.H / ty); j++) {
      for (const [key, fx, fy, fw, rot] of motifs) {
        const x = (i + fx) * tx, y = (j + fy + (i % 2) * 0.5) * ty;
        // copies across each edge so the sheets tile seamlessly when taped together
        for (const dx of [0, -g.W, g.W]) for (const dy of [0, -g.H, g.H]) {
          const X = ((x % g.W) + g.W) % g.W + dx, Y = ((y % g.H) + g.H) % g.H + dy, w = tx * fw;
          if (X + w < -BLEED || X - w > g.W + BLEED || Y + w < -BLEED || Y - w > g.H + BLEED) continue;
          d.outside.items.push(img(key, X, Y, w, { rot: rot * ((i + j) % 2 ? -1 : 1) }));
        }
      }
    }
    return d;
  },
  stack(f, st) {
    const d = blankDesign(st), r0 = roleRect(f, 'front'), base = COPY[f.copy] || COPY.sticker, spec = r0.w > r0.h * 1.3 && base.wide ? { ...base, ...base.wide } : base;
    const fancy = !['rect', 'rounded', undefined, null].includes(f.panels[0].shape); // wavy, cloud and ticket edges eat into the corners
    for (const [side, role] of [['outside', 'front'], ['inside', 'rear']]) {
      const r = roleRect(f, role), list = spec[side === 'outside' ? 'front' : 'rear'] || [], out = d[side].items;
      const ink = side === 'outside' ? st.ink : st.inInk, k = Math.min(r.w, r.h) / 100;
      if (side === 'outside' && st.full && list.some(e => e[0] === 'art')) {
        out.push(img(st.full, ...C(r, 0.5, 0.5), Math.max(r.w, r.h * 1.5) + 2 * BLEED));
        const ys = list.filter(e => e[0] === 't').map(e => e[2]);
        if (ys.length) out.push(shape('rect', ...C(r, 0.5, (Math.min(...ys) + Math.max(...ys)) / 2), r.w * 0.82, (Math.max(...ys) - Math.min(...ys)) * r.h + 22 * k, PAL.paper, { fill: true, radius: 2 }));
      }
      const tint = st.full && side === 'outside' ? PAL.cobalt : ink;
      for (const e of list) {
        const [type] = e, o = e[e.length - 1] && typeof e[e.length - 1] === 'object' ? e[e.length - 1] : {};
        const fx = o.fx ?? 0.5;
        if (type === 'art' && !st.full) out.push(img(st.art, ...C(r, fx, e[1]), fitW(st.art, r.w * e[2], r.h * (o.h ?? 0.36))));
        else if (type === 'small') { const k2 = st.small === 'star' ? 'sprig' : st.small; out.push(img(k2, ...C(r, fx, e[1]), fitW(k2, r.w * e[2], r.h * (o.h ?? 0.2)))); }
        else if (type === 'mark') out.push(img('asterisk', ...C(r, fx, e[1]), r.w * e[2]));
        else if (type === 't') {
          const font = e[3] === 'title' ? st.title : e[3];
          out.push(txt(e[1], ...C(r, fx, e[2]), font, e[4], o.accent ? st.accent : tint, { ls: o.ls || 0, align: o.align || 'center' }));
        }
        else if (type === 'line') out.push(shape('line', ...C(r, fx, e[1]), r.w * e[2], 0.3, o.accent ? st.accent : PAL.cornflower));
        else if (type === 'lines') out.push(shape('lines', ...C(r, fx, e[1]), r.w * e[2], r.h * e[3], PAL.cornflower, { n: e[4] }));
        else if (type === 'frame') { if (fancy) continue; /* the die-cut edge is the frame */ const ins = e[1]; out.push(frame(r.x + r.w / 2, r.y + r.h / 2, r.w - 2 * ins, r.h - 2 * ins, o.accent ? st.accent : tint, e[2])); }
        else if (type === 'band') out.push(shape('rect', ...C(r, 0.5, e[1]), r.w + 2 * BLEED, r.h * e[2], st.accent, { fill: true }));
        // a call to action people can tap: at least 12 mm tall with 9 pt words (email best practice ~44 px)
        else if (type === 'button') out.push(shape('rect', ...C(r, fx, e[2]), r.w * 0.6, 17, st.ink, { fill: true, radius: 8.5 }), txt(e[1], ...C(r, fx, e[2]), 'sans', 13, isDark(st.ink) ? PAL.paper : PAL.ink, { ls: 0.16 })); // big enough to tap on a phone
      }
    }
    return d;
  },
};

// Words and placements for the simpler flat pieces: [type, …, {options}].
const COPY = {
  rsvp: { front: [['frame', 5, 'double'], ['t', 'Kindly reply', 0.2, 'title', 28], ['t', 'by the first of June', 0.31, 'serif-italic', 13],
    ['t', 'NAME', 0.45, 'sans', 7, { ls: 0.28 }], ['line', 0.54, 0.62], ['t', '○  Joyfully accepts\n○  Regretfully declines', 0.68, 'serif', 12.5], ['small', 0.88, 0.26, { h: 0.13 }]],
    rear: [['small', 0.4, 0.4, { h: 0.34 }], ['t', 'with love', 0.72, 'title', 20]] },
  details: { front: [['art', 0.16, 0.4, { h: 0.18 }], ['t', 'The details', 0.33, 'title', 26], ['t', 'CEREMONY', 0.43, 'sans', 7, { ls: 0.28 }], ['t', 'St Mary’s Garden · 3 pm', 0.48, 'serif', 12.5],
    ['t', 'RECEPTION', 0.57, 'sans', 7, { ls: 0.28 }], ['t', 'The Orangery · 5 pm', 0.62, 'serif', 12.5], ['t', 'STAY', 0.71, 'sans', 7, { ls: 0.28 }], ['t', 'Linden House Hotel', 0.76, 'serif', 12.5]],
    rear: [['small', 0.4, 0.42, { h: 0.34 }], ['t', 'see you there', 0.74, 'title', 20]],
    // landscape cards (the ticket): picture on the left, words in a column on the right
    wide: { front: [['art', 0.5, 0.3, { fx: 0.22, h: 0.62 }], ['t', 'The details', 0.2, 'title', 24, { fx: 0.64 }], ['t', 'CEREMONY', 0.35, 'sans', 6.8, { ls: 0.28, fx: 0.64 }], ['t', 'St Mary’s Garden · 3 pm', 0.43, 'serif', 12, { fx: 0.64 }],
      ['t', 'RECEPTION', 0.54, 'sans', 6.8, { ls: 0.28, fx: 0.64 }], ['t', 'The Orangery · 5 pm', 0.62, 'serif', 12, { fx: 0.64 }], ['t', 'STAY', 0.73, 'sans', 6.8, { ls: 0.28, fx: 0.64 }], ['t', 'Linden House Hotel', 0.81, 'serif', 12, { fx: 0.64 }]] } },
  tablenumber: { front: [['frame', 6, 'line'], ['art', 0.3, 0.56], ['t', 'table', 0.56, 'title', 20], ['t', 'One', 0.7, 'script', 52, { accent: true }]],
    rear: [['mark', 0.45, 0.08], ['t', 'Garden supper · 2027', 0.55, 'serif-italic', 11]] },
  recipe: { front: [['art', 0.5, 0.3, { fx: 0.18, h: 0.62 }], ['t', 'Sour cherry jam', 0.15, 'title', 19, { fx: 0.62 }], ['t', 'from June’s kitchen', 0.27, 'hand', 13, { fx: 0.62, accent: true }],
    ['t', 'INGREDIENTS', 0.41, 'sans', 6, { ls: 0.28, fx: 0.62 }], ['t', '1 kg sour cherries, pitted\n750 g sugar\n1 lemon, juiced\n1 vanilla pod, split', 0.61, 'serif', 11, { fx: 0.62 }],
    ['t', 'MAKES 4 JARS', 0.86, 'sans', 6, { ls: 0.28, fx: 0.62, accent: true }]],
    rear: [['t', 'Method', 0.13, 'title', 16], ['t', '1  Stir the cherries, sugar and lemon in a wide pan. Rest for an hour.\n2  Add the vanilla and bring to a rolling boil.\n3  Boil for 10 to 15 minutes, until it wrinkles on a cold plate.\n4  Pour into hot sterilised jars and seal straight away.', 0.5, 'serif', 10.5],
      ['small', 0.86, 0.16, { h: 0.14 }]] },
  jarlid: { front: [['art', 0.34, 0.46, { h: 0.32 }], ['t', 'Sour cherry jam', 0.62, 'title', 11], ['t', 'June 2027', 0.76, 'hand', 10, { accent: true }]] },
  jarlabel: { front: [['art', 0.5, 0.32, { fx: 0.2, h: 0.66 }], ['t', 'Sour cherry jam', 0.34, 'title', 16, { fx: 0.63 }], ['t', 'small batch · June 2027', 0.55, 'hand', 12, { fx: 0.63, accent: true }],
    ['t', 'FRIDGE ONCE OPEN', 0.76, 'sans', 5, { ls: 0.22, fx: 0.63 }]] },
  // the last 15 mm on the right stays plain: it is the glue tab that tucks under the other end
  band: { front: [['art', 0.5, 0.15, { fx: 0.1, h: 0.82 }], ['t', 'Salted caramel fudge', 0.4, 'title', 18, { fx: 0.46 }], ['t', 'handmade · twelve pieces', 0.7, 'hand', 14, { fx: 0.46, accent: true }],
    ['small', 0.5, 0.11, { fx: 0.8, h: 0.66 }]] },
  ingredients: { front: [['t', 'What’s inside', 0.15, 'title', 13], ['t', 'Salted caramel fudge', 0.29, 'hand', 11, { accent: true }],
    ['t', 'Butter, brown sugar, condensed milk,\ngolden syrup and sea salt.', 0.49, 'serif', 9], ['t', 'CONTAINS MILK', 0.69, 'sans', 5.5, { ls: 0.25, accent: true }],
    ['t', 'Made in a kitchen that uses wheat and nuts.', 0.83, 'serif-italic', 8.5]],
    rear: [['small', 0.22, 0.2, { h: 0.26 }], ['t', 'Keep in a cool tin.\nBest within 2 weeks.', 0.55, 'serif', 11], ['t', 'made with love by June', 0.8, 'hand', 12, { accent: true }]] },
  butterfly: { front: [['art', 0.27, 0.22], ['t', 'Dîner\nau jardin', 0.55, 'title', 22], ['line', 0.74, 0.14, { accent: true }]], rear: [['t', 'SATURDAY 14 JUNE', 0.46, 'sans', 5.5, { ls: 0.28 }], ['t', '12 Linden Row', 0.56, 'serif-italic', 11]] },
  pear: { front: [['art', 0.38, 0.5], ['t', 'thank you', 0.72, 'title', 20]], rear: [['t', 'with love,\nJune', 0.55, 'hand', 18]] },
  coaster: { front: [['art', 0.42, 0.56], ['t', 'cheers', 0.74, 'title', 20]], rear: [['mark', 0.5, 0.14]] },
  sticker: { front: [['frame', 4.5, 'dotted'], ['art', 0.42, 0.62], ['t', 'with love', 0.78, 'title', 11]] },
  stampsticker: { front: [['art', 0.45, 0.78], ['t', 'LETTERSTAGE', 0.87, 'sans', 4, { ls: 0.22 }]] },
  bottle: { front: [['frame', 5, 'double'], ['art', 0.3, 0.55], ['t', 'House lemonade', 0.6, 'title', 18], ['t', 'SMALL BATCH · 2027', 0.7, 'sans', 5, { ls: 0.25 }], ['t', 'with mint & honey', 0.78, 'serif-italic', 9]] },
  letter: { front: [['small', 0.09, 0.2], ['t', 'Dear friend,', 0.2, 'hand', 20, { fx: 0.3 }], ['lines', 0.58, 0.8, 0.56, 13], ['t', 'LETTERSTAGE', 0.95, 'sans', 5, { ls: 0.3 }]],
    rear: [['small', 0.5, 0.3]] },
  notepad: { front: [['small', 0.1, 0.24, { fx: 0.8 }], ['t', 'little list', 0.1, 'title', 18, { fx: 0.38 }], ['lines', 0.57, 0.8, 0.66, 12]] },
  bookmark: { front: [['art', 0.46, 0.84], ['t', 'keep reading', 0.78, 'title', 12]], rear: [['t', 'from the library of', 0.66, 'serif-italic', 8], ['line', 0.75, 0.72]] },
  liner: { front: [['art', 0.6, 0.72]] },
  letterhead: { front: [['t', '{company}', 0.09, 'title', 20], ['small', 0.09, 0.14, { fx: 0.88 }], ['t', '{name}  ·  {web}  ·  {email}', 0.955, 'sans', 5, { ls: 0.15 }], ['art', 0.84, 0.26, { fx: 0.84 }]] },
  compliment: { front: [['t', 'with compliments', 0.34, 'title', 24], ['t', '{company}', 0.52, 'sans', 6, { ls: 0.3 }], ['art', 0.5, 0.15, { fx: 0.88 }], ['t', '{web}  ·  {email}', 0.86, 'sans', 5, { ls: 0.18 }]] },
  biz: { front: [['art', 0.5, 0.38, { fx: 0.78 }], ['t', '{company}', 0.36, 'title', 15, { fx: 0.37 }], ['t', '{name}', 0.56, 'sans', 5.2, { ls: 0.22, fx: 0.37 }], ['t', '{title}', 0.67, 'serif-italic', 8, { fx: 0.37 }]],
    rear: [['small', 0.24, 0.16], ['t', '{email}\n{web}\n{phone}', 0.62, 'sans', 5.6, { ls: 0.08 }]] },
  email: { front: [['band', 0.015, 0.03], ['art', 0.22, 0.66, { h: 0.27 }], ['t', 'You’re invited', 0.44, 'title', 34], ['t', 'A garden supper\nfor June’s fortieth', 0.52, 'serif', 15], ['t', 'SATURDAY 14 JUNE · 7 PM', 0.6, 'sans', 8, { ls: 0.22 }],
    ['button', 'RSVP NOW', 0.68], ['small', 0.83, 0.22, { h: 0.1 }], ['t', 'Sent with Letterstage · unsubscribe', 0.955, 'sans', 6.5]] },
  evite: { front: [['art', 0.3, 0.86, { h: 0.34 }], ['t', 'Garden\nsupper', 0.57, 'title', 34], ['t', 'SAT 14 JUNE · 7 PM', 0.72, 'sans', 8, { ls: 0.22 }], ['t', '12 Linden Row', 0.77, 'serif-italic', 13], ['button', 'RSVP', 0.87]] },
  newsletter: { front: [['t', 'The Linden Post', 0.075, 'title', 44], ['t', 'SPRING 2027  ·  NEWS FROM OUR HOUSE', 0.125, 'sans', 7.5, { ls: 0.3 }], ['line', 0.15, 0.8, { accent: true }],
    ['art', 0.29, 0.42, { fx: 0.3, h: 0.22 }], ['t', 'The garden is back', 0.22, 'title', 22, { fx: 0.72 }],
    ['t', 'The tulips came up in March\nand the lemon tree finally\nflowered. Come and see it\nwhen the weather turns.', 0.31, 'serif', 12, { fx: 0.72 }],
    ['t', 'Dates for your diary', 0.48, 'title', 22], ['t', 'SAT 14 JUNE  ·  GARDEN SUPPER\nSUN 3 AUGUST  ·  PICNIC BY THE RIVER', 0.545, 'sans', 7.5, { ls: 0.18 }],
    ['t', 'Notes from the kitchen', 0.64, 'title', 20], ['lines', 0.77, 0.84, 0.18, 7], ['small', 0.92, 0.14, { h: 0.06 }]] },

};


// The style as it applies to one format (suites vary colour and art from piece to piece).
function styleFor(f, styleKey) {
  const base = STYLES[styleKey] || STYLES.blank, v = base.vary && (base.vary[f.id] || base.vary[f.kind] || base.vary[f.cat]);
  return v ? { ...base, ...v } : base;
}
// a tall picture (a flower on its stem) is drawn smaller, so its head isn't cut off
const tallFit = (key, w, h) => { const a = ART[key]?.aspect; return a && a < 0.85 ? Math.min(w, h * a) : w; };
// what the inside of a card says when we know the occasion
const CARD_NOTES = {
  birthday: 'Another year of you,\nand aren’t we lucky.\nHave the loveliest day.', anniversary: 'Here’s to the two of you,\nand to all the years\nstill to come.',
  valentine: 'Of all the post today,\nI hope this one\nmakes you smile.', mother: 'For every small thing\nyou did that I only\nunderstand now.', father: 'For the lifts, the advice\nand the terrible jokes.\nThank you.',
  'christmas|merry': 'Wishing you a warm house,\na full table and\nsomeone to share it with.', 'new year': 'May it bring good news,\ngood company and\nplenty of post.', halloween: 'Come as you are,\nor as something\nmuch stranger.', easter: 'Wishing you a sunny\nmorning and one egg\nnobody else finds.',
};
function buildDesign(f, styleKey, details) {
  const look = styleFor(f, styleKey), st = details?.greet && !look.blank ? { ...look, greet: details.greet } : look;
  const made = typeof obLayout === 'function' ? obLayout(f, styleKey, st) : null;
  const d = made || (st.blank ? blankDesign(st) : (LAYOUTS[f.kind] || LAYOUTS.flat)(f, st));
  // Describe your theme can draw the lead illustration larger or smaller than the layout's size
  if (st.artScale && st.artScale !== 1 && !made) for (const side of ['outside', 'inside']) d[side].items.forEach(it => { if (it.type === 'image' && it.key === st.art) { it.w *= st.artScale; if (it.h) it.h *= st.artScale; } });
  // remember each template slot and its original words, so switching templates can keep yours
  if (!st.blank && !made) for (const side of ['outside', 'inside']) declutter(f, side, d[side].items);
  if (!made && st.compose && typeof dressWorld === 'function') dressWorld(f, st, d, details);
  const edge = new Map(); if (st.compose && !made) d.outside.items.forEach(it => { if (it.type === 'text' && it.align === 'left' && !it.rot) edge.set(it, it.x - textMetrics(it).w / 2); });
  for (const side of ['outside', 'inside']) d[side].items.forEach((it, k) => {
    it.slot ??= side[0] + k;
    if (it.type === 'text') { if (it.font === 'hand' && st.hand) it.font = st.hand; if (st.body && /^(serif|serif-italic|sans)$/.test(it.font) && !it.text.includes('LETTERSTAGE')) { if (it.font !== 'sans') it.size *= 0.88; it.font = it.font === 'sans' ? 'poppins' : st.body; } if (st.body && it.font === 'script') it.font = st.title; it.text = fillDetails(it.text, details); if (details?.event) it.text = swapEvent(it.text, EVENT_SAMPLE, details.event); it.orig = it.text; if (!made) readable(f, side, it); }
  });
  edge.forEach((x, it) => { it.x = x + textMetrics(it).w / 2; });
  if (!made && typeof obBackdrop === 'function') obBackdrop(f, styleKey, d);
  // a card started from Important dates says the occasion ("happy birthday") in place of the look's stock greeting
  if (details?.greet && !made) {
    const stock = new Set([st.greet, 'thank you', 'greetings from the garden', 'with love'].filter(Boolean));
    for (const side of ['outside', 'inside']) d[side].items.forEach(it => { if (it.type === 'text' && stock.has(it.text)) it.text = details.greet; });
    const note = Object.entries(CARD_NOTES).find(([k]) => new RegExp(k, 'i').test(details.greet))?.[1];
    // the sample message inside a card, or on the back of a postcard, becomes a short one for the occasion
    if (note) d.inside.items.forEach(it => { if (it.type === 'text' && (it.text.startsWith('For a wonderful evening') || it.text.startsWith('Wish you\nwere here'))) it.text = note; });
  }
  // a seasonal look can word the sample invitation for its own day (Easter says egg hunt, not June's fortieth)
  if (st.sample && !made) for (const side of ['outside', 'inside']) d[side].items.forEach(it => { if (it.type === 'text') it.text = st.sample.reduce((t, [a, b]) => t.split(a).join(b), it.text); });
  return d;
}
// Print type that reads at arm's length: small capitals labels ≥ 7 pt, body ≥ 10 pt (less only on tiny pieces),
// and nothing wider than its panel.
function readable(f, side, it) {
  if (typeof textMetrics !== 'function' || typeof sidePanelRect !== 'function') return;
  let r = null;
  for (let k = 0; k < f.panels.length; k++) { const q = sidePanelRect(f, side, k); if (it.x >= q.x && it.x <= q.x + q.w && it.y >= q.y && it.y <= q.y + q.h) { r = q; break; } }
  if (!r) return;
  const short = Math.min(r.w, r.h), floor = { sans: 7, geo: 7, serif: 10, 'serif-italic': 10 }[it.font];
  if (floor && !String(it.text).includes('LETTERSTAGE')) it.size = Math.max(it.size, Math.min(floor, short / 8));
  const room = r.w - 2 * (SAFE + 1), m = textMetrics(it);
  if (m.w > room) it.size = Math.max(4, it.size * room / m.w);
}
// Keep pictures off the words: a picture that covers a line of text is shrunk towards its far side until
// it clears (down to 60 %). Full-bleed covers and pictures meant to sit behind the words are left alone.
function declutter(f, side, items) {
  if (typeof itemBounds !== 'function' || typeof sidePanelRect !== 'function') return;
  const box = i => { const b = itemBounds(i); return { x0: i.x - b.w / 2, x1: i.x + b.w / 2, y0: i.y - b.h / 2, y1: i.y + b.h / 2 }; };
  const over = (A, B) => Math.max(0, Math.min(A.x1, B.x1) - Math.max(A.x0, B.x0)) * Math.max(0, Math.min(A.y1, B.y1) - Math.max(A.y0, B.y0));
  const texts = items.filter(i => i.type === 'text' && String(i.text).trim());
  for (const im of items) {
    if (im.type !== 'image' || im.rot || im.behind) continue;
    let panel = null;
    for (let k = 0; k < f.panels.length; k++) { const q = sidePanelRect(f, side, k); if (im.x >= q.x && im.x <= q.x + q.w && im.y >= q.y && im.y <= q.y + q.h) { panel = q; break; } }
    if (!panel || im.w > panel.w * 0.92) continue;
    const hits = () => texts.filter(t => { const T = box(t); return over(box(im), T) > (T.x1 - T.x0) * (T.y1 - T.y0) * 0.06; });
    let h = hits(); if (!h.length) continue;
    // move away from the words: up if they sit below the picture's centre, down if above
    const ty = h.reduce((a, t) => a + t.y, 0) / h.length, dir = ty >= im.y ? -1 : 1;
    const w0 = im.w, b0 = box(im), edge = dir < 0 ? b0.y0 : b0.y1;
    for (let k = 0.95; k >= 0.55 && h.length; k -= 0.05) {
      im.w = w0 * k; const b = box(im), hh = b.y1 - b.y0; im.y = dir < 0 ? edge + hh / 2 : edge - hh / 2; h = hits();
    }
  }
}
function fillDetails(text, details) {
  const D = { ...DETAILS_DEFAULT, ...(details || {}) };
  return text.replace(/\{(\w+)\}/g, (m, k) => D[k] ?? m);
}
// Apply a new template but carry over words you changed and anything you added yourself.
function carryOver(oldD, newD, oldKey, newKey) {
  if (!oldD) return newD;
  if (oldD.cal) newD.cal = oldD.cal; // keep the dates, events and language
  const o = STYLES[oldKey], n = STYLES[newKey]; // (suite variations keep their own ink; this covers the common case)
  for (const side of ['outside', 'inside']) {
    const items = newD[side].items, bySlot = Object.fromEntries(items.map(it => [it.slot, it]));
    // things you added keep their colour, unless it was the old template's ink: then they take the new ink so they stay readable
    const ink0 = o && (side === 'outside' ? o.ink : o.inInk), ink1 = n && (side === 'outside' ? n.ink : n.inInk);
    for (const it of oldD[side].items) {
      if (it.slot == null) { const c = JSON.parse(JSON.stringify(it)); if (ink0 && ink1 && c.color && c.color.toLowerCase() === ink0.toLowerCase()) c.color = ink1; items.push(c); continue; }
      const n = bySlot[it.slot];
      if (n && n.type === 'text' && it.type === 'text' && it.orig != null && it.text !== it.orig) n.text = it.text;
      if (n && n.type === 'wordgrid' && it.type === 'wordgrid') Object.assign(n, { words: it.words, n: it.n, seed: it.seed });
      if (n && n.wordlist && it.wordlist) n.text = it.text;
    }
  }
  return newD;
}
