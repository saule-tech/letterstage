/* Letterstage class: The Help-Yourself Table, with the summer collection "A Little Taste of Summer" (Dec 2026).
   Four moments, like a little interactive stationery magazine:
   1 Discover (#class)  2 Learn by doing (#step-1 … #step-6)  3 Make it yours (#make)  4 Set the table (#table)
   Content: data/class.json · paper geometry: data/template.json (frozen) · six faces: data/collection.json.
   The painted faces come from one text-free atlas, each drawn only from its own rectangle; names and notes are
   live text layers on top, linked to both faces. Lesson progress and sign sets stay in this browser. */
(() => {
  'use strict';
  const S = window.HYTSign;
  const $ = id => document.getElementById(id);
  const track = (n, d) => { try { window.umami && window.umami.track(n, d); } catch (e) { } };
  const KEY = 'ls-class-hyt', DRAFT_FLAG = 'letterstage.classes';
  const ATLAS_SCREEN = 'art/summer-atlas.webp', ATLAS_PRINT = 'art/summer-atlas.png', TABLESCAPE = 'art/tablescape-ai-visualisation.webp';
  let C, T, G, COL, CARDS = {}, CLIPS = {}, MEDIA = {}, measure;

  /* ---------- the six designs ---------- */
  // first rule whose word appears in the dish name picks the design; otherwise designs take turns
  const RULES = [
    ['sparkling-lemonade', 'lemonade drink drinks punch juice fizz spritz cocktail cocktails wine water cordial'],
    ['citrus-cake', 'cake cakes citrus orange tart tarts dessert pudding sponge biscuits cookies trifle pavlova'],
    ['warm-sourdough', 'bread sourdough focaccia rolls loaf toast cheese cheeses crackers'],
    ['tomato-salad', 'tomato tomatoes salad salads greens slaw vegetables veg caprese beans'],
    ['herbed-roast-chicken', 'chicken roast herb herbs herbed lamb rosemary turkey pork beef meat'],
    ['lemon-potatoes', 'lemon lemons potato potatoes fish salmon prawns'],
  ];
  function autoArt(name, i) {
    const ids = COL.cards.map(c => c.id), w = ' ' + String(name || '').toLowerCase().replace(/[^a-z\u00C0-\u024F ]+/g, ' ') + ' ';
    for (const [k, words] of RULES) if (words.split(' ').some(x => w.includes(' ' + x + ' '))) return k;
    return ids[i % ids.length];
  }
  const artOf = (d, i) => d.art === 'none' ? null : (CARDS[d.art] ? d.art : autoArt(d.name, i));
  let atlasOk = true;
  const imgUrl = k => k === 'atlas' && atlasOk ? ATLAS_SCREEN : null;

  /* ---------- saved state ---------- */
  const uid = () => Math.random().toString(36).slice(2, 10);
  let st = {};
  function load() {
    let s = null;
    try { s = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { }
    if (!s || typeof s !== 'object') s = {};
    s.v = 2; s.step = Number.isInteger(s.step) && s.step >= 1 && s.step <= 6 ? s.step : 0;
    s.checks = s.checks && typeof s.checks === 'object' ? s.checks : {};
    s.sets = Array.isArray(s.sets) ? s.sets.filter(x => x && Array.isArray(x.dishes)).map(fixSet) : [];
    if (!s.sets.find(x => x.id === s.current)) s.current = s.sets[0] ? s.sets[0].id : null;
    if (s.fmt !== 'A4' && s.fmt !== 'US_Letter') s.fmt = /^en-(US|CA)|^es-(MX|US)|^fr-CA/.test(navigator.language || '') ? 'US_Letter' : 'A4';
    return s;
  }
  function fixSet(x) {
    return {
      id: String(x.id || uid()), title: S.clean(x.title, 40) || 'My table', updated: x.updated || Date.now(),
      look: { lettering: S.LETTERING[x.look && x.look.lettering] ? x.look.lettering : 'italic', ink: S.INKS[x.look && x.look.ink] ? x.look.ink : 'design' },
      // earlier drafts kept a studio painting in `motif`; those dishes now pick a summer design by their name
      dishes: x.dishes.slice(0, 30).map(d => ({ id: String(d.id || uid()), name: S.clean(d.name, 60), note: S.clean(d.note, 80), quantity: S.validQuantity(d.quantity) || 1, art: d.art === 'none' || (d.art && typeof d.art === 'string') ? d.art : null })),
    };
  }
  let saveT = 0;
  const flush = () => { clearTimeout(saveT); try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { } };
  function save() { clearTimeout(saveT); saveT = setTimeout(flush, 150); }
  window.addEventListener('pagehide', flush);
  const cur = () => st.sets.find(x => x.id === st.current);
  function newSet(dishes, title) {
    const s = fixSet({ id: uid(), title: title || 'My table', dishes: dishes || [{ name: '', note: '', quantity: 1 }] });
    st.sets.unshift(s); st.current = s.id; save(); return s;
  }
  const demoDishes = () => C.demoMenu.map(d => ({ id: uid(), name: d.name, note: d.note, quantity: d.quantity, art: CARDS[d.artworkId] ? d.artworkId : null }));

  /* ---------- drawing ---------- */
  const look = set => ({ lettering: set ? set.look.lettering : 'italic', ink: set ? S.INKS[set.look.ink].hex : null });
  const FALL_INK = '#17449D';
  function layoutFor(d, i, lk) {
    const a = artOf(d, i);
    if (a) return S.layoutDesign(d, CARDS[a], { lettering: lk.lettering, ink: lk.ink }, measure, G, COL);
    return S.layoutFace(d, { lettering: lk.lettering, motifAspect: 0 }, measure, G);
  }
  const el = S.el;
  const svgRoot = (vb, label) => el('svg', { viewBox: vb.join(' '), role: 'img', 'aria-label': label, xmlns: S.NS });
  const txt = (parent, x, y, text, size, attrs = {}) => { const t = el('text', Object.assign({ x, y, 'font-size': size, fill: '#6E675D', 'font-family': '"HYT Serif", Georgia, serif' }, attrs), parent); t.textContent = text; return t; };
  const PAPER = '#FFFBF2';
  const nameOf = d => S.clean(d.name, 60);
  const drawFace = (g, L, lk) => S.faceSVG(g, L, lk.ink || FALL_INK, imgUrl);

  // the strip lying flat, turned on its side so it reads like the diagram in a magazine: end A on the left
  function flatH(o) {
    const lab = o.labels !== false, top = lab ? 19 : 3, bottom = lab ? 19 : 3;
    const s = svgRoot([-6, -top, 222, 100 + top + bottom], `The flat strip, 210 by 100 millimetres, end A on the left.${o.front && nameOf(o.dish) ? ` The first face reads ${nameOf(o.dish)}, upside down on purpose.` : ''}${o.back && nameOf(o.dish) ? ` The second face reads it upright.` : ''}`);
    el('rect', { x: 1.2, y: 1.4, width: 210, height: 100, fill: 'rgba(60,40,10,.10)', rx: .6 }, s);
    // the strip's own coordinates (x across 100 mm, y along 210 mm) turned a quarter: a rotation, not a mirror
    const g = el('g', { transform: 'matrix(0 -1 1 0 0 100)' }, s);
    el('rect', { x: 0, y: 0, width: 100, height: 210, fill: PAPER, stroke: 'rgba(60,50,30,.35)', 'stroke-width': .35 }, g);
    if (o.highlight) { const r = G.faces[o.highlight].rect; el('rect', { x: r.x, y: r.y, width: r.w, height: r.h, fill: 'rgba(245,211,107,.25)' }, g); }
    if (o.dish && (o.front || o.back)) {
      const L = layoutFor(o.dish, o.i || 0, o.lk);
      if (L.ok) ['front', 'back'].forEach(id => { if (o[id]) drawFace(el('g', { transform: S.faceTransform(G.faces[id]).svg }, g), L, o.lk); });
    }
    if (o.guides !== false) {
      G.scores.forEach(y => el('line', { x1: 0, y1: y, x2: 100, y2: y, stroke: 'rgba(60,50,30,.6)', 'stroke-width': .35, 'stroke-dasharray': '1.4 1.2' }, g));
      if (o.safe) ['front', 'back'].forEach(id => { const f = G.faces[id], m = S.faceTransform(f).map, a = m(f.safe.x, f.safe.y), b = m(f.safe.x + f.safe.w, f.safe.y + f.safe.h); el('rect', { x: Math.min(a[0], b[0]), y: Math.min(a[1], b[1]), width: f.safe.w, height: f.safe.h, fill: 'none', stroke: 'rgba(27,63,160,.45)', 'stroke-width': .3, 'stroke-dasharray': '.8 1' }, g); });
      if (o.tape) el('rect', { x: 12, y: 193, width: 76, height: 14, rx: 1, fill: 'rgba(232,137,121,.22)', stroke: 'rgba(232,137,121,.75)', 'stroke-width': .3 }, g);
    }
    if (lab) {
      // measurements along the top, panel names along the bottom
      const segs = [[0, 75], [75, 150], [150, 190], [190, 210]];
      segs.forEach(([a, b]) => {
        el('path', { d: `M${a + .6} -6 H${b - .6} M${a} -8.5 V-3.5 M${b} -8.5 V-3.5`, stroke: '#2B2925', 'stroke-width': .35, fill: 'none' }, s);
        txt(s, (a + b) / 2, -10.5, `${b - a} mm`, 7, { 'text-anchor': 'middle', fill: '#2B2925' });
      });
      [['Front', 37.5, o.front ? 'upside down' : ''], ['Back', 112.5, ''], ['Base', 170, ''], ['Flap', 200, o.tape ? 'tape' : '']].forEach(([a, x, b]) => txt(s, x, 111, b && x < 150 ? `${a} · ${b}` : a, 6.5, { 'text-anchor': 'middle' }));
      txt(s, -4, 117, 'End A', 5, { 'text-anchor': 'start' });
      if (o.ridge) {
        [[50, 1, o.front], [100, -1, o.back]].forEach(([x, dir, on]) => { if (!on) return; const p = `M${x} 95 l${dir * 18} 0 m${-dir * 3} -2.2 l${dir * 3} 2.2 l${-dir * 3} 2.2`; el('path', { d: p, stroke: '#E88979', 'stroke-width': 1, fill: 'none', 'stroke-linecap': 'round' }, s); });
        txt(s, 75, 117, 'ridge', 6, { 'text-anchor': 'middle', fill: '#B5533F', 'font-style': 'italic' });
      }
    }
    return s;
  }

  // the real prism, standing: 100 mm long, 75/75 mm faces, 40 mm base, about 72.3 mm tall
  function prismSVG(o) {
    const pv = S.prismView(G), [x0, y0, x1, y1] = pv.box, pad = 4;
    const s = o.into || svgRoot([x0 - pad, y0 - pad, x1 - x0 + 2 * pad, y1 - y0 + 2 * pad], o.aria || 'The folded sign standing on the table');
    const g = el('g', { transform: o.at ? `translate(${o.at[0]} ${o.at[1]})` : null }, s);
    const pts = a => a.map(p => p.join(',')).join(' ');
    el('polygon', { points: pts(pv.shadow), fill: 'rgba(60,40,10,.10)' }, g);
    el('polygon', { points: pts(pv.end), fill: '#EFE5D2', stroke: 'rgba(60,50,30,.35)', 'stroke-width': .35, 'stroke-linejoin': 'round' }, g);
    el('polygon', { points: pts(pv.front), fill: PAPER, stroke: 'rgba(60,50,30,.35)', 'stroke-width': .35, 'stroke-linejoin': 'round' }, g);
    if (o.dish) { const L = layoutFor(o.dish, o.i || 0, o.lk); if (L.ok) drawFace(el('g', { transform: `matrix(${pv.face.map(n => n.toFixed(5)).join(' ')})` }, g), L, o.lk); }
    el('line', { x1: pv.ridge[0][0], y1: pv.ridge[0][1], x2: pv.ridge[1][0], y2: pv.ridge[1][1], stroke: 'rgba(60,50,30,.4)', 'stroke-width': .35 }, g);
    return s;
  }
  function endSVG() {
    const P = G.prism, h = P.height, s = svgRoot([-30, -h - 10, P.base + 62, h + 22], `End-on: a triangle with a ${P.base} millimetre base, two ${P.side} millimetre sides and about ${h.toFixed(1)} millimetres tall. The flap is hidden inside.`);
    el('polygon', { points: `0,0 ${P.base},0 ${P.base / 2},${-h}`, fill: '#EFE5D2', stroke: 'rgba(60,50,30,.55)', 'stroke-width': .6, 'stroke-linejoin': 'round' }, s);
    const ux = (P.base / 2) / P.side, uy = -h / P.side, fx = P.flap * ux, fy = P.flap * uy;
    el('line', { x1: 1.6, y1: -.9, x2: fx + 1.6, y2: fy - .1, stroke: '#E88979', 'stroke-width': 1.1, 'stroke-linecap': 'round' }, s);
    txt(s, P.base / 2, 8, `${P.base} mm base`, 5, { 'text-anchor': 'middle' });
    txt(s, -2, -h / 2, `${P.side} mm`, 5, { 'text-anchor': 'end' });
    txt(s, P.base + 3, -h / 2, `${h.toFixed(1)} mm tall`, 5);
    txt(s, fx + 4, fy + 4, 'flap inside', 4.2, { fill: '#B5533F', 'font-style': 'italic' });
    return s;
  }
  // one face seen straight on; `stand` foreshortens it the way the sloping face looks on the table
  function faceCard(o) {
    const k = o.stand ? G.prism.height / G.prism.side : 1, name = nameOf(o.dish);
    const s = svgRoot([-1, -1, 102, 75 * k + (o.stand ? 6 : 2)], o.aria || `${name || 'Blank sign'}${o.side === 'back' ? ', back' : ''}`);
    if (o.stand) el('rect', { x: -1, y: 75 * k - 1, width: 102, height: 5, rx: 2.5, fill: 'rgba(60,40,10,.10)' }, s);
    el('rect', { x: 0, y: 0, width: 100, height: 75 * k, fill: PAPER, stroke: 'rgba(60,50,30,.25)', 'stroke-width': .3 }, s);
    const L = layoutFor(o.dish, o.i || 0, o.lk);
    if (L.ok) drawFace(el('g', { transform: k === 1 ? null : `scale(1 ${k.toFixed(5)})` }, s), L, o.lk);
    return s;
  }
  function tableSVG(dishes, lk, aria) {
    const pv = S.prismView(G), [x0, y0, x1, y1] = pv.box, w = x1 - x0 + 8;
    const s = svgRoot([x0 - 4, y0 - 6, w * dishes.length, y1 - y0 + 12], aria);
    dishes.forEach((d, i) => prismSVG({ into: s, at: [i * w, (i % 2) * 6 - 3], dish: d, i, lk }));
    return s;
  }
  // a design's painting alone, for the picker
  function designThumb(card) {
    const r = card.sourceRectPx, s = svgRoot([r.x, r.y, r.width, r.height], card.name + ' design');
    s.setAttribute('preserveAspectRatio', 'xMidYMid slice');
    if (imgUrl('atlas')) el('image', { href: imgUrl('atlas'), x: 0, y: 0, width: COL.atlas.widthPx, height: COL.atlas.heightPx }, s);
    return s;
  }

  /* ---------- page pieces ---------- */
  const views = ['loading', 'oops', 'detail', 'step', 'make', 'table'];
  function show(v) { views.forEach(n => $('v-' + n).classList.toggle('on', n === v)); }
  function clear(n) { const e = typeof n === 'string' ? $(n) : n; while (e.firstChild) e.removeChild(e.firstChild); return e; }
  function h(tag, attrs, ...kids) {
    const e = document.createElement(tag);
    for (const k in attrs || {}) { const v = attrs[k]; if (v == null || v === false) continue; if (k === 'on') for (const ev in v) e.addEventListener(ev, v[ev]); else e.setAttribute(k, v === true ? '' : v); }
    kids.flat().forEach(c => c != null && e.append(c.nodeType ? c : document.createTextNode(c)));
    return e;
  }
  const chevron = () => { const s = el('svg', { viewBox: '0 0 12 20', 'aria-hidden': 'true' }); el('path', { d: 'M10 2 2 10l8 8', fill: 'none', stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, s); return s; };
  const topbar = (href, label, right, progress) => h('div', { class: 'wrap' },
    h('div', { class: 'bar' }, h('a', { class: 'back', href }, chevron(), label), h('div', { class: 'right' }, right || '')),
    progress != null ? h('div', { class: 'progress', role: 'progressbar', 'aria-label': 'Lesson progress', 'aria-valuemin': 1, 'aria-valuemax': 6, 'aria-valuenow': progress }, h('i', { style: `width:${progress / 6 * 100}%` })) : null);
  function dock(btns, two) { const d = clear('dock'); d.classList.toggle('two', !!two); if (!btns.length) { d.hidden = true; return; } btns.forEach(b => d.append(b)); d.hidden = false; }
  const focusHead = id => { const e = $(id); if (e) { e.setAttribute('tabindex', '-1'); e.focus({ preventScroll: true }); } };
  const isDraft = () => C.status === 'draft';
  const fmtSeg = (onPick) => h('div', { class: 'seg', role: 'group', 'aria-label': 'Paper size' }, [['A4', 'A4'], ['US_Letter', 'US Letter']].map(([k, l]) => h('button', { type: 'button', 'aria-pressed': String(st.fmt === k), on: { click: e => { st.fmt = k; save(); e.target.parentNode.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b === e.target))); if (onPick) onPick(); } } }, l)));

  /* ---------- 1 discover ---------- */
  function renderDetail() {
    const v = clear('v-detail'), lk = look(null), demo = demoDishes()[0];
    const started = st.step > 0 && !st.done;
    const start = () => h('a', { class: 'go', href: '#step-' + (started ? st.step : 1), on: { click: () => track('class_start', { id: C.id }) } }, started ? `Carry on from step ${st.step}` : C.actions.start);
    const cov = MEDIA.cover, drawn = () => prismSVG({ dish: demo, i: 0, lk, aria: `A drawing of the finished sign reading ${demo.name}, standing on the table` });
    const photo = h('figure', { class: 'photo' + (cov ? ' cover' : ''), style: 'margin:0' });
    // public class: an AI-made cover never shows; Jana's own painting of the six designs takes its place
    if (cov && cov.ai && !isDraft()) {
      photo.className = 'photo';
      photo.append(h('img', { src: ATLAS_SCREEN, width: 1536, height: 1024, alt: 'A painting of the six summer sign designs: lemons, rosemary, citrus, tomatoes, sourdough and a lemon ribbon', decoding: 'async', fetchpriority: 'high' }));
    } else if (cov && cov.src) {
      const img = h('img', { src: cov.src, srcset: cov.srcSmall ? `${cov.srcSmall} 720w, ${cov.src} 1080w` : null, sizes: '(max-width: 700px) 100vw, 45vw', width: cov.width, height: cov.height, alt: cov.alt, decoding: 'async', fetchpriority: 'high' });
      // if the photo can't load, the drawing of the sign takes its place
      img.addEventListener('error', () => { photo.classList.remove('cover'); photo.replaceChildren(drawn()); });
      photo.append(img);
      if (cov.ai && isDraft()) photo.append(h('span', { class: 'slot' }, 'Draft cover made with AI, for review'));
    } else {
      photo.append(drawn());
      if (isDraft()) photo.append(h('span', { class: 'slot' }, 'Cover photo slot · drawing for now'));
    }
    const status = h('p', { class: 'status', role: 'status' });
    v.append(
      topbar('../../', 'Classes'),
      h('div', { class: 'wrap' },
        h('div', { class: 'hero' },
          h('div', {},
            h('p', { class: 'label' }, C.category),
            h('h1', { id: 'd-title' }, C.title),
            h('p', { class: 'dek' }, C.subtitle),
            h('p', {}, C.description),
            h('p', { class: 'meta' }, `6 steps · ${C.estimatedMinutesPerSign} min per sign · six summer designs`),
            h('div', { class: 'detail-go', style: 'margin-top:22px' }, start()),
            st.done ? h('p', { class: 'meta' }, 'You finished this class. ', h('a', { href: '#make' }, 'Open your signs')) : null),
          photo),
        h('hr', { class: 'rule' }),
        h('div', { class: 'cols' },
          h('div', {}, h('h2', {}, 'What you’ll need'),
            h('ul', { class: 'need' }, C.materials.map(m => h('li', {}, h('div', {}, m.name, h('span', {}, m.detail))))),
            h('div', { class: 'byhand' }, h('p', {}, 'Prefer to letter by hand? The blank template works without the sign maker.'),
              h('div', { class: 'row' }, fmtSeg(), h('button', { class: 'link', type: 'button', on: { click: () => makePdf('blank', status) } }, C.actions.blank)), status)),
          h('div', {}, h('h2', {}, 'The six steps'),
            h('ol', { class: 'steps-list' }, C.steps.map((s, i) => h('li', {}, h('div', {}, h('a', { href: '#step-' + (i + 1) }, s.title), h('p', {}, s.instruction))))),
            C.media && C.media.video ? null : h('p', { class: 'cap' }, 'The class film is still being made. Everything you need is in these steps.')))));
    dock([start()]);
  }

  /* ---------- 2 learn by doing ---------- */
  const STATE_FOR = {
    'flat-blank': () => flatH({ guides: false }),
    'flat-guides': () => flatH({}),
    'flat-front-lettered': (d, lk) => flatH({ dish: d, lk, front: true, highlight: 'front', ridge: true }),
    'flat-both-lettered': (d, lk) => flatH({ dish: d, lk, front: true, back: true, ridge: true }),
    'folded': (d, lk) => { const s = svgRoot([0, 0, 200, 186], 'The sign folded into a triangle, standing, and seen end-on with the flap hidden inside'); const a = prismSVG({ dish: d, lk }), b = endSVG(); a.setAttribute('x', 10); a.setAttribute('y', 0); a.setAttribute('width', 180); a.setAttribute('height', 96); b.setAttribute('x', 30); b.setAttribute('y', 100); b.setAttribute('width', 140); b.setAttribute('height', 84); s.append(a, b); return s; },
    'finished-use': (d, lk) => tableSVG(demoDishes().slice(0, 3), lk, 'Three folded signs standing in a row: ' + C.demoMenu.slice(0, 3).map(x => x.name).join(', ')),
  };
  const STEP_USES = { prepare: [0, 3, 1], score: [1, 2], front: [5], reverse: [5], fold: [2, 4], serve: [] };
  const STEP_SHOT = { prepare: 1, score: 2, front: 3, reverse: 4, fold: 5, serve: 6 };

  // Spoken narration: never plays by itself. One press plays it (and starts the step's clip again from the
  // beginning, so the words and the hands line up); a second press stops it. If the file can't load, the
  // button goes and the step carries on as text. The exact words are one tap away under the button.
  let playing = null;
  const stopNarration = () => { if (playing) { playing.pause(); playing = null; } };
  addEventListener('hashchange', stopNarration);
  function listen(s, frame) {
    if (MEDIA.narration && MEDIA.narration.ai && !isDraft()) return null; // AI voice stays out of the public class
    const nar = MEDIA.narration && MEDIA.narration.steps && MEDIA.narration.steps[s.id];
    if (!nar || !nar.src) return null;
    const who = MEDIA.narration.voice || 'the narrator', secs = Math.max(1, Math.round(nar.seconds || 0));
    const audio = h('audio', { src: nar.src, preload: 'none' });
    const label = h('span', {}, 'Listen');
    const btn = h('button', { type: 'button', class: 'listen', 'aria-pressed': 'false', 'aria-label': `Listen to this step, read by ${who}${secs ? `, ${secs} seconds` : ''}` },
      h('span', { class: 'ico', 'aria-hidden': 'true' }), label, secs ? h('small', {}, ` · ${secs} sec`) : null);
    const wrap = h('div', { class: 'narr' }, btn, audio,
      h('details', {}, h('summary', {}, `What ${who} says`), h('p', {}, nar.script)),
      MEDIA.narration.ai && isDraft() ? h('p', { class: 'clipslot made' }, `Draft narration, AI voice (${who}), for review.`) : null);
    const set = on => { btn.setAttribute('aria-pressed', String(on)); btn.classList.toggle('on', on); label.textContent = on ? 'Stop' : 'Listen'; };
    btn.addEventListener('click', () => {
      if (!audio.paused) { audio.pause(); audio.currentTime = 0; set(false); playing = null; return; }
      stopNarration();
      const vid = frame && frame.querySelector('video');
      if (vid) { try { vid.currentTime = 0; vid.play().catch(() => { }); } catch (e) { } }
      audio.currentTime = 0; playing = audio; set(true);
      audio.play().catch(() => { set(false); });
      track('narration_play', { step: s.id });
    });
    audio.addEventListener('ended', () => { set(false); playing = null; });
    audio.addEventListener('pause', () => { if (audio.currentTime === 0 || audio.ended) set(false); });
    audio.addEventListener('error', () => { wrap.remove(); });
    return wrap;
  }

  function renderStep(n) {
    const s = C.steps[n - 1], v = clear('v-step'), lk = look(null), demo = demoDishes()[0];
    st.step = Math.max(st.step, n); save();
    const back = () => h('a', { class: 'ghost', href: n === 1 ? '#class' : '#step-' + (n - 1) }, 'Back');
    const next = () => n < 6 ? h('a', { class: 'go', href: '#step-' + (n + 1) }, 'Next step') : h('a', { class: 'go', href: '#make', on: { click: () => { st.done = true; save(); track('class_complete', { id: C.id }); } } }, C.actions.create);
    // the clip slot: the step's hand clip plays here (muted, looping); the drawing stays one tap away,
    // and takes the clip's place if it can't load. Until a clip exists, the drawing fills the slot.
    const clip = CLIPS[s.id] && !(CLIPS[s.id].ai && !isDraft()) ? CLIPS[s.id] : null, frame = h('div', { class: 'frame' }), drawing = () => STATE_FOR[s.previewState](demo, lk);
    let clipCap = null, toggle = null;
    if (clip && clip.src) {
      const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
      const vid = h('video', { src: clip.src, poster: clip.poster || null, muted: true, loop: true, playsinline: true, autoplay: !still, controls: still, preload: 'metadata', 'aria-label': clip.alt || `Hands showing: ${s.title}`, class: 'clip' });
      vid.muted = true; vid.defaultMuted = true;
      if (clip.captions) vid.append(h('track', { kind: 'captions', src: clip.captions, srclang: 'en', label: 'English', default: true }));
      const showDrawing = () => { frame.classList.remove('has-clip'); frame.replaceChildren(drawing()); if (toggle) toggle.remove(); };
      vid.addEventListener('error', showDrawing);
      frame.classList.add('has-clip'); frame.append(vid);
      toggle = h('div', { class: 'seg mini-seg', role: 'group', 'aria-label': 'Show' },
        h('button', { type: 'button', 'aria-pressed': 'true', on: { click: e => { if (frame.firstChild !== vid) { frame.classList.add('has-clip'); frame.replaceChildren(vid); if (!still) vid.play().catch(() => { }); } e.target.parentNode.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b === e.target))); } } }, 'Clip'),
        h('button', { type: 'button', 'aria-pressed': 'false', on: { click: e => { vid.pause(); frame.classList.remove('has-clip'); frame.replaceChildren(drawing()); e.target.parentNode.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b === e.target))); } } }, 'Diagram'));
      if (clip.ai && isDraft()) clipCap = h('p', { class: 'clipslot made' }, 'Draft clip made with AI video, for review. Not a real recording.');
    } else frame.append(drawing());
    const shot = C.media && C.media.storyboard && C.media.storyboard[STEP_SHOT[s.id]];
    const box = h('input', { type: 'checkbox', checked: !!st.checks[s.id], on: { change: e => { st.checks[s.id] = e.target.checked; save(); } } });
    const uses = (STEP_USES[s.id] || []).map(i => C.materials[i] && C.materials[i].name).filter(Boolean);
    v.append(
      topbar(n === 1 ? '#class' : '#step-' + (n - 1), 'Lesson', `${n} of 6`, n),
      h('div', { class: 'wrap' },
        h('h1', { id: 'step-title' }, s.title),
        h('div', { class: 'lesson' },
          h('div', {}, frame, toggle, clipCap,
            !(clip && clip.src) && isDraft() && shot ? h('p', { class: 'clipslot' }, `Hand clip slot for this step: ${shot.action}`) : null),
          h('div', {},
            h('p', { class: 'do' }, s.instruction),
            listen(s, clip && clip.src ? frame : null),
            h('p', { class: 'tip' }, s.tip),
            uses.length ? h('ul', { class: 'uses', 'aria-label': 'You will use' }, uses.map(u => h('li', {}, u))) : null,
            h('label', { class: 'check' }, box, h('span', {}, s.check)),
            h('div', { class: 'nav' }, back(), next())))));
    dock([back(), next()], true);
    focusHead('step-title');
  }

  /* ---------- 3 make it yours ---------- */
  let sel = 0, mode = 'folded', turned = false, guides = true;
  const badQty = new Set();
  function renderMake() {
    if (!cur()) newSet();
    const set = cur(); sel = Math.min(sel, set.dishes.length - 1);
    const v = clear('v-make');
    const saveBtn = h('button', { class: 'save', type: 'button', on: { click: e => { flush(); e.target.textContent = 'Saved'; setTimeout(() => { if (e.target.isConnected) e.target.textContent = 'Save'; }, 1800); } } }, 'Save');
    v.append(
      topbar('#class', 'My signs', saveBtn),
      h('div', { class: 'wrap' },
        h('h1', { id: 'm-title' }, 'Make it yours'),
        h('div', { class: 'work' },
          h('div', { class: 'stage', id: 'stage' },
            h('div', { class: 'viewer', id: 'viewer' }),
            h('div', { class: 'seg', role: 'group', 'aria-label': 'Preview' }, ['flat', 'front', 'back', 'folded'].map(m => h('button', { type: 'button', 'data-m': m, 'aria-pressed': String(mode === m), on: { click: () => { mode = m; renderStage(); } } }, m[0].toUpperCase() + m.slice(1)))),
            h('div', { class: 'stage-foot', id: 'stage-foot' })),
          h('div', { class: 'panel', id: 'panel' }))));
    renderPanel(); renderStage();
    dock([h('a', { class: 'go', href: '#table' }, 'Preview & print')]);
  }

  function renderStage() {
    const set = cur(), d = set.dishes[sel] || set.dishes[0], lk = look(set);
    document.querySelectorAll('#stage .seg button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.m === mode)));
    const vw = clear('viewer');
    if (mode === 'flat') vw.append(flatH({ dish: d, i: sel, lk, front: true, back: true, guides, safe: guides, tape: guides, labels: true }));
    else if (mode === 'front' || mode === 'back') vw.append(faceCard({ dish: d, i: sel, lk, side: mode, stand: true, aria: `${mode === 'front' ? 'Front' : 'Back'} of the standing sign${nameOf(d) ? ', reading ' + nameOf(d) : ''}, upright` }));
    else vw.append(prismSVG({ dish: d, i: sel, lk, aria: `The folded sign standing on the table${nameOf(d) ? ', reading ' + nameOf(d) : ''}, seen from the ${turned ? 'back' : 'front'}` }));
    const foot = clear('stage-foot');
    foot.append(h('span', {}, mode === 'folded' ? (turned ? 'Turned around: the back reads the same' : 'Standing: the front') : mode === 'flat' ? 'Flat, artwork side up' : mode === 'front' ? 'The front, as guests see it' : 'The back, from the other side'));
    if (mode === 'flat') foot.append(h('label', { class: 'toggle' }, h('input', { type: 'checkbox', checked: guides, on: { change: e => { guides = e.target.checked; renderStage(); } } }), 'Folds and guides'));
    if (mode === 'folded') foot.append(h('button', { class: 'link', type: 'button', on: { click: () => { turned = !turned; renderStage(); } } }, 'Turn it around'));
  }

  function problem(i) {
    const set = cur(), d = set.dishes[i], L = layoutFor(d, i, look(set));
    if (badQty.has(d.id)) return 'Choose a whole number of copies from 1 to 20.';
    if (!L.ok) return L.overflow === 'name' ? 'This name is too long for the lettering space on this design, even at the smallest size. Shorten it, try another design, or move some words into the serving note.' : 'This serving note is too long for this design. Shorten it a little.';
    return '';
  }
  function showProblem() {
    const p = $('err'), msg = problem(sel); if (p) { p.textContent = msg; p.hidden = !msg; }
    document.querySelectorAll('#chips button[data-i]').forEach(b => b.classList.toggle('bad', !!problem(Number(b.dataset.i))));
  }
  function issues() { return cur().dishes.map((d, i) => ({ d, i, msg: problem(i) })).filter(x => x.msg); }
  function touch() { cur().updated = Date.now(); save(); }

  function renderPanel(focusSel) {
    const set = cur(), p = clear('panel'), lk = set.look, d = set.dishes[sel];
    const chips = h('div', { class: 'chips', id: 'chips', role: 'group', 'aria-label': 'Your signs' },
      set.dishes.map((x, i) => h('button', { type: 'button', 'data-i': i, 'aria-pressed': String(i === sel), on: { click: () => { sel = i; renderPanel(); renderStage(); } } }, nameOf(x) || 'Blank sign', x.quantity > 1 ? h('span', { class: 'x2' }, '×' + x.quantity) : null)),
      set.dishes.length < 30 ? h('button', { class: 'add', type: 'button', on: { click: add } }, '+ Add a dish') : null);
    const nameIn = h('input', { type: 'text', id: 'f-name', value: d.name, maxlength: 60, autocomplete: 'off', on: { input: e => { d.name = e.target.value.replace(/\p{Extended_Pictographic}|\uFE0F/gu, '').slice(0, 60); if (e.target.value !== d.name) e.target.value = d.name; afterEdit(); } } });
    const noteIn = h('input', { type: 'text', id: 'f-note', value: d.note, maxlength: 80, autocomplete: 'off', on: { input: e => { d.note = e.target.value.replace(/\p{Extended_Pictographic}|\uFE0F/gu, '').slice(0, 80); if (e.target.value !== d.note) e.target.value = d.note; afterEdit(); } } });
    const qIn = h('input', { type: 'text', id: 'f-qty', inputmode: 'numeric', value: String(d.quantity), 'aria-label': 'Copies', on: { input: e => setQty(e.target.value) } });
    const step = by => () => { const n = (S.validQuantity(qIn.value) || d.quantity) + by; if (n >= 1 && n <= 20) { qIn.value = n; setQty(String(n)); } };
    const now = d.art === 'none' ? 'none' : artOf(d, sel);
    const designs = h('div', { class: 'designs', role: 'group', 'aria-label': 'Design' },
      COL.cards.map(c => h('button', { type: 'button', 'aria-pressed': String(now === c.id), 'aria-label': c.name + ' design', title: c.name, on: { click: () => { d.art = c.id; touch(); renderPanel(['.designs [aria-pressed=true]']); renderStage(); } } }, designThumb(c))),
      h('button', { type: 'button', 'aria-pressed': String(now === 'none'), 'aria-label': 'Blank, words only', on: { click: () => { d.art = 'none'; touch(); renderPanel(['.designs [aria-pressed=true]']); renderStage(); } } }, h('span', { class: 'blank' }, 'Blank')));
    const allBlank = set.dishes.every(x => !x.name && !x.note);
    p.append(
      h('div', {}, h('span', { class: 'flabel' }, 'Your signs'), chips,
        h('button', { class: 'link', type: 'button', on: { click: useDemo } }, allBlank ? 'Use the demo menu' : 'Add the demo menu')),
      h('div', { class: 'field' }, h('label', { for: 'f-name' }, 'Dish name'), nameIn),
      h('div', { class: 'field' }, h('label', { for: 'f-note' }, 'Serving note'), noteIn),
      h('p', { class: 'err', id: 'err', role: 'alert', hidden: true }),
      h('div', {}, h('span', { class: 'flabel' }, 'Design'), designs),
      h('div', { class: 'qtyrow' }, h('span', { class: 'qty', role: 'group', 'aria-label': 'Copies of this sign' }, h('button', { type: 'button', 'aria-label': 'One fewer copy', on: { click: step(-1) } }, '−'), qIn, h('button', { type: 'button', 'aria-label': 'One more copy', on: { click: step(1) } }, '+')), h('span', { id: 'qlabel' }, d.quantity === 1 ? 'copy of this sign' : 'copies of this sign')),
      h('div', { class: 'tools' },
        h('button', { class: 'link', type: 'button', disabled: sel === 0, on: { click: () => move(-1) } }, 'Move earlier'),
        h('button', { class: 'link', type: 'button', disabled: sel === set.dishes.length - 1, on: { click: () => move(1) } }, 'Move later'),
        h('button', { class: 'link', type: 'button', disabled: set.dishes.length >= 30, on: { click: dup } }, 'Duplicate'),
        h('button', { class: 'link', type: 'button', on: { click: remove } }, 'Remove')),
      h('div', {}, h('span', { class: 'flabel' }, 'Lettering'), h('div', { class: 'pills' }, Object.entries(S.LETTERING).map(([k, f]) => h('button', { type: 'button', class: 'f-' + k, 'aria-pressed': String(lk.lettering === k), on: { click: () => { set.look.lettering = k; touch(); renderPanel(); renderStage(); } } }, f.label)))),
      h('div', {}, h('span', { class: 'flabel' }, 'Ink'), h('div', { class: 'pills' }, Object.entries(S.INKS).map(([k, c]) => h('button', { type: 'button', 'aria-pressed': String(lk.ink === k), on: { click: () => { set.look.ink = k; touch(); renderPanel(); renderStage(); } } }, h('span', { class: 'swatch', style: c.hex ? `background:${c.hex}` : null }), c.label)))),
      h('div', { class: 'make-go' }, h('a', { class: 'go', href: '#table', style: 'width:100%' }, 'Preview & print')),
      h('div', { class: 'saved', id: 'sets' }));
    showProblem(); renderSets();
    if (focusSel) { const e = p.querySelector(focusSel[0]); if (e) e.focus(); }
    const chip = chips.querySelector('[aria-pressed=true]'); if (chip && chip.scrollIntoView) chip.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
  let stageT = 0;
  function afterEdit() {
    const b = document.querySelector(`#chips button[data-i="${sel}"]`), d = cur().dishes[sel];
    if (b) b.firstChild.textContent = nameOf(d) || 'Blank sign';
    if (!d.art) { const now = artOf(d, sel); document.querySelectorAll('.designs button').forEach((x, j) => x.setAttribute('aria-pressed', String(COL.cards[j] ? COL.cards[j].id === now : false))); }
    touch(); showProblem(); clearTimeout(stageT); stageT = setTimeout(renderStage, 60);
  }
  function setQty(raw) {
    const d = cur().dishes[sel], q = S.validQuantity(raw);
    if (q) { d.quantity = q; badQty.delete(d.id); } else badQty.add(d.id);
    $('qlabel').textContent = d.quantity === 1 ? 'copy of this sign' : 'copies of this sign';
    const b = document.querySelector(`#chips button[data-i="${sel}"]`); if (b) { const x = b.querySelector('.x2'); if (x) x.remove(); if (d.quantity > 1) b.append(h('span', { class: 'x2' }, '×' + d.quantity)); }
    touch(); showProblem();
  }
  function add() { const set = cur(); if (set.dishes.length >= 30) return; set.dishes.push({ id: uid(), name: '', note: '', quantity: 1, art: null }); sel = set.dishes.length - 1; touch(); renderPanel(['#f-name']); renderStage(); }
  function dup() { const set = cur(); if (set.dishes.length >= 30) return; set.dishes.splice(sel + 1, 0, Object.assign({}, set.dishes[sel], { id: uid() })); sel++; touch(); renderPanel(['#f-name']); renderStage(); }
  function remove() {
    const set = cur(), gone = set.dishes.splice(sel, 1)[0]; badQty.delete(gone.id);
    if (!set.dishes.length) set.dishes.push({ id: uid(), name: '', note: '', quantity: 1, art: null });
    sel = Math.min(sel, set.dishes.length - 1); touch(); renderPanel(['#f-name']); renderStage();
  }
  function move(by) { const set = cur(), j = sel + by; if (j < 0 || j >= set.dishes.length) return; const [d] = set.dishes.splice(sel, 1); set.dishes.splice(j, 0, d); sel = j; touch(); renderPanel(); renderStage(); }
  function useDemo() {
    const set = cur(), demo = demoDishes();
    if (set.dishes.every(d => !d.name && !d.note)) set.dishes = demo; else set.dishes.push(...demo.slice(0, 30 - set.dishes.length));
    sel = 0; touch(); renderPanel(); renderStage(); track('class_demo_menu');
  }
  function renderSets() {
    const box = clear('sets'), set = cur(), others = st.sets.filter(x => x.id !== st.current);
    box.append(
      h('div', { class: 'field' }, h('label', { for: 'set-title' }, 'Name this table'), h('input', { type: 'text', id: 'set-title', value: set.title, maxlength: 40, on: { input: e => { set.title = S.clean(e.target.value, 40) || 'My table'; touch(); } } })),
      others.length ? h('ul', { class: 'sets', 'aria-label': 'Other tables saved in this browser' }, others.slice(0, 8).map(x => h('li', {}, h('span', {}, x.title, ` · ${x.dishes.length} ${x.dishes.length === 1 ? 'dish' : 'dishes'}`), h('span', {},
        h('button', { class: 'link', type: 'button', on: { click: () => { st.current = x.id; sel = 0; save(); renderMake(); } } }, 'Open'),
        h('button', { class: 'link', type: 'button', 'aria-label': `Delete ${x.title}`, on: { click: e => { if (e.target.dataset.sure) { st.sets = st.sets.filter(y => y.id !== x.id); save(); renderSets(); } else { e.target.dataset.sure = 1; e.target.textContent = 'Tap again to delete'; } } } }, 'Delete'))))) : h('p', { class: 'cap' }, 'Your signs save in this browser as you type.'),
      h('div', { class: 'tools' },
        h('button', { class: 'link', type: 'button', on: { click: () => { const c = cur(); newSet(c.dishes.map(d => Object.assign({}, d, { id: uid() }))); cur().title = (c.title + ' (copy)').slice(0, 40); cur().look = Object.assign({}, c.look); save(); renderMake(); } } }, 'Save a copy'),
        h('button', { class: 'link', type: 'button', on: { click: () => { newSet(null, 'New table'); sel = 0; renderMake(); } } }, 'Start a new table')));
  }

  /* ---------- 4 set the table ---------- */
  function renderTable() {
    if (!cur()) newSet(demoDishes());
    const v = clear('v-table'), set = cur(), lk = look(set), status = h('p', { class: 'status', id: 't-status', role: 'status' });
    const signs = set.dishes.reduce((n, d) => n + d.quantity, 0);
    const list = issues();
    const fig = isDraft() && h('figure', { class: 'photo', style: 'margin:0' }, h('img', { src: TABLESCAPE, alt: 'An AI visualisation of the six summer signs standing among dishes on a sunny table', width: 1536, height: 1024, loading: 'lazy' }));
    const dl = id => h('button', { class: 'go', type: 'button', id: id || null, 'aria-disabled': String(!!list.length), on: { click: () => makePdf('set', $('t-status')) } }, 'Download PDF');
    v.append(
      topbar('#make', 'My signs'),
      h('div', { class: 'wrap' }, h('div', { class: 'table' },
        h('h1', { id: 't-title' }, C.actions.complete),
        fig || null, fig ? h('p', { class: 'cap' }, 'An AI visualisation of the collection, not a photograph. The real photo comes once the signs are made.') : null,
        h('div', { class: 'grid', role: 'list', 'aria-label': 'Your signs' }, set.dishes.map((d, i) => h('figure', { role: 'listitem' }, faceCard({ dish: d, i, lk }), d.quantity > 1 ? h('figcaption', {}, '×' + d.quantity) : null))),
        list.length ? h('div', { class: 'blocked', role: 'alert' }, 'Some signs need a change before they can print:',
          h('ul', {}, list.map(x => h('li', {}, `${nameOf(x.d) || 'Sign ' + (x.i + 1)}: ${x.msg} `, h('a', { href: '#make', on: { click: () => { sel = x.i; } } }, 'Edit'))))) : null,
        h('div', { class: 'printrow' }, h('span', {}, `${signs} ${signs === 1 ? 'sign' : 'signs'} · Actual size`), fmtSeg()),
        h('ol', { class: 'howto' }, h('li', {}, 'Print at 100% / Actual size, single-sided, on 250–300 gsm card.'), h('li', {}, 'Measure the 50 mm line on the first page.'), h('li', {}, 'One sign on each page: cut the solid line, score the dashed ones.')),
        h('div', { class: 'dl' }, dl('pr-go'), status),
        h('div', { class: 'after' }, h('a', { class: 'link', href: '#make' }, 'Edit my signs'), h('a', { class: 'link', href: '#class' }, 'Back to the class'), h('button', { class: 'link', type: 'button', on: { click: () => makePdf('blank', $('t-status')) } }, C.actions.blank)))));
    dock([dl()]);
    focusHead('t-title');
  }

  /* ---------- PDF ---------- */
  let fontData = null, printAtlas = null;
  const b64 = buf => { let s = ''; const b = new Uint8Array(buf); for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000)); return btoa(s); };
  async function getFonts() {
    if (!fontData) fontData = Promise.all(S.FONT_FILES.map(f => fetch('fonts/' + f.file).then(r => { if (!r.ok) throw new Error(f.file); return r.arrayBuffer(); }).then(b => [f.file, b64(b)]))).then(Object.fromEntries);
    return fontData;
  }
  function getAtlas() {
    if (!printAtlas) printAtlas = new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = no; im.src = ATLAS_PRINT; });
    return printAtlas;
  }
  async function makePdf(kind, status) {
    const say = t => { if (status) status.textContent = t; };
    if (window.LSInApp?.is()) { LSInApp.sheet('file'); return; } // Instagram's or Facebook's browser can't save files (js/inapp.js)
    if (kind === 'set' && issues().length) { say('Change the signs marked above first.'); return; }
    say('Making your PDF…');
    try {
      const set = kind === 'set' ? cur() : null, lk = look(set);
      const dishes = set ? set.dishes : [{ name: '', note: '', quantity: 1, art: 'none' }];
      const [, fonts, atlas] = await Promise.all([window.loadJsPDF(), getFonts(), dishes.some((d, i) => artOf(d, i)) ? getAtlas() : null, fontsReady()]);
      const layouts = {};
      dishes.forEach((d, i) => { layouts['d' + i] = layoutFor(d, i, lk); });
      if (Object.values(layouts).some(L => !L.ok)) { say('A sign no longer fits. Check the marked signs.'); return; }
      const artCache = {};
      // each painting at its native pixels, from its own rectangle only; the first face gets a 180° turn
      const art = (id, turn) => {
        const k = id + turn; if (artCache[k]) return artCache[k];
        const r = CARDS[id].sourceRectPx, c = document.createElement('canvas'); c.width = r.width; c.height = r.height;
        const x = c.getContext('2d'); if (turn) { x.translate(r.width, r.height); x.rotate(Math.PI); }
        x.drawImage(atlas, r.x, r.y, r.width, r.height, 0, 0, r.width, r.height);
        return (artCache[k] = c.toDataURL('image/png'));
      };
      const pages = S.pagesFor(dishes);
      let doc;
      try { doc = S.buildPdf(window.jspdf.jsPDF, G, pages, st.fmt, { layouts, fonts, art, ink: FALL_INK }); }
      catch (e) { if (e.glyphs) { say(`The lettering can't print ${e.glyphs.map(g => '“' + g + '”').join(' ')}. Change or remove ${e.glyphs.length === 1 ? 'that character' : 'those characters'}, then try again.`); return; } throw e; }
      const fname = `Letterstage-${kind === 'set' ? (S.clean(set.title, 40).replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '-') || 'signs') : 'blank-sign'}-${st.fmt === 'A4' ? 'A4' : 'Letter'}.pdf`;
      doc.save(fname);
      if (kind === 'set') { st.done = true; st.printed = Date.now(); save(); }
      track('class_pdf', { kind, fmt: st.fmt, pages: pages.length });
      say(`Saved ${fname}, ${pages.length} ${pages.length === 1 ? 'page' : 'pages'}. Cut, score and fold each one, then set a sign by every dish.`);
    } catch (e) {
      say('The PDF couldn’t be made just now. Check your connection and try again.');
    }
  }

  /* ---------- routing ---------- */
  let rq = 0;
  function schedule() { cancelAnimationFrame(rq); rq = requestAnimationFrame(() => route(true)); }
  function route(redraw) {
    if (!C) return;
    const hsh = location.hash.replace('#', '');
    const m = /^step-([1-6])$/.exec(hsh);
    if (m) { show('step'); renderStep(Number(m[1])); }
    else if (hsh === 'make') { show('make'); if (redraw && $('viewer')) renderStage(); else renderMake(); }
    else if (hsh === 'table' || hsh === 'done') { show('table'); renderTable(); }
    else { show('detail'); renderDetail(); }
    if (!redraw) window.scrollTo(0, 0);
  }
  let fontsP = null;
  function fontsReady() {
    if (!fontsP) fontsP = !document.fonts ? Promise.resolve() : Promise.race([
      Promise.all(S.FONT_FILES.map(f => document.fonts.load(S.cssFont(f, 24), 'Aa'))).catch(() => { }),
      new Promise(r => setTimeout(r, 6000))]);
    return fontsP;
  }

  async function boot() {
    show('loading');
    try {
      const get = u => fetch(u, { cache: 'no-cache' }).then(r => { if (!r.ok) throw new Error(u); return r.json(); });
      const [c, t, col, clips, media] = await Promise.all([get('data/class.json'), get('data/template.json'), get('data/collection.json'), get('data/clips.json').catch(() => ({})), get('data/media.json').catch(() => ({}))]);
      C = S.deepFreeze(c); T = S.deepFreeze(t); COL = S.deepFreeze(col); CLIPS = clips && clips.steps || {}; MEDIA = media || {};
      G = S.geometry(T);
      if (C.templateId !== T.id || COL.templateId !== T.id || COL.classId !== C.id || C.steps.length !== 6) throw new Error('class, template and collection do not match');
      COL.cards.forEach(card => { const r = card.sourceRectPx; if (r.x < 0 || r.y < 0 || r.x + r.width > COL.atlas.widthPx || r.y + r.height > COL.atlas.heightPx) throw new Error('crop outside atlas'); CARDS[card.id] = card; });
    } catch (e) { show('oops'); return; }
    st = load();
    const probe = new Image(); probe.onerror = () => { atlasOk = false; schedule(); }; probe.onload = () => schedule(); probe.src = ATLAS_SCREEN;
    measure = S.canvasMeasure();
    await fontsReady();
    measure = S.canvasMeasure(); // fresh widths with the real fonts
    window.addEventListener('hashchange', () => route(false));
    route(false);
  }

  $('retry').addEventListener('click', boot);
  try { if (/[?&]classes\b/.test(location.search)) localStorage.setItem(DRAFT_FLAG, 'on'); } catch (e) { }
  boot();
})();
