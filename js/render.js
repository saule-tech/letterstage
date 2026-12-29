/* Letterstage Studio — artwork assets + 2D side rendering (shared by editor, thumbnails, 3D textures and print). */

const LIBRARY = 'assets/illustration-library.jpg';
const ASSET_DEFS = {
  bouquet:        { src: 'assets/garden-artwork.webp', label: 'Bouquet', group: 'Paintings' },
  'painting-1':   { src: 'assets/floral-bouquet.jpg', label: 'Painting I', group: 'Paintings', key: true },
  'painting-2':   { src: 'assets/floral-garden-party.jpg', label: 'Painting II', group: 'Paintings', key: true },
  flower:         { crop: [30, 236, 290, 412], label: 'Bloom', group: 'Florals' },
  blossom:        { crop: [306, 264, 414, 370], label: 'Blossom', group: 'Florals' },
  bellflower:     { crop: [696, 252, 950, 414], label: 'Bellflower', group: 'Florals' },
  'lemon-branch': { crop: [396, 442, 610, 594], label: 'Citrus', group: 'Botanicals' },
  sprig:          { crop: [956, 466, 1094, 584], label: 'Mimosa', group: 'Botanicals' },
  lemon:          { crop: [22, 818, 168, 962], label: 'Lemon', group: 'Botanicals' },
  cherries:       { crop: [180, 816, 280, 958], label: 'Cherries', group: 'Botanicals' },
  bow:            { crop: [431, 626, 620, 760], label: 'Bow', group: 'Ribbons & marks' },
  wave:           { crop: [26, 640, 338, 714], label: 'Ribbon', group: 'Ribbons & marks' },
  star:           { crop: [50, 1280, 144, 1374], label: 'Star', group: 'Ribbons & marks' },
  vase:           { crop: [676, 796, 792, 970], label: 'Vase', group: 'Objects' },
  seal:           { crop: [576, 1078, 710, 1207], label: 'Wax seal', group: 'Objects' },
  monogram:       { crop: [714, 1034, 850, 1227], label: 'Monogram', group: 'Objects' },
  wordmark:       { src: 'assets/wordmark-mask.png', tint: PAL.cobalt, label: 'Wordmark', group: 'Ribbons & marks' },
  asterisk:       { src: 'assets/asterisk.svg', raster: 512, label: 'Asterisk', group: 'Ribbons & marks' },
  'bauble-pink':  { src: 'assets/holiday/bauble-pink.svg', raster: 600, label: 'Bauble', group: 'Holiday' },
  'bauble-stripe':{ src: 'assets/holiday/bauble-stripe.svg', raster: 600, label: 'Striped bauble', group: 'Holiday' },
  'bow-red':      { src: 'assets/holiday/bow-red.svg', raster: 700, label: 'Red bow', group: 'Holiday' },
  holly:          { src: 'assets/holiday/holly.svg', raster: 700, label: 'Holly', group: 'Holiday' },
  wreath:         { src: 'assets/holiday/wreath.svg', raster: 600, label: 'Wreath', group: 'Holiday' },
  'star-gold':    { src: 'assets/holiday/star-gold.svg', raster: 600, label: 'Gold star', group: 'Holiday' },
  'candy-cane':   { src: 'assets/holiday/candy-cane.svg', raster: 420, label: 'Candy cane', group: 'Holiday' },
  gift:           { src: 'assets/holiday/gift.svg', raster: 600, label: 'Gift', group: 'Holiday' },
  candle:         { src: 'assets/holiday/candle.svg', raster: 360, label: 'Candle', group: 'Holiday' },
};
const ART = {}; // key → { canvas, aspect }

const loadImage = src => new Promise((res, rej) => {
  const im = new Image(); if (/githack\.com$/.test(location.hostname)) im.crossOrigin = 'anonymous'; // test copies only: their files come from another host
  im.onload = () => res(im); im.onerror = () => rej(new Error('Could not load ' + src)); im.src = src;
});

// Remove the cream paper background from a crop of the illustration library.
// `soft` widens the band for scanned paintings whose paper has more texture.
function keyOut(canvas, soft = false) {
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const { width: w, height: h } = canvas;
  const im = ctx.getImageData(0, 0, w, h), d = im.data;
  let r = 0, g = 0, b = 0, n = 0;
  const sample = (x, y) => { const i = (y * w + x) * 4; r += d[i]; g += d[i + 1]; b += d[i + 2]; n++; };
  for (let x = 0; x < w; x += 2) { sample(x, 0); sample(x, h - 1); }
  for (let y = 0; y < h; y += 2) { sample(0, y); sample(w - 1, y); }
  r /= n; g /= n; b /= n;
  for (let i = 0; i < d.length; i += 4) {
    const dist = Math.hypot(d[i] - r, d[i + 1] - g, d[i + 2] - b);
    const a = soft ? Math.min(1, Math.max(0, (dist - 26) / 46)) : Math.min(1, Math.max(0, (dist - 16) / 34));
    if (a <= 0) { d[i + 3] = 0; continue; }
    d[i] = Math.min(255, Math.max(0, (d[i] - r * (1 - a)) / a));
    d[i + 1] = Math.min(255, Math.max(0, (d[i + 1] - g * (1 - a)) / a));
    d[i + 2] = Math.min(255, Math.max(0, (d[i + 2] - b * (1 - a)) / a));
    d[i + 3] = Math.round(a * 255);
  }
  ctx.putImageData(im, 0, 0);
  return canvas;
}

// Old keys that now draw with the new vector library.
const ART_ALIAS = { flower: 'bloom', 'bauble-pink': 'bauble', sprig: 'laurel', 'bauble-stripe': 'bauble' };
// Retired vector drawings now draw a hand-painted piece instead (keeps older projects looking right).
const RETIRED_ART = { iris: 'folk-pink-tulip-sprig', coupe: 'dopamine-cherries-bow', swallow: 'butterfly-yellow-watercolour', leopard: 'moth-red-watercolour', gingerbread: 'ornament-strawberry', arch: 'gouache-red-poppy-fern' };

/* ---------- hand-painted library (assets/cm): registered at once, pixels load on demand ---------- */
const PAINTED = []; // [{ key, label, group, kind }]
const PAINT_GROUP = id => /^(bauble|ornament)/.test(id) ? 'Painted holiday' : /^stamp-/.test(id) ? 'Vintage stamps' : /^(frame|bg)-/.test(id) ? 'Painted frames & papers'
  : /^(moth|butterfly|bow)/.test(id) ? 'Butterflies & bows' : /(cherr|lemon|tomato)/.test(id) ? 'Painted fruit' : 'Painted florals';
