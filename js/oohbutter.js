/* Ooh Butter! : the eight menu and name card sets from the book, rebuilt from the book's own artwork.
   Every position below is in the design file's units (a 600 or 400 × 850 menu, a 450 × 275 name card)
   and is scaled to whatever menu or card it lands on. */
const OB = { cream: '#FAF6E0', red: '#CF3B37', blue: '#2A27CC', gold: '#EBBE0A', brush: '#7E97C0', pink: '#E9B5C4', olive: '#B5B42C', ink: '#1F1D1A' };

// where each painted piece sits inside its original square: [left, top, width] as fractions
const OB_TRIM = { pissa: [0.011, 0.161, 0.98], olive: [0.04, 0.067, 0.915], fizz: [0.195, 0.011, 0.685], moka: [0.014, 0.003, 0.98], coupes: [0.041, 0.029, 0.915], garnish: [0.01, 0.078, 0.99], basket: [0.003, 0.002, 0.987], squash: [0.02, 0.022, 0.967], flowers: [0.067, 0.012, 0.849], berries: [0.095, 0.053, 0.809] };

// a small drawing kit for one panel, W × H design units
function obKit(r, W, H, fold = false) {
  const sx = r.w / W, sy = r.h / H, s = Math.min(sx, sy), out = [];
  const edge = BLEED + 1, clip = { x: r.x - edge, y: r.y - (fold ? 0 : edge), w: r.w + 2 * edge, h: r.h + (fold ? 1 : 2) * edge }; // nothing crosses a fold along the top
  const k = {
    out, s,
    // a painted piece placed by its square frame
    art(name, x, y, w, rot = 0) {
      const t = OB_TRIM[name], a = aspectOf('ob-' + name), ww = w * t[2], hh = ww / a;
      const cx = x + w * t[0] + ww / 2, cy = y + w * t[1] + hh / 2;
      // pieces that hang off an edge stay hung off it when the card is wider or taller than the drawing
      const px = cx < W / 2 ? r.x + (x < 0 ? cx * s : cx * sx) : r.x + r.w - (x + w > W ? (W - cx) * s : (W - cx) * sx);
      out.push(img('ob-' + name, px, r.y + cy * sy, ww * s, { rot, clip, bleed: true }));
    },
    pic(key, x, y, w) { const h = w / aspectOf(key); out.push(img(key, r.x + (x + w / 2) * sx, r.y + (y + h / 2) * sy, w * s, { clip, bleed: true })); },
    // a drawing that follows the edges of the card, whatever its shape
    border(key, x = 0, y = 0, w = W, h = H) {
      const ww = w * sx, hh = h * sy;
      out.push(img(key, r.x + (x + w / 2) * sx, r.y + (y + h / 2) * sy, ww, { stretch: hh / (ww / aspectOf(key)), clip, behind: true, bleed: true }));
    },
    bar(x, w, color) { out.push(shape('rect', r.x + (x + w / 2) * sx, r.y + r.h / 2, w * sx, r.h + 2 * edge, color, { fill: true, clip, behind: true })); },
    // words: y is the top of the first line; x is the centre, the left edge or the right edge
    t(text, x, y, font, px, color, o = {}) {
      const lh = o.lh || 1.3, it = txt(text, 0, 0, font, px * s / PT, color, { ls: o.ls || 0, lh, align: o.align || 'center' });
      let m = textMetrics(it); const room = r.w - 2 * (SAFE + 1);
      if (m.w > room) { it.size *= room / m.w; m = textMetrics(it); }
      it.x = r.x + x * sx + (it.align === 'left' ? m.w / 2 : it.align === 'right' ? -m.w / 2 : 0);
      it.y = r.y + y * sy + m.h / 2 + (font === 'glory' ? px * s * 0.2 : 0); out.push(it);
    },
  };
  return k;
}
const CAPS = 0.18, lab = (o = {}) => ({ ls: CAPS, ...o });
const OB_COURSES = [['Welcome Cocktail', 'Blueberry & Mint Gin Fizz'], ['Appetizer', 'Caramelized Onion & Anchovy\nPissaladière'], ['Main Course', 'Roasted Butternut & Chèvre Ravioli\nwith Hazelnut-Brown Butter & Crispy Sage'], ['Dessert', 'Macerated Spring Berries with\nChilled Marsala Zabaglione']];

