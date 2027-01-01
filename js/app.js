/* Letterstage Studio — app: dashboard → project → template → editor. */

const TEX_PX_PER_MM = 8;
// visitor stats: Umami custom events (template_picked, piece_downloaded). Never breaks the app.
const track = (name, data) => { try { window.umami?.track(name, data); } catch { } };
// editor choices: every event carries the piece's template and format so choices can be compared per template
const colourName = c => { const k = typeof PAL !== 'undefined' && Object.entries(PAL).find(([, v]) => v.toLowerCase() === String(c).toLowerCase()); return k ? k[0] : String(c || 'none').toLowerCase(); };
const trackEd = (name, data) => track(name, { template: App.piece?.styleKey || 'unknown', format: App.piece?.formatId || 'unknown', ...data });
// designs that sat behind Plus / the $4 unlock before the free test version; still counted so we can see demand for them
const PREMIUM = { formats: ['gatefold', 'scallop', 'archmenu', 'stampsticker', 'scallopnote', 'minienvelope', 'stampbiz', 'butterfly', 'pear', 'tiered'], shapes: ['butterfly', 'pear', 'heart', 'lemonshape'], looks: ['painted', 'candy', 'meadow'] };
const trackPremium = (kind, name, from) => { if (PREMIUM[kind + 's']?.includes(name)) track('premium_design_used', { kind, name, from }); };
const isPremiumPiece = pc => !!pc && (PREMIUM.formats.includes(pc.formatId) || PREMIUM.looks.includes(pc.styleKey));
// Invite (shared projects) only shows once Supabase keys are in js/site-config.js, or with ?invite-preview in the address to try the one-browser preview
const INVITE_ON = (() => { const c = window.LETTERSTAGE_SHARE || {}; return !!(c.url && c.anonKey) || /[?&]invite-preview\b/.test(location.search); })();
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const el = (tag, attrs = {}, kids = []) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k === 'class') n.className = v; else if (k === 'text') n.textContent = v;
    else if (k.startsWith('on')) n.addEventListener(k.slice(2), v); else n.setAttribute(k, v === true ? '' : v);
  }
  for (const c of [].concat(kids)) if (c != null && c !== false) n.append(c);
  return n;
};
const clone = o => JSON.parse(JSON.stringify(o));
const pid = () => Math.random().toString(36).slice(2, 10);

const App = { projects: [], project: null, piece: null, view: 'home', side: 'outside', sel: null, mode: 'flat', guides: false, sheet: 'a4', leftTab: 'personalise', spin: true };

/* ======================================================================
   Helpers: toast, thumbnails, fold previews
   ====================================================================== */
let toastTimer;
function toast(msg, action) {
  const t = $('#toast'); t.innerHTML = '';
  t.append(el('span', { text: msg }));
  if (action) t.append(el('button', { type: 'button', class: 'link', onclick: () => { action.fn(); t.classList.remove('on'); }, text: action.label }));
  t.classList.add('on'); clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('on'), 4200);
}