async function loadPainted() {
  let list = [];
  try { list = await (await fetch('assets/cm/manifest.json')).json(); } catch (e) { console.warn('painted library', e); return; }
  for (const e of list) {
    const ph = document.createElement('canvas'); ph.width = 2; ph.height = 2;
    const a = ART[e.id] = { canvas: ph, aspect: e.w / e.h, label: e.name, group: e.group || PAINT_GROUP(e.id), painted: true, kind: e.kind, src: 'assets/cm/' + e.file, thumb: /\.svg$/.test(e.file) ? 'assets/cm/' + e.file : 'assets/cm/thumbs/' + e.id + '.webp', loaded: null };
    PAINTED.push({ key: e.id, label: e.name, group: a.group, kind: e.kind, words: [e.name, a.group, ...(e.tags || [])].join(' ').toLowerCase() });
  }
  for (const [old, now] of Object.entries(RETIRED_ART)) if (ART[now] && !ART[old]) ART[old] = ART[now];
}
// Load the pixels of painted art (once). Resolves when ready; drawing before then shows nothing.
function ensureArt(key) {
  // the three big paintings (about 2 MB) load only when something uses them
  if (LATE_ART.has(key)) return LATE_ART_LOADING[key] ||= assetDef(key, ASSET_DEFS[key], null).then(() => document.dispatchEvent(new CustomEvent('art-loaded', { detail: key }))).catch(e => console.warn('art', key, e));
  if (!ART[key] && typeof ASSET_DEFS !== 'undefined' && ASSET_DEFS[key]) return loadLibraryArt();
  const a = ART[key]; if (a?.vector) return a.unpainted ? paintVector(Object.keys(VECTOR_ART).find(k => ART[k] === a) || key) : Promise.resolve(); // drawn full size when it's drawn big, see artNow
  if (!a || !a.painted) return Promise.resolve();
  return a.loaded ||= loadImage(a.src).then(im => { sizes(a, im, im.naturalWidth, im.naturalHeight, ART_MID_PX); document.dispatchEvent(new CustomEvent('art-loaded', { detail: key })); }).catch(e => console.warn(e));
}
// Art is kept small and redrawn bigger the first time it's needed bigger: a medium copy for thumbnails, full size for
// the editor, 3D and print. Everything at full size came to several hundred MB of canvas, more than an iPhone allows a page.
const ART_MID_PX = 640;
function sizes(a, im, w, h, first) { // w × h = the full size; `at` = the longest side drawn so far
  a.max = Math.max(w, h);
  a.drawAt = px => { const k = Math.min(1, px / a.max), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k)); const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, c.width, c.height); return c; };
  a.at = Math.min(first, a.max); a.canvas = a.drawAt(a.at);
  return a;
}
// Make sure a piece of art is drawn at least `px` big (its longest side); full size when no size is given.
function artNow(key, px = Infinity) {
  const a = ART[key]; if (!a?.drawAt || a.at >= a.max || px <= a.at) return a;
  a.at = px <= ART_MID_PX ? Math.min(ART_MID_PX, a.max) : a.max; a.canvas = a.drawAt(a.at);
  return a;
}
const drawnPx = (ctx, w, a) => { const m = ctx.getTransform(); return w * Math.max(1, 1 / a.aspect) * Math.hypot(m.a, m.b); };
const designArt = design => { const keys = new Set(); for (const s of ['outside', 'inside']) for (const it of design?.[s]?.items || []) { if (it.type === 'image') keys.add(it.key); if (it.type === 'stamp') keys.add(it.art); } return [...keys]; };
const ensureDesignArt = design => Promise.all(designArt(design).map(ensureArt));
// the fonts a design draws with, so a picture can wait for just those (Dec 2026)
const designFonts = design => { const keys = new Set(['serif']); for (const s of ['outside', 'inside']) for (const it of design?.[s]?.items || []) for (const [k, v] of Object.entries(it)) if (/font$/i.test(k) && typeof v === 'string') keys.add(v); return [...keys]; };
const fontLoads = {};
async function ensureFonts(keys) {
  if (window.GF_READY) await window.GF_READY;
  await Promise.all(keys.filter(k => FONTS[k]).map(k => fontLoads[k] ||= document.fonts.load(FONTS[k].css(40), 'Aa').catch(() => { })));
}
const ensureDesign = design => Promise.all([ensureDesignArt(design), ensureFonts(designFonts(design))]);
const VECTOR_PX = 1500, VECTOR_THUMB_PX = 240;
async function loadVector(key, def) {
  const url = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(def.svg);
  const im = await loadImage(url);
  const vb = (def.svg.match(/viewBox="([^"]+)"/) || [])[1]?.split(/[\s,]+/).map(Number) || [0, 0, im.naturalWidth || 100, im.naturalHeight || 100];
  const a = vb[2] / vb[3], w = Math.round(a >= 1 ? VECTOR_PX : VECTOR_PX * a), h = Math.round(a >= 1 ? VECTOR_PX / a : VECTOR_PX);
  return sizes({ aspect: w / h, label: def.label, group: def.group, vector: true, loaded: null }, im, w, h, VECTOR_THUMB_PX);
}
// Our own drawings carry a watercolour filter that an iPhone paints slowly, so painting all of them held the first
// screen up for a long time (Dec 29). Now each is only listed at first and painted the first time something uses it
// (ensureArt), and the rest are painted one by one once the studio is up (loadVectorArt).
async function loadArt() {
  await loadPainted();
  if (typeof VECTOR_ART !== 'undefined') {
    for (const [key, def] of Object.entries(VECTOR_ART)) {
      const vb = (def.svg.match(/viewBox="([^"]+)"/) || [])[1]?.split(/[\s,]+/).map(Number), ph = document.createElement('canvas'); ph.width = ph.height = 2;
      ART[key] = { canvas: ph, aspect: vb && vb[3] ? vb[2] / vb[3] : 1, label: def.label, group: def.group, vector: true, unpainted: true, loaded: null };
    }
    for (const [old, now] of Object.entries(ART_ALIAS)) if (ART[now]) ART[old] = ART[now];
  }
}
function paintVector(key) {
  const a = ART[key];
  return a.loaded ||= loadVector(key, VECTOR_ART[key]).then(full => { Object.assign(a, full, { unpainted: false }); document.dispatchEvent(new CustomEvent('art-loaded', { detail: key })); }).catch(e => console.warn('art', key, e));
}
let VECTORS_LOADING = null;
function loadVectorArt() {
  if (typeof VECTOR_ART === 'undefined') return Promise.resolve();
  return VECTORS_LOADING ||= (async () => {
    for (const key of Object.keys(VECTOR_ART)) { if (ART[key]?.unpainted) { await paintVector(key); await new Promise(r => setTimeout(r, 0)); } }
    document.dispatchEvent(new CustomEvent('art-loaded', { detail: 'vectors' }));
  })();
}
// The illustration library (about 600 KB) and the big paintings load after the studio is up (Dec 2026): pictures that
// use them are drawn again when they arrive ('art-loaded' with detail 'library').
let LIBRARY_LOADING = null;
function loadLibraryArt() {
  return LIBRARY_LOADING ||= (async () => {
  const lib = await loadImage(LIBRARY);
  await Promise.all(Object.entries(ASSET_DEFS).map(async ([key, def]) => {
    if (ART[key]) return; // the vector version wins
    if (LATE_ART.has(key)) return; // the big paintings load on their own (ensureArt)
    return assetDef(key, def, lib);
  }));
  document.dispatchEvent(new CustomEvent('art-loaded', { detail: 'library' }));
  })().catch(e => console.warn('art library', e));
}
const LATE_ART = new Set(['bouquet', 'painting-1', 'painting-2']), LATE_ART_LOADING = {};
async function assetDef(key, def, lib) {
  const c = document.createElement('canvas');
  if (def.crop) {
    const [x0, y0, x1, y1] = def.crop, s = 2;
    c.width = (x1 - x0) * s; c.height = (y1 - y0) * s;
    const ctx = c.getContext('2d'); ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(lib, x0, y0, x1 - x0, y1 - y0, 0, 0, c.width, c.height);
    keyOut(c);
  } else {
    const im = await loadImage(def.src);
    const iw = def.raster || im.naturalWidth, ih = def.raster ? def.raster * (im.naturalHeight / im.naturalWidth || 1) : im.naturalHeight;
    c.width = iw; c.height = ih;
    const ctx = c.getContext('2d'); ctx.drawImage(im, 0, 0, iw, ih);
    if (def.tint) { ctx.globalCompositeOperation = 'source-in'; ctx.fillStyle = def.tint; ctx.fillRect(0, 0, iw, ih); }
    if (def.key) keyOut(c, true);
  }
  ART[key] = { canvas: c, aspect: c.width / c.height };
}