// each set: the menu (W wide) and the name card
const OB_SETS = {
  'ob-stripes': { W: 600,
    menu(k) {
      k.border('ob-brush-tall', 0, 0, 196, 850);
      k.t('Menu', 230, 62, 'glory', 100, OB.ink, { align: 'left', lh: 1.2 }); k.t('A SPRING DINNER FOR FOUR', 236, 199, 'poppins', 12.7, OB.ink, lab({ align: 'left' }));
      [[279, 305, 0], [367, 393, 1], [482, 508, 2, 'Roasted Butternut & Chèvre\nRavioli with Hazelnut-Brown\nButter & Crispy Sage'], [624, 650, 3]].forEach(([a, b, i, d]) => {
        k.t(OB_COURSES[i][0].toUpperCase(), 236, a, 'poppins', 12.5, OB.ink, lab({ align: 'left' })); k.t(d || OB_COURSES[i][1], 236, b, 'poppins-medium', 19.5, OB.ink, { align: 'left', lh: 1.38 });
      });
    },
    card(k) { k.border('ob-brush-card', 0, 0, 114, 275); k.t('Imke', 256, 62, 'glory', 88, OB.ink, { lh: 1.3 }); } },
  'ob-courses': { W: 600,
    menu(k) {
      k.art('fizz', -55, 153, 225); k.art('pissa', 424, 260, 246); k.art('squash', -48, 456, 218); k.art('berries', 440, 604, 223);
      k.t('Menu', 300, 22, 'glory', 87, OB.red, { lh: 1.2 }); k.t('A SPRING DINNER FOR FOUR', 300, 148, 'poppins', 12.5, OB.ink, lab());
      [[219, 244, 0, 190, 'left'], [370, 394, 1, 410, 'right'], [519, 543, 2, 190, 'left', 'Roasted Butternut & Chèvre Ravioli\nwith Hazelnut-Brown Butter & Crispy\nSage'], [670, 693, 3, 410, 'right', 'Macerated Spring Berries with\nChilled Marsala Zabaglione']].forEach(([a, b, i, x, al, d]) => {
        k.t(OB_COURSES[i][0].toUpperCase(), x, a, 'poppins', 12.5, OB.ink, lab({ align: al })); k.t(d || OB_COURSES[i][1], x, b, 'poppins-medium', 18.2, OB.ink, { align: al, lh: 1.38 });
      });
    },
    card(k) { k.art('flowers', -65, 101, 222); k.t('Imke', 233, 75, 'glory', 84, OB.red, { lh: 1.3 }); } },
  'ob-wavy': { W: 600, border: 'ob-wavy-menu',
    menu(k) {
      k.border('ob-wavy-menu'); k.art('fizz', 458, 42, 115); k.art('berries', 35, 690, 127);
      k.t('Menu', 300, 43, 'glory', 112, OB.red, { lh: 1.2 }); k.t('a spring dinner for four', 300, 190, 'glory', 31, OB.red);
      [[279, 331, 0], [371, 423, 1, 'Caramelized Onion & Anchovy Pissaladière'], [463, 515, 2, 'Roasted Butternut & Chèvre Ravioli with\nHazelnut-Brown Butter & Crispy Sage'], [581, 633, 3, 'Macerated Spring Berries with Chilled\nMarsala Zabaglione']].forEach(([a, b, i, d]) => {
        k.t(OB_COURSES[i][0], 300, a, 'glory', 41, OB.ink); k.t(d || OB_COURSES[i][1], 300, b, 'poppins-light', 18.5, OB.ink, { lh: 1.4 });
      });
    },
    card(k) { k.border('ob-wavy-card'); k.pic('ob-sparkle', 340, 50, 34); k.pic('ob-sparkle', 90, 190, 24); k.t('Imke', 225, 65, 'glory', 90, OB.red); } },
  'ob-stilllife': { W: 600,
    menu(k) {
      k.t('the\nmenu', 300, 72, 'glory', 57, OB.red, { lh: 0.98 });
      ['flowers', 'fizz', 'pissa', 'squash', 'coupes', 'moka'].forEach((a, i) => k.art(a, 30 + i * 92, 258, 92));
      [[412, 461, 0], [505, 554, 1, 'caramelized onion & anchovy pissaladière'], [598, 646, 2, 'roasted butternut & chèvre ravioli with\nhazelnut-brown butter & crispy sage'], [713, 762, 3, 'macerated spring berries with chilled marsala\nzabaglione']].forEach(([a, b, i, d]) => {
        k.t(OB_COURSES[i][0].toLowerCase(), 300, a, 'glory', 31, OB.ink); k.t((d || OB_COURSES[i][1]).toLowerCase(), 300, b, 'poppins-light', 16.5, OB.ink, { lh: 1.4 });
      });
    },
    cardBg: OB.red, card(k) { k.t('Imke', 225, 73, 'glory', 82, OB.cream); } },
  'ob-ribbon': { W: 600, border: 'ob-ribbon-menu',
    menu(k) {
      k.border('ob-ribbon-menu'); k.art('fizz', -9, 23, 163); k.art('basket', 447, 685, 148);
      k.t('Menu', 300, 95, 'glory', 106, OB.red, { lh: 1.2 });
      [[265, 284, 0], [338, 358, 1], [440, 460, 2, 'Roasted Butternut & Chèvre\nRavioli with Hazelnut-Brown\nButter & Crispy Sage'], [571, 591, 3]].forEach(([a, b, i, d]) => {
        k.t(OB_COURSES[i][0].toUpperCase(), 300, a, 'poppins', 12.5, OB.red, lab()); k.t(d || OB_COURSES[i][1], 300, b, 'glory', 25.5, OB.ink, { lh: 1.14 });
      });
    },
    card(k) { k.border('ob-ribbon-card'); k.art('flowers', 342, -48, 139); k.t('Imke', 225, 57, 'glory', 86, OB.red); } },
  'ob-spritz': { W: 600, stripes: true,
    menu(k) {
      for (let i = 0; i < 10; i++) k.bar(4 + i * 62, 31, OB.pink);
      k.border('ob-oval-menu'); k.art('fizz', 412, 57, 163, -7); k.art('flowers', 4, 660, 182);
      k.t('Menu', 303, 122, 'glory', 95, OB.red, { lh: 1.2 });
      [[260, 313, 0], [347, 400, 1], [457, 509, 2, 'Roasted Butternut & Chèvre Ravioli\nwith Hazelnut-Brown Butter & Crispy\nSage'], [590, 643, 3]].forEach(([a, b, i, d]) => {
        k.t(OB_COURSES[i][0], 300, a, 'glory', 35, OB.ink); k.t(d || OB_COURSES[i][1], 300, b, 'poppins-light', 16.8, OB.ink, { lh: 1.4 });
      });
    },
    card(k) { for (let i = 0; i < 11; i++) k.bar(5 + i * 42, 21, OB.pink); k.border('ob-oval-card'); k.t('Imke', 225, 78, 'glory', 80, OB.red); } },
  'ob-bloom': { W: 400,
    menu(k) {
      k.art('flowers', 235, -155, 288); k.art('olive', -160, 130, 272); k.art('berries', -24, 672, 179); k.art('garnish', 229, 718, 215);
      k.t('Menu', 203, 222, 'glory', 82, OB.ink, { lh: 1.2 });
      [[361, 385, 0], [429, 453, 1], [517, 541, 2, 'roasted butternut & chèvre ravioli\nwith hazelnut-brown butter & crispy\nsage'], [625, 649, 3]].forEach(([a, b, i, d]) => {
        k.t(OB_COURSES[i][0].toUpperCase(), 203, a, 'poppins-medium', 12.6, OB.ink, lab()); k.t((d || OB_COURSES[i][1]).toLowerCase(), 203, b, 'poppins-light', 14.6, OB.ink, { lh: 1.38 });
      });
    },
    card(k) { k.art('flowers', 323, -113, 227); k.art('berries', -18, 146, 140); k.t('Imke', 225, 57, 'glory', 88, OB.ink); } },
  'ob-ink': { W: 400, border: 'ob-ink-menu',
    menu(k) {
      k.border('ob-ink-menu'); k.pic('ob-glass', 144, 222, 70); k.pic('ob-glass', 202, 214, 70);
      k.t('Menu', 202, 44, 'glory', 86, OB.red, { lh: 1.2 }); k.t('Harvest Table', 200, 163, 'glory', 25, OB.ink);
      [[321, 339, 'WELCOME COCKTAIL', 'Blueberry & Mint Gin\nFizz'], [415, 433, 'APPETIZER', 'Olive and Rosemary\nFocaccia & Muhammara'], [509, 526, 'MAIN COURSE', 'Grilled Spatchcock Chicken\nwith Lemon and Herbs\nRoasted Sweet Potatoes\nwith Dates and Zhoug\nCrispy Caper Caprese with\nBuffalo Mozzarella'], [712, 730, 'DESSERT', 'Stone Fruit Galette with\nFrangipane & Vanilla Ice\nCream']].forEach(([a, b, h, d]) => {
        k.t(h, 200, a, 'poppins-medium', 13, OB.ink, lab()); k.t(d, 200, b, 'glory', 21.5, OB.ink, { lh: 1.14 });
      });
    },
    card(k) { k.border('ob-ink-card'); k.pic('ob-glass', 350, 148, 50); k.t('Imke', 225, 57, 'glory', 86, OB.red); } },
};

