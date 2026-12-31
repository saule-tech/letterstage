/* Letterstage Studio — print-at-home PDF + cut file (SVG). */

const SHEETS = { a4: { label: 'A4', w: 297, h: 210 }, letter: { label: 'US Letter', w: 279.4, h: 215.9 }, a3: { label: 'A3', w: 420, h: 297 }, tabloid: { label: 'Tabloid', w: 431.8, h: 279.4 } };
const PRINT_PX_PER_MM = 12; // ≈ 305 dpi
// An iPhone draws nothing on a canvas bigger than about 16.7 million pixels, and keeps every canvas's memory
// until it is shrunk, so a whole suite used to run out of memory part way (Dec 29 phone audit).
// Big pieces print a little finer than 305 dpi instead, and each canvas is let go as soon as it is used.
const CANVAS_MAX_PX = 16e6;
const printScale = (f, s = PRINT_PX_PER_MM) => { const g = geom(f), px = (g.W + 2 * BLEED) * (g.H + 2 * BLEED) * s * s; return px > CANVAS_MAX_PX ? s * Math.sqrt(CANVAS_MAX_PX / px) : s; };
const freeCanvas = (...cs) => { for (const c of cs) if (c) { c.width = 0; c.height = 0; } };
let imageSerial = 0; // each side's picture is put in the PDF once, however many copies share the sheet

// Pick landscape or portrait so the sheet + marks fit; null if it doesn't fit at all.
function sheetFit(f, key) {
  const s = SHEETS[key], g = geom(f), need = [g.W + 2 * BLEED + 26, g.H + 2 * BLEED + 34];
  if (need[0] <= s.w && need[1] <= s.h) return { w: s.w, h: s.h, orient: 'landscape', label: s.label };
  if (need[0] <= s.h && need[1] <= s.w) return { w: s.h, h: s.w, orient: 'portrait', label: s.label };
  return null;
}

// Copies per sheet: as many as fit with room for bleed and trim marks (a notepad page fits twice on A4).
function sheetLayout(f, key, fill = true) {
  const sheet = sheetFit(f, key); if (!sheet) return tileLayout(f, key);
  const g = geom(f), cw = g.W + 2 * BLEED + 8, ch = g.H + 2 * BLEED + 8, mx = 10, top = 14, bot = 22;
  const fit = (W, H) => ({ cols: Math.max(1, Math.floor((W - 2 * mx + 8) / cw)), rows: Math.max(1, Math.floor((H - top - bot + 8) / ch)) });
  let best = { ...sheet, ...fit(sheet.w, sheet.h) };
  if (fill) { const alt = { w: sheet.h, h: sheet.w, orient: sheet.orient === 'landscape' ? 'portrait' : 'landscape', label: sheet.label, ...fit(sheet.h, sheet.w) }; if (alt.cols * alt.rows > best.cols * best.rows && g.W + 2 * BLEED + 26 <= alt.w && g.H + 2 * BLEED + 34 <= alt.h) best = alt; }
  if (!fill) { best.cols = 1; best.rows = 1; }
  const usedW = best.cols * cw - 8, usedH = best.rows * ch - 8, x0 = (best.w - usedW) / 2 + BLEED + 4 - 4, y0 = top + (best.h - top - bot - usedH) / 2 + BLEED;
  const copies = [];
  for (let r = 0; r < best.rows; r++) for (let c = 0; c < best.cols; c++) copies.push({ x: x0 + c * cw, y: y0 + r * ch });
  return { sheet: best, copies, n: copies.length };
}