/* ---------- your own images ---------- */
// Uploads live on the project as data URLs and are registered as ART keys 'up-<id>'.
async function registerUpload(u) {
  if (u.kind === 'font') { // a font someone added: it travels with the project
    const k = 'uf-' + u.id; if (FONTS[k]) return k;
    const fam = 'ls-font-' + u.id, face = new FontFace(fam, `url(${u.src})`); await face.load(); document.fonts.add(face);
    FONTS[k] = { css: px => `400 ${px}px "${fam}", Georgia, serif`, label: u.name || 'Your font', own: u.id }; return k;
  }
  const key = 'up-' + u.id;
  if (ART[key]) return key;
  const im = await loadImage(u.src), c = document.createElement('canvas');
  c.width = im.naturalWidth; c.height = im.naturalHeight; c.getContext('2d').drawImage(im, 0, 0);
  ART[key] = { canvas: c, aspect: c.width / c.height, upload: true, label: u.name || 'Your image' };
  return key;
}
// Shrink a picked file so it stores comfortably with the project.
async function fileToUpload(file, max = 1400) {
  const url = URL.createObjectURL(file);
  try {
    const im = await loadImage(url), k = Math.min(1, max / Math.max(im.naturalWidth, im.naturalHeight));
    const c = document.createElement('canvas'); c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k);
    const ctx = c.getContext('2d'); ctx.drawImage(im, 0, 0, c.width, c.height);
    const alpha = /png|webp|gif|svg/.test(file.type) && hasAlpha(ctx, c.width, c.height);
    let src = alpha ? c.toDataURL('image/webp', 0.86) : c.toDataURL('image/jpeg', 0.86);
    if (alpha && !src.startsWith('data:image/webp')) src = c.toDataURL('image/png');
    return { id: Math.random().toString(36).slice(2, 9), name: file.name.replace(/\.[^.]+$/, '').slice(0, 28), src };
  } finally { URL.revokeObjectURL(url); }
}
function hasAlpha(ctx, w, h) { const d = ctx.getImageData(0, 0, w, h).data; for (let i = 3; i < d.length; i += 4 * 7) if (d[i] < 250) return true; return false; }
// Make a cut-out copy of an upload with its paper background removed.
function keyedUpload(u) {
  const a = ART['up-' + u.id], c = document.createElement('canvas'); c.width = a.canvas.width; c.height = a.canvas.height;
  c.getContext('2d').drawImage(a.canvas, 0, 0); keyOut(c, true);
  return { id: Math.random().toString(36).slice(2, 9), name: (u.name || 'Image') + ' cut-out', src: c.toDataURL('image/webp', 0.86).startsWith('data:image/webp') ? c.toDataURL('image/webp', 0.86) : c.toDataURL('image/png') };
}

/* ---------- fonts ---------- */
const FONTS = {
  'serif-italic': { css: px => `italic 400 ${px}px "Cormorant Garamond", Georgia, serif`, label: 'Editorial Italic' },
  serif:          { css: px => `400 ${px}px "Cormorant Garamond", Georgia, serif`, label: 'Classic Serif' },
  modern:         { css: px => `400 ${px}px "Playfair Display", Georgia, serif`, label: 'Modern Serif' },
  caps:           { css: px => `400 ${px}px Cinzel, Georgia, serif`, label: 'Engraved Caps' },
  sans:           { css: px => `500 ${px}px Inter, system-ui, sans-serif`, label: 'Clean Sans' },
  script:         { css: px => `400 ${px}px "Pinyon Script", cursive`, label: 'Formal Script' },
  hand:           { css: px => `400 ${px}px Caveat, cursive`, label: 'Hand Script' },
  display:        { css: px => `400 ${px}px "DM Serif Display", Georgia, serif`, label: 'Display Serif' },
  didone:         { css: px => `italic 500 ${px}px "Bodoni Moda", Georgia, serif`, label: 'Didone Italic' },
  fraunces:       { css: px => `italic 400 ${px}px Fraunces, Georgia, serif`, label: 'Soft Italic' },
  italiana:       { css: px => `400 ${px}px Italiana, Georgia, serif`, label: 'Fine Caps' },
  vibes:          { css: px => `400 ${px}px "Great Vibes", cursive`, label: 'Flowing Script' },
  geo:            { css: px => `400 ${px}px "Josefin Sans", system-ui, sans-serif`, label: 'Geometric Sans' },
  marker:         { css: px => `400 ${px}px "Gochi Hand", cursive`, label: 'Hand Lettered' },
  youngserif:     { css: px => `400 ${px}px "Young Serif", Georgia, serif`, label: 'Folk Serif' },
  grapenuts:      { css: px => `400 ${px}px "Grape Nuts", cursive`, label: 'Market Hand' },
  // handwriting, added 15 Dec (testers asked for more hand fonts)
  inkhand:        { css: px => `400 ${px}px "Homemade Apple", cursive`, label: 'Ink Hand' },
  loveletter:     { css: px => `400 ${px}px "La Belle Aurore", cursive`, label: 'Love Letter' },
  signature:      { css: px => `400 ${px}px "Mrs Saint Delafield", cursive`, label: 'Signature' },
  pencil:         { css: px => `400 ${px}px "Reenie Beanie", cursive`, label: 'Pencil Note' },
  quicknote:      { css: px => `400 ${px}px "Nothing You Could Do", cursive`, label: 'Quick Note' },
  easyscript:     { css: px => `500 ${px}px "Dancing Script", cursive`, label: 'Easy Script' },
  monoline:       { css: px => `400 ${px}px Sacramento, cursive`, label: 'Monoline Script' },
  glory:          { css: px => `400 ${px}px "Give You Glory", cursive`, label: 'Ooh Butter! Hand' },
  poppins:        { css: px => `400 ${px}px Poppins, system-ui, sans-serif`, label: 'Round Sans' },
  'poppins-medium': { css: px => `500 ${px}px Poppins, system-ui, sans-serif`, label: 'Round Sans Medium' },
  'poppins-light': { css: px => `300 ${px}px Poppins, system-ui, sans-serif`, label: 'Round Sans Light' },
  feltpen:        { css: px => `400 ${px}px Kalam, cursive`, label: 'Felt Pen' },
};
async function loadFonts() {
  if (window.GF_READY) await window.GF_READY; // the stylesheet loads without blocking the page; its faces must be known first
  await Promise.all(Object.values(FONTS).map(f => document.fonts.load(f.css(40), 'Aa')));
  await document.fonts.ready;
}
const measureCtx = document.createElement('canvas').getContext('2d');

