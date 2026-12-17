/* Letterstage mail club: decorate the club's envelope with stickers, then share or save it.

   Picture stickers are die-cut versions of Letterstage drawings (stickers/*.webp). The word stickers
   (you've got mail, the wax seal, xo) are drawn here once the page's fonts have loaded.
   Nothing is sent anywhere: the finished picture is made in the browser and handed to the phone's
   share sheet (Instagram stories, Messages…), or saved as a file where sharing files isn't possible. */
(() => {
  const section = document.getElementById('stickers');
  if (!section || !window.HTMLCanvasElement) return;
  const board = document.getElementById('sticker-board'), tray = document.getElementById('sticker-tray');
  const tools = section.querySelector('.tools'), out = document.getElementById('sticker-out');
  const track = (name, data) => { try { window.umami?.track(name, data); } catch { } };
  const MAX = 14;

  // name, picture, starting width as a share of the envelope's width
  const PICS = [
    ['poppy', 'Yellow poppy', .2], ['seal', 'Wax seal', .15], ['mail', "You've got mail", .32], ['swallows', 'Swallows with a ribbon', .3],
    ['cherries', 'Cherries', .16], ['butterfly', 'Butterfly', .17], ['xo', 'xo', .15], ['bird', 'Bird with poppies', .2],
    ['hearts', 'Hearts', .18], ['strawberry', 'Strawberry', .12], ['lemons', 'Lemons', .14], ['daisy', 'Daisy', .16], ['bundle', 'Bundle of letters', .18],
  ];
  const src = {};
  PICS.forEach(([k]) => { src[k] = `stickers/${k}.webp`; });

  // word stickers, drawn on a canvas with a white die-cut edge
  const draw = kind => {
    const c = document.createElement('canvas'), x = c.getContext('2d'), B = 14, serif = '"Cormorant Garamond", Georgia, serif';
    const edge = (path, fill) => { x.lineJoin = 'round'; x.strokeStyle = '#fff'; x.lineWidth = B * 2; path(); x.stroke(); x.fillStyle = fill; path(); x.fill(); };
    const round = (l, t, w, h, r) => () => { x.beginPath(); x.moveTo(l + r, t); x.arcTo(l + w, t, l + w, t + h, r); x.arcTo(l + w, t + h, l, t + h, r); x.arcTo(l, t + h, l, t, r); x.arcTo(l, t, l + w, t, r); x.closePath(); };
    x.textAlign = 'center'; x.textBaseline = 'middle';
    if (kind === 'mail') {
      c.width = 420; c.height = 150; x.textAlign = 'center'; x.textBaseline = 'middle';
      edge(round(B, B, 420 - 2 * B, 150 - 2 * B, 61), '#183DA4');
      x.fillStyle = '#FFF2DD'; x.font = `italic 500 60px ${serif}`; x.fillText("you've got mail", 210, 76);
    } else if (kind === 'seal') {
      c.width = c.height = 220; x.textAlign = 'center'; x.textBaseline = 'middle';
      edge(() => { x.beginPath(); for (let i = 0; i <= 72; i++) { const a = i / 72 * Math.PI * 2, r = 82 + Math.sin(i * 1.7) * 5 + Math.cos(i * 3.1) * 3; x.lineTo(110 + Math.cos(a) * r, 110 + Math.sin(a) * r); } x.closePath(); }, '#D9545B');
      x.strokeStyle = 'rgba(255,242,221,.55)'; x.lineWidth = 3; x.beginPath(); x.arc(110, 110, 56, 0, Math.PI * 2); x.stroke();
      x.fillStyle = '#FFF2DD'; x.font = `italic 500 88px ${serif}`; x.fillText('L', 110, 114);
    } else if (kind === 'xo') {
      c.width = 230; c.height = 180; x.textAlign = 'center'; x.textBaseline = 'middle';
      edge(() => { x.beginPath(); x.ellipse(115, 90, 100, 75, 0, 0, Math.PI * 2); }, '#FBE2A0');
      x.fillStyle = '#D9545B'; x.font = `italic 500 100px ${serif}`; x.fillText('xo', 115, 82);
    }
    return c.toDataURL('image/png');
  };

  const load = s => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = s; });

  let placed = [], on = null, added = false;
  const place = p => { p.el.style.left = p.x * 100 + '%'; p.el.style.top = p.y * 100 + '%'; p.el.style.width = p.w * 100 + '%'; p.el.style.setProperty('--r', p.r + 'deg'); };
  const choose = p => {
    on = p; placed.forEach(q => q.el.classList.toggle('on', q === p));
    tools.querySelectorAll('[data-do]:not([data-do=clear])').forEach(b => { b.disabled = !p; });
  };
  const label = k => (PICS.find(([n]) => n === k) || [, 'Sticker'])[1];

  function add(k, at) {
    if (placed.length >= MAX) return;
    const el = document.createElement('button');
    el.type = 'button'; el.className = 'stk new';
    el.setAttribute('aria-label', `${label(k)} sticker. Arrow keys move it, plus and minus change its size, R turns it, Delete peels it off.`);
    el.innerHTML = `<img alt="" src="${src[k]}">`;
    const w = (PICS.find(([n]) => n === k) || [, , .18])[2];
    const p = { k, el, x: at ? at[0] : .2 + Math.random() * .6, y: at ? at[1] : .22 + Math.random() * .56, w, r: Math.round(Math.random() * 30 - 15) };
    placed.push(p); place(p); board.appendChild(el); drag(p); choose(p);
    if (!at && !added) { added = true; track('mailclub_sticker_added', { sticker: k }); }
    return p;
  }
  function drag(p) {
    let sx = null, ox, oy;
    p.el.addEventListener('pointerdown', e => { e.preventDefault(); p.el.setPointerCapture(e.pointerId); sx = e.clientX; oy = e.clientY; ox = p.x; p.oy = p.y; board.appendChild(p.el); p.el.focus({ preventScroll: true }); });
    p.el.addEventListener('pointermove', e => {
      if (sx === null) return; const b = board.getBoundingClientRect();
      p.x = Math.min(1, Math.max(0, ox + (e.clientX - sx) / b.width)); p.y = Math.min(1, Math.max(0, p.oy + (e.clientY - oy) / b.height)); place(p);
    });
    const end = () => { if (sx === null) return; sx = null; choose(p); };
    p.el.addEventListener('pointerup', end); p.el.addEventListener('pointercancel', end);
    p.el.addEventListener('focus', () => choose(p));
    p.el.addEventListener('keydown', e => {
      const step = e.shiftKey ? .05 : .015, moves = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
      if (moves[e.key]) { p.x = Math.min(1, Math.max(0, p.x + moves[e.key][0])); p.y = Math.min(1, Math.max(0, p.y + moves[e.key][1])); place(p); e.preventDefault(); }
      else if (e.key === '+' || e.key === '=') act('bigger');
      else if (e.key === '-') act('smaller');
      else if (e.key === 'r' || e.key === 'R') act('turn');
      else if (e.key === 'Delete' || e.key === 'Backspace') { act('peel'); e.preventDefault(); }
    });
  }
  function act(what) {
    if (what === 'clear') { placed.forEach(p => p.el.remove()); placed = []; choose(null); out.hidden = true; return; }
    if (!on) return;
    if (what === 'bigger') on.w = Math.min(.6, on.w * 1.18);
    if (what === 'smaller') on.w = Math.max(.07, on.w / 1.18);
    if (what === 'turn') on.r = (on.r + 15) % 360;
    if (what === 'peel') { on.el.remove(); placed = placed.filter(q => q !== on); choose(null); return; }
    place(on);
  }
  tools.addEventListener('click', e => { const b = e.target.closest('[data-do]'); if (b) act(b.dataset.do); });
  tray.addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (b) add(b.dataset.k); });
  board.addEventListener('pointerdown', e => { if (e.target === board || e.target.classList.contains('env')) choose(null); });

  // the finished picture: 1080 × 1350, the envelope on paper with the page's address under it
  async function picture() {
    const env = await load('img/issue/envelope.webp'); if (!env) return null;
    const W = 1080, H = 1350, ew = 940, eh = Math.round(ew * env.height / env.width), ex = (W - ew) / 2, ey = (H - eh) / 2 - 40;
    const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
    x.fillStyle = '#FFF2DD'; x.fillRect(0, 0, W, H);
    x.fillStyle = 'rgba(120,90,60,.07)'; for (let i = 7; i < W; i += 14) for (let j = 7; j < H; j += 14) { x.beginPath(); x.arc(i, j, 1.6, 0, 7); x.fill(); }
    x.fillStyle = '#183DA4'; x.textAlign = 'center'; x.font = 'italic 500 64px "Cormorant Garamond", Georgia, serif'; x.fillText('My mail club envelope', W / 2, 170);
    x.save(); x.shadowColor = 'rgba(60,40,20,.28)'; x.shadowBlur = 36; x.shadowOffsetY = 16; x.drawImage(env, ex, ey, ew, eh); x.restore();
    for (const p of placed) {
      const im = await load(src[p.k]); if (!im) continue; const w = p.w * ew, h = w * im.height / im.width;
      x.save(); x.translate(ex + p.x * ew, ey + p.y * eh); x.rotate(p.r * Math.PI / 180); x.shadowColor = 'rgba(60,40,20,.25)'; x.shadowBlur = 12; x.shadowOffsetY = 5;
      x.drawImage(im, -w / 2, -h / 2, w, h); x.restore();
    }
    x.font = '500 30px Inter, system-ui, sans-serif'; x.fillStyle = 'rgba(24,61,164,.75)'; x.fillText('Start your own mail club · letterstage.com/mail-club', W / 2, H - 90);
    return c;
  }
  document.getElementById('sticker-save').addEventListener('click', async e => {
    const btn = e.currentTarget; btn.disabled = true;
    try {
      const c = await picture(); if (!c) return;
      const url = c.toDataURL('image/jpeg', .9); document.getElementById('sticker-img').src = url; out.hidden = false;
      const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', .9));
      const file = blob && new File([blob], 'my-mail-club-envelope.jpg', { type: 'image/jpeg' });
      track('mailclub_sticker_shared', { stickers: placed.length });
      if (file && navigator.canShare?.({ files: [file] })) {
        try { await navigator.share({ files: [file], title: 'My mail club envelope', text: 'Start your own mail club: letterstage.com/mail-club' }); return; } catch { }
      } else if (file) {
        const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = file.name; document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 4000);
        document.getElementById('sticker-note').textContent = 'Saved to your downloads. You can also press and hold the picture to save it.';
      }
      out.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'nearest' });
    } finally { btn.disabled = false; }
  });

  async function start() {
    try { await Promise.all([document.fonts.load('italic 500 60px "Cormorant Garamond"'), document.fonts.load('500 30px Inter')]); } catch { }
    ['mail', 'seal', 'xo'].forEach(k => { src[k] = draw(k); });
    tray.innerHTML = PICS.map(([k, name]) => `<button type="button" data-k="${k}" aria-label="Add the ${name} sticker"><img alt="" src="${src[k]}"></button>`).join('');
    section.hidden = false;
    // two to start with, so it's plain the envelope can be decorated
    add('poppy', [.17, .3]); add('seal', [.6, .86]);
    placed.forEach(p => p.el.classList.remove('new')); choose(null);
  }
  start();
})();
