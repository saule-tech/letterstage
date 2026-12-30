/* Letterstage class: The European Menu (draft, Dec 2026).
   The menu card itself: a DL card (99 × 210 mm), centred on one axis, the way most European dinner menus are set.
   layoutMenu() turns a menu into positioned items in millimetres; the same items draw the screen preview (SVG)
   and the PDF (jsPDF, real vector text in the bundled fonts), so what you see is what prints.
   The only picture is Jana's own painted lemon sprig (from her Garden Supper painting), and only if chosen. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.EUMenu = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const PT = 0.352778; // mm per point
  const CARD = Object.freeze({ W: 99, H: 210, side: 12, top: 14, bottom: 14 });

  // the bundled open-licence fonts (shared with the first class)
  const FONTS = Object.freeze({
    script: { css: '"EUM Script"', file: 'PinyonScript-Regular.ttf', pdf: 'PinyonScript' },
    italicBold: { css: '"EUM Display"', file: 'CormorantGaramond-BoldItalic.ttf', pdf: 'CormorantBI', style: 'italic', weight: 700 },
    serif: { css: '"EUM Serif"', file: 'EBGaramond-Regular.ttf', pdf: 'EBGaramond' },
    italic: { css: '"EUM Italic"', file: 'EBGaramond-Italic.ttf', pdf: 'EBGaramondI', style: 'italic' },
  });
  const FONT_DIR = '../help-yourself-table/fonts/';

  // the menu's title can be lettered three ways; everything below it stays in one book face
  const TITLES = Object.freeze({
    script: { name: 'Script', font: 'script', pt: 36 },
    italic: { name: 'Italic', font: 'italicBold', pt: 27 },
    roman: { name: 'Roman', font: 'serif', pt: 25 },
  });
  const INKS = Object.freeze({
    cobalt: { name: 'Cobalt', hex: '#153A99', soft: '#4A5E95' },
    coral: { name: 'Coral', hex: '#A94338', soft: '#8C5A52' },
    olive: { name: 'Olive', hex: '#475021', soft: '#6A6E50' },
    ink: { name: 'Ink', hex: '#242829', soft: '#5E6263' },
  });

  // course names in each language, in the order the courses come to the table
  const COURSES = Object.freeze({
    fr: ['Apéritif', 'Entrée', 'Plat', 'Fromage', 'Dessert', 'Café'],
    it: ['Aperitivo', 'Antipasto', 'Primo', 'Secondo', 'Contorno', 'Formaggi', 'Dolce', 'Caffè'],
    en: ['Aperitif', 'Starter', 'Main', 'Cheese', 'Dessert', 'Coffee'],
  });

  // a finished sample in each language, so the class has a real menu to learn from
  const SAMPLES = Object.freeze({
    fr: {
      lang: 'fr', title: 'Menu', occasion: 'Un dîner au jardin',
      courses: [
        { course: 'Entrée', dish: 'Velouté de petits pois', detail: 'menthe fraîche, crème crue' },
        { course: 'Plat', dish: 'Poulet rôti à l’estragon', detail: 'pommes de terre nouvelles, beurre salé' },
        { course: 'Fromage', dish: 'Comté affiné dix-huit mois', detail: 'confiture de cerises noires' },
        { course: 'Dessert', dish: 'Tarte au citron', detail: 'meringue légère' },
      ],
      wine: '', date: 'Le samedi 12 juin 2027',
    },
    it: {
      lang: 'it', title: 'Menu', occasion: 'Cena in giardino',
      courses: [
        { course: 'Antipasto', dish: 'Burrata e pomodori', detail: 'basilico, olio nuovo' },
        { course: 'Primo', dish: 'Risotto al limone', detail: 'parmigiano, pepe nero' },
        { course: 'Secondo', dish: 'Branzino al forno', detail: 'patate al rosmarino' },
        { course: 'Dolce', dish: 'Tiramisù', detail: 'caffè, cacao amaro' },
      ],
      wine: '', date: 'Sabato 12 giugno 2027',
    },
    en: {
      lang: 'en', title: 'Menu', occasion: 'Supper in the garden',
      courses: [
        { course: 'Starter', dish: 'Chilled pea soup', detail: 'fresh mint, cream' },
        { course: 'Main', dish: 'Roast chicken with tarragon', detail: 'new potatoes, salted butter' },
        { course: 'Cheese', dish: 'Aged Comté', detail: 'black cherry jam' },
        { course: 'Dessert', dish: 'Lemon tart', detail: 'soft meringue' },
      ],
      wine: '', date: 'Saturday, 12 June 2027',
    },
  });

  // the same course in each language, so switching language renames what it can and leaves the rest as written
  const SAME = [
    ['Apéritif', 'Aperitivo', 'Aperitif'], ['Entrée', 'Antipasto', 'Starter'], ['Plat', 'Secondo', 'Main'],
    ['Garniture', 'Contorno', 'Side'], ['Fromage', 'Formaggi', 'Cheese'], ['Dessert', 'Dolce', 'Dessert'], ['Café', 'Caffè', 'Coffee'],
  ];
  const LANGS = ['fr', 'it', 'en'];
  function renameCourse(name, from, to) {
    const row = SAME.find(r => r[LANGS.indexOf(from)] === name);
    return row ? row[LANGS.indexOf(to)] : name;
  }
  // switching language: a menu still the sample becomes the other sample; otherwise only the course names change
  function switchLang(menu, to) {
    menu = fixMenu(menu);
    if (!COURSES[to] || to === menu.lang) return menu;
    const from = SAMPLES[menu.lang], same = ['title', 'occasion', 'date', 'wine'].every(k => (menu[k] || '') === (from[k] || '')) && JSON.stringify(menu.courses) === JSON.stringify(from.courses);
    if (same) return fixMenu(Object.assign({}, menu, SAMPLES[to], { titleStyle: menu.titleStyle, ink: menu.ink, art: menu.art }));
    return fixMenu(Object.assign({}, menu, { lang: to, courses: menu.courses.map(c => Object.assign({}, c, { course: renameCourse(c.course, menu.lang, to) })) }));
  }
  const MAX_COURSES = 7;
  const clean = (s, n) => String(s == null ? '' : s).replace(/[\u0000-\u001F\u007F]/g, ' ').replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/gu, '').replace(/\s+/g, ' ').trim().slice(0, n);

  function fixMenu(m) {
    m = m && typeof m === 'object' ? m : {};
    const lang = COURSES[m.lang] ? m.lang : 'fr';
    const base = SAMPLES[lang];
    const courses = (Array.isArray(m.courses) ? m.courses : base.courses).slice(0, MAX_COURSES)
      .map(c => ({ course: clean(c && c.course, 30), dish: clean(c && c.dish, 60), detail: clean(c && c.detail, 80) }));
    return {
      lang,
      title: clean(m.title != null ? m.title : base.title, 30),
      occasion: clean(m.occasion != null ? m.occasion : base.occasion, 60),
      courses: courses.length ? courses : [{ course: COURSES[lang][1], dish: '', detail: '' }],
      wine: clean(m.wine, 70),
      date: clean(m.date != null ? m.date : base.date, 60),
      titleStyle: TITLES[m.titleStyle] ? m.titleStyle : 'script',
      ink: INKS[m.ink] ? m.ink : 'cobalt',
      art: m.art === 'none' ? 'none' : 'lemon',
    };
  }
  // the next course name for an added course: the first one in the language's order not yet on the menu
  function nextCourse(menu) {
    const used = new Set(menu.courses.map(c => c.course));
    return COURSES[menu.lang].find(c => !used.has(c)) || '';
  }

  // where a new course goes: before the first course that's served after it, so the card stays in serving order
  function addCourse(menu) {
    const list = COURSES[menu.lang], name = nextCourse(menu), at = list.indexOf(name);
    let i = menu.courses.length;
    if (at >= 0) { const j = menu.courses.findIndex(c => list.indexOf(c.course) > at); if (j >= 0) i = j; }
    menu.courses.splice(i, 0, { course: name, dish: '', detail: '' });
    return i;
  }
  // greedy wrap to a width in mm; a word longer than the line is kept whole (and reported by fits)
  function wrap(text, maxW, w) {
    const words = String(text).split(' ').filter(Boolean), lines = [];
    let line = '';
    for (const word of words) {
      const t = line ? line + ' ' + word : word;
      if (!line || w(t) <= maxW) line = t; else { lines.push(line); line = word; }
    }
    if (line) lines.push(line);
    return lines;
  }
  // balance two lines so the second isn't a single orphaned word
  function balanced(text, maxW, w) {
    const lines = wrap(text, maxW, w);
    if (lines.length !== 2) return lines;
    const words = text.split(' ');
    let best = lines, bestD = Infinity;
    for (let i = 1; i < words.length; i++) {
      const a = words.slice(0, i).join(' '), b = words.slice(i).join(' ');
      const wa = w(a), wb = w(b);
      if (wa <= maxW && wb <= maxW && Math.abs(wa - wb) < bestD) { bestD = Math.abs(wa - wb); best = [a, b]; }
    }
    return best;
  }

  /* layout: measure(text, fontKey, pt) → width in mm.
     Three levels below the title: course name (small, italic, in the ink colour), dish (the largest), details (small italic).
     Space between courses is larger than space inside a course, so each course reads as one group.
     The courses sit centred in the space between the heading and the signature line at the bottom.
     If they don't fit, everything shrinks together, down to 78%; below that the menu reports that it's too full. */
  const ART = { w: 44, aspect: 296 / 479 }; // art/lemon.png, 479 × 296 px: about 276 dpi at 44 mm
  function layoutMenu(menu, measure, opts = {}) {
    menu = fixMenu(menu);
    const ink = INKS[menu.ink], tt = TITLES[menu.titleStyle];
    const maxW = CARD.W - 2 * CARD.side, cx = CARD.W / 2;
    let result = null;
    for (let k = 0; k <= 11; k++) {
      const s = 1 - k * 0.02;
      const items = [], over = [];
      const lh = pt => pt * PT * 1.22;
      const asc = pt => pt * PT * 0.74; // baseline offset from the top of a line
      const put = (text, font, pt, y, color) => {
        const w = measure(text, font, pt);
        if (w > maxW + 0.01) over.push(text);
        items.push({ type: 'text', text, font, pt, x: cx, y: y + asc(pt), ink: color, w });
      };
      let y = CARD.top;
      // the painting
      if (menu.art === 'lemon') {
        const w = ART.w * (s < 1 ? Math.max(0.8, s) : 1), h = w * ART.aspect;
        items.push({ type: 'art', key: 'lemon', x: cx - w / 2, y, w, h });
        y += h + 5 * s;
      } else y += 4 * s;
      // heading: title, then the occasion
      const tPt = tt.pt * s;
      if (menu.title) {
        for (const line of balanced(menu.title, maxW, t => measure(t, tt.font, tPt))) { put(line, tt.font, tPt, y, ink.hex); y += lh(tPt) * (tt.font === 'script' ? 0.95 : 1); }
      }
      const oPt = 12 * s;
      if (menu.occasion) {
        y += 1.2 * s;
        for (const line of balanced(menu.occasion, maxW, t => measure(t, 'italic', oPt))) { put(line, 'italic', oPt, y, ink.soft); y += lh(oPt); }
      }
      y += 5 * s;
      items.push({ type: 'rule', x1: cx - 9, x2: cx + 9, y, ink: ink.hex, dot: true });
      const headEnd = y + 3 * s;

      // signature at the bottom: wine, then place and date
      const fPt = 9.5 * s, foot = [];
      if (menu.wine) foot.push(...balanced(menu.wine, maxW, t => measure(t, 'italic', fPt)).map(t => [t, 'italic']));
      if (menu.date) foot.push(...balanced(menu.date, maxW, t => measure(t, 'serif', fPt)).map(t => [t, 'serif']));
      let fy = CARD.H - CARD.bottom - foot.length * lh(fPt);
      const footTop = foot.length ? fy - 6 * s : CARD.H - CARD.bottom;
      if (foot.length) items.push({ type: 'rule', x1: cx - 9, x2: cx + 9, y: fy - 3.2 * s, ink: ink.hex, dot: true });
      foot.forEach(([t, f]) => { put(t, f, fPt, fy, f === 'italic' ? ink.soft : ink.hex); fy += lh(fPt); });

      // the courses, measured first, then centred in the space left
      const cPt = 9.5 * s, dPt = 14 * s, xPt = 10.5 * s;
      const groups = menu.courses.map(c => {
        const g = [];
        if (c.course) g.push({ lines: [c.course], font: 'italic', pt: cPt, color: ink.hex, after: 1.4 * s, role: 'course' });
        if (c.dish) g.push({ lines: balanced(c.dish, maxW, t => measure(t, 'serif', dPt)), font: 'serif', pt: dPt, color: '#242829', after: 0.6 * s, role: 'dish' });
        if (c.detail) g.push({ lines: balanced(c.detail, maxW, t => measure(t, 'italic', xPt)), font: 'italic', pt: xPt, color: '#5E6263', after: 0, role: 'detail' });
        const h = g.reduce((a, p) => a + p.lines.length * lh(p.pt) + p.after, 0);
        return { g, h };
      }).filter(x => x.g.length);
      const between = 7.5 * s; // the gap that separates one course from the next, with a small dot in it
      const total = groups.reduce((a, x) => a + x.h, 0) + Math.max(0, groups.length - 1) * between;
      const room = footTop - headEnd;
      if ((total > room || over.length) && k < 11) continue;
      let cy = headEnd + Math.max(0, (room - total) / 2);
      const spans = [];
      groups.forEach((x, i) => {
        const top = cy;
        x.g.forEach(p => { p.lines.forEach(t => { put(t, p.font, p.pt, cy, p.color); items[items.length - 1].role = p.role; cy += lh(p.pt); }); cy += p.after; });
        spans.push({ top, bottom: cy });
        if (i < groups.length - 1) { items.push({ type: 'dot', x: cx, y: cy + between / 2, ink: ink.hex }); cy += between; }
      });
      result = { items, scale: Math.round(s * 100) / 100, fits: total <= room + 0.01 && !over.length, overflow: Math.max(0, total - room), tooWide: over, spans, headEnd, footTop, menu };
      break;
    }
    return result;
  }

  /* ---------- screen (SVG) ---------- */
  const NS = 'http://www.w3.org/2000/svg';
  function el(name, attrs, parent) {
    const n = (typeof document !== 'undefined' ? document : null).createElementNS(NS, name);
    for (const k in attrs) if (attrs[k] != null) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }
  function drawCard(g, L, art) {
    el('rect', { x: 0, y: 0, width: CARD.W, height: CARD.H, fill: '#FFFFFF' }, g);
    for (const it of L.items) {
      if (it.type === 'art') { if (art) el('image', { href: art, x: it.x, y: it.y, width: it.w, height: it.h, preserveAspectRatio: 'xMidYMid meet' }, g); }
      else if (it.type === 'rule') { el('line', { x1: it.x1, x2: it.x2, y1: it.y, y2: it.y, stroke: it.ink, 'stroke-width': 0.25, opacity: 0.7 }, g); if (it.dot) el('circle', { cx: (it.x1 + it.x2) / 2, cy: it.y, r: 0.75, fill: it.ink }, g); }
      else if (it.type === 'dot') el('circle', { cx: it.x, cy: it.y, r: 0.55, fill: it.ink, opacity: 0.8 }, g);
      else {
        const f = FONTS[it.font];
        const t = el('text', { x: it.x, y: it.y, 'text-anchor': 'middle', 'font-family': f.css + ', Georgia, serif', 'font-size': (it.pt * PT).toFixed(3), fill: it.ink, 'font-style': f.style || null, 'font-weight': f.weight || null, 'data-role': it.role || null }, g);
        t.textContent = it.text;
      }
    }
  }

  /* ---------- print (PDF) ----------
     Two menus side by side on a portrait A4 or US Letter page, at 100%, with crop marks outside the trim.
     The cards share their middle cut line, so one straight cut down the centre separates them. */
  const PAGES = Object.freeze({ A4: { w: 210, h: 297, label: 'A4' }, US_Letter: { w: 215.9, h: 279.4, label: 'US Letter' } });
  function hexRGB(h) { const n = parseInt(String(h).replace('#', ''), 16) || 0; return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
  function registerFonts(doc, fonts) {
    Object.values(FONTS).forEach(f => { if (fonts[f.file]) { doc.addFileToVFS(f.file, fonts[f.file]); doc.addFont(f.file, f.pdf, 'normal'); } });
  }
  function missingGlyphs(doc, L) {
    const out = new Set();
    L.items.forEach(it => {
      if (it.type !== 'text') return;
      const m = doc.internal.getFont(FONTS[it.font].pdf, 'normal').metadata, map = m && m.cmap && m.cmap.unicode && m.cmap.unicode.codeMap;
      if (!map) return;
      for (const ch of it.text) if (ch !== ' ' && map[ch.codePointAt(0)] == null) out.add(ch);
    });
    return [...out];
  }
  const sheets = copies => Math.ceil(Math.max(1, Math.min(40, copies | 0)) / 2);
  function buildPdf(jsPDF, L, ctx) {
    const P = PAGES[ctx.page] || PAGES.A4, copies = Math.max(1, Math.min(40, ctx.copies | 0 || 1));
    const doc = new jsPDF({ unit: 'mm', format: [P.w, P.h], orientation: 'portrait', compress: true });
    registerFonts(doc, ctx.fonts);
    const bad = missingGlyphs(doc, L);
    if (bad.length) { const e = new Error('missing glyphs'); e.glyphs = bad; throw e; }
    const x0 = (P.w - 2 * CARD.W) / 2, y0 = 34;
    const soft = [100, 100, 100], cob = [21, 58, 153];
    const n = sheets(copies);
    for (let p = 0; p < n; p++) {
      if (p) doc.addPage([P.w, P.h], 'portrait');
      doc.setFont('helvetica', 'normal'); doc.setFontSize(7); doc.setTextColor(...cob);
      doc.text('Letterstage class', 12, 13);
      doc.setTextColor(...soft); doc.text(`${P.label}  ·  sheet ${p + 1} of ${n}`, P.w - 12, 13, { align: 'right' });
      doc.setFont('times', 'normal'); doc.setFontSize(15); doc.setTextColor(...cob); doc.text('The European Menu', 12, 21);
      doc.setFont('helvetica', 'normal'); doc.setFontSize(7.5); doc.setTextColor(...soft);
      doc.text('Print at 100% (Actual size) on card, 250 to 300 gsm. Cut on the crop marks.', 12, 27);
      const here = Math.min(2, copies - p * 2);
      for (let c = 0; c < here; c++) {
        const ox = x0 + c * CARD.W;
        L.items.forEach(it => {
          if (it.type === 'art') { if (ctx.art) doc.addImage(ctx.art, 'PNG', ox + it.x, y0 + it.y, it.w, it.h, 'lemon', 'NONE'); }
          else if (it.type === 'rule') {
            doc.setDrawColor(...hexRGB(it.ink)); doc.setLineWidth(0.25); doc.line(ox + it.x1, y0 + it.y, ox + it.x2, y0 + it.y);
            if (it.dot) { doc.setFillColor(...hexRGB(it.ink)); doc.circle(ox + (it.x1 + it.x2) / 2, y0 + it.y, 0.75, 'F'); }
          } else if (it.type === 'dot') { doc.setFillColor(...hexRGB(it.ink)); doc.circle(ox + it.x, y0 + it.y, 0.55, 'F'); }
          else { doc.setFont(FONTS[it.font].pdf, 'normal'); doc.setFontSize(it.pt); doc.setTextColor(...hexRGB(it.ink)); doc.text(it.text, ox + it.x, y0 + it.y, { align: 'center' }); }
        });
      }
      // crop marks: never inside the trim
      doc.setDrawColor(60, 60, 60); doc.setLineWidth(0.2);
      const xs = here === 2 ? [x0, x0 + CARD.W, x0 + 2 * CARD.W] : [x0, x0 + CARD.W], ys = [y0, y0 + CARD.H];
      const g = 1.5, len = 4;
      xs.forEach(x => { doc.line(x, y0 - g - len, x, y0 - g); doc.line(x, y0 + CARD.H + g, x, y0 + CARD.H + g + len); });
      ys.forEach(y => { doc.line(xs[0] - g - len, y, xs[0] - g, y); doc.line(xs[xs.length - 1] + g, y, xs[xs.length - 1] + g + len, y); });
      // a line to check the printer kept 100%
      const yc = y0 + CARD.H + 16;
      doc.setDrawColor(40, 40, 40); doc.setLineWidth(0.3);
      doc.line(12, yc, 62, yc); doc.line(12, yc - 1.5, 12, yc + 1.5); doc.line(62, yc - 1.5, 62, yc + 1.5);
      doc.setFont('helvetica', 'normal'); doc.setFontSize(7); doc.setTextColor(40, 40, 40); doc.text('50 mm. Measure this line before you cut.', 66, yc + 1);
      doc.setTextColor(...soft); doc.text('Each menu is 99 × 210 mm (DL)', P.w - 12, yc + 1, { align: 'right' });
    }
    return doc;
  }

  return { addCourse, switchLang, renameCourse, PT, CARD, FONTS, FONT_DIR, TITLES, INKS, COURSES, SAMPLES, MAX_COURSES, PAGES, clean, fixMenu, nextCourse, wrap, balanced, layoutMenu, el, NS, drawCard, buildPdf, missingGlyphs, sheets };
});
