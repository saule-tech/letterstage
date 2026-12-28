/* Letterstage Studio — Describe your theme, the creative director for the whole suite.
   01 Describe: a bottom sheet with one question, an optional reference picture and optional colours.
   02 Visualize: an editable art direction (palette, type pairing, motifs, pattern and paper) with the
      postcard and envelope shown together, and the rest of the suite underneath.
   03 Refine: changes in plain words ("more playful", "less yellow") update the preview only.
   04 Apply: to the entire suite (the default) or to this piece. The suite as it was is kept so it can be undone.
   05 Make it yours: back in the editor every layer is an ordinary item, and new pieces take the theme.
   Motifs come only from the hand-painted library in assets/cm: nothing is drawn or generated here.
   It runs in the browser (js/lookmaker.js reads the words); pictures are read on the device and not uploaded.
   Wording, photos, sizes, folds and print settings are carried across and never replaced. */

const TD = { step: 'describe', text: '', pictures: [], colours: [], busy: false, err: null, draft: null, history: [], ctx: null, scope: 'suite', edges: false, note: '', noteBad: false, missing: [], fresh: false, project: null, open: null };
const TD_EXAMPLE = 'A Mediterranean summer dinner with hand-painted lemons, cobalt blue and handwritten details.';
const TD_DOTS = [['#193DA6', 'Cobalt'], ['#ED6557', 'Coral'], ['#F8D978', 'Yellow'], ['#FBE4EC', 'Petal'], ['#5C7A2E', 'Leaf'], ['#C4643F', 'Terracotta'], ['#E4EFFE', 'Sky'], ['#1E1E1E', 'Black']];
const TD_REFINE = ['More playful', 'Less yellow', 'Make the illustration larger', 'Calmer', 'Another motif'];
// things people ask to see; when the painted library has none, the art direction says so plainly
const TD_NOUNS = new Set('olive shell seashell fish sun moon star orange fig grape wine cocktail glass bee heart dog cat horse rabbit bunny boat anchor palm mushroom cake candle balloon tree house snowflake lemon cherry strawberry tomato pear poppy tulip daisy rose peony bird butterfly bow ribbon vase leaf fern berry blueberry apple peach plum artichoke garlic pasta bread cheese coffee tea teacup champagne bottle umbrella lavender hydrangea sunflower dahlia magnolia wreath egg chick mitten pumpkin acorn pinecone holly mistletoe present ornament bauble lobster crab oyster lime grapefruit pomegranate'.split(' '));
const tdClone = o => JSON.parse(JSON.stringify(o));
const tdPainted = k => !!(ART[k]?.painted && (ART[k].kind || 'motif') === 'motif');

/* ---------- open and close the sheet ---------- */
function tdOpen() {
  const p = App.project; if (!p) return;
  if (TD.project !== p.id) Object.assign(TD, { project: p.id, step: 'describe', text: '', pictures: [], colours: [], draft: null, history: [], ctx: null, err: null, note: '', missing: [] });
  if (TD.step === 'apply') TD.step = 'visual';
  TD.scope = 'suite'; TD.edges = false;
  if (typeof closeSheets === 'function') closeSheets();
  tdClose(true);
  const scrim = el('div', { class: 'td-scrim', onclick: e => { if (e.target === scrim) tdClose(); } });
  const sheet = el('section', { class: 'td-sheet', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'td-title' });
  scrim.append(sheet); document.body.append(scrim); TD.open = scrim;
  document.addEventListener('keydown', tdKeys);
  tdRender();
  requestAnimationFrame(() => { scrim.classList.add('in'); if (TD.step === 'describe') document.getElementById('td-text')?.focus({ preventScroll: true }); });
  if (typeof trackEd === 'function') trackEd('theme_sheet_opened', { pieces: p.pieces.length });
}
function tdClose(now) {
  const s = TD.open; if (!s) return;
  TD.open = null; document.removeEventListener('keydown', tdKeys); delete STYLES['td-draft'];
  if (now) { s.remove(); return; }
  s.classList.remove('in'); setTimeout(() => s.remove(), 220);
}
const tdKeys = e => { if (e.key === 'Escape') tdClose(); };

function tdRender() {
  const sheet = TD.open?.querySelector('.td-sheet'); if (!sheet) return;
  const scroll = sheet.querySelector('.td-body')?.scrollTop || 0, same = sheet.dataset.step === TD.step;
  sheet.dataset.step = TD.step; sheet.replaceChildren();
  const steps = [['describe', 'Describe'], ['visual', 'Art direction'], ['apply', 'Apply']], at = steps.findIndex(s => s[0] === TD.step);
  sheet.append(el('div', { class: 'td-grab', 'aria-hidden': 'true' }),
    el('header', { class: 'td-top' }, [
      el('ol', { class: 'td-steps', 'aria-label': 'Steps' }, steps.map(([k, label], i) => el('li', { class: i === at ? 'on' : i < at ? 'done' : '', 'aria-current': i === at ? 'step' : null, text: label }))),
      el('button', { type: 'button', class: 'td-x', 'aria-label': 'Close', onclick: () => tdClose() }, [svgIcon('<path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>')])]));
  const body = el('div', { class: 'td-body' }), foot = el('footer', { class: 'td-foot' });
  if (TD.busy) tdBusy(body, foot);
  else if (TD.err) tdError(body, foot);
  else if (TD.step === 'describe') tdDescribe(body, foot);
  else if (TD.step === 'visual') tdVisual(body, foot);
  else tdApplyStep(body, foot);
  sheet.append(body, foot);
  if (same) body.scrollTop = scroll;
}

