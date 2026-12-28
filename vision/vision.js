/* Letterstage vision board (New Year 2027), second pass: three grown-up looks, art-directed from the studio's
   own paintings (assets/cm) instead of the cut-paper animals.
   - plate:   "Botanical plate". Each wish sits under one painting, like a plate in an old flower book.
   - almanac: "Almanac". Typography only: the word large, the wishes as a numbered list, one painted wreath.
   - salon:   "Salon wall". Each wish is a small painting in a painted frame, with a museum label.
   One drawing function makes the board (A4 portrait), the phone lock screen and the laptop background.
   Nothing leaves the device: the board is kept in localStorage, and pictures are made on a canvas. */
(() => {
  const $ = id => document.getElementById(id);
  const track = (n, d) => { try { window.umami?.track(n, d); } catch (e) {} };
  const now = new Date();
  const YEAR = String(now.getMonth() >= 9 ? now.getFullYear() + 1 : now.getFullYear());

  const PAPERS = [
    { id: 'cream', name: 'Cream', bg: '#F6EFE3', ink: '#183DA4', soft: 'rgba(24,61,164,.62)', line: 'rgba(24,61,164,.28)', accent: '#C2543E', mat: '#FBF7EE', label: '#FFFDF8' },
    { id: 'cobalt', name: 'Cobalt', bg: '#183DA4', ink: '#F6EFE3', soft: 'rgba(246,239,227,.74)', line: 'rgba(246,239,227,.34)', accent: '#F0B65A', mat: '#F6EFE3', label: '#F6EFE3', labelInk: '#183DA4' },
    { id: 'sage', name: 'Sage', bg: '#E2E5D4', ink: '#183DA4', soft: 'rgba(24,61,164,.62)', line: 'rgba(24,61,164,.26)', accent: '#B0503A', mat: '#F7F3E8', label: '#FBF8F0' },
    { id: 'blush', name: 'Blush', bg: '#F1E1D8', ink: '#183DA4', soft: 'rgba(24,61,164,.62)', line: 'rgba(24,61,164,.26)', accent: '#B0503A', mat: '#FBF5EE', label: '#FFFBF6' },
  ];
  const LOOKS = [['plate', 'Botanical plate', 'A painting above each wish'], ['almanac', 'Almanac', 'Just the words, set like a fine print'], ['salon', 'Salon wall', 'Small framed paintings with labels']];

  // the studio's paintings, and which wish each one suits: the first rule whose words appear wins
  const PAINT = {
    'poppy-peach-head': 'Peach poppy', 'poppy-white-head': 'Pale blue poppy', 'poppy-yellow-head': 'Yellow poppy', 'poppy-rust-head': 'Rust poppy', 'poppy-pink-nodding': 'Nodding poppy',
    'poppy-opening-bud': 'Opening bud', 'poppy-orange-stem': 'Orange poppy', 'poppy-peach-bud-stem': 'Poppy bud', 'vignette-blush-peony': 'Peony', 'vignette-forget-me-not': 'Forget-me-nots',
    'vignette-lemon-blossom': 'Lemons', 'vignette-swallows-ribbon': 'Swallows', 'vignette-olive-wreath': 'Olive wreath', 'gouache-pink-rose-stem': 'Rose', 'gouache-lily-stem': 'Lily',
    'flower-blue-hydrangea': 'Hydrangea', 'bouquet-cornflower-bow': 'Cornflowers', 'fruit-pear-green': 'Pear', 'fruit-pear-pale': 'Pale pear', 'fruit-strawberry': 'Strawberry',
    'fruit-blackberries': 'Blackberries', 'butterfly-yellow-watercolour': 'Butterfly', 'moth-red-watercolour': 'Moth', 'leaf-eucalyptus': 'Eucalyptus', 'flower-pink-orchid': 'Orchid',
  };
  // only the soft watercolour and gouache paintings, so a board always looks like one hand painted it
  const RULES = [
    ['poppy-white-head', 'sea ocean swim beach surf island coast lake'],
    ['vignette-swallows-ribbon', 'travel trip see visit fly world abroad adventure explore holiday journey japan italy portugal paris'],
    ['poppy-opening-bud', 'launch business start build career job shop studio promotion side project ship open'],
    ['moth-red-watercolour', 'dance music sing piano guitar band choir'],
    ['gouache-lily-stem', 'read book books novel library study learn course'],
    ['bouquet-cornflower-bow', 'write letter letters post pen pal journal blog poem story stories gran'],
    ['butterfly-yellow-watercolour', 'run 5k 10k marathon fit move exercise walk walks hike gym strong stronger yoga cycle bike'],
    ['poppy-pink-nodding', 'sleep rest early night nights slow calm meditate breathe quiet peace'],
    ['fruit-pear-green', 'bake bread cake cook cooking recipe kitchen dinner supper'],
    ['vignette-lemon-blossom', 'tea coffee morning mornings breakfast'],
    ['poppy-orange-stem', 'garden grow plant plants allotment seeds tomatoes vegetables'],
    ['gouache-pink-rose-stem', 'love friends friend kind kindness date partner heart gratitude thank'],
    ['vignette-blush-peony', 'family home cosy cozy nest kids children parents grandma grandad mum dad'],
    ['fruit-pear-pale', 'save saving money budget debt fund invest'],
    ['flower-blue-hydrangea', 'art paint draw create make craft sew knit design photo photos'],
    ['fruit-strawberry', 'fun play joy laugh silly games'],
    ['vignette-olive-wreath', 'party celebrate birthday wedding'],
    ['poppy-rust-head', 'brave bold courage confidence speak'],
    ['poppy-yellow-head', 'sun outside outdoors light happy summer'],
    ['vignette-forget-me-not', 'flowers remember'],
  ];
  const FALLBACK = ['poppy-peach-head', 'vignette-blush-peony', 'gouache-pink-rose-stem', 'vignette-forget-me-not', 'flower-blue-hydrangea', 'poppy-peach-bud-stem', 'fruit-blackberries', 'leaf-eucalyptus'];
  const PICKABLE = Object.keys(PAINT);
  function autoPic(text, i) {
    const w = ' ' + text.toLowerCase().replace(/[^a-z0-9\- ]+/g, ' ') + ' ';
    for (const [k, words] of RULES) if (words.split(' ').some(x => x && (w.includes(' ' + x + ' ') || (x.length > 4 && w.includes(' ' + x))))) return k;
    return FALLBACK[i % FALLBACK.length];
  }
  // painted frames for the salon wall, and the shape of the cream mat inside each
  const FRAMES = [['frame-red-cream-oval', 'oval'], ['frame-blue-cartouche-cream', 'oval'], ['frame-red-cream-rect', 'rect'], ['frame-lilac-oval', 'oval'], ['frame-peach-rect', 'rect'], ['frame-red-oval', 'oval'], ['frame-blue-cartouche', 'oval'], ['frame-blue-rect', 'rect']];

  // the paintings, loaded once
  const imgs = {};
  const img = k => {
    if (!imgs[k]) { const im = new Image(); im.decoding = 'async'; im.onload = () => schedule(); im.src = '../assets/cm/' + k + '.png'; imgs[k] = im; }
    return imgs[k];
  };
  const thumb = k => '../assets/cm/thumbs/' + k + '.webp';
  const ready = im => im && im.complete && im.naturalWidth > 0;
  function contain(ctx, im, x, y, w, h, alignBottom) {
    if (!ready(im)) return null;
    const s = Math.min(w / im.naturalWidth, h / im.naturalHeight), dw = im.naturalWidth * s, dh = im.naturalHeight * s;
    const dx = x + (w - dw) / 2, dy = alignBottom ? y + h - dh : y + (h - dh) / 2;
    ctx.drawImage(im, dx, dy, dw, dh); return [dx, dy, dw, dh];
  }

  /* ---------- the board ---------- */
  const SAMPLE = {
    word: 'bloom', line: 'more of what makes the days feel long', year: YEAR, layout: 'plate', paper: 'cream', phone: 'iphone', laptop: '1610', sample: true,
    wishes: ['Read 24 books', 'See the sea in Portugal', 'Bake bread on Sundays', 'Write to Gran every month', 'Run a 10k', 'Grow tomatoes', 'Early nights', 'Open the studio shop'].map(t => ({ t, pic: '' })),
  };
  let S;
  try { S = JSON.parse(localStorage.getItem('ls-vision') || 'null'); } catch (e) {}
  if (!S || !Array.isArray(S.wishes)) S = JSON.parse(JSON.stringify(SAMPLE));
  if (!S.year) S.year = YEAR;
  // boards made with the first look (paper animals) move to the new looks
  if (!LOOKS.some(l => l[0] === S.layout)) S.layout = 'plate';
  S.wishes.forEach(w => { if (w.pic && !PAINT[w.pic]) w.pic = ''; });
  if (!PAPERS.some(p => p.id === S.paper)) S.paper = 'cream';
  const save = () => { try { localStorage.setItem('ls-vision', JSON.stringify(S)); } catch (e) {} };
  const paper = () => PAPERS.find(p => p.id === S.paper) || PAPERS[0];
  const wishes = () => S.wishes.map((w, i) => ({ t: w.t.trim(), pic: w.pic || autoPic(w.t, i), i })).filter(w => w.t);

  const SIZES = { board: [2480, 3508], iphone: [1179, 2556], android: [1080, 2400], '1610': [2560, 1600], '169': [2560, 1440] };
  const sizeOf = kind => kind === 'board' ? SIZES.board : kind === 'phone' ? SIZES[S.phone] : SIZES[S.laptop];

  const F = { display: '"Cormorant Garamond", "EB Garamond", Georgia, serif', serif: '"EB Garamond", Georgia, serif', sans: 'Inter, system-ui, sans-serif' };
  const ROMAN = ['i', 'ii', 'iii', 'iv', 'v', 'vi', 'vii', 'viii'];
  const romanYear = y => { let n = +y, out = ''; if (!n || n > 3999) return y; for (const [v, r] of [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']]) while (n >= v) { out += r; n -= v; } return out; };
  function setFont(ctx, text, style, family, maxW, maxPx, minPx = 6) {
    let px = maxPx; ctx.font = `${style} ${px}px ${family}`;
    const w = ctx.measureText(text).width; if (w > maxW) px = Math.max(minPx, px * maxW / w);
    ctx.font = `${style} ${px}px ${family}`; return px;
  }
  function wrap(ctx, text, maxW) {
    const words = text.split(/\s+/), lines = []; let cur = '';
    for (const w of words) { const t = cur ? cur + ' ' + w : w; if (ctx.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t; }
    if (cur) lines.push(cur); return lines;
  }
  // text that fits in up to n lines, shrinking if it has to; returns the lines and size
  function fitLines(ctx, text, style, family, maxW, maxPx, n = 2, minPx = 6) {
    let px = maxPx, lines;
    for (;;) { ctx.font = `${style} ${px}px ${family}`; lines = wrap(ctx, text, maxW); if ((lines.length <= n && lines.every(l => ctx.measureText(l).width <= maxW)) || px <= minPx) break; px *= 0.93; }
    return { lines: lines.slice(0, n), px };
  }
  const spaced = (ctx, text, x, y, ls) => { // letter-spaced caps, centred on x
    const chars = [...text], widths = chars.map(c => ctx.measureText(c).width), total = widths.reduce((a, b) => a + b, 0) + ls * (chars.length - 1);
    let cx = x - total / 2; const al = ctx.textAlign; ctx.textAlign = 'left';
    chars.forEach((c, i) => { ctx.fillText(c, cx, y); cx += widths[i] + ls; }); ctx.textAlign = al; return total;
  };
  function rule(ctx, x1, x2, y, col, w) { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x1, y); ctx.lineTo(x2, y); ctx.stroke(); }
  // the biggest cells of aspect a (w/h) that fit n of them in a box
  function fit(n, bw, bh, a) {
    let best = null;
    for (let cols = 1; cols <= n; cols++) { const rows = Math.ceil(n / cols), cw = Math.min(bw / cols, (bh / rows) * a); if (!best || cw > best.cw) best = { cols, rows, cw, ch: cw / a }; }
    return best;
  }
  function cells(n, x, y, w, h, a) {
    const f = fit(n, w, h, a), out = [], top = y + (h - f.ch * f.rows) / 2;
    for (let r = 0, k = 0; r < f.rows; r++) {
      const inRow = Math.min(f.cols, n - r * f.cols), left = x + (w - inRow * f.cw) / 2;
      for (let c = 0; c < inRow; c++, k++) out.push([left + c * f.cw, top + r * f.ch, f.cw, f.ch]);
    }
    return out;
  }

  // the heading every look shares: small year, the word, the line
  function heading(ctx, P, box, o) {
    const [x, y, w, h] = box, cx = x + w / 2, U = o.U;
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = P.ink;
    const capPx = Math.min(h * 0.075, w * 0.032); ctx.font = `500 ${capPx}px ${F.sans}`; ctx.globalAlpha = 0.85;
    spaced(ctx, o.kicker, cx, y + capPx * 1.1, capPx * 0.42); ctx.globalAlpha = 1;
    const wordPx = setFont(ctx, o.word, 'italic 500', F.display, w * 0.96, h * (o.line ? 0.58 : 0.68));
    const wordY = y + capPx * 1.6 + wordPx * 0.86; ctx.fillText(o.word, cx, wordY);
    let bottom = wordY + wordPx * 0.22;
    if (o.line) { const px = setFont(ctx, o.line, 'italic 400', F.serif, w * 0.9, h * 0.12); ctx.fillStyle = P.soft; ctx.fillText(o.line, cx, bottom + px * 1.05); bottom += px * 1.4; }
    rule(ctx, cx - U * 0.03, cx + U * 0.03, Math.min(y + h, bottom + U * 0.022), P.accent, Math.max(1, U * 0.0022));
  }
  // the same heading, left aligned, for the laptop
  function headingLeft(ctx, P, box, o) {
    const [x, y, w, h] = box, U = o.U;
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = P.ink;
    const capPx = Math.min(h * 0.06, w * 0.04); ctx.font = `500 ${capPx}px ${F.sans}`; ctx.globalAlpha = 0.85;
    const t = o.kicker; let cx = x; for (const ch of t) { ctx.fillText(ch, cx, y + h * 0.2); cx += ctx.measureText(ch).width + capPx * 0.42; } ctx.globalAlpha = 1;
    const wordPx = setFont(ctx, o.word, 'italic 500', F.display, w, h * 0.46); const wy = y + h * 0.2 + capPx * 0.8 + wordPx * 0.9; ctx.fillText(o.word, x - wordPx * 0.02, wy);
    let b = wy + wordPx * 0.2;
    if (o.line) { const lines = fitLines(ctx, o.line, 'italic 400', F.serif, w * 0.92, h * 0.085, 2); ctx.fillStyle = P.soft; lines.lines.forEach((l, i) => ctx.fillText(l, x, b + lines.px * (1.1 + i * 1.2))); b += lines.px * (1.4 + (lines.lines.length - 1) * 1.2); }
    rule(ctx, x, x + U * 0.06, b + U * 0.02, P.accent, Math.max(1, U * 0.0022));
  }

  function caption(ctx, P, wish, num, cx, y, w, maxPx, lines = 2, ink) {
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    const nPx = maxPx * 0.8; ctx.font = `italic 500 ${nPx}px ${F.display}`; ctx.fillStyle = P.accent; ctx.fillText(ROMAN[num] || String(num + 1), cx, y + nPx);
    const t = fitLines(ctx, wish, '400', F.serif, w, maxPx, lines); ctx.fillStyle = ink || P.ink;
    t.lines.forEach((l, i) => ctx.fillText(l, cx, y + nPx * 1.25 + t.px * (0.95 + i * 1.12)));
  }

  function draw(cv, kind, opts = {}) {
    const [W, H] = opts.size || sizeOf(kind), scale = opts.scale || 1;
    cv.width = Math.round(W * scale); cv.height = Math.round(H * scale);
    const ctx = cv.getContext('2d'); ctx.setTransform(scale, 0, 0, scale, 0, 0);
    const P = opts.paper || paper(), look = opts.layout || S.layout, list = opts.wishes || wishes(), U = Math.min(W, H);
    const word = (opts.word ?? S.word).trim() || 'your word', line = (opts.line ?? S.line).trim(), year = (opts.year ?? S.year).trim();
    const o = { U, word, line, year, kicker: look === 'almanac' ? ('THE YEAR OF ' + romanYear(year)).trim() : ('MY WORD FOR ' + year).trim() };
    ctx.fillStyle = P.bg; ctx.fillRect(0, 0, W, H);
    // a faint grain, so it reads as paper rather than a screen colour
    const R = (s => () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; })(11);
    ctx.globalAlpha = 0.05; ctx.fillStyle = P.ink; for (let i = 0; i < 900; i++) ctx.fillRect(R() * W, R() * H, U * 0.0012, U * 0.0012); ctx.globalAlpha = 1;
    if (look === 'plate') plate(ctx, kind, P, list, W, H, o);
    else if (look === 'almanac') almanac(ctx, kind, P, list, W, H, o);
    else salon(ctx, kind, P, list, W, H, o);
    if (kind === 'board' && !opts.noCredit) { ctx.fillStyle = P.soft; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.font = `500 ${U * 0.012}px ${F.sans}`; ctx.fillText('letterstage.com/vision', W / 2, H - U * 0.045); }
    return cv;
  }

  // Botanical plate: hairline border, the heading, then a painting above each wish
  function plate(ctx, kind, P, list, W, H, o) {
    const U = o.U, b = U * 0.032;
    ctx.strokeStyle = P.line; ctx.lineWidth = Math.max(1, U * 0.0016); ctx.strokeRect(b, b, W - b * 2, H - b * 2);
    let head, grid, max = list.length;
    if (kind === 'board') { head = [W * 0.1, H * 0.07, W * 0.8, H * 0.17]; grid = [W * 0.08, H * 0.27, W * 0.84, H * 0.64]; }
    else if (kind === 'phone') { head = [W * 0.1, H * 0.335, W * 0.8, H * 0.11]; grid = [W * 0.1, H * 0.475, W * 0.8, H * 0.38]; max = 4; }
    else { head = [W * 0.08, H * 0.28, W * 0.32, H * 0.42]; grid = [W * 0.45, H * 0.1, W * 0.48, H * 0.8]; max = 6; }
    kind === 'laptop' ? headingLeft(ctx, P, head, o) : heading(ctx, P, head, o);
    const items = list.slice(0, max), cs = cells(items.length, ...grid, 0.86);
    items.forEach((wish, k) => {
      const [x, y, w, h] = cs[k], pad = w * 0.1;
      contain(ctx, img(wish.pic), x + pad, y + h * 0.02, w - pad * 2, h * 0.64, true);
      caption(ctx, P, wish.t, wish.i, x + w / 2, y + h * 0.69, w * 0.9, Math.min(w * 0.1, h * 0.088));
    });
  }

  // Almanac: a painted wreath, the heading, a double rule, then the wishes as a numbered list
  function almanac(ctx, kind, P, list, W, H, o) {
    const U = o.U, wreath = img('vignette-olive-wreath');
    let wb, head, listBox, max = list.length, left = false;
    if (kind === 'board') { wb = [W * 0.38, H * 0.055, W * 0.24, H * 0.07]; head = [W * 0.1, H * 0.135, W * 0.8, H * 0.17]; listBox = [W * 0.14, H * 0.36, W * 0.72, H * 0.54]; }
    else if (kind === 'phone') { wb = [W * 0.36, H * 0.3, W * 0.28, H * 0.045]; head = [W * 0.1, H * 0.35, W * 0.8, H * 0.11]; listBox = [W * 0.12, H * 0.49, W * 0.76, H * 0.36]; max = 5; }
    else { left = true; wb = [W * 0.08, H * 0.16, W * 0.12, H * 0.1]; head = [W * 0.08, H * 0.28, W * 0.34, H * 0.42]; listBox = [W * 0.5, H * 0.14, W * 0.42, H * 0.72]; }
    contain(ctx, wreath, ...wb, false);
    left ? headingLeft(ctx, P, head, o) : heading(ctx, P, head, o);
    const items = list.slice(0, max), n = Math.max(items.length, kind === 'board' ? 5 : 3), rowH = listBox[3] / n, [lx, ly, lw] = listBox;
    rule(ctx, lx, lx + lw, ly, P.line, Math.max(1, U * 0.0016)); rule(ctx, lx, lx + lw, ly + U * 0.006, P.line, Math.max(1, U * 0.0016));
    items.forEach((wish, k) => {
      const y = ly + U * 0.006 + rowH * (k + 1);
      ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
      const numPx = Math.min(rowH * 0.24, U * 0.024); ctx.font = `600 ${numPx}px ${F.sans}`; ctx.fillStyle = P.accent;
      ctx.fillText(String(k + 1).padStart(2, '0'), lx, y - rowH * 0.36);
      const t = fitLines(ctx, wish.t, 'italic 400', F.display, lw * 0.84, Math.min(rowH * 0.5, U * 0.06), 1); ctx.fillStyle = P.ink;
      ctx.fillText(t.lines[0], lx + lw * 0.13, y - rowH * 0.3);
      rule(ctx, lx, lx + lw, y, P.line, Math.max(1, U * 0.0012));
    });
  }

  // Salon wall: framed paintings hung close together, each with a small museum label
  function salon(ctx, kind, P, list, W, H, o) {
    const U = o.U;
    let head, grid, max = list.length;
    if (kind === 'board') { head = [W * 0.1, H * 0.055, W * 0.8, H * 0.16]; grid = [W * 0.06, H * 0.245, W * 0.88, H * 0.68]; }
    else if (kind === 'phone') { head = [W * 0.1, H * 0.335, W * 0.8, H * 0.11]; grid = [W * 0.03, H * 0.465, W * 0.94, H * 0.41]; max = 4; }
    else { head = [W * 0.07, H * 0.28, W * 0.32, H * 0.42]; grid = [W * 0.43, H * 0.07, W * 0.52, H * 0.86]; max = 6; }
    kind === 'laptop' ? headingLeft(ctx, P, head, o) : heading(ctx, P, head, o);
    const items = list.slice(0, max), cs = cells(items.length, ...grid, 0.6);
    items.forEach((wish, k) => {
      const [x, y, w, h] = cs[k], [fk, shape] = FRAMES[wish.i % FRAMES.length], fr = img(fk);
      const drop = (k % 2 ? 1 : -1) * h * 0.025; // a little up, a little down, like a hung wall
      const fw = w * 0.84, fh = h * 0.74, fx = x + (w - fw) / 2, fy = y + h * 0.02 + drop;
      // the cream mat behind the painting, then the frame, then the painting
      const box = ready(fr) ? (() => { const s = Math.min(fw / fr.naturalWidth, fh / fr.naturalHeight); return [fx + (fw - fr.naturalWidth * s) / 2, fy + (fh - fr.naturalHeight * s) / 2, fr.naturalWidth * s, fr.naturalHeight * s]; })() : [fx, fy, fw, fh];
      const [bx, by, bw, bh] = box, mx = bx + bw * 0.13, my = by + bh * 0.11, mw = bw * 0.74, mh = bh * 0.78;
      ctx.save(); ctx.shadowColor = 'rgba(30,20,10,.22)'; ctx.shadowBlur = U * 0.012; ctx.shadowOffsetY = U * 0.004; ctx.fillStyle = P.mat;
      ctx.beginPath(); shape === 'oval' ? ctx.ellipse(bx + bw / 2, by + bh / 2, mw / 2, mh / 2, 0, 0, 7) : ctx.rect(mx, my, mw, mh); ctx.fill(); ctx.restore();
      if (ready(fr)) ctx.drawImage(fr, bx, by, bw, bh);
      contain(ctx, img(wish.pic), mx + mw * 0.1, my + mh * 0.1, mw * 0.8, mh * 0.8, false);
      // the label
      const lw = w * 0.82, lh = h * 0.17, lx = x + (w - lw) / 2, ly = by + bh + h * 0.05;
      ctx.fillStyle = P.label; ctx.fillRect(lx, ly, lw, lh); ctx.strokeStyle = 'rgba(24,61,164,.18)'; ctx.lineWidth = Math.max(1, U * 0.001); ctx.strokeRect(lx, ly, lw, lh);
      ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; const ink = P.labelInk || '#183DA4';
      const nPx = lh * 0.14; ctx.font = `600 ${nPx}px ${F.sans}`; ctx.fillStyle = P.accent === '#F0B65A' ? '#B0503A' : P.accent; ctx.fillText('No. ' + (wish.i + 1), x + w / 2, ly + lh * 0.25);
      const t = fitLines(ctx, wish.t, 'italic 500', F.display, lw * 0.9, lh * 0.32, 2); ctx.fillStyle = ink;
      const base = t.lines.length > 1 ? ly + lh * 0.25 + t.px * 1.05 : ly + lh * 0.72; t.lines.forEach((l, i) => ctx.fillText(l, x + w / 2, base + i * t.px * 1.0));
    });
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
    $('samplenote').hidden = !S.sample; document.body.dataset.look = S.layout;
  }
  function wishRow(w, i) {
    const li = document.createElement('li'); li.className = 'wish';
    const who = document.createElement('button'); who.type = 'button'; who.className = 'who'; who.setAttribute('aria-label', 'Choose the painting for this wish');
    const pic = document.createElement('img'); pic.alt = ''; who.append(pic);
    const setPic = () => { const k = w.pic || autoPic(w.t, i); pic.src = thumb(k); who.title = PAINT[k] || ''; };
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
      const im = document.createElement('img'); im.alt = ''; im.loading = 'lazy'; im.src = thumb(k); b.append(im, document.createTextNode(PAINT[k]));
      b.addEventListener('click', () => { w.pic = k; S.sample = false; save(); done(); schedule(); track('vision_painting_picked', { painting: k }); $('picker').close(); });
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
  if (document.fonts?.load) Promise.all(['italic 500 40px "Cormorant Garamond"', '400 20px "EB Garamond"', 'italic 400 20px "EB Garamond"', '500 20px Inter', '600 20px Inter'].map(f => document.fonts.load(f))).then(schedule, schedule);
  window.addEventListener('resize', schedule);
  window.LSVision = { draw, state: () => S }; // for the sample pictures
})();
