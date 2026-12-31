/* Hobby night maker: pick a night and activities, preview the pages, download one PDF. */
const $ = s => document.querySelector(s);
const h = (tag, attrs = {}, kids = []) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) { if (k === 'text') e.textContent = v; else if (k.startsWith('on')) e[k] = v; else if (v != null && v !== false) e.setAttribute(k, v === true ? '' : v); }
  for (const k of [].concat(kids)) if (k) e.append(k);
  return e;
};
const KEY = 'letterstage.hobby';
const PACKS = [
  ['Calm colouring', ['colour', 'cbn', 'mandala', 'pattern']],
  ['Puzzle pack', ['wordsearch', 'crossword', 'scramble', 'secret', 'maze']],
  ['Party games', ['bingo', 'findwho', 'trivia']],
  ['A bit of everything', ['colour', 'mandala', 'wordsearch', 'crossword', 'maze', 'bingo', 'trivia', 'doodle']],
  ['Just the notes', ['notes', 'doodle']],
];
const DEFAULT = { theme: 'paint', night: '', host: '', date: '', guests: 8, names: '', sheets: ['colour', 'wordsearch', 'crossword', 'bingo'], opt: {}, paper: 'a4', ink: false, answers: true, vary: false, seed: 1, words: '' };
let S = { ...DEFAULT };
try { Object.assign(S, JSON.parse(localStorage.getItem(KEY)) || {}); } catch { }
let firstVisit = true; try { firstVisit = !localStorage.getItem(KEY); } catch { }
if (firstVisit && /^en-(US|CA)|^es-(MX|US)/.test(navigator.language || '')) S.paper = 'letter';
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { } };
const theme = () => HOBBY_THEMES.find(t => t.id === S.theme) || HOBBY_THEMES[0];
const opt = id => (S.opt[id] ||= {});

/* ---------- downloads: the artifact's save capability, or an ordinary download on the site ---------- */
const inClaude = !!(window.claude && typeof window.claude.use === 'function');
const dlReady = inClaude ? window.claude.use('downloads').catch(() => null) : Promise.resolve(null);
async function saveFile(name, blob) {
  if (window.LSInApp?.is()) { LSInApp.sheet('file'); return false; } // Instagram's or Facebook's browser can't save files (js/inapp.js)
  if (inClaude) {
    const DL = await dlReady;
    if (!DL) { note('Downloads are not available in this view.'); return false; }
    try { await DL.save({ filename: name, data: blob }); return true; }
    catch (e) { note(e?.code === 'declined' ? 'Download cancelled.' : e?.code === 'host_unavailable' ? 'Open this page in a browser to save the file.' : 'The file could not be saved here.'); return false; }
  }
  const url = URL.createObjectURL(blob), a = h('a', { href: url, download: name });
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 30000); return true;
}
const note = t => { $('#note').textContent = t; };

/* ---------- controls ---------- */
function renderThemes() {
  const box = $('#themes'); box.innerHTML = '';
  // the Christmas craft night rests from Boxing Day to Halloween (back on 1 November); a night already picked stays listed
  const d = new Date(), xmas = new URLSearchParams(location.search).has('christmas') || d.getMonth() === 10 || (d.getMonth() === 11 && d.getDate() <= 25);
  for (const t of HOBBY_THEMES.filter(t => xmas || t.id !== 'christmas' || t.id === S.theme)) box.append(h('button', { type: 'button', class: 'theme' + (t.id === S.theme ? ' on' : ''), 'aria-pressed': String(t.id === S.theme), onclick: () => {
    S.theme = t.id; if (opt('colour').pics) S.opt.colour.pics = null; if (opt('cbn').pics) S.opt.cbn.pics = null;
    renderThemes(); renderActs(); $('#night').placeholder = t.name; changed();
  } }, [h('span', { class: 'art', style: `background:${t.tint}` }, h('img', { src: paintSrc(t.art[0]), alt: '', loading: 'lazy' })), h('b', { text: t.name }), h('small', { text: t.blurb })]));
}

