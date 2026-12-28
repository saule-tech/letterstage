/* Letterstage class: The Help-Yourself Table (draft, Dec 2026).
   Class detail → six lesson steps → make my signs (editor + preview) → print-ready PDF → finished.
   Content comes from data/class.json, paper geometry from data/template.json (frozen, never edited).
   Lesson progress and sign sets stay in this browser (localStorage), like the vision board and place cards. */
(() => {
  'use strict';
  const S = window.HYTSign;
  const $ = id => document.getElementById(id);
  const track = (n, d) => { try { window.umami && window.umami.track(n, d); } catch (e) { } };
  const ART = '../../assets/cm/';
  const KEY = 'ls-class-hyt';
  const DRAFT_FLAG = 'letterstage.classes';
  let C, T, G, measure;

  /* ---------- paintings from the studio's collection ---------- */
  const MOTIFS = [
    { key: 'vignette-lemon-blossom', file: 'vignette-lemon-blossom.png', label: 'Lemons', aspect: 666 / 453 },
    { key: 'ob-olive', file: 'ob-olive.webp', label: 'Olives', aspect: 1000 / 955 },
    { key: 'flower-yellow-sprig', file: 'flower-yellow-sprig.png', label: 'Yellow sprig', aspect: 507 / 900 },
    { key: 'fruit-pear-green', file: 'fruit-pear-green.png', label: 'Pear', aspect: 466 / 900 },
    { key: 'fruit-strawberry', file: 'fruit-strawberry.png', label: 'Strawberry', aspect: 448 / 900 },
    { key: 'fruit-blackberries', file: 'fruit-blackberries.png', label: 'Blackberries', aspect: 1 },
    { key: 'leaf-eucalyptus', file: 'leaf-eucalyptus.png', label: 'Leaves', aspect: 672 / 900 },
    { key: 'vignette-olive-wreath', file: 'vignette-olive-wreath.png', label: 'Olive wreath', aspect: 627 / 444 },
    { key: 'garland-laurel-swag', file: 'garland-laurel-swag.png', label: 'Laurel', aspect: 751 / 306 },
    { key: 'poppy-peach-head', file: 'poppy-peach-head.png', label: 'Poppy', aspect: 1 },
  ];
  const MO = Object.fromEntries(MOTIFS.map(m => [m.key, m]));
  // first rule whose word appears in the dish name wins (puddings first, so "citrus cake" is not a lemon)
  const RULES = [
    ['flower-yellow-sprig', 'cake cakes sponge dessert pudding tart tarts trifle cupcake cupcakes biscuit biscuits cookies'],
    ['fruit-strawberry', 'strawberry strawberries berries pavlova eton mess cream scones'],
    ['fruit-blackberries', 'blackberry blackberries crumble cobbler jam'],
    ['fruit-pear-green', 'pear pears cheese cheeses cheeseboard pie'],
    ['vignette-lemon-blossom', 'lemon lemons citrus potato potatoes fish salmon prawns lemonade'],
    ['ob-olive', 'olive olives chicken roast herb herbs herbed bread focaccia lamb antipasti tapenade pasta'],
    ['leaf-eucalyptus', 'salad salads greens slaw vegetables veg leaves beans rice grains'],
    ['poppy-peach-head', 'drinks punch cocktail cocktails wine fizz spritz juice'],
  ];
  const FALLBACK = ['vignette-olive-wreath', 'leaf-eucalyptus', 'garland-laurel-swag'];
  function autoMotif(name, i) {
    const w = ' ' + String(name || '').toLowerCase().replace(/[^a-z\u00C0-\u024F ]+/g, ' ') + ' ';
    if (!w.trim()) return FALLBACK[i % FALLBACK.length];
    for (const [k, words] of RULES) if (words.split(' ').some(x => w.includes(' ' + x + ' '))) return k;
    return FALLBACK[i % FALLBACK.length];
  }
  const motifOf = (d, i) => d.motif === 'none' ? null : (d.motif && MO[d.motif] ? d.motif : autoMotif(d.name, i));
  const imgs = {};
  function img(key, onload) {
    if (!imgs[key]) {
      const im = new Image(); im.decoding = 'async';
      im.onload = () => { if (im.naturalWidth) MO[key].aspect = im.naturalWidth / im.naturalHeight; schedule(); };
      im.onerror = () => { MO[key].failed = true; schedule(); };
      im.src = ART + MO[key].file; imgs[key] = im;
    }
    return imgs[key];
  }
  const imgUrl = key => (MO[key] && !MO[key].failed) ? ART + MO[key].file : null;
  const allLoaded = keys => Promise.all(keys.map(k => new Promise(r => { const im = img(k); if (im.complete) r(); else { im.addEventListener('load', r, { once: true }); im.addEventListener('error', r, { once: true }); } })));

  /* ---------- saved state ---------- */
  const uid = () => Math.random().toString(36).slice(2, 10);
  let st = load();
  function load() {
    let s = null;
    try { s = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { }
    if (!s || typeof s !== 'object') s = {};
    s.v = 1; s.step = Number.isInteger(s.step) && s.step >= 1 && s.step <= 6 ? s.step : 0;
    s.checks = s.checks && typeof s.checks === 'object' ? s.checks : {};
    s.sets = Array.isArray(s.sets) ? s.sets.filter(x => x && Array.isArray(x.dishes)).map(fixSet) : [];
    if (!s.sets.find(x => x.id === s.current)) s.current = s.sets[0] ? s.sets[0].id : null;
    if (s.fmt !== 'A4' && s.fmt !== 'US_Letter') s.fmt = /^en-(US|CA)|^es-(MX|US)|^fr-CA/.test(navigator.language || '') ? 'US_Letter' : 'A4';
    return s;
  }
  function fixSet(x) {
    return {
      id: String(x.id || uid()), title: S.clean(x.title, 40) || 'My table', updated: x.updated || Date.now(),
      look: { lettering: S.LETTERING[x.look && x.look.lettering] ? x.look.lettering : 'italic', ink: S.INKS[x.look && x.look.ink] ? x.look.ink : 'cobalt' },
      dishes: x.dishes.slice(0, 30).map(d => ({ id: String(d.id || uid()), name: S.clean(d.name, 60), note: S.clean(d.note, 80), quantity: S.validQuantity(d.quantity) || 1, motif: d.motif === 'none' || MO[d.motif] ? d.motif : null })),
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

  /* ---------- drawing ---------- */
  const look = set => ({ lettering: set ? set.look.lettering : 'italic', ink: S.INKS[set ? set.look.ink : 'cobalt'].hex });
  function layoutFor(d, i, lk) {
    const m = motifOf(d, i);
    if (m) img(m);
    return S.layoutFace(d, { lettering: lk.lettering, motif: m, motifAspect: m && !MO[m].failed ? MO[m].aspect : 0 }, measure, G);
  }
  const el = S.el;
  function svgRoot(vb, label) {
    const s = el('svg', { viewBox: vb.join(' '), role: 'img', 'aria-label': label, xmlns: S.NS });
    return s;
  }
  const txt = (parent, x, y, text, size, attrs = {}) => { const t = el('text', Object.assign({ x, y, 'font-size': size, fill: 'rgba(24,61,164,.78)', 'font-family': 'Inter, system-ui, sans-serif' }, attrs), parent); t.textContent = text; return t; };
  const PAPER = '#FFFBF2';

  // the flat strip, artwork side up; o: { dish, i, lk, front, back, guides, labels, measures, highlight }
  function flatSVG(o) {
    const lab = o.labels !== false;
    const vb = lab ? [-34, -14, 196, 240] : [-4, -4, 108, 218];
    const name = o.dish && S.clean(o.dish.name, 60);
    const s = svgRoot(vb, `The flat strip, 100 by 210 millimetres.${o.front && name ? ` The first face reads ${name}, upside down on purpose.` : ''}${o.back && name ? ` The second face reads ${name}, upright.` : ''}`);
    el('rect', { x: 1.2, y: 2, width: 100, height: 210, fill: 'rgba(60,40,10,.12)', rx: .6 }, s);
    el('rect', { x: 0, y: 0, width: 100, height: 210, fill: PAPER, stroke: 'rgba(60,50,30,.35)', 'stroke-width': .35 }, s);
    if (o.highlight) { const r = G.faces[o.highlight].rect; el('rect', { x: r.x, y: r.y, width: r.w, height: r.h, fill: 'rgba(245,211,107,.28)' }, s); }
    if (o.dish && (o.front || o.back)) {
      const L = layoutFor(o.dish, o.i || 0, o.lk);
      ['front', 'back'].forEach(id => {
        if (!o[id] || !L.ok) return;
        const g = el('g', { transform: S.faceTransform(G.faces[id]).svg }, s);
        S.faceSVG(g, L, o.lk.ink, imgUrl);
      });
    }
    if (o.guides !== false) {
      G.scores.forEach(y => el('line', { x1: 0, y1: y, x2: 100, y2: y, stroke: 'rgba(60,50,30,.55)', 'stroke-width': .35, 'stroke-dasharray': '1.4 1.2' }, s));
      if (o.safe) ['front', 'back'].forEach(id => { const f = G.faces[id], m = S.faceTransform(f).map, a = m(f.safe.x, f.safe.y), b = m(f.safe.x + f.safe.w, f.safe.y + f.safe.h); el('rect', { x: Math.min(a[0], b[0]), y: Math.min(a[1], b[1]), width: f.safe.w, height: f.safe.h, fill: 'none', stroke: 'rgba(66,105,181,.45)', 'stroke-width': .3, 'stroke-dasharray': '.8 1' }, s); });
      if (o.flapTape) el('rect', { x: 14, y: 193, width: 72, height: 14, rx: 1, fill: 'rgba(232,137,121,.22)', stroke: 'rgba(232,137,121,.7)', 'stroke-width': .3 }, s);
    }
    if (lab) {
      const R = 105;
      const rows = [['Front', 37.5, 'prints upside down'], ['Back', 112.5, ''], ['Base', 170, '40 mm'], ['Flap', 200, o.flapTape ? 'tape this side' : '20 mm']];
      rows.forEach(([a, y, b]) => { txt(s, R, y, a, 6, { 'font-weight': 600 }); if (b) txt(s, R, y + 6.5, b, 5); });
      if (o.measures !== false) {
        txt(s, -3, 4, 'End A', 5, { 'text-anchor': 'end' });
        [0, ...G.scores, 210].forEach(y => { el('line', { x1: -8, y1: y, x2: -2, y2: y, stroke: 'rgba(24,61,164,.6)', 'stroke-width': .35 }, s); if (y) txt(s, -10, y + 1.8, y + ' mm', 5, { 'text-anchor': 'end' }); });
        el('line', { x1: -5, y1: 0, x2: -5, y2: 210, stroke: 'rgba(24,61,164,.35)', 'stroke-width': .3 }, s);
        if (o.width) { el('line', { x1: 0, y1: -6, x2: 100, y2: -6, stroke: 'rgba(24,61,164,.6)', 'stroke-width': .35 }, s); txt(s, 50, -8.5, '100 mm', 5, { 'text-anchor': 'middle' }); }
      }
      if (o.ridgeArrows) {
        // both tops point at the ridge
        [[96, 50, 1, o.front], [96, 100, -1, o.back]].forEach(([x, y, dir, on]) => { if (!on) return; const p = `M${x} ${y} l0 ${dir * 18} m-2.2 ${-dir * 3} l2.2 ${dir * 3} l2.2 ${-dir * 3}`; el('path', { d: p, stroke: '#E88979', 'stroke-width': 1, fill: 'none', 'stroke-linecap': 'round', opacity: .9 }, s); });
        txt(s, R, 75 + 2, 'Ridge', 6, { 'font-weight': 600, fill: '#B5533F' });
      }
    }
    return s;
  }

  // the real prism, cabinet view; side: 'front' | 'back' (the faces carry the same words; turning shows the other)
  function prismSVG(o) {
    const pv = S.prismView(G), [x0, y0, x1, y1] = pv.box, pad = 4;
    const s = o.into || svgRoot([x0 - pad, y0 - pad - (o.label ? 8 : 0), x1 - x0 + 2 * pad, y1 - y0 + 2 * pad + (o.label ? 8 : 0)], o.aria || 'The folded sign standing on the table');
    const g = el('g', { transform: o.at ? `translate(${o.at[0]} ${o.at[1]})` : null }, s);
    const pts = a => a.map(p => p.join(',')).join(' ');
    el('polygon', { points: pts(pv.shadow), fill: 'rgba(60,40,10,.10)' }, g);
    el('polygon', { points: pts(pv.end), fill: '#EFE5D2', stroke: 'rgba(60,50,30,.35)', 'stroke-width': .35, 'stroke-linejoin': 'round' }, g);
    el('polygon', { points: pts(pv.front), fill: PAPER, stroke: 'rgba(60,50,30,.35)', 'stroke-width': .35, 'stroke-linejoin': 'round' }, g);
    if (o.dish) {
      const L = layoutFor(o.dish, o.i || 0, o.lk);
      if (L.ok) S.faceSVG(el('g', { transform: `matrix(${pv.face.map(n => n.toFixed(5)).join(' ')})` }, g), L, o.lk.ink, imgUrl);
    }
    el('line', { x1: pv.ridge[0][0], y1: pv.ridge[0][1], x2: pv.ridge[1][0], y2: pv.ridge[1][1], stroke: 'rgba(60,50,30,.4)', 'stroke-width': .35 }, g);
    if (o.label) txt(g, 50, y0 - 4, o.label, 4.6, { 'text-anchor': 'middle', 'font-weight': 500 });
    return s;
  }

  // end-on: the triangle with its real measurements, the flap hidden inside the first face
  function endSVG() {
    const P = G.prism, h = P.height, s = svgRoot([-30, -h - 12, P.base + 60, h + 26], `End-on: a triangle with a ${P.base} millimetre base, two ${P.side} millimetre sides and about ${h.toFixed(1)} millimetres tall. The flap is hidden inside.`);
    el('polygon', { points: `0,0 ${P.base},0 ${P.base / 2},${-h}`, fill: '#EFE5D2', stroke: 'rgba(60,50,30,.55)', 'stroke-width': .6, 'stroke-linejoin': 'round' }, s);
    // flap: 20 mm up the inside of the front face from its bottom edge
    const ux = (P.base / 2) / P.side, uy = -h / P.side, fx = P.flap * ux, fy = P.flap * uy;
    el('line', { x1: 1.6, y1: -.9, x2: fx + 1.6, y2: fy - .1, stroke: '#E88979', 'stroke-width': 1.1, 'stroke-linecap': 'round' }, s);
    txt(s, P.base / 2, 7, `${P.base} mm base`, 4.4, { 'text-anchor': 'middle' });
    txt(s, -2, -h / 2, `${P.side} mm`, 4.4, { 'text-anchor': 'end' });
    txt(s, P.base + 3, -h / 2, `${h.toFixed(1)} mm tall`, 4.4);
    txt(s, fx + 4, fy + 4, 'flap inside', 3.8, { fill: '#B5533F' });
    return s;
  }

  // one face, seen head-on once the sign stands (slightly foreshortened by the slope)
  function faceSVG(o) {
    const k = G.prism.height / G.prism.side, name = S.clean(o.dish.name, 60);
    const s = svgRoot([-6, -14, 112, 75 * k + 26], `${o.side === 'front' ? 'Front' : 'Back'} of the standing sign${name ? ', reading ' + name : ''}, upright`);
    txt(s, 50, -6, o.side === 'front' ? 'Front, as guests see it' : 'Back, from the other side', 4.6, { 'text-anchor': 'middle', 'font-weight': 500 });
    el('rect', { x: -4, y: 75 * k - 1, width: 108, height: 5, rx: 2.5, fill: 'rgba(60,40,10,.10)' }, s);
    el('rect', { x: 0, y: 0, width: 100, height: 75 * k, fill: PAPER, stroke: 'rgba(60,50,30,.35)', 'stroke-width': .35 }, s);
    const L = layoutFor(o.dish, o.i || 0, o.lk);
    if (L.ok) S.faceSVG(el('g', { transform: `scale(1 ${k.toFixed(5)})` }, s), L, o.lk.ink, imgUrl);
    return s;
  }

  // several signs standing in a row
  function tableSVG(dishes, lk, aria) {
    const pv = S.prismView(G), [x0, y0, x1, y1] = pv.box, w = x1 - x0 + 8, n = dishes.length;
    const s = svgRoot([x0 - 4, y0 - 6, w * n, y1 - y0 + 12], aria);
    dishes.forEach((d, i) => prismSVG({ into: s, at: [i * w, (i % 2) * 6 - 3], dish: d, i, lk }));
    return s;
  }

  /* ---------- views ---------- */
  const views = ['loading', 'oops', 'detail', 'step', 'make', 'done'];
  function show(v) { views.forEach(n => $('v-' + n).classList.toggle('on', n === v)); }
  function clear(n) { const e = $(n); while (e.firstChild) e.removeChild(e.firstChild); return e; }
  function h(tag, attrs, ...kids) {
    const e = document.createElement(tag);
    for (const k in attrs || {}) { const v = attrs[k]; if (v == null || v === false) continue; if (k === 'on') for (const ev in v) e.addEventListener(ev, v[ev]); else if (k === 'text') e.textContent = v; else e.setAttribute(k, v === true ? '' : v); }
    kids.flat().forEach(c => c != null && e.append(c.nodeType ? c : document.createTextNode(c)));
    return e;
  }
  const demoDishes = () => C.demoMenu.map(d => ({ name: d.name, note: d.note, quantity: d.quantity }));
  function dock(...btns) { const d = clear('dock'); if (!btns.length) { d.hidden = true; return; } btns.forEach(b => d.append(b)); d.hidden = false; }
  const focusHead = id => { const e = $(id); if (e) { e.setAttribute('tabindex', '-1'); e.focus({ preventScroll: true }); } };

  function renderDetail() {
    const v = clear('v-detail'), lk = look(null), demo = demoDishes()[0];
    const started = st.step > 0 && !st.done;
    const startBtn = () => h('a', { class: 'go', href: '#step-' + (started ? st.step : 1), on: { click: () => track('class_start', { id: C.id }) } }, started ? `Carry on from step ${st.step}` : C.actions.start);
    const blankBtn = h('button', { class: 'link', type: 'button', on: { click: () => openPrint('blank') } }, C.actions.blank);
    const plate = h('div', { class: 'plate' });
    plate.append(prismSVG({ dish: demo, i: 0, lk, aria: `A draft drawing of the finished sign reading ${demo.name}, standing on the table` }));
    plate.append(h('p', { class: 'cap' }, 'Draft template preview. The photograph of the real sign comes once it is made.'));
    v.append(
      h('div', { class: 'hero' },
        h('div', {},
          h('p', { class: 'kicker' }, `${C.category} · ${C.series}`),
          h('h1', { id: 'd-title' }, C.title),
          h('p', { class: 'promise' }, C.subtitle),
          h('p', { class: 'lede' }, C.description),
          h('ul', { class: 'meta' }, h('li', {}, `About ${C.estimatedMinutesPerSign} minutes a sign`), h('li', {}, 'Six short steps'), h('li', {}, 'Print at home or write by hand')),
          h('div', { class: 'acts detail-acts' }, startBtn(), blankBtn),
          st.done ? h('p', { class: 'resume' }, 'You have finished this class. ', h('a', { href: '#make' }, 'Open your signs')) : null),
        plate),
      h('div', { class: 'section' },
        h('h2', {}, 'What you’ll need'),
        h('p', { class: 'sub' }, C.learningOutcome),
        h('ul', { class: 'mats' }, C.materials.map(m => h('li', {}, h('b', {}, m.name), h('span', {}, m.detail))))),
      h('div', { class: 'section' },
        h('h2', {}, 'The six steps'),
        h('p', { class: 'sub' }, 'Follow along one step at a time, or read them all here.'),
        h('ol', { class: 'steps-list' }, C.steps.map((s, i) => h('li', {}, h('div', {}, h('b', {}, h('a', { href: '#step-' + (i + 1), style: 'color:inherit;text-decoration:none' }, s.title)), h('p', {}, s.instruction), h('p', { class: 'tip' }, s.tip))))),
        C.media && C.media.video ? null : h('p', { class: 'film-note' }, 'The class film is still being made. Everything you need is in the steps above.'))
    );
    dock(startBtn());
  }

  const STATE_FOR = {
    'flat-blank': () => flatSVG({ width: true, guides: false }),
    'flat-guides': () => flatSVG({ width: true }),
    'flat-front-lettered': (d, lk) => flatSVG({ dish: d, lk, front: true, highlight: 'front', ridgeArrows: true }),
    'flat-both-lettered': (d, lk) => flatSVG({ dish: d, lk, front: true, back: true, ridgeArrows: true }),
    'folded': (d, lk) => { const w = h('div', {}); w.append(prismSVG({ dish: d, lk, i: 0 })); const e = endSVG(); e.style.maxWidth = '62%'; e.style.margin = '6px auto 0'; w.append(e); return w; },
    'finished-use': (d, lk) => tableSVG(demoDishes(), lk, 'Three folded signs standing in a row: ' + C.demoMenu.map(x => x.name).join(', ')),
  };
  const STEP_USES = { prepare: [0, 3, 1], score: [1, 2], front: [5], reverse: [5], fold: [2, 4], serve: [] };

  function renderStep(n) {
    const s = C.steps[n - 1], v = clear('v-step'), lk = look(null), demo = demoDishes()[0];
    st.step = Math.max(st.step, n); if (n === 6) st.done = st.done || false; save();
    const back = () => h('a', { class: 'ghost', href: n === 1 ? '#class' : '#step-' + (n - 1) }, 'Back');
    const next = () => n < 6 ? h('a', { class: 'go', href: '#step-' + (n + 1) }, 'Next step') : h('a', { class: 'go', href: '#make', on: { click: () => { st.done = true; save(); track('class_complete', { id: C.id }); } } }, C.actions.create);
    const proof = h('div', { class: 'proof' });
    const pic = STATE_FOR[s.previewState](demo, lk); proof.append(pic);
    proof.append(h('p', { class: 'cap' }, n >= 3 && n <= 5 ? `Shown with the demo dish, ${demo.name}.` : n === 6 ? 'The demo menu, set out.' : 'Actual proportions, 100 × 210 mm.'));
    const box = h('input', { type: 'checkbox', checked: !!st.checks[s.id], on: { change: e => { st.checks[s.id] = e.target.checked; save(); } } });
    const uses = (STEP_USES[s.id] || []).map(i => C.materials[i] && C.materials[i].name).filter(Boolean);
    v.append(h('div', { class: 'lesson' },
      h('div', {},
        h('p', { class: 'count' }, h('span', {}, `Step ${n} of 6`), h('span', { class: 'bar', role: 'progressbar', 'aria-label': 'Class progress', 'aria-valuemin': 1, 'aria-valuemax': 6, 'aria-valuenow': n }, h('i', { style: `width:${n / 6 * 100}%` }))),
        h('h1', { id: 'step-title' }, s.title),
        h('p', { class: 'do' }, s.instruction),
        h('p', { class: 'tipbox' }, s.tip),
        uses.length ? h('ul', { class: 'uses', 'aria-label': 'You will use' }, uses.map(u => h('li', {}, u))) : null,
        h('label', { class: 'check' }, box, h('span', {}, s.check)),
        h('div', { class: 'nav' }, back(), next())),
      proof));
    dock(back(), next());
    focusHead('step-title');
  }

  /* ---------- make my signs ---------- */
  let sel = 0, mode = matchMedia('(max-width: 900px)').matches ? 'folded' : 'flat', turned = false, guides = true;
  const badQty = new Set();
  function renderMake() {
    if (!cur()) newSet();
    const set = cur(); sel = Math.min(sel, set.dishes.length - 1);
    const v = clear('v-make');
    v.append(
      h('div', { class: 'make-head' },
        h('div', {}, h('a', { class: 'back', href: '#class' }, '← The class'), h('h1', { id: 'm-title' }, C.actions.create))),
      h('div', { class: 'work' },
        h('div', { class: 'stage', id: 'stage' },
          h('div', { class: 'seg', role: 'group', 'aria-label': 'Preview' }, ['flat', 'front', 'back', 'folded'].map(m => h('button', { type: 'button', 'aria-pressed': String(mode === m), on: { click: () => { mode = m; renderStage(); } } }, m[0].toUpperCase() + m.slice(1)))),
          h('div', { class: 'viewer', id: 'viewer' }),
          h('div', { class: 'stage-foot', id: 'stage-foot' })),
        h('div', { class: 'panel', id: 'panel' })));
    renderPanel(); renderStage();
    const go = () => h('button', { class: 'go', type: 'button', on: { click: () => openPrint('set') } }, C.actions.print);
    dock(go());
  }

  function renderStage() {
    const set = cur(), d = set.dishes[sel] || set.dishes[0], lk = look(set);
    document.querySelectorAll('#stage .seg button').forEach(b => b.setAttribute('aria-pressed', String(b.textContent.toLowerCase() === mode)));
    const vw = clear('viewer');
    if (mode === 'flat') vw.append(flatSVG({ dish: d, i: sel, lk, front: true, back: true, guides, safe: guides, flapTape: guides, labels: true, measures: guides }));
    else if (mode === 'front' || mode === 'back') vw.append(faceSVG({ dish: d, i: sel, lk, side: mode }));
    else vw.append(prismSVG({ dish: d, i: sel, lk, label: turned ? 'Turned around: the back' : 'Standing: the front', aria: `The folded sign standing on the table${d.name ? ', reading ' + S.clean(d.name, 60) : ''}, ${turned ? 'seen from the back' : 'seen from the front'}` }));
    // on phones, a small live picture of the front sits right under the fields being typed in
    document.querySelectorAll('#panel .mini').forEach(m => m.replaceChildren());
    const mini = $('mini-' + d.id);
    if (mini && matchMedia('(max-width: 900px)').matches) mini.append(faceSVG({ dish: d, i: sel, lk, side: 'front' }));
    const foot = clear('stage-foot');
    foot.append(h('span', {}, set.dishes.length > 1 ? `Sign ${sel + 1} of ${set.dishes.length}: ${S.clean(d.name, 60) || 'blank, for handwriting'}` : (S.clean(d.name, 60) ? '' : 'Blank, for handwriting')));
    if (mode === 'flat') foot.append(h('label', { class: 'toggle' }, h('input', { type: 'checkbox', checked: guides, on: { change: e => { guides = e.target.checked; renderStage(); } } }), 'Show folds and guides'));
    if (mode === 'folded') foot.append(h('button', { class: 'ghost', type: 'button', on: { click: () => { turned = !turned; renderStage(); } } }, 'Turn it around'));
  }

  function checkDish(i) {
    const set = cur(), d = set.dishes[i], L = layoutFor(d, i, look(set)), p = $('err-' + d.id);
    const msg = badQty.has(d.id) ? 'Choose a whole number of copies from 1 to 20.' : !L.ok ? (L.overflow === 'name' ? 'This name is too long to fit, even at the smallest size. Shorten it, or move some words into the serving note.' : 'This serving note is too long to fit. Shorten it a little.') : '';
    if (p) { p.textContent = msg; p.hidden = !msg; }
    return msg;
  }
  function issues() { const set = cur(); return set.dishes.map((d, i) => ({ d, i, msg: checkDish(i) })).filter(x => x.msg); }
  function touch() { const set = cur(); set.updated = Date.now(); save(); renderSummary(); }

  function renderPanel(focusSel) {
    const set = cur(), p = clear('panel'), lk = set.look;
    const list = h('ol', { class: 'dishes', 'aria-label': 'Your signs' });
    set.dishes.forEach((d, i) => {
      const m = motifOf(d, i);
      const nameIn = h('input', { type: 'text', class: 'name', value: d.name, maxlength: 60, 'aria-label': `Dish name, sign ${i + 1}`, placeholder: 'Dish name', 'data-k': 'name', on: { input: e => { d.name = e.target.value; refreshPic(i); afterEdit(i); }, focus: () => select(i) } });
      const noteIn = h('input', { type: 'text', value: d.note, maxlength: 80, 'aria-label': `Serving note, sign ${i + 1}`, placeholder: 'Serving note (optional)', 'data-k': 'note', on: { input: e => { d.note = e.target.value; afterEdit(i); }, focus: () => select(i) } });
      const qIn = h('input', { type: 'text', inputmode: 'numeric', value: String(d.quantity), 'aria-label': `Copies of sign ${i + 1}`, on: { input: e => setQty(i, e.target.value), focus: () => select(i) } });
      const step = by => () => { const n = (S.validQuantity(qIn.value) || d.quantity) + by; if (n >= 1 && n <= 20) { qIn.value = n; setQty(i, String(n)); } else { badQty.delete(d.id); checkDish(i); } };
      const li = h('li', { class: 'dish' + (i === sel ? ' sel' : ''), 'data-i': i },
        h('button', { class: 'pic', type: 'button', 'aria-label': `Painting: ${m ? MO[m].label : 'none'}. Change it`, on: { click: () => openMotif(i) } }, m ? h('img', { src: ART + MO[m].file, alt: '' }) : h('span', { class: 'none' }, 'No painting')),
        nameIn, noteIn,
        h('div', { class: 'mini', id: 'mini-' + d.id, 'aria-hidden': 'true' }),
        h('div', { class: 'row' },
          h('span', { class: 'qty', role: 'group', 'aria-label': 'Copies' }, h('button', { type: 'button', 'aria-label': 'One fewer copy', on: { click: step(-1) } }, '−'), qIn, h('button', { type: 'button', 'aria-label': 'One more copy', on: { click: step(1) } }, '+')),
          h('span', { class: 'hint', style: 'margin:0' }, d.quantity === 1 ? 'copy' : 'copies'),
          h('span', { class: 'tools' },
            h('button', { type: 'button', 'aria-label': `Move sign ${i + 1} up`, disabled: i === 0, on: { click: () => move(i, -1) } }, '↑'),
            h('button', { type: 'button', 'aria-label': `Move sign ${i + 1} down`, disabled: i === set.dishes.length - 1, on: { click: () => move(i, 1) } }, '↓'),
            h('button', { type: 'button', 'aria-label': `Duplicate sign ${i + 1}`, disabled: set.dishes.length >= 30, on: { click: () => dup(i) } }, 'Duplicate'),
            h('button', { type: 'button', 'aria-label': `Remove sign ${i + 1}`, on: { click: () => remove(i) } }, 'Remove'))),
        h('p', { class: 'err', id: 'err-' + d.id, role: 'alert', hidden: true }));
      list.append(li);
    });
    const allBlank = set.dishes.every(d => !d.name && !d.note);
    p.append(
      h('div', {}, h('label', { class: 'lbl', for: 'set-title' }, 'This table'), h('input', { type: 'text', id: 'set-title', value: set.title, maxlength: 40, on: { input: e => { set.title = S.clean(e.target.value, 40) || 'My table'; touch(); renderSets(); } } })),
      h('fieldset', {}, h('legend', {}, 'Your dishes'),
        list,
        h('p', { class: 'hint' }, 'One name prints on both faces. Leave a name blank to write it by hand.'),
        h('div', { class: 'adds', style: 'margin-top:10px' },
          h('button', { class: 'add', type: 'button', disabled: set.dishes.length >= 30, on: { click: add } }, '+ Add a dish'),
          h('button', { class: 'link', type: 'button', on: { click: useDemo } }, allBlank ? 'Use the demo menu' : 'Add the demo menu'))),
      h('fieldset', {}, h('legend', {}, 'Lettering'),
        h('div', { class: 'pills' }, Object.entries(S.LETTERING).map(([k, f]) => h('button', { type: 'button', class: 'f-' + k, 'aria-pressed': String(lk.lettering === k), on: { click: () => { set.look.lettering = k; touch(); renderPanel(); renderStage(); } } }, f.label)))),
      h('fieldset', {}, h('legend', {}, 'Ink'),
        h('div', { class: 'pills' }, Object.entries(S.INKS).map(([k, c]) => h('button', { type: 'button', 'aria-pressed': String(lk.ink === k), on: { click: () => { set.look.ink = k; touch(); renderPanel(); renderStage(); } } }, h('span', { class: 'swatch', style: `background:${c.hex}` }), c.label)))),
      h('div', { class: 'dockgo' }, h('p', { class: 'summary', id: 'summary' }), h('button', { class: 'go make-go', type: 'button', on: { click: () => openPrint('set') } }, C.actions.print)),
      h('div', { id: 'sets' }));
    set.dishes.forEach((d, i) => checkDish(i));
    renderSummary(); renderSets();
    if (focusSel) { const e = list.querySelector(`li[data-i="${focusSel[0]}"] ${focusSel[1]}`); if (e) e.focus(); }
  }
  function refreshPic(i) {
    const d = cur().dishes[i]; if (d.motif) return;
    const li = document.querySelector(`#panel li[data-i="${i}"] .pic`), m = motifOf(d, i);
    if (li) { li.replaceChildren(m ? h('img', { src: ART + MO[m].file, alt: '' }) : h('span', { class: 'none' }, 'No painting')); li.setAttribute('aria-label', `Painting: ${m ? MO[m].label : 'none'}. Change it`); }
  }
  function select(i) {
    if (sel === i) return; sel = i;
    document.querySelectorAll('#panel .dish').forEach(li => li.classList.toggle('sel', Number(li.dataset.i) === i));
    renderStage();
  }
  let stageT = 0;
  function afterEdit(i) { const d = cur().dishes[i]; d.name = d.name.slice(0, 60); d.note = d.note.slice(0, 80); sel = i; checkDish(i); touch(); clearTimeout(stageT); stageT = setTimeout(renderStage, 60); }
  function setQty(i, raw) {
    const d = cur().dishes[i], q = S.validQuantity(raw);
    if (q) { d.quantity = q; badQty.delete(d.id); } else badQty.add(d.id);
    const lab = document.querySelector(`#panel li[data-i="${i}"] .row .hint`); if (lab) lab.textContent = d.quantity === 1 ? 'copy' : 'copies';
    checkDish(i); touch();
  }
  function add() { const set = cur(); if (set.dishes.length >= 30) return; set.dishes.push({ id: uid(), name: '', note: '', quantity: 1, motif: null }); sel = set.dishes.length - 1; touch(); renderPanel([sel, 'input.name']); renderStage(); }
  function dup(i) { const set = cur(); if (set.dishes.length >= 30) return; set.dishes.splice(i + 1, 0, Object.assign({}, set.dishes[i], { id: uid() })); sel = i + 1; touch(); renderPanel([sel, 'input.name']); renderStage(); }
  function remove(i) {
    const set = cur(), gone = set.dishes.splice(i, 1)[0]; badQty.delete(gone.id);
    if (!set.dishes.length) set.dishes.push({ id: uid(), name: '', note: '', quantity: 1, motif: null });
    sel = Math.min(i, set.dishes.length - 1); touch(); renderPanel([sel, 'input.name']); renderStage();
  }
  function move(i, by) { const set = cur(), j = i + by; if (j < 0 || j >= set.dishes.length) return; const [d] = set.dishes.splice(i, 1); set.dishes.splice(j, 0, d); sel = j; touch(); renderPanel([j, `.tools button:nth-child(${by < 0 ? 1 : 2})`]); renderStage(); }
  function useDemo() {
    const set = cur(), demo = demoDishes().map(d => Object.assign({ id: uid(), motif: null }, d));
    if (set.dishes.every(d => !d.name && !d.note)) set.dishes = demo; else set.dishes.push(...demo.slice(0, 30 - set.dishes.length));
    sel = 0; touch(); renderPanel(); renderStage(); track('class_demo_menu');
  }
  function renderSummary() {
    const set = cur(), e = $('summary'); if (!e) return;
    const signs = set.dishes.reduce((n, d) => n + d.quantity, 0), n = set.dishes.length;
    e.textContent = `${n} ${n === 1 ? 'dish' : 'dishes'} · ${signs} ${signs === 1 ? 'sign' : 'signs'}, one on each page`;
  }
  function renderSets() {
    const box = clear('sets'), others = st.sets.filter(x => x.id !== st.current);
    box.append(h('p', { class: 'lbl', style: 'margin-bottom:6px' }, 'Saved in this browser'));
    if (others.length) box.append(h('ul', { class: 'sets' }, others.slice(0, 8).map(x => h('li', {}, h('span', {}, h('b', {}, x.title), ` · ${x.dishes.length} ${x.dishes.length === 1 ? 'dish' : 'dishes'}`), h('span', {}, h('button', { class: 'link', type: 'button', on: { click: () => { st.current = x.id; sel = 0; save(); renderMake(); } } }, 'Open'), h('button', { class: 'link', type: 'button', 'aria-label': `Delete ${x.title}`, on: { click: () => { if (confirmDelete(x)) { st.sets = st.sets.filter(y => y.id !== x.id); save(); renderSets(); } } } }, 'Delete'))))));
    else box.append(h('p', { class: 'hint', style: 'margin:0 0 6px' }, 'Your signs save here as you type.'));
    box.append(h('div', { class: 'adds' },
      h('button', { class: 'link', type: 'button', on: { click: () => { const c = cur(); newSet(c.dishes.map(d => Object.assign({}, d, { id: uid() }))); cur().title = (c.title + ' (copy)').slice(0, 40); cur().look = Object.assign({}, c.look); save(); renderMake(); } } }, 'Save a copy'),
      h('button', { class: 'link', type: 'button', on: { click: () => { newSet(null, 'New table'); sel = 0; renderMake(); } } }, 'Start a new table')));
  }
  let pendingDelete = null;
  function confirmDelete(x) { if (pendingDelete === x.id) { pendingDelete = null; return true; } pendingDelete = x.id; const b = [...document.querySelectorAll('#sets button')].find(e => e.getAttribute('aria-label') === `Delete ${x.title}`); if (b) { b.textContent = 'Tap again to delete'; setTimeout(() => { if (b.isConnected) b.textContent = 'Delete'; pendingDelete = null; }, 3500); } return false; }

  /* ---------- painting picker ---------- */
  let motifFor = 0;
  function openMotif(i) {
    motifFor = i; const d = cur().dishes[i], now = d.motif === 'none' ? 'none' : motifOf(d, i), box = clear('motifs');
    const pick = k => () => { d.motif = k; touch(); $('dlg-motif').close(); renderPanel([i, '.pic']); renderStage(); };
    MOTIFS.forEach(m => box.append(h('button', { type: 'button', 'aria-pressed': String(now === m.key), on: { click: pick(m.key) } }, h('img', { src: ART + 'thumbs/' + m.key + '.webp', alt: '', on: { error: e => { e.target.src = ART + m.file; } } }), m.label)));
    box.append(h('button', { type: 'button', 'aria-pressed': String(now === 'none'), on: { click: pick('none') } }, h('span', { class: 'blank' }, 'Words only'), 'None'));
    $('dlg-motif').showModal();
  }

  /* ---------- print ---------- */
  let printMode = 'set';
  function openPrint(m) {
    printMode = m;
    const dlg = $('dlg-print'), blocked = clear('pr-blocked');
    $('pr-title').textContent = m === 'blank' ? 'Blank template' : 'Print-ready PDF';
    $('pr-blank').hidden = m === 'blank'; $('pr-status').textContent = '';
    document.querySelectorAll('#dlg-print [data-fmt]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.fmt === st.fmt)));
    let can = true;
    if (m === 'set') {
      const set = cur(), list = issues(), pages = S.pagesFor(set.dishes).length;
      $('pr-summary').textContent = `${set.dishes.length} ${set.dishes.length === 1 ? 'dish' : 'dishes'}, ${pages} ${pages === 1 ? 'page' : 'pages'}: each page is one sign at actual size, 100 × 210 mm.`;
      if (list.length) {
        can = false;
        blocked.append(h('div', { class: 'blocked', role: 'alert' }, 'Some signs need a change before they can print:',
          h('ul', {}, list.map(x => h('li', {}, `${S.clean(x.d.name, 60) || 'Sign ' + (x.i + 1)}: ${x.msg} `, h('button', { class: 'link', type: 'button', on: { click: () => { dlg.close(); sel = x.i; renderPanel([x.i, 'input.name']); renderStage(); } } }, 'Edit'))))));
      }
    } else $('pr-summary').textContent = 'One page with an empty sign, ready to letter by hand. Works without the editor.';
    $('pr-go').textContent = m === 'blank' ? 'Download blank template' : 'Download PDF';
    $('pr-go').setAttribute('aria-disabled', String(!can));
    dlg.showModal();
  }
  async function makePdf(kind) {
    const status = $('pr-status');
    if ($('pr-go').getAttribute('aria-disabled') === 'true' && kind === 'set') { status.textContent = 'Change the signs marked above first.'; return; }
    status.textContent = 'Making your PDF…';
    try {
      await window.loadJsPDF();
      await fontsReady();
      const set = kind === 'set' ? cur() : null, lk = look(set);
      const dishes = set ? set.dishes : [{ name: '', note: '', quantity: 1, motif: 'none' }];
      const pages = S.pagesFor(dishes);
      await allLoaded([...new Set(dishes.map((d, i) => motifOf(d, i)).filter(Boolean))]);
      const layouts = dishes.map((d, i) => layoutFor(d, i, lk));
      if (layouts.some(L => !L.ok)) { status.textContent = 'A sign no longer fits. Close this and check the marked signs.'; return; }
      const render = (pg, turn) => {
        const i = Number(pg.key.slice(1)); if (!layouts[i].items.length) return null; const c = document.createElement('canvas'); c.width = 100 * S.PX; c.height = 75 * S.PX;
        S.drawFaceCanvas(c.getContext('2d'), layouts[i], lk.ink, S.PX, imgs, turn);
        return c.toDataURL('image/png');
      };
      const doc = S.buildPdf(window.jspdf.jsPDF, G, pages, st.fmt, render);
      const fname = `Letterstage-${kind === 'set' ? (S.clean(set.title, 40).replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '-') || 'signs') : 'blank-sign'}-${st.fmt === 'A4' ? 'A4' : 'Letter'}.pdf`;
      doc.save(fname);
      track('class_pdf', { kind, fmt: st.fmt, pages: pages.length });
      status.textContent = `Saved ${fname}, ${pages.length} ${pages.length === 1 ? 'page' : 'pages'}.`;
      if (kind === 'set') setTimeout(() => { if (!$('dlg-print').open) return; $('dlg-print').close(); location.hash = '#done'; }, 900);
    } catch (e) {
      status.textContent = 'The PDF couldn’t be made just now. Check your connection and try again.';
    }
  }

  function renderDone() {
    const v = clear('v-done'), set = cur(), lk = look(set);
    const named = set ? set.dishes.filter(d => d.name).slice(0, 3) : [];
    const ds = named.length ? named : demoDishes();
    v.append(h('div', { class: 'done' },
      tableSVG(ds, lk, 'Your signs standing in a row: ' + ds.map(d => d.name).join(', ')),
      h('h1', { id: 'done-title' }, C.actions.complete),
      h('p', {}, 'Cut, score and fold each page, then set a sign by every dish.'),
      h('div', { class: 'acts' },
        h('a', { class: 'go', href: '#make' }, 'View or print my signs'),
        h('a', { class: 'ghost', href: '#class' }, 'Back to the class'),
        h('a', { class: 'link', href: '../../' }, 'More in the studio'))));
    dock();
    focusHead('done-title');
  }

  /* ---------- routing ---------- */
  let rq = 0;
  function schedule() { cancelAnimationFrame(rq); rq = requestAnimationFrame(() => route(true)); }
  function route(redraw) {
    if (!C) return;
    if (!redraw) document.querySelectorAll('dialog[open]').forEach(d => d.close());
    const hsh = location.hash.replace('#', '');
    const m = /^step-([1-6])$/.exec(hsh);
    if (m) { show('step'); renderStep(Number(m[1])); }
    else if (hsh === 'make') { show('make'); if (redraw && $('viewer')) renderStage(); else renderMake(); }
    else if (hsh === 'done') { show('done'); renderDone(); }
    else { show('detail'); renderDetail(); }
    if (!redraw) window.scrollTo(0, 0);
  }

  let fontsP = null;
  function fontsReady() {
    if (!fontsP) fontsP = !document.fonts ? Promise.resolve() : Promise.race([
      Promise.all([...Object.values(S.LETTERING), S.NOTE_FONT].map(f => document.fonts.load(S.cssFont(f, 24), 'Aa'))).catch(() => { }),
      new Promise(r => setTimeout(r, 6000))]);
    return fontsP;
  }

  async function boot() {
    show('loading');
    try {
      const [c, t] = await Promise.all(['data/class.json', 'data/template.json'].map(u => fetch(u, { cache: 'no-cache' }).then(r => { if (!r.ok) throw new Error(u); return r.json(); })));
      C = S.deepFreeze(c); T = S.deepFreeze(t); G = S.geometry(T);
      if (C.templateId !== T.id || C.steps.length !== 6) throw new Error('class and template do not match');
    } catch (e) { show('oops'); return; }
    measure = S.canvasMeasure();
    await fontsReady();
    measure = S.canvasMeasure(); // fresh widths with the real fonts
    window.addEventListener('hashchange', () => route(false));
    route(false);
  }

  $('retry').addEventListener('click', boot);
  document.querySelectorAll('dialog [data-close]').forEach(b => b.addEventListener('click', () => b.closest('dialog').close()));
  document.querySelectorAll('#dlg-print [data-fmt]').forEach(b => b.addEventListener('click', () => { st.fmt = b.dataset.fmt; save(); document.querySelectorAll('#dlg-print [data-fmt]').forEach(x => x.setAttribute('aria-pressed', String(x === b))); }));
  $('pr-go').addEventListener('click', () => makePdf(printMode));
  $('pr-blank').addEventListener('click', () => makePdf('blank'));
  try { if (/[?&]classes\b/.test(location.search)) localStorage.setItem(DRAFT_FLAG, 'on'); } catch (e) { }
  boot();
})();