function ago(ts) {
  const s = (Date.now() - ts) / 1000;
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.round(s / 60)} min ago`;
  if (s < 86400) return `${Math.round(s / 3600)} h ago`;
  return new Date(ts).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
}

const thumbCache = new Map();
function pieceThumb(piece, px = 240) {
  const f = pieceFormat(piece);
  if (!piece.design) return null;
  const key = `${piece.id}:${piece.rev || 0}:${piece.shape || ''}:${px}`;
  if (!thumbCache.has(key)) thumbCache.set(key, thumbnail(f, piece.design, 'outside', px).toDataURL('image/png'));
  return thumbCache.get(key);
}

const sideCache = new Map();

// Pictures on the studio home are drawn once the fonts and art they use are in (Dec 2026), top of the page first and one
// at a time, so the page shows and scrolls at once. Drawing them before would mean drawing them twice.
const BLANK_IMG = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';
let drawReady = false, drawReadyDone = null, drawing = false;
const DRAW_READY = new Promise(r => { drawReadyDone = r; }), drawQueue = [], lazyPending = [];
function pumpDraws() {
  if (drawing) return; drawing = true;
  const step = () => { const job = drawQueue.shift(); if (!job) { drawing = false; return; } try { job(); } catch (e) { console.warn(e); } setTimeout(step, 0); };
  step();
}
// make() draws the picture; needs() returns a promise for the fonts and art it uses, which load first
function lazyImg(attrs, make, needs) {
  if (drawReady && !needs) return el('img', { ...attrs, src: make() });
  const im = el('img', { ...attrs, src: BLANK_IMG }); im.classList.add('drawing');
  const job = () => { if (im.isConnected) { im.src = make(); im.classList.remove('drawing'); } };
  if (needs) lazyPending.push(Promise.resolve().then(needs).catch(() => { }).then(() => { drawQueue.push(job); pumpDraws(); }));
  else { drawQueue.push(job); DRAW_READY.then(pumpDraws); }
  return im;
}
const projectNeeds = p => () => Promise.all(p.pieces.filter(pc => pc.design).map(pc => ensureDesign(pc.design)));
function sideURLs(f, design, key) {
  if (key && sideCache.has(key)) return sideCache.get(key);
  const s = Math.min(3, 520 / geom(f).W);
  const v = { in: renderSide(document.createElement('canvas'), f, design, 'inside', s).toDataURL('image/jpeg', 0.85), out: renderSide(document.createElement('canvas'), f, design, 'outside', s).toDataURL('image/jpeg', 0.85) };
  if (key) sideCache.set(key, v);
  return v;
}

// A CSS-3D model of the format folding open, painted with a design's two sides.
function foldPreview(f, urls, bw, bh) {
  const g = geom(f), lie = f.pose === 'lie';
  const s = lie ? Math.min(bw * 0.7 / g.W, bh * 0.8 / g.H) : Math.min(bw * 0.92 / g.W, bh * 0.84 / g.H);
  const B = BLEED, bgSize = `${(g.W + 2 * B) * s}px ${(g.H + 2 * B) * s}px`;
  const clip = (p, mirror) => 'polygon(' + shapePoly(p.shape, p.w, p.h).map(([x, y]) => `${((mirror ? p.w - x : x) / p.w * 100).toFixed(2)}% ${(y / p.h * 100).toFixed(2)}%`).join(',') + ')';
  const panelEl = (k, parent) => {
    const p = f.panels[k];
    const node = el('div', { class: 'fp-pn', style: `width:${p.w * s}px;height:${p.h * s}px;left:${(p.x - (parent ? parent.x : g.W / 2)) * s}px;top:${(p.y - (parent ? parent.y : g.H / 2)) * s}px` });
    const fIn = el('div', { class: 'fp-face in', style: `background-image:url(${urls.in});background-size:${bgSize};background-position:${-(B + p.x) * s}px ${-(B + p.y) * s}px;clip-path:${clip(p)}` });
    const fOut = el('div', { class: 'fp-face out', style: `background-image:url(${urls.out});background-size:${bgSize};background-position:${-(B + g.W - p.x - p.w) * s}px ${-(B + p.y) * s}px;clip-path:${clip(p, true)}` });
    node.append(fIn, fOut);
    return node;
  };
  const nodes = [panelEl(0, null)];
  for (const h of f.hinges) {
    const info = hingeInfo(f, h), parent = f.panels[h.p], n = panelEl(h.c, parent);
    const sign = (info.side === 'left' || info.side === 'below') ? 1 : -1, axis = info.dir === 'v' ? 'Y' : 'X';
    n.style.transformOrigin = { left: '100% 50%', right: '0% 50%', above: '50% 100%', below: '50% 0%' }[info.side];
    n.style.setProperty('--c', `rotate${axis}(${sign * h.closed}deg)`);
    n.style.setProperty('--o', `rotate${axis}(${sign * h.open}deg)`);
    n.style.animationDelay = `${-(h.delay || 0) * 1.2}s`;
    n.classList.add('fold');
    nodes[h.p].append(n); nodes[h.c] = n;
  }
  if (lie) nodes[0].classList.add('flip');
  const rig = el('div', { class: `fp-rig pose-${f.pose}` }, [nodes[0]]);
  return el('div', { class: 'fp', style: `width:${bw}px;height:${bh}px` }, [rig]);
}

/* ======================================================================
   Persistence
   ====================================================================== */
let saveTimer, savePending = null;
function touch(project = App.project) {
  if (!project) return;
  project.updatedAt = Date.now();
  clearTimeout(saveTimer);
  if (savePending && savePending !== project) Store.save(savePending); // another project's change goes now, not never
  savePending = project;
  saveTimer = setTimeout(flushSave, 600);
  setSaveState('saving');
}
// a change still waiting for its save goes straight away: when the page is hidden (app switch, lock, new tab) or closed
function flushSave() { clearTimeout(saveTimer); const p = savePending; savePending = null; if (p) Store.save(p); }
addEventListener('pagehide', flushSave);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flushSave(); });

// Where a project is kept, said plainly (Dec 29, revamp Phase 1). Projects live in this browser unless they are
// shared (online, for everyone in the project) or the studio runs inside Claude (saved to that person's account).
const whereSaved = p => p?.shared ? 'Saved for everyone' : Store.mode === 'cloud' ? 'Saved to your account' : 'Saved on this device';
function setSaveState(state, p = App.project) {
  const st = $('#save-state'); if (!st) return;
  st.classList.toggle('save-bad', state === 'bad');
  st.textContent = state === 'saving' ? 'Saving…' : state === 'bad' ? (p?.shared ? 'Not synced' : 'Not saved') : whereSaved(p);
  st.title = state === 'saved' && !p?.shared && Store.mode !== 'cloud' ? 'Your projects are kept in this browser on this device. Download a copy from the piece menu to keep one elsewhere.' : '';
}
// Only say "Saved" when the browser really kept it. If storage is full, say so and offer a copy to keep.
let saveWarned = false;
Store.onSaved = (mode, ok, p) => {
  if (p && App.project && p.id !== App.project.id) { if (ok === false && !saveWarned) { saveWarned = true; toast(`“${p.name}” wasn’t saved: this browser is full`, { label: 'Download a copy', fn: () => exportProject(p) }); } return; }
  if (ok !== false) { if (!savePending) setSaveState('saved', p); saveWarned = false; return; }
  setSaveState('bad', p);
  if (mode === 'shared') { if (!saveWarned) { saveWarned = true; toast('Couldn’t save your change for everyone. Check your connection; it will try again with your next change.'); } return; }
  if (!saveWarned) { saveWarned = true; toast('Not saved: this browser is full', { label: 'Download a copy', fn: () => exportProject(p || App.project) }); }
};

// The project on screen, remembered (just its id and piece) so a reload or a phone closing the tab in the
// background opens it again. Going back to the studio forgets it. Within 12 hours only.
const LAST_OPEN = 'letterstage.lastOpen';
function rememberOpen(p, pc) { try { if (p && !p.example) localStorage.setItem(LAST_OPEN, JSON.stringify({ id: p.id, piece: pc?.id || null, at: Date.now() })); } catch { } }
function forgetOpen() { try { localStorage.removeItem(LAST_OPEN); } catch { } }
function restoreLastOpen() {
  let last = null; try { last = JSON.parse(localStorage.getItem(LAST_OPEN) || 'null'); } catch { }
  if (!last || Date.now() - (last.at || 0) > 12 * 3600e3) { if (last) forgetOpen(); return false; }
  const p = App.projects.find(x => x.id === last.id && !x.example);
  if (!p || !p.pieces.length) { forgetOpen(); return false; }
  if (last.piece && p.pieces.some(x => x.id === last.piece)) p.lastPiece = last.piece;
  openProject(p); track('project_restored', {});
  return true;
}
// A project as one file you can keep, email to yourself or open on another device.
function exportProject(p = App.project) {
  if (!p || blockedInApp()) return;
  const blob = new Blob([JSON.stringify({ letterstage: 1, project: p }, null, 1)], { type: 'application/json' });
  const a = el('a', { href: URL.createObjectURL(blob), download: `${(p.name || 'project').replace(/[^\w\- ]+/g, '').trim() || 'project'}.letterstage.json` });
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  track('project_exported', { pieces: p.pieces.length });
}
function importProject() {
  const inp = el('input', { type: 'file', accept: '.json,application/json' });
  inp.addEventListener('change', async () => {
    const file = inp.files[0]; if (!file) return;
    try { await addProjectFrom(JSON.parse(await file.text())); }
    catch (e) { toast('That file isn’t a Letterstage project. Try a file you downloaded with “Download a copy”.'); }
  });
  inp.click();
}
// a project from a downloaded file, or from a link that carried it out of Instagram's browser (js/inapp.js)
async function addProjectFrom(data, how = 'file') {
  const src = data?.project || data;
  if (!src || !Array.isArray(src.pieces) || !src.pieces.every(pc => FORMAT[pc.formatId])) throw new Error('not a project');
  const p = JSON.parse(JSON.stringify(src));
  delete p.shared; p.id = pid(); p.name = (p.name || 'Imported project') + (App.projects.some(x => x.name === p.name) ? ' (copy)' : ''); p.createdAt = p.updatedAt = Date.now();
  for (const pc of p.pieces) pc.id = pid();
  App.projects.push(p); Store.save(p); await loadUploads(p);
  track('project_imported', { pieces: p.pieces.length, how });
  openProject(p);
  return p;
}
// what the "Open in Safari" link carries: the open project, then the same without its photos if the link gets too long
const carryWork = () => { const p = App.project; if (!p) return null; const light = { ...p, uploads: [] }; return p.uploads?.length ? [{ letterstage: 1, project: p }, { letterstage: 1, project: light }] : [{ letterstage: 1, project: p }]; };
// in Instagram's or Facebook's own browser a download never arrives: say so before any file is made (js/inapp.js)
const blockedInApp = (work = carryWork) => { if (!window.LSInApp?.is()) return false; LSInApp.sheet('file', work); track('inapp_save_blocked', { app: LSInApp.app }); return true; };

// A theme's edge (Folk market's wavy cut, say) goes on pieces that would otherwise be plain rectangles.
function themeEdge(f, styleKey) {
  const e = STYLES[styleKey]?.edge;
  return e && ['rect', 'rounded'].includes(f.panels[0].shape) && shapeOptions(f).some(s => s.id === e) ? e : null;
}
function newPiece(formatId, styleKey = 'garden', name, details, shape) {
  const f = FORMAT[formatId];
  shape = shape || themeEdge(f, styleKey);
  const pc = { id: pid(), name: name || f.name, formatId, styleKey: styleKey || 'garden', shape: shape || null, design: null, rev: 0, gsm: f.paper.rec };
  pc.design = buildDesign(pieceFormat(pc), pc.styleKey, details);
  if (shape) pc.design.shape = shape;
  return pc;
}
// The style most of a project's pieces use, so new pieces can match the suite.
function suiteStyle(p) {
  if (p.theme && STYLES[p.theme]) return p.theme;
  const n = {}; for (const pc of p.pieces) if (pc.styleKey && pc.styleKey !== 'blank') n[pc.styleKey] = (n[pc.styleKey] || 0) + 1;
  return Object.entries(n).sort((a, b) => b[1] - a[1])[0]?.[0] || null;
}
async function loadUploads(p) { for (const u of p?.uploads || []) { try { await registerUpload(u); } catch (e) { console.warn(e); } } }

/* ---------- readable colour: words switch ink when the paper behind them changes ---------- */
function lumOf(hex) {
  const n = parseInt((hex || '#ffffff').slice(1, 7), 16);
  const c = [n >> 16, (n >> 8) & 255, n & 255].map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
const contrast = (a, b) => { const x = lumOf(a), y = lumOf(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
function bestInk(bg, need = 3) {
  const opts = [PAL.cobalt, PAL.paper, PAL.ink, '#FFFFFF', '#1E1A14'];
  return opts.find(c => contrast(c, bg) >= need + 0.6) || opts.sort((a, b) => contrast(b, bg) - contrast(a, bg))[0];
}
function fixContrast(design, sides) {
  let n = 0;
  for (const s of sides) for (const it of design[s].items) {
    const lineArt = it.type === 'shape' && ['line', 'lines', 'frame', 'dots'].includes(it.kind);
    if (!(it.type === 'text' || it.type === 'postmark' || lineArt) || !it.color) continue;
    if (it.finish && /^foil/.test(it.finish)) continue;
    const need = it.type === 'text' ? 3 : 2;
    if (contrast(it.color, design[s].bg) >= need) continue;
    it.color = bestInk(design[s].bg, need); n++;
  }
  return n;
}

/* ---------- example projects: a cohesive suite where every piece has its own shape ---------- */
function styled(pc, fn) { fn(pc.design); fixContrast(pc.design, ['outside', 'inside']); return pc; }
// v10 (Dec 29): the 50th example also keeps it in its details, so a new look or piece keeps saying it
// The 50th example says whose fiftieth it is (the templates' sample words are for June's fortieth)
const FIFTY_WORDS = [['June’s fortieth', 'Jana’s fiftieth'], ['JUNE’S FORTIETH', 'JANA’S FIFTIETH'], ['fortieth', 'fiftieth'], ['FORTIETH', 'FIFTIETH']];
function fiftyWords(pc) {
  for (const side of ['outside', 'inside']) for (const it of pc.design?.[side]?.items || []) if (it.type === 'text') { for (const [a, b] of FIFTY_WORDS) it.text = it.text.split(a).join(b); if (it.orig != null) for (const [a, b] of FIFTY_WORDS) it.orig = it.orig.split(a).join(b); }
  return pc;
}
function exampleProjects() {
  const now = Date.now();
  return [
    { id: pid(), name: 'Garden supper', example: 'v10', createdAt: now, updatedAt: now, pieces: [
      styled(newPiece('invite', 'lemon', 'Invitation', null, 'bigscallop'), d => { d.outside.bg = PAL.sunlight; d.texture = 'cotton'; }),
      styled(newPiece('menu', 'garden', 'Menu', null, 'arch'), d => { d.outside.bg = PAL.cobalt; d.inside.bg = PAL.cobalt; d.texture = 'cotton'; }),
      styled(newPiece('placecard', 'garden', 'Place card — Maya'), d => { d.outside.pattern = 'gingham'; d.outside.pc = PAL.cornflower; }),
      newPiece('bifold', 'garden', 'Thank-you card', null, 'scalloptop'),
      styled(newPiece('envelope', 'lemon', 'Envelope'), d => { d.inside.pattern = 'awning'; }),
    ] },
    { id: pid(), name: 'Jana’s 50th', example: 'v10', createdAt: now - 6e4, updatedAt: now - 6e4, details: { event: { occasion: 'Jana’s fiftieth', host: 'Jana' } }, pieces: [
      newPiece('wavyinvite', 'fifty', 'Invitation'), newPiece('cloudrsvp', 'fifty', 'RSVP'), newPiece('ticket', 'fifty', 'Details card'),
      newPiece('archtag', 'fifty', 'Favour tag'), newPiece('envelope', 'fifty', 'Envelope'),
    ].map(fiftyWords) },
  ];
}

/* ======================================================================
   Views
   ====================================================================== */
const isPhone = () => matchMedia('(max-width: 760px)').matches;
function show(view) {
  App.view = view;
  $$('.view').forEach(v => v.hidden = v.id !== 'view-' + view);
  $('#shell').hidden = !(view === 'home' || view === 'new' || view === 'ooh' || view === 'shop' || view === 'clubs' || view === 'dates');
  if (view !== 'shop' && location.hash.startsWith('#shop')) history.replaceState(history.state, '', location.pathname + location.search);
  $('#side-shop')?.classList.toggle('on', view === 'shop');
  $$('.side-link[data-life]').forEach(b => b.classList.toggle('on', b.dataset.life === view));
  if ((location.hash === '#clubs' || location.hash === '#dates') && location.hash.slice(1) !== view) history.replaceState(null, '', location.pathname + location.search);
  $$('#bottom-nav [data-tab]').forEach(b => b.classList.toggle('on', b.dataset.tab === view));
  $('#ooh-link')?.classList.toggle('on', view === 'ooh');
  document.body.dataset.view = view;
  $$('.side-link[data-go="home"]').forEach(b => b.classList.toggle('on', view === 'home' && !App.filter));
  if (view !== 'new') $$('#side-cats .side-link').forEach(b => b.classList.remove('on'));
  Stage.setVisible((view === 'editor' && App.mode === '3d' && !F0()?.digital) || view === 'suite');
  window.scrollTo(0, 0);
}

/* ---------- sidebar + dashboard ---------- */
const CAT_ICON = {
  gifting: '<path d="M7 8.5h10c1.4 1 2 2.2 2 4V18a2.5 2.5 0 0 1-2.5 2.5h-9A2.5 2.5 0 0 1 5 18v-5.5c0-1.8.6-3 2-4zM7 4.5h10v4H7zM8.5 13.5h7v3.5h-7z"/>',
  cards: '<path d="M4 6l8-2v16l-8 2zM12 4l8 2v16l-8-2z"/>',
  invites: '<rect x="3" y="6" width="18" height="13" rx="1.5"/><path d="M3.5 7l8.5 6 8.5-6"/>',
  table: '<path d="M4 19L8.5 7h7L20 19M8.5 7L12 19"/>',
  tags: '<path d="M3.5 12.5l9-9H20v6.5l-9 9z"/><circle cx="16" cy="8" r="1.4"/>',
  desk: '<rect x="5" y="4" width="14" height="17" rx="1.5"/><path d="M8.5 9h7M8.5 13h7M8.5 17h4"/>',
  planning: '<rect x="3.5" y="5.5" width="17" height="15" rx="1.5"/><path d="M3.5 10h17M8 3.5v4M16 3.5v4M8 14h2M14 14h2M8 17.5h2"/>',
  editorial: '<path d="M12 6.5C9.5 5 6.5 4.5 3.5 5v13.5c3-.5 6 0 8.5 1.5 2.5-1.5 5.5-2 8.5-1.5V5c-3-.5-6 0-8.5 1.5zM12 6.5V20"/>',
  wrap: '<rect x="3.5" y="9" width="17" height="11.5" rx="1"/><path d="M12 9v11.5M3.5 13.5h17M12 9C10 5 6.5 5 6.5 7.3S12 9 12 9c2-4 5.5-4 5.5-1.7S12 9 12 9"/>',
  business: '<rect x="3" y="6" width="18" height="12.5" rx="1.5"/><circle cx="8.5" cy="11" r="2"/><path d="M13 10.5h5M13 14h5M5.8 15.5h5.4"/>',
  digital: '<rect x="7" y="3" width="10" height="18" rx="2"/><path d="M11 18h2"/>',
};
const CAT_TINT = { cards: '#F9D7D2', invites: '#FBE3A0', table: '#D3DEF3', tags: '#E6DCF3', desk: '#DCE6CB', wrap: '#F9D3BC', business: '#E6E0D3', digital: '#CFE8E2' };
const catIcon = id => svgIcon(`<g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${CAT_ICON[id]}</g>`);

const CAT_ART = { gifting: 'gifting', cards: 'cards', invites: 'invites', table: 'table', tags: 'tags', planning: 'planning', editorial: 'editorial', wrap: 'wrap', business: 'business', digital: 'digital' };
const catArt = id => `assets/icons/cat-${CAT_ART[id] || 'desk'}.webp`;

/* collections: a shelf for projects (Weddings, Holidays…), plus favourites; kept in this browser */
const Colls = {
  KEY: 'letterstage.collections',
  list() { try { const v = JSON.parse(localStorage.getItem(this.KEY)); if (Array.isArray(v)) return v; } catch { } return [{ id: 'weddings', name: 'Weddings' }, { id: 'parties', name: 'Parties & gatherings' }, { id: 'holidays', name: 'Holidays' }, { id: 'personal', name: 'Personal' }]; },
  save(v) { try { localStorage.setItem(this.KEY, JSON.stringify(v)); } catch { } },
  add(name) { const v = this.list(), c = { id: 'c' + pid(), name }; v.push(c); this.save(v); return c; },
  name(id) { return id === 'fav' ? 'Favourites' : this.list().find(c => c.id === id)?.name; },
};
const heartSvg = () => svgIcon('<path d="M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.4 4.3 4.3 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>');
const folderSvg = () => svgIcon('<path d="M3.5 7.5A1.5 1.5 0 0 1 5 6h4l2 2h8a1.5 1.5 0 0 1 1.5 1.5v8A1.5 1.5 0 0 1 19 19H5a1.5 1.5 0 0 1-1.5-1.5z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>');
function setFilter(f) { App.filter = f || null; renderHome(); }
// logo, Your projects and the editor's back arrow: always the full studio home, never a collection or Ooh Butter
function goHome() {
  App.filter = null;
  if (App.view === 'editor' && history.state?.ls === 'editor') { history.back(); return; } // popstate renders home
  if (location.hash) history.replaceState(null, '', location.pathname + location.search);
  renderHome();
}
function buildSidebar() {
  const box = $('#side-cats'); box.innerHTML = '';
  for (const c of CATEGORIES) box.append(el('button', { type: 'button', class: 'side-link', 'data-cat': c.id, onclick: () => App.view === 'new' && NP.mode === 'new' ? (NP.cat = c.id, NP.step = 'pieces', renderNew()) : openShelf(c.id) }, [catIcon(c.id), c.name]));
  const cb = $('#side-colls'); cb.innerHTML = '';
  const n = id => App.projects.filter(p => id === 'fav' ? p.fav : p.coll === id).length;
  const link = (id, name, icon) => el('button', { type: 'button', class: 'side-link' + (App.view === 'home' && App.filter === id ? ' on' : ''), onclick: () => setFilter(App.filter === id ? null : id) }, [icon, name, n(id) ? el('span', { class: 'count', text: n(id) }) : null]);
  cb.append(link('fav', 'Favourites', heartSvg()), ...Colls.list().map(c => link(c.id, c.name, folderSvg())));
  const add = el('button', { type: 'button', class: 'side-link add', onclick: () => {
    const inp = el('input', { type: 'text', placeholder: 'Name', 'aria-label': 'New collection name', maxlength: 32 });
    const ok = () => { const v = inp.value.trim(); if (v) { const c = Colls.add(v); toast(`Added “${v}”. Use ••• on a project to put it there.`); setFilter(c.id); } else buildSidebar(); };
    inp.onkeydown = e => { if (e.key === 'Enter') ok(); if (e.key === 'Escape') buildSidebar(); };
    add.replaceWith(el('div', { class: 'side-new' }, [inp, el('button', { type: 'button', class: 'btn sm', onclick: ok, text: 'Add' })])); inp.focus();
  } }, [svgIcon('<path d="M12 6v12M6 12h12" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>'), 'New collection']);
  cb.append(add);
}

const meta = p => p.example ? `Example · ${p.pieces.length} piece${p.pieces.length === 1 ? '' : 's'}`
  : `${p.shared ? `Shared with ${p.shared.members.length - 1 || 'nobody yet'} · ` : ''}${p.pieces.length} piece${p.pieces.length === 1 ? '' : 's'} · edited ${ago(p.updatedAt)}`;

// A flat-lay photo of a project: its pieces scattered on a linen tablecloth.
const layCache = new Map();
function flatLay(p, w = 640, h = 480, bg = '#fff') {
  const list = p.pieces.filter(pc => pc.design && !FORMAT[pc.formatId].digital).slice(0, 5);
  const key = `${p.id}:${w}:${bg}:${list.map(x => x.id + (x.rev || 0) + (x.shape || '')).join(',')}`;
  if (layCache.has(key)) return layCache.get(key);
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
  x.fillStyle = bg; x.fillRect(0, 0, w, h); // white like the rest of the studio (Dec 29, Jana: "Make it all white")
  const area = pc => { const gg = geom(pieceFormat(pc)); return gg.W * gg.H; };
  const under = pc => ['envelope', 'wrap', 'ribbon'].includes(FORMAT[pc.formatId].kind) ? 1 : 0;
  const sorted = [...list].sort((a, b) => under(a) - under(b) || area(b) - area(a));
  const spots = w / h > 1.6
    ? [[0.36, 0.52, -6, 0.86], [0.62, 0.5, 5, 0.8], [0.86, 0.56, -4, 0.6], [0.13, 0.42, 9, 0.5], [0.5, 0.86, -11, 0.4]]
    : [[0.32, 0.5, -6, 0.66], [0.66, 0.46, 5, 0.6], [0.84, 0.76, -4, 0.42], [0.14, 0.2, 10, 0.36], [0.52, 0.88, -12, 0.32]];
  for (let i = sorted.length - 1; i >= 0; i--) {
    const pc = sorted[i], f = pieceFormat(pc), [sx, sy, rot, sz] = spots[i];
    const t = thumbnail(f, pc.design, 'outside', 360, false), s = sz * h / Math.max(t.width, t.height * 1.05);
    x.save(); x.translate(sx * w, sy * h); x.rotate(rot * Math.PI / 180);
    x.shadowColor = 'rgba(25,40,90,.22)'; x.shadowBlur = h * 0.04; x.shadowOffsetY = h * 0.018;
    x.drawImage(t, -t.width * s / 2, -t.height * s / 2, t.width * s, t.height * s); x.restore();
  }
  const url = c.toDataURL('image/jpeg', 0.86); layCache.set(key, url); return url;
}

// NEW stays on a few shelves only, so the word still means something (Dec 2026 audit): swap ids here
const NEW_NOW = new Set(['seasons', 'vision', 'mailclub']);
/* ---------- Studio home, Dec 28 design standard: Finished suites, Your projects, This month, Start with a format ---------- */
// Finished suites: ready-made sets shown as finished suites (the two featured ones lead; Browse all opens every set)
const FEATURED_SUITES = ['wedding-suite']; // Cocktail hour joins when its set exists; no stand-in
const EXAMPLE_ART = { 'Garden supper': 'assets/studio/jana/garden-supper.webp', 'Jana’s 50th': 'assets/studio/jana/janas-50th.webp' }; // Jana's own paintings
const SUITE_ART = { 'wedding-suite': 'assets/studio/jana/wedding-suite.webp' }; // Jana's own paintings
const suitePreview = new Map();
function suiteProject(c) {
  if (!suitePreview.has(c.id)) suitePreview.set(c.id, { id: 'suite-' + c.id, name: c.name, pieces: c.formats.filter(f => FORMAT[f]).map((f, i) => Object.assign(newPiece(f, c.style || 'garden'), { id: `s-${c.id}-${i}` })) });
  return suitePreview.get(c.id);
}
function browseSets() {
  track('suites_browse_all', {}); openNew('new'); Object.assign(NP, { step: 'pieces', cat: 'popular' }); renderNew(); window.scrollTo(0, 0);
  setTimeout(() => $('.sets-row')?.scrollIntoView({ block: 'start' }), 60);
}
function suitesSec() {
  const box = $('#suites'), row = $('#suite-row'); if (!box) return;
  const sets = FEATURED_SUITES.map(id => shownSets().find(c => c.id === id)).filter(Boolean);
  box.hidden = !!App.filter || !sets.length; row.innerHTML = ''; if (box.hidden) return;
  const pic = src => el('img', { class: 'suite-pic', src, alt: '', width: 960, height: 800, loading: 'lazy', decoding: 'async' });
  for (const c of sets) {
    const p = suiteProject(c), n = p.pieces.length;
    row.append(el('button', { type: 'button', class: 'suite-card', 'aria-label': `${c.name}, ${n} pieces. Personalise this suite`, onclick: () => { track('suite_opened', { set: c.id, from: 'home' }); openSuitePage(c, 'home'); } }, [
      SUITE_ART[c.id] ? pic(SUITE_ART[c.id]) : el('span', { class: 'suite-pic art-slot', 'aria-hidden': 'true' }),
      el('span', { class: 'suite-txt' }, [el('b', { text: c.name }), el('small', { text: `${n} pieces` })])]));
  }
  // Cocktail hour waits until its set exists (Jana's painting is kept in assets/studio/jana/cocktail-hour.webp)
}
// Try an example: the two example suites, shown once. Personalise opens a copy, so the example stays as it is.
function personalise(p, from = 'home') { const c = copyProject(p); c.name = p.name; Store.save(c); track('example_personalised', { from }); openProject(c); toast(`This is your own copy of “${p.name}”. The example stays as it was.`); }
function exampleStrip() {
  const box = $('#ex-strip'); if (!box) return;
  const q = ($('#proj-search')?.value || '').trim();
  // an example hides once there is a saved project of the same name (a personalised copy), so it shows only once
  const mineNames = new Set(App.projects.filter(p => !p.example).map(p => p.name));
  const ex = App.projects.filter(p => p.example && p.pieces.some(x => x.design) && !mineNames.has(p.name));
  box.innerHTML = ''; box.hidden = !!App.filter || !!q || !ex.length || (SIMPLE_HOME && App.projects.some(p => !p.example));
  if (box.hidden) return;
  box.append(el('h3', { class: 'try-h', text: 'Try an example' }), el('div', { class: 'try-list' }, ex.map(p => el('article', { class: 'try-card', onclick: () => personalise(p) }, [
    EXAMPLE_ART[p.name] ? el('img', { class: 'try-pic', src: EXAMPLE_ART[p.name], alt: '', width: 900, height: 600, loading: 'lazy', decoding: 'async' })
      : el('span', { class: 'try-pic art-slot', 'aria-hidden': 'true' }), // waits for Jana's own painting
    el('div', { class: 'try-txt' }, [el('b', { text: p.name }), el('small', { text: `${p.pieces.length} pieces` }),
      el('button', { type: 'button', class: 'link try-go', 'aria-label': `Personalise ${p.name}: opens your own copy`, onclick: e => { e.stopPropagation(); personalise(p); }, text: 'Personalise →' })])]))));
}


// The Vision board shelf opens the vision board page itself (word, wishes and paper animals); its separate pieces
// (board page, word cards, goal cards) are still a tap away from that page and in the pieces step.
function openShelf(id) {
  if (id === 'vision') { track('vision_shelf_opened', {}); location.href = 'vision/'; return; }
  openNew('new', id);
}
// ?simple: Jana's simpler cut of the home, kept beside the full version until she picks one
const SIMPLE_HOME = new URLSearchParams(location.search).get('home') !== 'full'; // Jana picked the simpler home (Dec 29); ?home=full shows the fuller one
/* ---------- New landing, Dec 29 (Jana's mockup "Make a little magic."): hero, On your desk, Explore the paper shop ----------
   ?home=prev shows the earlier simple home beside it until she picks. Pictures are Jana's own paintings only. */
const LANDING = !['prev', 'full'].includes(new URLSearchParams(location.search).get('home'));
const SHOP_URL = 'shop/'; // the paper shop page (built in its own task); agreed in .task-notes/paper-shop-route.md
const LANDING_HERO = null; // Jana's own hero painting, when she sends it (e.g. 'assets/studio/jana/landing-hero.webp')
function landingArt() {
  if (LANDING_HERO) return LANDING_HERO;
  const d = new Date(), m = d.getMonth(), day = d.getDate();
  return (m === 11 && day >= 26) || (m === 0 && day <= 6) ? 'assets/studio/jana/landing-new-years-eve.webp' : 'assets/studio/jana/landing-scissors-and-paper.webp';
}
// the shop page may not exist yet: until it does, Invitations opens the Invitations format instead
let shopOK = null, shopCheck = null;
function checkShop() { if (!shopCheck) shopCheck = fetch(SHOP_URL, { method: 'HEAD', cache: 'no-store' }).then(r => r.ok).catch(() => false).then(ok => (shopOK = ok)); return shopCheck; }
function renderLanding() {
  const hero = $('#landing-hero'), desk = $('#desk-sec'), shop = $('#shop-sec'); if (!hero || !desk || !shop) return;
  const off = !!App.filter; hero.hidden = off; shop.hidden = off;
  const pic = $('#landing-pic');
  if (typeof PrintShop !== 'undefined') PrintShop.heroPic(pic); else { const src = landingArt(); if (pic.getAttribute('src') !== src) pic.src = src; }
  $('#landing-beta').href = $('#beta-join').href;
  // On your desk: the 3 most recent projects (swipe on a phone), Start fresh beside them, View all opens the full list
  const mine = App.projects.filter(p => !p.example).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
  const all = !!App.allProjects && mine.length > 0;
  desk.hidden = off || all; desk.innerHTML = '';
  const ps = $('#projects-sec'), ex = $('#ex-strip');
  if (ps) { ps.hidden = off ? false : !all; desk.after(ps); }
  if (ex) (ps || desk).after(ex);
  if (!desk.hidden) {
    const viewAll = mine.length ? el('button', { type: 'button', class: 'link sec-link', onclick: () => { track('landing_view_all', {}); App.allProjects = true; renderHome(); $('#projects-sec')?.scrollIntoView({ block: 'start' }); }, text: 'View all →' }) : null;
    const go = p => { track('landing_continue', {}); openProject(p); };
    const card = p => el('article', { class: 'desk-card', tabindex: 0, role: 'button', 'aria-label': `Continue ${p.name}`, onclick: () => go(p), onkeydown: e => { if (e.key === 'Enter') go(p); } }, [
      el('div', { class: 'desk-art', 'aria-hidden': 'true' }, [el('span', { class: 'desk-tag', text: 'In progress' }), lazyImg({ alt: '', width: 480, height: 360 }, () => flatLay(p, 480, 360, '#EDE8FA'), projectNeeds(p))]),
      el('div', { class: 'desk-txt' }, [el('h3', { text: p.name }), el('small', { text: `${p.pieces.length} piece${p.pieces.length === 1 ? '' : 's'}` }), el('span', { class: 'desk-go', text: 'Continue →' })])]);
    const fresh = el('button', { type: 'button', class: 'desk-new', onclick: () => { track('landing_start_fresh', {}); openNew('new'); } }, [
      svgIcon('<path d="M12 4v16M4 12h16" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>'), el('span', { text: 'Start fresh' })]);
    desk.append(el('div', { class: 'sec-head desk-head' }, [el('h2', { class: 'proj-h', id: 'desk-h', text: 'On your desk' }), viewAll]),
      el('div', { class: 'desk-row' + (mine.length ? '' : ' empty') }, [mine.length ? el('div', { class: 'desk-list' }, mine.slice(0, 3).map(card)) : null, fresh]));
  }
  // Explore the paper shop (V2, Dec 30): two shelf tiles with her own paintings, then Ready to print (her First Edition cards)
  $('#ps-ready')?.remove();
  if (!shop.hidden) {
    shop.innerHTML = '';
    const vy = new Date().getMonth() === 11 ? new Date().getFullYear() + 1 : new Date().getFullYear();
    const inv = PrintShop.tile('invitations', 'Invitations →', () => { track('landing_shop', { card: 'invitations' }); Shop.openGroup('invitations'); });
    const vis = PrintShop.tile('vision', `${vy} vision board →`, () => track('landing_shop', { card: 'vision' }), 'vision/');
    shop.append(el('div', { class: 'sec-head' }, [el('h2', { class: 'proj-h', id: 'shop-h', text: 'Explore the paper shop' })]), el('div', { class: 'shop-grid' }, [inv, vis]));
    const ready = PrintShop.readyShelf(); if (ready) shop.after(ready);
  }
}
function renderHome() {
  if (App.view === 'editor' || App.view === 'suite') { flushSave(); forgetOpen(); } // back in the studio on purpose: a reload stays here
  show('home'); buildSidebar();
  document.body.classList.toggle('simple-home', SIMPLE_HOME);
  for (const id of ['continue', 'made-strip', 'vision-spot']) { const b = $('#' + id); if (b) { b.innerHTML = ''; b.hidden = true; } }
  const cats = $('#home-cats'); cats.innerHTML = ''; cats.hidden = !!App.filter;
  for (const c of (SIMPLE_HOME ? CATEGORIES.slice(0, 6) : CATEGORIES)) cats.append(el('button', { type: 'button', class: 'fmt-btn', role: 'listitem', onclick: () => openShelf(c.id) }, [el('img', { src: catArt(c.id), alt: '', loading: 'lazy', decoding: 'async' }), el('span', { text: c.name }), null]));
  $('.cats-head').hidden = !!App.filter;
  suitesSec(); Season.month();
  exampleStrip();
  renderProjectGrid();
  if (typeof Life !== 'undefined') Life.homeStrip(); // dates and club days coming up
  Season.merge?.(); // the New Year reminder joins the New Year's Eve card
  if (SIMPLE_HOME) { // projects come straight after the studio title; suites wait until there are two real ones
    const ps = $('#projects-sec'), bar = $('#view-home .beta-bar'); if (ps && bar && bar.nextElementSibling !== ps) bar.after(ps);
    const su = $('#suites'); if (su && $$('#suite-row .suite-card').length < 2) su.hidden = true;
  }
  document.body.classList.toggle('landing', LANDING);
  if (LANDING) renderLanding();
  if (typeof Account !== 'undefined') Account.paint();
}
function renderProjectGrid() {
  const q = ($('#proj-search').value || '').trim().toLowerCase(), sort = $('#proj-sort').value, F_ = App.filter;
  let list = App.projects.filter(p => (!F_ || (F_ === 'fav' ? p.fav : p.coll === F_)) && (!q || p.name.toLowerCase().includes(q) || p.pieces.some(x => x.name.toLowerCase().includes(q))));
  list.sort(sort === 'name' ? (a, b) => a.name.localeCompare(b.name) : sort === 'new' ? (a, b) => (b.createdAt || 0) - (a.createdAt || 0) : (a, b) => b.updatedAt - a.updatedAt);
  const h = $('#proj-h'); h.innerHTML = '';
  const mine = App.projects.filter(p => !p.example && (!F_ || (F_ === 'fav' ? p.fav : p.coll === F_))).length;
  h.append(F_ ? Colls.name(F_) || 'Projects' : 'Your projects', F_ ? el('button', { type: 'button', class: 'link clear', onclick: () => setFilter(null), text: 'Show all' }) : '');
  let n = $('#proj-n'); if (!n) { n = el('span', { id: 'proj-n', class: 'proj-n' }); h.after(n); }
  n.textContent = `${mine} saved`;
  // search and sort once the collection is big enough to need them (or while a search is typed)
  // the simpler home shows the 3 most recent projects and "See all"; search and sort live on the full list (Dec 29)
  const short = SIMPLE_HOME && !F_ && !q && !App.allProjects && mine > 3;
  $('#view-home .section-head .tools').hidden = short || (mine < 7 && !q);
  const grid = $('#projects'); grid.innerHTML = '';
  searchIdeas(q, grid);
  $('#projects-empty').hidden = true;
  // examples are not saved projects: they sit under Try an example, and come up here only in a search
  if (!q) list = list.filter(p => !p.example);
  $('#np-row').classList.toggle('is-empty', !mine && !F_);
  if (short) list = list.slice().sort((a, b) => b.updatedAt - a.updatedAt).slice(0, 3);
  for (const p of list) grid.append(projectCard(p));
  let more = $('#proj-more'); if (!more) { more = el('button', { type: 'button', id: 'proj-more', class: 'link proj-more' }); grid.after(more); }
  more.hidden = !SIMPLE_HOME || F_ || q || mine <= 3;
  more.textContent = App.allProjects ? 'Show recent only' : `See all ${mine} →`;
  more.onclick = () => { App.allProjects = !App.allProjects; if (LANDING) { renderHome(); if (!App.allProjects) $('#desk-sec')?.scrollIntoView({ block: 'start' }); return; } renderProjectGrid(); if (!App.allProjects) $('#projects-sec')?.scrollIntoView({ block: 'start' }); };
  if (q && !list.length) grid.append(el('p', { class: 'no-match', text: `No projects match “${q}”.` }));
  else if (F_ && !list.length) grid.append(el('p', { class: 'no-match', text: F_ === 'fav' ? 'Tap the heart on a project to keep it here.' : 'Nothing here yet. Use ••• on a project to move it into this collection.' }));
  exampleStrip();
}
// Searching the studio also finds themes and ready-made sets: "bunny" or "eggs" brings up Easter.
const searchHay = (...parts) => parts.filter(Boolean).join(' ').toLowerCase();
function searchMatches(q) {
  const words = q.split(/\s+/).filter(w => w.length > 1), hit = hay => words.length && words.every(w => hay.includes(w) || (w.length > 3 && w.endsWith('s') && hay.includes(w.slice(0, -1))));
  if (q.length < 3) return { themes: [], sets: [] };
  const themes = [...WORLD_ORDER, ...EARLIER_THEMES].filter(k => STYLES[k] && hit(searchHay(STYLES[k].name, STYLES[k].words))).slice(0, 4);
  const sets = shownSets().filter(c => hit(searchHay(c.name, c.blurb, c.words))).slice(0, 3);
  return { themes, sets };
}
function startThemed(key, set) {
  openNew('new'); Object.assign(NP, { style: key, themed: true, step: 'pieces' });
  if (set) { NP.set = set; NP.picked = [...set.formats]; NP.details = set.details ? { ...DETAILS_DEFAULT } : null; }
  renderNew(); window.scrollTo(0, 0);
}
function searchIdeas(q, grid) {
  let box = $('#search-ideas'); if (!box) { box = el('section', { id: 'search-ideas', class: 'search-ideas', 'aria-live': 'polite' }); grid.before(box); }
  box.innerHTML = ''; const m = searchMatches(q); box.hidden = !m.themes.length && !m.sets.length; if (box.hidden) return;
  box.append(el('h3', { class: 'si-h', text: `Themes and sets for “${q}”` }),
    el('div', { class: 'si-row' }, [
      ...m.themes.map(k => { const t = themeTile(k); t.classList.add('si-theme'); t.onclick = () => { track('search_theme', { theme: k }); startThemed(k); }; t.append(el('small', { text: 'Theme' })); return t; }),
      ...m.sets.map(c => el('button', { type: 'button', class: 'coll si-set', onclick: () => { track('search_set', { set: c.id }); startThemed(c.style || 'garden', c); } }, [
        el('div', { class: 'coll-art' }, c.formats.slice(0, 4).map(id => el('img', { src: thumbnail(FORMAT[id], buildDesign(FORMAT[id], c.style || 'garden'), 'outside', 90).toDataURL(), alt: '' }))),
        el('b', { text: c.name }), el('small', { text: 'Ready-made set' })]))]));
}
function newTile() {
  const go = () => openNew('new', undefined, App.filter && App.filter !== 'fav' ? App.filter : null);
  return el('article', { class: 'proj new-tile', tabindex: 0, role: 'button', 'aria-label': 'New project', onclick: go, onkeydown: e => { if (e.key === 'Enter') go(); } }, [
    el('div', { class: 'sc-y', style: 'height:100%' }, [el('div', { class: 'sc-x' }, [el('span', { class: 'dash' }), el('span', { class: 'plus-o', text: '+' }), el('b', { text: 'New project' }), el('i', { text: 'Create something new' })])])]);
}

function copyProject(p) {
  const c = clone(p); delete c.shared; c.id = pid(); c.name = p.name + ' (copy)'; c.example = false; c.pieces.forEach(x => x.id = pid()); c.createdAt = c.updatedAt = Date.now();
  App.projects.push(c); Store.save(c); return c;
}
// New project: the things already made here, each a starting point. Picking one opens a copy; the original stays as it is.
function madeShelf() {
  const made = App.projects.filter(p => !p.example && !p.shared && p.pieces.some(x => x.design)).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0)).slice(0, 8);
  if (NP.mode === 'add' || !made.length) return null;
  return el('section', { class: 'made', 'aria-label': 'Start from something you made' }, [
    el('h2', { class: 'new-h2 sm', text: 'Start from something you made' }),
    el('p', { class: 'new-sub', text: 'This opens a copy, so your original stays as it is.' }),
    el('div', { class: 'made-row' }, made.map(p => el('button', { type: 'button', class: 'coll', 'aria-label': `Start from a copy of ${p.name}`, onclick: () => { const c = copyProject(p); track('started_from_made', { pieces: c.pieces.length }); openProject(c); } }, [
      el('img', { src: flatLay(p, 360, 220), alt: '' }), el('b', { text: p.name }), el('small', { text: `${p.pieces.length} piece${p.pieces.length === 1 ? '' : 's'}` })])))]);
}

function projectCard(p) {
  const heart = el('button', { type: 'button', class: 'heart' + (p.fav ? ' on' : ''), 'aria-label': p.fav ? 'Remove from favourites' : 'Add to favourites', 'aria-pressed': String(!!p.fav), onclick: e => { e.stopPropagation(); p.fav = !p.fav; Store.save(p); renderHome(); } }, heartSvg());
  const dots = el('button', { type: 'button', class: 'dots', 'aria-label': `More for ${p.name}`, text: '•••' });
  dots.onclick = e => {
    e.stopPropagation();
    popMenu(dots, [
      [p.fav ? 'Remove from favourites' : 'Add to favourites', () => { p.fav = !p.fav; Store.save(p); renderHome(); }],
      ...Colls.list().filter(c => c.id !== p.coll).map(c => [`Move to ${c.name}`, () => { p.coll = c.id; Store.save(p); renderHome(); toast(`Moved to ${c.name}`); }]),
      ...(p.coll ? [[`Take out of ${Colls.name(p.coll) || 'collection'}`, () => { delete p.coll; Store.save(p); renderHome(); }]] : []),
      ...(p.shared || INVITE_ON ? [[p.shared ? 'People and invite links' : 'Invite people', () => Share.open(p)]] : []),
      ['Duplicate', () => { copyProject(p); renderHome(); }],
      ['Download a copy', () => exportProject(p)],
      p.shared ? [p.shared.role === 'owner' ? 'Delete for everyone' : 'Leave project', () => Share.leaveOrDelete(p), 'danger'] : ['Delete project', () => {
        App.projects = App.projects.filter(x => x !== p); renderHome();
        let undone = false; const t = setTimeout(() => { if (!undone) Store.remove(p.id); }, 6000);
        toast(`Deleted “${p.name}”`, { label: 'Undo', fn: () => { undone = true; clearTimeout(t); App.projects.push(p); renderHome(); } });
      }, 'danger'],
    ]);
  };
  return el('article', { class: 'proj', tabindex: 0, onclick: () => openProject(p), onkeydown: e => { if (e.key === 'Enter' && e.target === e.currentTarget) openProject(p); } }, [heart,
    el('div', { class: 'sc-y' }, [el('div', { class: 'sc-x' }, [
      (() => { // the project's own first piece, as its maker designed it; empty if nothing is designed yet
        const pc = p.pieces.find(x => x.design && !FORMAT[x.formatId]?.digital) || p.pieces.find(x => x.design);
        return el('div', { class: 'proj-art' + (pc ? ' own' : ' art-slot'), 'aria-hidden': 'true' }, pc ? [lazyImg({ alt: '' }, () => thumbnail(pieceFormat(pc), pc.design, 'outside', 240, false).toDataURL(), () => ensureDesign(pc.design))] : []);
      })(),
      el('div', { class: 'proj-meta' }, [el('div', {}, [el('h3', {}, [p.name, p.example ? el('i', { class: 'pill soft', text: 'Example' }) : null, p.shared ? el('i', { class: 'pill sh-pill', text: 'Shared' }) : null]), el('small', { text: meta(p) }), p.example ? null : el('button', { type: 'button', class: 'link proj-open', onclick: e => { e.stopPropagation(); openProject(p); }, text: 'Open project →' })]), el('span', { class: 'proj-sep', 'aria-hidden': 'true' }), el('em', { class: 'proj-count', text: `${p.pieces.length} piece${p.pieces.length === 1 ? '' : 's'}` }), p.shared ? Share.avatars(p) : null, dots]),
    ])])]);
}

/* ---------- new project / add pieces: one page, many pieces, straight into the editor ---------- */
const POPULAR = ['cal-month', 'invite', 'bifold', 'menu', 'placecard', 'jarlabel', 'bagtopper', 'wavyinvite', 'cloudrsvp', 'envelope', 'archtag', 'butterfly', 'ticket'];
const NP = { mode: 'new', picked: [], cat: 'popular', style: 'garden', set: null, details: null };

function openNew(mode = 'new', cat, coll = null) {
  NP.coll = coll; NP.link = null; // a club or an important date sets this after opening (js/clubs-dates.js)
  // choose a theme first, then what to make in it; coming from a format goes straight to the pieces
  Object.assign(NP, { group: 'all', completeDone: false, occ: null, from: null, q: '', step: mode === 'new' && !cat ? 'start' : 'pieces', // Phase 2: an occasion, a format or blank paper first (was the theme wall)
    themed: mode === 'add', mode, picked: [], cat: cat || 'popular', set: null, details: null, event: {}, style: mode === 'add' ? (suiteStyle(App.project) || 'garden') : 'garden' });
  show('new'); App.needLookArt?.();
  $('#new-title').textContent = mode === 'new' ? 'New project' : 'Add pieces';
  $('#np-name-row').hidden = mode !== 'new';
  $('#new-back').textContent = mode === 'new' ? '← Back to studio' : `← Back to ${App.project.name}`;
  if (mode === 'new') $('#np-name').value = '';
  renderNew();
}

const isOb = key => String(key).startsWith('ob-');
const obArt = () => Promise.all(Object.keys(ART).filter(k => k.startsWith('ob-')).map(ensureArt));
const themePic = (id, key, px) => thumbnail(FORMAT[id], buildDesign(FORMAT[id], key), 'outside', px, false);
function themeTile(key) {
  const st = STYLES[key], main = isOb(key) ? obMenuFormat(key) : 'invite', full = themePic('placecard', key, 200), card = document.createElement('canvas');
  card.width = full.width; card.height = full.height / 2; card.getContext('2d').drawImage(full, 0, -full.height / 2); // the front of the folded card
  return el('button', { type: 'button', class: 'theme' + (NP.themed && NP.style === key ? ' on' : ''), onclick: () => {
    NP.style = key; NP.themed = true; NP.step = 'pieces'; track('theme_picked', { theme: key }); renderNew(); window.scrollTo(0, 0);
  } }, [el('span', { class: 'stand' }, [el('img', { class: 't1', src: themePic(main, key, 300).toDataURL(), alt: '' }), el('img', { class: 't2', src: card.toDataURL(), alt: '' })]), el('b', { text: st.name })]);
}
function renderThemes() {
  const body = $('#new-body'); body.innerHTML = '';
  const book = el('div', { class: 'theme-grid' });
  const made = madeShelf(); if (made) body.append(made);
  body.append(el('h2', { class: 'new-h2', text: 'Choose a theme' }), el('p', { class: 'new-sub', text: 'Pick the one you like. Next you choose what to make, and every piece will match.' }),
    el('div', { class: 'theme-grid' }, WORLD_ORDER.map(themeTile)),
    el('h3', { class: 'theme-h', text: 'From the Ooh Butter! book' }), book,
    el('details', { class: 'earlier', ontoggle: e => { const g = e.target.querySelector('.theme-grid'); if (e.target.open && !g.childElementCount) g.append(...EARLIER_THEMES.map(themeTile)); } }, [el('summary', { text: 'Show the earlier themes' }), el('div', { class: 'theme-grid' })]),
    el('button', { type: 'button', class: 'btn ghost', onclick: () => { NP.style = 'blank'; NP.themed = true; NP.step = 'pieces'; renderNew(); window.scrollTo(0, 0); }, text: 'Start with blank paper instead' }));
  obArt().then(() => { if (book.isConnected) book.append(...OB_ORDER.map(themeTile)); });
}
function themeStrip() {
  const st = STYLES[NP.style] || STYLES.blank;
  return el('div', { class: 'theme-now' }, [el('img', { src: themePic(isOb(NP.style) ? obMenuFormat(NP.style) : 'invite', NP.style, 160).toDataURL(), alt: '' }),
    el('div', {}, [el('small', { text: 'Your theme' }), el('b', { text: st.name || 'Blank paper' })]),
    el('button', { type: 'button', class: 'btn ghost sm', onclick: () => { NP.step = 'theme'; renderNew(); window.scrollTo(0, 0); }, text: 'Change' })]);
}

function fmtTile(f) {
  const d = buildDesign(f, NP.style, NP.details), on = NP.picked.includes(f.id);
  const media = foldPreview(f, sideURLs(f, d, `fmt-${f.id}-${NP.style}`), 150, 108);
  // the tile holds two controls side by side: picking (the whole tile) and the small photo button
  const tile = el('div', { class: 'fmt-tile' + (on ? ' on' : '') });
  const pick = el('button', { type: 'button', class: 'fmt-pick', 'aria-pressed': String(on), 'aria-label': `${f.name}, ${f.size}`, onclick: () => {
    const has = NP.picked.includes(f.id);
    NP.picked = has ? NP.picked.filter(x => x !== f.id) : [...NP.picked, f.id];
    tile.classList.toggle('on', !has); pick.setAttribute('aria-pressed', String(!has));
    Preview.picked(tile, !has);
    syncNewFoot();
  } }, [
    media,
    el('span', { class: 'fmt-txt' }, [el('b', { text: f.name }), el('small', { text: f.size })]),
    el('span', { class: 'tick', 'aria-hidden': 'true' }),
  ]);
  tile.append(pick);
  return Preview.attach(tile, media, { key: f.id, name: f.name, picked: on, get flat() { return thumbnail(f, d, 'outside', 320); } });
}

function renderNew() {
  if (Journey.STEPS.has(NP.step)) return Journey.render(); // start, occasion, suite and Explore (js/journey.js)
  $('.new-foot').hidden = false; $('#new-title').hidden = false; $('#np-name-row').hidden = NP.mode !== 'new'; $('#new-title').textContent = NP.mode === 'new' ? 'New project' : 'Add pieces';
  const body = $('#new-body'), add = NP.mode === 'add'; body.innerHTML = '';
  $('#view-new').classList.toggle('pick-theme', NP.step === 'theme');
  document.body.dataset.npstep = NP.step; // phone: the bottom bar shows on the theme step, the Create bar on the pieces step
  if (!add) $('#new-back').textContent = NP.step === 'theme' ? '← All occasions' : NP.set && (NP.occ || NP.from === 'explore') ? '← Back to the suite' : NP.themed ? '← Back to looks' : '← All occasions';
  if (NP.step === 'theme') { $$('#side-cats .side-link').forEach(b => b.classList.remove('on')); renderThemes(); return; }
  // the book's paintings load when its themes are used, then the previews are drawn again
  if (isOb(NP.style) && !NP.obReady) obArt().then(() => { NP.obReady = true; if (App.view === 'new' && NP.step === 'pieces') renderNew(); });
  const append = (...kids) => body.append(...kids.filter(Boolean));
  $$('#side-cats .side-link').forEach(b => b.classList.toggle('on', b.dataset.cat === NP.cat));
  append(el('h2', { class: 'new-h2', text: add ? `What else does ${App.project.name} need?` : 'What do you want to make?' }),
    el('p', { class: 'new-sub', text: 'Pick as many as you like, then create. You can add more any time.' }), themeStrip(),
    // ready-made sets lead, as a row that swipes, in the theme just picked; single pieces follow (phone and laptop alike)
    !add && NP.cat === 'popular' ? el('section', { class: 'sets-row' }, [el('h2', { class: 'new-h2 sm', text: NP.themed && STYLES[NP.style]?.name ? `Ready-made sets in ${STYLES[NP.style].name}` : 'Ready-made sets' }),
      el('p', { class: 'new-sub', text: 'Every piece an occasion needs, picked for you.' }), el('div', { class: 'coll-row' }, shownSets().map(setTile))]) : null,
    !add && NP.cat === 'popular' ? el('h2', { class: 'new-h2 sm pieces-h', text: 'Or pick pieces one by one' }) : null,
    el('div', { class: 'cat-chips' }, [['popular', 'Popular'], ...CATEGORIES.map(c => [c.id, c.name])].map(([k, l]) => el('button', { type: 'button', class: 'chip' + (NP.cat === k ? ' on' : ''), onclick: () => { NP.cat = k; renderNew(); }, text: l }))),
    NP.cat === 'vision' && !add ? el('a', { class: 'vision-link', href: 'vision/' }, [el('b', { text: 'Looking for the vision board with the paper animals?' }), ' Make it on its own page, with your word and wishes →']) : null,
    NP.cat === 'gifting' ? foodFilters() : null,
    NP.cat === 'gifting' && NP.group === 'sets' ? el('div', { class: 'coll-grid food-sets' }, shownSets().filter(c => c.food).map(setTile))
      : el('div', { class: 'pick-grid' }, (NP.cat === 'popular' ? POPULAR.map(id => FORMAT[id]) : NP.cat === 'gifting' ? foodFormats().filter(f => !NP.group || NP.group === 'all' || f.group === NP.group) : FORMATS.filter(f => !f.hidden && (f.cat === NP.cat || f.also?.includes(NP.cat)))).map(fmtTile)),
    el('section', { class: 'complete-gift', id: 'np-complete', hidden: true }),
    el('section', { class: 'new-sec', id: 'np-looks' }));
  renderLooks();
  if (!add && NP.cat !== 'popular') body.append(el('section', { class: 'new-sec' }, [
    el('h2', { class: 'new-h2 sm', text: 'Or start from a ready-made set' }),
    el('p', { class: 'new-sub', text: 'Every piece an occasion needs, picked for you.' }),
    el('div', { class: 'coll-grid' }, shownSets().map(setTile)),
  ]));
  syncNewFoot();
  // the chip for the section you're in comes into view, so the page says where you are
  requestAnimationFrame(() => { const on = $('#view-new .cat-chips .chip.on'), row = on?.parentNode; if (row && on) row.scrollLeft = Math.max(0, on.offsetLeft - row.clientWidth / 2 + on.offsetWidth / 2); });
}

// A ready-made set: every piece picked at once, in the set's look unless a theme is already chosen.
function setTile(c) {
  const style = NP.themed ? NP.style : c.style || 'garden';
  const art = el('div', { class: 'coll-art' }, c.formats.slice(0, 4).map(id => el('img', { src: thumbnail(FORMAT[id], buildDesign(FORMAT[id], style), 'outside', 90).toDataURL(), alt: '' })));
  const tile = el('div', { class: 'coll-wrap' }, [el('button', { type: 'button', class: 'coll', onclick: () => {
    NP.set = c; NP.picked = [...c.formats]; NP.details = c.details ? { ...DETAILS_DEFAULT } : null; if (!NP.themed) NP.style = c.style || NP.style;
    track('set_picked', { set: c.id });
    renderNew(); $('#np-looks').scrollIntoView({ behavior: 'smooth', block: 'start' });
  } }, [art, el('b', { text: c.name }), el('small', { text: c.blurb })])]);
  return Preview.attach(tile, art, { key: 'set:' + c.id, name: c.name, get flat() { const k = document.createElement('canvas'); k.width = 400; k.height = 220; const x = k.getContext('2d'); [...art.querySelectorAll('img')].forEach((im, i, all) => { const w = 400 / (all.length + 0.4); x.drawImage(im, 30 + i * w * 0.95, 30 + (i % 2) * 12, w, w * im.naturalHeight / Math.max(1, im.naturalWidth)); }); return k; } });
}
// Quieter filters inside Food gifts. The pills scroll sideways on a phone; your picks stay picked.
function foodFilters() {
  NP.group ||= 'all';
  return el('div', { class: 'sub-pills', role: 'group', 'aria-label': 'Show food gifts for' }, FOOD_GROUPS.map(g => el('button', { type: 'button', class: 'pill' + (NP.group === g.id ? ' on' : ''), 'aria-pressed': String(NP.group === g.id), onclick: () => { NP.group = g.id; renderNew(); }, text: g.name })));
}
// After picking a food gift: finishing touches in the same look, added to the same project.
function renderComplete() {
  const box = $('#np-complete'); if (!box) return;
  const food = NP.picked.filter(id => FORMAT[id]?.cat === 'gifting' || FORMAT[id]?.also?.includes('gifting'));
  const ideas = NP.completeDone ? [] : completeFor(food);
  box.hidden = !ideas.length; box.innerHTML = '';
  if (!ideas.length) return;
  const add = ids => { NP.picked = [...new Set([...NP.picked, ...ids])]; track('complete_gift_added', { n: ids.length }); renderNew(); };
  box.append(el('div', { class: 'cg-head' }, [el('h2', { class: 'new-h2 sm', text: 'Complete the gift' }), el('p', { class: 'new-sub', text: 'A few little finishing touches to make it yours.' })]),
    el('div', { class: 'cg-row' }, ideas.map(id => {
      const f = FORMAT[id], d = buildDesign(f, NP.style, NP.details);
      const pic = el('span', { class: 'cg-pic' }, [el('img', { src: thumbnail(f, d, 'outside', 120).toDataURL(), alt: '' })]);
      const item = el('div', { class: 'cg-item' }, [pic, el('b', { text: f.name }), el('small', { text: f.size }),
        el('button', { type: 'button', class: 'btn ghost sm', 'aria-label': `Add ${f.name}`, onclick: () => add([id]), text: 'Add' })]);
      return Preview.attach(item, pic, { key: id, name: f.name, get flat() { return thumbnail(f, d, 'outside', 320); } });
    })),
    el('div', { class: 'row cg-foot' }, [
      ideas.length > 1 ? el('button', { type: 'button', class: 'btn sm', onclick: () => add(ideas), text: `Add all ${ideas.length}` }) : null,
      el('button', { type: 'button', class: 'link', onclick: () => { NP.completeDone = true; renderComplete(); }, text: 'Continue without adding' })]));
}

function renderLooks() {
  const sec = $('#np-looks'); if (!sec) return; sec.innerHTML = '';
  if (!NP.details) {
    NP.event ||= {};
    const form = el('div', { class: 'detail-form' });
    for (const [k, label, ph] of EVENT_FIELDS)
      form.append(el('label', { class: 'field' }, [el('span', { text: label }), el('input', { type: k === 'email' ? 'email' : 'text', value: NP.event[k] || '', placeholder: ph, 'aria-label': label, oninput: e => { NP.event[k] = e.target.value; } })]));
    sec.append(el('h2', { class: 'new-h2 sm', text: 'Your event details (optional)' }),
      el('p', { class: 'new-sub', text: 'Typed once for every piece. Each starts with your date, place and names instead of sample words. Change them later from the Text tab.' }), form);
  }
  if (NP.details) {
    const form = el('div', { class: 'detail-form' });
    for (const [k, label] of [['company', 'Business name'], ['name', 'Your name'], ['title', 'Role'], ['email', 'Email'], ['web', 'Website'], ['phone', 'Phone']])
      form.append(el('label', { class: 'field' }, [el('span', { text: label }), el('input', { type: 'text', value: NP.details[k], 'aria-label': label, oninput: e => { NP.details[k] = e.target.value; } })]));
    sec.append(el('h3', { class: 'dlg-sub', text: 'Your details, typed once for every piece' }), form);
  }
}

function syncNewFoot() {
  renderComplete();
  const box = $('#np-picked'), n = NP.picked.length, add = NP.mode === 'add'; box.innerHTML = '';
  if (!n) box.append(el('span', { text: 'Nothing picked yet' }));
  for (const id of NP.picked) box.append(el('button', { type: 'button', class: 'chip', title: 'Remove', onclick: () => { NP.picked = NP.picked.filter(x => x !== id); renderNew(); } }, [FORMAT[id].name, el('b', { text: '✕' })]));
  const go = $('#np-create'); go.disabled = !n;
  go.textContent = add ? (n ? `Add ${n} piece${n === 1 ? '' : 's'} →` : 'Add pieces →') : (n ? `Create project · ${n} piece${n === 1 ? '' : 's'} →` : 'Create project →');
}

// Pieces for the picked formats; a matchbox brings its drawer and a bottle label its back label.
function newPieces(ids, style, details) {
  const out = [];
  for (const id of ids) {
    const name = NP.set?.names?.[id], pc = newPiece(id, style, name, details);
    out.push(pc);
    for (const pid2 of FORMAT[id].pair || []) if (!ids.includes(pid2)) out.push(newPiece(pid2, style, `${name || FORMAT[id].name} · ${FORMAT[pid2].name.replace(/^(Matchbox|Bottle) /, '').toLowerCase()}`, details));
  }
  return out;
}

function createFromNew() {
  if (!NP.picked.length) return;
  if (NP.mode === 'new') {
    const ev = Object.fromEntries(Object.entries(NP.event || {}).map(([k, v]) => [k, v.trim()]).filter(([, v]) => v));
    if (Object.keys(ev).length) { NP.details = { ...(NP.details || {}), event: ev }; trackEd('event_details_added', { fields: Object.keys(ev).length }); }
    const name = $('#np-name').value.trim() || (ev.occasion ? ev.occasion[0].toUpperCase() + ev.occasion.slice(1) : '') || NP.set?.name || 'Untitled project';
    const p = { id: pid(), name, createdAt: Date.now(), updatedAt: Date.now(), coll: NP.coll || undefined, details: NP.details || undefined, theme: NP.style !== 'blank' ? NP.style : undefined, pieces: newPieces(NP.picked, NP.style, NP.details), ...(NP.link || {}) };
    App.projects.push(p); Store.save(p);
    track('template_picked', { template: NP.set?.id || NP.style, look: NP.style, pieces: NP.picked.length, from: NP.set ? 'ready-made set' : 'new project' });
    NP.picked.forEach(f => trackPremium('format', f, 'new project')); trackPremium('look', NP.style, 'new project');
    openProject(p);
  } else {
    const added = newPieces(NP.picked, NP.style, App.project.details);
    App.project.pieces.push(...added); touch(); openPiece(added[0]);
    toast(`Added ${added.length} piece${added.length === 1 ? '' : 's'}${suiteStyle(App.project) === NP.style ? ' to match your suite' : ''}`);
  }
}

/* ---------- open a project: straight into the editor ---------- */
async function openProject(p) {
  // an example is never changed itself: opening one makes your own copy, saved like any project (Dec 29)
  if (p.example) { personalise(p); return; }
  App.project = p; App.edMode = null; registerLooks(p); await loadUploads(p); Suite.link(p); if (Suite.fill(p).size) touch(p);
  if (!p.pieces.length) { openNew('add'); return; }
  openPiece(p.pieces.find(x => x.id === p.lastPiece) || p.pieces[0]);
}
function openPiece(pc) {
  App.piece = pc; App.project.lastPiece = pc.id; rememberOpen(App.project, pc);
  if (pc.design) ensureDesignArt(pc.design); // a drawing it uses is painted first
  if (!pc.design) { pc.styleKey ||= suiteStyle(App.project) || 'garden'; pc.design = buildDesign(pieceFormat(pc), pc.styleKey, App.project.details); touch(); }
  Suite.link(App.project); // a new piece's date, place and names follow the suite too
  openEditor(); Share.entered();
}

/* ======================================================================
   Editor
   ====================================================================== */
const texCanvas = { inside: document.createElement('canvas'), outside: document.createElement('canvas') };
const ed = { canvas: null, ctx: null, sc: 1, ox: 0, oy: 0, drag: null, dpr: 1, zoom: 1, panX: 0, panY: 0, fit: 0, pointers: new Map(), space: false };
const hist = { past: [], future: [], cur: '' };
const F = () => pieceFormat(App.piece);
const F0 = () => App.piece ? pieceFormat(App.piece) : null;
const D = () => App.piece.design;

function openEditor() {
  const was = App.view === 'editor';
  if (history.state?.ls !== 'editor') history.pushState({ ls: 'editor' }, '');
  show('editor');
  const pc = App.piece, f = F();
  App.side = 'outside'; App.sel = null; App.inspGroup = null; ed.zoom = 1; ed.panX = 0; ed.panY = 0;
  hist.past = []; hist.future = []; hist.cur = JSON.stringify(pc.design);
  $('.ed-main').classList.remove('sheet-left', 'sheet-insp');
  if (!savePending) setSaveState('saved'); // it was read from where it is kept, so that is where it is saved
  const pj = $('#ed-proj'); pj.value = App.project.name;
  pj.oninput = () => { App.project.name = pj.value.trim() || 'Untitled project'; touch(); };
  pj.onkeydown = e => { if (e.key === 'Enter') pj.blur(); };
  const nm = $('#ed-name'); nm.value = pc.name; nm.oninput = () => { pc.name = nm.value || FORMAT[pc.formatId].name; touch(); renderStrip(); };
  nm.onkeydown = e => { if (e.key === 'Enter') nm.blur(); };
  $('#ed-format').textContent = `${f.name} · ${f.size}`;
  // the photo of the finished piece, once one exists for this format
  const photoOpts = { key: pc.formatId, name: FORMAT[pc.formatId].name, get flat() { return thumbnail(F(), pc.design, 'outside', 320); } };
  const pb = $('#ed-photo'); pb.hidden = !Preview.has(pc.formatId, photoOpts); pb.onclick = () => Preview.open(photoOpts);
  const names = sideNames(f);
  $$('[data-side]').forEach(b => { b.textContent = names[b.dataset.side]; });
  // a phone opens on the front alone, big enough to read; Both is one tap away
  if (isPhone() && App.both === undefined) App.both = false;
  syncSides();
  $('[data-mode="3d"]').textContent = f.digital ? 'Phone' : '3D';
  $('[data-mode="3d"]').hidden = !f.digital && !canWebGL(); // no 3D button where 3D can't work
  $('.seg.mode').hidden = $('[data-mode="3d"]').hidden; // and then no lone Flat button either
  $('#print-btn').textContent = isPhone() ? (f.digital ? 'Share' : 'Print or share') : (f.digital ? 'Send & share' : 'Print · Send · Use');
  if (!App.edMode) setEdMode(pc.styleKey === 'blank' ? 'free' : 'personalise', { build: false });
  else $('.ed-main').classList.toggle('personal', App.edMode === 'personalise');
  if (!was) Stage.attach($('#stage'));
  setMode(App.mode === '3d' && was ? '3d' : 'flat');
  rebuildGeometry(false);
  renderStrip(); buildLeft(); buildInspector(); renderCalNav(); updateHistUI(); drawEditor(); updateZoomUI();
  // the first time on a phone: say how editing works (the laptop says it in the side panel)
  if (isPhone() && !was) { let seen = null; try { seen = localStorage.getItem('letterstage.tapHint'); } catch { }
    if (!seen) setTimeout(() => { if (App.view !== 'editor' || $('.ed-main').classList.contains('sheet-left')) return; toast('Tap any words or pictures to change them.'); try { localStorage.setItem('letterstage.tapHint', '1'); } catch { } }, 700); }
}
// Shape or format changed: new dieline in 3D, new textures.
function rebuildGeometry(draw = true) {
  const f = F(), pc = App.piece;
  renderTextures();
  Stage.build(f, texCanvas.inside, texCanvas.outside);
  Stage.setThickness(gsmToMm(pc.gsm || f.paper.rec));
  if (App.mode === '3d' && !f.digital) { Stage.frameCamera(); if (Stage.isStatic(f)) Stage.applyPose(1); else { Stage.applyPose(0); Stage.play(2600); } }
  if (draw) { drawEditor(); renderStrip(); }
}

/* ---------- the pieces strip: every piece of the suite one tap away ---------- */
function renderStrip() {
  const s = $('#pieces-strip'); if (!s || !App.project) return; s.innerHTML = '';
  // theme prompting sits first, so it shows on a phone without scrolling
  s.append(el('button', { type: 'button', class: 'pc-chip tool look', title: 'Describe your theme in words or pictures', onclick: openLookMaker }, [svgIcon('<g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20l10-10"/><path d="M13 7l1-3 1 3 3 1-3 1-1 3-1-3-3-1z"/><path d="M19 14l.5 1.5L21 16l-1.5.5L19 18l-.5-1.5L17 16l1.5-.5z"/></g>'), el('span', { text: 'Describe your theme' })]));
  for (const pc of App.project.pieces) {
    const on = pc === App.piece;
    s.append(el('div', { class: 'pc-wrap' }, [
      el('button', { type: 'button', class: 'pc-chip' + (on ? ' on' : ''), title: on ? pc.name : `Edit ${pc.name}`, 'aria-current': on ? 'true' : null, onclick: () => { if (!on) openPiece(pc); } }, [el('img', { src: pieceThumb(pc, 120), alt: '' }), el('span', { text: pc.name })]),
      on ? el('button', { type: 'button', class: 'pc-more', title: 'Piece options', 'aria-label': `Options for ${pc.name}`, onclick: e => pieceMenu(e.currentTarget, pc) }, '⋯') : null,
    ]));
  }
  s.append(el('button', { type: 'button', class: 'pc-chip tool', onclick: () => openNew('add') }, [el('b', { text: '+' }), el('span', { text: 'Add piece' })]),
    el('button', { type: 'button', class: 'pc-chip tool', onclick: openSuite }, [svgIcon('<g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><path d="M3 15l9-4 9 4-9 4z"/><path d="M7 13V6l5-2v7M17 13V8l-5-4"/></g>'), el('span', { text: 'Preview suite' })]));
  requestAnimationFrame(() => s.querySelector('.pc-chip.on')?.scrollIntoView({ inline: 'nearest', block: 'nearest' }));
  Share.faces();
}
let stripTimer;
const refreshStripSoon = () => { clearTimeout(stripTimer); stripTimer = setTimeout(() => { const img = $('#pieces-strip .pc-chip.on img'); if (img && App.piece) img.src = pieceThumb(App.piece, 120); }, 700); };

function popMenu(anchor, items) {
  $$('.pop-menu').forEach(m => m.remove());
  const r = anchor.getBoundingClientRect();
  const m = el('div', { class: 'pop-menu', role: 'menu' }, items.map(([label, fn, cls]) => el('button', { type: 'button', role: 'menuitem', class: cls || '', onclick: () => { m.remove(); fn(); }, text: label })));
  document.body.append(m);
  const mh = m.offsetHeight, mw = m.offsetWidth;
  m.style.left = Math.max(8, Math.min(innerWidth - mw - 8, r.left)) + 'px';
  m.style.top = (r.top - mh - 6 > 8 ? r.top - mh - 6 : r.bottom + 6) + 'px';
  setTimeout(() => document.addEventListener('pointerdown', function off(e) { if (!m.contains(e.target)) { m.remove(); document.removeEventListener('pointerdown', off); } }), 0);
}
function pieceMenu(anchor, pc) {
  const p = App.project;
  popMenu(anchor, [
    ['Download a copy of this project', () => exportProject(p)],
    ['Duplicate piece', () => { const c = clone(pc); c.id = pid(); c.name = pc.name + ' (copy)'; p.pieces.splice(p.pieces.indexOf(pc) + 1, 0, c); touch(); openPiece(c); }],
    ['Delete piece', () => {
      const i = p.pieces.indexOf(pc); p.pieces.splice(i, 1); touch();
      if (p.pieces.length) openPiece(p.pieces[Math.max(0, i - 1)]); else renderHome();
      toast(`Removed “${pc.name}”`, { label: 'Undo', fn: () => { p.pieces.splice(i, 0, pc); touch(); App.project = p; openPiece(pc); } });
    }, 'danger'],
  ]);
}

/* ---------- phone sheets: tools and settings slide up under the canvas, never over it ---------- */
// Describe your theme, from the pieces strip: the Design tab with the words box ready
function openLookMaker() {
  App.edMode = 'free'; App.leftTab = 'templates'; buildLeft();
  const main = $('.ed-main');
  if (isPhone()) { main.classList.remove('sheet-insp'); main.classList.add('sheet-left'); $('#left').scrollTop = 0; }
  requestAnimationFrame(() => { if (!isPhone()) $('.lm')?.scrollIntoView({ block: 'nearest' }); $('#lm-text')?.focus({ preventScroll: true }); });
}
function closeSheets() {
  const m = $('.ed-main'); m.classList.remove('sheet-left', 'sheet-insp'); App.inspGroup = null;
  $$('#ctx-bar button[data-g]').forEach(b => b.classList.remove('on'));
}
function openInspGroup(g) {
  const m = $('.ed-main');
  if (App.inspGroup === g && m.classList.contains('sheet-insp')) { closeSheets(); return; }
  App.inspGroup = g; m.classList.remove('sheet-left'); m.classList.add('sheet-insp'); buildInspector();
}
function editText() {
  const it = selItem(); if (!it || it.type !== 'text') return;
  if (isPhone()) { App.inspGroup = null; openInspGroup('edit'); }
  const ta = $('#insp-text'); if (ta) { ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); }
}

function setMode(m) {
  // no 3D in this browser: stay on the flat view and say why (the phone preview for digital pieces still works)
  if (m === '3d' && !Stage.ready && !F().digital) {
    // three.js may still be on its way: 3D opens once it arrives
    toast('Getting the 3D view ready…');
    Stage.load().then(ok => { if (!ok) { no3d(); toast('3D isn’t available on this device. Preview suite shows your pieces laid flat.'); } else if (App.view === 'editor' && App.mode !== '3d') setMode('3d'); });
    m = 'flat';
  }
  if (m === '3d' && App.mode !== '3d' && App.view === 'editor') trackEd('view_3d_opened', {});
  App.mode = m;
  $$('[data-mode]').forEach(b => { b.classList.toggle('on', b.dataset.mode === m); b.setAttribute('aria-pressed', b.dataset.mode === m); });
  const f = F(), phone = f.digital && m === '3d';
  $('#flat-wrap').hidden = m !== 'flat'; $('#stage-wrap').hidden = m !== '3d' || f.digital; $('#phone-wrap').hidden = !phone;
  $('#side-seg').hidden = m !== 'flat' || !!f.oneSided;
  $('.ed-main').classList.toggle('mode3d', m === '3d');
  if (m === '3d') { App.sel = null; $('.ed-main').classList.remove('sheet-left', 'sheet-insp'); }
  Stage.setVisible(App.view === 'editor' && m === '3d' && !f.digital);
  if (phone) renderPhone();
  else if (m === '3d') { Stage.frameCamera(); Stage.setAutoRotate(App.spin); if (Stage.isStatic(f)) Stage.applyPose(1); else { Stage.applyPose(0); Stage.play(2600); } }
  buildInspector(); renderCalNav();
  if (m === 'flat') requestAnimationFrame(drawEditor);
}

/* ---------- history ---------- */
function commit() {
  const s = JSON.stringify(D());
  if (s === hist.cur) return;
  hist.past.push(hist.cur); if (hist.past.length > 100) hist.past.shift();
  hist.cur = s; hist.future = [];
  App.piece.rev = (App.piece.rev || 0) + 1; touch(); updateHistUI(); refreshStripSoon();
}
let commitTimer;
const commitSoon = () => { clearTimeout(commitTimer); commitTimer = setTimeout(commit, 450); };
function restore(s) {
  App.piece.design = JSON.parse(s); hist.cur = s; App.sel = null; App.piece.rev = (App.piece.rev || 0) + 1; touch();
  const sh = App.piece.design.shape || null;
  if ((App.piece.shape || null) !== sh) { App.piece.shape = sh; rebuildGeometry(); if (App.leftTab === 'templates') buildLeft(); }
  changed(true); updateHistUI(); refreshStripSoon(); renderCalNav();
}
function undo() { clearTimeout(commitTimer); commit(); if (!hist.past.length) return; hist.future.push(hist.cur); restore(hist.past.pop()); }
function redo() { if (!hist.future.length) return; hist.past.push(hist.cur); restore(hist.future.pop()); }
function updateHistUI() { $('#undo').disabled = !hist.past.length; $('#redo').disabled = !hist.future.length; }

/* ---------- rendering ---------- */
let raf = 0, rebuildInsp = false;
function changed(insp = false) {
  rebuildInsp = rebuildInsp || insp;
  if (raf) return;
  raf = requestAnimationFrame(() => { raf = 0; renderTextures(); Stage.refreshTextures(); drawEditor(); if (App.mode === '3d' && F().digital) renderPhone(); if (rebuildInsp) { rebuildInsp = false; buildInspector(); } });
}
const bothShown = () => { const f = App.piece && F(); return !!f && App.view === 'editor' && App.mode === 'flat' && !f.oneSided && !f.digital && App.both !== false && !D().cal; };
function renderTextures() { for (const side of ['inside', 'outside']) renderSide(texCanvas[side], F(), D(), side, TEX_PX_PER_MM); }

function edLayout() {
  const c = ed.canvas, r = c.parentElement.getBoundingClientRect(), dpr = Math.min(devicePixelRatio, 2);
  if (c.width !== Math.round(r.width * dpr) || c.height !== Math.round(r.height * dpr)) { c.width = Math.round(r.width * dpr); c.height = Math.round(r.height * dpr); }
  const g = geom(F()), both = bothShown(), reserve = 48; // room for the floating view controls on top and the zoom bar below
  const m = both ? 6 : 12, top = 14, bot = both ? 6 : 10, cw = g.W + 2 * m, ch = g.H + top + bot;
  const aw = r.width - (both ? 16 : 32), ah = r.height - 24 - reserve * 1.6;
  // both sides at the same size: next to each other, or one above the other when that lets them be clearly bigger
  const across = Math.min(aw / (2 * cw), ah / ch), down = Math.min(aw / cw, ah / (2 * ch)), stacked = both && down > across * 1.25;
  const fit = both ? (stacked ? down : across) : Math.min(aw / cw, ah / ch);
  ed.fit = fit; ed.dpr = dpr; ed.sc = fit * ed.zoom * dpr; ed.both = both; ed.stacked = stacked;
  const sc = ed.sc, nx = both && !stacked ? 2 : 1, ny = stacked ? 2 : 1;
  const x0 = (r.width * dpr - nx * cw * sc) / 2 + m * sc + ed.panX * dpr, y0 = (r.height * dpr - ny * ch * sc) / 2 + top * sc + ed.panY * dpr + reserve * 0.2 * dpr;
  const second = [x0 + (nx - 1) * cw * sc, y0 + (ny - 1) * ch * sc];
  ed.at = { outside: [x0, y0], inside: both ? second : [x0, y0] };
  ed.cut = stacked ? second[1] - top * sc : second[0] - m * sc; // the line between the two sheets
  [ed.ox, ed.oy] = ed.at[App.side];
}
const toMM = (px, py, side = App.side) => [(px * ed.dpr - ed.at[side][0]) / ed.sc, (py * ed.dpr - ed.at[side][1]) / ed.sc];
// which side a point on the canvas belongs to
const sideAt = (px, py) => !ed.both ? App.side : (ed.stacked ? py : px) * ed.dpr < ed.cut ? 'outside' : 'inside';
const onSheet = (side, px, py) => { const [mx, my] = toMM(px, py, side), g = geom(F()); return mx > -BLEED && my > -BLEED && mx < g.W + BLEED && my < g.H + BLEED; };

/* ---------- zoom & pan ---------- */
const ZOOM_MIN = 0.4, ZOOM_MAX = 8;
function zoomAt(z, px, py) {
  if (px == null) { const r = ed.canvas.getBoundingClientRect(); px = r.width / 2; py = r.height / 2; }
  const [mx, my] = toMM(px, py);
  ed.zoom = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, z));
  edLayout();
  const [nx, ny] = toMM(px, py);
  ed.panX += (nx - mx) * ed.sc / ed.dpr; ed.panY += (ny - my) * ed.sc / ed.dpr;
  drawEditor(); updateZoomUI();
}
function zoomFit() { ed.zoom = 1; ed.panX = 0; ed.panY = 0; drawEditor(); updateZoomUI(); }
// Shows real print size (100 % = the sheet at its true size on a ~96 dpi screen).
function updateZoomUI() {
  const lbl = $('#zoom-label'); if (!lbl || !ed.fit) return;
  lbl.textContent = Math.round(ed.fit * ed.zoom / 3.78 * 100) + '%';
}

function drawEditor() {
  if (!ed.canvas || App.view !== 'editor' || App.mode !== 'flat') return;
  edLayout();
  const { ctx, canvas: c } = ed;
  if (!c.width || !c.height) return;
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, c.width, c.height);
  if (!ed.both) { drawSheet(App.side, true); return; }
  for (const side of ['outside', 'inside']) {
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.save(); ctx.beginPath();
    const first = side === 'outside';
    if (ed.stacked) ctx.rect(0, first ? 0 : ed.cut, c.width, first ? Math.max(0, ed.cut) : c.height - ed.cut);
    else ctx.rect(first ? 0 : ed.cut, 0, first ? Math.max(0, ed.cut) : c.width - ed.cut, c.height);
    ctx.clip(); drawSheet(side, side === App.side); ctx.restore();
  }
  const dr = ed.drag;
  if (dr?.over) { // show which sheet the dragged thing will move to, with it drawn where it will land
    const g = geom(F()), to = otherSide(), [ox, oy] = ed.at[to], pad = 4 * ed.dpr, B = BLEED * ed.sc;
    const [ax, ay] = toMM(dr.px, dr.py), [bx, by] = toMM(dr.px, dr.py, to);
    ctx.save(); ctx.beginPath();
    if (ed.stacked) ctx.rect(0, ed.cut, c.width, c.height - ed.cut); else ctx.rect(ed.cut, 0, c.width - ed.cut, c.height);
    ctx.clip(); ctx.setTransform(ed.sc, 0, 0, ed.sc, ox + (bx - ax) * ed.sc, oy + (by - ay) * ed.sc); ctx.globalAlpha = 0.8; ctx.__bg = D()[to].bg;
    for (const it of dr.group && dr.group.length > 1 ? dr.group.map(g0 => g0.it) : [dr.it]) drawItem(ctx, it);
    ctx.restore();
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.save(); ctx.setLineDash([7 * ed.dpr, 5 * ed.dpr]); ctx.lineWidth = 2 * ed.dpr; ctx.strokeStyle = PAL.cobalt;
    ctx.strokeRect(ox - B - pad, oy - B - pad, g.W * ed.sc + 2 * B + 2 * pad, g.H * ed.sc + 2 * B + 2 * pad);
    ctx.setLineDash([]); ctx.font = `600 ${12 * ed.dpr}px Inter, sans-serif`; ctx.fillStyle = PAL.cobalt; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    ctx.fillText(`Let go to move it to the ${sideNames(F())[to].toLowerCase()}`, ox + g.W * ed.sc / 2, oy + g.H * ed.sc + B + pad + 8 * ed.dpr);
    ctx.restore();
  }
}
// one side of the piece: paper, artwork, cut line, guides and (on the side being worked on) the selection
function drawSheet(side, active) {
  const { ctx, canvas: c, sc } = ed, [ox, oy] = ed.at[side], f = F(), g = geom(f);
  const ws = getComputedStyle(document.documentElement).getPropertyValue('--workspace').trim() || '#fff';
  ctx.setTransform(sc, 0, 0, sc, ox, oy);
  ctx.save(); ctx.shadowColor = 'rgba(40,30,10,.18)'; ctx.shadowBlur = 18 * ed.dpr; ctx.shadowOffsetY = 6 * ed.dpr;
  shapePath(ctx, f, side); ctx.fillStyle = '#fff'; ctx.fill(); ctx.restore();
  // draw the side directly (not from the texture) so text and art stay sharp at any zoom
  ctx.save(); ctx.beginPath(); ctx.rect(-BLEED, -BLEED, g.W + 2 * BLEED, g.H + 2 * BLEED); ctx.clip();
  // while dragging, the side you aren't working on is a still picture, so it stays smooth
  if (!active && ed.drag && ed.drag.mode !== 'pan' && ed.still?.[side]) ctx.drawImage(ed.still[side], -BLEED, -BLEED, g.W + 2 * BLEED, g.H + 2 * BLEED);
  else paintSide(ctx, D(), side, -BLEED, -BLEED, g.W + 2 * BLEED, g.H + 2 * BLEED);
  ctx.restore();
  const veil = (alpha, withBleed) => {
    const v = document.createElement('canvas'); v.width = c.width; v.height = c.height;
    const vc = v.getContext('2d'); vc.fillStyle = ws; vc.fillRect(0, 0, v.width, v.height);
    vc.setTransform(sc, 0, 0, sc, ox, oy); vc.globalCompositeOperation = 'destination-out';
    shapePath(vc, f, side); vc.fill();
    if (withBleed) { cutPath(vc, f, side); vc.lineWidth = BLEED * 2; vc.lineCap = 'round'; vc.stroke(); }
    vc.globalCompositeOperation = 'source-over'; vc.beginPath(); for (const h of sideHoles(f, side)) holePath(vc, h); vc.fill();
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = alpha; ctx.drawImage(v, 0, 0); ctx.restore();
  };
  veil(App.guides ? 0.62 : 1, false); veil(1, true);
  const px = ed.dpr / sc;
  cutPath(ctx, f, side); ctx.lineWidth = 1.25 * px; ctx.strokeStyle = PAL.cobalt; ctx.stroke();
  if (App.guides) {
    ctx.save(); ctx.setLineDash([5 * px, 4 * px]); ctx.strokeStyle = PAL.coral; ctx.lineWidth = 1.5 * px;
    for (const l of sideFolds(f, side)) {
      ctx.beginPath();
      if (l.dir === 'v') { ctx.moveTo(l.x1, l.y1 - 6); ctx.lineTo(l.x2, l.y2 + 6); } else { ctx.moveTo(l.x1 - 6, l.y1); ctx.lineTo(l.x2 + 6, l.y2); }
      ctx.stroke();
    }
    ctx.setLineDash([2 * px, 3 * px]); ctx.strokeStyle = 'rgba(24,61,164,.45)'; ctx.lineWidth = px;
    for (let k = 0; k < f.panels.length; k++) { ctx.beginPath(); polyPath(ctx, sidePanelPoly(f, side, k, SAFE)); ctx.stroke(); }
    ctx.restore();
  }
  ctx.font = `500 ${10 * px}px Inter, system-ui, sans-serif`; ctx.fillStyle = 'rgba(24,61,164,.75)'; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
  if ('letterSpacing' in ctx) ctx.letterSpacing = `${1.1 * px}px`;
  const labels = panelLabels(f, side), drawnRows = new Set();
  for (const [k, lab] of Object.entries(labels)) {
    const r = sidePanelRect(f, side, +k);
    if (r.y > 0.5) { if (ctx.measureText(lab.toUpperCase()).width > r.h) continue; // no room beside this panel at this zoom
      ctx.save(); ctx.translate(r.x - BLEED - 3, r.y + r.h / 2); ctx.rotate(-Math.PI / 2); ctx.fillText(lab.toUpperCase(), 0, 0); ctx.restore(); continue; }
    ctx.fillText(lab.toUpperCase(), r.x + r.w / 2, -BLEED - 4); drawnRows.add(k);
  }
  if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
  if (!active) return;
  const grp = selGroup();
  for (const it of grp) {
    const b = itemBounds(it), pad = 1.5;
    ctx.save(); ctx.translate(it.x, it.y); if (it.rot) ctx.rotate(it.rot * Math.PI / 180);
    ctx.strokeStyle = PAL.cobalt; ctx.lineWidth = 1.2 * px; ctx.setLineDash([4 * px, 3 * px]);
    ctx.strokeRect(-b.w / 2 - pad, -b.h / 2 - pad, b.w + 2 * pad, b.h + 2 * pad);
    if (grp.length === 1) { ctx.setLineDash([]); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(b.w / 2 + pad, b.h / 2 + pad, 5 * px, 0, 7); ctx.fill(); ctx.stroke(); }
    ctx.restore();
  }
  if (ed.marquee) {
    const m = ed.marquee; ctx.save(); ctx.fillStyle = 'rgba(24,61,164,.08)'; ctx.strokeStyle = PAL.cobalt; ctx.lineWidth = px; ctx.setLineDash([3 * px, 3 * px]);
    ctx.fillRect(Math.min(m.sx, m.x2), Math.min(m.sy, m.y2), Math.abs(m.x2 - m.sx), Math.abs(m.y2 - m.sy));
    ctx.strokeRect(Math.min(m.sx, m.x2), Math.min(m.sy, m.y2), Math.abs(m.x2 - m.sx), Math.abs(m.y2 - m.sy)); ctx.restore();
  }
}

const otherSide = () => App.side === 'outside' ? 'inside' : 'outside';
// a piece with a front and a back you can design (not a one-sided sheet, a digital card or a calendar)
const twoSided = () => { const f = F(); return !f.oneSided && !f.digital && !D().cal; };
// Send the selected things to the other side of the piece. They keep their place on the sheet,
// or land where they were dropped (shift = how far to move them, in mm, from a drag across in Both view).
function moveToSide(list, shift) {
  if (!list.length || !twoSided()) return;
  const from = App.side, to = otherSide(), ids = new Set(list.map(i => i.id));
  D()[from].items = D()[from].items.filter(i => !ids.has(i.id));
  for (const it of list) { if (shift) { it.x += shift[0]; it.y += shift[1]; } D()[to].items.push(it); }
  App.side = to; App.multi = new Set(list.slice(0, -1).map(i => i.id)); App.sel = list[list.length - 1].id;
  if (App.leftTab === 'paper' || App.leftTab === 'layers') buildLeft();
  syncSides(); commit(); changed(true);
  const what = list.length > 1 ? `${list.length} things` : list[0].type === 'text' ? 'the words' : 'it';
  toast(`Moved ${what} to the ${sideNames(F())[to].toLowerCase()}`, { label: 'Undo', fn: () => { setSide(from); undo(); } });
  trackEd('moved_to_other_side', { count: list.length, to: sideNames(F())[to], by: shift ? 'drag' : 'button' });
}
const sideBtnLabel = () => `Move to the ${sideNames(F())[otherSide()].toLowerCase()}`;
function sideStill(side) { const g = geom(F()), k = Math.min(ed.sc, 4000 / Math.max(g.W, g.H)); return renderSide(document.createElement('canvas'), F(), D(), side, k); }
// the side that new words, pictures and paper go on
function setSide(side) {
  App.side = side; App.sel = null; App.multi.clear();
  if (App.leftTab === 'paper') buildLeft();
  syncSides();
}
function syncSides() {
  const f = F(), can = !f.oneSided && !f.digital && !D().cal, both = can && App.both !== false;
  $$('[data-side]').forEach(b => { const on = !both && b.dataset.side === App.side; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); });
  const b = $('#both-btn'); b.hidden = !can; b.classList.toggle('on', both); b.setAttribute('aria-pressed', String(both));
}
const selItem = () => App.piece?.design?.[App.side].items.find(i => i.id === App.sel) || null;
// several things selected: App.sel is the one last picked, App.multi holds the others
App.multi = new Set();
const selGroup = () => { if (!App.sel) return []; const items = App.piece?.design?.[App.side].items || []; return items.filter(i => i.id === App.sel || App.multi.has(i.id)); };
function selectMany(list) {
  App.multi = new Set(list.slice(0, -1).map(i => i.id)); App.sel = list.length ? list[list.length - 1].id : null;
  drawEditor(); buildInspector();
  if (list.length > 1) trackEd('multi_selected', { count: list.length });
}

function toLocal(it, mx, my) {
  const a = -(it.rot || 0) * Math.PI / 180, dx = mx - it.x, dy = my - it.y;
  return [dx * Math.cos(a) - dy * Math.sin(a), dx * Math.sin(a) + dy * Math.cos(a)];
}
function hit(mx, my, side = App.side) {
  const items = D()[side].items, it = side === App.side ? selItem() : null;
  if (it && !App.multi.size) { const b = itemBounds(it), [lx, ly] = toLocal(it, mx, my); if (Math.hypot(lx - b.w / 2 - 1.5, ly - b.h / 2 - 1.5) < 9 * ed.dpr / ed.sc) return { it, mode: 'resize' }; }
  for (let i = items.length - 1; i >= 0; i--) {
    const c = items[i]; if (c.hidden || !onThisMonth(c)) continue;
    const b = itemBounds(c), [lx, ly] = toLocal(c, mx, my);
    if (Math.abs(lx) > b.w / 2 + 1 || Math.abs(ly) > b.h / 2 + 1) continue;
    // a frame is hollow: grab it by its edge (or anywhere once selected) so words inside stay clickable
    const edge = Math.max(2.5, 10 * ed.dpr / ed.sc);
    if (c.kind === 'frame' && c !== it && Math.abs(lx) < b.w / 2 - edge && Math.abs(ly) < b.h / 2 - edge) continue;
    return { it: c, mode: 'move' };
  }
  return null;
}

function initEditor() {
  ed.canvas = $('#ed'); ed.ctx = ed.canvas.getContext('2d');
  new ResizeObserver(() => { drawEditor(); updateZoomUI(); }).observe(ed.canvas.parentElement);
  ed.canvas.addEventListener('pointerdown', e => {
    const r = ed.canvas.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top;
    if (ed.picker) {
      const cb = ed.picker, c = sampleAt(px, py); stopDropper(); cb(c);
      toast(`Picked ${c.toUpperCase()}`); e.preventDefault(); return;
    }
    ed.pointers.set(e.pointerId, { x: px, y: py });
    ed.canvas.setPointerCapture(e.pointerId);
    if (ed.pointers.size === 2) { // two fingers: pinch to zoom
      const [a, b] = [...ed.pointers.values()];
      ed.drag = { mode: 'pinch', d0: Math.hypot(a.x - b.x, a.y - b.y), z0: ed.zoom };
      return;
    }
    const at = sideAt(px, py), free = !ed.space && e.button !== 1;
    const h = free ? hit(...toMM(px, py, at), at) : null;
    // both sides are live: pressing the other one starts working on it in the same press
    if (free && at !== App.side && (h || onSheet(at, px, py))) setSide(at);
    const [mx, my] = toMM(px, py);
    if (!App.sel) App.multi.clear();
    const adding = e.shiftKey || e.metaKey || e.ctrlKey || App.multiMode;
    if (h && adding && App.sel && h.mode === 'move') {
      const list = selGroup(), on = list.some(i => i.id === h.it.id);
      selectMany(on ? list.filter(i => i.id !== h.it.id) : [...list, h.it]);
      return;
    }
    if (h) {
      const inGroup = App.multi.has(h.it.id) || App.sel === h.it.id;
      if (!inGroup) App.multi.clear();
      else if (App.sel !== h.it.id) { App.multi.add(App.sel); App.multi.delete(h.it.id); }
      const wasSel = App.sel === h.it.id && !App.multi.size;
      App.sel = h.it.id;
      if (!wasSel && isPhone()) $('.ed-main').classList.remove('sheet-left');
      const group = selGroup().map(i => ({ it: i, x: i.x, y: i.y }));
      if (ed.both) ed.still = { [otherSide()]: sideStill(otherSide()) };
      ed.drag = { ...h, wasSel, group, sx: mx, sy: my, x: h.it.x, y: h.it.y, w: h.it.w, hh: h.it.h, size: h.it.size, d0: Math.hypot(mx - h.it.x, my - h.it.y) };
    } else if (!ed.space && (e.shiftKey || App.multiMode) && e.button !== 1) {
      ed.drag = { mode: 'marquee', sx: mx, sy: my, x2: mx, y2: my, keep: e.shiftKey ? selGroup() : [] };
      ed.marquee = ed.drag;
    } else {
      // empty space (or space bar held): drag to move around the sheet
      if (!ed.space && App.sel) { App.sel = null; App.multi.clear(); if (isPhone()) closeSheets(); }
      ed.drag = { mode: 'pan', sx: e.clientX, sy: e.clientY, px: ed.panX, py: ed.panY, moved: false };
      ed.canvas.style.cursor = 'grabbing';
    }
    drawEditor(); buildInspector();
  });
  ed.canvas.addEventListener('pointermove', e => {
    const r = ed.canvas.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top, [mx, my] = toMM(px, py);
    if (ed.picker) {
      const lp = $('#loupe'); if (lp) { const c = sampleAt(px, py); lp.style.cssText = `left:${e.clientX}px;top:${e.clientY}px;--c:${c}`; lp.dataset.hex = c.toUpperCase(); }
      return;
    }
    if (ed.pointers.has(e.pointerId)) ed.pointers.set(e.pointerId, { x: px, y: py });
    if (!ed.drag) { const at = sideAt(px, py), h = ed.space ? null : hit(...toMM(px, py, at), at); ed.canvas.style.cursor = ed.space ? 'grab' : h ? (h.mode === 'resize' ? 'nwse-resize' : 'move') : 'grab'; return; }
    const d = ed.drag, it = d.it, f = F(), g = geom(f);
    if (d.mode === 'pinch') {
      const [a, b] = [...ed.pointers.values()]; if (!b) return;
      zoomAt(d.z0 * Math.hypot(a.x - b.x, a.y - b.y) / d.d0, (a.x + b.x) / 2, (a.y + b.y) / 2);
      return;
    }
    if (d.mode === 'pan') { ed.panX = d.px + e.clientX - d.sx; ed.panY = d.py + e.clientY - d.sy; drawEditor(); return; }
    if (d.mode === 'marquee') { d.x2 = mx; d.y2 = my; drawEditor(); return; }
    if (Math.hypot(mx - d.sx, my - d.sy) > 0.8) d.moved = true;
    // Both view: dragging onto the other sheet sends it to that side when you let go
    if (d.mode === 'move') { const o = ed.both && twoSided() && sideAt(px, py) !== App.side && onSheet(otherSide(), px, py); d.px = px; d.py = py; if (o !== !!d.over) { d.over = o; ed.canvas.style.cursor = o ? 'copy' : 'move'; } }
    if (d.mode === 'move' && d.group && d.group.length > 1) {
      for (const g0 of d.group) { g0.it.x = g0.x + mx - d.sx; g0.it.y = g0.y + my - d.sy; }
    } else if (d.mode === 'move') {
      let nx = d.x + mx - d.sx, ny = d.y + my - d.sy;
      for (let k = 0; k < f.panels.length; k++) { const p = sidePanelRect(f, App.side, k); if (Math.abs(nx - (p.x + p.w / 2)) < 1.4) nx = p.x + p.w / 2; if (Math.abs(ny - (p.y + p.h / 2)) < 1.4) ny = p.y + p.h / 2; }
      if (Math.abs(nx - g.W / 2) < 1.4) nx = g.W / 2;
      it.x = nx; it.y = ny;
    } else {
      const k = Math.max(0.1, Math.hypot(mx - d.x, my - d.y) / Math.max(1, d.d0));
      if (it.type === 'text') it.size = Math.max(4, Math.round(d.size * k * 2) / 2);
      else { it.w = Math.max(2, d.w * k); if ((it.type === 'shape' && it.kind !== 'line') || it.type === 'calgrid' || it.type === 'wordgrid') it.h = Math.max(0.3, d.hh * k); }
    }
    changed();
  });
  const end = e => {
    const pe = e;
    ed.pointers.delete(e.pointerId);
    if (!ed.drag) return;
    const dr = ed.drag, m = dr.mode; ed.drag = null; ed.canvas.style.cursor = ed.space ? 'grab' : 'default';
    if (m === 'marquee') {
      ed.marquee = null;
      const x0 = Math.min(dr.sx, dr.x2), x1 = Math.max(dr.sx, dr.x2), y0 = Math.min(dr.sy, dr.y2), y1 = Math.max(dr.sy, dr.y2);
      const inside = D()[App.side].items.filter(i => !i.hidden && onThisMonth(i) && i.x >= x0 && i.x <= x1 && i.y >= y0 && i.y <= y1);
      const ids = new Set(dr.keep.map(i => i.id)); selectMany([...dr.keep, ...inside.filter(i => !ids.has(i.id))]);
      return;
    }
    if (m === 'move' && dr.over) {
      const r = ed.canvas.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top;
      const [ax, ay] = toMM(px, py), [bx, by] = toMM(px, py, otherSide());
      moveToSide(dr.group && dr.group.length > 1 ? dr.group.map(g0 => g0.it) : [dr.it], [bx - ax, by - ay]);
      return;
    }
    if (m === 'move' && dr.group && dr.group.length > 1) { if (dr.moved) trackEd('group_moved', { count: dr.group.length }); commit(); buildInspector(); return; }
    if (m === 'move' || m === 'resize') { commit(); buildInspector(); }
    // tap words that are already selected to type straight away
    if (m === 'move' && !dr.moved && dr.wasSel && dr.it.type === 'text') editText();
    // on a phone, the first tap on words opens their Words panel (with ideas to tap) without the keyboard; tap the box to type
    else if (m === 'move' && !dr.moved && !dr.wasSel && dr.it.type === 'text' && isPhone() && pe.pointerType !== 'mouse') { const em = $('.ed-main'); if (!(App.inspGroup === 'edit' && em.classList.contains('sheet-insp'))) openInspGroup('edit'); }
  };
  ed.canvas.addEventListener('pointerup', end); ed.canvas.addEventListener('pointercancel', end);
  // trackpad: two-finger scroll pans, pinch (ctrl+wheel) zooms; mouse: ⌘/ctrl + wheel zooms
  ed.canvas.addEventListener('wheel', e => {
    e.preventDefault();
    const r = ed.canvas.getBoundingClientRect();
    if (e.ctrlKey || e.metaKey) zoomAt(ed.zoom * Math.exp(-e.deltaY * 0.01), e.clientX - r.left, e.clientY - r.top);
    else { ed.panX -= e.deltaX; ed.panY -= e.deltaY; drawEditor(); }
  }, { passive: false });
  window.addEventListener('keyup', e => { if (e.code === 'Space') { ed.space = false; if (ed.canvas) ed.canvas.style.cursor = 'default'; } });
  $('#zoom-in').onclick = () => zoomAt(ed.zoom * 1.25);
  $('#zoom-out').onclick = () => zoomAt(ed.zoom / 1.25);
  $('#zoom-label').onclick = zoomFit;
  // the format booklet: ideas, how to make it and present it, paper tips, guides and shortcuts
  const info = $('#info-pop'), infoBtn = $('#info-btn');
  let bookletWired = false;
  const setInfo = open => {
    if (open && typeof Booklet !== 'undefined') { if (!bookletWired) { Booklet.wire(info); bookletWired = true; } Booklet.render(info); }
    info.hidden = !open; infoBtn.setAttribute('aria-expanded', open);
    if (!open && info.contains(document.activeElement)) infoBtn.focus();
  };
  infoBtn.onclick = e => { e.stopPropagation(); setInfo(info.hidden); };
  $('#info-close').onclick = () => setInfo(false);
  document.addEventListener('pointerdown', e => { if (!info.hidden && !info.contains(e.target) && !infoBtn.contains(e.target)) setInfo(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !info.hidden) setInfo(false); });
  ed.canvas.addEventListener('dblclick', editText);

  window.addEventListener('keydown', e => {
    if (App.view !== 'editor') return;
    if (ed.picker && e.key === 'Escape') { stopDropper(); return; }
    const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName);
    const mod = e.metaKey || e.ctrlKey;
    if (mod && e.key.toLowerCase() === 'z' && !typing) { e.preventDefault(); e.shiftKey ? redo() : undo(); return; }
    if (mod && e.key.toLowerCase() === 'y' && !typing) { e.preventDefault(); redo(); return; }
    if (App.mode === 'flat' && !typing) {
      if (mod && (e.key === '=' || e.key === '+')) { e.preventDefault(); zoomAt(ed.zoom * 1.25); return; }
      if (mod && e.key === '-') { e.preventDefault(); zoomAt(ed.zoom / 1.25); return; }
      if (mod && e.key === '0') { e.preventDefault(); zoomFit(); return; }
      if (e.code === 'Space') { e.preventDefault(); if (!ed.space) { ed.space = true; ed.canvas.style.cursor = 'grab'; } return; }
    }
    if (mod && e.key.toLowerCase() === 'a' && !typing && App.mode === 'flat') { e.preventDefault(); selectMany(D()[App.side].items.filter(i => !i.hidden && onThisMonth(i))); return; }
    if (typing || !App.sel) return;
    const it = selItem(); if (!it) return;
    if (App.multi.size) {
      const grp = selGroup(), step = e.shiftKey ? 5 : 0.5;
      if (e.key === 'Delete' || e.key === 'Backspace') { removeGroup(); e.preventDefault(); return; }
      if (e.key === 'Escape') { App.sel = null; App.multi.clear(); changed(true); return; }
      if (e.key.startsWith('Arrow')) {
        for (const g0 of grp) { if (e.key === 'ArrowLeft') g0.x -= step; if (e.key === 'ArrowRight') g0.x += step; if (e.key === 'ArrowUp') g0.y -= step; if (e.key === 'ArrowDown') g0.y += step; }
        e.preventDefault(); changed(); commitSoon(); return;
      }
      if (mod && e.key.toLowerCase() === 'd') e.preventDefault();
      return;
    }
    if (mod && e.key.toLowerCase() === 'd') { e.preventDefault(); duplicateSel(); return; }
    const step = e.shiftKey ? 5 : 0.5;
    if (e.key === 'Delete' || e.key === 'Backspace') { removeSel(); e.preventDefault(); }
    else if (e.key.startsWith('Arrow')) {
      if (e.key === 'ArrowLeft') it.x -= step; if (e.key === 'ArrowRight') it.x += step;
      if (e.key === 'ArrowUp') it.y -= step; if (e.key === 'ArrowDown') it.y += step;
      e.preventDefault(); changed(); commitSoon();
    } else if (e.key === 'Escape') { App.sel = null; changed(true); }
  });
}

/* ---------- adding things ---------- */
function centreOfSide() {
  const f = F(), roles = f.roles, want = App.side === 'outside' ? (roles.cover || roles.front || roles.flapL) : (roles.inR || roles.inC || roles.rear || roles.pages);
  const k = want && want[0] === App.side ? (Array.isArray(want[1]) ? want[1][0] : want[1]) : 0;
  const r = sidePanelRect(f, App.side, k);
  return { x: r.x + r.w / 2, y: r.y + r.h / 2, w: r.w, h: r.h };
}
function addItem(it, { toBack = false } = {}) {
  const items = D()[App.side].items;
  if (D().cal && App.calScope === 'month' && calPageCount(D()) > 1) it.month = D().cal.cur;
  toBack ? items.unshift(it) : items.push(it);
  App.sel = it.id; if (App.mode === '3d') setMode('flat');
  if (isPhone()) closeSheets();
  commit(); changed(true);
}
function addImage(key) {
  trackEd('illustration_added', { illustration: VECTOR_ART_LABEL(key) || key });
  const c = centreOfSide(), a = ART[key], full = key.startsWith('painting') || a?.kind === 'background', framed = a?.kind === 'frame';
  // painted frames fit the panel; papers cover it; motifs sit at a comfortable size
  const w = full ? Math.max(c.w, c.h * (a?.aspect || 1.5)) + 2 * BLEED : framed ? Math.min(c.w * 0.94, c.h * 0.94 * a.aspect) : Math.min(c.w * 0.55, c.h * 0.55 * (a?.aspect || 1));
  addItem(img(key, c.x, c.y, w), { toBack: full || framed });
  ensureArt(key).then(() => changed());
}
function addText(preset) {
  trackEd('element_added', { element: 'words', style: preset.label || 'text' });
  const c = centreOfSide(), t = txt(preset.text, c.x, c.y, preset.font, preset.size, preset.color || bestInk(D()[App.side].bg), { ls: preset.ls || 0 });
  if (preset.curve) t.curve = preset.curve;
  addItem(t);
  setTimeout(() => { editText(); const ta = $('#insp-text'); ta && ta.select(); }, 60);
}
function addShape(kind) {
  trackEd('element_added', { element: 'shape', style: kind });
  const c = centreOfSide(), col = isDark(D()[App.side].bg) ? PAL.paper : PAL.cobalt;
  if (kind === 'frame') { addItem(frame(c.x, c.y, c.w - 12, c.h - 12, col, 'double')); return; }
  const defs = { rect: [c.w * 0.6, c.w * 0.4, { radius: 2 }], circle: [c.w * 0.3, c.w * 0.3, {}], line: [c.w * 0.5, 0.3, {}], lines: [c.w * 0.6, 24, { n: 4 }], dots: [c.w * 0.4, 1.4, { fill: true }] };
  const [w, h, extra] = defs[kind];
  addItem(shape(kind, c.x, c.y, w, h, kind === 'rect' || kind === 'circle' ? PAL.coral : col, { fill: kind === 'rect' || kind === 'circle' || kind === 'dots', ...extra }));
}
function addStamp() { trackEd('element_added', { element: 'stamp', style: 'stamp' }); const c = centreOfSide(); addItem(stamp(STYLES[App.piece.styleKey]?.small && ART[STYLES[App.piece.styleKey].small] ? STYLES[App.piece.styleKey].small : 'cherries', c.x + c.w * 0.3, c.y - c.h * 0.25, Math.min(24, c.w * 0.22), PAL.cornflower)); }
function addPostmark() { trackEd('element_added', { element: 'postmark', style: 'postmark' }); const c = centreOfSide(); addItem(postmark(c.x + c.w * 0.05, c.y - c.h * 0.25, Math.min(18, c.w * 0.16), PAL.ink)); }
// Bring your own font: kept inside the project, so it prints the same on any computer that opens it
async function addFont(file, it) {
  if (!file) return;
  if (!/\.(ttf|otf|woff2?)$/i.test(file.name)) { toast('Pick a font file: .ttf, .otf, .woff or .woff2.'); return; }
  if (file.size > 1.2e6) { toast('That font file is over 1.2 MB. Try the .woff2 version, which is much smaller.'); return; }
  const src = await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(file); });
  const u = { id: Math.random().toString(36).slice(2, 9), kind: 'font', name: file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').slice(0, 40), src };
  try { const key = await registerUpload(u); (App.project.uploads ||= []).push(u); if (it) it.font = key; trackEd('font_uploaded', {}); commit(); touch(); changed(true); toast(`Added ${u.name}`); }
  catch { toast('That font couldn’t be read. Try another file.'); }
}
const fontChoices = () => Object.entries(FONTS).filter(([, v]) => !v.own || (App.project.uploads || []).some(u => u.id === v.own)).sort((a, b) => !!b[1].own - !!a[1].own);
// single words in a colour of their own: tap the words, then a colour
function wordHues(it) {
  const words = String(it.text).split(/\s+/).filter(Boolean); if (words.length < 2) return null;
  if (App.hueFor !== it.id) { App.hueFor = it.id; App.hueWords = new Set(); }
  return el('div', { class: 'hue-words' }, [el('p', { class: 'field-note', text: App.hueWords.size ? 'Now pick a colour for the marked words.' : 'Want one word in another colour? Tap it, then pick a colour.' }),
    el('div', { class: 'life-chips' }, words.slice(0, 60).map((w, i) => el('button', { type: 'button', class: 'chip' + (App.hueWords.has(i) ? ' on' : ''), 'aria-pressed': String(App.hueWords.has(i)), onclick: () => { App.hueWords.has(i) ? App.hueWords.delete(i) : App.hueWords.add(i); buildInspector(); } }, [el('i', { class: 'hue-dot', style: `background:${it.hues?.[i] || it.color}` }), w])))]);
}
const pickTextColour = it => {
  const plain = pickColour(it, 'color', true);
  return (c, live) => {
    if (App.hueFor === it.id && App.hueWords.size) { it.hues = { ...(it.hues || {}) }; App.hueWords.forEach(i => { it.hues[i] = c; }); if (live) { changed(); return; } trackEd('word_colour_picked', {}); commit(); changed(true); return; }
    delete it.hues; plain(c, live);
  };
};
async function addUpload(file) {
  if (!file) return;
  if (!/^image\//.test(file.type)) { toast('That file is not an image.'); return; }
  toast('Adding your image…');
  const u = await fileToUpload(file);
  (App.project.uploads ||= []).push(u); await registerUpload(u); touch();
  const c = centreOfSide(), a = ART['up-' + u.id];
  addItem(img('up-' + u.id, c.x, c.y, Math.min(c.w * 0.7, c.h * 0.7 * a.aspect)));
  buildLeft();
}
function removeGroup() {
  const ids = new Set(selGroup().map(i => i.id)), sd = D()[App.side];
  sd.items = sd.items.filter(i => !ids.has(i.id));
  App.sel = null; App.multi.clear(); commit(); changed(true); toast(`Removed ${ids.size} things`);
}
function removeSel() {
  const items = D()[App.side].items, i = items.findIndex(x => x.id === App.sel);
  if (i >= 0) items.splice(i, 1);
  App.sel = null; commit(); changed(true);
}
function duplicateSel() {
  const it = selItem(); if (!it) return;
  const c = clone(it); c.id = uid(); c.x += 4; c.y += 4;
  D()[App.side].items.push(c); App.sel = c.id; commit(); changed(true);
}

/* ---------- left panel ---------- */
const TEXT_PRESETS = [
  { label: 'Add a heading', text: 'a little gathering', font: 'serif-italic', size: 30, cls: 'p-h' },
  { label: 'Display serif', text: 'Garden Supper', font: 'display', size: 26, cls: 'p-dis' },
  { label: 'Didone italic', text: 'Dîner', font: 'didone', size: 30, cls: 'p-did' },
  { label: 'Soft italic', text: 'with love', font: 'fraunces', size: 26, cls: 'p-fr' },
  { label: 'FINE CAPS', text: 'SATURDAY', font: 'italiana', size: 18, ls: 0.12, cls: 'p-it' },
  { label: 'Flowing script', text: 'Celebrate', font: 'vibes', size: 34, cls: 'p-gv' },
  { label: 'Formal script', text: 'Kindly reply', font: 'script', size: 28, cls: 'p-sc' },
  { label: 'Hand lettered', text: 'Thank you!', font: 'marker', size: 22, cls: 'p-mk' },
  { label: 'Handwritten note', text: 'see you there', font: 'hand', size: 22, cls: 'p-hd' },
  { label: 'Curved title', text: 'Happy Birthday', font: 'serif-italic', size: 24, curve: 0.45, cls: 'p-arc' },
  { label: 'Subheading', text: 'Saturday in the garden', font: 'serif', size: 16, cls: 'p-s' },
  { label: 'GEOMETRIC', text: 'MENU', font: 'geo', size: 10, ls: 0.3, cls: 'p-geo' },
  { label: 'SMALL CAPS LABEL', text: 'WITH LOVE', font: 'sans', size: 6, ls: 0.28, cls: 'p-l' },
  { label: 'Body text', text: 'Join us for supper,\nstories and lemon cake.', font: 'sans', size: 8, cls: 'p-b' },
  // handwriting (kept after Body text: the quick-add buttons use the presets by position)
  { label: 'Ink hand', text: 'see you soon', font: 'inkhand', size: 16, cls: 'p-ink' },
  { label: 'Signature', text: 'with love, Sam', font: 'signature', size: 30, cls: 'p-sig' },
  { label: 'Pencil note', text: 'bring a jumper!', font: 'pencil', size: 22, cls: 'p-pen' },
  { label: 'Easy script', text: 'Thank you', font: 'easyscript', size: 26, cls: 'p-ds' },
];
const SHAPES = [['rect', 'Block'], ['circle', 'Circle'], ['frame', 'Frame'], ['line', 'Rule'], ['lines', 'Writing lines'], ['dots', 'Dot row']];
const SWATCHES = [PAL.paper, PAL.white, PAL.sunlight, PAL.blush, PAL.sage, PAL.coral, PAL.marigold, PAL.cornflower, PAL.cobalt];
const SW_NAMES = { [PAL.paper]: 'Paper', [PAL.white]: 'White', [PAL.sunlight]: 'Sunlight', [PAL.blush]: 'Blush', [PAL.sage]: 'Sage', [PAL.coral]: 'Coral', [PAL.marigold]: 'Marigold', [PAL.cornflower]: 'Cornflower', [PAL.cobalt]: 'Cobalt' };
const STOCKS = { '#fbf4e6': 'Natural cream', '#ffffff': 'Bright white', '#c9a77c': 'Kraft' };
const TAB_TITLES = { personalise: 'Personalise', templates: 'Design', graphics: 'Graphics', text: 'Text', paper: 'Paper', uploads: 'Uploads', layers: 'Layers' };

const artThumbs = {};
function artThumb(key) {
  if (artThumbs[key]) return artThumbs[key].cloneNode(true);
  if (ART[key]?.painted) { const im = el('img', { src: ART[key].thumb || ART[key].src, alt: '', loading: 'lazy', decoding: 'async' }); im.onerror = () => { if (im.src.indexOf(ART[key].src) < 0) im.src = ART[key].src; }; return im; }
  const a = ART[key], t = document.createElement('canvas'), s = 120 / Math.max(a.canvas.width, a.canvas.height);
  t.width = Math.max(1, Math.round(a.canvas.width * s)); t.height = Math.max(1, Math.round(a.canvas.height * s));
  t.getContext('2d').drawImage(a.canvas, 0, 0, t.width, t.height);
  const im = el('img', { src: t.toDataURL(), alt: '' }); artThumbs[key] = im; return im.cloneNode(true);
}
// The project's own theme colours come first, so every piece in a collection can share them.
function themeSwatches() {
  const st = STYLES[App.project?.theme || App.piece?.styleKey];
  if (!st || st.blank) return [];
  const own = st.swatches || [st.ink, st.accent, st.bg, st.inBg, st.inInk];
  return [...new Set(own.map(c => c.toUpperCase()))].filter(c => !SWATCHES.some(x => x.toUpperCase() === c));
}
function swatchRow(current, onPick) {
  const theme = themeSwatches(), all = [...theme, ...SWATCHES];
  const cur = (current || '').toLowerCase(), custom = cur && !all.some(c => c.toLowerCase() === cur);
  const picker = el('input', { type: 'color', value: /^#[0-9a-f]{6}$/i.test(current || '') ? current : '#183da4', 'aria-label': 'Custom colour' });
  picker.addEventListener('input', e => onPick(e.target.value, true));
  picker.addEventListener('change', e => onPick(e.target.value));
  const swBtn = (c, name) => el('button', { type: 'button', class: 'sw' + (c.toLowerCase() === cur ? ' on' : ''), style: `--c:${c}`, title: name, 'aria-label': name, onclick: () => onPick(c) });
  return el('div', { class: 'swatches' }, [...theme.map(c => swBtn(c, `${STYLES[App.project?.theme || App.piece?.styleKey]?.name || 'Theme'} colour`)), ...SWATCHES.map(c => swBtn(c, SW_NAMES[c])), el('label', { class: 'sw custom' + (custom ? ' on' : ''), style: custom ? `--c:${current}` : '', title: 'Pick any colour' }, [picker, el('span', { class: 'sr', text: 'Pick any colour' })]),
  el('button', { type: 'button', class: 'sw drop', title: 'Colour dropper: pick a colour from your design', 'aria-label': 'Pick a colour from the design', onclick: () => startDropper(c => onPick(c)) },
    svgIcon('<g fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 5.5l4 4"/><path d="M16.8 3.2a2.1 2.1 0 0 1 3 3l-2.3 2.3-3-3z"/><path d="M15.5 8.5L7 17l-3 1 1-3 8.5-8.5"/></g>'))]);
}

/* ---------- colour dropper: click anywhere on the sheet to take its colour ---------- */
const hex2 = n => n.toString(16).padStart(2, '0');
function startDropper(cb) {
  if (App.view !== 'editor') return;
  if (App.mode !== 'flat') setMode('flat');
  if (isPhone()) closeSheets();
  ed.picker = cb; ed.canvas.classList.add('picking');
  let loupe = $('#loupe'); if (!loupe) { loupe = el('div', { id: 'loupe', 'aria-hidden': 'true' }); document.body.append(loupe); }
  toast('Click on your design to pick a colour', { label: 'Cancel', fn: stopDropper });
}
function stopDropper() { ed.picker = null; ed.canvas?.classList.remove('picking'); $('#loupe')?.remove(); }
function sampleAt(px, py) {
  const d = ed.ctx.getImageData(Math.round(px * ed.dpr), Math.round(py * ed.dpr), 1, 1).data;
  return '#' + hex2(d[0]) + hex2(d[1]) + hex2(d[2]);
}
// Live colour drags update the sheet; the history entry is written when the picker closes.
const pickColour = (obj, key, rebuild) => (c, live) => { obj[key] = c; if (live) changed(); else { trackEd(obj.type === 'text' ? 'text_colour_picked' : 'colour_picked', { colour: colourName(c), on: obj.type === 'image' ? 'graphic' : obj.type || 'item' }); commit(); changed(rebuild); } };
const field = (label, control) => el('label', { class: 'field' }, [el('span', { text: label }), control]);
const searchBox = (value, ph, onInput) => el('label', { class: 'search' }, [svgIcon('<circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M16 16l4.5 4.5" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>'), el('input', { type: 'search', placeholder: ph, value, 'aria-label': ph, oninput: e => onInput(e.target.value) })]);

// Graphics: the vector library (sharp at any size), then shapes and postal marks.
function artLibrary() {
  const order = ['Painted florals', 'Watercolour florals', 'Flowers in vases', 'Folk birds & hands', 'Painted fruit', 'Butterflies & bows', 'Folk frames', 'Line frames', 'Painted frames & papers', 'Painted holiday', 'Painted ornaments', 'Vintage stamps'];
  const rank = g => { const i = order.indexOf(g); return i < 0 ? order.length : i; };
  const painted = PAINTED.filter(a => ART[a.key] && !xmasAway('art', a.key)).map(a => a.group === 'Painted holiday' && !XMAS.on() ? { ...a, group: 'Painted ornaments' } : a).sort((a, b) => rank(a.group) - rank(b.group));
  if (typeof VECTOR_ART !== 'undefined') { const v = Object.entries(VECTOR_ART).filter(([k]) => ART[k] && !xmasAway('art', k)).map(([k, v]) => ({ key: k, label: v.label, group: v.group, words: v.words ? `${v.label} ${v.group} ${v.words}`.toLowerCase() : undefined })), ours = a => a.key.startsWith('q-'); return [...v.filter(ours), ...painted, ...v.filter(a => !ours(a))]; } // our own drawings first
  if (typeof VECTOR_ART !== 'undefined') return Object.entries(VECTOR_ART).filter(([k]) => ART[k]).map(([k, v]) => ({ key: k, label: v.label, group: v.group }));
  return Object.entries(ASSET_DEFS).filter(([k]) => ART[k]).map(([k, d]) => ({ key: k, label: d.label, group: d.group }));
}
function setAllText(fn, msg) {
  let n = 0; for (const s of ['outside', 'inside']) for (const it of D()[s].items) if (it.type === 'text') { fn(it); n++; }
  if (!n) { toast('There are no words on this piece yet'); return; }
  commit(); changed(true); toast(msg(n), { label: 'Undo', fn: undo });
}

// Two editor modes, one document (brief p.15): Personalise is the default; Design freely shows every tool.
function setEdMode(m, { build = true, open = false } = {}) {
  App.edMode = m;
  if (m === 'personalise') App.leftTab = 'personalise';
  else if (App.leftTab === 'personalise') App.leftTab = 'templates';
  $('.ed-main').classList.toggle('personal', m === 'personalise');
  if (!build) return;
  buildLeft();
  const main = $('.ed-main');
  if (isPhone()) { if (open) { main.classList.remove('sheet-insp'); main.classList.add('sheet-left'); $('#left').scrollTop = 0; } else closeSheets(); }
  trackEd('editor_mode', { mode: m });
}
function buildLeft() {
  if (App.leftTab !== 'personalise' && App.edMode === 'personalise') App.edMode = 'free';
  $('.ed-main').classList.toggle('personal', App.edMode === 'personalise');
  $$('.rail button').forEach(b => b.classList.toggle('on', b.dataset.tab === App.leftTab));
  const box = $('#left-body'); box.innerHTML = '';
  const tab = App.leftTab, f = F(), pc = App.piece, d = D();
  $('#left-title').textContent = TAB_TITLES[tab];
  box.ondragover = null; box.ondrop = null;
  if (tab === 'personalise') { box.append(...personalisePanel()); return; }
  if (tab === 'layers') {
    // top of the list = front of the sheet; drag to reorder, eye to hide, lock-free and simple
    const items = d[App.side].items, list = el('div', { class: 'layers', role: 'list' });
    const eye = on => svgIcon(on ? '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" stroke-width="1.6"/>' : '<path d="M4 4l16 16M9.9 5.8A9.7 9.7 0 0 1 12 5.5c6 0 9.5 6.5 9.5 6.5a17 17 0 0 1-3 3.8M6.2 7.6A16.6 16.6 0 0 0 2.5 12S6 18.5 12 18.5c1.5 0 2.9-.4 4.1-1" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>');
    let dragFrom = null;
    [...items].reverse().forEach(it => {
      const i = items.indexOf(it);
      const th = it.type === 'image' && ART[it.key] ? artThumb(it.key) : it.type === 'text' ? el('span', { text: 'Aa', style: `font:${(FONTS[it.font] || FONTS.serif).css(15)}` }) : it.type === 'calgrid' ? el('span', { text: '▦' }) : el('span', { text: '◻' });
      const row = el('div', { class: 'layer' + (App.sel === it.id ? ' on' : '') + (it.hidden ? ' off' : ''), role: 'listitem', draggable: 'true', onclick: () => { App.sel = it.id; if (App.mode !== 'flat') setMode('flat'); changed(true); buildLeft(); } }, [
        el('span', { class: 'grip', 'aria-hidden': 'true', text: '⋮⋮' }), el('span', { class: 'lthumb' }, [th]),
        el('span', { class: 'lname', text: it.type === 'text' ? calText(textOf(it)).replace(/\n/g, ' ') : itemTitle(it) + (it.month != null && d.cal ? ` · ${calLabel(d.cal, it.month)}` : '') }),
        el('button', { type: 'button', class: 'icon-btn', title: 'Bring forward', 'aria-label': 'Bring forward', disabled: i === items.length - 1, onclick: e => { e.stopPropagation(); moveLayer(it, 1); buildLeft(); }, text: '↑' }),
        el('button', { type: 'button', class: 'icon-btn', title: 'Send backward', 'aria-label': 'Send backward', disabled: i === 0, onclick: e => { e.stopPropagation(); moveLayer(it, -1); buildLeft(); }, text: '↓' }),
        el('button', { type: 'button', class: 'icon-btn', title: it.hidden ? 'Show' : 'Hide', 'aria-label': it.hidden ? 'Show' : 'Hide', 'aria-pressed': String(!it.hidden), onclick: e => { e.stopPropagation(); it.hidden = !it.hidden; if (!it.hidden) delete it.hidden; commit(); changed(true); buildLeft(); } }, eye(!it.hidden)),
      ]);
      row.ondragstart = () => { dragFrom = it; }; row.ondragover = e => e.preventDefault();
      row.ondrop = e => { e.preventDefault(); if (!dragFrom || dragFrom === it) return; items.splice(items.indexOf(dragFrom), 1); items.splice(items.indexOf(it) + 1, 0, dragFrom); commit(); changed(true); buildLeft(); };
      list.append(row);
    });
    box.append(el('p', { class: 'hint', style: 'margin-top:0', text: 'Top of the list sits in front. Hidden layers don’t print.' }), items.length ? list : el('p', { class: 'hint', text: 'Nothing on this side yet.' }));
    return;
  }
  if (tab === 'graphics') {
    const list = el('div');
    const paint = () => {
      const q = (App.artQ || '').trim().toLowerCase(); list.innerHTML = '';
      const groups = {};
      const words = q.split(/\s+/).filter(Boolean), pick = App.artGroup;
      const all = artLibrary(), names = [...new Set(all.map(a => a.group))];
      list.append(el('div', { class: 'chips art-chips', role: 'group', 'aria-label': 'Kinds of graphics' }, ['All', ...names].map(g => el('button', { type: 'button', class: 'chip' + ((g === 'All' ? !pick : pick === g) ? ' on' : ''), 'aria-pressed': String(g === 'All' ? !pick : pick === g), onclick: () => { App.artGroup = g === 'All' ? null : g; paint(); }, text: g }))));
      for (const a of all) {
        if (pick && a.group !== pick) continue;
        const hay = a.words || (a.label + ' ' + a.group).toLowerCase();
        if (words.every(w => hay.includes(w))) (groups[a.group] ||= []).push(a);
      }
      if (q && !Object.keys(groups).length) list.append(el('p', { class: 'hint', text: 'No graphics match that. Try a colour, a flower or a word like frame.' }));
      for (const [g, items] of Object.entries(groups)) list.append(el('h4', { text: g }), el('div', { class: 'art-grid' }, items.map(a => el('button', { type: 'button', class: 'art', title: 'Add ' + a.label, onclick: () => addImage(a.key) }, [artThumb(a.key), el('span', { text: a.label })]))));
      const shapes = SHAPES.filter(([, l]) => !q || l.toLowerCase().includes(q) || 'shapes'.includes(q));
      if (shapes.length) list.append(el('h4', { text: 'Shapes & frames' }), el('div', { class: 'shape-grid' }, shapes.map(([k, label]) => el('button', { type: 'button', class: 'shape-btn', onclick: () => addShape(k) }, [el('span', { class: 'sh sh-' + k }), el('small', { text: label })]))));
      if (!q || /stamp|post/.test(q)) {
        const postal = el('div', { class: 'shape-grid' }, [
          el('button', { type: 'button', class: 'shape-btn', onclick: addStamp }, [el('span', { class: 'sh sh-stamp' }), el('small', { text: 'Stamp' })]),
          el('button', { type: 'button', class: 'shape-btn', onclick: addPostmark }, [el('span', { class: 'sh sh-postmark' }), el('small', { text: 'Postmark' })]),
        ]);
        if ((f.extras || []).includes('postal')) list.prepend(el('h4', { text: 'Stamps & postmarks' }), postal); else list.append(el('h4', { text: 'Stamps & postmarks' }), postal);
      }
      if (!list.childElementCount) list.append(el('p', { class: 'hint', text: `Nothing called “${q}” yet.` }));
    };
    box.append(searchBox(App.artQ || '', 'Search graphics', v => { App.artQ = v; paint(); }), list); paint();
  } else if (tab === 'uploads') {
    const file = el('input', { type: 'file', accept: 'image/*', hidden: true, onchange: e => { addUpload(e.target.files[0]); e.target.value = ''; } });
    const ups = (App.project.uploads || []).filter(u => ART['up-' + u.id]);
    box.append(file,
      el('button', { type: 'button', class: 'upload-btn', onclick: () => file.click() }, [el('span', { class: 'plus', text: '+' }), el('span', {}, [el('b', { text: 'Upload an image' }), el('small', { text: 'Photos, logos, your own paintings' })])]),
      ups.length ? el('div', { class: 'art-grid' }, ups.map(u => el('button', { type: 'button', class: 'art', title: 'Add ' + u.name, onclick: () => { const c = centreOfSide(); addItem(img('up-' + u.id, c.x, c.y, c.w * 0.6)); } }, [artThumb('up-' + u.id), el('span', { text: u.name })])))
        : el('p', { class: 'hint', text: 'Your uploads stay with this project. Paintings on plain paper can have the paper taken out once they are on the sheet.' }));
    box.ondragover = e => e.preventDefault();
    box.ondrop = e => { e.preventDefault(); addUpload(e.dataTransfer.files[0]); };
  } else if (tab === 'text') {
    box.append(el('h4', { text: 'Tap to add' }), el('div', { class: 'text-presets' }, TEXT_PRESETS.map(p => el('button', { type: 'button', class: 'text-preset ' + p.cls, onclick: () => addText(p), text: p.label }))),
      el('h4', { text: 'Colour of words' }), swatchRow('', (c, live) => { const one = App.mode === 'flat' ? selItem() : null; if (one && one.type === 'text') { one.color = c; if (!live) { trackEd('text_colour_picked', { colour: colourName(c), on: 'one text box' }); commit(); } changed(true); return; } if (!live) trackEd('text_colour_picked', { colour: colourName(c), on: 'all words' }); setAllText(it => { it.color = c; }, n => `Recoloured ${n} text box${n === 1 ? '' : 'es'}`); }),
      el('p', { class: 'field-note', text: 'Click a text box on the card to colour just those words, each in its own colour. With nothing selected, every text box on both sides changes.' }),
      eventPanel());
  } else if (tab === 'paper') {
    const nm = sideNames(f), split = !f.oneSided && (App.paperSplit === pc.id || d.inside.bg !== d.outside.bg);
    const sidesFor = s => split ? [s] : (f.oneSided ? ['outside'] : ['outside', 'inside']);
    const setBg = (sides, c, live) => {
      for (const s of sides) d[s].bg = c;
      if (live) { changed(); return; }
      trackEd('paper_colour_picked', { colour: colourName(c) });
      commit();
      const n = fixContrast(d, sides);
      if (n) { commit(); toast(`Changed ${n} text colour${n === 1 ? '' : 's'} so ${n === 1 ? 'it stays' : 'they stay'} readable`, { label: 'Undo', fn: undo }); }
      changed(true); buildLeft();
    };
    if (split) box.append(el('h4', { text: `${nm.outside} colour` }), swatchRow(d.outside.bg, (c, l) => setBg(['outside'], c, l)), el('h4', { text: `${nm.inside} colour` }), swatchRow(d.inside.bg, (c, l) => setBg(['inside'], c, l)));
    else box.append(el('h4', { text: 'Paper colour' }), swatchRow(d.outside.bg, (c, l) => setBg(sidesFor('outside'), c, l)));
    if (!f.oneSided) box.append(el('label', { class: 'toggle-row' }, [el('span', { text: f.hinges.length ? 'Different colour inside' : 'Different colour on the back' }), el('span', { class: 'switch' }, [el('input', { type: 'checkbox', checked: split, onchange: e => {
      if (e.target.checked) App.paperSplit = pc.id;
      else { App.paperSplit = null; d.inside.bg = d.outside.bg; d.inside.pattern = d.outside.pattern; d.inside.pc = d.outside.pc; fixContrast(d, ['inside']); commit(); changed(true); }
      buildLeft();
    } }), el('span', { 'aria-hidden': 'true' })])]));
    box.append(el('p', { class: 'field-note', text: 'Words change colour on their own when they would get hard to read.' }));
    const ps = split ? [App.side] : sidesFor('outside'), sd = d[ps[0]];
    box.append(el('h4', {}, [el('span', { text: 'Pattern' }), split ? el('small', { text: nm[App.side] }) : null]),
      el('div', { class: 'pattern-grid' }, Object.entries(PATTERNS).map(([k, v]) => el('button', { type: 'button', class: 'chip' + ((sd.pattern || 'none') === k ? ' on' : ''), onclick: () => { for (const s of ps) d[s].pattern = k; trackEd('pattern_picked', { pattern: v }); commit(); changed(); buildLeft(); }, text: v }))));
    if (sd.pattern && !['none', 'wash'].includes(sd.pattern)) box.append(el('h4', { text: 'Pattern colour' }), swatchRow(sd.pc || '', (c, live) => { for (const s of ps) d[s].pc = c; if (live) changed(); else { commit(); changed(); buildLeft(); } }));
    box.append(el('h4', { text: 'Paper texture' }), el('div', { class: 'tex-grid' }, Object.entries(TEXTURES).map(([k, label]) => {
      const c = document.createElement('canvas'); c.width = 72; c.height = 96; const x = c.getContext('2d');
      x.fillStyle = d.outside.bg; x.fillRect(0, 0, 72, 96); x.scale(72 / 30, 72 / 30); drawTexture(x, k, 0, 0, 30, 40);
      return el('button', { type: 'button', class: 'tex-opt' + ((d.texture || 'smooth') === k ? ' on' : ''), onclick: () => { d.texture = k; trackEd('paper_picked', { paper: label }); commit(); changed(true); buildLeft(); } }, [c, el('span', { text: label })]);
    })), el('p', { class: 'field-note', text: 'Shown on screen and in 3D. Print on that paper and it brings its own feel.' }));
    box.append(el('h4', { text: 'Finish' }), el('div', { class: 'finish-grid' }, Object.entries(FINISHES).map(([k, label]) => el('button', { type: 'button', class: 'finish-opt', onclick: () => { const one = App.mode === 'flat' ? selItem() : null; if (one && (one.type === 'text' || one.type === 'image')) { one.finish = k; trackEd('finish_picked', { finish: label, on: one.type === 'image' ? 'graphic' : one.type }); commit(); changed(true); toast(`${label} on the selected ${one.type === 'image' ? 'graphic' : 'words'} only`); return; } trackEd('finish_picked', { finish: label, on: 'all words' }); setAllText(it => { it.finish = k; }, n => `${label} on ${n} text box${n === 1 ? '' : 'es'}`); } }, [el('i', { class: k }), el('span', { text: label })]))),
      el('p', { class: 'field-note', text: 'With a text box or graphic selected, only that one changes. With nothing selected, every text box changes.' }));
    const sel = el('select', { id: 'gsm', onchange: e => { pc.gsm = +e.target.value; Stage.setThickness(gsmToMm(pc.gsm)); touch(); buildLeft(); } });
    for (const v of [160, 200, 230, 250, 270, 300, 350, 400]) { const ok = v >= f.paper.min && v <= f.paper.max; sel.append(el('option', { value: v, text: `${v} gsm${v === f.paper.rec ? ' — recommended' : ok ? '' : ' — not ideal'}` })); }
    sel.value = pc.gsm || f.paper.rec;
    const stock = el('select', { id: 'stock', onchange: e => { App.stock = e.target.value; Stage.setStock(App.stock); } }, Object.entries(STOCKS).map(([hex, n]) => el('option', { value: hex, text: n })));
    stock.value = App.stock || '#fbf4e6';
    box.append(...measurePanel());
    box.append(...shapePicker('Die-cut shape'));
    box.append(el('h4', { text: 'Weight' }), el('div', { class: 'select' }, [sel]), el('p', { class: 'field-note', text: `${gsmToLb(pc.gsm || f.paper.rec)} lb cover · ${gsmToMm(pc.gsm || f.paper.rec)} mm thick · ${f.paper.min}–${f.paper.max} gsm works best` }),
      field('Card edges in 3D', el('div', { class: 'select' }, [stock])));
  } else if (tab === 'templates') {
    box.append(lookMakerPanel());
    box.append(...measurePanel());
    box.append(...shapePicker('Shape'));
    const many = App.project.pieces.length > 1;
    if (App.lookAll == null) App.lookAll = many;
    box.append(el('h4', { text: 'Look' }), el('p', { class: 'hint', style: 'margin-top:0', text: 'Your words and anything you added come with you. Undo brings the old look back.' }));
    if (many) box.append(el('label', { class: 'chk', style: 'margin:0 0 10px' }, [el('input', { type: 'checkbox', checked: !!App.lookAll, onchange: e => { App.lookAll = e.target.checked; } }), `Change all ${App.project.pieces.length} pieces in this project`]));
    const grid = el('div', { class: 'mini-tpls' });
    for (const key of [...projectLooks(App.project), ...STYLE_ORDER, ...(App.project.pieces.some(x => isOb(x.styleKey)) ? OB_ORDER : [])]) {
      const st = STYLES[key], dd = buildDesign(f, key, App.project.details);
      grid.append(el('button', { type: 'button', class: 'mini-tpl' + (pc.styleKey === key ? ' on' : ''), onclick: () => pickLook(key) },
        [el('img', { src: thumbnail(f, dd, 'outside', 120).toDataURL(), alt: '' }), el('small', {}, [st.name, st.custom ? el('span', { class: 'pill', text: 'Yours' }) : null])]));
    }
    box.append(grid);
  }
}
// Put a look on this piece, or on every piece when "Change all" is ticked.
function pickLook(key) {
  const pc = App.piece, f = F(), st = STYLES[key], many = App.project.pieces.length > 1;
  track('template_picked', { template: st.custom ? 'described' : key, look: st.custom ? 'described' : key, format: pc.formatId, from: 'editor', all: !!(many && App.lookAll) });
  if (!st.custom) trackPremium('look', key, 'editor');
  if (many && App.lookAll) return applyTheme(key);
  const was = pc.styleKey; pc.styleKey = key; const tex = D().texture, sh = D().shape;
  pc.design = carryOver(D(), buildDesign(f, key, App.project.details), was, key); pc.design.texture = st.texture || tex; if (sh) pc.design.shape = sh;
  App.sel = null; commit(); changed(true); buildLeft();
  toast(`Applied ${st.name}. Your words came with you`, { label: 'Undo', fn: undo });
}
// One theme for the whole collection: every piece takes the new look and keeps your words,
// the edge follows the theme unless you picked a shape yourself, and new pieces match.
function applyTheme(key, { quiet } = {}) {
  const p = App.project, st = STYLES[key], snap = JSON.stringify({ theme: p.theme ?? null, pieces: p.pieces.map(q => ({ id: q.id, styleKey: q.styleKey, shape: q.shape, design: q.design })) });
  for (const q of p.pieces) {
    const base = FORMAT[q.formatId], was = q.styleKey, oldEdge = STYLES[was]?.edge;
    if (!q.shape || q.shape === oldEdge) q.shape = themeEdge(base, key);
    const f2 = pieceFormat(q), old = q.design || buildDesign(f2, was, p.details), tex = old.texture;
    q.styleKey = key;
    q.design = carryOver(old, buildDesign(f2, key, p.details), was, key); if (st.texture || tex) q.design.texture = st.texture || tex; q.design.shape = q.shape || null;
    q.rev = (q.rev || 0) + 1;
  }
  p.theme = key !== 'blank' ? key : undefined;
  afterThemeChange();
  if (quiet) return;
  toast(`${st.name} is now on all ${p.pieces.length} pieces. Your words came with you`, { label: 'Undo', fn: () => {
    const o = JSON.parse(snap); p.theme = o.theme || undefined;
    for (const r of o.pieces) { const q = p.pieces.find(x => x.id === r.id); if (q) Object.assign(q, { styleKey: r.styleKey, shape: r.shape, design: r.design, rev: (q.rev || 0) + 1 }); }
    afterThemeChange();
  } });
}
function afterThemeChange() {
  App.sel = null;
  hist.past = []; hist.future = []; hist.cur = JSON.stringify(D()); updateHistUI();
  touch(); rebuildGeometry(); changed(true); buildLeft(); buildInspector(); refreshStripSoon();
}
// Food gifts that wrap something real: type the jar lid, the bar or the box and the dieline follows.
function measurePanel() {
  const pc = App.piece, base = FORMAT[pc.formatId];
  if (!base.dims) return [];
  const cur = clampDims(base, pc.dims || {}), inputs = {};
  const apply = () => {
    const dims = clampDims(base, Object.fromEntries(Object.entries(inputs).map(([k, i]) => [k, i.value])));
    if (JSON.stringify(dims) === JSON.stringify(cur)) return;
    resizePiece(pc, dims);
    // the matchbox drawer and its sleeve keep the same size
    for (const q of App.project.pieces) if (q !== pc && (base.pair?.includes(q.formatId) || FORMAT[q.formatId].pair?.includes(pc.formatId))) resizePiece(q, dims);
    App.sel = null; commit(); rebuildGeometry(); buildLeft(); buildInspector(); refreshStripSoon();
    trackEd('measurements_changed', { format: base.id });
  };
  const rows = base.dims.map(d => {
    const i = el('input', { type: 'number', min: d.min, max: d.max, step: 0.5, value: cur[d.k], inputmode: 'decimal', 'aria-label': `${d.label} in millimetres`, onchange: apply, onkeydown: e => { if (e.key === 'Enter') e.target.blur(); } });
    inputs[d.k] = i;
    return el('label', { class: 'field measure' }, [el('span', { text: d.label }), el('span', { class: 'mm-in' }, [i, el('small', { text: 'mm' })])]);
  });
  return [el('h4', { text: 'Measurements' }), el('div', { class: 'detail-form' }, rows),
    el('p', { class: 'field-note', text: `${F().size}. Measure with a ruler or tape and type the size; the cut lines, folds and holes follow. Your words stay.` })];
}
function resizePiece(pc, dims) {
  const keys = (FORMAT[pc.formatId].dims || []).map(d => d.k);
  pc.dims = Object.fromEntries(keys.filter(k => k in dims).map(k => [k, dims[k]]));
  const f2 = pieceFormat(pc), fresh = buildDesign(f2, pc.styleKey, App.project.details);
  const kept = carryOver(pc.design, fresh, pc.styleKey, pc.styleKey);
  for (const k of ['texture', 'shape']) if (pc.design?.[k]) kept[k] = pc.design[k];
  pc.design = kept;
}
// die-cut shapes for this piece; shown under Design and under Paper (testers look for them in both)
function shapePicker(title) {
  const pc = App.piece, d = D(), base = FORMAT[pc.formatId], opts = shapeOptions(base);
  if (!opts.length) return [];
  const cur = pc.shape || null, shapes = [{ id: null, name: 'Original' }, ...opts.filter(s => s.id !== base.panels[0].shape)];
  return [el('h4', { text: title }), el('div', { class: 'shape-tpls' }, shapes.map(s => {
    const f2 = pieceFormat({ formatId: pc.formatId, dims: pc.dims, shape: s.id });
    return el('button', { type: 'button', class: 'shape-tpl' + (cur === s.id ? ' on' : ''), title: s.name, onclick: () => setShape(s.id) }, [el('img', { src: thumbnail(f2, d, 'outside', 110).toDataURL(), alt: '' }), el('span', { text: s.name })]);
  }))];
}
function setShape(id) {
  trackEd('shape_picked', { shape: id || 'original' }); trackPremium('shape', id, 'editor');
  App.piece.shape = id || null; D().shape = id || null; App.sel = null;
  commit(); rebuildGeometry(); buildLeft(); buildInspector();
}

/* ---------- slider with value readout + typed entry ---------- */
// scale: displayed = value * scale. Returns the wrapper; wrapper.setValue(v) updates it from outside.
function slider({ id, label, min, max, step = 1, value, unit = '', scale = 1, decimals = 0, onInput, onCommit }) {
  const fmt = v => (+(v * scale).toFixed(decimals)).toString();
  const range = el('input', { id, type: 'range', min, max, step, value, 'aria-label': label });
  const num = el('input', { id: id + '-num', type: 'number', min: min * scale, max: max * scale, step: step * scale, value: fmt(value), 'aria-label': `${label} value`, inputmode: 'decimal' });
  const bubble = el('span', { class: 'sf-bubble', 'aria-hidden': 'true', text: fmt(value) + unit });
  const paint = v => {
    const p = ((v - min) / (max - min)) * 100;
    const c = Math.min(100, Math.max(0, p)); wrap.style.setProperty('--p', c + '%'); wrap.style.setProperty('--pn', c / 100);
    bubble.textContent = fmt(v) + unit;
  };
  range.addEventListener('input', () => { const v = +range.value; num.value = fmt(v); paint(v); onInput(v); });
  range.addEventListener('change', () => onCommit && onCommit());
  const fromNum = () => {
    if (num.value === '' || isNaN(+num.value)) return;
    const v = Math.min(max, Math.max(min, +num.value / scale));
    range.value = v; paint(v); onInput(v);
  };
  num.addEventListener('input', fromNum);
  num.addEventListener('change', () => { num.value = fmt(+range.value); onCommit && onCommit(); });
  num.addEventListener('keydown', e => { if (e.key === 'Enter') num.blur(); });
  const wrap = el('div', { class: 'sf' }, [
    el('div', { class: 'sf-head' }, [el('label', { for: id, text: label }), el('span', { class: 'sf-num' }, [num, unit ? el('span', { class: 'sf-unit', text: unit.trim() }) : null])]),
    el('div', { class: 'sf-track' }, [range, bubble]),
    el('div', { class: 'sf-scale', 'aria-hidden': 'true' }, [el('span', { text: fmt(min) + unit }), el('span', { text: fmt(max) + unit })]),
  ]);
  wrap.setValue = v => { range.value = v; num.value = fmt(v); paint(v); };
  paint(value);
  return wrap;
}

/* ---------- right panel: inspector (desktop) / contextual tools + sheet (phone) ---------- */
const ICON = {
  caps: '<path d="M3 18L7.5 6h1L13 18M4.6 14h6.8"/><path d="M15 18v-7.5h3.2a2 2 0 0 1 0 4H15h3.6a1.8 1.8 0 0 1 0 3.5z"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16z M13.5 6.5l4 4"/>', font: '<path d="M5 19L11 5h2l6 14M8 13.5h8"/>', size: '<path d="M4 7V5h10v2M9 5v14M14 12v-1h6v1M17 11v8"/>',
  style: '<path d="M4 18c2.5-7 13.5-7 16 0"/><path d="M8 9.5L7 7.5M12 7.5V5M16 9.5l1-2"/>', colour: '<path d="M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z"/>', finish: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM18.5 16l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z"/>',
  arrange: '<path d="M20 12a8 8 0 1 1-2.6-5.9M20 4v5h-5"/>', up: '<path d="M12 19V5M6 11l6-6 6 6"/>', down: '<path d="M12 5v14M6 13l6 6 6-6"/>',
  dup: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>', del: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/>',
  flip: '<path d="M12 3v18M8.5 7L3 12l5.5 5zM15.5 7L21 12l-5.5 5z"/>', picture: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-8 8"/>',
  side: '<rect x="3" y="8" width="11" height="13" rx="1.5"/><path d="M10 8V4.5A1.5 1.5 0 0 1 11.5 3h8A1.5 1.5 0 0 1 21 4.5v10a1.5 1.5 0 0 1-1.5 1.5H14"/><path d="M6 14.5h5M9 12.5l2 2-2 2"/>',
  words: '<path d="M4 7h16M4 12h10M4 17h13"/>',
  'align-left': '<path d="M4 6h16M4 10h10M4 14h16M4 18h10"/>', 'align-center': '<path d="M4 6h16M7 10h10M4 14h16M7 18h10"/>', 'align-right': '<path d="M4 6h16M10 10h10M4 14h16M10 18h10"/>', frame: '<rect x="4" y="4" width="16" height="16" rx="1"/><rect x="7.5" y="7.5" width="9" height="9"/>', done: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
};
const ico = k => svgIcon(`<g fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${ICON[k]}</g>`);
const itemTitle = it => it.type === 'wordgrid' ? (it.solved ? 'Word search answers' : 'Word search') : it.type === 'calgrid' ? ({ month: 'Month grid', year: 'Year grid', perpetual: 'Birthday grid', week: 'Week planner', habit: 'Habit grid', meal: 'Meal grid' }[it.view] || 'Calendar') : it.type === 'text' ? 'Text' : it.type === 'image' ? (VECTOR_ART_LABEL(it.key) || 'Graphic') : it.type === 'stamp' ? 'Stamp' : it.type === 'postmark' ? 'Postmark' : it.kind === 'frame' ? 'Frame' : 'Shape';
const VECTOR_ART_LABEL = k => (typeof VECTOR_ART !== 'undefined' && VECTOR_ART[k]?.label) || ASSET_DEFS[k]?.label || ART[k]?.label;
// Groups each kind of element offers, in the order the phone toolbar shows them.
function groupsFor(it) {
  if (it.type === 'text') return [['edit', 'Edit'], ['font', 'Font'], ['align', 'Align'], ['size', 'Size'], ['colour', 'Colour'], ['style', 'Style'], ['finish', 'Finish'], ['arrange', 'Rotate']];
  if (it.type === 'image') return [['size', 'Size'], ['finish', 'Finish'], ['arrange', 'Rotate']];
  if (it.type === 'stamp') return [['picture', 'Picture'], ['words', 'Words'], ['colour', 'Colour'], ['size', 'Size'], ['arrange', 'Rotate']];
  if (it.type === 'postmark') return [['words', 'Words'], ['size', 'Size'], ['colour', 'Ink'], ['arrange', 'Rotate']];
  if (it.kind === 'frame') return [['style', 'Style'], ['size', 'Size'], ['colour', 'Colour'], ['arrange', 'Rotate']];
  if (it.type === 'wordgrid') return [['edit', 'Words'], ['size', 'Size'], ['colour', 'Colour'], ['arrange', 'Rotate']];
  return [['size', 'Size'], ['colour', 'Colour'], ['finish', 'Finish'], ['arrange', 'Rotate']];
}
// Lining up the words in a text box: the box stays where it is, the lines move inside it.
const ALIGNS = [['left', 'Left'], ['center', 'Centre'], ['right', 'Right']];
const alignIcon = it => 'align-' + (ALIGNS.some(([a]) => a === it?.align) ? it.align : 'center');
const alignPicker = (texts, onDone) => el('div', { class: 'align-pick', role: 'radiogroup', 'aria-label': 'Line up the words' }, ALIGNS.map(([a, label]) => {
  const on = texts.every(t => (t.align || 'center') === a);
  return el('button', { type: 'button', role: 'radio', 'aria-checked': on ? 'true' : 'false', class: on ? 'on' : '', title: `${label} aligned`,
    onclick: () => { texts.forEach(t => { t.align = a; }); trackEd('text_aligned', { align: a, on: texts.length > 1 ? 'several' : 'one text box' }); commit(); changed(true); onDone?.(); } }, [ico('align-' + a), el('span', { text: label })]);
}));
function moveLayer(it, dir) { const items = D()[App.side].items, i = items.indexOf(it), j = i + dir; if (j < 0 || j >= items.length) return; items.splice(i, 1); items.splice(j, 0, it); commit(); changed(true); }
function buildCtxBar(it) {
  const bar = $('#ctx-bar'); bar.innerHTML = '';
  if (!it) return;
  const btn = (k, label, fn, cls = '') => el('button', { type: 'button', class: cls, onclick: fn, 'aria-label': label }, [ico(k), el('span', { text: label })]);
  for (const [g, label] of groupsFor(it)) { const b = btn(g === 'align' ? alignIcon(it) : g, label, () => openInspGroup(g), App.inspGroup === g ? 'on' : ''); b.dataset.g = g; bar.append(b);
    if (g === 'font') bar.append(btn('caps', it.upper ? 'Aa' : 'CAPS', () => { it.upper = !it.upper; commit(); changed(true); }, it.upper ? 'on' : '')); }
  if (it.type === 'image') bar.append(btn('flip', 'Flip', () => { it.flip = !it.flip; commit(); changed(); }));
  if (twoSided()) { const b = btn('side', 'Other side', () => moveToSide([it])); b.title = sideBtnLabel(); b.setAttribute('aria-label', sideBtnLabel()); bar.append(b); }
  bar.append(btn('up', 'Forward', () => moveLayer(it, 1)), btn('down', 'Back', () => moveLayer(it, -1)), btn('dup', 'Copy', duplicateSel), btn('del', 'Delete', removeSel, 'danger'),
    btn('done', 'Done', () => { App.sel = null; closeSheets(); changed(true); }, 'done'));
}
function finishPicker(it) {
  return el('div', { class: 'finish-grid' }, Object.entries(FINISHES).map(([k, label]) => el('button', { type: 'button', class: 'finish-opt' + ((it.finish || 'none') === k ? ' on' : ''), onclick: () => { it.finish = k; trackEd('finish_picked', { finish: label, on: it.type === 'image' ? 'graphic' : it.type }); commit(); changed(true); } }, [el('i', { class: k }), el('span', { text: label })])));
}

function groupInspector(box, grp) {
  $('#insp-title').textContent = `${grp.length} selected`;
  const bx = grp.map(i => { const b = itemBounds(i); return { i, x0: i.x - b.w / 2, x1: i.x + b.w / 2, y0: i.y - b.h / 2, y1: i.y + b.h / 2 }; });
  const L = Math.min(...bx.map(b => b.x0)), R = Math.max(...bx.map(b => b.x1)), T = Math.min(...bx.map(b => b.y0)), B = Math.max(...bx.map(b => b.y1));
  const align = (fn, msg) => () => { bx.forEach(fn); commit(); changed(true); toast(msg); };
  const btn = (text, fn) => el('button', { type: 'button', class: 'btn ghost sm', onclick: fn, text });
  const texts = grp.filter(i => i.type === 'text');
  box.append(
    el('h4', { text: `${grp.length} things selected` }),
    el('p', { class: 'hint', style: 'margin-top:0', text: 'Drag any of them to move them together, or use the arrow keys. Shift-click to add or remove one.' }),
    el('h4', { text: 'Line up' }),
    el('div', { class: 'quick-add' }, [
      btn('Left edges', align(b => { b.i.x += L - b.x0; }, 'Lined up on the left')),
      btn('Centres', align(b => { b.i.x = (L + R) / 2; }, 'Centred on each other')),
      btn('Right edges', align(b => { b.i.x += R - b.x1; }, 'Lined up on the right')),
      btn('Tops', align(b => { b.i.y += T - b.y0; }, 'Lined up along the top')),
      btn('Middles', align(b => { b.i.y = (T + B) / 2; }, 'Lined up through the middle')),
      btn('Centre on the card', () => { const c = centreOfSide(), dx = c.x - (L + R) / 2; grp.forEach(i => { i.x += dx; }); commit(); changed(true); }),
    ]),
    texts.length ? el('h4', { text: texts.length > 1 ? 'Line up the words in each box' : 'Line up the words' }) : '',
    texts.length ? alignPicker(texts) : '',
    texts.length ? el('h4', { text: 'Colour of these words' }) : '',
    texts.length ? swatchRow(texts[0].color, (c, live) => { texts.forEach(t => { t.color = c; delete t.hues; }); if (!live) { commit(); trackEd('text_colour_picked', { colour: colourName(c), on: 'several' }); } changed(!live); }) : '',
    el('div', { class: 'quick-add', style: 'margin-top:14px' }, [
      twoSided() ? btn(`${sideBtnLabel()} (${grp.length})`, () => moveToSide(grp)) : '',
      btn('Deselect', () => { App.sel = null; App.multi.clear(); changed(true); }),
      el('button', { type: 'button', class: 'btn ghost sm danger', onclick: removeGroup, text: `Delete ${grp.length}` }),
    ]));
}

function buildInspector() {
  const box = $('#insp'), main = $('.ed-main'); box.innerHTML = '';
  if (!App.piece) return;
  const grp0 = App.mode === 'flat' ? selGroup() : [];
  if (grp0.length > 1) { groupInspector(box, grp0); main.classList.add('has-sel'); buildCtxBar(null); return; }
  const it = App.mode === 'flat' ? selItem() : null;
  main.classList.toggle('has-sel', !!it);
  if (!it && main.classList.contains('sheet-insp')) { main.classList.remove('sheet-insp'); App.inspGroup = null; }
  if (it && App.inspGroup && !groupsFor(it).some(([g]) => g === App.inspGroup)) { App.inspGroup = null; main.classList.remove('sheet-insp'); }
  buildCtxBar(it);
  if (App.mode === '3d' && F().digital) {
    $('#insp-title').textContent = 'On a phone';
    box.append(el('h4', { text: 'On a phone' }), el('p', { class: 'hint', style: 'margin-top:0', text: 'This is how your design arrives in an inbox or a message. Send it from Share.' }));
    return;
  }
  if (App.mode === '3d') {
    $('#insp-title').textContent = 'See it real';
    const open = slider({ id: 'open', label: 'Open', min: 0, max: 100, value: Math.round(Stage.t * 100), unit: '%', onInput: v => { Stage.stop(); Stage.applyPose(v / 100); } });
    Stage.onPose = t => open.setValue(Math.round(t * 100));
    const still = Stage.isStatic(F());
    box.append(
      el('h4', { text: 'See it real' }),
      still ? '' : el('button', { type: 'button', class: 'btn wide', onclick: () => Stage.play(2600), text: F().kind === 'envelope' ? '▶  Open the flap' : '▶  Play opening' }),
      still ? '' : open,
      el('h4', { text: 'Setting' }),
      el('div', { class: 'pattern-grid' }, Object.entries(Stage.SCENES).map(([k, sc]) => el('button', { type: 'button', class: 'chip' + (App.scene === k || (!App.scene && k === 'linen') ? ' on' : ''), onclick: () => { App.scene = k; trackEd('setting_picked', { setting: Stage.SCENES[k]?.label || k }); Stage.setScene(k); buildInspector(); }, text: sc.label }))),
      el('h4', { text: 'Camera' }),
      el('div', { class: 'pattern-grid' }, [['three-quarter', '¾ view'], ['front', 'Front'], ['top', 'Top']].map(([k, l]) => el('button', { type: 'button', class: 'chip', onclick: () => Stage.frameCamera(k), text: l }))),
      el('label', { class: 'chk' }, [el('input', { type: 'checkbox', id: 'spin', checked: App.spin, onchange: e => { App.spin = e.target.checked; Stage.setAutoRotate(App.spin); } }), 'Turntable']),
      el('p', { class: 'hint', text: 'Drag to orbit, pinch or scroll to zoom. Switch back to Flat to edit.' }),
    );
    return;
  }
  const sd = D()[App.side];
  if (!it) {
    $('#insp-title').textContent = 'This side';
    box.append(el('h4', { text: F().oneSided ? 'The sheet' : `${sideNames(F())[App.side]} of the sheet` }),
      el('p', { class: 'hint', style: 'margin-top:0', text: 'Select something on the sheet to edit it. Double-click words to type. Shift-click or Shift-drag to select several, or ⌘A for everything.' }),
      el('label', { class: 'chk' }, [el('input', { type: 'checkbox', checked: !!App.multiMode, onchange: e => { App.multiMode = e.target.checked; toast(App.multiMode ? 'Tap things to add them to the selection, or drag a box round them' : 'Back to selecting one at a time'); } }), 'Select several (tap to add)']),
      field('Paper colour', swatchRow(sd.bg, (c, live) => {
        const sides = F().oneSided || App.paperSplit === App.piece.id || D().inside.bg !== D().outside.bg ? [App.side] : ['outside', 'inside'];
        for (const s of sides) D()[s].bg = c; if (live) { changed(); return; }
        trackEd('paper_colour_picked', { colour: colourName(c) });
        commit(); const n = fixContrast(D(), sides); if (n) { commit(); toast(`Changed ${n} text colour${n === 1 ? '' : 's'} so ${n === 1 ? 'it stays' : 'they stay'} readable`, { label: 'Undo', fn: undo }); } changed(true); if (App.leftTab === 'paper') buildLeft();
      })),
      el('div', { class: 'quick-add' }, [
        el('button', { type: 'button', class: 'btn ghost sm', onclick: () => addText(TEXT_PRESETS[0]), text: '+ Heading' }),
        el('button', { type: 'button', class: 'btn ghost sm', onclick: () => addText(TEXT_PRESETS[13]), text: '+ Body text' }),
        el('button', { type: 'button', class: 'btn ghost sm', onclick: () => { App.leftTab = 'paper'; buildLeft(); }, text: 'Paper & finishes' }),
      ]));
    if (D().cal) calSettings(box);
    return;
  }
  $('#insp-title').textContent = (groupsFor(it).find(([g]) => g === App.inspGroup) || [, itemTitle(it)])[1];
  const items = sd.items, i = items.indexOf(it);
  const set = (k, v, rebuild) => { it[k] = v; changed(rebuild); commitSoon(); };
  const sec = (g, label, kids) => box.append(el('section', { class: 'ig', 'data-g': g }, [label ? el('h4', { text: label }) : null, ...kids]));
  box.append(el('div', { class: 'insp-head' }, [
    el('h4', { text: itemTitle(it) }),
    el('div', { class: 'row' }, [
      el('button', { type: 'button', class: 'icon-btn', title: 'Bring forward', 'aria-label': 'Bring forward', disabled: i === items.length - 1, onclick: () => moveLayer(it, 1) }, '↑'),
      el('button', { type: 'button', class: 'icon-btn', title: 'Send backward', 'aria-label': 'Send backward', disabled: i === 0, onclick: () => moveLayer(it, -1) }, '↓'),
      el('button', { type: 'button', class: 'icon-btn', title: 'Duplicate (⌘D)', 'aria-label': 'Duplicate', onclick: duplicateSel }, iconCopy()),
      el('button', { type: 'button', class: 'icon-btn danger', title: 'Delete', 'aria-label': 'Delete', onclick: removeSel }, iconTrash()),
    ]),
  ]));
  if (twoSided()) box.append(el('button', { type: 'button', class: 'btn ghost sm side-move', title: ed.both ? 'Or drag it across onto the other side' : '', onclick: () => moveToSide([it]) }, [ico('side'), sideBtnLabel()]));
  const W = Math.round(Math.max(geom(F()).W, geom(F()).H));
  if (D().cal && calPageCount(D()) > 1 && it.type !== 'calgrid') {
    const cal = D().cal;
    sec('months', 'Shows on', [el('div', { class: 'seg' }, [['All months', null], [`Only ${calLabel(cal, it.month ?? cal.cur)}`, it.month ?? cal.cur]].map(([l, v]) => el('button', { type: 'button', class: (it.month ?? null) === v ? 'on' : '', onclick: () => { if (v == null) delete it.month; else it.month = v; commit(); changed(true); }, text: l })))]);
  }
  if (it.type === 'wordgrid') {
    // the puzzle and its answers on the back share one list of words
    const sync = patch => { Object.assign(it, patch); for (const sd2 of [D().outside, D().inside]) for (const x of sd2.items) { if (x.type === 'wordgrid') Object.assign(x, patch); if (x.wordlist) x.text = wordListText(it.words); } changed(true); commitSoon(); };
    const ta = el('textarea', { rows: 4, 'aria-label': 'Words to hide, one per line', oninput: e => sync({ words: e.target.value.split(/[\n,]/).map(w => w.trim()).filter(Boolean).slice(0, 14) }) });
    ta.value = (it.words || []).join('\n');
    const res = wordSearch(it.words || [], it.n || 10, it.seed || 1);
    sec('edit', 'Words to hide', [ta, el('p', { class: 'field-note', text: res.missing.length ? `${res.missing.join(', ')} didn’t fit. Make the grid bigger or the word shorter.` : `All ${res.placed.length} words fit. Letters only; up to ${it.n || 10} letters each.` }),
      el('div', { class: 'seg' }, [8, 10, 12, 14].map(n => el('button', { type: 'button', class: (it.n || 10) === n ? 'on' : '', onclick: () => { sync({ n }); buildInspector(); }, text: `${n} × ${n}` }))),
      el('button', { type: 'button', class: 'btn ghost sm wide', style: 'margin-top:10px', onclick: () => sync({ seed: ((it.seed || 1) % 997) + 1 }), text: 'Shuffle the letters' })]);
    sec('size', 'Size', [slider({ id: 'insp-w', label: 'Width', min: 30, max: Math.round(geom(F()).W), step: 0.5, value: it.w, unit: ' mm', decimals: 1, onInput: v => { it.w = it.h = v; changed(); commitSoon(); } })]);
    sec('colour', 'Colours', [field('Letters', swatchRow(it.color, pickColour(it, 'color', true))), field('Answers', swatchRow(it.accent, pickColour(it, 'accent', true)))]);
  } else if (it.type === 'calgrid') {
    const NUM_FONTS = ['serif', 'modern', 'display', 'didone', 'fraunces', 'sans', 'geo', 'hand', 'marker'];
    sec('colour', 'Colours', [field('Numbers and lines', swatchRow(it.color, pickColour(it, 'color', true))), field('Highlights', swatchRow(it.accent, pickColour(it, 'accent', true)))]);
    sec('font', 'Numbers', [el('div', { class: 'font-list', role: 'listbox', 'aria-label': 'Typeface for numbers' }, NUM_FONTS.map(k => el('button', { type: 'button', role: 'option', 'aria-selected': it.font === k ? 'true' : 'false', class: 'font-opt' + (it.font === k ? ' on' : ''), onclick: () => { it.font = k; commit(); changed(true); } }, [el('span', { class: 'aa', style: `font:${FONTS[k].css(19)}`, text: '24' }), el('span', { class: 'fname', style: `font:${FONTS[k].css(k === 'sans' || k === 'geo' ? 14 : 18)}`, text: FONTS[k].label })])))]);
    if (it.view === 'month') sec('style', 'Grid', [el('div', { class: 'seg' }, [['Boxes', 'boxes'], ['Rows', 'rows'], ['No lines', 'none']].map(([l, v]) => el('button', { type: 'button', class: (it.grid || 'boxes') === v ? 'on' : '', onclick: () => { it.grid = v; commit(); changed(true); }, text: l })))]);
    if (it.view === 'habit') { const ta = el('textarea', { rows: 6, 'aria-label': 'Habits, one per line', oninput: e => set('habits', e.target.value.split('\n')) }); ta.value = (it.habits || ['Drink water', 'Walk outside', 'Read', 'Stretch', 'Write a line', 'No phone in bed']).join('\n'); sec('edit', 'Habits (one per line)', [ta]); }
    if (it.view === 'meal') sec('edit', 'Meals', [el('input', { type: 'text', value: (it.meals || ['Breakfast', 'Lunch', 'Dinner']).join(', '), 'aria-label': 'Meals, separated by commas', oninput: e => set('meals', e.target.value.split(',').map(x => x.trim()).filter(Boolean).slice(0, 5)) })]);
    sec('size', 'Size', [slider({ id: 'insp-w', label: 'Width', min: 30, max: Math.round(geom(F()).W), step: 0.5, value: it.w, unit: ' mm', decimals: 1, onInput: v => set('w', v) }),
      slider({ id: 'insp-h', label: 'Height', min: 30, max: Math.round(geom(F()).H), step: 0.5, value: it.h, unit: ' mm', decimals: 1, onInput: v => set('h', v) })]);
    sec('dates', 'Dates', [el('button', { type: 'button', class: 'btn ghost sm wide', onclick: () => { App.sel = null; changed(true); }, text: 'Year, months and dates to remember' })]);
  } else if (it.type === 'text') {
    const own = () => { if (!it.ev) return; Suite.detach(it); toast('These words are now this piece’s own', { label: 'Follow the suite', fn: () => { Suite.relink(it, App.project); commit(); changed(true); buildInspector(); if (App.leftTab === 'personalise') buildLeft(); } }); };
    const ta = el('textarea', { id: 'insp-text', rows: 3, 'aria-label': 'Words', oninput: e => { const was = !!it.ev; own(); set('text', e.target.value || ' '); const pz = $(`[data-pz="${it.id}"]`); if (pz) pz.value = it.text; else if (was && App.leftTab === 'personalise') buildLeft(); } }); ta.value = it.text;
    const follows = it.ev ? el('p', { class: 'pz-follow' }, [el('span', { text: 'Follows the details for every piece. Typing here makes these words this piece’s own.' }),
      el('button', { type: 'button', class: 'pz-link', onclick: () => { App.sel = null; setEdMode('personalise', { open: true }); changed(true); }, text: 'Change the details' })]) : null;
    sec('edit', 'Words', [follows, ta, messageIdeas(it, t => { own(); ta.value = t; set('text', t); trackEd('message_idea_used', {}); })]);
    sec('font', 'Typeface', [el('div', { class: 'font-list', role: 'listbox', 'aria-label': 'Typeface', id: 'insp-font' }, fontChoices().map(([k, v]) => el('button', {
      type: 'button', role: 'option', 'aria-selected': it.font === k ? 'true' : 'false', class: 'font-opt' + (it.font === k ? ' on' : ''), onclick: () => { it.font = k; trackEd('font_picked', { font: v.label }); commit(); changed(true); },
    }, [el('span', { class: 'aa', style: `font:${v.css(20)}`, text: 'Aa' }), el('span', { class: 'fname', style: `font:${v.css(k === 'caps' || k === 'sans' || k === 'geo' ? 14 : 19)}`, text: v.label })]))),
      el('label', { class: 'btn ghost sm wide own-font' }, ['Add your own font', el('input', { type: 'file', accept: '.ttf,.otf,.woff,.woff2', class: 'vh', onchange: e => { addFont(e.target.files[0], it); e.target.value = ''; } })]),
      el('p', { class: 'field-note', text: 'It stays with this project. Please only add fonts you have the right to use.' })]);
    sec('align', 'Line up the words', [alignPicker([it])]);
    sec('size', '', [
      slider({ id: 'insp-size', label: 'Size', min: 4, max: 80, step: 0.5, value: it.size, unit: ' pt', decimals: 1, onInput: v => set('size', v) }),
      slider({ id: 'insp-lh', label: 'Line height', min: 0.8, max: 2.2, step: 0.02, value: it.lh || 1.18, decimals: 2, onInput: v => set('lh', v) }),
      slider({ id: 'insp-ls', label: 'Letter spacing', min: 0, max: 0.4, step: 0.01, value: it.ls || 0, scale: 1000, onInput: v => set('ls', v) })]);
    sec('colour', 'Colour', [wordHues(it), swatchRow(App.hueFor === it.id && App.hueWords?.size ? it.hues?.[[...App.hueWords][0]] || it.color : it.color, pickTextColour(it)),
      el('button', { type: 'button', class: 'btn ghost sm wide', onclick: () => { const c = it.color; setAllText(x => { x.color = c; delete x.hues; }, n => `Used this colour on all ${n} text boxes`); }, text: 'Use this colour for all words' })]);
    sec('style', 'Style', [
      field('Case', el('div', { class: 'seg' }, [['As typed', false], ['ALL CAPS', true]].map(([l, v]) => el('button', { type: 'button', class: !!it.upper === v ? 'on' : '', onclick: () => { it.upper = v; commit(); changed(true); }, text: l })))),
      slider({ id: 'insp-curve', label: 'Curve', min: -1, max: 1, step: 0.05, value: it.curve || 0, scale: 100, unit: '', onInput: v => set('curve', Math.abs(v) < 0.04 ? 0 : v) }),
      el('p', { class: 'field-note', text: 'Drag right to arch the words like a rainbow, left to make a smile.' })]);
    sec('finish', 'Finish', [finishPicker(it)]);
  } else if (it.type === 'image') {
    const kids = [slider({ id: 'insp-w', label: 'Width', min: 4, max: Math.round(W * 1.6), step: 0.5, value: it.w, unit: ' mm', decimals: 1, onInput: v => set('w', v) }),
      slider({ id: 'insp-op', label: 'Opacity', min: 0.1, max: 1, step: 0.01, value: it.opacity ?? 1, scale: 100, unit: '%', onInput: v => set('opacity', v) }),
      el('button', { type: 'button', class: 'btn ghost sm wide', onclick: () => { it.flip = !it.flip; commit(); changed(); }, text: 'Flip horizontally' })];
    const up = it.key.startsWith('up-') && (App.project.uploads || []).find(u => 'up-' + u.id === it.key);
    if (up) kids.push(el('button', { type: 'button', class: 'btn ghost sm wide', onclick: async () => {
      const cut = keyedUpload(up); App.project.uploads.push(cut); await registerUpload(cut); it.key = 'up-' + cut.id; commit(); changed(true); buildLeft(); toast('Background removed', { label: 'Undo', fn: undo });
    }, text: 'Remove paper background' }), el('p', { class: 'field-note', text: 'Works best on paintings and drawings on plain paper.' }));
    sec('size', 'Size', kids);
    sec('finish', 'Finish', [finishPicker(it), el('p', { class: 'field-note', text: 'Foil turns the graphic into metallic foil. Letterpress and emboss press it into the paper.' })]);
  } else if (it.type === 'stamp') {
    const keys = ['cherries', 'lemon', 'bloom', 'blossom', 'bellflower', 'laurel', 'bow', 'butterfly', 'fig', 'poppy-peach-head', 'dopamine-red-tulips', 'folk-pink-tulip-sprig', 'bluebell-blue-stem', 'dopamine-lemon-branch', 'butterfly-yellow-watercolour', 'star', 'holly', 'gift', ...(App.project.uploads || []).map(u => 'up-' + u.id)].filter(k => ART[k] && (k === it.art || !xmasAway('art', k)));
    sec('picture', 'Picture', [el('div', { class: 'stamp-arts' }, keys.map(k => el('button', { type: 'button', class: 'stamp-art' + (it.art === k ? ' on' : ''), title: VECTOR_ART_LABEL(k), onclick: () => { it.art = k; commit(); changed(true); } }, artThumb(k))))]);
    sec('words', 'Words', [field('Value', el('input', { type: 'text', value: it.value || '', 'aria-label': 'Stamp value', oninput: e => set('value', e.target.value) })),
      field('Caption', el('input', { type: 'text', value: it.caption || '', placeholder: 'e.g. Garden post', 'aria-label': 'Stamp caption', oninput: e => set('caption', e.target.value) }))]);
    sec('colour', 'Stamp colour', [swatchRow(it.color, pickColour(it, 'color', true))]);
    sec('size', 'Size', [slider({ id: 'insp-w', label: 'Width', min: 8, max: 60, step: 0.5, value: it.w, unit: ' mm', decimals: 1, onInput: v => set('w', v) })]);
  } else if (it.type === 'postmark') {
    sec('words', 'Words', [field('Around the ring', el('input', { type: 'text', value: it.text || '', 'aria-label': 'Postmark words', oninput: e => set('text', e.target.value) })),
      field('Date', el('input', { type: 'text', value: it.date || '', 'aria-label': 'Postmark date', oninput: e => set('date', e.target.value) }))]);
    sec('size', 'Size', [slider({ id: 'insp-w', label: 'Size', min: 8, max: 50, step: 0.5, value: it.w, unit: ' mm', decimals: 1, onInput: v => set('w', v) })]);
    sec('colour', 'Ink', [swatchRow(it.color, pickColour(it, 'color', true))]);
  } else if (it.kind === 'frame') {
    sec('style', 'Frame style', [el('div', { class: 'frame-grid' }, Object.entries(FRAME_STYLES).map(([k, label]) => {
      const c = document.createElement('canvas'); c.width = 96; c.height = 64; const x = c.getContext('2d'); x.scale(2, 2); x.translate(24, 16); x.strokeStyle = PAL.cobalt;
      drawFrame(x, { w: 38, h: 24, style: k, stroke: 0.9, radius: 0 });
      return el('button', { type: 'button', class: 'frame-opt' + ((it.style || 'line') === k ? ' on' : ''), onclick: () => { it.style = k; commit(); changed(true); } }, [c, el('small', { text: label })]);
    }))]);
    const kids = [slider({ id: 'insp-w', label: 'Width', min: 4, max: Math.round(geom(F()).W), step: 0.5, value: it.w, unit: ' mm', decimals: 1, onInput: v => set('w', v) }),
      slider({ id: 'insp-h', label: 'Height', min: 4, max: Math.round(geom(F()).H), step: 0.5, value: it.h, unit: ' mm', decimals: 1, onInput: v => set('h', v) }),
      slider({ id: 'insp-stroke', label: 'Line weight', min: 0.15, max: 2, step: 0.05, value: it.stroke || 0.35, unit: ' mm', decimals: 2, onInput: v => set('stroke', v) })];
    if (['line', 'double', 'dashed', 'dotted', 'ribbon'].includes(it.style || 'line')) kids.push(slider({ id: 'insp-rad', label: 'Corner radius', min: 0, max: 20, step: 0.5, value: it.radius || 0, unit: ' mm', decimals: 1, onInput: v => set('radius', v) }));
    sec('size', 'Size', kids);
    sec('colour', 'Colour', [swatchRow(it.color, pickColour(it, 'color', true))]);
  } else {
    const kids = [slider({ id: 'insp-w', label: it.kind === 'circle' ? 'Diameter' : 'Width', min: 1, max: Math.round(geom(F()).W), step: 0.5, value: it.w, unit: ' mm', decimals: 1, onInput: v => set('w', v) })];
    if (it.kind !== 'line' && it.kind !== 'circle') kids.push(slider({ id: 'insp-h', label: 'Height', min: 0.3, max: Math.round(geom(F()).H), step: 0.5, value: it.h, unit: ' mm', decimals: 1, onInput: v => set('h', v) }));
    if (it.kind === 'rect' || it.kind === 'circle') kids.push(el('div', { class: 'seg', style: 'margin-top:12px' }, [['Filled', true], ['Outline', false]].map(([l, v]) => el('button', { type: 'button', class: !!it.fill === v ? 'on' : '', onclick: () => { it.fill = v; commit(); changed(true); }, text: l }))));
    sec('size', 'Size', kids);
    sec('colour', 'Colour', [swatchRow(it.color, pickColour(it, 'color', true))]);
    sec('finish', 'Finish', [finishPicker(it)]);
  }
  sec('arrange', 'Rotate', [slider({ id: 'insp-rot', label: 'Rotate', min: -180, max: 180, step: 1, value: it.rot || 0, unit: '°', onInput: v => set('rot', v) })]);
  if (isPhone()) for (const s of $$('.ig', box)) s.hidden = s.dataset.g !== App.inspGroup;
}


// Ready lines for the occasion under the words box, for anyone who doesn't know what to write. One tap uses one.
const IDEAS = [
  ['new year', 'New Year', y => ['Happy New Year!', `Here’s to ${y}`, 'Cheers to a gentle year', 'With love for the year ahead', 'May it bring good news\nand plenty of post']],
  ['birthday|make a wish', 'birthdays', () => ['Happy birthday!', 'Another year of you', 'Make a wish', 'Have the loveliest day', 'With love on your birthday']],
  ['christmas|merry|xmas', 'Christmas', () => ['Merry Christmas', 'Merry & bright', 'Season’s greetings', 'Peace and joy', 'With love this Christmas']],
  ['valentine', 'Valentine’s Day', () => ['Be mine', 'Yours, always', 'You make my heart sing', 'Happy Valentine’s Day']],
  ['mother|\\bmum\\b|\\bmom\\b', 'Mother’s Day', () => ['Happy Mother’s Day', 'For the best mum', 'Thank you for everything', 'With all my love']],
  ['father|\\bdad\\b', 'Father’s Day', () => ['Happy Father’s Day', 'For the best dad', 'Thanks for everything, Dad', 'With love on your day']],
  ['easter|egg hunt|bunny', 'Easter', () => ['Happy Easter', 'Hoppy Easter!', 'Wishing you a sunny spring', 'Have an egg-cellent day']],
  ['anniversary', 'anniversaries', () => ['Happy anniversary', 'Here’s to us', 'Still my favourite', 'To many more years']],
  ['halloween', 'Halloween', () => ['Happy Halloween', 'Trick or treat', 'Boo!', 'Spooky wishes']],
  ['thank', 'thank-yous', () => ['Thank you', 'Thank you so much', 'You made our day', 'With heartfelt thanks', 'For your kindness']],
  ['invit|party|supper|dinner|wedding', 'invitations', () => ['You’re invited', 'Join us', 'Come and celebrate', 'Save the date']],
];
function messageIdeas(it, use) {
  const t = String(it.text || '').trim();
  // only for a message or greeting: not dates, addresses, labels in capitals or long paragraphs
  if (!t || t.length > 70 || /\d|@|LETTERSTAGE/.test(t) || (t === t.toUpperCase() && /[A-Z]/.test(t))) return null;
  const p = App.project || {}, d = new Date(), y = d.getMonth() >= 10 ? d.getFullYear() + 1 : d.getFullYear();
  const about = [p.details?.greet, p.name, STYLES[p.theme]?.name, t].filter(Boolean).join(' ').toLowerCase();
  const hit = IDEAS.find(([k]) => new RegExp(k).test(about));
  const lines = hit ? hit[2](y) : ['With love', 'Thinking of you', 'Just because', 'You made my day', 'Hello, friend'];
  const occasion = hit ? hit[1] : '';
  return el('div', { class: 'ideas' }, [el('small', { text: occasion ? `Ideas for ${occasion}` : 'Ideas' }),
    el('div', { class: 'ideas-row', role: 'list' }, lines.map(l => el('button', { type: 'button', role: 'listitem', class: 'chip' + (l === t ? ' on' : ''), text: l.replace(/\n/g, ' '), onclick: e => {
      use(l); e.currentTarget.parentNode.querySelectorAll('.chip').forEach(c => c.classList.toggle('on', c === e.currentTarget)); } })))]);
}

/* ---------- print dialog ---------- */
// A big piece: the whole piece with the sheet edges drawn over it.
function tiledPreview(f, side, lay, label) {
  const g = geom(f), PW = g.W + 2 * BLEED, PH = g.H + 2 * BLEED, k = Math.min(2.2, 620 / PW), c = document.createElement('canvas');
  c.width = Math.round(PW * k); c.height = Math.round(PH * k);
  const ctx = c.getContext('2d'); ctx.drawImage(printSideCanvas(f, D(), side, 3), 0, 0, c.width, c.height);
  ctx.strokeStyle = PAL.cobalt; ctx.lineWidth = 1.2; ctx.setLineDash([5, 4]); ctx.font = '600 12px Inter, sans-serif'; ctx.fillStyle = PAL.cobalt;
  for (const t of lay.tiles) { const x = side === 'inside' ? PW - t.x - t.w : t.x; ctx.strokeRect(x * k + 1, t.y * k + 1, t.w * k - 2, t.h * k - 2); ctx.fillText(t.name, x * k + 8, t.y * k + 18); }
  return el('figure', { class: 'tiled' }, [c, el('figcaption', { text: `${label} · across ${lay.tiles.length} sheets` })]);
}

function openPrint() {
  const f = F(), pc = App.piece, dlg = $('#print'), body = $('#print-body');
  if (f.digital) return openSend();
  if (D().cal) return openCalPrint();
  setPrintTab('print'); dlg.querySelector('.ready-moment')?.remove();
  $('#print-title').textContent = 'Print & make';
  if (!SHEETS[App.sheet]) App.sheet = 'a4'; // every sheet works: big pieces print across several sheets
  body.innerHTML = '';
  const fill = App.fill !== false, lay = sheetLayout(f, App.sheet, fill), most = sheetLayout(f, App.sheet, true).n;
  const sheet = lay.sheet, g = geom(f), gsm = pc.gsm || f.paper.rec;
  const previews = el('div', { class: 'sheets' });
  const nm = sideNames(f), per = lay.n > 1 ? ` · ${lay.n} per sheet` : '';
  for (const [side, label] of (f.oneSided ? [['outside', 'Print one side' + per]] : [['outside', `Page 1 · ${nm.outside.toLowerCase()}${per}`], ['inside', `Page 2 · ${nm.inside.toLowerCase()}, on the back`]])) {
    if (lay.tiled) { previews.append(tiledPreview(f, side, lay, label)); continue; }
    const k = 2.2, c = document.createElement('canvas'); c.width = sheet.w * k; c.height = sheet.h * k;
    const ctx = c.getContext('2d'), art = printSideCanvas(f, D(), side, 3);
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
    for (const cp of lay.copies) {
      const ox = side === 'inside' ? sheet.w - cp.x - g.W : cp.x, oy = cp.y;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(art, (ox - BLEED) * k, (oy - BLEED) * k, (g.W + 2 * BLEED) * k, (g.H + 2 * BLEED) * k);
      ctx.setTransform(k, 0, 0, k, ox * k, oy * k); ctx.strokeStyle = PAL.coral; ctx.setLineDash([1, 0.8]); ctx.lineWidth = 0.3;
      for (const l of sideFolds(f, side)) { ctx.beginPath(); if (l.dir === 'v') { ctx.moveTo(l.x1, -BLEED - 2); ctx.lineTo(l.x1, -BLEED - 6); ctx.moveTo(l.x1, g.H + BLEED + 2); ctx.lineTo(l.x1, g.H + BLEED + 6); } else { ctx.moveTo(-BLEED - 2, l.y1); ctx.lineTo(-BLEED - 6, l.y1); ctx.moveTo(g.W + BLEED + 2, l.y1); ctx.lineTo(g.W + BLEED + 6, l.y1); } ctx.stroke(); }
    }
    previews.append(el('figure', { class: sheet.orient }, [c, el('figcaption', { text: label })]));
  }
  const warn = preflight(f, D());
  // words still as the template wrote them: say which, with a way to change them or print anyway
  const samples = App.sampleOk?.[pc.id] ? [] : sampleWords(f, D());
  const fixSample = s => { dlg.close(); App.both = false; setSide(s.side); App.sel = s.it.id; drawEditor(); updateZoomUI(); buildInspector(); editText(); };
  const sampleBox = samples.length ? el('div', { class: 'sample-check', role: 'status' }, [el('span', { class: 'sc-ic', 'aria-hidden': 'true', text: '✎' }), el('div', {}, [
    el('b', { text: samples.length === 1 ? `The ${nm[samples[0].side].toLowerCase()} still has sample words` : `${samples.length} lines still have sample words` }),
    el('p', { text: samples.slice(0, 2).map(s => `“${s.words.length > 46 ? s.words.slice(0, 44) + '…' : s.words}”${samples.length > 1 ? ` (${nm[s.side].toLowerCase()})` : ''}`).join(' · ') }),
    el('div', { class: 'sc-acts' }, [el('button', { type: 'button', class: 'link', text: 'Change them', onclick: () => fixSample(samples[0]) }),
      el('button', { type: 'button', class: 'link quiet', text: 'Print as is', onclick: e => { (App.sampleOk ||= {})[pc.id] = true; e.target.closest('.sample-check').remove(); } })])])]) : null;
  const status = el('p', { class: 'hint', role: 'status' });
  const dl = downloadRunner(status, r => { rememberMade(f, pc); readyMoment(f, pc, r); });
  const pdfBtn = el('button', { type: 'button', class: 'btn', text: 'Download print PDF' }); pdfBtn.onclick = () => dl(() => exportPDF(f, D(), App.sheet, gsm, pc.name, fill), pdfBtn, 'Preparing…');
  const svgBtn = el('button', { type: 'button', class: 'btn ghost', text: 'Cut file (SVG)' }); svgBtn.onclick = () => dl(() => exportSVG(f, pc.name), svgBtn, 'Preparing…');
  const suiteN = suitePrintables().length;
  const suiteBtn = suiteN > 1 ? el('button', { type: 'button', class: 'btn ghost', text: `Whole suite · ${suiteN} pieces` }) : null;
  if (suiteBtn) suiteBtn.onclick = () => dl(() => downloadSuite(fill), suiteBtn, 'Preparing…');
  dlNote(status);
  body.append(previews, el('div', { class: 'print-side' }, [
    field('Sheet', el('div', { class: 'seg wrap' }, Object.entries(SHEETS).map(([k, s]) => el('button', { type: 'button', class: App.sheet === k ? 'on' : '', title: sheetFit(f, k) ? '' : `${f.name} prints across ${sheetLayout(f, k).tiles.length} ${s.label} sheets`, onclick: () => { App.sheet = k; openPrint(); }, text: s.label })))),
    lay.tiled ? el('p', { class: 'field-note', text: `${f.name} is bigger than one ${sheet.label} sheet, so it prints across ${lay.tiles.length} sheets that overlap by ${TILE_OVERLAP} mm. Line up the blue crosses and tape the join on the back. A print shop can also print it in one piece on ${sheetFit(f, 'a3') ? 'A3' : 'Tabloid'}.` }) : null,
    most > 1 ? field('Copies per sheet', el('div', { class: 'seg' }, [['One', false], [`Fill the sheet · ${most}`, true]].map(([l, v]) => el('button', { type: 'button', class: fill === v ? 'on' : '', onclick: () => { App.fill = v; openPrint(); }, text: l })))) : null,
    el('div', { class: 'spec' }, [
      el('div', {}, [el('small', { text: 'Paper' }), el('b', { text: `${gsm} gsm` }), el('span', { text: `${gsmToMm(gsm)} mm · ${gsmToLb(gsm)} lb cover` })]),
      el('div', {}, [el('small', { text: 'Works on' }), el('b', { text: `${f.paper.min}–${f.paper.max}` }), el('span', { text: 'gsm for this format' })]),
      el('div', {}, [el('small', { text: 'Bleed' }), el('b', { text: `${BLEED} mm` }), el('span', { text: `keep words ${SAFE} mm in` })]),
    ]),
    warn.length ? el('div', { class: 'warn' }, [el('b', { text: 'Check before printing' }), el('ul', {}, warn.slice(0, 4).map(w => el('li', { text: w })))]) : el('div', { class: 'ok', text: '✓ Nothing sits too close to a cut or fold.' }),
    el('ol', { class: 'steps' }, guideSteps(f, gsm).map(s => el('li', { text: s }))),
    isPhone() ? null : sampleBox, isPhone() ? null : el('div', { class: 'row end' }, [svgBtn, suiteBtn, pdfBtn]), isPhone() ? null : status,
    suiteBtn ? el('p', { class: 'field-note', text: `“Whole suite” puts every printed piece of ${App.project.name} in one PDF, each on ${SHEETS[App.sheet].label} where it fits.` }) : null,
  ]));
  // on a phone the download buttons stay pinned to the bottom of the panel, so nobody has to scroll two screens to find them
  if (isPhone()) body.append(el('div', { class: 'print-actions' }, [sampleBox, el('div', { class: 'row end' }, [svgBtn, suiteBtn, pdfBtn]), status]));
  if (!dlg.open) dlg.showModal();
}

// Event details in the Text tab: change them once, every piece of the project follows.
// The event details moved to Personalise, where they follow every piece as you type (Phase 2).
function eventPanel() {
  return el('div', { class: 'pz-pointer' }, [el('p', { class: 'field-note', text: 'Names, date, place and reply details for every piece are in Personalise.' }),
    el('button', { type: 'button', class: 'btn ghost sm wide', onclick: () => setEdMode('personalise', { open: true }), text: 'Details for every piece' })]);
}

/* ---------- Personalise: the default editor panel (brief p.14-16) ----------
   Details for every piece (shared, live), the words on this piece, and the suite's look.
   Everything else is in Design freely. */
let pzTimer, pzStripTimer;
function personalisePanel() {
  const p = App.project, pc = App.piece, f = F(), d = D();
  Suite.link(p);
  const ev = p.details?.event || {}, uses = Suite.uses(p), out = [];
  const pieceList = set => { const names = p.pieces.filter(x => set.has(x)).map(x => x.name); return names.length > 2 ? `${names.slice(0, 2).join(', ')} and ${names.length - 2} more` : names.join(' and '); };
  // 1. details for every piece: only the ones the suite shows; the rest wait under "More details"
  const shown = k => uses[k]?.size || (ev[k] || '').trim(), used = EVENT_FIELDS.filter(([k]) => shown(k)), unused = EVENT_FIELDS.filter(([k]) => !shown(k));
  const fieldRow = ([k, label, ph]) => {
    const meta = el('small', { class: 'pz-meta' });
    const paintMeta = () => { const u = Suite.uses(p)[k], mine = (p.details?.event?.[k] || '').trim(); meta.textContent = u.size ? `${mine ? '' : 'Still the example words · '}On ${pieceList(u)}` : 'Not on any piece yet'; meta.classList.toggle('sample', !mine && !!u.size); };
    paintMeta();
    const input = el('input', { type: k === 'email' ? 'email' : 'text', value: ev[k] || '', placeholder: EVENT_SAMPLE[k] || ph, autocomplete: 'off', 'aria-label': label, oninput: e => {
      p.details = { ...(p.details || {}), event: { ...(p.details?.event || {}), [k]: e.target.value } };
      clearTimeout(pzTimer); pzTimer = setTimeout(() => {
        const changedPcs = Suite.fill(p); touch(); paintMeta();
        if (changedPcs.has(pc)) { commitSoon(); changed(); }
        if (changedPcs.size) { clearTimeout(pzStripTimer); pzStripTimer = setTimeout(() => { if (App.view === 'editor') renderStrip(); }, 900); }
        if (!input._told) { input._told = true; trackEd('shared_field_edited', { field: k, pieces: Suite.uses(p)[k].size }); }
      }, 220);
    } });
    return el('label', { class: 'pz-field' }, [el('span', { class: 'pz-label', text: label }), input, meta]);
  };
  const det = el('section', { class: 'pz-sec' }, [el('h3', { text: 'Details for every piece' }),
    el('p', { class: 'pz-note', text: used.length ? `Change them once and all ${p.pieces.length > 1 ? p.pieces.length + ' pieces follow' : 'of this piece follows'}.` : 'None of these pieces shows a date, place or name from the details yet. Fill them in and new pieces will use them.' })]);
  (used.length ? used : EVENT_FIELDS).forEach(r => det.append(fieldRow(r)));
  if (used.length && unused.length) det.append(el('details', { class: 'pz-more' }, [el('summary', { text: 'More details' }), el('p', { class: 'pz-note', text: 'Pieces you add later will use these.' }), ...unused.map(fieldRow)]));
  out.push(det);
  // 2. the words on this piece
  const sides = f.oneSided || f.digital || d.cal ? ['outside'] : ['outside', 'inside'], names = sideNames(f);
  const words = el('section', { class: 'pz-sec' }, [el('h3', { text: `Words on the ${pc.name.toLowerCase()}` })]);
  let any = false;
  for (const side of sides) {
    const items = d[side].items.filter(it => it.type === 'text' && !it.hidden && (it.text || '').trim());
    if (!items.length) continue; any = true;
    if (sides.length > 1) words.append(el('p', { class: 'pz-side', text: names[side] }));
    for (const it of items) {
      const pick = () => { if (isPhone()) return; if (App.side !== side && !ed.both) setSide(side); App.sel = it.id; changed(true); };
      if (it.ev) {
        const keys = Suite.keysIn(it).map(k => (EVENT_FIELDS.find(r => r[0] === k)?.[1] || k).toLowerCase());
        words.append(el('div', { class: 'pz-line linked', onclick: pick }, [el('span', { class: 'pz-text', text: it.text }),
          el('small', { class: 'pz-meta' }, [`Follows the ${keys.join(', ')} above · `, el('button', { type: 'button', class: 'pz-link', onclick: e => { e.stopPropagation(); Suite.detach(it); commit(); buildLeft(); requestAnimationFrame(() => $(`[data-pz="${it.id}"]`)?.focus()); }, text: 'Change just here' })])]));
      } else {
        const ta = el('textarea', { rows: Math.min(4, (it.text.match(/\n/g) || []).length + 1), 'data-pz': it.id, 'aria-label': `Words: ${it.text.slice(0, 30)}`, onfocus: pick, oninput: e => { it.text = e.target.value || ' '; changed(); commitSoon(); refreshStripSoon(); const it2 = $('#insp-text'); if (App.sel === it.id && it2) it2.value = it.text; } });
        ta.value = it.text;
        words.append(el('div', { class: 'pz-line' }, [ta, it.evOff ? el('small', { class: 'pz-meta' }, ['This piece’s own words · ', el('button', { type: 'button', class: 'pz-link', onclick: () => { Suite.relink(it, p); commit(); changed(true); buildLeft(); }, text: 'Follow the suite again' })]) : null]));
      }
    }
  }
  if (!any) words.append(el('p', { class: 'pz-note', text: 'No words on this piece yet. Design freely adds them.' }));
  out.push(words);
  // 3. the look of the whole suite: a few looks, the rest in Design freely
  if (!d.cal) {
    const keys = [...new Set([pc.styleKey, ...projectLooks(p), ...STYLE_ORDER])].filter(k => STYLES[k] && !STYLES[k].blank).slice(0, 6);
    out.push(el('section', { class: 'pz-sec' }, [el('h3', { text: p.pieces.length > 1 ? 'Look of the suite' : 'Look' }),
      el('p', { class: 'pz-note', text: 'Your words and details come with you. Undo brings the old look back.' }),
      el('div', { class: 'pz-looks' }, keys.map(key => el('button', { type: 'button', class: 'pz-look' + (pc.styleKey === key ? ' on' : ''), 'aria-pressed': String(pc.styleKey === key), onclick: () => { if (pc.styleKey === key) return; App.lookAll = true; pickLook(key); } },
        [lazyImg({ alt: '' }, () => thumbnail(f, buildDesign(f, key, p.details), 'outside', 120).toDataURL(), () => ensureDesign(buildDesign(f, key, p.details))), el('span', { text: STYLES[key].name })]))),
      el('button', { type: 'button', class: 'pz-link more', onclick: () => { App.leftTab = 'templates'; buildLeft(); }, text: 'More looks and shapes' })]));
  }
  // 4. everything else
  out.push(el('section', { class: 'pz-sec pz-free' }, [el('button', { type: 'button', class: 'btn ghost wide', onclick: () => setEdMode('free', { open: false }), text: 'Design freely' }),
    el('p', { class: 'pz-note', text: 'Add graphics and text, change the paper, layers and uploads.' })]));
  return out;
}

// every printed (not digital, not calendar) piece in the project that has a design
const suitePrintables = () => (App.project?.pieces || []).filter(pc => pc.design && !FORMAT[pc.formatId]?.digital && !pc.design.cal);
function downloadSuite(fill = true) {
  const list = suitePrintables().map(pc => { const f = pieceFormat(pc); return { f, design: pc.design, gsm: pc.gsm || f.paper.rec, name: pc.name }; });
  trackEd('suite_downloaded', { pieces: list.length });
  return exportSuitePDF(App.project.name, list, App.sheet || 'a4', fill);
}


// After a print file downloads: the piece slips into an envelope with a few sparkles, then the three steps
// to finish it by hand and one next thing to make. Calm when someone has turned motion down.
// each saved piece gets a stamp on the studio home ("Made by you"), Dec 2026
function rememberMade(f, pc) {
  try { const p = App.project; window.LSMoment?.remember({ id: p.id + ':' + pc.id, name: p.name + ' · ' + f.name, pic: LSMoment.stampPic(thumbnail(f, D(), 'outside', 240, false)), href: '#p=' + p.id }); } catch (e) { console.warn(e); }
}
function madeStrip() {
  const box = $('#made-strip'); if (!box) return; box.innerHTML = '';
  const list = window.LSMoment?.made() || [];
  box.hidden = !!App.filter || !list.length; if (box.hidden) return;
  const now = new Date(), thisMonth = list.filter(m => { const d = new Date(m.at); return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear(); }).length;
  const n = thisMonth || list.length, word = n === 1 ? 'thing' : 'things';
  const open = m => {
    const pid = (m.href || '').match(/^#p=(.+)$/)?.[1], p = pid && App.projects.find(x => x.id === pid);
    if (p) openProject(p); else if (/^(vision|place-cards)\/$/.test(m.href)) location.href = m.href;
  };
  box.append(el('div', { class: 'made-head' }, [el('h2', { class: 'proj-h', text: 'Made by you' }), el('span', { text: `${n} ${word} made ${thisMonth ? 'this month' : 'so far'}` })]),
    el('div', { class: 'stamps', role: 'list' }, list.slice(0, 10).map((m, i) => el('button', { type: 'button', class: 'stamp t' + (i % 4), role: 'listitem', title: m.name, 'aria-label': m.name, onclick: () => open(m) }, [el('img', { src: m.pic, alt: '' })]))));
}
function readyMoment(f, pc, how) {
  const dlg = $('#print'); if (!dlg?.open) return;
  dlg.querySelector('.ready-moment')?.remove();
  const p = App.project, hasEnv = p.pieces.some(x => /envelope/.test(x.formatId || '')), canEnv = !hasEnv && FORMAT.envelope && !/envelope|wrap|sticker/.test(f.id);
  const words = /card|postcard|note/i.test(f.name) ? 'card' : f.name.toLowerCase();
  const pic = el('img', { class: 'rm-card', alt: '', src: thumbnail(f, D(), 'outside', 420).toDataURL('image/png') });
  const close = () => box.remove();
  const box = el('div', { class: 'ready-moment', role: 'dialog', 'aria-label': `Your ${words} is ready` }, [el('div', { class: 'rm-sheet' }, [
    el('div', { class: 'rm-stage', 'aria-hidden': 'true' }, [el('i', { class: 'rm-env back' }), pic, el('i', { class: 'rm-env front' }),
      ...[0, 1, 2, 3, 4, 5].map(i => el('span', { class: 'rm-star s' + i, text: '✦' }))]),
    el('h2', { text: `Your ${words} is ready!` }),
    el('p', { text: how === 'unavailable' ? 'Preview only: on letterstage.com this shows once the file is in your downloads.' : 'It’s in your downloads. Someone is going to love this.' }),
    el('ol', { class: 'rm-steps' }, [['Print at 100%', 'print'], ['Cut on the marks', 'cut'], [f.hinges.length ? 'Fold and post' : 'Pop it in the post', 'post']].map(([t, k]) => el('li', { class: 'rm-' + k, text: t }))),
    canEnv ? el('button', { type: 'button', class: 'btn wide', text: 'Make the matching envelope', onclick: () => {
      const style = suiteStyle(p) || pc.styleKey || p.theme || 'garden', added = newPieces(['envelope'], style, p.details);
      p.pieces.push(...added); touch(); close(); dlg.close(); openPiece(added[0]); trackEd('ready_envelope_added', {}); toast('Added an envelope to match');
    } }) : el('button', { type: 'button', class: 'btn wide', text: 'Keep designing', onclick: () => { close(); dlg.close(); } }),
    el('button', { type: 'button', class: 'link rm-home', text: 'Back to my studio', onclick: () => { close(); dlg.close(); goHome(); } }),
    el('button', { type: 'button', class: 'rm-x', 'aria-label': 'Close', text: '×', onclick: close }),
  ])]);
  box.addEventListener('click', e => { if (e.target === box) close(); });
  dlg.addEventListener('close', close, { once: true });
  dlg.append(box);
  trackEd('ready_moment_shown', { format: f.id });
}

// Shared download handling: shows what happened, including when the viewer can't download here.
function downloadRunner(status, onDone) {
  return async (fn, btn, busy) => {
    if (blockedInApp()) { status.textContent = `${LSInApp.app}’s browser can’t save files. Open Letterstage in ${LSInApp.browser} to download.`; return; }
    const t = btn.textContent; btn.textContent = busy; btn.disabled = true; btn.classList.add('busy');
    status.textContent = 'Making your file. This takes a few seconds…';
    // let the button and message paint before the heavy work starts (it used to look like nothing happened)
    await new Promise(r => requestAnimationFrame(() => setTimeout(r, 40)));
    let msg, res;
    try {
      await window.PDF_READY;
      const r = await fn(); res = r;
      if (r === 'saved' || r === 'shared') track('piece_downloaded', { template: App.piece?.styleKey || suiteStyle(App.project) || 'unknown', format: App.piece?.formatId || 'suite', file: t.trim(), premium: isPremiumPiece(App.piece) });
      msg = {
        saved: inClaude() ? 'Done. Claude may ask you to confirm the download: look for the prompt at the top of the window.' : 'Saved to your downloads.',
        shared: 'Done.',
        declined: 'Download cancelled.',
        unavailable: 'This view can’t save files. Open Letterstage in its own browser tab (or from letterstage.com) to download.',
      }[r] || 'The download did not go through. Try again.';
    } catch (e) { console.error(e); msg = 'Something went wrong making the file: ' + (e.message || e); }
    status.textContent = msg; toast(msg);
    btn.classList.remove('busy'); btn.disabled = false; btn.textContent = t;
    // the ready moment: after a real download, or in the private preview (which can't save files) so it can be seen there
    if (onDone && (res === 'saved' || res === 'shared' || (res === 'unavailable' && inClaude()))) onDone(res);
  };
}
async function dlNote(status) {
  if (!window.claude?.use) return;
  const d = await window.claude.use('downloads');
  if (!d) status.textContent = 'Downloads from this link only work for members of the workspace it was shared from. You can still design and preview everything.';
}

/* ---------- digital pieces: phone preview + image export ---------- */
function digitalCanvas(f, design, px) {
  const g = geom(f), s = px / g.W;
  const c = renderSide(document.createElement('canvas'), f, design, 'outside', s);
  const k = document.createElement('canvas'); k.width = px; k.height = Math.round(g.H * s);
  k.getContext('2d').drawImage(c, -BLEED * s, -BLEED * s);
  return k;
}
function renderPhone() {
  const f = F(), scr = $('#phone-screen');
  $('#phone-from').textContent = f.id === 'email' ? 'Inbox' : 'Messages';
  scr.innerHTML = '';
  if (f.id === 'email') scr.append(el('div', { class: 'mail-head' }, [el('b', { text: App.project.name }), el('small', { text: 'to me · ' + new Date().toLocaleDateString(undefined, { day: 'numeric', month: 'short' }) })]));
  scr.append(el('img', { src: digitalCanvas(f, D(), 600).toDataURL('image/jpeg', 0.9), alt: 'Your design on a phone' }));
}
/* ---------- send instead of print: image, moving GIF, link ---------- */
const GIFENC_URL = 'https://cdn.jsdelivr.net/npm/gifenc@1.0.3/dist/gifenc.esm.js';

// One panel of a side, clipped to its cut shape (the front of a folded card, say), px on its long edge.
function faceCanvas(f, design, side, k, px) {
  const g = geom(f), r = sidePanelRect(f, side, k), s = px / Math.max(r.w, r.h);
  const art = renderSide(document.createElement('canvas'), f, design, side, Math.max(2, s * 1.1));
  const c = document.createElement('canvas'); c.width = Math.round(r.w * s); c.height = Math.round(r.h * s);
  const ctx = c.getContext('2d');
  ctx.scale(s, s); ctx.translate(-r.x, -r.y);
  ctx.save(); ctx.beginPath(); sidePanelPoly(f, side, k).forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath(); ctx.clip();
  ctx.drawImage(art, -BLEED, -BLEED, g.W + 2 * BLEED, g.H + 2 * BLEED);
  ctx.globalCompositeOperation = 'destination-out';
  ctx.beginPath(); for (const h of sideHoles(f, side)) holePath(ctx, h); ctx.fill();
  ctx.restore();
  return c;
}
// The pictures worth sending for a piece: its front, then what is behind it.
function sendViews(f, design) {
  if (f.digital) return [{ key: 'full', label: 'Full image', make: px => digitalCanvas(f, design, px) }];
  const role = f.roles.front || f.roles.cover || ['outside', 0];
  const v = [{ key: 'front', label: f.hinges.length ? 'Front' : sideNames(f).outside, make: px => faceCanvas(f, design, role[0], role[1], px) }];
  if (f.oneSided) return v;
  if (f.kind === 'envelope' && f.roles.back) v.push({ key: 'back', label: 'Back', make: px => faceCanvas(f, design, f.roles.back[0], f.roles.back[1], px) });
  else if (f.hinges.length) v.push({ key: 'inside', label: 'Inside', make: px => thumbnail(f, design, 'inside', px, false) });
  else v.push({ key: 'back', label: sideNames(f).inside, make: px => thumbnail(f, design, 'inside', px, false) });
  return v;
}
const canvasBlob = (c, type = 'image/png', q) => new Promise(res => c.toBlob(res, type, q));
const slug = s => (s || 'card').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'card';
const kb = n => n > 1e6 ? (n / 1e6).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1e3)) + ' KB';

// Film the piece in 3D and turn the frames into a looping GIF (opens, pauses, closes again).
async function makeGif(onStep, zoom = 0.86) {
  onStep('Loading the GIF maker…');
  const { GIFEncoder, quantize, applyPalette } = await import(GIFENC_URL);
  onStep('Filming your card…');
  const w = 480, h = 360, frames = await Stage.record({ n: 30, w, h, zoom });
  if (!frames.length) throw new Error('Nothing to film yet.');
  onStep('Mixing the colours…');
  const data = frames.map(c => c.getContext('2d').getImageData(0, 0, w, h).data);
  // one shared palette from a few frames keeps colours steady from frame to frame
  const picks = [0, Math.floor(data.length / 2), data.length - 1].map(i => data[i]);
  const sample = new Uint8ClampedArray(picks.length * picks[0].length); picks.forEach((d, i) => sample.set(d, i * d.length));
  const palette = quantize(sample, 256);
  const gif = GIFEncoder(), last = frames.length - 1;
  const order = [...frames.keys(), ...[...frames.keys()].reverse().slice(1, -1)];
  for (let j = 0; j < order.length; j++) {
    const i = order[j], delay = i === last ? 1600 : (i === 0 ? 700 : 60);
    gif.writeFrame(applyPalette(data[i], palette), w, h, j === 0 ? { palette, delay, repeat: 0 } : { delay });
    if (j % 6 === 5) { onStep(`Making the GIF… ${Math.round(100 * j / order.length)}%`); await new Promise(r => setTimeout(r)); }
  }
  gif.finish();
  return new Blob([gif.bytes()], { type: 'image/gif' });
}

function sendSection(title, sub, kids) {
  return el('section', { class: 'send-opt' }, [el('div', { class: 'send-head' }, [el('b', { text: title }), el('small', { text: sub })]), ...kids]);
}

function openSend() {
  const f = F(), pc = App.piece, dlg = $('#print'), body = $('#print-body');
  setPrintTab('send');
  $('#print-title').textContent = f.digital ? 'Send & share' : 'Send without printing';
  body.innerHTML = '';
  const views = sendViews(f, D()), hasPhoto = !f.digital && Stage.ready;
  let pick = views[0].key, gifBlob = null, gifURL = null;
  const prevBox = el('div', { class: 'send-prev' }), cap = el('figcaption');
  const fig = el('figure', { class: 'send-fig' }, [prevBox, cap]);
  const status = el('p', { class: 'hint', role: 'status' }), dl = downloadRunner(status);
  const pxFor = () => f.digital ? (f.id === 'email' ? 1200 : 1080) : 1600;

  const imageFor = async key => {
    if (key === 'photo') { const [c] = await Stage.record({ n: 1, w: 1600, h: 1200, swing: 0.5 }); return c; }
    return views.find(v => v.key === key).make(pxFor());
  };
  const showImage = async key => {
    pick = key; $$('button', chips).forEach(b => b.classList.toggle('on', b.dataset.k === key));
    const c = key === 'photo' ? (await Stage.record({ n: 1, w: 800, h: 600, swing: 0.5 }))[0] : views.find(v => v.key === key).make(700);
    prevBox.innerHTML = ''; prevBox.append(c);
    cap.textContent = key === 'photo' ? 'A photo of it in 3D · 1600 × 1200 px' : `${views.find(v => v.key === key).label} · ${pxFor()} px ${f.digital ? 'wide' : 'on the long edge'}`;
  };
  const chips = el('div', { class: 'seg' }, [...views.map(v => [v.key, v.label]), ...(hasPhoto ? [['photo', '3D photo']] : [])].map(([k, l]) => el('button', { type: 'button', 'data-k': k, onclick: () => showImage(k), text: l })));

  const copyBtn = el('button', { type: 'button', class: 'btn ghost', text: 'Copy image' });
  copyBtn.onclick = () => {
    // the clipboard write has to start inside the click, with the image still being made
    const blob = imageFor(pick).then(c => canvasBlob(c));
    try {
      navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })])
        .then(() => { status.textContent = 'Copied. Paste it straight into an email or a message.'; })
        .catch(() => { status.textContent = 'This browser did not allow copying images here. Use Download instead.'; });
    } catch { status.textContent = 'This browser did not allow copying images here. Use Download instead.'; }
  };
  const pngBtn = el('button', { type: 'button', class: 'btn', text: 'Download PNG' });
  pngBtn.onclick = () => dl(async () => saveFile(`letterstage-${slug(pc.name)}-${pick}.png`, await canvasBlob(await imageFor(pick))), pngBtn, 'Preparing…');

  let gifZoom = 0.86;
  const gifStill = async () => { const [c] = await Stage.record({ n: 1, w: 640, h: 480, zoom: gifZoom, swing: 0 }); prevBox.innerHTML = ''; prevBox.append(c); $$('button', chips).forEach(b => b.classList.remove('on')); cap.textContent = 'How the GIF will be framed'; };
  let stillT; const gifStillSoon = () => { clearTimeout(stillT); stillT = setTimeout(gifStill, 120); };
  const sceneSeg = el('div', { class: 'pattern-grid' }, Object.entries(Stage.SCENES).map(([k, sc]) => el('button', { type: 'button', class: 'chip' + ((App.scene || 'linen') === k ? ' on' : ''), onclick: e => { App.scene = k; trackEd('setting_picked', { setting: Stage.SCENES[k]?.label || k }); Stage.setScene(k); $$('.chip', sceneSeg).forEach(b => b.classList.toggle('on', b === e.currentTarget)); gifStillSoon(); }, text: sc.label })));
  const zoomSl = slider({ id: 'gif-zoom', label: 'Zoom', min: 60, max: 150, step: 5, value: 100, unit: '%', onInput: v => { gifZoom = 0.86 * 100 / v; gifStillSoon(); } });
  const gifCtl = el('div', { class: 'gif-ctl' }, [field('Background', sceneSeg), zoomSl]);
  const gifBtn = el('button', { type: 'button', class: 'btn', text: 'Make the GIF' });
  const gifSave = el('button', { type: 'button', class: 'btn ghost', text: 'Download GIF', hidden: true });
  const gifNote = el('small', { class: 'hint' });
  gifBtn.onclick = async () => {
    gifBtn.disabled = true;
    try {
      gifBlob = await makeGif(t => { gifBtn.textContent = t; }, gifZoom);
      if (gifURL) URL.revokeObjectURL(gifURL);
      gifURL = URL.createObjectURL(gifBlob);
      prevBox.innerHTML = ''; prevBox.append(el('img', { src: gifURL, alt: `${pc.name} opening in 3D` }));
      $$('button', chips).forEach(b => b.classList.remove('on'));
      cap.textContent = `Moving GIF · 480 × 360 px · ${kb(gifBlob.size)}`;
      gifNote.textContent = gifBlob.size > 3e6 ? 'Over 3 MB: some email apps may shrink or block it. A plain background (Linen) keeps it smaller.' : 'Plays on its own in most email apps and messages.';
      gifSave.hidden = false; gifBtn.textContent = 'Make it again';
    } catch (e) {
      console.error(e); gifBtn.textContent = 'Make the GIF';
      status.textContent = 'The GIF could not be made here. Try again, or send a PNG.';
    }
    gifBtn.disabled = false;
  };
  gifSave.onclick = () => dl(() => saveFile(`letterstage-${slug(pc.name)}.gif`, gifBlob), gifSave, 'Preparing…');

  dlNote(status);
  body.append(fig, el('div', { class: 'print-side' }, [
    el('ol', { class: 'send-steps' }, ['Pick a picture or make a GIF', 'Copy it or download it', 'Paste it into an email, a message or a post'].map((t, i) => el('li', {}, [el('b', { text: String(i + 1) }), t]))),
    sendSection('Image', f.digital ? (f.id === 'email' ? 'Twice the 600 px email width, so it stays sharp on phones.' : '1080 px wide, the size phones use for messages and stories.') : 'A still picture of your design (PNG).', [
      views.length + hasPhoto > 1 ? chips : null, el('div', { class: 'row end' }, [copyBtn, pngBtn])]),
    hasPhoto ? sendSection('Moving GIF', `Your ${f.name.toLowerCase()} ${Stage.isStatic(f) ? 'turning' : 'opening'} in 3D, on a loop. Takes a few seconds to make.`, [gifCtl, el('div', { class: 'row end' }, [gifSave, gifBtn]), gifNote]) : null,
    status,
  ]));
  showImage(pick);
  if (!dlg.open) dlg.showModal();
}
const openShare = openSend;
function setPrintTab(tab) {
  const digital = !!F()?.digital;
  $('#print-tabs').hidden = digital;
  $$('[data-ps]').forEach(b => { b.classList.toggle('on', b.dataset.ps === tab); b.setAttribute('aria-pressed', b.dataset.ps === tab); });
}

/* ---------- calendars: month switcher, settings and printing ---------- */
function calSetCur(i) { const c = D().cal; c.cur = Math.max(0, Math.min(calPageCount(D()) - 1, i)); App.sel = null; renderCalNav(); changed(true); refreshStripSoon(); }
function renderCalNav() {
  const nav = $('#cal-nav'); if (!nav) return;
  const cal = App.piece?.design?.cal, n = cal ? calPageCount(App.piece.design) : 0;
  nav.hidden = !cal || n < 2 || App.mode !== 'flat'; nav.innerHTML = '';
  if (nav.hidden) return;
  nav.append(
    el('button', { type: 'button', class: 'icon-btn', 'aria-label': 'Previous month', disabled: cal.cur <= 0, onclick: () => calSetCur(cal.cur - 1), text: '‹' }),
    el('select', { 'aria-label': 'Month shown', onchange: e => calSetCur(+e.target.value) }, Array.from({ length: n }, (_, i) => el('option', { value: i, selected: i === cal.cur, text: calLabel(cal, i) }))),
    el('button', { type: 'button', class: 'icon-btn', 'aria-label': 'Next month', disabled: cal.cur >= n - 1, onclick: () => calSetCur(cal.cur + 1), text: '›' }),
    el('div', { class: 'seg', role: 'group', 'aria-label': 'Where new things go', title: 'Where new graphics and words go' }, [['Add to all months', 'all'], ['This month only', 'month']].map(([l, v]) => el('button', { type: 'button', class: (App.calScope || 'all') === v ? 'on' : '', onclick: () => { App.calScope = v; renderCalNav(); }, text: l }))));
}
function calSettings(box) {
  const cal = D().cal, dated = CAL_DATED.has(cal.kind);
  const upd = (fn, rebuildNav = true) => { fn(); commit(); changed(true); if (rebuildNav) renderCalNav(); refreshStripSoon(); };
  const months = Array.from({ length: 12 }, (_, m) => monthName(cal.locale, m));
  const kids = [];
  if (dated) {
    const yr = el('input', { type: 'number', min: 1900, max: 2100, step: 1, value: cal.year, 'aria-label': 'Year', inputmode: 'numeric' });
    yr.onchange = () => { const v = Math.round(+yr.value); if (v >= 1900 && v <= 2100) upd(() => { cal.year = v; }); else { yr.value = cal.year; toast('Choose a year between 1900 and 2100'); } };
    kids.push(el('div', { class: 'cal-row' }, [field('Year', yr),
      field(cal.kind === 'year' ? 'Starts in' : 'First month', el('select', { 'aria-label': 'First month', onchange: e => upd(() => { cal.start = +e.target.value; }) }, months.map((n, m) => el('option', { value: m, selected: m === cal.start, text: n }))))]));
    if (cal.kind !== 'year') kids.push(field('How many months', el('div', { class: 'seg' }, [1, 3, 6, 12].map(n => el('button', { type: 'button', class: cal.count === n ? 'on' : '', onclick: () => upd(() => { cal.count = n; cal.cur = Math.min(cal.cur, n - 1); }), text: String(n) })))));
    const end = calMonth(cal, (cal.kind === 'year' ? 12 : cal.count) - 1), st = calMonth(cal, 0);
    kids.push(el('p', { class: 'field-note', text: `${monthName(cal.locale, st.m)} ${st.y} to ${monthName(cal.locale, end.m)} ${end.y}${[st.y, end.y].some(y => isLeap(y)) ? ' · leap year: February has 29 days' : ''}` }));
  }
  if (cal.kind !== 'perpetual') kids.push(field('Weeks start on', el('div', { class: 'seg' }, [['Monday', 1], ['Sunday', 0]].map(([l, v]) => el('button', { type: 'button', class: cal.weekStart === v ? 'on' : '', onclick: () => upd(() => { cal.weekStart = v; }), text: l })))));
  kids.push(field('Language', el('select', { 'aria-label': 'Language for months and days', onchange: e => upd(() => { cal.locale = e.target.value; }) }, Object.entries(CAL_LOCALES).map(([k, l]) => el('option', { value: k, selected: k === cal.locale, text: l })))));
  if (cal.kind === 'month' || cal.kind === 'year') kids.push(el('label', { class: 'chk' }, [el('input', { type: 'checkbox', checked: cal.weekends !== false, onchange: e => upd(() => { cal.weekends = e.target.checked; }, false) }), 'Colour the weekends']));
  box.append(el('section', { class: 'ig', 'data-g': 'cal' }, [el('h4', { text: 'Calendar' }), ...kids]));
  if (!dated) return;
  // dates to remember: written into the day's box
  const list = el('div', { class: 'cal-events' }), evs = Object.entries(cal.events || {}).sort();
  for (const [k, v] of evs) list.append(el('div', { class: 'cal-ev' }, [el('small', { text: new Date(k + 'T12:00').toLocaleDateString(cal.locale, { day: 'numeric', month: 'short' }) }), el('span', { text: v }),
    el('button', { type: 'button', class: 'icon-btn', 'aria-label': `Remove ${v}`, onclick: () => upd(() => { delete cal.events[k]; }, false) }, iconTrash())]));
  const s0 = calMonth(cal, cal.cur), dIn = el('input', { type: 'date', 'aria-label': 'Date', value: iso(s0.y, s0.m, 1) }), tIn = el('input', { type: 'text', placeholder: 'e.g. Mum’s birthday', maxlength: 40, 'aria-label': 'What happens' });
  const add = () => { if (!dIn.value || !tIn.value.trim()) { toast('Pick a date and write what happens'); return; } upd(() => { (cal.events ||= {})[dIn.value] = tIn.value.trim(); }, false); };
  tIn.onkeydown = e => { if (e.key === 'Enter') add(); };
  box.append(el('section', { class: 'ig', 'data-g': 'dates' }, [el('h4', { text: 'Dates to remember' }), evs.length ? list : el('p', { class: 'field-note', text: 'Birthdays, holidays and plans appear in their day’s box, with room left to write.' }),
    el('div', { class: 'cal-add' }, [dIn, tIn, el('button', { type: 'button', class: 'btn sm', onclick: add, text: 'Add' })])]));
}
function openCalPrint() {
  const f = F(), pc = App.piece, dlg = $('#print'), body = $('#print-body'), design = D(), cal = design.cal, n = calPageCount(design);
  setPrintTab('print'); $('#print-title').textContent = 'Print your calendar';
  body.innerHTML = '';
  App.calPick = App.calPick && App.calPick.length && App.calPick.every(i => i < n) ? App.calPick : Array.from({ length: n }, (_, i) => i);
  const pick = el('div', { class: 'month-pick' });
  const count = el('b'), status = el('p', { class: 'hint', role: 'status' }), dl = downloadRunner(status);
  const pdfBtn = el('button', { type: 'button', class: 'btn' });
  const sync = () => { const k = App.calPick.length; count.textContent = `${k} page${k === 1 ? '' : 's'}`; pdfBtn.textContent = k === n && n > 1 ? `Download the full set (${k} pages)` : `Download ${k} page${k === 1 ? '' : 's'}`; pdfBtn.disabled = !k; };
  for (let i = 0; i < n; i++) {
    const c = renderMonth(f, design, i, 0.75), box = el('input', { type: 'checkbox', checked: App.calPick.includes(i), 'aria-label': calLabel(cal, i) });
    box.onchange = () => { App.calPick = box.checked ? [...new Set([...App.calPick, i])].sort((a, b) => a - b) : App.calPick.filter(x => x !== i); sync(); };
    pick.append(el('label', {}, [box, c, el('span', { text: calLabel(cal, i) })]));
  }
  pdfBtn.onclick = () => dl(() => exportCalendarPDF(f, design, App.calPick, pc.name), pdfBtn, 'Preparing…');
  sync(); dlNote(status);
  const paper = f.page ? (f.page === 'letter' ? 'US Letter' : 'A4') : 'A4 (trim to A5 on the corner marks)';
  body.append(el('div', { class: 'cal-print' }, [
    n > 1 ? el('div', { class: 'row', style: 'justify-content:space-between;margin-bottom:8px' }, [el('span', {}, ['Choose the months to print · ', count]),
      el('span', {}, [el('button', { type: 'button', class: 'link', onclick: () => { App.calPick = Array.from({ length: n }, (_, i) => i); openCalPrint(); }, text: 'All' }), ' · ', el('button', { type: 'button', class: 'link', onclick: () => { App.calPick = [cal.cur]; openCalPrint(); }, text: 'Just this month' })])]) : null,
    pick]),
    el('div', { class: 'print-side' }, [
      el('div', { class: 'spec' }, [
        el('div', {}, [el('small', { text: 'Paper' }), el('b', { text: paper.split(' (')[0] }), el('span', { text: `${pc.gsm || f.paper.rec} gsm recommended` })]),
        el('div', {}, [el('small', { text: 'Pages' }), count.cloneNode(true), el('span', { text: 'one per month' })]),
        el('div', {}, [el('small', { text: 'Margins' }), el('b', { text: '14 mm' }), el('span', { text: 'nothing gets cropped' })]),
      ]),
      el('ol', { class: 'steps' }, [
        `Print at 100 % / Actual size on ${paper}. The design keeps clear of the edges, so home printers don't cut anything off.`,
        'Use matte paper you can write on: 120–160 gsm for a wall calendar, 250 gsm for a desk card.',
        n > 1 ? 'Punch two holes at the top, or clip the pages to a board, and turn a page each month.' : 'Pin it up or keep it on your desk.',
      ].map(s => el('li', { text: s }))),
      el('div', { class: 'row end' }, [pdfBtn]), status,
    ]));
  if (!dlg.open) dlg.showModal();
}