function seg(boxId, items, get, set) {
  const box = $(boxId); box.innerHTML = '';
  for (const [v, label] of items) box.append(h('button', { type: 'button', class: get() === v ? 'on' : '', 'aria-pressed': String(get() === v), text: label, onclick: () => { set(v); seg(boxId, items, get, set); changed(); } }));
}
function miniSeg(items, get, set) {
  const box = h('div', { class: 'seg' });
  const draw = () => { box.innerHTML = ''; for (const [v, label] of items) box.append(h('button', { type: 'button', class: get() === v ? 'on' : '', text: label, onclick: () => { set(v); draw(); changed(); } })); };
  draw(); return box;
}
function picPicker(id, def, multi = true) {
  const o = opt(id), wrapEl = h('div'), all = Object.keys(window.HOBBY_ART || {});
  let showAll = false;
  const draw = () => {
    wrapEl.innerHTML = '';
    const chosen = o.pics?.length ? o.pics : def;
    const list = showAll ? [...theme().art, ...all.filter(a => !theme().art.includes(a))] : theme().art;
    const grid = h('div', { class: 'pics' });
    for (const a of list) {
      const i = chosen.indexOf(a);
      grid.append(h('button', { type: 'button', class: 'pic' + (i >= 0 ? ' on' : ''), 'data-n': i >= 0 ? i + 1 : '', title: a.replace(/-/g, ' '), 'aria-pressed': String(i >= 0), onclick: () => {
        let next = [...chosen];
        next = i >= 0 ? next.filter(x => x !== a) : multi ? [...next, a] : [a];
        o.pics = next.length ? next : null; draw(); changed();
      } }, h('img', { src: lineSrc(a), alt: a.replace(/-/g, ' '), loading: 'lazy' })));
    }
    wrapEl.append(h('div', { class: 'opt-row', text: multi ? 'Pick the pictures, one page each:' : 'Pick a picture:' }), grid,
      h('button', { type: 'button', class: 'link', text: showAll ? 'Show fewer pictures' : `Show all ${all.length} pictures`, onclick: () => { showAll = !showAll; draw(); } }));
  };
  draw(); return wrapEl;
}
function optsFor(id) {
  const o = opt(id), T = theme(), row = (label, el) => h('div', { class: 'opt-row' }, [label ? h('span', { text: label }) : null, el]);
  const check = (label, k, def = false) => h('label', { class: 'check' }, [h('input', { type: 'checkbox', checked: (o[k] ?? def) || null, onchange: e => { o[k] = e.target.checked; changed(); } }), label]);
  switch (id) {
    case 'colour': return [picPicker('colour', T.art.slice(0, 2)), check('Show the painted picture as a colour guide', 'guide', true)];
    case 'cbn': return [picPicker('cbn', [T.art[0]])];
    case 'mandala': return [row('Detail', miniSeg([['simple', 'Simple'], ['medium', 'Medium'], ['detailed', 'Detailed']], () => o.detail || 'medium', v => o.detail = v)),
      row('How many', miniSeg([[1, '1'], [2, '2'], [3, '3'], [4, '4']], () => o.count || 1, v => o.count = v))];
    case 'pattern': return [row('Motifs', miniSeg([['large', 'Big'], ['medium', 'Medium'], ['small', 'Small']], () => o.size || 'medium', v => o.size = v))];
    case 'wordsearch': return [row('Level', miniSeg([['easy', 'Easy'], ['medium', 'Medium'], ['hard', 'Hard']], () => o.level || 'medium', v => o.level = v)), wordsBox()];
    case 'scramble': return [wordsBox()];
    case 'crossword': return [row('Size', miniSeg([['small', 'Small'], ['medium', 'Medium'], ['large', 'Large']], () => o.size || 'medium', v => o.size = v))];
    case 'maze': return [row('Level', miniSeg([['easy', 'Easy'], ['medium', 'Medium'], ['hard', 'Hard']], () => o.level || 'medium', v => o.level = v))];
    case 'secret': return [h('label', { class: 'f' }, ['Message', h('input', { value: o.message || '', placeholder: T.secret, maxlength: 60, oninput: e => { o.message = e.target.value; changed(); } })]), check('Harder code, with the numbers mixed up', 'tricky')];
    case 'bingo': return [h('div', { class: 'opt-row', text: 'Two cards to a page, cut in half. One card for each guest name, or for each guest if you add no names.' })];
    case 'findwho': return [h('div', { class: 'opt-row', text: 'Sixteen squares, mixed from this night and some for any night.' })];
    default: return null;
  }
}
function wordsBox() {
  return h('label', { class: 'f' }, [h('span', {}, ['Your own words ', h('span', { class: 'hint', text: '(optional, at least six, used by the word search and scramble)' })]),
    h('textarea', { rows: 2, placeholder: Object.keys(theme().clues).slice(0, 6).join(', ').toLowerCase(), oninput: e => { S.words = e.target.value; changed(); } }, document.createTextNode(S.words || ''))]);
}
function renderActs() {
  const box = $('#acts'); box.innerHTML = '';
  let group = null, grid = null;
  for (const s of SHEETS) {
    if (s.group !== group) { group = s.group; box.append(h('div', { class: 'group-h', text: group })); grid = h('div', { class: 'acts' }); box.append(grid); }
    const on = S.sheets.includes(s.id), o = on ? optsFor(s.id) : null;
    const card = h('div', { class: 'act' + (on ? ' on' : '') }, [
      h('button', { type: 'button', 'aria-pressed': String(on), onclick: () => {
        S.sheets = on ? S.sheets.filter(x => x !== s.id) : SHEETS.map(x => x.id).filter(x => x === s.id || S.sheets.includes(x));
        renderActs(); changed();
      } }, [h('span', { class: 'ic', text: s.icon }), h('span', {}, [h('b', { text: s.name }), h('small', { text: s.blurb })]), h('span', { class: 'tick', 'aria-hidden': 'true' })]),
      o ? h('div', { class: 'opts' }, o) : null,
    ]);
    grid.append(card);
  }
}
function renderPacks() {
  const box = $('#packs'); box.innerHTML = '';
  for (const [name, ids] of PACKS) box.append(h('button', { type: 'button', class: 'chip', text: name, onclick: () => { S.sheets = [...ids]; renderActs(); changed(); } }));
}
function bindFields() {
  for (const k of ['night', 'host', 'date', 'names']) { const e = $('#' + k); e.value = S[k] || ''; e.oninput = () => { S[k] = e.value; changed(); }; }
  const g = $('#guests'); g.value = S.guests; g.oninput = () => { S.guests = Math.max(1, Math.min(60, +g.value || 1)); changed(); };
  for (const k of ['answers', 'vary']) { const e = $('#' + k); e.checked = !!S[k]; e.onchange = () => { S[k] = e.checked; changed(); }; }
  $('#night').placeholder = theme().name;
  seg('#paper', [['a4', 'A4'], ['letter', 'US Letter']], () => S.paper, v => S.paper = v);
  seg('#ink', [[false, 'Full colour'], [true, 'Ink saver']], () => S.ink, v => S.ink = v);
  $('#shuffle').onclick = () => { S.seed = (S.seed || 1) + 1; changed(); note('New puzzles made.'); };
}