/* ---------- 01 · Describe ---------- */
function tdDescribe(body, foot) {
  const ta = el('textarea', { id: 'td-text', class: 'td-input', rows: 4, maxlength: 280, placeholder: TD_EXAMPLE, 'aria-label': 'What are you imagining?' });
  ta.value = TD.text;
  const go = el('button', { type: 'button', class: 'td-btn primary', text: 'Create theme', onclick: tdCreate });
  const sync = () => { go.disabled = !TD.text.trim() && !TD.pictures.length && !TD.colours.length; };
  ta.addEventListener('input', () => { TD.text = ta.value; sync(); });
  ta.addEventListener('keydown', e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) go.click(); });
  const file = el('input', { type: 'file', accept: 'image/*', hidden: true });
  file.onchange = async () => {
    const f = file.files[0]; file.value = ''; if (!f) return;
    try { TD.pictures = [await lmReadPicture(f)]; } catch (e) { toast('That picture couldn’t be read here. Try a JPG or PNG.'); }
    tdRender();
  };
  const pic = TD.pictures[0];
  const ref = el('div', { class: 'td-opt' }, [
    el('div', { class: 'td-opt-txt' }, [el('b', { text: 'Visual reference' }), el('small', { text: pic ? 'Its colours guide the theme. It stays on this device.' : 'Optional. A photo or a swatch you love.' })]),
    pic ? el('figure', { class: 'td-ref' }, [el('img', { src: pic.thumb, alt: 'Your reference picture' }),
      el('button', { type: 'button', class: 'td-ref-x', 'aria-label': 'Remove the picture', text: '×', onclick: () => { TD.pictures = []; tdRender(); } })])
      : el('button', { type: 'button', class: 'td-btn ghost sm', text: 'Upload', onclick: () => file.click() }), file]);
  const custom = el('input', { type: 'color', value: '#193da6', 'aria-label': 'Choose your own colour' });
  custom.addEventListener('change', () => { const h = custom.value.toUpperCase(); if (!TD.colours.includes(h)) TD.colours = [...TD.colours, h].slice(-3); tdRender(); });
  const dots = el('div', { class: 'td-dots', role: 'group', 'aria-label': 'Colours' }, [
    ...TD_DOTS.map(([h, name]) => { const on = TD.colours.includes(h); return el('button', { type: 'button', class: 'td-dot' + (on ? ' on' : ''), style: `--c:${h}`, 'aria-pressed': String(on), 'aria-label': name, title: name, onclick: () => { TD.colours = on ? TD.colours.filter(x => x !== h) : [...TD.colours, h].slice(-3); tdRender(); } }); }),
    el('label', { class: 'td-dot td-dot-own', title: 'Your own colour' }, [custom, el('span', { 'aria-hidden': 'true', text: '+' })]),
    ...TD.colours.filter(h => !TD_DOTS.some(d => d[0] === h)).map(h => el('button', { type: 'button', class: 'td-dot on', style: `--c:${h}`, 'aria-label': 'Remove ' + h, onclick: () => { TD.colours = TD.colours.filter(x => x !== h); tdRender(); } }))]);
  body.append(
    el('h2', { id: 'td-title', class: 'td-h', text: 'What are you imagining?' }),
    el('p', { class: 'td-p', text: 'Say it the way you’d tell a friend. Letterstage turns it into one art direction for every piece.' }),
    ta, ref,
    el('div', { class: 'td-opt col' }, [el('div', { class: 'td-opt-txt' }, [el('b', { text: 'Colours' }), el('small', { text: TD.colours.length ? `${TD.colours.length} chosen, up to 3` : 'Optional. Choose up to 3.' })]), dots]));
  foot.append(go); sync();
}

