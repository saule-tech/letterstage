/* Letterstage Studio — photographic previews on format and set tiles.
   The flat artwork always shows first. Pointing at a tile (or tapping its small photo button,
   or pressing Enter/Space on that button) crossfades to a photo of the finished piece.
   On a phone, picking a format also shows its photo, until it is unpicked.
   Once a piece is in a project, the camera button in the editor's top bar opens its photo.
   Only the picture and the tile's outline change: the name, size and pick circle stay put,
   and looking at a photo never picks the format.
   A format with no photo yet, or a photo that fails to load, simply keeps its flat artwork. */

// Approved photos, one per format (or "set:<id>" for a ready-made set). WebP or AVIF, 60–150 KB,
// about 600 × 480 px, sitting in photos/previews/. A photo goes live by listing it here.
const PREVIEW_PHOTOS = {
  jarbonnet: 'photos/previews/jarbonnet.webp',
  jarlabel: 'photos/previews/jarlabel.webp',
  bagtopper: 'photos/previews/bagtopper.webp',
  fudgeband: 'photos/previews/fudgeband.webp',
  ingredients: 'photos/previews/ingredients.webp',
};

const Preview = (() => {
  const WAIT = 100, still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Stand-in photos let the interaction be tried before the real photos exist (?photos=standin).
  // They are labelled on the image itself and never ship as product photos.
  let standinOn = null; // set by setStandin(); otherwise read from the address or this browser's storage
  const standin = () => { if (standinOn !== null) return standinOn; if (/[?&]photos=standin\b/.test(location.search)) return true; try { return localStorage.getItem('ls-photo-standin') === '1'; } catch { return false; } };
  // Phones have no hover, so there a picked format shows its photo. The last pointer used decides;
  // before any tap or click, a device that can't hover counts as touch.
  let lastPointer = null;
  addEventListener('pointerdown', e => { lastPointer = e.pointerType; }, { capture: true, passive: true });
  const touchy = () => lastPointer ? lastPointer === 'touch' : matchMedia('(hover: none)').matches;
  const cache = new Map(); // src → Promise<url|null>
  const load = src => {
    if (typeof src === 'function') { try { src = src(); } catch (e) { return Promise.resolve(null); } }
    if (!cache.has(src)) cache.set(src, new Promise(res => { const im = new Image(); im.decoding = 'async'; im.onload = () => (im.decode ? im.decode().catch(() => {}) : Promise.resolve()).then(() => res(src)); im.onerror = () => res(null); im.src = src; }));
    return cache.get(src);
  };
  const sourceFor = (key, opts) => PREVIEW_PHOTOS[key] || ('flat' in opts ? (standin() ? () => standinPhoto(key, opts.flat) : () => Scenes.picture(key, opts.flat)) : null);

  // A stand-in: the flat artwork laid on warm ivory linen in soft light, marked "stand-in".
  const standins = new Map();
  function standinPhoto(key, flat) {
    if (standins.has(key)) return standins.get(key);
    const w = 600, h = 480, c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d');
    const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#FBF5EA'); g.addColorStop(1, '#EFE4D2'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.globalAlpha = 0.05; x.strokeStyle = '#6b5a3a';
    for (let i = 0; i < h; i += 3) { x.beginPath(); x.moveTo(0, i + Math.sin(i) * 0.6); x.lineTo(w, i); x.stroke(); }
    for (let i = 0; i < w; i += 4) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + Math.cos(i), h); x.stroke(); }
    x.globalAlpha = 1;
    const k = Math.min((w * 0.62) / flat.width, (h * 0.62) / flat.height);
    x.save(); x.translate(w * 0.5, h * 0.52); x.rotate(-0.05);
    x.shadowColor = 'rgba(70,50,20,.28)'; x.shadowBlur = 26; x.shadowOffsetX = 10; x.shadowOffsetY = 14;
    x.drawImage(flat, -flat.width * k / 2, -flat.height * k / 2, flat.width * k, flat.height * k); x.restore();
    const lg = x.createRadialGradient(w * 0.2, h * 0.1, 10, w * 0.2, h * 0.1, w); lg.addColorStop(0, 'rgba(255,248,225,.35)'); lg.addColorStop(1, 'rgba(255,248,225,0)'); x.fillStyle = lg; x.fillRect(0, 0, w, h);
    x.font = '600 15px Inter, system-ui, sans-serif'; x.fillStyle = 'rgba(24,61,164,.85)'; x.fillText('STAND-IN · NOT THE FINAL PHOTO', 18, h - 18);
    const url = c.toDataURL('image/webp', 0.8); standins.set(key, url); return url;
  }

  // Load photos for tiles that are on screen or about to be, so the crossfade never waits.
  const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { io.unobserve(e.target); e.target.__preload?.(); } }), { rootMargin: '300px 0px' }) : null;

  /* tile: the tile's outer element. media: the element that holds the flat artwork (its box is where the photo goes).
     key: format id or "set:<id>". name: for the button's accessible name. flat: optional canvas for a stand-in. */
  function attach(tile, media, opts) {
    const { key, name } = opts, src = sourceFor(key, opts);
    if (!src) return tile;
    tile.classList.add('has-photo');
    media.classList.add('pv-media');
    const photo = document.createElement('img');
    photo.className = 'pv-photo'; photo.alt = ''; photo.decoding = 'async'; photo.draggable = false; photo.setAttribute('aria-hidden', 'true');
    media.append(photo);
    let ready = false, failed = false, timer = 0, pinned = false, pickShown = false;
    // touch and keyboard: the small photo button shows the photo, and again returns to the artwork
    const btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'pv-btn'; btn.setAttribute('aria-pressed', 'false');
    btn.setAttribute('aria-label', `See the ${name.toLowerCase()} in use`); btn.title = 'See it in use';
    btn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8.5A2.5 2.5 0 0 1 6.5 6h1.7l1.2-1.8h5.2L15.8 6h1.7A2.5 2.5 0 0 1 20 8.5v8A2.5 2.5 0 0 1 17.5 19h-11A2.5 2.5 0 0 1 4 16.5z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><circle cx="12" cy="12.3" r="3.3" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>';
    const preload = () => load(src).then(ok => { if (ok) { photo.src = ok; ready = true; if (tile.classList.contains('pv-want')) tile.classList.add('pv-on'); } else { failed = true; tile.classList.remove('has-photo'); btn.hidden = true; } });
    tile.__preload = preload;
    if (typeof src === 'function') { /* drawn when asked for */ } else if (io) io.observe(tile); else preload();
    const show = on => {
      tile.classList.toggle('pv-want', on);
      tile.classList.toggle('pv-on', on && ready && !failed);
      btn.setAttribute('aria-pressed', String(on));
      btn.title = on ? 'Show the artwork' : 'See it in use';
    };
    // pointer (mouse or pen): wait 100 ms so passing over the grid doesn't flicker, then crossfade
    tile.addEventListener('pointerenter', e => { if (e.pointerType === 'touch' || pinned) return; clearTimeout(timer); preload(); timer = setTimeout(() => show(true), still() ? 0 : WAIT); });
    tile.addEventListener('pointerleave', e => { if (e.pointerType === 'touch' || pinned) return; clearTimeout(timer); show(false); });
    btn.addEventListener('click', e => { e.stopPropagation(); clearTimeout(timer); preload(); pinned = btn.getAttribute('aria-pressed') !== 'true'; pickShown = false; show(pinned); });
    // picking on a phone: show the photo while the format is picked, the artwork again when it's unpicked
    tile.__pvPicked = on => {
      if (on && touchy()) { clearTimeout(timer); preload(); pinned = pickShown = true; show(true); }
      else if (!on && pickShown) { pinned = pickShown = false; show(false); }
    };
    if (opts.picked && touchy()) tile.__pvPicked(true);
    tile.append(btn);
    return tile;
  }
  // the format was picked or unpicked (a tile without a photo ignores this)
  const picked = (tile, on) => tile.__pvPicked?.(on);

  // After a piece is added: the editor's photo button opens the photo full size, over the page.
  const has = (key, opts = {}) => !!sourceFor(key, opts);
  function open(opts) {
    const src = sourceFor(opts.key, opts); if (!src) return;
    const back = document.activeElement;
    const sheet = document.createElement('div');
    sheet.className = 'pv-sheet'; sheet.setAttribute('role', 'dialog'); sheet.setAttribute('aria-modal', 'true'); sheet.setAttribute('aria-label', `${opts.name} in use`);
    const fig = document.createElement('figure');
    const img = document.createElement('img'); img.alt = `${opts.name} in use`;
    const cap = document.createElement('figcaption'); cap.textContent = opts.name + (PREVIEW_PHOTOS[opts.key] ? '' : ' · your design on an illustration, not a photo');
    const x = document.createElement('button'); x.type = 'button'; x.className = 'pv-close'; x.textContent = 'Close';
    fig.append(img, cap); sheet.append(fig, x); document.body.append(sheet);
    const close = () => { sheet.remove(); removeEventListener('keydown', key, true); back?.focus?.(); };
    const key = e => { if (e.key === 'Escape') { e.preventDefault(); close(); } else if (e.key === 'Tab') { e.preventDefault(); x.focus(); } };
    addEventListener('keydown', key, true);
    sheet.addEventListener('click', e => { if (e.target === sheet || e.target === x) close(); });
    x.focus();
    load(src).then(ok => { if (ok) img.src = ok; else { cap.textContent = 'This picture could not load.'; img.remove(); } });
    return sheet;
  }
  const setStandin = on => { standinOn = !!on; };
  return { attach, picked, has, open, setStandin, photos: PREVIEW_PHOTOS, hasPhoto: key => !!PREVIEW_PHOTOS[key] };
})();