/* ---------- pages ---------- */
const state = () => ({
  theme: S.theme, seed: S.seed || 1, sheets: S.sheets, opt: S.opt, answers: S.answers, vary: S.vary, guests: +S.guests || 1,
  names: String(S.names || '').split(/\n|,/).map(x => x.trim()).filter(Boolean).slice(0, 60),
  words: String(S.words || '').split(/[\n,;]+/).map(x => cleanWord(x)).filter(w => w.length >= 3 && w.length <= 15),
});
const paperP = () => ({ ...PAPER[S.paper], ink: !!S.ink, night: S.night.trim(), host: S.host.trim(), date: S.date.trim() });
let PAGES = [], gen = 0, fontsReady = null;
function fonts() {
  return fontsReady ||= Promise.all(['400 10px Inter', '500 10px Inter', '600 10px Inter', 'italic 500 10px "Cormorant Garamond"', '600 10px Caveat']
    .map(f => document.fonts.load(f).catch(() => { }))).then(() => document.fonts.ready);
}
const pageTitle = p => (p.answer ? 'Answers · ' : '') + SHEET[p.sheet].name + (p.guest ? ' · ' + p.guest : '');
let timer = null;
function changed() { save(); clearTimeout(timer); timer = setTimeout(renderPreview, 220); }
async function renderPreview() {
  const my = ++gen, box = $('#pages');
  PAGES = buildPages(state());
  const n = PAGES.length;
  $('#count').textContent = n ? `${n} page${n === 1 ? '' : 's'} · ${PAPER[S.paper].name}` : '';
  for (const b of [$('#pdf'), $('#bar-pdf')]) { b.disabled = !n; b.textContent = n ? `Download PDF · ${n} page${n === 1 ? '' : 's'}` : 'Download PDF'; }
  if (!n) { box.innerHTML = ''; box.append(h('div', { class: 'empty', text: 'Tick an activity to see your pages here.' })); return; }
  await fonts();
  const P = paperP(), shown = PAGES.slice(0, 40);
  await preload(shown.flatMap(pageImages));
  if (my !== gen) return;
  box.innerHTML = '';
  for (let i = 0; i < shown.length; i++) {
    if (my !== gen) return;
    const cv = renderPage(shown[i], P, 2.2);
    box.append(h('button', { type: 'button', onclick: () => openLb(i), 'aria-label': 'Open page ' + (i + 1) }, [cv, h('span', { text: `${i + 1}. ${pageTitle(shown[i])}` })]));
    if (i % 3 === 2) await new Promise(r => setTimeout(r, 0));
  }
  if (n > shown.length) box.append(h('div', { class: 'empty', text: `And ${n - shown.length} more pages in the PDF.` }));
}