/* ---------- making the art direction ---------- */
function tdFormats(p) {
  const fs = new Map(p.pieces.map(q => [q.formatId, FORMAT[q.formatId]]));
  for (const id of ['postcard', 'envelope']) if (FORMAT[id] && !fs.has(id)) fs.set(id, FORMAT[id]);
  return [...fs.values()];
}
async function tdCreate() {
  if (TD.busy) return;
  TD.busy = true; TD.err = null; TD.note = ''; tdRender();
  const t0 = performance.now();
  try {
    if (/[?&]tdfail\b/.test(location.search) && !TD.failedOnce) { TD.failedOnce = true; await new Promise(r => setTimeout(r, 600)); throw new Error('test failure'); }
    const p = App.project, pics = [...TD.pictures];
    if (TD.colours.length) pics.push({ colours: TD.colours.map(hex => ({ hex, w: 0.7 })), lum: 0.6 });
    const res = lmMakeLooks({ text: TD.text, pictures: pics, formats: tdFormats(p) });
    res.ctx.ranked = res.ctx.ranked.filter(a => tdPainted(a.key));
    if (res.ctx.ranked.length < 2) throw new Error('no motifs');
    const st = tdClone(res.looks[0]); delete st.variant;
    Object.assign(st, { name: res.ctx.name, director: true, artScale: 1, made: Date.now() });
    st.motifs = tdMotifOrder(res.ctx.ranked, []).slice(0, 6);
    st.liner = lmLum(st.ink) < 0.2 ? st.ink : lmReadable(lmAdjust(st.accent, { setL: 0.3 }), '#FFFFFF', 4.5);
    TD.ctx = res.ctx; TD.missing = tdMissing(TD.text);
    tdCoordinate(st);
    await tdLoadArt(st);
    // let the moment land: a short pause reads as care, not as lag
    const wait = 900 - (performance.now() - t0); if (wait > 0) await new Promise(r => setTimeout(r, wait));
    Object.assign(TD, { draft: st, history: [], step: 'visual', fresh: true });
    if (typeof trackEd === 'function') trackEd('theme_direction_made', { words: lmWords(TD.text).length, picture: TD.pictures.length, colours: TD.colours.length, mood: res.understood.moods[0] || 'none' });
  } catch (e) {
    console.warn('theme', e);
    TD.err = { msg: e.message === 'no motifs' ? 'None of the paintings matched those words closely enough.' : 'The theme couldn’t be made just now.', retry: tdCreate };
  }
  TD.busy = false; tdRender();
}
// Motifs in order: the ones the words asked for lead, then the best matches; never more than one of a near twin.
function tdMotifOrder(ranked, avoid) {
  const out = [];
  for (const a of ranked) {
    if (avoid.includes(a.key) || out.includes(a.key)) continue;
    if (out.some(k => ART[k]?.label && ART[k].label === ART[a.key]?.label)) continue;
    out.push(a.key); if (out.length >= 8) break;
  }
  return out;
}
function tdMissing(text) {
  const idx = lmArtIndex().filter(a => tdPainted(a.key));
  return [...new Set(lmWords(text).map(lmSingular))].filter(w => TD_NOUNS.has(w)).filter(w => {
    const alts = new Set([w, ...(LM_SYNONYMS[w] || LM_SYNONYMS[w + 's'] || []).map(lmSingular)]);
    return !idx.some(a => [...alts].some(x => a.words.has(x)));
  });
}
// One idea across every piece: the postcard leads with the main motif, each other piece takes the next one,
// and envelopes turn to a small repeat of the second motif over a liner in the deep colour.
function tdCoordinate(st) {
  const m = st.motifs.filter(k => ART[k]); if (!m.length) return st;
  st.art = m[0]; st.small = m[1] || m[0];
  st.inBg = st.inBg || lmMix(st.bg, '#FFFFFF', 0.45);
  st.swatches = [...new Set([st.bg, st.ink, st.accent, st.liner].map(h => String(h).toUpperCase()))];
  const vary = {}; let k = 0;
  for (const f of tdFormats(App.project)) {
    if (f.kind === 'envelope') continue;
    const lead = f.id === 'postcard' ? 0 : (++k) % m.length;
    vary[f.id] = { art: m[lead], small: m[(lead + 1) % m.length] };
  }
  const envPaper = lmMix(st.bg, '#FFFFFF', 0.35);
  vary.envelope = { bg: envPaper, ink: lmReadable(st.ink, envPaper, 4.6), inBg: st.liner, inInk: lmReadable('#FFFFFF', st.liner, 4.5), inPattern: 'motif:' + (m[1] || m[0]), art: m[1] || m[0], small: m[2] || m[0] };
  st.vary = vary;
  return st;
}
async function tdLoadArt(st) {
  const keys = [...new Set([st.art, st.small, ...(st.motifs || []), ...Object.values(st.vary || {}).flatMap(v => [v.art, v.small])].filter(k => k && ART[k]))];
  await Promise.all(keys.map(ensureArt));
  if (!(ART[st.art]?.canvas?.width > 2)) throw new Error('art did not load');
}
function tdRegister() { if (TD.draft) STYLES['td-draft'] = TD.draft; }

/* ---------- carrying a piece across: your words, photos and layout choices stay ---------- */
function tdCarry(oldD, newD, oldKey, newKey) {
  const d = carryOver(oldD, newD, oldKey, newKey);
  if (!oldD) return d;
  const isPhoto = k => typeof k === 'string' && (k.startsWith('up-') || ART[k]?.upload);
  for (const side of ['outside', 'inside']) {
    const items = d[side].items, bySlot = new Map(items.filter(i => i.slot != null).map(i => [i.slot, i]));
    for (const it of oldD[side]?.items || []) {
      if (it.slot == null) continue; // already carried by carryOver
      const n = bySlot.get(it.slot);
      // words you changed whose place isn't in the new layout stay, just where you left them
      if (it.type === 'text' && it.orig != null && it.text !== it.orig && !(n && n.type === 'text')) items.push({ ...tdClone(it), slot: null });
      // your photos stay, in the template's spot if there is one
      if (it.type === 'image' && isPhoto(it.key)) {
        if (n && n.type === 'image') Object.assign(n, tdClone(it));
        else items.push({ ...tdClone(it), slot: null });
      }
    }
  }
  return d;
}
// The piece drawn with the draft theme, carrying its words the same way Apply would.
function tdDesignFor(q, key = 'td-draft') {
  const p = App.project, f = pieceFormat(q);
  const d = tdCarry(q.design, buildDesign(f, key, p.details), q.styleKey, key);
  if (q.shape) d.shape = q.shape;
  if (STYLES[key]?.texture) d.texture = STYLES[key].texture; else if (q.design?.texture) d.texture = q.design.texture;
  return { f, d };
}
function tdSample(formatId) {
  const p = App.project, q = p.pieces.find(x => x.formatId === formatId) || p.pieces.find(x => FORMAT[x.formatId]?.kind === FORMAT[formatId].kind);
  if (q) return tdDesignFor(q);
  const f = FORMAT[formatId], d = buildDesign(f, 'td-draft', p.details); if (TD.draft.texture) d.texture = TD.draft.texture;
  return { f, d };
}

