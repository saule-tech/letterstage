/* Hobby night activity sheets: puzzle generators and the page drawing.
   Every page is drawn on a canvas in millimetres, so the same code makes the small previews
   and the print-quality pages that go into the PDF. */

const PAPER = { a4: { w: 210, h: 297, name: 'A4' }, letter: { w: 215.9, h: 279.4, name: 'US Letter' } };
const HOBBY_PATHS = Object.assign({ line: 'art/', painted: '../assets/cm/' }, window.HOBBY_PATHS || {});

/* ---------- small helpers ---------- */
function rng(seed) { // mulberry32
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const hashStr = s => { let h = 2166136261; for (const ch of String(s)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return h >>> 0; };
const pick = (r, a) => a[Math.floor(r() * a.length)];
const shuffle = (r, a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const cleanWord = w => String(w).toUpperCase().normalize('NFD').replace(/[^A-Z]/g, '');

const IMG = new Map();
function loadImg(src) {
  if (!IMG.has(src)) IMG.set(src, new Promise(res => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; }));
  return IMG.get(src);
}
const lineSrc = id => HOBBY_PATHS.line + id + '.png';
const paintSrc = id => HOBBY_PATHS.painted + id + '.png';
const IMGS = {}; // resolved images, filled before drawing
async function preload(srcs) { await Promise.all([...new Set(srcs)].map(async s => { IMGS[s] = await loadImg(s); })); }

function font(c, size, { fam = 'Inter', weight = 400, italic = false } = {}) { c.font = `${italic ? 'italic ' : ''}${weight} ${size}px "${fam}"`; }
function spaced(c, mm) { if ('letterSpacing' in c) c.letterSpacing = mm + 'px'; }
function wrap(c, text, maxW) {
  const out = []; let line = '';
  for (const w of String(text).split(/\s+/)) {
    const t = line ? line + ' ' + w : w;
    if (c.measureText(t).width > maxW && line) { out.push(line); line = w; } else line = t;
  }
  if (line) out.push(line);
  return out;
}
function rrect(c, x, y, w, h, r) { c.beginPath(); c.roundRect ? c.roundRect(x, y, w, h, r) : c.rect(x, y, w, h); }
function fitImg(c, img, x, y, w, h, align = 'c') {
  if (!img) return null;
  const s = Math.min(w / img.width, h / img.height), dw = img.width * s, dh = img.height * s;
  const dx = align === 'r' ? x + w - dw : x + (w - dw) / 2, dy = y + (h - dh) / 2;
  c.drawImage(img, dx, dy, dw, dh); return { x: dx, y: dy, w: dw, h: dh };
}
function writeLine(c, x, y, w, ink) { c.strokeStyle = ink ? '#9a9a9a' : '#b9b2a6'; c.lineWidth = 0.25; c.beginPath(); c.moveTo(x, y); c.lineTo(x + w, y); c.stroke(); }

const COLOUR_NAMES = [['red', '#D3312B'], ['dark red', '#8E1F22'], ['pink', '#F2A0B8'], ['hot pink', '#E0457B'], ['coral', '#F57D6A'], ['orange', '#F08A24'], ['peach', '#F8C49A'], ['yellow', '#F5D23A'], ['cream', '#F7E7B8'], ['light green', '#A9CF7E'], ['green', '#4E8A3B'], ['dark green', '#2E5530'], ['teal', '#2F8C8A'], ['light blue', '#A8CBEB'], ['blue', '#3768C2'], ['navy', '#1D2E66'], ['lilac', '#C3A8DE'], ['purple', '#6E3E8E'], ['brown', '#7A4A2A'], ['tan', '#C79C6E'], ['grey', '#9A9A9A'], ['black', '#1A1A1A']];
const hexRgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
function colourName(hex) {
  const [r, g, b] = hexRgb(hex); let best = null, bd = 1e9;
  for (const [n, h] of COLOUR_NAMES) { const [R, G, B] = hexRgb(h), d = 2 * (r - R) ** 2 + 4 * (g - G) ** 2 + 3 * (b - B) ** 2; if (d < bd) { bd = d; best = n; } }
  return best;
}
const softTint = hex => '#' + hexRgb(hex).map(v => Math.round(v + (255 - v) * 0.45).toString(16).padStart(2, '0')).join('');
const lum = hex => { const [r, g, b] = hexRgb(hex); return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255; };

/* ---------- puzzle generators ---------- */
const DIRS = { easy: [[0, 1], [1, 0]], medium: [[0, 1], [1, 0], [1, 1], [-1, 1]], hard: [[0, 1], [1, 0], [1, 1], [-1, 1], [0, -1], [-1, 0], [-1, -1], [1, -1]] };
function makeWordSearch(words, level, r) {
  const N = { easy: 10, medium: 13, hard: 15 }[level] || 13;
  const want = { easy: 9, medium: 12, hard: 15 }[level] || 12;
  const list = shuffle(r, words.map(cleanWord).filter(w => w.length >= 3 && w.length <= N)).slice(0, want).sort((a, b) => b.length - a.length);
  for (let attempt = 0; attempt < 30; attempt++) {
    const g = Array.from({ length: N }, () => Array(N).fill('')), placed = [];
    for (const w of list) {
      let ok = false;
      for (let t = 0; t < 300 && !ok; t++) {
        const [dr, dc] = pick(r, DIRS[level] || DIRS.medium), r0 = Math.floor(r() * N), c0 = Math.floor(r() * N);
        const r1 = r0 + dr * (w.length - 1), c1 = c0 + dc * (w.length - 1);
        if (r1 < 0 || r1 >= N || c1 < 0 || c1 >= N) continue;
        let fits = true;
        for (let i = 0; i < w.length; i++) { const ch = g[r0 + dr * i][c0 + dc * i]; if (ch && ch !== w[i]) { fits = false; break; } }
        if (!fits) continue;
        for (let i = 0; i < w.length; i++) g[r0 + dr * i][c0 + dc * i] = w[i];
        placed.push({ w, r0, c0, dr, dc }); ok = true;
      }
    }
    if (placed.length < list.length && attempt < 29) continue;
    const pool = level === 'hard' ? list.join('') : 'ABCDEFGHIJKLMNOPRSTUWY';
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) if (!g[i][j]) g[i][j] = pick(r, pool);
    return { N, grid: g, placed, words: placed.map(p => p.w).sort() };
  }
}

function makeCrossword(entries, count, r) {
  // entries: [[WORD, clue]]; greedy placement, the most crossings wins
  const S = 31, g = Array.from({ length: S }, () => Array(S).fill(null)), dirAt = Array.from({ length: S }, () => Array(S).fill(0));
  const list = shuffle(r, entries.map(([w, c]) => [cleanWord(w), c]).filter(([w]) => w.length >= 3 && w.length <= 11));
  list.sort((a, b) => b[0].length - a[0].length + (r() - 0.5) * 3);
  const placed = [];
  const can = (w, row, col, d) => { // d: 1 across, 2 down
    const dr = d === 2 ? 1 : 0, dc = d === 1 ? 1 : 0;
    const er = row + dr * (w.length - 1), ec = col + dc * (w.length - 1);
    if (row < 1 || col < 1 || er > S - 2 || ec > S - 2) return -1;
    if (g[row - dr][col - dc] || g[er + dr][ec + dc]) return -1;
    let cross = 0;
    for (let i = 0; i < w.length; i++) {
      const rr = row + dr * i, cc = col + dc * i, ch = g[rr][cc];
      if (ch) { if (ch !== w[i] || dirAt[rr][cc] & d) return -1; cross++; }
      else if (g[rr + dc][cc + dr] || g[rr - dc][cc - dr]) return -1;
    }
    return cross;
  };
  const bb = { r0: 99, r1: -1, c0: 99, c1: -1 };
  const put = (w, clue, row, col, d) => {
    for (let i = 0; i < w.length; i++) { const rr = row + (d === 2 ? i : 0), cc = col + (d === 1 ? i : 0); g[rr][cc] = w[i]; dirAt[rr][cc] |= d; }
    placed.push({ w, clue, row, col, d });
    bb.r0 = Math.min(bb.r0, row); bb.c0 = Math.min(bb.c0, col); bb.r1 = Math.max(bb.r1, row + (d === 2 ? w.length - 1 : 0)); bb.c1 = Math.max(bb.c1, col + (d === 1 ? w.length - 1 : 0));
  };
  for (const [w, clue] of list) {
    if (placed.length >= count) break;
    if (!placed.length) { put(w, clue, 15, 15 - Math.floor(w.length / 2), 1); continue; }
    let best = null;
    for (const p of placed) for (let i = 0; i < p.w.length; i++) for (let j = 0; j < w.length; j++) {
      if (p.w[i] !== w[j]) continue;
      const d = p.d === 1 ? 2 : 1, pr = p.row + (p.d === 2 ? i : 0), pc = p.col + (p.d === 1 ? i : 0);
      const row = d === 2 ? pr - j : pr, col = d === 1 ? pc - j : pc, sc = can(w, row, col, d);
      if (sc <= 0) continue;
      const er = row + (d === 2 ? w.length - 1 : 0), ec = col + (d === 1 ? w.length - 1 : 0);
      const grow = Math.max(0, bb.r0 - row) + Math.max(0, er - bb.r1) + Math.max(0, bb.c0 - col) + Math.max(0, ec - bb.c1);
      const score = sc * 3 - grow * 0.6 + r() * 0.8;
      if (!best || score > best.sc) best = { row, col, d, sc: score };
    }
    if (best) put(w, clue, best.row, best.col, best.d);
  }
  let r0 = S, c0 = S, r1 = 0, c1 = 0;
  for (let i = 0; i < S; i++) for (let j = 0; j < S; j++) if (g[i][j]) { r0 = Math.min(r0, i); r1 = Math.max(r1, i); c0 = Math.min(c0, j); c1 = Math.max(c1, j); }
  const starts = [...placed].sort((a, b) => a.row - b.row || a.col - b.col);
  const num = new Map(); let n = 0;
  for (const p of starts) { const k = p.row + ',' + p.col; if (!num.has(k)) num.set(k, ++n); p.n = num.get(k); }
  return { rows: r1 - r0 + 1, cols: c1 - c0 + 1, r0, c0, g, placed, nums: num };
}

function makeMaze(cols, rows, r) {
  const W = Array.from({ length: rows }, () => Array.from({ length: cols }, () => ({ n: 1, e: 1, s: 1, w: 1, v: 0 })));
  const stack = [[0, 0]]; W[0][0].v = 1;
  while (stack.length) {
    const [y, x] = stack[stack.length - 1];
    const nb = [[y - 1, x, 'n', 's'], [y + 1, x, 's', 'n'], [y, x + 1, 'e', 'w'], [y, x - 1, 'w', 'e']].filter(([yy, xx]) => yy >= 0 && yy < rows && xx >= 0 && xx < cols && !W[yy][xx].v);
    if (!nb.length) { stack.pop(); continue; }
    const [yy, xx, a, b] = pick(r, nb); W[y][x][a] = 0; W[yy][xx][b] = 0; W[yy][xx].v = 1; stack.push([yy, xx]);
  }
  W[0][0].n = 0; W[rows - 1][cols - 1].s = 0;
  // the way through, for the answer page
  const prev = new Map([['0,0', null]]), q = [[0, 0]];
  while (q.length) {
    const [y, x] = q.shift(); if (y === rows - 1 && x === cols - 1) break;
    for (const [yy, xx, wall] of [[y - 1, x, 'n'], [y + 1, x, 's'], [y, x + 1, 'e'], [y, x - 1, 'w']])
      if (yy >= 0 && yy < rows && xx >= 0 && xx < cols && !W[y][x][wall] && !prev.has(yy + ',' + xx)) { prev.set(yy + ',' + xx, [y, x]); q.push([yy, xx]); }
  }
  const path = []; let cur = [rows - 1, cols - 1];
  while (cur) { path.unshift(cur); cur = prev.get(cur[0] + ',' + cur[1]); }
  return { cols, rows, W, path };
}

function scrambleWord(w, r) { for (let i = 0; i < 20; i++) { const s = shuffle(r, [...w]).join(''); if (s !== w) return s; } return [...w].reverse().join(''); }

/* ---------- line motifs for patterns and mandalas (drawn with the current stroke) ---------- */
const MOTIFS = {
  flower(c, s) { for (let i = 0; i < 6; i++) { c.save(); c.rotate(i * Math.PI / 3); c.beginPath(); c.ellipse(0, -s * 0.28, s * 0.14, s * 0.24, 0, 0, Math.PI * 2); c.stroke(); c.restore(); } c.beginPath(); c.arc(0, 0, s * 0.1, 0, Math.PI * 2); c.stroke(); },
  daisy(c, s) { for (let i = 0; i < 10; i++) { c.save(); c.rotate(i * Math.PI / 5); c.beginPath(); c.ellipse(0, -s * 0.3, s * 0.07, s * 0.2, 0, 0, Math.PI * 2); c.stroke(); c.restore(); } c.beginPath(); c.arc(0, 0, s * 0.1, 0, Math.PI * 2); c.stroke(); },
  leaf(c, s) { c.beginPath(); c.moveTo(0, -s * 0.45); c.quadraticCurveTo(s * 0.32, 0, 0, s * 0.45); c.quadraticCurveTo(-s * 0.32, 0, 0, -s * 0.45); c.moveTo(0, -s * 0.35); c.lineTo(0, s * 0.42); c.stroke(); },
  heart(c, s) { c.beginPath(); c.moveTo(0, s * 0.38); c.bezierCurveTo(-s * 0.55, 0, -s * 0.35, -s * 0.45, 0, -s * 0.18); c.bezierCurveTo(s * 0.35, -s * 0.45, s * 0.55, 0, 0, s * 0.38); c.stroke(); },
  star(c, s) { c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? s * 0.18 : s * 0.42; c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } c.closePath(); c.stroke(); },
  drop(c, s) { c.beginPath(); c.moveTo(0, -s * 0.42); c.bezierCurveTo(s * 0.12, -s * 0.2, s * 0.3, 0, s * 0.3, s * 0.14); c.arc(0, s * 0.14, s * 0.3, 0, Math.PI); c.bezierCurveTo(-s * 0.3, 0, -s * 0.12, -s * 0.2, 0, -s * 0.42); c.stroke(); },
  diamond(c, s) { c.beginPath(); c.moveTo(0, -s * 0.42); c.lineTo(s * 0.3, 0); c.lineTo(0, s * 0.42); c.lineTo(-s * 0.3, 0); c.closePath(); c.moveTo(0, -s * 0.2); c.lineTo(s * 0.14, 0); c.lineTo(0, s * 0.2); c.lineTo(-s * 0.14, 0); c.closePath(); c.stroke(); },
  scallop(c, s) { c.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; c.moveTo(Math.cos(a) * s * 0.3 + Math.cos(a + 0.4) * s * 0.12, Math.sin(a) * s * 0.3 + Math.sin(a + 0.4) * s * 0.12); c.arc(Math.cos(a) * s * 0.3, Math.sin(a) * s * 0.3, s * 0.12, a + 0.4, a + 0.4 + Math.PI * 2); } c.stroke(); c.beginPath(); c.arc(0, 0, s * 0.16, 0, Math.PI * 2); c.stroke(); },
  swirl(c, s) { c.beginPath(); for (let t = 0; t < Math.PI * 5; t += 0.15) { const rr = s * 0.04 + t * s * 0.025; c.lineTo(Math.cos(t) * rr, Math.sin(t) * rr); } c.stroke(); },
  bud(c, s) { c.beginPath(); c.moveTo(0, s * 0.45); c.lineTo(0, -s * 0.02); c.stroke(); c.beginPath(); c.moveTo(0, -s * 0.02); c.bezierCurveTo(-s * 0.3, -s * 0.05, -s * 0.25, -s * 0.45, 0, -s * 0.42); c.bezierCurveTo(s * 0.25, -s * 0.45, s * 0.3, -s * 0.05, 0, -s * 0.02); c.stroke(); c.beginPath(); c.ellipse(-s * 0.13, s * 0.22, s * 0.12, s * 0.05, -0.5, 0, Math.PI * 2); c.stroke(); },
};
const THEME_MOTIFS = { paint: ['drop', 'flower', 'star', 'leaf', 'swirl'], knit: ['heart', 'diamond', 'scallop', 'flower', 'star'], garden: ['bud', 'leaf', 'daisy', 'flower', 'drop'], books: ['heart', 'star', 'leaf', 'swirl', 'flower'], bake: ['heart', 'scallop', 'star', 'daisy', 'swirl'], pottery: ['drop', 'scallop', 'diamond', 'leaf', 'swirl'], stitch: ['daisy', 'bud', 'leaf', 'heart', 'diamond'], films: ['star', 'diamond', 'heart', 'swirl', 'scallop'], games: ['diamond', 'heart', 'star', 'scallop', 'swirl'], christmas: ['star', 'heart', 'leaf', 'drop', 'diamond'], craft: ['flower', 'heart', 'star', 'swirl', 'leaf'] };