let lbAt = 0;
async function openLb(i) {
  lbAt = (i + PAGES.length) % PAGES.length; const p = PAGES[lbAt];
  await preload(pageImages(p));
  $('#lb-t').textContent = `${lbAt + 1}. ${pageTitle(p)}`;
  const c = $('#lb-c'); c.innerHTML = ''; c.append(renderPage(p, paperP(), 5));
  if (!$('#lb').open) $('#lb').showModal();
}
$('#lb-x').onclick = () => $('#lb').close();
$('#lb-prev').onclick = () => openLb(lbAt - 1);
$('#lb-next').onclick = () => openLb(lbAt + 1);
$('#lb').addEventListener('click', e => { if (e.target === $('#lb')) $('#lb').close(); });
$('#lb-png').onclick = async () => {
  const p = PAGES[lbAt]; await preload(pageImages(p));
  const cv = renderPage(p, paperP(), 11.8); // 300 dpi
  const blob = await new Promise(r => cv.toBlob(r, 'image/png'));
  await saveFile(`${fileBase()}-page-${lbAt + 1}.png`, blob);
};
const fileBase = () => (S.night.trim() || theme().name).toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'hobby-night';

async function makePdf() {
  if (!PAGES.length) return;
  if (!window.jspdf) { note('The PDF maker did not load. Check your connection and try again.'); return; }
  const btns = [$('#pdf'), $('#bar-pdf')]; btns.forEach(b => b.disabled = true);
  try {
    await fonts();
    const P = paperP(), doc = new window.jspdf.jsPDF({ unit: 'mm', format: [P.w, P.h], orientation: 'portrait', compress: true });
    for (let i = 0; i < PAGES.length; i++) {
      note(`Making page ${i + 1} of ${PAGES.length}…`);
      await preload(pageImages(PAGES[i]));
      const cv = renderPage(PAGES[i], P, 8);
      if (i) doc.addPage([P.w, P.h], 'portrait');
      doc.addImage(cv.toDataURL('image/jpeg', 0.9), 'JPEG', 0, 0, P.w, P.h, undefined, 'FAST');
      await new Promise(r => setTimeout(r, 0));
    }
    note('Saving…');
    const ok = await saveFile(`${fileBase()}-${S.paper}.pdf`, doc.output('blob'));
    if (ok) note(`Your PDF is ready: ${PAGES.length} pages on ${PAPER[S.paper].name}. Print at 100% size.`);
  } catch (e) { console.error(e); note('Something went wrong making the PDF. Please try again.'); }
  finally { btns.forEach(b => b.disabled = false); }
}
$('#pdf').onclick = makePdf;
$('#bar-pdf').onclick = makePdf;
$('#bar-pv').onclick = () => $('#preview').scrollIntoView({ behavior: 'smooth' });

renderThemes(); renderPacks(); renderActs(); bindFields(); renderPreview();