/* ---------- 02 · Visualize, with 03 · Refine ---------- */
function tdVisual(body, foot) {
  tdRegister();
  const st = TD.draft, p = App.project;
  const name = el('input', { type: 'text', id: 'td-title', class: 'td-name', maxlength: 32, value: st.name, 'aria-label': 'Theme name' });
  name.addEventListener('change', () => { const v = name.value.trim(); if (v) { st.name = v; } });
  const card = tdSample('postcard'), env = tdSample('envelope');
  const imgOf = (s, side, px, cls) => { try { return el('img', { class: cls, src: thumbnail(s.f, s.d, side, px).toDataURL(), alt: '' }); } catch (e) { console.warn(e); return el('span', { class: cls }); } };
  const preview = el('div', { class: 'td-preview' + (TD.fresh ? ' td-reveal' : ''), role: 'img', 'aria-label': 'Postcard and envelope in this theme' }, [
    imgOf(env, 'outside', 300, 'td-env'), imgOf(env, 'inside', 220, 'td-liner'), imgOf(card, 'outside', 300, 'td-card')]);
  const others = p.pieces.filter(q => !['postcard'].includes(q.formatId) && FORMAT[q.formatId]?.kind !== 'envelope').slice(0, 6);
  const strip = others.length ? el('div', { class: 'td-suite' + (TD.fresh ? ' td-reveal' : '') }, [
    el('small', { class: 'td-meta', text: `Across your suite · ${p.pieces.length} piece${p.pieces.length === 1 ? '' : 's'}` }),
    el('div', { class: 'td-suite-row' }, others.map(q => { const s = tdDesignFor(q); return el('figure', {}, [imgOf(s, 'outside', 120, ''), el('figcaption', { text: q.name })]); }))]) : null;

  // 03 · refine in words
  const rin = el('input', { type: 'text', id: 'td-refine', class: 'td-input one', maxlength: 120, placeholder: 'Ask for a change', 'aria-label': 'Ask for a change' });
  const send = el('button', { type: 'button', class: 'td-btn sm', text: 'Update', onclick: () => tdRefine(rin.value) });
  rin.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); send.click(); } });
  const refine = el('div', { class: 'td-card' }, [
    el('h3', { class: 'td-h3', text: 'Refine' }),
    el('div', { class: 'td-refine' }, [rin, send]),
    el('div', { class: 'td-chips' }, TD_REFINE.map(t => el('button', { type: 'button', class: 'td-chip', text: t, onclick: () => tdRefine(t) }))),
    TD.note ? el('p', { class: 'td-note' + (TD.noteBad ? ' bad' : ''), role: 'status' }, [TD.note,
      TD.history.length && !TD.noteBad ? el('button', { type: 'button', class: 'td-link', text: 'Undo change', onclick: tdUndoChange }) : null]) : null,
    el('small', { class: 'td-meta', text: 'Your suite stays as it is until you apply.' })]);

  // the art direction itself: every part can be changed here
  const swatch = (label, prop) => {
    const inp = el('input', { type: 'color', value: String(st[prop]).slice(0, 7).toLowerCase(), 'aria-label': `${label} colour` });
    inp.addEventListener('change', () => tdChange(s => { s[prop] = inp.value.toUpperCase(); tdFixColours(s, prop); }, `${label.toLowerCase()} colour`));
    return el('label', { class: 'td-sw' }, [el('span', { class: 'td-sw-c', style: `background:${st[prop]}` }, [inp]), el('small', { text: label })]);
  };
  const palette = el('div', { class: 'td-card' }, [el('h3', { class: 'td-h3', text: 'Colour palette' }),
    el('div', { class: 'td-sws' }, [swatch('Paper', 'bg'), swatch('Words', 'ink'), swatch('Accent', 'accent'), swatch('Liner', 'liner')])]);

  const titles = [...new Set([st.title, ...(TD.ctx?.moods || []).flatMap(m => m.title), ...LM_TITLE_FONTS])].filter(f => FONTS[f]).slice(0, 8);
  const hands = [...new Set([st.hand, ...(TD.ctx?.moods || []).flatMap(m => m.hand), ...LM_HAND_FONTS])].filter(f => FONTS[f] && f !== st.title).slice(0, 8);
  const sample = (st.name || 'Aa').split(' ')[0];
  const type = el('div', { class: 'td-card' }, [el('h3', { class: 'td-h3', text: 'Typography pairing' }),
    el('div', { class: 'td-pair', style: `background:${st.bg};color:${st.ink}` }, [el('span', { style: `font:${FONTS[st.title].css(28)}`, text: sample }), el('span', { style: `font:${FONTS[st.hand].css(20)};color:${st.accent}`, text: 'see you at the table' })]),
    el('small', { class: 'td-meta', text: `${FONTS[st.title].label} with ${FONTS[st.hand].label}` }),
    tdRow('Headline', titles.map(f => tdOpt(st.title === f, el('span', { style: `font:${FONTS[f].css(17)}`, text: sample }), () => tdChange(s => { s.title = f; if (s.hand === f) s.hand = 'hand'; }, 'headline lettering'), FONTS[f].label))),
    tdRow('Handwriting', hands.map(f => tdOpt(st.hand === f, el('span', { style: `font:${FONTS[f].css(16)}`, text: 'with love' }), () => tdChange(s => { s.hand = f; }, 'handwriting'), FONTS[f].label)))]);

  const pool = [...new Set([...st.motifs, ...(TD.ctx?.ranked || []).slice(0, 14).map(a => a.key)])].filter(tdPainted).slice(0, 12);
  const motifs = el('div', { class: 'td-card' }, [el('h3', { class: 'td-h3', text: 'Motifs' }),
    el('small', { class: 'td-meta', text: 'From your painted library. The first leads the postcard, the second repeats on the envelope.' }),
    el('div', { class: 'td-motifs' }, st.motifs.slice(0, 4).map((k, i) => el('figure', { class: i ? '' : 'lead' }, [artThumb(k), el('figcaption', { text: i === 0 ? 'Lead' : i === 1 ? 'Repeat' : 'Supporting' })]))),
    tdRow('Lead motif', pool.map(k => tdOpt(st.motifs[0] === k, artThumb(k), () => tdChange(s => { s.motifs = [k, ...s.motifs.filter(x => x !== k)]; }, 'lead motif'), ART[k]?.label), 'pic')),
    tdRow('Illustration size', [['Smaller', 0.8], ['As drawn', 1], ['Larger', 1.25]].map(([label, v]) => tdOpt(Math.abs((st.artScale || 1) - v) < 0.06, el('span', { text: label }), () => tdChange(s => { s.artScale = v; }, 'illustration size')))),
    TD.missing.length ? el('p', { class: 'td-note quiet', text: `Not in your painted library yet: ${TD.missing.join(', ')}. These motifs are the closest paintings you have.` }) : null]);

  const pats = [...new Set([st.inPattern || 'none', ...(TD.ctx?.moods || []).flatMap(m => m.pattern || []), ...LM_ALL_PATTERNS])].filter(x => PATTERNS[x]);
  const papers = [...new Set([st.texture || 'smooth', ...LM_ALL_PAPERS])].filter(x => TEXTURES[x]);
  const paper = el('div', { class: 'td-card' }, [el('h3', { class: 'td-h3', text: 'Pattern and paper' }),
    tdRow('Pattern on the backs', pats.map(x => tdOpt((st.inPattern || 'none') === x, el('span', { text: x === 'none' ? 'Plain' : PATTERNS[x] }), () => tdChange(s => { if (x === 'none') { delete s.inPattern; delete s.pattern; } else s.inPattern = x; }, 'pattern')))),
    tdRow('Paper', papers.map(x => tdOpt((st.texture || 'smooth') === x, el('span', { text: TEXTURES[x] }), () => tdChange(s => { s.texture = x; }, 'paper')))),
    el('small', { class: 'td-meta', text: 'Envelopes carry a small repeat of the second motif on the liner.' })]);

  body.append(name, preview, strip, refine, palette, type, motifs, paper,
    el('button', { type: 'button', class: 'td-link center', text: 'Describe a new theme', onclick: () => { TD.step = 'describe'; tdRender(); } }));
  foot.append(el('button', { type: 'button', class: 'td-btn primary', text: 'Apply theme', onclick: () => { TD.step = 'apply'; tdRender(); } }));
  TD.fresh = false;
}
const tdRow = (label, opts, cls = '') => el('div', { class: 'td-row' }, [el('small', { class: 'td-meta', text: label }), el('div', { class: 'td-opts ' + cls }, opts)]);
const tdOpt = (on, content, fn, title) => el('button', { type: 'button', class: 'td-o' + (on ? ' on' : ''), 'aria-pressed': String(!!on), title: title || '', 'aria-label': title || null, onclick: on ? null : fn }, [content]);