/* ---------- the sheets ---------- */
const SHEETS = [
  { id: 'colour', group: 'Colour in', name: 'Colouring pages', blurb: 'Letterstage paintings as line art, one picture a page', icon: '🎨' },
  { id: 'cbn', group: 'Colour in', name: 'Colour by number', blurb: 'Numbered shapes with a painted colour key', icon: '1' },
  { id: 'mandala', group: 'Colour in', name: 'Mandala', blurb: 'A calm round pattern, new every time', icon: '✿' },
  { id: 'pattern', group: 'Colour in', name: 'Pattern sheet', blurb: 'Rows of little motifs to fill with colour', icon: '❀' },
  { id: 'wordsearch', group: 'Puzzles', name: 'Word search', blurb: 'Hobby words hidden in a grid', icon: 'W' },
  { id: 'crossword', group: 'Puzzles', name: 'Crossword', blurb: 'A small crossword with themed clues', icon: '#' },
  { id: 'scramble', group: 'Puzzles', name: 'Word scramble', blurb: 'Unscramble the hobby words', icon: 'A' },
  { id: 'secret', group: 'Puzzles', name: 'Secret message', blurb: 'Crack the number code', icon: '?' },
  { id: 'maze', group: 'Puzzles', name: 'Maze', blurb: 'Find the way from one painting to the other', icon: '⌗' },
  { id: 'trivia', group: 'Party games', name: 'Trivia quiz', blurb: 'Eight questions for teams or tables', icon: 'Q' },
  { id: 'bingo', group: 'Party games', name: 'Hobby night bingo', blurb: 'Spot it happening, five in a row wins. A different card for every guest', icon: 'B' },
  { id: 'findwho', group: 'Party games', name: 'Find someone who', blurb: 'An icebreaker to get everyone talking', icon: '☺' },
  { id: 'doodle', group: 'Make & keep', name: 'Doodle prompts', blurb: 'Six boxes with something to draw in each', icon: '✎' },
  { id: 'notes', group: 'Make & keep', name: 'Project notes', blurb: 'A page to note what you made and how', icon: '✓' },
];
const SHEET = Object.fromEntries(SHEETS.map(s => [s.id, s]));