/* ---------- items ---------- */
const textOf = it => { const s = typeof calText === 'function' ? calText(it.text) : it.text; return it.upper ? s.toUpperCase() : s; };
// colours for single words, by position; a metallic or pressed finish covers the whole text, so it wins
const hasHues = it => !!it.hues && Object.keys(it.hues).length > 0 && (!it.finish || it.finish === 'none');
function textMetrics(it) {
  const mm = it.size * PT, lh = mm * (it.lh || 1.18);
  measureCtx.font = (FONTS[it.font] || FONTS.serif).css(mm * 10);
  if ('letterSpacing' in measureCtx) measureCtx.letterSpacing = `${it.ls * mm * 10}px`;
  const lines = textOf(it).split('\n');
  const w = Math.max(...lines.map(l => measureCtx.measureText(l).width)) / 10;
  return { lines, mm, lh, w: Math.max(w, mm * 0.6), h: lh * lines.length };
}
function itemBounds(it) {
  if (it.type === 'image') { const a = ART[it.key]?.aspect || 1; return { w: it.w, h: it.w / a * (it.stretch || 1) }; }
  if (it.type === 'stamp') return { w: it.w, h: it.w * 1.22 };
  if (it.type === 'postmark') return { w: it.w * 1.9, h: it.w };
  if (it.type === 'text') { const m = textMetrics(it); if (!it.curve) return { w: m.w, h: m.h }; const R = curveRadius(it, m), sag = R - Math.sqrt(Math.max(0, R * R - (m.w / 2) ** 2)); return { w: m.w * 0.98, h: m.h + Math.min(sag, m.w / 2) * 2 }; }
  if (it.kind === 'circle') return { w: it.w, h: it.w };
  if (it.type === 'calgrid') return { w: it.w, h: it.h };
  if (it.type === 'wordgrid') { const c = Math.min(it.w, it.h); return { w: c, h: c }; }
  return { w: Math.max(it.w, 1.5), h: Math.max(it.h, 1.5) };
}

function drawItem(ctx, it) {
  ctx.save();
  // a picture that hangs off one panel of a folded piece stops at the fold (until it is moved off that panel)
  const cl = it.clip; if (cl && it.x >= cl.x && it.x <= cl.x + cl.w && it.y >= cl.y && it.y <= cl.y + cl.h) { ctx.beginPath(); ctx.rect(cl.x, cl.y, cl.w, cl.h); ctx.clip(); }
  ctx.translate(it.x, it.y);
  if (it.rot) ctx.rotate(it.rot * Math.PI / 180);
  if (it.flip) ctx.scale(-1, 1);
  if (it.opacity != null && it.opacity < 1) ctx.globalAlpha = it.opacity;
  if (it.type === 'image') {
    const a = ART[it.key]; if (a?.painted && !a.loaded) ensureArt(it.key); else if (a?.drawAt) artNow(it.key, drawnPx(ctx, it.w, a));
    if (a) { const h = it.w / a.aspect * (it.stretch || 1); ctx.imageSmoothingQuality = 'high'; const src = it.finish ? finishedArt(it.key, it.finish, ctx.__bg) : a.canvas; withFinish(ctx, it, { w: it.w, h }, () => ctx.drawImage(src, -it.w / 2, -h / 2, it.w, h), true); }
  } else if (it.type === 'stamp') {
    drawStamp(ctx, it);
  } else if (it.type === 'postmark') {
    drawPostmark(ctx, it);
  } else if (it.type === 'calgrid') {
    drawCalGrid(ctx, it);
  } else if (it.type === 'wordgrid') {
    if (typeof drawWordGrid === 'function') drawWordGrid(ctx, it);
  } else if (it.type === 'text') {
    const m = textMetrics(it);
    ctx.font = (FONTS[it.font] || FONTS.serif).css(m.mm);
    if ('letterSpacing' in ctx) ctx.letterSpacing = `${it.ls * m.mm}px`;
    ctx.textBaseline = 'middle'; ctx.textAlign = it.align;
    withFinish(ctx, it, { w: m.w, h: m.h }, () => {
      if (it.curve) { drawCurved(ctx, it, m); return; }
      const ax = it.align === 'left' ? -m.w / 2 : it.align === 'right' ? m.w / 2 : 0;
      if (hasHues(it)) { // some words have a colour of their own: draw word by word
        let n = 0; ctx.textAlign = 'left';
        m.lines.forEach((l, i) => {
          const w = ctx.measureText(l).width; let x = it.align === 'left' ? ax : it.align === 'right' ? ax - w : ax - w / 2;
          for (const part of l.split(/(\s+)/)) { if (!part) continue; if (part.trim()) ctx.fillStyle = it.hues[n++] || it.color; ctx.fillText(part, x, -m.h / 2 + m.lh * (i + 0.5)); x += ctx.measureText(part).width; }
        });
        return;
      }
      m.lines.forEach((l, i) => ctx.fillText(l, ax, -m.h / 2 + m.lh * (i + 0.5)));
    });
  } else if (it.type === 'shape') {
    ctx.strokeStyle = ctx.fillStyle = it.finish && FOIL[it.finish] ? foilFill(ctx, it.finish, it.w, Math.max(it.h, 4)) : it.color; ctx.lineWidth = it.stroke || 0.3;
    if (it.dash) ctx.setLineDash([1.2, 0.9]);
    const w = it.w, h = it.h;
    if (it.kind === 'frame') {
      drawFrame(ctx, it);
    } else if (it.kind === 'rect') {
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(-w / 2, -h / 2, w, h, it.radius || 0); else ctx.rect(-w / 2, -h / 2, w, h);
      it.fill ? ctx.fill() : ctx.stroke();
    } else if (it.kind === 'circle') {
      ctx.beginPath(); ctx.arc(0, 0, w / 2, 0, Math.PI * 2); it.fill ? ctx.fill() : ctx.stroke();
    } else if (it.kind === 'line') {
      ctx.beginPath();
      if (w >= h) { ctx.moveTo(-w / 2, 0); ctx.lineTo(w / 2, 0); } else { ctx.moveTo(0, -h / 2); ctx.lineTo(0, h / 2); }
      ctx.stroke();
    } else if (it.kind === 'lines') {
      const n = it.n || 4, gap = n > 1 ? h / (n - 1) : 0;
      for (let i = 0; i < n; i++) { ctx.beginPath(); ctx.moveTo(-w / 2, -h / 2 + i * gap); ctx.lineTo(w / 2, -h / 2 + i * gap); ctx.stroke(); }
    } else if (it.kind === 'dots') {
      const n = Math.max(2, Math.round(w / 3));
      for (let i = 0; i < n; i++) { ctx.beginPath(); ctx.arc(-w / 2 + (i + 0.5) * w / n, 0, Math.min(0.7, h / 2), 0, 7); ctx.fill(); }
    }
  }
  ctx.restore();
}