// Keep words readable when a colour changes, and keep the envelope in step.
function tdFixColours(s, prop) {
  if (prop === 'bg') { s.inBg = lmMix(s.bg, '#FFFFFF', 0.45); s.ink = lmReadable(s.ink, s.bg, 4.6); }
  if (prop === 'ink' || prop === 'bg') s.inInk = lmReadable(s.ink, s.inBg, 4.6);
  if (prop === 'accent') s.accent = lmReadable(s.accent, s.bg, 2);
}
async function tdChange(fn, what, note) {
  const before = tdClone(TD.draft), st = tdClone(TD.draft);
  fn(st); tdCoordinate(st);
  try { await tdLoadArt(st); } catch (e) { TD.note = 'That painting couldn’t be loaded just now. Nothing changed.'; TD.noteBad = true; tdRender(); return false; }
  TD.history.push(before); if (TD.history.length > 30) TD.history.shift();
  TD.draft = st; TD.note = note || `Changed the ${what}.`; TD.noteBad = false; tdRender();
  return true;
}
function tdUndoChange() {
  if (!TD.history.length) return;
  TD.draft = TD.history.pop(); TD.note = TD.history.length ? 'Went back one change.' : 'Back to the first art direction.'; TD.noteBad = false; tdRender();
}

/* ---------- 03 · Refine: plain words read into changes ---------- */
const TD_MOOD_WORDS = { playful: 'playful', fun: 'playful', cheerful: 'playful', whimsical: 'playful', joyful: 'playful', happy: 'playful', elegant: 'elegant', formal: 'elegant', fancy: 'elegant', refined: 'elegant', luxe: 'elegant', luxurious: 'elegant', grown: 'elegant', romantic: 'romantic', dreamy: 'romantic', delicate: 'romantic', calm: 'modern', calmer: 'modern', quiet: 'modern', quieter: 'modern', minimal: 'modern', simple: 'modern', simpler: 'modern', clean: 'modern', cleaner: 'modern', modern: 'modern', rustic: 'rustic', cosy: 'rustic', cozy: 'rustic', vintage: 'vintage', retro: 'vintage', folk: 'folk', folky: 'folk', moody: 'evening', dramatic: 'evening' };
const TD_MOOD_LABEL = { playful: 'more playful', elegant: 'more elegant', romantic: 'more romantic', modern: 'calmer', rustic: 'cosier', vintage: 'more vintage', folk: 'more folk', evening: 'moodier' };
const TD_OPPOSITE = { playful: 'elegant', elegant: 'playful', modern: 'playful', romantic: 'modern', evening: 'garden', rustic: 'modern', vintage: 'modern', folk: 'elegant' };