const INSTR = {
  colour: 'Colour it any way you like. The little painting shows how Letterstage painted it.',
  cbn: 'Colour each shape in the colour of its number. Leave the shapes without a number white.',
  mandala: 'Start in the middle and work your way out. There are no wrong colours.',
  pattern: 'Fill the motifs and the spaces around them with colour and pattern.',
  wordsearch: { easy: 'The words run across and down.', medium: 'The words run across, down and diagonally.', hard: 'The words run in every direction, even backwards.' },
  crossword: 'Every answer is something from tonight.',
  scramble: 'Put the letters back in order to find each word.',
  secret: 'Each number stands for a letter. Use the key to read the message.',
  maze: 'Find your way from start to finish without crossing a line.',
  trivia: 'Write your answers on the lines. One point for every right answer.',
  bingo: 'Spot each thing happening and write who did it in the square. Five in a row wins!',
  findwho: 'Find someone who fits each square and ask them to sign it. No one can sign twice.',
  doodle: 'Draw something in every box. Quick and silly is perfect.',
  notes: 'Keep a note of what you made tonight.',
};

/* Build the list of pages for the whole download. */
function buildPages(S) {
  const T = HOBBY_THEMES.find(t => t.id === S.theme) || HOBBY_THEMES[0];
  const names = S.names.filter(Boolean);
  const packs = names.length ? names.map((n, i) => ({ name: n, i })) : Array.from({ length: S.vary ? Math.max(1, S.guests) : 1 }, (_, i) => ({ name: '', i }));
  const pages = [], answers = [];
  const words = S.words.length >= 6 ? S.words : Object.keys(T.clues);
  const entries = Object.entries(T.clues);
  for (const pack of packs) {
    const seedFor = id => hashStr(`${S.seed}|${S.theme}|${id}|${S.vary ? pack.i : 0}`);
    const label = !S.vary ? '' : names.length ? pack.name : `Pack ${pack.i + 1}`;
    const showAns = S.answers && (pack.i === 0 || S.vary);
    for (const id of S.sheets) {
      const o = S.opt[id] || {}, r = rng(seedFor(id));
      const base = { sheet: id, guest: pack.name, T };
      if (id === 'colour') for (const pic of (o.pics?.length ? o.pics : T.art.slice(0, 2))) pages.push({ ...base, pic, guide: o.guide !== false });
      else if (id === 'cbn') for (const pic of (o.pics?.length ? o.pics : [T.art[0]])) pages.push({ ...base, pic });
      else if (id === 'mandala') for (let k = 0; k < (o.count || 1); k++) pages.push({ ...base, seed: seedFor('m' + k), detail: o.detail || 'medium' });
      else if (id === 'pattern') pages.push({ ...base, seed: seedFor('p'), size: o.size || 'medium' });
      else if (id === 'wordsearch') { const ws = makeWordSearch(words, o.level || 'medium', r); pages.push({ ...base, ws, level: o.level || 'medium' }); if (showAns) answers.push({ ...base, ws, answer: true, label }); }
      else if (id === 'crossword') { const cw = makeCrossword(entries, o.size === 'small' ? 7 : o.size === 'large' ? 13 : 10, r); pages.push({ ...base, cw }); if (showAns) answers.push({ ...base, cw, answer: true, label }); }
      else if (id === 'scramble') { const list = shuffle(r, words.map(cleanWord).filter(w => w.length >= 4 && w.length <= 10)).slice(0, 12).map(w => ({ w, s: scrambleWord(w, r) })); pages.push({ ...base, list }); if (showAns) answers.push({ ...base, list, answer: true, label }); }
      else if (id === 'secret') {
        const msg = cleanWordKeepSpaces(o.message || T.secret), key = o.tricky ? shuffle(r, [...Array(26)].map((_, i) => i + 1)) : [...Array(26)].map((_, i) => i + 1);
        pages.push({ ...base, msg, key }); if (showAns) answers.push({ ...base, msg, key, answer: true, label });
      }
      else if (id === 'maze') { const [c, rr] = { easy: [10, 12], medium: [16, 19], hard: [24, 29] }[o.level || 'medium']; const mz = makeMaze(c, rr, r); pages.push({ ...base, mz }); if (showAns) answers.push({ ...base, mz, answer: true, label }); }
      else if (id === 'trivia') { const qs = (S.vary ? shuffle(r, T.trivia) : T.trivia).slice(0, 8); pages.push({ ...base, qs }); if (showAns && pack.i === 0) answers.push({ ...base, qs, answer: true, label: '' }); }
      else if (id === 'findwho') { const items = [...shuffle(r, T.findwho).slice(0, 8), ...shuffle(r, HOBBY_GENERAL.findwho).slice(0, 8)]; pages.push({ ...base, items: shuffle(r, items) }); }
      else if (id === 'doodle') pages.push({ ...base, items: T.doodles });
      else if (id === 'notes') pages.push({ ...base });
    }
  }
  // bingo: one card per guest, two to a page, printed as one set for the host to hand out
  if (S.sheets.includes('bingo')) {
    const n = names.length || Math.max(2, S.guests), cards = [];
    for (let i = 0; i < n; i++) {
      const r = rng(hashStr(`${S.seed}|${S.theme}|bingo|${i}`));
      const sq = shuffle(r, [...shuffle(r, T.bingo).slice(0, 12), ...shuffle(r, HOBBY_GENERAL.bingo).slice(0, 12)]);
      sq.splice(12, 0, null); cards.push({ name: names[i] || '', sq });
    }
    for (let i = 0; i < cards.length; i += 2) pages.push({ sheet: 'bingo', T, cards: cards.slice(i, i + 2) });
  }
  return [...pages, ...answers];
}
function cleanWordKeepSpaces(s) { return String(s).toUpperCase().normalize('NFD').replace(/[^A-Z ]/g, '').replace(/\s+/g, ' ').trim() || 'HELLO'; }