/* ---------- Use it: the same design on screens (tablet planners, wallpapers) ---------- */
function screenPages(f, design) {
  // calendars: every month; other pieces: each printed side, cropped to the trim
  const cal = design.cal, out = [];
  const crop = (c, s) => { const g = geom(f), k = document.createElement('canvas'); k.width = Math.round(g.W * s); k.height = Math.round(g.H * s); k.getContext('2d').drawImage(c, -BLEED * s, -BLEED * s); return k; };
  if (cal) { for (let i = 0; i < calPageCount(design); i++) out.push({ label: calLabel(cal, i), make: s => crop(renderMonth(f, design, i, s), s) }); return out; }
  for (const side of f.oneSided ? ['outside'] : ['outside', 'inside']) out.push({ label: sideNames(f)[side], make: s => { RENDER.print = true; try { return crop(renderSide(document.createElement('canvas'), f, design, side, s), s); } finally { RENDER.print = false; } } });
  return out;
}
async function exportScreenPDF(f, design, name) {
  const { jsPDF } = window.jspdf, g = geom(f), pages = screenPages(f, design);
  const doc = new jsPDF({ orientation: g.W > g.H ? 'landscape' : 'portrait', unit: 'mm', format: [Math.min(g.W, g.H), Math.max(g.W, g.H)] });
  pages.forEach((pg, n) => { if (n) doc.addPage(); doc.addImage(pg.make(7).toDataURL('image/jpeg', 0.9), 'JPEG', 0, 0, g.W, g.H); });
  return saveFile(`letterstage-${slug(name)}-digital.pdf`, doc.output('blob'));
}
function wallpaper(f, design, W, H) {
  const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
  const bg = design.outside.bg || PAL.paper; x.fillStyle = bg; x.fillRect(0, 0, W, H);
  x.save(); x.globalAlpha = 0.35; x.fillStyle = x.createPattern(textureTile('linen'), 'repeat'); x.fillRect(0, 0, W, H); x.restore();
  const page = screenPages(f, design)[design.cal?.cur || 0].make(6), k = Math.min(W * 0.78 / page.width, H * (W < H ? 0.62 : 0.8) / page.height);
  const w = page.width * k, h = page.height * k, px = (W - w) / 2, py = (H - h) / 2 + (W < H ? H * 0.06 : 0);
  x.save(); x.shadowColor = 'rgba(40,30,10,.28)'; x.shadowBlur = W * 0.03; x.shadowOffsetY = W * 0.01; x.fillStyle = '#fff'; x.fillRect(px, py, w, h); x.restore();
  x.drawImage(page, px, py, w, h);
  return c;
}
function openUse() {
  const f = F(), pc = App.piece, design = D(), dlg = $('#print'), body = $('#print-body');
  setPrintTab('use'); $('#print-title').textContent = 'Use it on screen';
  body.innerHTML = '';
  const status = el('p', { class: 'hint', role: 'status' }), dl = downloadRunner(status);
  const n = screenPages(f, design).length;
  const opt = (title, sub, preview, label, run) => { const b = el('button', { type: 'button', class: 'btn sm', text: label }); b.onclick = () => dl(run, b, 'Preparing…'); return el('div', { class: 'use-opt' }, [preview, el('b', { text: title }), el('small', { text: sub }), b]); };
  const thumb = (W, H) => { const c = wallpaper(f, design, W, H), t = document.createElement('canvas'), k = 300 / Math.max(W, H); t.width = W * k; t.height = H * k; t.getContext('2d').drawImage(c, 0, 0, t.width, t.height); return t; };
  body.append(el('div', { class: 'use-wrap' }, [
    el('p', { class: 'use-intro', text: design.cal ? 'Plan on a tablet: the digital PDF has every month, sized for GoodNotes, Notability or any PDF app. Or keep this month on your lock screen.' : 'The same design for screens: a clean PDF without crop marks for tablets and sharing, or a wallpaper for your phone or computer.' }),
    el('div', { class: 'use-grid' }, [
      opt('Digital PDF', `${n} page${n === 1 ? '' : 's'} · no crop marks · ${f.size.split(' · ').pop()}`, thumb(900, 1200), 'Download PDF', () => exportScreenPDF(f, design, pc.name)),
      opt('Phone wallpaper', '1170 × 2532 px · fits iPhone and Android', thumb(1170, 2532), 'Download image', async () => saveFile(`letterstage-${slug(pc.name)}-phone.png`, await canvasBlob(wallpaper(f, design, 1170, 2532)))),
      opt('Desktop wallpaper', '2880 × 1800 px · laptop and monitor', thumb(2880, 1800), 'Download image', async () => saveFile(`letterstage-${slug(pc.name)}-desktop.png`, await canvasBlob(wallpaper(f, design, 2880, 1800)))),
    ]), status]));
  dlNote(status);
  if (!dlg.open) dlg.showModal();
}