// the same eight as looks, so invitations, envelopes and the rest can match
const obStyle = (name, o) => ({ name, bg: OB.cream, inBg: OB.cream, ink: OB.ink, inInk: OB.ink, art: 'ob-flowers', small: 'ob-olive', accent: OB.red, title: 'glory', hand: 'glory', body: 'poppins-light', brand: 'oohbutter', ...o });
Object.assign(STYLES, {
  'ob-stripes': obStyle('Blue Stripes', { art: 'ob-garnish', small: 'ob-olive', inPattern: 'awning', vary: { envelope: { bg: OB.brush, ink: OB.cream, inPattern: 'none' } } }),
  'ob-courses': obStyle('Illustrated Courses', { ink: OB.red, art: 'ob-flowers', small: 'ob-fizz', vary: { stack: { art: 'ob-squash' }, coaster: { art: 'ob-fizz' } } }),
  'ob-wavy': obStyle('Wavy Edge', { ink: OB.red, art: 'ob-fizz', small: 'ob-berries', vary: { envelope: { bg: OB.red, ink: OB.cream }, stack: { art: 'ob-berries' } } }),
  'ob-stilllife': obStyle('Still-Life Row', { ink: OB.red, art: 'ob-moka', small: 'ob-coupes', vary: { envelope: { bg: OB.red, ink: OB.cream }, stack: { art: 'ob-coupes' } } }),
  'ob-ribbon': obStyle('Loopy Ribbon', { ink: OB.red, art: 'ob-basket', small: 'ob-flowers', vary: { envelope: { bg: OB.pink, ink: OB.red }, stack: { art: 'ob-flowers' } } }),
  'ob-spritz': obStyle('Spritz Stripes', { ink: OB.red, art: 'ob-fizz', small: 'ob-flowers', vary: { envelope: { bg: OB.pink, ink: OB.red } } }),
  'ob-bloom': obStyle('Corner Bloom', { art: 'ob-flowers', small: 'ob-berries', vary: { stack: { art: 'ob-olive' } } }),
  'ob-ink': obStyle('Blue Ink', { ink: OB.red, art: 'ob-olive', small: 'ob-glass', vary: { envelope: { bg: OB.brush, ink: OB.cream } } }),
});
const OB_ORDER = Object.keys(OB_SETS);
const obMenuFormat = key => OB_SETS[key].W === 400 ? 'menu' : 'menu57';