// Pieces longer than the sheet (a loaf wrap, a long box band) print across several sheets
// that overlap by TILE_OVERLAP mm: matching crosses on both sheets show where to tape them together.
const TILE_OVERLAP = 12;
function tileLayout(f, key) {
  const s = SHEETS[key], g = geom(f), PW = g.W + 2 * BLEED, PH = g.H + 2 * BLEED, mx = 10, top = 16, bot = 24;
  const plan = (w, h, orient) => {
    const tw = w - 2 * mx, th = h - top - bot;
    const cols = PW <= tw ? 1 : Math.ceil((PW - TILE_OVERLAP) / (tw - TILE_OVERLAP)), rows = PH <= th ? 1 : Math.ceil((PH - TILE_OVERLAP) / (th - TILE_OVERLAP));
    return { w, h, orient, label: s.label, tw, th, cols, rows };
  };
  const a = plan(s.w, s.h, 'landscape'), b = plan(s.h, s.w, 'portrait'), best = b.cols * b.rows < a.cols * a.rows ? b : a;
  const stepX = best.cols > 1 ? (PW - best.tw) / (best.cols - 1) : 0, stepY = best.rows > 1 ? (PH - best.th) / (best.rows - 1) : 0;
  const tiles = [];
  for (let r = 0; r < best.rows; r++) for (let c = 0; c < best.cols; c++) {
    const w = Math.min(best.tw, PW), h = Math.min(best.th, PH);
    tiles.push({ c, r, name: String.fromCharCode(65 + r) + (c + 1), x: c * stepX, y: r * stepY, w, h }); // piece coords, bleed included
  }
  return { sheet: best, tiled: true, tiles, copies: [], n: 1, x0: mx, y0: top };
}
// Crosses along each overlap, at the same spot of the piece on both sheets.
function tileCrosses(lay) {
  const out = [], { tiles } = lay, xs = new Set(), ys = new Set();
  for (const t of tiles) { if (t.c > 0) xs.add(t.x + TILE_OVERLAP / 2); if (t.r > 0) ys.add(t.y + TILE_OVERLAP / 2); }
  const W = Math.max(...tiles.map(t => t.x + t.w)), H = Math.max(...tiles.map(t => t.y + t.h));
  for (const x of xs) for (let y = 12; y < H - 6; y += 36) out.push([x, y]);
  for (const y of ys) for (let x = 12; x < W - 6; x += 36) out.push([x, y]);
  return out;
}

// Glue areas: hatched on the printed side so it is clear where the glue goes.
function glueAreas(f, side) {
  return (f.glue || []).map(gl => typeof gl === 'number' ? sidePanelPoly(f, side, gl) : gl.map(([x, y]) => [mx(f, side, x), y]));
}
function drawGlue(ctx, f, side) {
  for (const poly of glueAreas(f, side)) {
    ctx.save(); ctx.beginPath(); poly.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath(); ctx.clip();
    const xs = poly.map(p => p[0]), ys = poly.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
    ctx.strokeStyle = 'rgba(24,61,164,.35)'; ctx.lineWidth = 0.25; ctx.beginPath();
    for (let k = x0 - (y1 - y0); k < x1; k += 2.5) { ctx.moveTo(k, y1); ctx.lineTo(k + (y1 - y0), y0); }
    ctx.stroke();
    const tall = y1 - y0 > x1 - x0, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, room = Math.min(x1 - x0, y1 - y0);
    if (room > 5) { ctx.translate(cx, cy); if (tall) ctx.rotate(-Math.PI / 2); ctx.fillStyle = 'rgba(24,61,164,.8)'; ctx.font = FONTS.sans.css(Math.min(3, room * 0.4)); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('GLUE', 0, 0); }
    ctx.restore();
  }
}
// Curved scores (pillow box ends) as fine dashed lines on the unprinted side.
function sideScores(f, side) { return (f.scores || []).map(line => line.map(([x, y]) => [mx(f, side, x), y])); }

// Side artwork clipped to cut shape + bleed, with a hairline cut guide on the outside.
function printSideCanvas(f, design, side, s = printScale(f)) {
  RENDER.print = true;
  let art; try { art = renderSide(document.createElement('canvas'), f, design, side, s); } finally { RENDER.print = false; }
  const mask = document.createElement('canvas'); mask.width = art.width; mask.height = art.height;
  const m = mask.getContext('2d');
  m.setTransform(s, 0, 0, s, BLEED * s, BLEED * s);
  shapePath(m, f, side); m.fillStyle = '#000'; m.fill();
  cutPath(m, f, side); m.lineWidth = BLEED * 2; m.lineCap = 'round'; m.strokeStyle = '#000'; m.stroke();
  const out = document.createElement('canvas'); out.width = art.width; out.height = art.height;
  const ctx = out.getContext('2d');
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, out.width, out.height);
  const clipped = document.createElement('canvas'); clipped.width = art.width; clipped.height = art.height;
  const cc = clipped.getContext('2d'); cc.drawImage(art, 0, 0); cc.globalCompositeOperation = 'destination-in'; cc.drawImage(mask, 0, 0);
  ctx.drawImage(clipped, 0, 0);
  freeCanvas(art, mask, clipped);
  ctx.setTransform(s, 0, 0, s, BLEED * s, BLEED * s);
  // punched holes stay white
  ctx.beginPath(); for (const h of sideHoles(f, side)) holePath(ctx, h); ctx.fillStyle = '#fff'; ctx.fill();
  if (side === 'outside') { cutPath(ctx, f, side); ctx.lineWidth = 0.12; ctx.strokeStyle = 'rgba(40,40,60,.55)'; ctx.stroke(); }
  if (side === 'outside' || f.oneSided) drawGlue(ctx, f, side);
  const scores = sideScores(f, f.oneSided ? 'outside' : 'inside');
  if (scores.length && (side === 'inside' || f.oneSided)) {
    ctx.strokeStyle = 'rgba(245,117,121,.9)'; ctx.lineWidth = 0.25; ctx.setLineDash([1.2, 0.9]); ctx.beginPath();
    for (const l of scores) l.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
    ctx.stroke(); ctx.setLineDash([]);
  }
  return out;
}