/* ---------- frames, stamps, postmarks ---------- */
const FRAME_STYLES = { line: 'Single', double: 'Double', dashed: 'Dashed', dotted: 'Dotted', scallop: 'Scallop', deco: 'Deco corners', stamp: 'Stamp edge', ribbon: 'Ribbon' };
function drawFrame(ctx, it) {
  const w = it.w, h = it.h, st = it.style || 'line', lw = it.stroke || 0.35, r = it.radius || 0;
  ctx.setLineDash([]); ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const rr = (x, y, ww, hh, rad) => { ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x, y, ww, hh, Math.max(0, rad)); else ctx.rect(x, y, ww, hh); };
  if (st === 'line' || st === 'dashed' || st === 'dotted') {
    if (st === 'dashed') ctx.setLineDash([lw * 4, lw * 3]);
    if (st === 'dotted') { ctx.setLineDash([0.01, lw * 3.2]); ctx.lineWidth = lw * 2.2; }
    rr(-w / 2, -h / 2, w, h, r); ctx.stroke();
  } else if (st === 'double') {
    rr(-w / 2, -h / 2, w, h, r); ctx.stroke();
    const g = Math.max(1.2, lw * 4); ctx.lineWidth = lw * 0.6; rr(-w / 2 + g, -h / 2 + g, w - 2 * g, h - 2 * g, r - g); ctx.stroke();
  } else if (st === 'scallop') {
    const s = 5, P = Math.PI; ctx.beginPath();
    const run = (x0, y0, x1, y1, a0) => { const len = Math.hypot(x1 - x0, y1 - y0), n = Math.max(2, Math.round(len / s)), d = len / n, ux = (x1 - x0) / len, uy = (y1 - y0) / len; for (let k = 0; k < n; k++) ctx.arc(x0 + ux * (k + 0.5) * d, y0 + uy * (k + 0.5) * d, d / 2, a0 + P, a0); };
    run(-w / 2, -h / 2, w / 2, -h / 2, 0); run(w / 2, -h / 2, w / 2, h / 2, P / 2); run(w / 2, h / 2, -w / 2, h / 2, P); run(-w / 2, h / 2, -w / 2, -h / 2, 1.5 * P);
    ctx.closePath(); ctx.stroke();
  } else if (st === 'deco') {
    const c = Math.min(w, h) * 0.1, P = Math.PI; ctx.beginPath();
    ctx.moveTo(-w / 2 + c, -h / 2); ctx.lineTo(w / 2 - c, -h / 2); ctx.arc(w / 2, -h / 2, c, P, P / 2, true);
    ctx.lineTo(w / 2, h / 2 - c); ctx.arc(w / 2, h / 2, c, 1.5 * P, P, true);
    ctx.lineTo(-w / 2 + c, h / 2); ctx.arc(-w / 2, h / 2, c, 0, 1.5 * P, true);
    ctx.lineTo(-w / 2, -h / 2 + c); ctx.arc(-w / 2, -h / 2, c, P / 2, 0, true); ctx.stroke();
  } else if (st === 'stamp') {
    ctx.beginPath(); polyPath(ctx, stampPoly(w, h).map(([x, y]) => [x - w / 2, y - h / 2])); ctx.stroke();
  } else if (st === 'ribbon') {
    ctx.lineWidth = Math.max(lw, 1.6); ctx.globalAlpha *= 0.85; rr(-w / 2, -h / 2, w, h, r); ctx.stroke();
    ctx.globalAlpha /= 0.85; ctx.lineWidth = lw * 0.5; ctx.strokeStyle = '#fff'; ctx.setLineDash([0.9, 0.9]); rr(-w / 2, -h / 2, w, h, r); ctx.stroke();
  }
  ctx.setLineDash([]);
}
// A postage stamp: perforated white paper, a coloured panel with artwork, and a value.
function drawStamp(ctx, it) {
  const w = it.w, h = w * 1.22, b = w * 0.09;
  ctx.save(); ctx.shadowColor = 'rgba(40,30,10,.18)'; ctx.shadowBlur = 0.8; ctx.shadowOffsetY = 0.3;
  ctx.beginPath(); polyPath(ctx, stampPoly(w, h).map(([x, y]) => [x - w / 2, y - h / 2])); ctx.fillStyle = it.paper || '#fffaf0'; ctx.fill(); ctx.restore();
  const iw = w - 2 * b, ih = h - 2 * b;
  ctx.save(); ctx.beginPath(); ctx.rect(-iw / 2, -ih / 2, iw, ih); ctx.fillStyle = it.color || PAL.cornflower; ctx.fill(); ctx.clip();
  const a = ART[it.art]; if (a?.painted && !a.loaded) ensureArt(it.art); else if (a?.drawAt) artNow(it.art, drawnPx(ctx, w, a));
  if (a) { const aw = iw * 0.86, ah = aw / a.aspect, s = Math.min(1, ih * 0.78 / ah); ctx.drawImage(a.canvas, -aw * s / 2, -ah * s / 2 + ih * 0.05, aw * s, ah * s); }
  ctx.restore();
  ctx.strokeStyle = isDark(it.color || '#8DA7D4') ? 'rgba(255,250,240,.8)' : 'rgba(19,40,107,.7)'; ctx.lineWidth = w * 0.012; ctx.strokeRect(-iw / 2 + w * 0.03, -ih / 2 + w * 0.03, iw - w * 0.06, ih - w * 0.06);
  ctx.fillStyle = isDark(it.color || '#8DA7D4') ? '#fffaf0' : PAL.ink; ctx.textBaseline = 'top'; ctx.textAlign = 'left';
  ctx.font = `600 ${w * 0.11}px Inter, system-ui, sans-serif`; ctx.fillText(it.value || '1st', -iw / 2 + w * 0.07, -ih / 2 + w * 0.06);
  if (it.caption) { ctx.font = `italic 400 ${w * 0.1}px "Cormorant Garamond", Georgia, serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom'; ctx.fillText(it.caption, 0, ih / 2 - w * 0.05); }
}
// A round postmark with the town and date around the ring, plus cancel waves.
function drawPostmark(ctx, it) {
  const r = it.w / 2, lw = Math.max(0.25, r * 0.04);
  ctx.strokeStyle = ctx.fillStyle = it.color || PAL.ink; ctx.lineWidth = lw;
  ctx.beginPath(); ctx.arc(-r * 0.9, 0, r, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(-r * 0.9, 0, r * 0.7, 0, Math.PI * 2); ctx.stroke();
  const words = (it.text || 'LETTERSTAGE · WITH LOVE ·').toUpperCase(), n = words.length;
  ctx.font = `600 ${r * 0.2}px Inter, system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (let k = 0; k < n; k++) { const a = -Math.PI / 2 + (k / n) * Math.PI * 2; ctx.save(); ctx.translate(-r * 0.9 + Math.cos(a) * r * 0.85, Math.sin(a) * r * 0.85); ctx.rotate(a + Math.PI / 2); ctx.fillText(words[k], 0, 0); ctx.restore(); }
  ctx.font = `600 ${r * 0.24}px Inter, system-ui, sans-serif`; ctx.fillText(it.date || '14 JUN', -r * 0.9, 0);
  ctx.beginPath();
  for (let row = -2; row <= 2; row++) { const y = row * r * 0.28; ctx.moveTo(r * 0.2, y); for (let x = r * 0.2; x <= r * 1.9; x += r * 0.06) ctx.lineTo(x, y + Math.sin(x / r * 9) * r * 0.06); }
  ctx.stroke();
}

/* ---------- finishes: foil, letterpress, emboss ---------- */
const FINISHES = { none: 'Flat print', 'foil-gold': 'Gold foil', 'foil-rose': 'Rose gold foil', 'foil-silver': 'Silver foil', letterpress: 'Letterpress', emboss: 'Blind emboss' };
const FOIL = { 'foil-gold': ['#8A6418', '#E9C56A', '#FFF1B8', '#C79A3A', '#7A5512'], 'foil-rose': ['#8C4A3C', '#E3A08C', '#FFE0D4', '#C77D69', '#7E3F33'], 'foil-silver': ['#6E737C', '#C9CDD4', '#FFFFFF', '#A3A8B1', '#5E636B'] };
function foilFill(ctx, finish, w, h) {
  const g = ctx.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2), st = FOIL[finish];
  st.forEach((c, i) => g.addColorStop(i / (st.length - 1), c)); return g;
}
// Shadows are in device pixels, so scale them by the current zoom.
const pxPerMM = ctx => Math.hypot(ctx.getTransform().a, ctx.getTransform().b) || 1;
function withFinish(ctx, it, b, draw, isArt) {
  const f = it.finish && it.finish !== 'none' ? it.finish : null, k = pxPerMM(ctx);
  if (!isArt) ctx.fillStyle = f && FOIL[f] ? foilFill(ctx, f, b.w, b.h) : f === 'emboss' ? (ctx.__bg || '#fff') : it.color;
  if (!f) { draw(); return; }
  ctx.save();
  if (FOIL[f]) {
    // Safari prints a stray black copy of words that have a gradient and a shadow at once: shadow first in one colour, then the foil
    const foil = ctx.fillStyle; if (!isArt) ctx.fillStyle = FOIL[f][3];
    ctx.shadowColor = 'rgba(60,40,0,.35)'; ctx.shadowBlur = 0.25 * k; ctx.shadowOffsetY = 0.12 * k; draw();
    if (!isArt) { ctx.shadowColor = 'transparent'; ctx.shadowBlur = ctx.shadowOffsetY = 0; ctx.fillStyle = foil; draw(); }
  }
  else if (f === 'letterpress') { // ink pressed into soft paper: a light rim below, a soft shade above
    ctx.shadowColor = 'rgba(255,255,255,.75)'; ctx.shadowOffsetY = 0.16 * k; ctx.shadowBlur = 0.1 * k; draw();
    ctx.shadowColor = 'rgba(0,0,0,.22)'; ctx.shadowOffsetY = -0.08 * k; ctx.shadowBlur = 0.15 * k; draw();
  } else if (f === 'emboss') { // paper raised, no ink
    ctx.shadowColor = 'rgba(40,30,10,.38)'; ctx.shadowOffsetX = 0.14 * k; ctx.shadowOffsetY = 0.2 * k; ctx.shadowBlur = 0.28 * k; draw();
    ctx.shadowColor = 'rgba(255,255,255,.9)'; ctx.shadowOffsetX = -0.12 * k; ctx.shadowOffsetY = -0.12 * k; ctx.shadowBlur = 0.12 * k; draw();
  } else draw();
  ctx.restore();
}
// Artwork recoloured as foil (or as plain paper for emboss), cached per finish.
const _finArt = new Map();
function finishedArt(key, finish, bg) {
  const a = ART[key]; if (!a || finish === 'none' || finish === 'letterpress') return a?.canvas;
  const id = key + ':' + (a.at || '') + ':' + finish + ':' + (finish === 'emboss' ? bg : '');
  if (_finArt.has(id)) return _finArt.get(id);
  const c = document.createElement('canvas'); c.width = Math.min(800, a.canvas.width); c.height = Math.round(c.width / a.aspect);
  const x = c.getContext('2d'); x.drawImage(a.canvas, 0, 0, c.width, c.height);
  x.globalCompositeOperation = 'source-in';
  if (FOIL[finish]) { const g = x.createLinearGradient(0, 0, c.width, c.height); FOIL[finish].forEach((col, i) => g.addColorStop(i / 4, col)); x.fillStyle = g; }
  else x.fillStyle = bg || '#FFF8EC';
  x.fillRect(0, 0, c.width, c.height);
  if (a.at || !a.painted) _finArt.set(id, c); // a stand-in is redrawn once the real art is in
  return c;
}
// Words on an arc: curve -1…1 bends the line up (smile) or down (rainbow).
function curveRadius(it, m) { return Math.max(m.w / 2 + 0.1, m.w / (Math.abs(it.curve) * Math.PI * 1.15)); }
function drawCurved(ctx, it, m) {
  const R = curveRadius(it, m), up = it.curve > 0 ? -1 : 1, line = m.lines.join(' ');
  const ls = it.ls * m.mm, widths = [...line].map(ch => ctx.measureText(ch).width + ls), total = widths.reduce((a, b) => a + b, 0) - ls;
  let a = -total / 2 / R;
  ctx.save(); ctx.textAlign = 'center';
  if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
  const sag = R - Math.sqrt(Math.max(0, R * R - (total / 2) ** 2));
  let wn = -1;
  for (let i = 0; i < line.length; i++) {
    if (line[i].trim() && (!i || !line[i - 1].trim())) { wn++; if (hasHues(it)) ctx.fillStyle = it.hues[wn] || it.color; }
    const mid = a + widths[i] / 2 / R;
    ctx.save();
    // rainbow: circle centre below the words; smile: above
    ctx.translate(0, up < 0 ? R - sag / 2 : -R + sag / 2); ctx.rotate(up < 0 ? mid : -mid); ctx.translate(0, up < 0 ? -R : R);
    ctx.fillText(line[i], 0, 0); ctx.restore();
    a += widths[i] / R;
  }
  ctx.restore();
}