/* ---------- 3D only where it works (Dec 29, revamp Phase 1) ----------
   WebGL is checked before 3D is offered. Where it isn't there (or three.js can't load), the suite shows as a
   flat lay of its own pieces and the editor shows no 3D button, so nothing leads to a dead end. ?no3d tries it. */
let webglOk = null;
function canWebGL() {
  if (webglOk !== null) return webglOk;
  if (/[?&]no3d\b/.test(location.search)) return webglOk = false;
  try { const c = document.createElement('canvas'); webglOk = !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl') || c.getContext('experimental-webgl'))); }
  catch { webglOk = false; }
  return webglOk;
}
const no3d = () => { webglOk = false; const b = $('[data-mode="3d"]'); b.hidden = !F0()?.digital; $('.seg.mode').hidden = b.hidden; };

/* ---------- the whole suite on the table ---------- */
async function openSuite() {
  const p = App.project, list = p.pieces.filter(pc => pc.design && !FORMAT[pc.formatId].digital);
  if (isPhone()) closeSheets();
  if (!list.length) { toast('Design a piece first to preview the suite'); return; }
  await loadUploads(p);
  // 3D if this device can show it and three.js arrives within a few seconds; otherwise the flat lay, straight away
  let three = canWebGL() && (Stage.ready || await within(Stage.load(), 5000, false));
  if (canWebGL() && !three && Stage.loading) Stage.load().then(ok => { if (ok && App.view === 'suite') $('#suite-modes').hidden = false; else if (!ok) no3d(); }); // 3D arrived late: offer it
  show('suite');
  $('#suite-name').textContent = p.name;
  const left = p.pieces.filter(pc => pc.design).length - list.length;
  $('#suite-sub').textContent = `${list.length} piece${list.length === 1 ? '' : 's'}${left ? ' · digital pieces are left out' : ''}`;
  App.suiteBack = false;
  const modes = $('#suite-modes');
  modes.hidden = !three;
  $$('button', modes).forEach(b => b.onclick = () => suiteMode(b.dataset.sm));
  App.suite3d = false;
  suiteMode(three ? '3d' : 'flat');
}
function buildSuite3d() {
  const p = App.project, list = p.pieces.filter(pc => pc.design && !FORMAT[pc.formatId].digital);
  App.suite3d = true;
  Stage.attach($('#suite-host'));
  Stage.buildSuite(list.map(pc => {
    const f = pieceFormat(pc);
    return { f, gsm: pc.gsm, inC: renderSide(document.createElement('canvas'), f, pc.design, 'inside', 6), outC: renderSide(document.createElement('canvas'), f, pc.design, 'outside', 6) };
  }));
  Stage.setVisible(true); Stage.setAutoRotate($('#suite-spin').checked);
  const sc = $('#suite-scenes'); sc.innerHTML = '';
  for (const [k, v] of Object.entries(Stage.SCENES)) {
    const b = el('button', { type: 'button', class: (App.scene || 'linen') === k ? 'on' : '', text: v.label });
    b.onclick = () => { App.scene = k; trackEd('setting_picked', { setting: Stage.SCENES[k]?.label || k }); Stage.setScene(k); $$('button', sc).forEach(x => x.classList.toggle('on', x === b)); };
    sc.append(b);
  }
  // click a piece on the table to turn it over; a click is a press without a drag
  const host = $('#suite-host');
  host.onpointerdown = e => { host.dataset.px = e.clientX; host.dataset.py = e.clientY; };
  host.onpointerup = e => { if (Math.hypot(e.clientX - host.dataset.px, e.clientY - host.dataset.py) < 5 && Stage.flipAt(e.clientX, e.clientY) != null) trackEd('suite_piece_flipped', {}); };
}
// Flat lay or 3D. The flat lay is always there: every piece drawn from its own design, at one shared scale so
// sizes compare truly, outsides first; Turn them all over shows the insides. Tap a piece to edit it.
function suiteMode(m) {
  const p = App.project, flat = m === 'flat';
  App.suiteFlat = flat;
  $$('#suite-modes button').forEach(b => { b.classList.toggle('on', b.dataset.sm === m); b.setAttribute('aria-pressed', b.dataset.sm === m); });
  $('#suite-host').hidden = flat; $('#suite-flat').hidden = !flat;
  $('#suite-scenes').hidden = flat; $('#suite-spin').closest('label').hidden = flat;
  $('#suite-badge').hidden = flat;
  if (!flat && !App.suite3d) buildSuite3d();
  Stage.setVisible(!flat && App.view === 'suite');
  const flip = $('#suite-flip');
  flip.onclick = () => {
    if (App.suiteFlat) { App.suiteBack = !App.suiteBack; drawSuiteFlat(); flip.textContent = App.suiteBack ? 'Show the fronts' : 'Turn them all over'; }
    else { const back = Stage.flipAll(); flip.textContent = back ? 'Show the fronts' : 'Turn them all over'; }
    trackEd('suite_piece_flipped', { all: true, flat: App.suiteFlat });
  };
  App.suiteBack = false; flip.textContent = 'Turn them all over';
  const sdl = $('#suite-dl'), sst = el('span');
  sdl.hidden = suitePrintables().length < 2;
  sdl.onclick = () => downloadRunner(sst)(() => downloadSuite(), sdl, 'Preparing…');
  const strip = $('#suite-list'); strip.innerHTML = ''; strip.hidden = flat;
  for (const pc of p.pieces.filter(x => x.design)) strip.append(el('button', { type: 'button', class: 'suite-chip', title: 'Edit ' + pc.name, onclick: () => openPiece(pc) }, [el('img', { src: pieceThumb(pc, 120), alt: '' }), el('span', { text: pc.name })]));
  if (flat) drawSuiteFlat();
  trackEd('suite_previewed', { view: m });
}
function drawSuiteFlat() {
  const box = $('#suite-flat'), p = App.project; box.innerHTML = '';
  const side = App.suiteBack ? 'inside' : 'outside';
  const list = p.pieces.filter(pc => pc.design && !FORMAT[pc.formatId].digital).map(pc => ({ pc, f: pieceFormat(pc) }))
    .filter(({ f }) => side === 'outside' || !f.oneSided);
  if (!list.length) { box.append(el('p', { class: 'sf-none', text: 'These pieces are printed on one side only.' })); return; }
  const dims = list.map(({ f }) => geom(f)), widest = Math.max(...dims.map(g => g.W)), tallest = Math.max(...dims.map(g => g.H));
  const room = Math.max(240, (box.clientWidth || innerWidth) - 48), mmPx = Math.min(2.2, room / widest, 420 / tallest);
  const dpr = Math.min(devicePixelRatio || 1, 2);
  list.forEach(({ pc, f }, i) => {
    const g = dims[i], pic = thumbnail(f, pc.design, side, Math.round(Math.max(g.W, g.H) * mmPx * dpr), false);
    pic.style.width = Math.round(g.W * mmPx) + 'px'; pic.style.height = 'auto'; pic.setAttribute('aria-hidden', 'true');
    box.append(el('button', { type: 'button', class: 'sf-piece', 'aria-label': `Edit ${pc.name}`, onclick: () => openPiece(pc) }, [pic, el('span', { text: pc.name })]));
  });
}

/* ---------- icons ---------- */
function svgIcon(d) { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); s.innerHTML = d; return s; }
const iconCopy = () => svgIcon('<rect x="8" y="8" width="12" height="12" rx="2" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" fill="none" stroke="currentColor" stroke-width="1.6"/>');
const iconTrash = () => svgIcon('<path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>');

