/* Letterstage vision board (New Year 2027).
   A word for the year and up to eight wishes. Each wish is a stamp-edged card held by one of the studio's
   paper characters (js/quirky.js), picked from the words. Two layouts (pinboard, collector's sheet), four papers.
   One drawing function makes the board (A4 portrait), the phone lock screen and the laptop background.
   Nothing leaves the device: the board is kept in localStorage, and pictures are made on a canvas. */
(() => {
  const $ = id => document.getElementById(id);
  const track = (n, d) => { try { window.umami?.track(n, d); } catch (e) {} };
  const now = new Date();
  const YEAR = String(now.getMonth() >= 9 ? now.getFullYear() + 1 : now.getFullYear());

  const PAPERS = [
    { id: 'cream', name: 'Cream', bg: '#FFF2DD', ink: '#183DA4', soft: 'rgba(24,61,164,.62)', dot: '#F57579', label: '#FFFFFF' },
    { id: 'cobalt', name: 'Cobalt', bg: '#183DA4', ink: '#FFF2DD', soft: 'rgba(255,242,221,.7)', dot: '#F5B52F', label: '#FFF6E4', labelInk: '#183DA4' },
    { id: 'butter', name: 'Butter', bg: '#F9DC8B', ink: '#183DA4', soft: 'rgba(24,61,164,.62)', dot: '#E2543A', label: '#FFF6E4' },
    { id: 'blush', name: 'Blush', bg: '#FAD3C8', ink: '#183DA4', soft: 'rgba(24,61,164,.62)', dot: '#2443A8', label: '#FFF6E4' },
  ];
  const CARD_FILLS = ['#A9BCEB', '#F9DC8B', '#B9DCC8', '#FAD3C8', '#C9B6EC', '#FFF6E4', '#F4A6A0', '#E4ECFA'];
  const TAPES = ['rgba(245,117,121,.72)', 'rgba(169,188,235,.8)', 'rgba(239,165,47,.72)', 'rgba(185,220,200,.85)'];

  // which character holds which wish: the first rule whose words appear wins
  const RULES = [
    ['q-whale', 'sea ocean swim beach surf island coast lake'],
    ['q-balloon', 'travel trip see visit fly world abroad adventure explore holiday journey japan italy portugal paris'],
    ['q-rocket', 'launch business start build career job shop studio promotion side project ship'],
    ['q-frog', 'dance music sing piano guitar band choir'],
    ['q-mouse', 'read book books novel library study learn course'],
    ['q-octopus', 'write letter letters post pen pal journal blog poem story stories'],
    ['q-hare', 'run 5k 10k marathon fit move exercise walk walks hike gym strong stronger yoga cycle bike'],
    ['q-moon', 'sleep rest early night nights slow calm meditate breathe quiet peace phone-free'],
    ['q-cake', 'bake bread cake cook cooking recipe kitchen dinner supper'],
    ['q-teacup', 'tea coffee morning mornings breakfast slow mornings'],
    ['q-tulips', 'garden grow plant plants flowers allotment seeds tomatoes'],
    ['q-checkheart', 'love friends friend kind kindness date partner heart gratitude thank'],
    ['q-bear', 'family home cosy cozy nest kids children parents gran grandma grandad mum dad'],
    ['q-postbox', 'save saving money budget debt fund invest'],
    ['q-matisse', 'art paint draw create make craft sew knit design photo photos'],
    ['q-icecream', 'fun play joy laugh silly games'],
    ['q-partyhat', 'party celebrate birthday wedding'],
    ['q-tiger', 'brave bold courage confidence speak say no'],
    ['q-sun', 'sun outside outdoors light happy summer'],
    ['q-dog', 'dog puppy pet'], ['q-cat', 'cat kitten'], ['q-horse', 'horse ride riding'],
    ['q-snail', 'patience patient steady little by little'],
  ];
  const FALLBACK = ['q-swan', 'q-fox', 'q-goose', 'q-leopard', 'q-dachshund', 'q-strawberry', 'q-daisy', 'q-snail'];
  const PICKABLE = Object.keys(VECTOR_ART).filter(k => VECTOR_ART[k].group !== 'Shapes & ribbons').concat(['q-checkheart', 'q-matisse']);
  function autoPic(text, i) {
    const w = ' ' + text.toLowerCase().replace(/[^a-z0-9\- ]+/g, ' ') + ' ';
    for (const [k, words] of RULES) if (words.split(' ').some(x => x && (w.includes(' ' + x + ' ') || (x.length > 4 && w.includes(' ' + x))))) return k;
    return FALLBACK[i % FALLBACK.length];
  }

  // pictures of the characters, made once
  const imgs = {};
  const img = k => {
    if (!imgs[k] && VECTOR_ART[k]) { const im = new Image(); im.decoding = 'async'; im.onload = () => schedule(); im.src = 'data:image/svg+xml,' + encodeURIComponent(VECTOR_ART[k].svg); imgs[k] = im; }
    return imgs[k];
  };
  const ready = im => im && im.complete && im.naturalWidth > 0;

  /* ---------- the board ---------- */
  const SAMPLE = {
    word: 'bloom', line: 'more of what makes the days feel long', year: YEAR, layout: 'pin', paper: 'cream', phone: 'iphone', laptop: '1610', sample: true,
    wishes: ['Read 24 books', 'See the sea in Portugal', 'Bake bread on Sundays', 'Write to Gran every month', 'Run a 10k', 'Grow tomatoes', 'Early nights', 'Open the studio shop'].map(t => ({ t, pic: '' })),
  };
  let S;
  try { S = JSON.parse(localStorage.getItem('ls-vision') || 'null'); } catch (e) {}
  if (!S || !Array.isArray(S.wishes)) S = JSON.parse(JSON.stringify(SAMPLE));
  if (!S.year) S.year = YEAR;
  const save = () => { try { localStorage.setItem('ls-vision', JSON.stringify(S)); } catch (e) {} };
  const paper = () => PAPERS.find(p => p.id === S.paper) || PAPERS[0];
  const wishes = () => S.wishes.map((w, i) => ({ t: w.t.trim(), pic: w.pic || autoPic(w.t, i), i })).filter(w => w.t);

  // a small seeded random, so the pinboard tilts stay put while typing
  const rnd = seed => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

  const SIZES = { board: [2480, 3508], iphone: [1179, 2556], android: [1080, 2400], '1610': [2560, 1600], '169': [2560, 1440] };
  const sizeOf = kind => kind === 'board' ? SIZES.board : kind === 'phone' ? SIZES[S.phone] : SIZES[S.laptop];

  // where the word and the cards go, as parts of the picture
  function plan(kind, layout, n, W, H) {
    if (kind === 'board') {
      if (layout === 'pin') { const top = Math.ceil(n / 2); return { word: [0.08, 0.375, 0.84, 0.21], grids: [[0.04, 0.035, 0.92, 0.33, top], [0.04, 0.6, 0.92, 0.33, n - top]] }; }
      return { word: [0.1, 0.07, 0.8, 0.19], grids: [[0.09, 0.3, 0.82, 0.61, n]] };
    }
    if (kind === 'phone') {
      const m = Math.min(n, 4);
      if (layout === 'pin') return { word: [0.08, 0.335, 0.84, 0.14], grids: [[0.06, 0.5, 0.88, 0.36, m]] };
      return { word: [0.1, 0.32, 0.8, 0.14], grids: [[0.1, 0.5, 0.8, 0.35, m]] };
    }
    const m = Math.min(n, 6);
    if (layout === 'pin') return { word: [0.05, 0.28, 0.38, 0.42], grids: [[0.45, 0.09, 0.51, 0.82, m]] };
    return { word: [0.07, 0.26, 0.34, 0.46], grids: [[0.46, 0.12, 0.47, 0.76, m]] };
  }
  // the biggest cards that fit n of them in a box, rows centred
  function fit(n, bw, bh, a = 0.8) {
    let best = null;
    for (let cols = 1; cols <= n; cols++) {
      const rows = Math.ceil(n / cols), cw = Math.min(bw / cols, (bh / rows) * a);
      if (!best || cw > best.cw) best = { cols, rows, cw };
    }
    return best;
  }

  const F = { word: '"Young Serif", Georgia, serif', hand: 'Caveat, "Comic Sans MS", cursive', sans: 'Inter, system-ui, sans-serif', serif: '"EB Garamond", Georgia, serif' };
  function fitFont(ctx, text, weight, family, maxW, maxPx, minPx = 8) {
    let px = maxPx; ctx.font = `${weight} ${px}px ${family}`;
    const w = ctx.measureText(text).width; if (w > maxW) px = Math.max(minPx, px * maxW / w);
    ctx.font = `${weight} ${px}px ${family}`; return px;
  }
  function wrap(ctx, text, maxW) {
    const words = text.split(/\s+/), lines = []; let cur = '';
    for (const w of words) { const t = cur ? cur + ' ' + w : w; if (ctx.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t; }
    if (cur) lines.push(cur); return lines;
  }
  const spaced = (ctx, text, x, y, ls) => { // letter-spaced caps, centred on x
    const chars = [...text], widths = chars.map(c => ctx.measureText(c).width), total = widths.reduce((a, b) => a + b, 0) + ls * (chars.length - 1);
    let cx = x - total / 2; const al = ctx.textAlign; ctx.textAlign = 'left';
    chars.forEach((c, i) => { ctx.fillText(c, cx, y); cx += widths[i] + ls; }); ctx.textAlign = al;
  };

  // one stamp-edged card, drawn upright on its own canvas
  function stamp(w, h, wish, fill, num, layout, P) {
    const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); const x = c.getContext('2d');
    const r = Math.max(2, w * 0.028), gap = r * 2.7;
    x.fillStyle = fill; x.fillRect(0, 0, w, h);
    x.globalCompositeOperation = 'destination-out';
    const holes = (len, fn) => { const n = Math.max(2, Math.round(len / gap)); for (let i = 0; i <= n; i++) fn(i * len / n); };
    holes(w, t => { x.beginPath(); x.arc(t, 0, r, 0, 7); x.arc(t, h, r, 0, 7); x.fill(); });
    holes(h, t => { x.beginPath(); x.arc(0, t, r, 0, 7); x.arc(w, t, r, 0, 7); x.fill(); });
    x.globalCompositeOperation = 'source-over';
    const m = w * 0.075, iw = w - m * 2, ih = h - m * 2;
    x.strokeStyle = 'rgba(24,61,164,.35)'; x.lineWidth = Math.max(1, w * 0.006); x.strokeRect(m, m, iw, ih);
    // the character
    const im = img(wish.pic), boxH = ih * 0.64, boxW = iw * 0.86;
    if (ready(im)) {
      const s = Math.min(boxW / im.naturalWidth, boxH / im.naturalHeight), dw = im.naturalWidth * s, dh = im.naturalHeight * s;
      x.drawImage(im, m + (iw - dw) / 2, m + ih * 0.06 + (boxH - dh) / 2, dw, dh);
    }
    // the wish
    x.fillStyle = '#183DA4'; x.textAlign = 'center'; x.textBaseline = 'alphabetic';
    let px = ih * 0.13; x.font = `700 ${px}px ${F.hand}`;
    let lines = wrap(x, wish.t, iw * 0.9);
    while ((lines.length > 2 || lines.some(l => x.measureText(l).width > iw * 0.92)) && px > ih * 0.06) { px *= 0.92; x.font = `700 ${px}px ${F.hand}`; lines = wrap(x, wish.t, iw * 0.9); }
    lines = lines.slice(0, 2);
    const base = m + ih * (lines.length > 1 ? 0.835 : 0.88);
    lines.forEach((l, i) => x.fillText(l, w / 2, base + (i - (lines.length - 1)) * px * 0.92 + (lines.length > 1 ? px * 0.45 : 0)));
    if (layout === 'sheet') { // the collector's number in the corner
      x.font = `600 ${ih * 0.045}px ${F.sans}`; x.fillStyle = 'rgba(24,61,164,.7)'; x.textAlign = 'left';
      x.fillText('No. ' + String(num).padStart(2, '0'), m + iw * 0.06, m + ih * 0.085);
    }
    return c;
  }

  function draw(cv, kind, opts = {}) {
    const [W, H] = opts.size || sizeOf(kind), scale = opts.scale || 1;
    cv.width = Math.round(W * scale); cv.height = Math.round(H * scale);
    const ctx = cv.getContext('2d'); ctx.setTransform(scale, 0, 0, scale, 0, 0);
    const P = opts.paper || paper(), layout = opts.layout || S.layout, list = opts.wishes || wishes(), U = Math.min(W, H);
    const word = (opts.word ?? S.word).trim() || 'your word', line = (opts.line ?? S.line).trim(), year = (opts.year ?? S.year).trim();
    const R = rnd(7 + list.length * 13 + layout.length);
    ctx.fillStyle = P.bg; ctx.fillRect(0, 0, W, H);

    // the paper's own marks
    if (layout === 'pin') {
      for (let i = 0; i < 46; i++) { const x = R() * W, y = R() * H, s = U * (0.004 + R() * 0.006); ctx.fillStyle = i % 3 ? P.dot : P.soft; ctx.globalAlpha = 0.35; ctx.beginPath(); if (i % 2) ctx.arc(x, y, s, 0, 7); else ctx.rect(x - s, y - s * 0.4, s * 2, s * 0.8); ctx.fill(); }
      ctx.globalAlpha = 1;
    } else {
      const b = U * 0.035; ctx.strokeStyle = P.soft; ctx.lineWidth = U * 0.003; ctx.strokeRect(b, b, W - b * 2, H - b * 2);
      ctx.lineWidth = U * 0.0012; ctx.strokeRect(b + U * 0.009, b + U * 0.009, W - (b + U * 0.009) * 2, H - (b + U * 0.009) * 2);
      const st = (x, y) => { ctx.save(); ctx.translate(x, y); ctx.fillStyle = P.dot; ctx.beginPath(); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, rr = k % 2 ? U * 0.006 : U * 0.016; ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } ctx.fill(); ctx.restore(); };
      const o = b + U * 0.009; st(o, o); st(W - o, o); st(o, H - o); st(W - o, H - o);
    }

    const pl = plan(kind, layout, list.length, W, H);
    // the word
    const [wx, wy, ww, wh] = [pl.word[0] * W, pl.word[1] * H, pl.word[2] * W, pl.word[3] * H];
    if (layout === 'pin') {
      const burst = img('q-burst');
      if (ready(burst)) { const s = wh * 1.0; ctx.save(); ctx.globalAlpha = 0.9; ctx.drawImage(burst, wx + ww * 0.86 - s / 2, wy - s * 0.32, s, s * burst.naturalHeight / burst.naturalWidth); ctx.restore(); }
      ctx.save(); ctx.translate(wx + ww / 2, wy + wh / 2); ctx.rotate(-0.025);
      const lw = ww * 0.92, lh = wh * 0.9;
      ctx.shadowColor = 'rgba(40,30,10,.22)'; ctx.shadowBlur = U * 0.02; ctx.shadowOffsetY = U * 0.006;
      ctx.fillStyle = P.label; ctx.fillRect(-lw / 2, -lh / 2, lw, lh); ctx.shadowColor = 'transparent';
      const ink = P.labelInk || P.ink;
      tape(ctx, -lw * 0.42, -lh / 2, U * 0.13, U * 0.035, -0.35, TAPES[0]); tape(ctx, lw * 0.42, -lh / 2, U * 0.13, U * 0.035, 0.3, TAPES[1]);
      ctx.fillStyle = ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = `600 ${lh * 0.075}px ${F.sans}`; ctx.globalAlpha = 0.75; spaced(ctx, ('MY WORD FOR ' + year).trim(), 0, -lh * 0.31, lh * 0.02); ctx.globalAlpha = 1;
      fitFont(ctx, word, 400, F.word, lw * 0.84, lh * (line ? 0.42 : 0.5)); ctx.fillText(word, 0, line ? -lh * 0.02 : lh * 0.04);
      if (line) { fitFont(ctx, line, 700, F.hand, lw * 0.86, lh * 0.15); ctx.fillStyle = '#E2543A'; ctx.fillText(line, 0, lh * 0.31); }
      ctx.restore();
    } else {
      ctx.fillStyle = P.ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const cx = wx + ww / 2;
      const cap = Math.min(wh * 0.085, ww * 0.042); ctx.font = `600 ${cap}px ${F.sans}`; ctx.globalAlpha = 0.8; spaced(ctx, ('THE ' + year + ' COLLECTION').replace('  ', ' '), cx, wy + wh * 0.1, cap * 0.35); ctx.globalAlpha = 1;
      fitFont(ctx, word, 400, F.word, ww * 0.94, wh * 0.48); ctx.fillText(word, cx, wy + wh * 0.46);
      if (line) { fitFont(ctx, line, 400, F.serif, ww * 0.94, wh * 0.13); ctx.font = ctx.font.replace('400', 'italic 400'); ctx.fillStyle = P.soft; ctx.fillText(line, cx, wy + wh * 0.8); }
      ctx.strokeStyle = P.dot; ctx.lineWidth = U * 0.003; ctx.beginPath(); ctx.moveTo(cx - ww * 0.06, wy + wh * 0.96); ctx.lineTo(cx + ww * 0.06, wy + wh * 0.96); ctx.stroke();
    }

    // the cards
    let k = 0;
    for (const [gx, gy, gw, gh, gn] of pl.grids) {
      if (!gn) continue;
      const bw = gx * 0 + gw * W, bh = gh * H, f = fit(gn, bw, bh), cw = f.cw * (layout === 'pin' ? 0.9 : 0.88), ch = cw / 0.8;
      // keep the cards together when there is room to spare, rather than pushing them to the edges
      const cellW = Math.min(bw / f.cols, cw * 1.22), cellH = Math.min(bh / f.rows, ch * 1.14), top = gy * H + (bh - cellH * f.rows) / 2;
      for (let r = 0; r < f.rows; r++) {
        const inRow = Math.min(f.cols, gn - r * f.cols), startX = gx * W + (bw - inRow * cellW) / 2;
        for (let c = 0; c < inRow; c++) {
          const wish = list[k], fill = CARD_FILLS[wish.i % CARD_FILLS.length];
          let cx = startX + cellW * (c + 0.5), cy = top + cellH * (r + 0.5), rot = 0;
          if (layout === 'pin') { cx += (R() - 0.5) * cellW * 0.12; cy += (R() - 0.5) * cellH * 0.1; rot = (R() - 0.5) * 0.16; }
          const card = stamp(cw * scale, ch * scale, wish, fill === P.bg ? '#FFFFFF' : fill, wish.i + 1, layout, P);
          ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot);
          ctx.shadowColor = 'rgba(40,30,10,.25)'; ctx.shadowBlur = U * 0.014; ctx.shadowOffsetY = U * 0.005;
          ctx.drawImage(card, -cw / 2, -ch / 2, cw, ch); ctx.shadowColor = 'transparent';
          if (layout === 'pin') tape(ctx, 0, -ch / 2, cw * 0.42, cw * 0.1, (R() - 0.5) * 0.3, TAPES[(wish.i + 2) % TAPES.length]);
          ctx.restore(); k++;
        }
      }
    }

    // the little credit, on the board only
    if (kind === 'board' && !opts.noCredit) { ctx.fillStyle = P.soft; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.font = `500 ${U * 0.014}px ${F.sans}`; ctx.fillText('made at letterstage.com/vision', W / 2, H - U * (layout === 'pin' ? 0.022 : 0.052)); }
    return cv;
  }
  function tape(ctx, x, y, w, h, rot, col) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.fillStyle = col;
    ctx.beginPath(); const z = h * 0.22, n = 5;
    ctx.moveTo(-w / 2, -h / 2); for (let i = 0; i <= n; i++) ctx.lineTo(-w / 2 + w * i / n, -h / 2 + (i % 2 ? z : 0));
    for (let i = n; i >= 0; i--) ctx.lineTo(-w / 2 + w * i / n, h / 2 - (i % 2 ? z : 0));
    ctx.closePath(); ctx.fill(); ctx.restore();
  }

  /* ---------- the controls ---------- */
  const IDEAS = ['brave', 'slower', 'bloom', 'play', 'home', 'enough', 'wander', 'make'];
  let tab = 'board', queued = false;
  function schedule() { if (queued) return; queued = true; requestAnimationFrame(() => { queued = false; render(); }); }
  function render() {
    const vw = Math.min(window.innerWidth, 1400), dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (tab === 'board') draw($('c-board'), 'board', { scale: Math.min(1, (Math.min(vw * 0.92, 560) * dpr) / SIZES.board[0]) });
    if (tab === 'phone') draw($('c-phone'), 'phone', { scale: Math.min(1, (280 * dpr) / sizeOf('phone')[0]) });
    if (tab === 'laptop') draw($('c-laptop'), 'laptop', { scale: Math.min(1, (Math.min(vw * 0.9, 640) * dpr) / sizeOf('laptop')[0]) });
    $('clock').classList.toggle('dark', paper().id !== 'cobalt');
    document.querySelectorAll('#layouts button').forEach(b => { b.setAttribute('aria-pressed', b.dataset.l === S.layout); draw(b.querySelector('canvas'), 'board', { layout: b.dataset.l, scale: 240 / SIZES.board[0], noCredit: true }); });
    $('samplenote').hidden = !S.sample;
  }
  function wishRow(w, i) {
    const li = document.createElement('li'); li.className = 'wish';
    const who = document.createElement('button'); who.type = 'button'; who.className = 'who'; who.setAttribute('aria-label', 'Choose the animal for this wish');
    const pic = document.createElement('img'); pic.alt = ''; who.append(pic);
    const setPic = () => { const k = w.pic || autoPic(w.t, i); pic.src = img(k)?.src || ''; who.title = VECTOR_ART[k]?.label || ''; };
    setPic();
    const inp = document.createElement('input'); inp.type = 'text'; inp.value = w.t; inp.maxLength = 40; inp.placeholder = ['Read more books', 'Swim in the sea', 'Early nights', 'Call Mum on Sundays'][i % 4]; inp.setAttribute('aria-label', 'Wish ' + (i + 1));
    inp.addEventListener('input', () => { w.t = inp.value; S.sample = false; setPic(); save(); schedule(); });
    const x = document.createElement('button'); x.type = 'button'; x.className = 'x'; x.textContent = '×'; x.setAttribute('aria-label', 'Remove this wish');
    x.addEventListener('click', () => { S.wishes.splice(i, 1); S.sample = false; save(); wishList(); schedule(); });
    who.addEventListener('click', () => openPicker(w, setPic));
    li.append(who, inp, x); return li;
  }
  function wishList() {
    const ul = $('wishes'); ul.innerHTML = ''; S.wishes.forEach((w, i) => ul.append(wishRow(w, i)));
    $('add').hidden = S.wishes.length >= 8;
  }
  function openPicker(w, done) {
    const box = $('picks'); box.innerHTML = ''; const cur = w.pic || autoPic(w.t, S.wishes.indexOf(w));
    PICKABLE.forEach(k => {
      const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-pressed', k === cur);
      const im = document.createElement('img'); im.alt = ''; im.src = img(k).src; b.append(im, document.createTextNode(VECTOR_ART[k].label));
      b.addEventListener('click', () => { w.pic = k; S.sample = false; save(); done(); schedule(); track('vision_animal_picked', { animal: k }); $('picker').close(); });
      box.append(b);
    });
    $('picker').showModal();
  }
  $('pick-close').addEventListener('click', () => $('picker').close());

  function sizes() {
    const box = $('sizes'); box.innerHTML = '';
    const sel = (label, key, opts) => { const s = document.createElement('select'); s.setAttribute('aria-label', label); opts.forEach(([v, t]) => s.add(new Option(t, v, false, S[key] === v))); s.addEventListener('change', () => { S[key] = s.value; save(); schedule(); }); box.append(s); };
    if (tab === 'phone') sel('Phone size', 'phone', [['iphone', 'iPhone'], ['android', 'Android']]);
    if (tab === 'laptop') sel('Screen shape', 'laptop', [['1610', 'Laptop, 16:10'], ['169', 'Wide screen, 16:9']]);
    $('print').hidden = tab !== 'board';
  }

  $('word').value = S.word; $('line').value = S.line; $('year').value = S.year;
  $('h1').textContent = 'Your ' + YEAR + ' vision board';
  $('word').addEventListener('input', e => { S.word = e.target.value; S.sample = false; save(); schedule(); });
  $('line').addEventListener('input', e => { S.line = e.target.value; S.sample = false; save(); schedule(); });
  $('year').addEventListener('input', e => { S.year = e.target.value.replace(/\D/g, ''); save(); schedule(); });
  IDEAS.forEach(t => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.addEventListener('click', () => { S.word = t; $('word').value = t; S.sample = false; save(); schedule(); track('vision_word_idea', { word: t }); }); $('ideas').append(b); });
  $('fresh').addEventListener('click', () => {
    S.word = ''; S.line = ''; S.wishes = [{ t: '', pic: '' }, { t: '', pic: '' }, { t: '', pic: '' }]; S.sample = false; save();
    $('word').value = ''; $('line').value = ''; wishList(); schedule(); track('vision_fresh_start');
    $('word').focus({ preventScroll: true }); $('word').scrollIntoView({ behavior: 'smooth', block: 'center' });
  });
  $('add').addEventListener('click', () => { if (S.wishes.length >= 8) return; S.wishes.push({ t: '', pic: '' }); save(); wishList(); $('wishes').lastElementChild.querySelector('input').focus(); });
  $('layouts').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; S.layout = b.dataset.l; save(); schedule(); track('vision_layout', { layout: S.layout }); });
  PAPERS.forEach(p => { const b = document.createElement('button'); b.type = 'button'; b.style.background = p.bg; b.setAttribute('aria-label', p.name + ' paper'); b.dataset.p = p.id; $('swatches').append(b); });
  const swatchState = () => document.querySelectorAll('#swatches button').forEach(b => b.setAttribute('aria-pressed', b.dataset.p === S.paper));
  $('swatches').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; S.paper = b.dataset.p; save(); swatchState(); schedule(); });
  $('tabs').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; tab = b.dataset.t;
    document.querySelectorAll('#tabs button').forEach(x => x.setAttribute('aria-selected', x === b));
    ['board', 'phone', 'laptop'].forEach(t => { $('v-' + t).hidden = t !== tab; });
    sizes(); schedule();
  });
  $('date').textContent = now.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' });

  /* ---------- saving, printing and sharing ---------- */
  const note = t => { $('note').textContent = t; };
  const fileName = () => `vision-board-${(S.year || YEAR)}-${tab}.png`;
  const full = () => draw(document.createElement('canvas'), tab);
  const blobOf = cv => new Promise(r => cv.toBlob(r, 'image/png'));
  async function savePic() {
    note('Making your picture…'); const blob = await blobOf(full()); if (!blob) return note('Sorry, that picture could not be made on this device.');
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = fileName(); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    note(tab === 'phone' ? 'Saved. On your phone, open it in Photos and choose Use as Wallpaper.' : tab === 'laptop' ? 'Saved. Set it as your desktop picture in your computer’s settings.' : 'Saved. It prints full size on A4 or Letter.');
    track('vision_saved', { kind: tab, layout: S.layout, paper: S.paper, wishes: wishes().length });
    readyMoment();
  }
  // the moment after saving: the board slips into an envelope, three steps, and New Year cards to match (Dec 2026)
  function readyMoment() {
    if (!window.LSMoment) return;
    try { LSMoment.remember({ id: 'vision-' + (S.year || YEAR), name: 'Your ' + (S.year || YEAR) + ' vision board', pic: LSMoment.stampPic(draw(document.createElement('canvas'), 'board', { scale: 300 / SIZES.board[0], noCredit: true })), href: 'vision/' }); } catch (e) {}
    const y = S.year || YEAR, pic = draw(document.createElement('canvas'), 'board', { scale: 360 / SIZES.board[0], noCredit: true }).toDataURL('image/png');
    const steps = tab === 'phone' ? ['Open it in Photos', 'Use as Wallpaper', 'See it every day'] : tab === 'laptop' ? ['Open Settings', 'Set it as your desktop', 'See it every day'] : ['Print on A4 or Letter', 'Pin it somewhere', 'Look at it often'];
    const q = new URLSearchParams({ make: 'bifold,envelope', look: 'w-parade', greet: 'happy new year', name: 'New Year ' + y });
    LSMoment.show({
      title: 'Your ' + y + ' board is ready!', text: 'It’s in your downloads. Here’s to ' + (S.word?.trim() ? '“' + S.word.trim() + '”' : 'a good year') + '.', pic, steps,
      next: { label: 'Make matching New Year cards', href: '../?' + q, onclick: () => track('vision_next_cards') },
      alt: { label: 'Back to my board' },
    });
  }
  $('save').addEventListener('click', savePic);
  $('print').addEventListener('click', () => {
    const im = $('printimg'); im.src = draw(document.createElement('canvas'), 'board').toDataURL('image/png');
    const go = () => { window.print(); track('vision_printed', { layout: S.layout, paper: S.paper }); };
    im.decode ? im.decode().then(go, go) : setTimeout(go, 300);
  });
  $('share').addEventListener('click', async () => {
    const url = 'https://letterstage.com/vision/', text = 'My ' + (S.year || YEAR) + ' vision board, made on Letterstage';
    try {
      const blob = await blobOf(full()), file = blob && new File([blob], fileName(), { type: 'image/png' });
      if (file && navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], title: text, text: text + ' ' + url }); track('vision_shared', { kind: tab, how: 'files' }); return; }
      if (navigator.share) { await navigator.share({ title: text, text, url }); track('vision_shared', { kind: tab, how: 'link' }); return; }
      await navigator.clipboard.writeText(url); note('Link copied, so friends can make their own. Use Save picture to keep yours.'); track('vision_shared', { kind: tab, how: 'copy' });
    } catch (e) { if (e?.name !== 'AbortError') note('Sharing isn’t available here. Use Save picture instead.'); }
  });

  wishList(); swatchState(); sizes(); render();
  track('vision_opened', { returning: !S.sample });
  if (document.fonts?.load) Promise.all(['400 40px "Young Serif"', '700 40px Caveat', '600 20px Inter', 'italic 400 20px "EB Garamond"'].map(f => document.fonts.load(f))).then(schedule, schedule);
  window.addEventListener('resize', schedule);
  window.LSVision = { draw, state: () => S }; // for the sample pictures
})();