/* ---------- paper textures (shown on screen and in 3D; real paper brings its own when printed) ---------- */
const TEXTURES = { smooth: 'Smooth', cotton: 'Cotton', vellum: 'Vellum', laid: 'Laid', linen: 'Linen', recycled: 'Recycled', handmade: 'Handmade' };
const RENDER = { print: false };
const _texTiles = {};
function textureTile(key) {
  if (_texTiles[key]) return _texTiles[key];
  const N = 512, c = document.createElement('canvas'); c.width = c.height = N;
  const x = c.getContext('2d'), im = x.createImageData(N, N), d = im.data;
  let seed = 1234 + key.length * 97; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  // value noise helper
  const grid = (g) => { const v = []; for (let i = 0; i < (g + 1) * (g + 1); i++) v.push(rnd()); return (px, py) => { const fx = px / N * g, fy = py / N * g, ix = Math.floor(fx), iy = Math.floor(fy), tx = fx - ix, ty = fy - iy, i = (a, b) => v[(b % g) * (g + 1) + (a % g)]; const s = t => t * t * (3 - 2 * t); const a = i(ix, iy) + (i(ix + 1, iy) - i(ix, iy)) * s(tx), b = i(ix, iy + 1) + (i(ix + 1, iy + 1) - i(ix, iy + 1)) * s(tx); return a + (b - a) * s(ty); }; };
  const n1 = grid(8), n2 = grid(32), n3 = grid(128);
  for (let py = 0; py < N; py++) for (let px = 0; px < N; px++) {
    let v = 0;
    if (key === 'cotton') v = (n1(px, py) - .5) * .5 + (n2(px, py) - .5) * .7 + (n3(px, py) - .5) * .6;
    else if (key === 'vellum') v = (n3(px, py) - .5) * .35 + (n1(px, py) - .5) * .3;
    else if (key === 'laid') v = Math.sin(py / N * Math.PI * 2 * 64) * .35 + (Math.abs(((px / N * 6) % 1) - .5) < .012 ? -.6 : 0) + (n3(px, py) - .5) * .4;
    else if (key === 'linen') v = (Math.sin(px / N * Math.PI * 2 * 90 + n2(px, py) * 3) + Math.sin(py / N * Math.PI * 2 * 90 + n2(py, px) * 3)) * .25 + (n3(px, py) - .5) * .3;
    else if (key === 'recycled') { v = (n2(px, py) - .5) * .5 + (n3(px, py) - .5) * .5; if (rnd() < 0.0016) v -= 2.2; }
    else if (key === 'handmade') v = (n1(px, py) - .5) * 1.1 + (n2(px, py) - .5) * .8 + (n3(px, py) - .5) * .5;
    const i = (py * N + px) * 4, a = Math.min(255, Math.abs(v) * 110);
    if (v < 0) { d[i] = 70; d[i + 1] = 55; d[i + 2] = 30; } else { d[i] = 255; d[i + 1] = 255; d[i + 2] = 255; }
    d[i + 3] = a;
  }
  x.putImageData(im, 0, 0);
  return (_texTiles[key] = c);
}
function drawTexture(ctx, key, x, y, w, h) {
  if (!key || key === 'smooth' || RENDER.print) return;
  const tile = textureTile(key), pat = ctx.createPattern(tile, 'repeat'), mm = 46; // one tile covers 46 mm
  if (pat.setTransform) pat.setTransform(new DOMMatrix().scale(mm / tile.width));
  ctx.save(); ctx.globalAlpha = { vellum: 0.3, cotton: 0.28, laid: 0.4, linen: 0.4, recycled: 0.45, handmade: 0.42 }[key] ?? 0.4; ctx.fillStyle = pat; ctx.fillRect(x, y, w, h); ctx.restore();
}