async function tdRefine(raw) {
  const text = String(raw || '').trim(); if (!text || !TD.draft) return;
  const w = lmWords(text), joined = ' ' + w.join(' ') + ' ', did = [];
  const neg = i => ['less', 'no', 'not', 'without', 'fewer', 'lose', 'remove', 'drop', 'reduce'].some(n => w.slice(Math.max(0, i - 2), i).includes(n)) || /\btone down\b/.test(joined);
  const st = tdClone(TD.draft), ranked = TD.ctx?.ranked || [];
  // colours
  for (let i = 0; i < w.length; i++) {
    const key = LM_COLOUR_ALIAS[w[i] + ' ' + (w[i + 1] || '')] || LM_COLOUR_ALIAS[w[i]] || (LM_COLOURS[w[i]] ? w[i] : null);
    if (!key || (LM_THINGS.has(key) && /\b(bigger|larger|smaller|another|swap)\b/.test(joined))) continue;
    if (['more', 'less', 'no'].includes(key)) continue;
    const hex = LM_COLOURS[key];
    if (neg(i)) { if (tdLess(st, hex)) did.push(`less ${key}`); }
    else { tdMore(st, hex); did.push(`more ${key}`); }
  }
  // mood
  for (let i = 0; i < w.length; i++) {
    let id = TD_MOOD_WORDS[w[i]]; if (!id) continue;
    if (neg(i)) id = TD_OPPOSITE[id];
    if (tdMood(st, id)) { did.push(neg(i) ? `less ${w[i]}` : TD_MOOD_LABEL[id] || id); break; }
  }
  if (/\bbusy\b/.test(joined) && /\b(less|too|not so)\b/.test(joined) && tdMood(st, 'modern')) did.push('less busy');
  // illustration size
  const artWord = /\b(illustration|illustrations|picture|pictures|art|artwork|motif|motifs|painting|image|lemon|lemons|flower|flowers|fruit|it)\b/.test(joined);
  if (/\b(bigger|larger|enlarge|bigger|huge|bolder illustration)\b/.test(joined) && (artWord || w.length <= 3)) { st.artScale = Math.min(1.45, +((st.artScale || 1) + 0.2).toFixed(2)); did.push('larger illustration'); }
  if (/\b(smaller|tiny|shrink|reduce the)\b/.test(joined) && (artWord || w.length <= 3)) { st.artScale = Math.max(0.7, +((st.artScale || 1) - 0.15).toFixed(2)); did.push('smaller illustration'); }
  // pattern and paper
  w.forEach((x, i) => {
    const pat = LM_PATTERN_WORDS[x];
    if (pat && pat !== 'none') { if (neg(i)) { if (st.inPattern === pat || st.pattern === pat) { delete st.inPattern; delete st.pattern; did.push(`no ${PATTERNS[pat].toLowerCase()}`); } } else { st.inPattern = pat; did.push(`${PATTERNS[pat].toLowerCase()} on the backs`); } }
    const tex = LM_TEXTURE_WORDS[x]; if (tex && !neg(i) && TEXTURES[tex]) { st.texture = tex; did.push(`${TEXTURES[tex].toLowerCase()} paper`); }
    const ty = LM_TYPE_WORDS[x]; if (ty && FONTS[ty] && !neg(i)) { if (/hand|marker/.test(ty) && ty !== st.title) st.hand = ty === 'marker' ? 'marker' : 'hand'; else st.title = ty; did.push(`${FONTS[ty].label.toLowerCase()} lettering`); }
  });
  if (/\b(no|without|plain|remove the) pattern|\bplain backs?\b/.test(joined)) { delete st.inPattern; delete st.pattern; did.push('plain backs'); }
  if (/\b(darker|deeper) (paper|background)\b/.test(joined)) { st.bg = lmAdjust(st.bg, { l: -0.1 }); tdFixColours(st, 'bg'); did.push('deeper paper'); }
  if (/\b(lighter|paler|whiter|brighter) (paper|background)\b/.test(joined) || /\bwhite (paper|background)\b/.test(joined)) { st.bg = lmMix(st.bg, '#FFFFFF', 0.55); tdFixColours(st, 'bg'); did.push('lighter paper'); }
  if (/\bwarmer\b/.test(joined)) { st.bg = lmMix(st.bg, '#FBE7C8', 0.3); st.accent = lmReadable(lmMix(st.accent, '#E8741E', 0.3), st.bg, 2); tdFixColours(st, 'bg'); did.push('warmer'); }
  if (/\bcooler\b/.test(joined)) { st.bg = lmMix(st.bg, '#E4EFFE', 0.4); st.accent = lmReadable(lmMix(st.accent, '#2F5FB0', 0.3), st.bg, 2); tdFixColours(st, 'bg'); did.push('cooler'); }
  // motifs: ask for a subject, drop one, or try another
  const idx = lmArtIndex().filter(a => tdPainted(a.key)), want = [], drop = [];
  w.forEach((x, i) => {
    const s = lmSingular(x); if (LM_STOP.has(x) || s.length < 3 || TD_MOOD_WORDS[x] || LM_MOD[x]) return;
    const alts = new Set([s, ...(LM_SYNONYMS[x] || LM_SYNONYMS[s] || []).map(lmSingular)]);
    const hits = idx.filter(a => [...alts].some(t => a.named.has(t) || a.words.has(t)));
    if (!hits.length) { if (TD_NOUNS.has(s) && !neg(i)) TD.missing = [...new Set([...TD.missing, s])]; return; }
    if (LM_COLOURS[x] && !LM_THINGS.has(s)) return;
    (neg(i) ? drop : want).push(...hits.sort((a, b) => [...alts].some(t => b.named.has(t)) - [...alts].some(t => a.named.has(t))).map(a => a.key));
  });
  if (drop.length) { const keep = st.motifs.filter(k => !drop.includes(k)); st.motifs = keep.length ? keep : tdMotifOrder(ranked, drop).slice(0, 6); did.push('different motifs'); }
  if (want.length && !(did.includes('larger illustration') || did.includes('smaller illustration')) || (want.length && /\b(more|add|with)\b/.test(joined))) {
    const lead = want.find(k => !drop.includes(k));
    if (lead && st.motifs[0] !== lead) { st.motifs = [lead, ...want.filter(k => k !== lead).slice(0, 2), ...st.motifs.filter(k => k !== lead && !want.includes(k))].slice(0, 8); did.push(`${ART[lead].label.toLowerCase()} leads`); }
  }
  if (/\b(another|different|other|swap|change the|new) (motif|illustration|picture|painting|art|flower|flowers|image)\b|\banother motif\b/.test(joined)) {
    const used = new Set(TD.history.concat([TD.draft]).map(s => s.motifs[0]));
    const next = tdMotifOrder(ranked, [...used]).find(k => !st.motifs.slice(0, 1).includes(k)) || st.motifs[1];
    if (next) { st.motifs = [next, ...st.motifs.filter(k => k !== next)]; did.push(`${ART[next].label.toLowerCase()} leads`); }
  }
  const missing = TD.missing.filter(m => w.map(lmSingular).includes(m));
  if (!did.length) {
    TD.note = missing.length ? `There’s no painting of ${missing.join(' or ')} in your library yet, so nothing changed.` : 'I couldn’t read that change, so nothing changed. Try “less yellow”, “bigger illustration” or “more elegant”.';
    TD.noteBad = true; tdRender(); return;
  }
  const say = [...new Set(did)]; say[0] = say[0][0].toUpperCase() + say[0].slice(1);
  const ok = await tdChange(s => { for (const k of Object.keys(s)) delete s[k]; Object.assign(s, tdClone(st)); }, 'theme', `${say.join(', ')}.${missing.length ? ` No painting of ${missing.join(' or ')} yet.` : ''}`);
  if (ok) { const r = document.getElementById('td-refine'); if (r) r.value = ''; if (typeof trackEd === 'function') trackEd('theme_refined', { changes: say.length }); }
}
const tdNear = (a, b) => { const [h1, s1] = lmHsl(a), [h2, s2] = lmHsl(b), dh = Math.min(Math.abs(h1 - h2), 360 - Math.abs(h1 - h2)); return lmDist(a, b) < 28 || (s1 > 0.25 && s2 > 0.25 && dh < 26); };
function tdLess(st, hex) {
  let n = 0;
  if (tdNear(st.bg, hex)) { st.bg = lmMix(lmAdjust(st.bg, { s: -0.7 }), '#FFFFFF', 0.72); tdFixColours(st, 'bg'); n++; }
  if (tdNear(st.accent, hex)) {
    const alt = [...(st.swatches || []), ...(TD.ctx?.palette || []).map(c => c.hex), '#ED6557', '#193DA6', '#5C7A2E'].find(c => !tdNear(c, hex) && lmDist(c, st.bg) > 25 && lmDist(c, st.ink) > 18);
    st.accent = lmReadable(alt || lmAdjust(st.ink, { l: 0.15 }), st.bg, 2); n++;
  }
  if (tdNear(st.liner, hex)) { st.liner = lmLum(st.ink) < 0.2 ? st.ink : '#193DA6'; n++; }
  if (tdNear(st.ink, hex)) { st.ink = lmReadable('#193DA6', st.bg, 4.6); tdFixColours(st, 'ink'); n++; }
  // supporting motifs move away from the colour; the lead stays if the words asked for it
  const heavy = k => (lmArtIndex().find(a => a.key === k)?.palette || []).filter(([c]) => tdNear(c, hex)).reduce((x, [, w]) => x + w, 0);
  const [lead, ...rest] = st.motifs; const sorted = rest.slice().sort((a, b) => heavy(a) - heavy(b));
  if (sorted.join() !== rest.join()) { st.motifs = [lead, ...sorted]; n++; }
  return n > 0;
}
function tdMore(st, hex) {
  if (tdNear(st.accent, hex)) { st.bg = lmMix(st.bg, hex, 0.18); tdFixColours(st, 'bg'); }
  else st.accent = lmReadable(hex, st.bg, 2);
  if (lmLum(hex) < 0.2) st.liner = hex;
}
function tdMood(st, id) {
  const m = LM_MOODS.find(x => x.id === id); if (!m) return false;
  const title = m.title.find(f => FONTS[f] && f !== st.title) || m.title[0], hand = m.hand.find(f => FONTS[f] && f !== title);
  if (FONTS[title]) st.title = title; if (hand) st.hand = hand;
  if (id === 'modern') { delete st.inPattern; delete st.pattern; st.texture = 'smooth'; st.accent = lmReadable(lmAdjust(st.accent, { s: -0.25 }), st.bg, 2); st.artScale = Math.min(st.artScale || 1, 0.9); }
  else if (id === 'playful') { const pat = m.pattern.find(x => x !== 'none'); if (pat) st.inPattern = pat; st.accent = lmReadable(lmAdjust(st.accent, { s: 0.25 }), st.bg, 2); }
  else if (id === 'elegant') { delete st.inPattern; st.texture = st.texture === 'smooth' ? 'cotton' : st.texture; }
  else if (m.texture) st.texture = m.texture;
  st.edge = m.edge.find(Boolean) || st.edge;
  return true;
}