function preflight(f, design) {
  const warn = [], g = geom(f);
  for (const side of ['outside', 'inside']) {
    const folds = sideFolds(f, side);
    for (const it of design[side].items) {
      if (it.type !== 'text') continue;
      const b = itemBounds(it), rot = Math.abs((it.rot || 0) % 180) === 90;
      const w = rot ? b.h : b.w, h = rot ? b.w : b.h;
      const x0 = it.x - w / 2, x1 = it.x + w / 2, y0 = it.y - h / 2, y1 = it.y + h / 2;
      const name = `“${it.text.split('\n')[0].slice(0, 24)}”`;
      if (x0 < SAFE || y0 < SAFE || x1 > g.W - SAFE || y1 > g.H - SAFE) warn.push(`${name} (${side}) is within ${SAFE} mm of the edge and may get trimmed.`);
      for (const l of folds) {
        const hit = l.dir === 'v' ? (x1 > l.x1 - SAFE && x0 < l.x1 + SAFE && y1 > l.y1 && y0 < l.y2) : (y1 > l.y1 - SAFE && y0 < l.y1 + SAFE && x1 > Math.min(l.x1, l.x2) && x0 < Math.max(l.x1, l.x2));
        if (hit) warn.push(`${name} (${side}) touches a fold.`);
      }
    }
  }
  return [...new Set(warn)];
}

// Example words from the templates that someone could print without noticing: sample names and places,
// and the stock messages a look starts with. The print sheet asks about these before the download.
const SAMPLE_WORDS = /\b(Maya|Alex|June’s|Linden Row|Orchard Lane|example\.com)\b|greetings from the garden|lemons\s+are\s+ripe|wish you\s+were here|For a wonderful evening|Dear friend/i;
function sampleWords(f, design) {
  const out = [];
  for (const side of ['outside', 'inside']) for (const it of design[side].items) {
    if (it.type === 'text' && SAMPLE_WORDS.test(it.text || '')) out.push({ side, it, words: it.text.replace(/\s+/g, ' ').trim() });
  }
  return out;
}