function pageImages(p) {
  const out = [], T = p.T;
  if (p.pic) { out.push(lineSrc(p.pic), paintSrc(p.pic)); }
  out.push(paintSrc(T.art[0]), paintSrc(T.art[1]), lineSrc(T.art[0]), lineSrc(T.art[1]));
  return out;
}

/* ---------- drawing ---------- */
function drawPage(c, p, P) {
  // P: { w, h, ink, night, host, date }
  const T = p.T, A = P.ink ? '#1d1d1d' : T.accent, tint = P.ink ? '#f1f1f1' : softTint(T.tint), m = 12;
  c.fillStyle = '#fff'; c.fillRect(0, 0, P.w, P.h);
  const def = SHEET[p.sheet];
  let title = def.name, sub = typeof INSTR[p.sheet] === 'object' ? INSTR[p.sheet][p.level] : INSTR[p.sheet];
  if (p.sheet === 'bingo') title = 'Hobby night bingo';
  if (p.sheet === 'notes') title = 'My project notes';
  if (p.sheet === 'colour') title = 'Colour me in';
  if (p.answer) { title = 'Answers · ' + def.name + (p.label ? ' · ' + p.label : ''); sub = ''; }
  const compact = p.sheet === 'colour' || p.sheet === 'cbn' || p.sheet === 'mandala';
  const artId = p.pic && p.sheet === 'colour' && p.guide ? p.pic : (p.sheet === 'cbn' ? p.pic : T.art[p.answer ? 1 : 0]);
  const artSize = compact ? 26 : 34;
  // header art: the painting (or its line art on ink saver), top right
  const artImg = P.ink && !(p.sheet === 'cbn' || (p.sheet === 'colour' && p.guide)) ? IMGS[lineSrc(artId)] : IMGS[paintSrc(artId)];
  const ab = fitImg(c, artImg, P.w - m - artSize, m - 2, artSize, artSize, 'r');
  if (ab && (p.sheet === 'colour' && p.guide || p.sheet === 'cbn')) {
    font(c, 2.3, { weight: 500 }); spaced(c, 0.25); c.fillStyle = '#8a8a8a'; c.textAlign = 'center';
    c.fillText(p.sheet === 'cbn' ? 'FINISHED' : 'COLOUR GUIDE', ab.x + ab.w / 2, ab.y + ab.h + 3); c.textAlign = 'left'; spaced(c, 0);
  }
  const tw = P.w - 2 * m - artSize - 6;
  let y = m + 2;
  const kicker = [P.night || T.name, P.host ? 'Hosted by ' + P.host : '', P.date].filter(Boolean).join('  ·  ').toUpperCase();
  font(c, 2.5, { weight: 600 }); spaced(c, 0.35); c.fillStyle = A; c.textBaseline = 'alphabetic';
  c.fillText(kicker, m, y + 2.5, tw); spaced(c, 0);
  y += 2.5 + (compact ? 9 : 11);
  font(c, compact ? 9.5 : 11.5, { fam: 'Cormorant Garamond', weight: 500, italic: true }); c.fillStyle = P.ink ? '#111' : '#13286B';
  c.fillText(title, m, y, tw);
  if (sub) { y += 6; font(c, 3.1); c.fillStyle = '#555'; for (const l of wrap(c, sub, tw)) { c.fillText(l, m, y); y += 4.2; } y -= 4.2; }
  // name line (not on the bingo set, which names each card, or on answer pages)
  if (!p.answer && p.sheet !== 'bingo') {
    y += compact ? 7 : 9; font(c, 2.6, { weight: 600 }); spaced(c, 0.3); c.fillStyle = '#777'; c.fillText('NAME', m, y); spaced(c, 0);
    writeLine(c, m + 11, y + 0.6, 62, P.ink);
    if (p.guest) { font(c, 6.5, { fam: 'Caveat', weight: 600 }); c.fillStyle = A; c.fillText(p.guest, m + 13, y - 0.4, 60); }
  }
  const top = Math.max(y + 6, m + artSize + (compact ? 5 : 4));
  c.strokeStyle = A; c.globalAlpha = 0.35; c.lineWidth = 0.3; c.beginPath(); c.moveTo(m, top - 3); c.lineTo(P.w - m, top - 3); c.stroke(); c.globalAlpha = 1;
  // footer
  font(c, 2.3); spaced(c, 0.2); c.fillStyle = '#9a9a9a'; c.textAlign = 'center'; c.fillText('Made with Letterstage  ·  letterstage.com', P.w / 2, P.h - 6.5); c.textAlign = 'left'; spaced(c, 0);
  const box = { x: m, y: top, w: P.w - 2 * m, h: P.h - 11 - top };
  (DRAW[p.sheet] || (() => { }))(c, p, box, { ...P, A, tint });
}