/* ---------- 04 · Apply ---------- */
function tdApplyStep(body, foot) {
  tdRegister();
  const p = App.project, st = TD.draft, many = p.pieces.length > 1, pc = App.piece;
  const choice = (val, title, sub) => el('label', { class: 'td-choice' + (TD.scope === val ? ' on' : '') }, [
    el('input', { type: 'radio', name: 'td-scope', value: val, checked: TD.scope === val, onchange: () => { TD.scope = val; tdRender(); } }),
    el('span', {}, [el('b', { text: title }), el('small', { text: sub })])]);
  const targets = TD.scope === 'suite' ? p.pieces : [pc];
  const edgeable = st.edge ? targets.filter(q => themeEdge(FORMAT[q.formatId], 'td-draft') && !q.shape) : [];
  body.append(el('h2', { id: 'td-title', class: 'td-h', text: `Apply ${st.name}` }),
    many ? el('div', { class: 'td-choices', role: 'radiogroup' }, [
      choice('suite', 'Apply to entire suite', `All ${p.pieces.length} pieces. Each takes its own motif, so they belong together without repeating.`),
      choice('piece', 'Apply to this piece', `Only ${pc.name}.`)]) : null,
    edgeable.length ? el('label', { class: 'td-check' }, [el('input', { type: 'checkbox', checked: TD.edges, onchange: e => { TD.edges = e.target.checked; } }),
      el('span', { text: `Also cut ${edgeable.length === 1 ? 'the plain piece' : `the ${edgeable.length} plain pieces`} with a ${lmEdgeName(st.edge).toLowerCase()}` })]) : null,
    el('div', { class: 'td-card td-keep' }, [el('h3', { class: 'td-h3', text: 'What stays yours' }),
      el('ul', {}, ['Your wording', 'Your photos', 'Sizes and folds', 'Print settings'].map(t => el('li', { text: t }))),
      el('small', { class: 'td-meta', text: 'Your suite as it is now is saved first, so Undo brings it back.' })]));
  foot.append(el('button', { type: 'button', class: 'td-btn ghost', text: 'Back', onclick: () => { TD.step = 'visual'; tdRender(); } }),
    el('button', { type: 'button', class: 'td-btn primary', id: 'td-apply', text: TD.scope === 'suite' && many ? `Apply to ${p.pieces.length} pieces` : 'Apply to this piece', onclick: tdApply }));
}
async function tdApply() {
  const p = App.project, st = tdClone(TD.draft);
  st.made = Date.now();
  const btn = document.getElementById('td-apply'); if (btn) { btn.disabled = true; btn.textContent = 'Applying…'; }
  try {
    await tdLoadArt(st);
    const key = saveLook(p, st), targets = TD.scope === 'suite' ? p.pieces : [App.piece];
    // the suite as it was, kept with the project so Undo works after a reload too
    p.themeUndo = { name: st.name, at: Date.now(), theme: p.theme ?? null, pieces: p.pieces.map(q => ({ id: q.id, styleKey: q.styleKey, shape: q.shape ?? null, design: tdClone(q.design) })) };
    for (const q of targets) {
      const base = FORMAT[q.formatId], was = q.styleKey;
      if (TD.edges && !q.shape) { const e = themeEdge(base, key); if (e) q.shape = e; }
      const f2 = pieceFormat(q), old = q.design || buildDesign(f2, was, p.details);
      const nd = tdCarry(old, buildDesign(f2, key, p.details), was, key);
      nd.texture = st.texture || old.texture; nd.shape = q.shape || null;
      q.styleKey = key; q.design = nd; q.rev = (q.rev || 0) + 1;
    }
    if (TD.scope === 'suite') p.theme = key;
    if (typeof trackEd === 'function') trackEd('theme_applied', { scope: TD.scope, pieces: targets.length, edges: !!TD.edges });
    TD.step = 'visual'; tdClose();
    afterThemeChange();
    toast(TD.scope === 'suite' ? `${st.name} is on all ${targets.length} pieces. Every layer stays editable` : `${st.name} is on ${App.piece.name}`, { label: 'Undo', fn: tdUndo });
  } catch (e) {
    console.warn('apply theme', e);
    TD.err = { msg: 'The theme couldn’t be applied. Nothing in your suite changed.', retry: () => { TD.err = null; TD.step = 'apply'; tdRender(); } };
    tdRender();
  }
}
function tdUndo() {
  const p = App.project, o = p?.themeUndo; if (!o) return;
  p.theme = o.theme || undefined;
  for (const r of o.pieces) { const q = p.pieces.find(x => x.id === r.id); if (q) Object.assign(q, { styleKey: r.styleKey, shape: r.shape, design: r.design, rev: (q.rev || 0) + 1 }); }
  delete p.themeUndo;
  afterThemeChange(); toast(`Back to how the suite was before ${o.name}`);
}