function guideSteps(f, gsm) {
  const hasFold = f.hinges.length > 0, shaped = f.panels.some(p => p.shape !== 'rect') || f.holes || f.slots;
  const steps = [
    f.sticker ? `Load printable matte sticker paper (A4 or Letter) into the tray. Glossy sticker paper smudges with most inkjets.`
      : `Load ${gsm} gsm (about ${gsmToLb(gsm)} lb ${gsm < 170 ? 'text' : 'cover'}) matte ${gsm < 170 ? 'paper' : 'card'} into the manual or rear feed tray. This format works on ${f.paper.min}–${f.paper.max} gsm.`,
    `Print page 1 at “Actual size” / 100 %, never “Fit to page”. Measure the 10 mm square to check the scale.`,
    f.oneSided ? (f.kind === 'wrap' ? 'Print as many sheets as you need. The pattern repeats edge to edge, so trimmed sheets line up when you tape them together.' : 'This piece prints on one side only.')
      : `Turn the sheet over left-to-right (duplex: “flip on short edge” for landscape, “long edge” for portrait) and print page 2. Try it on plain paper first.`,
    shaped ? `Cut along the fine outline with a craft knife or small scissors, taking curves slowly. A cutting machine can use the SVG cut file instead.`
           : `Cut on the outline, lining a ruler up with the corner trim marks. A paper trimmer gives the cleanest edge.`,
  ];
  if (f.sticker) steps.push('Cut through the backing too, or use a cutting machine with the SVG for a kiss-cut that leaves the backing whole.');
  if (f.stack) steps.push('For a pad, print 30–50 sheets, stack them neatly, clamp with binder clips and brush two coats of padding glue (or PVA) along the top edge.');
  if (f.kind === 'ribbon') steps.push('Cut the strip, then cut the V notches at each end. Thin paper (90 gsm) ties best; for fabric ribbon, print on iron-on transfer sheets.');
  if (f.holes) steps.push(f.holes.length > 1 ? 'Punch the holes with a small hole punch.' : 'Punch the hole with a 6–7 mm punch and thread a ribbon.');
  if (f.slots) steps.push('Cut the clip slot with a craft knife, or use a slot punch.');
  if (hasFold) {
    steps.push('Score each fold before folding: line a ruler up with the coral tick marks outside the card and run a bone folder (or an empty ballpoint) along it.');
    if (f.scores) steps.push('Score the curved lines on the plain side too: they are the fine coral dashes. Go slowly and keep the tool upright.');
    if (f.assembly) steps.push(...f.assembly);
    else steps.push(f.kind === 'accordion' ? 'Fold back and forth like a fan, then press flat under a book for an hour.'
      : f.kind === 'tent' ? 'Fold with the printed side out so the card stands as a tent.'
      : f.kind === 'topper' ? 'Fold along the score with the printed side out.'
      : f.kind === 'gatefold' ? 'Fold both side flaps in to meet in the middle, then press the creases.'
      : f.kind === 'envelope' ? 'Fold the two side flaps in, then the bottom flap up and glue it to the side flaps with a thin line of glue stick. Slip your card in and fold the top flap down.'
      : 'Fold along the score, inside faces together, and press the crease with the bone folder.');
  }
  if (f.guide) steps.push(...f.guide);
  if (f.glue && !f.assembly) steps.push('Glue only the hatched areas marked GLUE. A glue stick or double-sided tape keeps the paper flat.');
  steps.push('Let inkjet prints dry for 10 minutes before cutting or folding.');
  return steps;
}

async function exportPDF(f, design, sheetKey, gsm, pieceName, fill = true) {
  const doc = piecePages(null, f, design, sheetKey, gsm, pieceName, fill);
  makingPage(doc, f, gsm, sheetLayout(f, sheetKey, fill).sheet, true);
  return saveFile(`letterstage-${(pieceName || f.id).toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${sheetKey}.pdf`, doc.output('blob'));
}

// The whole project in one PDF: every printable piece (front, then back), then one page of making notes.
// Each piece goes on the chosen sheet if it fits there, otherwise on the next size up.
async function exportSuitePDF(projectName, pieces, sheetKey, fill = true) {
  let doc = null; const done = [];
  for (const { f, design, gsm, name } of pieces) {
    const key = sheetKey; // pieces bigger than the sheet print across several sheets
    doc = piecePages(doc, f, design, key, gsm, name, fill);
    done.push({ f, gsm, name, key });
    await new Promise(r => setTimeout(r, 0)); // keep the page responsive between pieces
  }
  if (!doc) throw new Error('None of these pieces fit on a printable sheet.');
  const cobalt = [24, 61, 164];
  doc.addPage([SHEETS.a4.w, SHEETS.a4.h], 'portrait');
  const W = SHEETS.a4.h, H = SHEETS.a4.w;
  doc.setFont('times', 'italic'); doc.setFontSize(26); doc.setTextColor(...cobalt);
  doc.text(`Making ${projectName || 'your suite'}`, 18, 28);
  doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor(60);
  doc.text(`${done.length} piece${done.length === 1 ? '' : 's'} in this file. Print each piece's back on the reverse of its front (flip on the long edge).`, 18, 37);
  let y = 50;
  for (const d of done) {
    if (y > H - 40) { doc.addPage([SHEETS.a4.w, SHEETS.a4.h], 'portrait'); y = 24; }
    doc.setFont('helvetica', 'bold'); doc.setFontSize(10.5); doc.setTextColor(...cobalt); doc.text(d.name || d.f.name, 18, y);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(8.5); doc.setTextColor(90);
    doc.text(`${d.f.name} · ${d.f.size} · ${d.gsm} gsm · ${SHEETS[d.key].label}`, 18, y + 5); y += 11;
    doc.setTextColor(40);
    for (const s of guideSteps(d.f, d.gsm)) { const w = doc.splitTextToSize('·  ' + s, W - 40); if (y + w.length * 4.2 > H - 16) { doc.addPage([SHEETS.a4.w, SHEETS.a4.h], 'portrait'); y = 24; } doc.text(w, 22, y); y += w.length * 4.2 + 1.5; }
    y += 6;
  }
  return saveFile(`letterstage-${(projectName || 'suite').toLowerCase().replace(/[^a-z0-9]+/g, '-')}-whole-suite.pdf`, doc.output('blob'));
}