const DRAW = {
  colour(c, p, b) { fitImg(c, IMGS[lineSrc(p.pic)], b.x + 4, b.y + 2, b.w - 8, b.h - 4); },

  cbn(c, p, b, P) {
    const meta = window.HOBBY_ART?.[p.pic], img = IMGS[lineSrc(p.pic)];
    const keyH = 17, r = fitImg(c, img, b.x + 4, b.y + 1, b.w - 8, b.h - keyH - 4);
    if (!meta || !r) return;
    const light = meta.cols.map(h => lum(h) > 0.9), used = [...new Set(meta.spots.map(s => s[2]))].filter(k => !light[k]).sort((a, z) => lum(meta.cols[a]) - lum(meta.cols[z]));
    const num = new Map(used.map((k, i) => [k, i + 1]));
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#4a4a4a';
    for (const [x, y, k, rr] of meta.spots) {
      if (!num.has(k)) continue;
      const rad = rr * r.w; if (rad < 1.5) continue;
      font(c, Math.min(4.2, Math.max(2.2, rad * 0.9)), { weight: 500 }); c.fillText(num.get(k), r.x + x * r.w, r.y + y * r.h);
    }
    c.textBaseline = 'alphabetic'; c.textAlign = 'left';
    // the key
    const ky = b.y + b.h - keyH + 4, per = Math.min(36, b.w / Math.max(1, used.length));
    let x = b.x + (b.w - per * used.length) / 2;
    for (const k of used) {
      c.fillStyle = meta.cols[k]; c.beginPath(); c.arc(x + 4, ky + 4, 3.6, 0, Math.PI * 2); c.fill(); c.strokeStyle = '#555'; c.lineWidth = 0.2; c.stroke();
      font(c, 3.4, { weight: 600 }); c.fillStyle = lum(meta.cols[k]) < 0.5 ? '#fff' : '#222'; c.textAlign = 'center'; c.fillText(num.get(k), x + 4, ky + 5.2); c.textAlign = 'left';
      font(c, 3); c.fillStyle = '#444'; c.fillText(colourName(meta.cols[k]), x + 9.5, ky + 5.1, per - 11); x += per;
    }
  },

  mandala(c, p, b) {
    const r = rng(p.seed), cx = b.x + b.w / 2, cy = b.y + b.h / 2 + 1, R = Math.min(b.w, b.h) / 2 - 3;
    const rings = { simple: 4, medium: 6, detailed: 9 }[p.detail] || 6, mult = { simple: 1, medium: 1.4, detailed: 2 }[p.detail] || 1.4;
    c.strokeStyle = '#2a2a2a'; c.lineWidth = p.detail === 'detailed' ? 0.3 : 0.4; c.lineJoin = 'round';
    const radii = [R * 0.13]; for (let i = 1; i <= rings; i++) radii.push(R * 0.13 + (R * 0.87) * Math.pow(i / rings, 0.85));
    c.save(); c.translate(cx, cy);
    MOTIFS[pick(r, ['flower', 'daisy', 'scallop', 'star'])](c, radii[0] * 2);
    for (let i = 0; i < rings; i++) {
      const r0 = radii[i], r1 = radii[i + 1], mid = (r0 + r1) / 2, band = r1 - r0;
      const n = Math.max(6, Math.round((2 * Math.PI * mid) / (band * 1.1) / 2) * 2 * (r() < 0.5 ? 1 : 1) * (mult > 1.5 ? 1 : 1));
      const kind = pick(r, ['petal', 'petal', 'scallop', 'arch', 'dots', 'leafs', 'tri', 'double']);
      c.beginPath(); c.arc(0, 0, r1, 0, Math.PI * 2); c.stroke();
      for (let k = 0; k < n; k++) {
        const a = k * 2 * Math.PI / n, a2 = (k + 1) * 2 * Math.PI / n, am = (a + a2) / 2;
        c.beginPath();
        if (kind === 'petal') { c.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); c.quadraticCurveTo(Math.cos(am) * (r1 + band * 0.25), Math.sin(am) * (r1 + band * 0.25), Math.cos(a2) * r0, Math.sin(a2) * r0); if (mult > 1) { c.moveTo(Math.cos(am) * r0, Math.sin(am) * r0); c.lineTo(Math.cos(am) * (r0 + band * 0.6), Math.sin(am) * (r0 + band * 0.6)); } }
        else if (kind === 'scallop') { c.arc(Math.cos(am) * r0, Math.sin(am) * r0, Math.min(band * 0.9, mid * Math.PI / n), am - Math.PI / 2, am + Math.PI / 2); }
        else if (kind === 'arch') { c.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); c.lineTo(Math.cos(a) * (r0 + band * 0.55), Math.sin(a) * (r0 + band * 0.55)); c.quadraticCurveTo(Math.cos(am) * r1, Math.sin(am) * r1, Math.cos(a2) * (r0 + band * 0.55), Math.sin(a2) * (r0 + band * 0.55)); if (mult > 1) { c.moveTo(Math.cos(am) * (r0 + band * 0.45), Math.sin(am) * (r0 + band * 0.45)); c.arc(Math.cos(am) * (r0 + band * 0.45), Math.sin(am) * (r0 + band * 0.45), band * 0.12, 0, Math.PI * 2); } }
        else if (kind === 'dots') { const rr = Math.min(band * 0.3, mid * Math.PI / n * 0.7); c.moveTo(Math.cos(am) * mid + rr, Math.sin(am) * mid); c.arc(Math.cos(am) * mid, Math.sin(am) * mid, rr, 0, Math.PI * 2); if (mult > 1 && rr > 1.2) { c.moveTo(Math.cos(am) * mid + rr * 0.45, Math.sin(am) * mid); c.arc(Math.cos(am) * mid, Math.sin(am) * mid, rr * 0.45, 0, Math.PI * 2); } }
        else if (kind === 'leafs') { c.save(); c.rotate(am + Math.PI / 2); c.translate(0, -mid); MOTIFS.leaf(c, band * 0.95); c.restore(); }
        else if (kind === 'tri') { c.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); c.lineTo(Math.cos(am) * r1, Math.sin(am) * r1); c.lineTo(Math.cos(a2) * r0, Math.sin(a2) * r0); }
        else { c.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); c.bezierCurveTo(Math.cos(a) * r1, Math.sin(a) * r1, Math.cos(am) * r1, Math.sin(am) * r1, Math.cos(am) * (r0 + band * 0.4), Math.sin(am) * (r0 + band * 0.4)); c.bezierCurveTo(Math.cos(am) * r1, Math.sin(am) * r1, Math.cos(a2) * r1, Math.sin(a2) * r1, Math.cos(a2) * r0, Math.sin(a2) * r0); }
        c.stroke();
      }
    }
    c.restore();
  },

  pattern(c, p, b) {
    const r = rng(p.seed), set = THEME_MOTIFS[p.T.id] || Object.keys(MOTIFS), s = { small: 16, medium: 22, large: 30 }[p.size] || 22;
    const cols = Math.floor(b.w / s), rows = Math.floor(b.h / s), ox = b.x + (b.w - cols * s) / 2 + s / 2, oy = b.y + (b.h - rows * s) / 2 + s / 2;
    c.strokeStyle = '#2a2a2a'; c.lineWidth = 0.4; c.lineJoin = 'round'; c.lineCap = 'round';
    for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) {
      const name = set[(i + j * 2) % set.length], x = ox + j * s + (i % 2 ? s / 2 : 0); if (x > b.x + b.w - s / 2 + 0.1) continue;
      c.save(); c.translate(x, oy + i * s); c.rotate((r() - 0.5) * 0.5); MOTIFS[name](c, s * 0.78); c.restore();
      if (r() < 0.5) { c.beginPath(); c.arc(x + s / 2 * (i % 2 ? -1 : 1), oy + i * s + s / 2, 0.6, 0, Math.PI * 2); c.stroke(); }
    }
  },

  wordsearch(c, p, b, P) {
    const { N, grid, words, placed } = p.ws, listH = Math.ceil(words.length / 3) * 7 + 8;
    const size = Math.min(b.w, b.h - listH - 4), cell = size / N, gx = b.x + (b.w - size) / 2, gy = b.y + 1;
    rrect(c, gx - 3, gy - 3, size + 6, size + 6, 4); c.fillStyle = P.tint; c.fill();
    if (p.answer) {
      c.strokeStyle = P.A; c.lineWidth = cell * 0.08; c.globalAlpha = 0.75; c.lineCap = 'round';
      for (const q of placed) {
        const x0 = gx + (q.c0 + 0.5) * cell, y0 = gy + (q.r0 + 0.5) * cell, x1 = x0 + q.dc * (q.w.length - 1) * cell, y1 = y0 + q.dr * (q.w.length - 1) * cell;
        c.save(); c.translate(x0, y0); c.rotate(Math.atan2(y1 - y0, x1 - x0)); rrect(c, -cell * 0.42, -cell * 0.38, Math.hypot(x1 - x0, y1 - y0) + cell * 0.84, cell * 0.76, cell * 0.38); c.stroke(); c.restore();
      }
      c.globalAlpha = 1;
    }
    font(c, cell * 0.52, { weight: 500 }); c.fillStyle = '#1f1f1f'; c.textAlign = 'center'; c.textBaseline = 'middle';
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) c.fillText(grid[i][j], gx + (j + 0.5) * cell, gy + (i + 0.55) * cell);
    c.textBaseline = 'alphabetic'; c.textAlign = 'left';
    if (p.answer) return;
    let y = gy + size + 12; const colW = b.w / 3;
    words.forEach((w, i) => {
      const x = b.x + (i % 3) * colW + 6, yy = y + Math.floor(i / 3) * 7;
      c.strokeStyle = '#888'; c.lineWidth = 0.25; rrect(c, x, yy - 3.2, 3.4, 3.4, 0.6); c.stroke();
      font(c, 3.6, { weight: 500 }); spaced(c, 0.35); c.fillStyle = '#222'; c.fillText(w, x + 6, yy); spaced(c, 0);
    });
  },

  crossword(c, p, b, P) {
    const cw = p.cw, across = cw.placed.filter(q => q.d === 1).sort((a, z) => a.n - z.n), down = cw.placed.filter(q => q.d === 2).sort((a, z) => a.n - z.n);
    const clueLines = Math.max(across.length, down.length) * 5.2 + 12;
    const cell = Math.min(9, b.w / cw.cols, (p.answer ? b.h : b.h - clueLines - 6) / cw.rows), gw = cell * cw.cols, gx = b.x + (b.w - gw) / 2, gy = b.y + 2;
    for (let i = 0; i < cw.rows; i++) for (let j = 0; j < cw.cols; j++) {
      const ch = cw.g[cw.r0 + i][cw.c0 + j]; if (!ch) continue;
      const x = gx + j * cell, y = gy + i * cell;
      c.fillStyle = '#fff'; c.fillRect(x, y, cell, cell); c.strokeStyle = '#333'; c.lineWidth = 0.3; c.strokeRect(x, y, cell, cell);
      const n = cw.nums.get((cw.r0 + i) + ',' + (cw.c0 + j));
      if (n) { font(c, cell * 0.27, { weight: 500 }); c.fillStyle = '#333'; c.fillText(n, x + cell * 0.08, y + cell * 0.3); }
      if (p.answer) { font(c, cell * 0.5, { weight: 500 }); c.fillStyle = P.A; c.textAlign = 'center'; c.fillText(ch, x + cell / 2, y + cell * 0.72); c.textAlign = 'left'; }
    }
    if (p.answer) return;
    let y = gy + cw.rows * cell + 10; const colW = (b.w - 8) / 2;
    for (const [k, list] of [[0, across], [1, down]]) {
      const x = b.x + k * (colW + 8); let yy = y;
      font(c, 2.8, { weight: 600 }); spaced(c, 0.4); c.fillStyle = P.A; c.fillText(k ? 'DOWN' : 'ACROSS', x, yy); spaced(c, 0); yy += 6;
      for (const q of list) {
        font(c, 3.2, { weight: 600 }); c.fillStyle = '#222'; c.fillText(q.n, x, yy);
        font(c, 3.2); const t = `${q.clue} (${q.w.length})`, ls = wrap(c, t, colW - 7);
        ls.forEach((l, i) => c.fillText(l, x + 6, yy + i * 4.2)); yy += Math.max(1, ls.length) * 4.2 + 1;
      }
    }
  },

  scramble(c, p, b, P) {
    const colW = (b.w - 10) / 2, rowH = Math.min(30, (b.h - 8) / 6);
    p.list.forEach((it, i) => {
      const x = b.x + (i % 2) * (colW + 10), y = b.y + 6 + Math.floor(i / 2) * rowH;
      font(c, 3, { weight: 600 }); c.fillStyle = P.A; c.fillText(String(i + 1).padStart(2, '0'), x, y);
      font(c, 5, { weight: 500 }); spaced(c, 1.1); c.fillStyle = '#222'; c.fillText(p.answer ? it.w : it.s, x + 8, y + 0.4, colW - 10); spaced(c, 0);
      if (!p.answer) { writeLine(c, x + 8, y + 9.5, colW - 22, P.ink); font(c, 2.8); c.fillStyle = '#888'; c.fillText(`${it.w.length} letters`, x + colW - 12, y + 9.5); }
    });
  },

  secret(c, p, b, P) {
    const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', kw = b.w / 13, code = new Map([...letters].map((ch, i) => [ch, p.key[i]]));
    if (!p.answer) {
      font(c, 2.8, { weight: 600 }); spaced(c, 0.4); c.fillStyle = P.A; c.fillText('THE KEY', b.x, b.y + 3); spaced(c, 0);
      for (let i = 0; i < 26; i++) {
        const x = b.x + (i % 13) * kw, y = b.y + 6 + Math.floor(i / 13) * 15;
        rrect(c, x + 0.8, y, kw - 1.6, 13, 1.6); c.fillStyle = P.tint; c.fill();
        c.textAlign = 'center'; font(c, 4.2, { weight: 600 }); c.fillStyle = '#222'; c.fillText(letters[i], x + kw / 2, y + 5.6);
        font(c, 3.6); c.fillStyle = P.A; c.fillText(code.get(letters[i]), x + kw / 2, y + 11); c.textAlign = 'left';
      }
    }
    const words = p.msg.split(' '), bw = Math.min(14, b.w / 12), gap = bw * 0.7;
    // lay the words out in lines first, so the message can sit centred in the space
    const lines = [[]]; let lw = 0;
    for (const w of words) { const ww = w.length * bw; if (lw && lw + ww > b.w) { lines.push([]); lw = 0; } lines[lines.length - 1].push(w); lw += ww + gap; }
    const lineH = bw + 16, areaY = b.y + (p.answer ? 4 : 44), areaH = p.answer ? lines.length * lineH : Math.min(b.h - 44 - 60, b.h * 0.42);
    let y = areaY + Math.max(0, (areaH - lines.length * lineH) / 2) + 4, x;
    if (!p.answer) {
      font(c, 2.8, { weight: 600 }); spaced(c, 0.4); c.fillStyle = P.A; c.fillText('THE MESSAGE', b.x, areaY + 2); spaced(c, 0);
    }
    for (const line of lines) {
      const tot = line.reduce((t, w) => t + w.length * bw, 0) + gap * (line.length - 1);
      x = b.x + (b.w - tot) / 2;
      for (const w of line) {
        for (const ch of w) {
          c.strokeStyle = '#444'; c.lineWidth = 0.3; c.beginPath(); c.moveTo(x + 1, y + bw); c.lineTo(x + bw - 1, y + bw); c.stroke();
          c.textAlign = 'center';
          if (p.answer) { font(c, bw * 0.6, { weight: 500 }); c.fillStyle = P.A; c.fillText(ch, x + bw / 2, y + bw * 0.8); }
          font(c, 3.6, { weight: 500 }); c.fillStyle = '#555'; c.fillText(code.get(ch), x + bw / 2, y + bw + 5); c.textAlign = 'left';
          x += bw;
        }
        x += gap;
      }
      y += lineH;
    }
    if (p.answer) return;
    // room to write a reply in code for a friend to crack
    let yy = areaY + areaH + 14;
    font(c, 2.8, { weight: 600 }); spaced(c, 0.4); c.fillStyle = P.A; c.fillText('NOW WRITE A SECRET MESSAGE FOR SOMEONE ELSE', b.x, yy); spaced(c, 0);
    for (yy += 12; yy < b.y + b.h - 2; yy += 12) writeLine(c, b.x, yy, b.w, P.ink);
  },

  maze(c, p, b, P) {
    const icon = 22, { cols, rows, W, path } = p.mz, cell = Math.min(b.w / cols, (b.h - 2 * icon - 6) / rows), mw = cell * cols, mh = cell * rows;
    const gx = b.x + (b.w - mw) / 2, gy = b.y + icon + 3 + (b.h - 2 * icon - 6 - mh) / 2;
    const src = P.ink ? lineSrc : paintSrc;
    fitImg(c, IMGS[src(p.T.art[0])], gx - 2, gy - icon - 2, icon, icon);
    fitImg(c, IMGS[src(p.T.art[1])], gx + mw - icon + 2, gy + mh + 2, icon, icon);
    font(c, 3, { weight: 600 }); spaced(c, 0.4); c.fillStyle = P.A;
    c.fillText('START ↓', gx + icon + 1, gy - 3);
    c.textAlign = 'right'; c.fillText('↑ FINISH', gx + mw - icon - 1, gy + mh + 6); c.textAlign = 'left'; spaced(c, 0);
    c.strokeStyle = '#222'; c.lineWidth = Math.max(0.35, cell * 0.06); c.lineCap = 'round'; c.beginPath();
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      const X = gx + x * cell, Y = gy + y * cell, w = W[y][x];
      if (w.n) { c.moveTo(X, Y); c.lineTo(X + cell, Y); } if (w.w) { c.moveTo(X, Y); c.lineTo(X, Y + cell); }
      if (y === rows - 1 && w.s) { c.moveTo(X, Y + cell); c.lineTo(X + cell, Y + cell); } if (x === cols - 1 && w.e) { c.moveTo(X + cell, Y); c.lineTo(X + cell, Y + cell); }
    }
    c.stroke();
    if (p.answer) { c.strokeStyle = P.A; c.lineWidth = cell * 0.25; c.lineJoin = 'round'; c.beginPath(); c.moveTo(gx + cell / 2, gy - cell * 0.6); for (const [y, x] of path) c.lineTo(gx + (x + 0.5) * cell, gy + (y + 0.5) * cell); c.lineTo(gx + mw - cell / 2, gy + mh + cell * 0.6); c.stroke(); }
  },

  trivia(c, p, b, P) {
    let y = b.y + 4;
    if (!p.answer) { font(c, 2.6, { weight: 600 }); spaced(c, 0.3); c.fillStyle = '#777'; c.fillText('TEAM OR TABLE', b.x, y); spaced(c, 0); writeLine(c, b.x + 30, y + 0.6, 70, P.ink); y += 10; }
    const step = (b.h - (y - b.y)) / p.qs.length;
    p.qs.forEach(([q, a], i) => {
      rrect(c, b.x, y - 4.6, 7, 7, 3.5); c.fillStyle = P.tint; c.fill();
      font(c, 3.4, { weight: 600 }); c.fillStyle = P.A; c.textAlign = 'center'; c.fillText(i + 1, b.x + 3.5, y + 0.6); c.textAlign = 'left';
      font(c, 3.8, { weight: 500 }); c.fillStyle = '#222'; const ls = wrap(c, q, b.w - 12); ls.forEach((l, k) => c.fillText(l, b.x + 11, y + k * 5));
      const ay = y + ls.length * 5 + (p.answer ? 0 : 5);
      if (p.answer) { font(c, 4.6, { fam: 'Caveat', weight: 600 }); c.fillStyle = P.A; c.fillText(a, b.x + 11, ay + 0.5); }
      else writeLine(c, b.x + 11, ay, b.w - 11, P.ink);
      y += p.answer ? Math.min(step, 16) : step;
    });
  },

  bingo(c, p, b, P) {
    const ch = (b.h - 6) / 2;
    p.cards.forEach((card, k) => {
      const y0 = b.y + k * (ch + 6), letters = 'BINGO', cellW = Math.min(b.w / 5, 36), cellH = (ch - 22) / 5, size = cellW * 5, gx = b.x + (b.w - size) / 2, cell = cellW;
      font(c, 2.6, { weight: 600 }); spaced(c, 0.3); c.fillStyle = '#777'; c.fillText('NAME', gx, y0 + 4); spaced(c, 0); writeLine(c, gx + 11, y0 + 4.6, 62, P.ink);
      if (card.name) { font(c, 6.5, { fam: 'Caveat', weight: 600 }); c.fillStyle = P.A; c.fillText(card.name, gx + 13, y0 + 3.6, 60); }
      const hy = y0 + 9;
      for (let j = 0; j < 5; j++) {
        rrect(c, gx + j * cell + 0.6, hy, cell - 1.2, 10, 2); c.fillStyle = P.ink ? '#e8e8e8' : P.A; c.fill();
        font(c, 7, { fam: 'Cormorant Garamond', weight: 500, italic: true }); c.fillStyle = P.ink ? '#111' : '#fff'; c.textAlign = 'center'; c.fillText(letters[j], gx + j * cell + cell / 2, hy + 7.6); c.textAlign = 'left';
      }
      const gy = hy + 12;
      for (let i = 0; i < 25; i++) {
        const x = gx + (i % 5) * cell, y = gy + Math.floor(i / 5) * cellH, t = card.sq[i];
        c.strokeStyle = '#444'; c.lineWidth = 0.3; c.strokeRect(x, y, cell, cellH);
        if (t === null) {
          if (!P.ink) { c.fillStyle = P.tint; c.fillRect(x + 0.4, y + 0.4, cell - 0.8, cellH - 0.8); }
          fitImg(c, IMGS[(P.ink ? lineSrc : paintSrc)(p.T.art[0])], x + 3, y + 2, cell - 6, cellH - 9);
          font(c, 2.8, { weight: 600 }); spaced(c, 0.4); c.fillStyle = P.A; c.textAlign = 'center'; c.fillText('FREE', x + cell / 2, y + cellH - 2.5); c.textAlign = 'left'; spaced(c, 0);
          continue;
        }
        font(c, 3); c.fillStyle = '#222'; c.textAlign = 'center';
        const ls = wrap(c, t, cell - 4).slice(0, 3); ls.forEach((l, q) => c.fillText(l, x + cell / 2, y + 4.6 + q * 3.7));
        c.textAlign = 'left'; writeLine(c, x + 2.5, y + cellH - 3, cell - 5, P.ink);
      }
      if (k === 0 && p.cards.length > 1) { c.setLineDash([1.2, 1.2]); c.strokeStyle = '#bbb'; c.lineWidth = 0.2; c.beginPath(); c.moveTo(b.x - 6, y0 + ch + 3); c.lineTo(b.x + b.w + 6, y0 + ch + 3); c.stroke(); c.setLineDash([]); }
    });
  },

  findwho(c, p, b, P) {
    const n = 4, cw = b.w / n, chh = (b.h - 2) / n;
    p.items.slice(0, 16).forEach((t, i) => {
      const x = b.x + (i % n) * cw, y = b.y + Math.floor(i / n) * chh;
      rrect(c, x + 1, y + 1, cw - 2, chh - 2, 3); if (!P.ink && (i + Math.floor(i / n)) % 2 === 0) { c.fillStyle = P.tint; c.fill(); } c.strokeStyle = '#555'; c.lineWidth = 0.25; c.stroke();
      font(c, 2.4, { weight: 600 }); spaced(c, 0.3); c.fillStyle = P.A; c.fillText('FIND SOMEONE WHO', x + 4, y + 7); spaced(c, 0);
      font(c, 4.6, { fam: 'Cormorant Garamond', weight: 500, italic: true }); c.fillStyle = '#1d1d1d';
      wrap(c, t.charAt(0).toLowerCase() + t.slice(1), cw - 8).slice(0, 4).forEach((l, q) => c.fillText(l, x + 4, y + 13.5 + q * 5));
      writeLine(c, x + 4, y + chh - 7, cw - 8, P.ink);
    });
  },

  doodle(c, p, b, P) {
    const cw = (b.w - 6) / 2, chh = (b.h - 12) / 3;
    p.items.slice(0, 6).forEach((t, i) => {
      const x = b.x + (i % 2) * (cw + 6), y = b.y + Math.floor(i / 2) * (chh + 6);
      rrect(c, x, y, cw, chh, 4); c.strokeStyle = P.A; c.lineWidth = 0.35; c.stroke();
      rrect(c, x + 4, y - 0.1, Math.min(cw - 8, 8 + (font(c, 4.4, { fam: 'Cormorant Garamond', weight: 500, italic: true }), c.measureText(t).width)), 8, 2); c.fillStyle = P.ink ? '#f0f0f0' : P.tint; c.fill();
      c.fillStyle = '#1d1d1d'; c.fillText(t, x + 8, y + 5.6, cw - 14);
    });
  },

  notes(c, p, b, P) {
    const f = p.T.notes; let y = b.y + 6;
    for (const label of f) {
      font(c, 2.6, { weight: 600 }); spaced(c, 0.3); c.fillStyle = P.A; c.fillText(label.toUpperCase(), b.x, y); spaced(c, 0);
      if (label === 'Rating') { for (let i = 0; i < 5; i++) { c.save(); c.translate(b.x + 48 + i * 9, y - 1); c.strokeStyle = '#555'; c.lineWidth = 0.35; MOTIFS.star(c, 8); c.restore(); } }
      else writeLine(c, b.x + 40, y + 0.6, b.w - 40, P.ink);
      y += 10;
    }
    const sk = Math.min(80, b.h * 0.36);
    font(c, 2.6, { weight: 600 }); spaced(c, 0.3); c.fillStyle = P.A; c.fillText('SKETCH, SWATCH OR PHOTO', b.x, y + 2); spaced(c, 0);
    rrect(c, b.x, y + 5, b.w, sk, 4); c.setLineDash([1.6, 1.4]); c.strokeStyle = '#999'; c.lineWidth = 0.3; c.stroke(); c.setLineDash([]);
    y += sk + 14;
    font(c, 2.6, { weight: 600 }); spaced(c, 0.3); c.fillStyle = P.A; c.fillText('HOW IT WENT, AND WHAT I WOULD TRY NEXT TIME', b.x, y); spaced(c, 0);
    for (y += 9; y < b.y + b.h - 2; y += 8.5) writeLine(c, b.x, y, b.w, P.ink);
  },
};

/* Draw one page on a new canvas at px per mm. */
function renderPage(p, P, pxPerMm) {
  const cv = document.createElement('canvas');
  cv.width = Math.round(P.w * pxPerMm); cv.height = Math.round(P.h * pxPerMm);
  const c = cv.getContext('2d'); c.scale(pxPerMm, pxPerMm); c.imageSmoothingQuality = 'high';
  drawPage(c, p, P); return cv;
}