/* ---------- backgrounds ---------- */
const PATTERNS = { none: 'Plain', stripes: 'Pinstripe', awning: 'Awning stripe', dots: 'Dots', gingham: 'Gingham', check: 'Tablecloth', waves: 'Waves', confetti: 'Brush dots', wash: 'Painted wash' };
function isDark(hex) {
  const n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  return (0.299 * r + 0.587 * g + 0.114 * b) < 140;
}
function drawPattern(ctx, pattern, bg, x, y, w, h, pc) {
  if (!pattern || pattern === 'none') return;
  const ink = isDark(bg) ? 'rgba(255,242,221,' : 'rgba(24,61,164,';
  ctx.save();
  if (pc && /^#[0-9a-f]{6}$/i.test(pc)) { // a chosen pattern colour
    const n = parseInt(pc.slice(1), 16), rgb = `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},`;
    if (pattern === 'awning') { ctx.fillStyle = rgb + '0.9)'; for (let sx = x; sx < x + w; sx += 16) ctx.fillRect(sx, y, 8, h); }
    else if (pattern === 'check') { ctx.fillStyle = rgb + '0.35)'; for (let sx = x; sx < x + w; sx += 12) ctx.fillRect(sx, y, 6, h); for (let sy = y; sy < y + h; sy += 12) ctx.fillRect(x, sy, w, 6); }
    else if (pattern === 'waves') { ctx.strokeStyle = rgb + '0.85)'; ctx.lineWidth = 1.6; ctx.lineCap = 'round'; for (let sy = y + 4; sy < y + h + 6; sy += 9) { ctx.beginPath(); for (let sx = x - 2; sx <= x + w + 2; sx += 1) ctx.lineTo(sx, sy + Math.sin(sx / 5) * 1.6); ctx.stroke(); } }
    else if (pattern === 'confetti') { let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; const cols = ['#F57579', '#F5B52F', '#183DA4', '#F29AB4', '#E0452B', '#8DA7D4']; for (let sy = y; sy < y + h; sy += 9) for (let sx = x + (r() * 6); sx < x + w; sx += 10) { ctx.save(); ctx.translate(sx + r() * 4, sy + r() * 4); ctx.rotate(r() * 1.2 - 0.6); ctx.fillStyle = (pc && r() < 0.35) ? pc : cols[Math.floor(r() * cols.length)]; ctx.globalAlpha = 0.85; ctx.beginPath(); ctx.ellipse(0, 0, 2.6, 1.6, 0, 0, 7); ctx.fill(); ctx.restore(); } }
    else if (pattern === 'stripes') { ctx.fillStyle = rgb + '0.55)'; for (let sx = x; sx < x + w; sx += 7) ctx.fillRect(sx, y, 2.2, h); }
    else if (pattern === 'dots') { ctx.fillStyle = rgb + '0.75)'; let row = 0; for (let sy = y + 2; sy < y + h; sy += 5.5, row++) for (let sx = x + (row % 2 ? 2.75 : 0); sx < x + w; sx += 5.5) { ctx.beginPath(); ctx.arc(sx, sy, 0.7, 0, 7); ctx.fill(); } }
    else if (pattern === 'gingham') { ctx.fillStyle = rgb + '0.22)'; for (let sx = x; sx < x + w; sx += 8) ctx.fillRect(sx, y, 4, h); for (let sy = y; sy < y + h; sy += 8) ctx.fillRect(x, sy, w, 4); }
    else pc = null;
    if (pc) { ctx.restore(); return; }
  }
  if (pattern === 'awning') { ctx.fillStyle = isDark(bg) ? 'rgba(255,242,221,.85)' : 'rgba(245,181,47,.85)'; for (let sx = x; sx < x + w; sx += 16) ctx.fillRect(sx, y, 8, h); }
  else if (pattern === 'check') { ctx.fillStyle = 'rgba(224,69,43,.32)'; for (let sx = x; sx < x + w; sx += 12) ctx.fillRect(sx, y, 6, h); for (let sy = y; sy < y + h; sy += 12) ctx.fillRect(x, sy, w, 6); }
  else if (pattern === 'waves') { ctx.strokeStyle = isDark(bg) ? 'rgba(255,242,221,.8)' : 'rgba(24,61,164,.75)'; ctx.lineWidth = 1.6; ctx.lineCap = 'round'; for (let sy = y + 4; sy < y + h + 6; sy += 9) { ctx.beginPath(); for (let sx = x - 2; sx <= x + w + 2; sx += 1) ctx.lineTo(sx, sy + Math.sin(sx / 5) * 1.6); ctx.stroke(); } }
  else if (pattern === 'confetti') { let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; const cols = ['#F57579', '#F5B52F', '#183DA4', '#F29AB4', '#E0452B', '#8DA7D4']; for (let sy = y; sy < y + h; sy += 9) for (let sx = x + (r() * 6); sx < x + w; sx += 10) { ctx.save(); ctx.translate(sx + r() * 4, sy + r() * 4); ctx.rotate(r() * 1.2 - 0.6); ctx.fillStyle = cols[Math.floor(r() * cols.length)]; ctx.globalAlpha = 0.85; ctx.beginPath(); ctx.ellipse(0, 0, 2.6, 1.6, 0, 0, 7); ctx.fill(); ctx.restore(); } }
  else if (pattern === 'stripes') { ctx.fillStyle = ink + '0.16)'; for (let sx = x; sx < x + w; sx += 7) ctx.fillRect(sx, y, 2.2, h); }
  else if (pattern === 'dots') {
    ctx.fillStyle = isDark(bg) ? 'rgba(255,242,221,.55)' : 'rgba(245,117,121,.55)';
    let row = 0;
    for (let sy = y + 2; sy < y + h; sy += 5.5, row++) for (let sx = x + (row % 2 ? 2.75 : 0); sx < x + w; sx += 5.5) { ctx.beginPath(); ctx.arc(sx, sy, 0.7, 0, 7); ctx.fill(); }
  } else if (pattern === 'gingham') {
    ctx.fillStyle = ink + '0.09)';
    for (let sx = x; sx < x + w; sx += 8) ctx.fillRect(sx, y, 4, h);
    for (let sy = y; sy < y + h; sy += 8) ctx.fillRect(x, sy, w, 4);
  } else if (pattern === 'wash') {
    for (const [fx, fy, c] of [[0.15, 0.2, PAL.sunlight], [0.8, 0.3, PAL.blush], [0.4, 0.85, PAL.cornflower], [0.9, 0.9, PAL.sunlight]]) {
      const g = ctx.createRadialGradient(x + w * fx, y + h * fy, 0, x + w * fx, y + h * fy, Math.max(w, h) * 0.45);
      g.addColorStop(0, c + 'aa'); g.addColorStop(1, c + '00'); ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
    }
  }
  ctx.restore();
}