// Adds one piece's printed pages to doc (a new doc when null) and returns it.
function piecePages(doc, f, design, sheetKey, gsm, pieceName, fill = true) {
  const { jsPDF } = window.jspdf;
  const lay = sheetLayout(f, sheetKey, fill), g = geom(f);
  if (!lay) throw new Error(`${f.name} does not fit on ${SHEETS[sheetKey].label}.`);
  if (lay.tiled) return tiledPages(doc, f, design, sheetKey, lay, pieceName);
  const sheet = lay.sheet, fmt = [SHEETS[sheetKey].w, SHEETS[sheetKey].h];
  if (doc) doc.addPage(fmt, sheet.orient); else doc = new jsPDF({ orientation: sheet.orient, unit: 'mm', format: fmt });
  let ox = 0, oy = 0;
  const cobalt = [24, 61, 164];

  const header = title => {
    doc.setFont('helvetica', 'normal'); doc.setFontSize(7.5); doc.setTextColor(...cobalt);
    doc.text(`LETTERSTAGE STUDIO  ·  ${(pieceName || f.name).toUpperCase()}  ·  ${title}`, 10, 9);
    doc.setTextColor(120); doc.text('Print at 100 % / Actual size', sheet.w - 10, 9, { align: 'right' });
  };
  const marks = side => {
    doc.setLineWidth(0.15); doc.setDrawColor(60);
    const x0 = ox, x1 = ox + g.W, y0 = oy, y1 = oy + g.H, o = BLEED + 1.5, L = lay.n > 1 ? 2.5 : 5;
    for (const [x, sx] of [[x0, -1], [x1, 1]]) for (const [y, sy] of [[y0, -1], [y1, 1]]) {
      doc.line(x + sx * o, y, x + sx * (o + L), y); doc.line(x, y + sy * o, x, y + sy * (o + L));
    }
    doc.setDrawColor(245, 117, 121); doc.setLineDashPattern([1, 0.8], 0);
    for (const l of sideFolds(f, side)) {
      if (l.dir === 'v') { doc.line(ox + l.x1, y0 - o, ox + l.x1, y0 - o - L - 2); doc.line(ox + l.x1, y1 + o, ox + l.x1, y1 + o + L + 2); }
      else { doc.line(x0 - o, oy + l.y1, x0 - o - L - 2, oy + l.y1); doc.line(x1 + o, oy + l.y1, x1 + o + L + 2, oy + l.y1); }
    }
    doc.setLineDashPattern([], 0);
  };
  // every copy on the sheet; the back page mirrors the positions so each back lands behind its front (flip on the long edge)
  const place = side => {
    const cv = printSideCanvas(f, design, side), img = cv.toDataURL('image/jpeg', 0.93), alias = 'side' + (++imageSerial);
    freeCanvas(cv);
    for (const c of lay.copies) { ox = side === 'inside' ? sheet.w - c.x - g.W : c.x; oy = c.y; doc.addImage(img, 'JPEG', ox - BLEED, oy - BLEED, g.W + 2 * BLEED, g.H + 2 * BLEED, alias); marks(side); }
  };
  const many = lay.n > 1 ? `  ·  ${lay.n} PER SHEET` : '';
  header(`PAGE 1 — ${sideNames(f).outside.toUpperCase()}${many}`); place('outside');
  doc.setDrawColor(...cobalt); doc.setLineWidth(0.2); doc.rect(10, sheet.h - 20, 10, 10);
  doc.setFontSize(6.5); doc.setTextColor(...cobalt); doc.text('10 mm — check scale', 23, sheet.h - 14);

  if (!f.oneSided) { doc.addPage(fmt, sheet.orient); header(`PAGE 2 — ${sideNames(f).inside.toUpperCase()} (print on the back of page 1)`); place('inside'); }
  return doc;
}