// the drawn layout for a menu or a name card; null when a piece uses the general layout instead
function obLayout(f, key, st) {
  const set = OB_SETS[key]; if (!set) return null;
  const mark = (d, r, w) => d.inside.items.push(img('ob-wordmark', ...C(r, 0.5, 0.45), w));
  if (f.id === 'menu' || f.id === 'menu57') {
    const d = blankDesign({ ...st, inPattern: 'none' }), r = roleRect(f, 'front'), k = obKit(r, set.W, 850);
    set.menu(k); d.outside.items = k.out; mark(d, roleRect(f, 'rear') || r, r.w * 0.42); return d;
  }
  if (f.id === 'invite' || f.id === 'tablenumber') {
    const d = blankDesign({ ...st, inPattern: 'none' }), r = roleRect(f, 'front'), k = obKit(r, 600, 850), side = key === 'ob-stripes', X = side ? 392 : 300;
    if (set.stripes) { for (let i = 0; i < 10; i++) k.bar(4 + i * 62, 31, OB.pink); k.border('ob-oval-menu'); }
    else if (side) k.border('ob-brush-tall', 0, 0, 196, 850);
    else if (set.border) k.border(set.border);
    const fit = (name, y, box) => { const a = aspectOf(name), w = Math.min(box * 1.15, box * a); k.pic(name, X - w / 2, y, w); };
    if (f.id === 'invite') {
      fit(st.art, set.stripes ? 118 : 92, set.stripes ? 170 : 225);
      k.t('You’re\ninvited', X, set.stripes ? 292 : 330, 'glory', 88, st.ink, { lh: 0.95 });
      k.t('A garden supper for\nJune’s fortieth', X, 512, 'poppins-light', 23, OB.ink, { lh: 1.4 });
      k.t('SATURDAY 14 JUNE · 7 PM\n12 LINDEN ROW', X, 602, 'poppins', 14, OB.ink, lab({ lh: 1.7 }));
      k.t('rsvp by the first of June', X, 672, 'glory', 27, st.ink);
    } else { fit(st.art, 110, 225); k.t('table', X, 375, 'glory', 50, OB.ink); k.t('One', X, 430, 'glory', 170, st.ink, { lh: 1.2 }); }
    d.outside.items = k.out; mark(d, r, r.w * 0.4); return d;
  }
  if (f.id === 'placecard') {
    const d = blankDesign({ ...st, bg: set.cardBg || st.bg, inPattern: 'none' }), fr = roleRect(f, 'front'), b = roleRect(f, 'back');
    const k = obKit(fr, 450, 275, true); set.card(k);
    // the far side is the same card turned round, so it reads from across the table
    const turn = c => ({ ...c, x: 2 * (b.x + b.w / 2) - (c.x - fr.x + b.x) - (c.w || 0), y: 2 * (b.y + b.h / 2) - (c.y - fr.y + b.y) - (c.h || 0) });
    d.outside.items = [...k.out.map(it => ({ ...it, id: uid(), ...(p => ({ x: p.x, y: p.y }))(turn({ x: it.x, y: it.y })), rot: (it.rot || 0) + 180, ...(it.clip ? { clip: turn(it.clip) } : {}) })), ...k.out];
    mark(d, fr, fr.w * 0.36); return d;
  }
  return null;
}
// borders and stripes behind the general layouts of flat pieces (invitations, details cards, table numbers)
function obBackdrop(f, key, d) {
  const set = OB_SETS[key], r = roleRect(f, 'front'); if (!set || !r || !['invite', 'stack'].includes(f.kind) || f.panels.length > 1 || r.w < 80 || (f.panels[0].shape && f.panels[0].shape !== 'rect')) return;
  const wide = r.w > r.h, k = obKit(r, wide ? 450 : 600, wide ? 275 : 850);
  if (set.stripes) { const n = wide ? 11 : 10; for (let i = 0; i < n; i++) k.bar(4 + i * (wide ? 42 : 62), wide ? 21 : 31, OB.pink); k.border(wide ? 'ob-oval-card' : 'ob-oval-menu'); }
  else if (set.border) k.border(wide ? set.border.replace('menu', 'card') : set.border);
  d.outside.items.unshift(...k.out);
}