/* ---------- busy and error ---------- */
function tdBusy(body, foot) {
  const dots = (TD.colours.length ? TD.colours : ['#193DA6', '#ED6557', '#F8D978', '#FBE4EC']).slice(0, 4);
  body.append(el('div', { class: 'td-busy', role: 'status' }, [
    el('div', { class: 'td-busy-dots', 'aria-hidden': 'true' }, dots.map((h, i) => el('i', { style: `background:${h};animation-delay:${i * 0.12}s` }))),
    el('h2', { id: 'td-title', class: 'td-h', text: 'Setting the art direction' }),
    el('p', { class: 'td-p', text: 'Choosing colours, lettering and motifs from your painted library.' })]));
  foot.append(el('button', { type: 'button', class: 'td-btn primary', disabled: true, text: 'Creating…' }));
}
function tdError(body, foot) {
  const e = TD.err;
  body.append(el('div', { class: 'td-err', role: 'alert' }, [
    el('h2', { id: 'td-title', class: 'td-h', text: 'That didn’t work' }),
    el('p', { class: 'td-p', text: `${e.msg} Your suite hasn’t changed.` })]));
  foot.append(el('button', { type: 'button', class: 'td-btn ghost', text: 'Edit words', onclick: () => { TD.err = null; TD.step = 'describe'; tdRender(); } }),
    el('button', { type: 'button', class: 'td-btn primary', text: 'Try again', onclick: () => { TD.err = null; e.retry(); } }));
}

/* ---------- the entry in the Design tab ---------- */
function tdEntry() {
  const p = App.project, u = p?.themeUndo;
  return el('section', { class: 'td-entry', 'aria-label': 'Describe your theme' }, [
    el('b', { text: 'Describe your theme' }),
    el('p', { text: 'One idea becomes colours, lettering and motifs for the whole suite.' }),
    el('button', { type: 'button', class: 'td-btn primary sm', text: 'Describe your theme', onclick: tdOpen }),
    u ? el('button', { type: 'button', class: 'td-link', text: `Undo ${u.name}`, onclick: tdUndo }) : null]);
}