/* ======================================================================
   Boot
   ====================================================================== */
async function boot() {
  Stage.init($('#stage'));
  // only what the first screen needs holds it up (Dec 2026): saved projects, the art list and the studio's own two fonts,
  // and those fonts for 1.5 s at most. Canvas fonts, the illustration library, project art, 3D and PDF follow (lateLoad).
  const uiFonts = () => Promise.race([(window.GF_READY || Promise.resolve()).then(() => Promise.all(['400 16px Inter', '500 16px Inter', '400 40px "EB Garamond"'].map(f => document.fonts.load(f)))), new Promise(r => setTimeout(r, 1500))]).catch(() => { });
  PERF('boot');
  if (typeof PrintShop !== 'undefined') PrintShop.preload(); // the one welcome picture this visit will show starts loading now
  // every step before the studio shows has a time limit, so a slow network never holds the door shut (Dec 29)
  await Promise.all([Store.init().then(() => PERF('store')), uiFonts().then(() => PERF('fonts')), within(loadArt(), 6000).then(() => PERF('art'))]);
  App.projects = await Store.list(); PERF('list');
  await within(Share.init(), 4000); App.projects.push(...(await within(Share.projects(), 4000, []) || [])); PERF('share');
  App.projects.forEach(registerLooks);
  await within(Promise.all(App.projects.map(loadUploads)), 4000); PERF('uploads');
  // the example suites: replace older placeholders once
  let ver = null; try { ver = localStorage.getItem('letterstage.examples'); } catch { }
  if (ver !== 'v10') {
    const old = App.projects.filter(p => p.example && p.example !== 'v10');
    for (const p of old) await Store.remove(p.id);
    App.projects = App.projects.filter(p => !old.includes(p));
    if (!App.projects.some(p => p.example === 'v10')) for (const ex of exampleProjects()) { App.projects.push(ex); Store.save(ex); }
    try { localStorage.setItem('letterstage.examples', 'v10'); } catch { }
  }
  try { if (localStorage.getItem('letterstage.fifty') !== '1') { for (const p of App.projects.filter(x => x.example && x.name === 'Jana’s 50th')) { p.pieces.forEach(fiftyWords); Store.save(p); } localStorage.setItem('letterstage.fifty', '1'); } } catch { }
  // painted art used by saved projects and by the templates loads before anything is drawn
  const styleArt = Object.values(STYLES).filter(st => st.brand !== 'oohbutter').flatMap(st => [st.art, st.small, st.full, ...Object.values(st.vary || {}).flatMap(v => [v.art, v.small])]).filter(Boolean);
  App.lookArt = null;
  const lookArt = () => App.lookArt ||= Promise.all(styleArt.map(ensureArt));
  App.needLookArt = lookArt;
  let newRedraw = 0;
  document.addEventListener('art-loaded', e => {
    delete artThumbs[e.detail]; if (App.view === 'editor') { changed(); refreshStripSoon(); }
    // a picture drawn before its art arrived (an editor opened early) is drawn again next time
    if (e.detail === 'library' || homeArt().has(e.detail)) { thumbCache.clear(); layCache.clear(); sideCache.clear(); }
    // the picture lists in the editor fill in once all our drawings are painted
    if (e.detail === 'vectors' && App.view === 'editor' && App.leftTab === 'graphics') buildLeft();
    // theme pictures drawn before their art arrived get redrawn once it is in
    if (App.view === 'new') { clearTimeout(newRedraw); newRedraw = setTimeout(() => { const y = scrollY; renderNew(); scrollTo(0, y); }, 250); }
  });
  initEditor(); buildSidebar();
  // three.js arrived after the editor opened: give the 3D view the piece on screen
  document.addEventListener('stage-ready', () => { if (App.view === 'editor' && App.piece) { Stage.attach($('#stage')); rebuildGeometry(false); } });

  // wiring
  $('#home-link').onclick = e => { e.preventDefault(); goHome(); };
  $('#ed-home').onclick = () => { App.sel = null; goHome(); };
  $('#ed-logo').onclick = e => { e.preventDefault(); App.sel = null; goHome(); };
  // browser Back leaves the editor for the studio home
  window.addEventListener('popstate', e => { if (App.view === 'editor' && e.state?.ls !== 'editor') { App.sel = null; App.filter = null; renderHome(); } });
  $('#new-btn').onclick = () => openNew('new');
  $('#new-btn-2').onclick = () => openNew('new');
  $('#np-btn').onclick = () => openNew('new', undefined, App.filter && App.filter !== 'fav' ? App.filter : null);
  $('#suites-all').onclick = browseSets;
  $('#all-formats').onclick = () => { openNew('new'); Object.assign(NP, { step: 'pieces', cat: 'popular' }); renderNew(); window.scrollTo(0, 0); };
  $('#new-back').onclick = () => Journey.back() ? null : NP.step === 'pieces' && NP.themed && NP.mode === 'new' ? (NP.step = 'theme', renderNew(), window.scrollTo(0, 0)) : NP.mode === 'add' && App.piece ? openEditor() : renderHome();
  $('#np-create').onclick = createFromNew;
  $('#np-name').onkeydown = e => { if (e.key === 'Enter') createFromNew(); };
  // on a phone the bell sits in the white header bar, on the right; on a computer it stays beside the title
  { const bell = $('#bell-btn'), head = bell.parentNode, side = $('.side'), mq = matchMedia('(max-width: 760px)');
    const place = () => mq.matches ? side.append(bell) : head.append(bell); place(); mq.addEventListener?.('change', place); }
  // the save state: beside undo on a computer, under the project name on a phone (where it used to be hidden)
  { const st = $('#save-state'), bar = st.parentNode, after = st.nextSibling, title = $('#view-editor .ed-title'), mq = matchMedia('(max-width: 760px)');
    const place = () => mq.matches ? title.append(st) : bar.insertBefore(st, after); place(); mq.addEventListener?.('change', place); }
  $('#bell-btn').onclick = () => typeof Life !== 'undefined' ? Life.bell() : toast('You’re all caught up. New templates arrive here.');
  $('#side-clubs').onclick = () => Life.openClubs(); $('#side-dates').onclick = () => Life.openDates();
  $('#acct-btn').onclick = () => Season.profile();
  $('#signin-btn').onclick = () => Account.signIn();
  $$('#bottom-nav [data-tab]').forEach(b => b.onclick = () => b.dataset.tab === 'home' ? setFilter(null) : b.dataset.tab === 'new' ? openNew('new') : b.dataset.tab === 'explore' ? openExplore() : b.dataset.tab === 'clubs' ? Life.openClubs() : b.dataset.tab === 'dates' ? Life.openDates() : openAccount());
  // Account lights its tab while its sheet is open, then the tab you came from lights again
  function openAccount() {
    Season.profile();
    const dlg = $('#life-dlg'); if (!dlg?.open) return;
    $$('#bottom-nav [data-tab]').forEach(b => b.classList.toggle('on', b.dataset.tab === 'acct'));
    dlg.addEventListener('close', () => $$('#bottom-nav [data-tab]').forEach(b => b.classList.toggle('on', b.dataset.tab === App.view)), { once: true });
  }
  $('#ooh-link').onclick = () => { location.hash = 'ooh-butter'; openOohButter(); };
  $('#proj-search').oninput = renderProjectGrid; $('#proj-sort').onchange = renderProjectGrid;
  $$('[data-go="home"]').forEach(b => b.onclick = () => goHome());
  $$('[data-go="editor"]').forEach(b => b.onclick = () => App.piece ? openEditor() : renderHome());
  $('#undo').onclick = undo; $('#redo').onclick = redo;
  $$('[data-mode]').forEach(b => b.onclick = () => setMode(b.dataset.mode));
  // Front, Back and Both: three views, one at a time
  $$('[data-side]').forEach(b => b.onclick = () => { App.both = false; ed.zoom = 1; ed.panX = ed.panY = 0; setSide(b.dataset.side); drawEditor(); updateZoomUI(); buildInspector(); });
  $('#both-btn').onclick = () => { App.both = true; ed.zoom = 1; ed.panX = ed.panY = 0; syncSides(); drawEditor(); updateZoomUI(); trackEd('both_sides_shown', {}); };
  $('.rail [data-act="free"]').onclick = () => setEdMode('free');
  $$('.rail button[data-tab]').forEach(b => b.onclick = () => {
    const main = $('.ed-main'), open = main.classList.contains('sheet-left');
    if (isPhone() && open && App.leftTab === b.dataset.tab) { closeSheets(); return; }
    App.leftTab = b.dataset.tab; buildLeft();
    if (isPhone()) { main.classList.remove('sheet-insp'); main.classList.add('sheet-left'); $('#left').scrollTop = 0; }
  });
  $$('[data-close-sheet]').forEach(b => b.onclick = closeSheets);
  // swipe a sheet down to close it
  $$('.sheet-head').forEach(h => {
    let y0 = null;
    h.addEventListener('pointerdown', e => { y0 = e.clientY; });
    h.addEventListener('pointerup', e => { if (y0 != null && e.clientY - y0 > 40) closeSheets(); y0 = null; });
    h.addEventListener('pointercancel', () => { y0 = null; });
  });
  matchMedia('(max-width: 760px)').addEventListener('change', () => { if (App.view === 'editor') { closeSheets(); buildInspector(); $('#print-btn').textContent = isPhone() ? (F().digital ? 'Share' : 'Print or share') : (F().digital ? 'Send & share' : 'Print · Send · Use'); } });
  $('#guides').onchange = e => { App.guides = e.target.checked; drawEditor(); };
  $('#print-btn').onclick = () => F().digital ? openSend() : openPrint();
  $('#share-btn').onclick = () => Share.open(App.project);
  if (!INVITE_ON) $('#share-btn').style.display = 'none';
  $('#share-close').onclick = () => Share.close();
  $('#print-close').onclick = () => $('#print').close();
  $$('[data-ps]').forEach(b => b.onclick = () => b.dataset.ps === 'send' ? openSend() : b.dataset.ps === 'use' ? openUse() : openPrint());
  $('#suite-spin').onchange = e => Stage.setAutoRotate(e.target.checked);

  // the beta bar's "Join the testers" goes straight to the tester form once its link is set in js/site-config.js
  const su = (window.LETTERSTAGE_LINKS?.signup || '').trim(); if (/^https:\/\//.test(su)) $('#beta-join').href = su;
  $('#beta-join').addEventListener('click', () => track('form_opened', { form: 'signup', from: 'studio banner' }));
  $('#landing-go')?.addEventListener('click', () => { track('landing_create', {}); openNew('new'); });
  $('#landing-beta')?.addEventListener('click', () => track('form_opened', { form: 'signup', from: 'landing' }));
  const carried = window.LSInApp ? LSInApp.takeCarried() : Promise.resolve(null); // work brought over from Instagram's browser, read before the hash is kept
  const bootHash = location.hash; // drawing the studio first clears #shop, #clubs and #dates, so keep the link to open it after
  PERF('wired'); renderHome(); PERF('home');
  await within(window.LS_DRAWN, 8000); // let the wordmark finish writing
  PERF('drawn'); document.body.classList.add('ready'); lateLoad(lookArt);
  if (!/[?&]perf=err/.test(location.search)) setTimeout(() => window.PERF_REPORT?.(), 50);
  if (bootHash && !location.hash) history.replaceState(history.state, '', location.pathname + location.search + bootHash);
  route();
  window.addEventListener('hashchange', route);
  // a project that was open when the page went away (a reload, or a phone closing the tab in the background) opens again
  const brought = await within(carried, 4000, null);
  if (brought) { try { const p = await addProjectFrom(brought, 'carried'); toast(`“${p.name}” is here, ready to download.`); } catch (e) { console.warn(e); } }
  else if (!openFromLink() && !location.hash && !restoreLastOpen()) maybeWelcome();
  window.LSInApp?.banner(carryWork);
}
// a step that takes longer than ms is left to finish on its own and the studio goes on without it
function within(promise, ms, fallback) {
  return Promise.race([Promise.resolve(promise).catch(e => { console.warn(e); return fallback; }), new Promise(r => setTimeout(() => r(fallback), ms))]);
}

// ?make=card,envelope&look=w-parade&greet=happy new year: the "make matching pieces" links from the
// vision board and place cards pages open straight on the pieces. Only known pieces, looks and plain words are used.
function openFromLink() {
  let q; try { q = new URLSearchParams(location.search); } catch { return false; }
  if (!q.has('make')) return false;
  const formats = q.get('make').split(',').filter(id => FORMAT[id]).slice(0, 6);
  const style = STYLES[q.get('look')] ? q.get('look') : undefined;
  const greet = (q.get('greet') || '').replace(/[^\p{L}\p{N} ,.!'’-]/gu, '').trim().slice(0, 40) || undefined;
  const name = (q.get('name') || '').replace(/[^\p{L}\p{N} ,.!'’&-]/gu, '').trim().slice(0, 50) || 'New project';
  q.delete('make'); q.delete('look'); q.delete('greet'); q.delete('name');
  history.replaceState(null, '', location.pathname + (q.toString() ? '?' + q : '') + location.hash);
  if (!formats.length) return false;
  Life.makeFor({ formats, style, name, title: name, greet, direct: true });
  track('made_from_link', { formats: formats.join(','), look: style || '' });
  return true;
}

/* ---------- after the first screen: the rest, most needed first (Dec 2026) ---------- */
// art used by the projects on the studio home
const homeArt = () => new Set(App.projects.flatMap(p => p.pieces.flatMap(pc => designArt(pc.design))));
async function lateLoad(lookArt) {
  // 1. what the pictures on screen need: the fonts drawn on cards, the illustration library and the projects' art
  // (the pictures on the home page load just their own fonts and art: see lazyImg)
  await Promise.allSettled(lazyPending); // the pictures on screen get the connection to themselves first
  await Promise.all([loadFonts().catch(() => { }), loadLibraryArt(), ...[...homeArt()].map(k => ensureArt(k))]);
  loadVectorArt(); // our own drawings, one at a time (see loadArt)
  drawReady = true; drawReadyDone();
  if (App.view === 'editor') { changed(); refreshStripSoon(); }
  // 2. 3D, then the PDF maker, then the art for every theme (several MB, for the New project screen)
  const idle = () => new Promise(r => (window.requestIdleCallback || setTimeout)(r, { timeout: 1500 }));
  await idle(); await Stage.load();
  await idle(); await window.loadPdf();
  await idle(); lookArt();
}

/* ---------- first visit: a warm hello and two ways in ---------- */
const WEL_ART = /[?&]nowelart\b/.test(location.search) ? 'assets/studio/missing.webp' : 'assets/studio/welcome-flatlay.webp'; // ?nowelart tries the picture failing
function maybeWelcome() {
  if (typeof PrintShop !== 'undefined') return PrintShop.welcome(); // V2: the rotating welcome (js/printshop.js)
  let seen = null; try { seen = localStorage.getItem('letterstage.welcomed'); } catch { }
  if (seen) return;
  const dlg = $('#welcome'), ex = App.projects.find(p => p.example && p.name.startsWith('Jana')) || App.projects.find(p => p.example);
  const done = () => { try { localStorage.setItem('letterstage.welcomed', '1'); } catch { } if (dlg.open) dlg.close(); };
  const art = $('#wel-art');
  if (!art.firstChild) {
    // the picture's place is kept from the start; it shows once loaded, and if it can't load the welcome is words alone
    const img = el('img', { src: WEL_ART, decoding: 'async', width: 852, height: 1010, alt: 'Stationery laid out on linen: a scalloped supper invitation, a reply card, a details card, a gift tag and envelopes' });
    const shown = () => art.classList.add('in'), gone = () => dlg.classList.add('no-art');
    img.onload = shown; img.onerror = gone; art.append(img);
    if (img.complete) img.naturalWidth ? shown() : gone();
  }
  $('#wel-example').hidden = !ex;
  if (ex) $('#wel-example').title = `${ex.name}: ${ex.pieces.length} matching pieces you can change`;
  $('#wel-new').onclick = () => { done(); openNew('new'); };
  $('#wel-example').onclick = () => { done(); personalise(ex, 'welcome'); };
  $('#wel-skip').onclick = done; $('#wel-x').onclick = done;
  if (!ex) $('#wel-new').classList.add('primary');
  dlg.onclose = done;
  dlg.showModal();
}
// Start once every script on the page has run (Dec 29). Starting at the end of this file let a slow phone reach the
// studio before the scripts after this one (Season, Life, Account…) had arrived, and the studio then failed to open.
{ const go = () => boot().catch(err => { console.error(err); window.LS_RESCUE?.(true, (err && (err.stack || err.message)) || err); });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go, { once: true }); else go(); }

function accountItems() {
  return [
    ['Clubs', () => Life.openClubs()],
    ['Ooh Butter! table settings', () => { location.hash = 'ooh-butter'; openOohButter(); }],
    ['Show the welcome again', () => { if (typeof PrintShop !== 'undefined') { PrintShop.again(); return; } try { localStorage.removeItem('letterstage.welcomed'); } catch { } maybeWelcome(); }],
    ['Place card maker', () => { location.href = 'place-cards/'; }],
    ['Join the testers', () => { window.open(window.LETTERSTAGE_LINKS?.signup || 'testers/', '_blank', 'noopener'); }],
    ['Help and contact', () => { location.href = 'help/'; }],
    ['Open a downloaded project', importProject],
    ...(Share.me ? [[`Sign out of shared projects (${Share.me.email})`, () => Share.signOut()]] : []),
  ];
}

/* ---------- links into the app: #ooh-butter (the recipe book's QR code), #new, #planning, #set/<id> ---------- */
function route() {
  if (typeof ShopBuy !== 'undefined' && ShopBuy.handleReturn()) return; // back from paying for a paper shop card
  const h = location.hash.slice(1);
  if (!h) return;
  if (h === 'ooh-butter') { if (typeof openOohButter === 'function') openOohButter(); return; }
  if (h === 'shop' || h.startsWith('shop/')) { if (typeof Shop !== 'undefined') Shop.open(h.slice(5)); return; } // the paper shop: finished cards to print
  if (h === 'new') { openNew('new'); return; }
  if (h === 'explore') { openExplore(); return; } // Explore: find your kind of paper
  if (h.startsWith('invite/')) { Share.openInvite(h.slice(7)); return; }
  // a ready-made set by name (the place card maker links to the New Year's Eve party set): #set/new-years-eve
  if (h.startsWith('set/')) { const c = shownSets().find(c => c.id === h.slice(4)); if (c) { startThemed(c.style || 'garden', c); return; } }
  const cat = CATEGORIES.find(c => c.id === h);
  if (cat) openNew('new', cat.id);
}

/* ---------- Ooh Butter! : table settings from the recipe book's photo shoot ----------
   Readers scan the QR code in the book (letterstage.com/#ooh-butter) and land here; anyone can
   also find it in the sidebar. Every table is free. */
const OOH_WHOLE = key => ['invite', obMenuFormat(key), 'placecard', 'tablenumber', 'envelope'];
const OOH_BLURB = {
  'ob-stripes': 'Loose blue brush stripes down one side',
  'ob-courses': 'Every course beside its own painting',
  'ob-wavy': 'A red wavy border, gin fizz and berries',
  'ob-stilllife': 'The whole dinner in a painted row',
  'ob-ribbon': 'A looping pink ribbon and a full basket',
  'ob-spritz': 'Pink stripes and a scalloped oval',
  'ob-bloom': 'Flowers, olives and lemon at the corners',
  'ob-ink': 'A blue ink frame with clinking glasses',
};
function oohUse(key, formats) {
  const st = STYLES[key];
  track('template_picked', { template: key, look: key, pieces: formats.length, from: 'ooh-butter' });
  const p = { id: pid(), name: `Ooh Butter! ${st.name}`, createdAt: Date.now(), updatedAt: Date.now(), source: 'ooh-butter', theme: key, pieces: formats.map(id => newPiece(id, key)) };
  App.projects.push(p); Store.save(p); history.replaceState(null, '', location.pathname); openProject(p);
  toast('Yours to change. The Ooh Butter! mark on the back can stay or go.');
}
function oohCard(key) {
  const st = STYLES[key], menu = FORMAT[obMenuFormat(key)], card = FORMAT.placecard, pair = [menu.id, 'placecard'];
  // the card is shown folded: only its front half
  const full = thumbnail(card, buildDesign(card, key), 'outside', 360, false), half = document.createElement('canvas');
  half.width = full.width; half.height = full.height / 2; half.getContext('2d').drawImage(full, 0, -full.height / 2);
  return el('article', { class: 'ooh-card' }, [
    el('button', { type: 'button', class: 'ooh-art' + (menu.id === 'menu' ? ' tall' : ''), 'aria-label': `${st.name}: menu and name card`, onclick: () => oohUse(key, pair) }, [
      el('img', { class: 'm', src: thumbnail(menu, buildDesign(menu, key), 'outside', 520, false).toDataURL(), alt: '' }), el('img', { class: 'c', src: half.toDataURL(), alt: '' })]),
    el('div', { class: 'ooh-txt' }, [el('b', { text: st.name }), el('small', { text: OOH_BLURB[key] }),
      el('div', { class: 'ooh-acts' }, [el('button', { type: 'button', class: 'ooh-btn', onclick: () => oohUse(key, pair), text: 'Menu & name cards' }), el('button', { type: 'button', class: 'ooh-btn ghost', onclick: () => oohUse(key, OOH_WHOLE(key)), text: 'Whole table' })])])]);
}
async function openOohButter() {
  show('ooh');
  const v = $('#view-ooh'); v.innerHTML = '';
  const grid = el('div', { class: 'ooh-grid' });
  v.append(
    el('button', { type: 'button', class: 'link back', onclick: () => { history.replaceState(null, '', location.pathname); renderHome(); }, text: '← Back to studio' }),
    el('header', { class: 'ooh-head' }, [
      el('img', { class: 'ooh-logo', src: 'assets/cm/ob-wordmark.svg', alt: 'Ooh Butter!' }),
      el('div', {}, [el('p', { class: 'ooh-kicker', text: 'Good food. Warm hearts. Happy tables.' }), el('h1', { class: 'ooh-title', text: 'Set the table from the book' }),
        el('p', { class: 'ooh-lede', text: 'Eight menus with name cards to match, painted for Ooh Butter! Put in your own dishes and names, then print them at home. All free.' }),
        el('a', { class: 'ooh-site', href: 'https://oohbutter.com', target: '_blank', rel: 'noopener', text: 'Meet the book at oohbutter.com' })]),
    ]),
    grid,
  );
  // the paintings load first, so no card is drawn with gaps
  await obArt();
  if (App.view === 'ooh') grid.append(...OB_ORDER.map(oohCard));
}