// One sheet per tile; the back of each tile lands behind its front when the sheet is turned over on the long edge.
function tiledPages(doc, f, design, sheetKey, lay, pieceName) {
  const { jsPDF } = window.jspdf, sheet = lay.sheet, fmt = [SHEETS[sheetKey].w, SHEETS[sheetKey].h], s = printScale(f);
  const cobalt = [24, 61, 164], crosses = tileCrosses(lay), sides = f.oneSided ? ['outside'] : ['outside', 'inside'];
  const art = Object.fromEntries(sides.map(side => [side, printSideCanvas(f, design, side, s)]));
  const PW = geom(f).W + 2 * BLEED;
  for (const t of lay.tiles) for (const side of sides) {
    if (doc) doc.addPage(fmt, sheet.orient); else doc = new jsPDF({ orientation: sheet.orient, unit: 'mm', format: fmt });
    // the inside canvas is mirrored left to right, so the same strip of the piece sits at the mirrored x
    const px = side === 'inside' ? PW - t.x - t.w : t.x, ox = side === 'inside' ? sheet.w - lay.x0 - t.w : lay.x0, oy = lay.y0;
    const crop = document.createElement('canvas'); crop.width = Math.round(t.w * s); crop.height = Math.round(t.h * s);
    crop.getContext('2d').drawImage(art[side], -px * s, -t.y * s);
    doc.addImage(crop.toDataURL('image/jpeg', 0.93), 'JPEG', ox, oy, t.w, t.h, 'tile' + (++imageSerial));
    freeCanvas(crop);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(7.5); doc.setTextColor(...cobalt);
    doc.text(`LETTERSTAGE STUDIO  ·  ${(pieceName || f.name).toUpperCase()}  ·  SHEET ${t.name} OF ${lay.tiles.length}${side === 'inside' ? '  ·  BACK (print on the reverse)' : ''}`, 10, 9);
    doc.setTextColor(120); doc.text('Print at 100 % / Actual size', sheet.w - 10, 9, { align: 'right' });
    doc.setDrawColor(...cobalt); doc.setLineWidth(0.2);
    for (const [cx, cy] of crosses) {
      const lx = (side === 'inside' ? PW - cx : cx) - px, ly = cy - t.y;
      if (lx < 0 || lx > t.w || ly < 0 || ly > t.h) continue;
      doc.line(ox + lx - 2.5, oy + ly, ox + lx + 2.5, oy + ly); doc.line(ox + lx, oy + ly - 2.5, ox + lx, oy + ly + 2.5);
    }
    if (side === 'outside') {
      doc.setFontSize(6.5); doc.setTextColor(...cobalt);
      const notes = [];
      if (t.c > 0) notes.push(`Trim this sheet along its left edge and lay it over sheet ${String.fromCharCode(65 + t.r)}${t.c}, crosses on crosses.`);
      if (t.r > 0) notes.push(`Trim this sheet along its top edge and lay it over sheet ${String.fromCharCode(64 + t.r)}${t.c + 1}, crosses on crosses.`);
      notes.push('Tape the join on the back, then cut the outline.');
      doc.text(notes.join('  '), 23, sheet.h - 9, { maxWidth: sheet.w - 33 });
      doc.setDrawColor(...cobalt); doc.rect(10, sheet.h - 20, 10, 10); doc.text('10 mm — check scale', 23, sheet.h - 14);
    }
  }
  freeCanvas(...Object.values(art));
  return doc;
}