/* ---------- side rendering ---------- */
function renderSide(canvas, f, design, side, s) {
  const g = geom(f);
  const cw = Math.round((g.W + 2 * BLEED) * s), ch = Math.round((g.H + 2 * BLEED) * s);
  if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
  const ctx = canvas.getContext('2d'), sd = design[side];
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cw, ch);
  ctx.setTransform(s, 0, 0, s, BLEED * s, BLEED * s);
  paintSide(ctx, design, side, -BLEED, -BLEED, g.W + 2 * BLEED, g.H + 2 * BLEED);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  return canvas;
}

// Paper, pattern, texture, then everything on the side (shared by the editor and every export).
function paintSide(ctx, design, side, x, y, w, h) {
  const sd = design[side];
  ctx.fillStyle = sd.bg; ctx.fillRect(x, y, w, h);
  drawPattern(ctx, sd.pattern, sd.bg, x, y, w, h, sd.pc);
  drawTexture(ctx, design.texture, x, y, w, h);
  ctx.__bg = sd.bg;
  CAL_NOW = design.cal ? { cal: design.cal, i: RENDER.month ?? design.cal.cur ?? 0 } : null;
  for (const it of sd.items) if (onThisMonth(it) && !it.hidden) drawItem(ctx, it);
}
function polyPath(ctx, pts) {
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
}
// Union of all panels (each its own sub-path, same winding → nonzero union).
function shapePath(ctx, f, side) {
  ctx.beginPath();
  for (let k = 0; k < f.panels.length; k++) polyPath(ctx, sidePanelPoly(f, side, k));
}
function holePath(ctx, h) {
  if (h.type === 'circle') { ctx.moveTo(h.x + h.r, h.y); ctx.arc(h.x, h.y, h.r, 0, Math.PI * 2); }
  else if (ctx.roundRect) ctx.roundRect(h.x - h.w / 2, h.y - h.h / 2, h.w, h.h, h.h / 2);
  else ctx.rect(h.x - h.w / 2, h.y - h.h / 2, h.w, h.h);
}
function cutPath(ctx, f, side) {
  ctx.beginPath();
  for (const [a, b] of cutSegments(f, side)) { ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); }
  for (const h of sideHoles(f, side)) holePath(ctx, h);
}

// Small flat thumbnail of one side, clipped to the cut shape (for dashboards and pickers).
function thumbnail(f, design, side = 'outside', px = 220, withShadow = true) {
  const g = geom(f), s = px / Math.max(g.W, g.H), pad = withShadow ? 8 : 0;
  const art = renderSide(document.createElement('canvas'), f, design, side, Math.max(1, s * 1.5));
  const c = document.createElement('canvas');
  c.width = Math.round(g.W * s + pad * 2); c.height = Math.round(g.H * s + pad * 2);
  const ctx = c.getContext('2d');
  ctx.translate(pad, pad); ctx.scale(s, s);
  if (withShadow) { ctx.save(); ctx.shadowColor = 'rgba(30,25,10,.22)'; ctx.shadowBlur = 6; ctx.shadowOffsetY = 2; shapePath(ctx, f, side); ctx.fillStyle = '#fff'; ctx.fill(); ctx.restore(); }
  ctx.save(); shapePath(ctx, f, side); ctx.clip();
  ctx.drawImage(art, -BLEED, -BLEED, g.W + 2 * BLEED, g.H + 2 * BLEED);
  ctx.globalCompositeOperation = 'destination-out';
  ctx.beginPath(); for (const h of sideHoles(f, side)) holePath(ctx, h); ctx.fill();
  ctx.restore();
  return c;
}