function makingPage(doc, f, gsm, sheet, withShot) {
  const cobalt = [24, 61, 164];
  doc.addPage();
  doc.setFont('times', 'italic'); doc.setFontSize(26); doc.setTextColor(...cobalt);
  doc.text(`Making your ${f.name.toLowerCase()}`, 18, 28);
  doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor(60);
  doc.text(`${f.size}  ·  ${gsm} gsm (${gsmToMm(gsm)} mm thick)  ·  ${sheet.label}, ${sheet.orient}`, 18, 37);
  let y = 50; const textW = sheet.orient === 'landscape' ? sheet.w - 140 : sheet.w - 40;
  const tiles = sheetFit(f, Object.keys(SHEETS).find(k => SHEETS[k].label === sheet.label)) ? 0 : (sheet.cols || 1) * (sheet.rows || 1);
  const steps = guideSteps(f, gsm);
  if (tiles > 1) steps.splice(2, 0, `This piece is bigger than one sheet, so it prints across ${tiles} sheets (A1, A2…). Trim each sheet on the side that says so, lay it over the one before with the blue crosses on top of each other, and tape the join on the back before you cut the outline.`);
  steps.forEach((s, i) => {
    doc.setFont('helvetica', 'bold'); doc.setTextColor(...cobalt); doc.text(String(i + 1).padStart(2, '0'), 18, y);
    doc.setFont('helvetica', 'normal'); doc.setTextColor(40);
    const wrapped = doc.splitTextToSize(s, textW); doc.text(wrapped, 30, y); y += wrapped.length * 4.6 + 4;
  });
  y += 4; doc.setFontSize(8); doc.setTextColor(120);
  doc.text(doc.splitTextToSize('Fine grey outline = cut  ·  coral dashed ticks = fold / score  ·  corner marks = trim', textW + 12), 18, y);
  if (withShot) try {
    const shot = Stage.snapshot();
    if (sheet.orient === 'landscape') doc.addImage(shot, 'JPEG', sheet.w - 112, 46, 96, 64); else doc.addImage(shot, 'JPEG', 18, sheet.h - 90, 105, 70);
  } catch (e) { /* the 3D preview image is optional */ }
}

function exportSVG(f, pieceName) {
  const g = geom(f), pad = 10, side = 'outside';
  const cut = cutSegments(f, side).map(([a, b]) => `M${a[0].toFixed(2)} ${a[1].toFixed(2)}L${b[0].toFixed(2)} ${b[1].toFixed(2)}`).join('');
  const holes = sideHoles(f, side).map(h => h.type === 'circle' ? `<circle cx="${h.x}" cy="${h.y}" r="${h.r}"/>` : `<rect x="${h.x - h.w / 2}" y="${h.y - h.h / 2}" width="${h.w}" height="${h.h}" rx="${h.h / 2}"/>`).join('');
  const folds = sideFolds(f, side).map(l => `<line x1="${l.x1}" y1="${l.y1}" x2="${l.x2}" y2="${l.y2}"/>`).join('')
    + sideScores(f, side).map(l => `<polyline points="${l.map(p => p.map(v => v.toFixed(2)).join(',')).join(' ')}"/>`).join('');
  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${g.W + 2 * pad}mm" height="${g.H + 2 * pad}mm" viewBox="${-pad} ${-pad} ${g.W + 2 * pad} ${g.H + 2 * pad}">
  <title>Letterstage ${f.name} — cut file (outside view, mm)</title>
  <g id="cut" fill="none" stroke="#ff0000" stroke-width="0.25"><path d="${cut}"/>${holes}</g>
  <g id="score" fill="none" stroke="#0000ff" stroke-width="0.25" stroke-dasharray="2 1">${folds}</g>
</svg>`;
  return saveFile(`letterstage-${(pieceName || f.id).toLowerCase().replace(/[^a-z0-9]+/g, '-')}-cutfile.svg`, new Blob([svg], { type: 'image/svg+xml' }));
}

// Saving a file works in three places:
//  1. Inside Claude (published Artifact): through the viewer's `downloads` capability.
//  2. On its own website (letterstage.com) on a phone: the system share sheet, so people
//     can "Save image" or send straight to WhatsApp/Mail. Falls back to 3 if refused.
//  3. On its own website on a computer: an ordinary browser download.
const inClaude = () => !!window.claude?.use;
const isTouch = () => matchMedia('(pointer: coarse)').matches;

async function saveFile(filename, blob) {
  if (typeof blockedInApp === 'function' && blockedInApp()) return 'inapp'; // Instagram's or Facebook's browser: nothing would arrive (js/inapp.js)
  if (inClaude()) {
    const dl = await window.claude.use('downloads');
    if (!dl) return 'unavailable'; // Claude blocks plain downloads, so don't pretend it worked.
    try { await dl.save({ filename, data: blob }); return 'saved'; }
    catch (e) { return e && e.code === 'declined' ? 'declined' : 'failed'; }
  }
  if (isTouch() && navigator.canShare) {
    const file = new File([blob], filename, { type: blob.type });
    if (navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file], title: filename }); return 'shared'; }
      catch (e) { if (e && e.name === 'AbortError') return 'declined'; /* else: no user gesture left, use a download */ }
    }
  }
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement('a'), { href: url, download: filename, rel: 'noopener' });
  a.style.display = 'none';
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000); // iOS reads the file slowly
  return 'saved';
}
