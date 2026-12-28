/* Letterstage class: The Help-Yourself Table (draft, Dec 2026).
   The fold-up buffet sign: geometry, text fitting and drawing, shared by the lesson, the editor preview and the PDF.
   Everything is in millimetres and comes from data/template.json, which is never changed (it is frozen on load).

   Face coordinates: each lettered face is drawn in its own 100 × 75 mm box whose TOP edge is the shared ridge.
   - back face  (strip y 75..150): the box is upright, its top sits on the ridge at y = 75.
   - front face (strip y 0..75):   the whole box is turned 180° around (50, 37.5), so its top also sits on y = 75.
   A turn, never a mirror: lettering reads correctly on both faces once the strip is folded.

   Works in the browser (window.HYTSign) and in Node (require) for the tests. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.HYTSign = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const PT = 25.4 / 72; // mm per point

  function deepFreeze(o) { if (o && typeof o === 'object' && !Object.isFrozen(o)) { Object.freeze(o); Object.values(o).forEach(deepFreeze); } return o; }

  /* Check the template once and work out everything the drawing needs. Throws if the paper engineering is off,
     so a bad edit to template.json can never reach a printer. */
  function geometry(t) {
    const fail = m => { throw new Error('Template check failed: ' + m); };
    if (!t || t.units !== 'mm') fail('units must be mm');
    const trim = t.trim; if (!trim || trim.width <= 0 || trim.height <= 0) fail('trim');
    const panels = {}; (t.panels || []).forEach(p => { panels[p.id] = p; });
    ['front', 'back', 'base', 'flap'].forEach(id => { if (!panels[id]) fail('missing panel ' + id); });
    let y = trim.y;
    ['front', 'back', 'base', 'flap'].forEach(id => { const r = panels[id].rect; if (Math.abs(r.y - y) > 1e-6 || r.width !== trim.width) fail('panels must stack along the strip'); y += r.height; });
    if (Math.abs(y - (trim.y + trim.height)) > 1e-6) fail('panels must add up to the trim');
    const scores = (t.scoreLines || []).map(s => s.y1).sort((a, b) => a - b);
    const joins = [panels.back.rect.y, panels.base.rect.y, panels.flap.rect.y];
    if (scores.length !== 3 || scores.some((s, i) => Math.abs(s - joins[i]) > 1e-6)) fail('score lines must sit on the panel joins');
    const ridge = panels.back.rect.y;
    const faces = {};
    ['front', 'back'].forEach(id => {
      const p = panels[id], r = p.rect, rot = ((p.rotationDeg % 360) + 360) % 360;
      if (rot !== 0 && rot !== 180) fail('faces turn 0° or 180° only');
      if (Math.abs(p.center.x - (r.x + r.width / 2)) > 1e-6 || Math.abs(p.center.y - (r.y + r.height / 2)) > 1e-6) fail('face centre');
      // where the face's local top edge lands on the strip
      const topY = rot === 0 ? r.y : r.y + r.height;
      if (Math.abs(topY - p.topTowardsY) > 1e-6 || Math.abs(topY - ridge) > 1e-6) fail('both face tops must point at the ridge');
      const s = p.safeRect;
      const local = rot === 0
        ? { x: s.x - r.x, y: s.y - r.y, w: s.width, h: s.height }
        : { x: r.x + r.width - (s.x + s.width), y: r.y + r.height - (s.y + s.height), w: s.width, h: s.height };
      faces[id] = { id, rect: { x: r.x, y: r.y, w: r.width, h: r.height }, rot, center: p.center, safe: local };
    });
    const a = t.assembled, half = a.baseDepth / 2, h = Math.sqrt(a.equalSides * a.equalSides - half * half);
    if (Math.abs(h - a.height) > 0.01) fail('prism height');
    if (Math.abs(a.equalSides - panels.front.rect.height) > 1e-6 || Math.abs(a.baseDepth - panels.base.rect.height) > 1e-6) fail('prism sides must equal the panels');
    return {
      W: trim.width, H: trim.height, ridge, scores, faces, panels,
      faceW: panels.back.rect.width, faceH: panels.back.rect.height,
      prism: { width: a.extrusionWidth, side: a.equalSides, base: a.baseDepth, height: h, flap: panels.flap.rect.height },
      print: t.print, editor: t.editor,
    };
  }

  // the SVG/canvas transform that places a face box onto the strip
  function faceTransform(face) {
    const r = face.rect;
    return face.rot === 180
      ? { svg: `translate(${r.x} ${r.y}) rotate(180 ${r.w / 2} ${r.h / 2})`, map: (x, y) => [r.x + r.w - x, r.y + r.h - y] }
      : { svg: `translate(${r.x} ${r.y})`, map: (x, y) => [r.x + x, r.y + y] };
  }

  /* Lettering choices: the studio's own web fonts (Google Fonts, open licence). */
  /* Lettering: the studio's own open-licence fonts (SIL OFL), bundled in fonts/ so the screen, the measuring and the
     PDF all use the very same files. `pdf` is the name the PDF writer knows each one by. */
  const LETTERING = {
    italic: { label: 'Italic', family: 'HYT Italic', style: 'italic', weight: 700, base: 36, lh: 1.04, design: { base: 50, lh: 0.95 }, file: 'CormorantGaramond-BoldItalic.ttf', pdf: 'HYTItalic' },
    serif: { label: 'Serif', family: 'HYT Serif', style: 'normal', weight: 400, base: 30, lh: 1.1, design: { base: 40, lh: 1.0 }, file: 'EBGaramond-Regular.ttf', pdf: 'HYTSerif' },
    script: { label: 'Script', family: 'HYT Script', style: 'normal', weight: 400, base: 40, lh: 1.16, design: { base: 52, lh: 1.0 }, file: 'PinyonScript-Regular.ttf', pdf: 'HYTScript' },
  };
  const NOTE_FONT = { family: 'HYT Note', style: 'italic', weight: 400, lh: 1.2, file: 'EBGaramond-Italic.ttf', pdf: 'HYTNote' };
  const FONT_FILES = [...Object.values(LETTERING), NOTE_FONT];
  const INKS = {
    design: { label: 'As designed', hex: null },
    cobalt: { label: 'Cobalt', hex: '#183DA4' },
    ink: { label: 'Ink', hex: '#24211D' },
    olive: { label: 'Olive', hex: '#56602E' },
  };
  const NOTE_PT = [11, 10.5, 10];
  const MOTIF_H = [17, 14, 11]; // mm, biggest first
  const GAP_MOTIF = 3, GAP_NOTE = 2.4;

  const clean = (s, max) => String(s == null ? '' : s).replace(/\p{Extended_Pictographic}|\uFE0F/gu, '').replace(/[\u0000-\u001F\u007F-\u009F\u200B-\u200F\u2028-\u202E\u2066-\u2069]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);

  function cssFont(f, px) { return `${f.style} ${f.weight} ${px}px "${f.family}", Georgia, serif`; }

  /* ---------- the summer collection: painted face + live lettering ----------
     Each design is a source rectangle of the text-free atlas, drawn "contain" inside the face with a 2 mm inset,
     never cropped beyond its rectangle. Name and note sit in boxes given relative to that drawn picture,
     trimmed to the 8 mm safe area. The painting and the words stay separate layers. */
  function artRect(card, inset) {
    const r = card.sourceRectPx, a = r.width / r.height, bw = 100 - 2 * inset, bh = 75 - 2 * inset;
    const w = a > bw / bh ? bw : bh * a, h = w / a;
    return { x: inset + (bw - w) / 2, y: inset + (bh - h) / 2, w, h };
  }
  function boxIn(art, nb, safe) {
    const x0 = Math.max(art.x + nb.x * art.w, safe.x), y0 = Math.max(art.y + nb.y * art.h, safe.y);
    const x1 = Math.min(art.x + (nb.x + nb.width) * art.w, safe.x + safe.w), y1 = Math.min(art.y + (nb.y + nb.height) * art.h, safe.y + safe.h);
    return { x: x0, y: y0, w: Math.max(0, x1 - x0), h: Math.max(0, y1 - y0) };
  }
  // fit text into one box: wrap, then shrink to the floor; null if it cannot fit
  // the same words on the same number of lines, broken so the lines are as even as they can be
  function balance(lines, pt, font, measure) {
    const words = lines.join(' ').split(' '), n = lines.length;
    if (n < 2 || n > 3 || words.length > 14) return lines;
    let best = lines, bestW = Math.max(...lines.map(l => measure(l, font, pt)));
    const tryCut = cuts => { const out = []; let a = 0; for (const c of [...cuts, words.length]) { out.push(words.slice(a, c).join(' ')); a = c; } const w = Math.max(...out.map(l => measure(l, font, pt))); if (w < bestW - 1e-6) { best = out; bestW = w; } };
    for (let i = 1; i < words.length; i++) { if (n === 2) tryCut([i]); else for (let j = i + 1; j < words.length; j++) tryCut([i, j]); }
    return best;
  }
  // prefer: the design's own line split for its default name (a layout hint only, never stored in the name)
  function fitBox(text, font, start, min, lh, maxLines, box, measure, prefer) {
    const fits = (ls, pt) => ls && ls.length <= maxLines && ls.every(l => measure(l, font, pt) <= box.w + 1e-9) && ls.length * pt * PT * lh <= box.h + 1e-9;
    let free = null, pref = null;
    for (let pt = start; pt >= min - 1e-9 && !free; pt -= 0.5) {
      let lines = wrap(text, pt, font, box.w, measure);
      if (!lines || lines.length > maxLines) continue;
      lines = balance(lines, pt, font, measure);
      if (fits(lines, pt)) free = { pt, lines };
    }
    if (prefer) for (let pt = start; pt >= min - 1e-9 && !pref; pt -= 0.5) if (fits(prefer, pt)) pref = { pt, lines: prefer };
    // the designed split wins unless it would make the name much smaller
    return pref && (!free || pref.pt >= free.pt - 6) ? pref : free;
  }
  function layoutDesign(dish, card, opts, measure, G, collection) {
    const typo = (collection && collection.typography) || { namePt: 31, minNamePt: 14, notePt: 13, minNotePt: 10, noteColor: '#475021' };
    const inset = (collection && collection.atlas && collection.atlas.faceInsetMm) || 2;
    const safe = (G && G.faces.back.safe) || { x: 8, y: 8, w: 84, h: 59 };
    const font = LETTERING[opts.lettering] || LETTERING.italic, d = font.design;
    const name = clean(dish.name, 60), note = clean(dish.note, 80);
    const art = artRect(card, inset);
    const atl = (collection && collection.atlas) || { widthPx: 1536, heightPx: 1024 };
    const items = [{ type: 'art', card: card.id, src: card.sourceRectPx, aw: atl.widthPx, ah: atl.heightPx, x: art.x, y: art.y, w: art.w, h: art.h }];
    const nameInk = opts.ink || card.ink, noteInk = opts.ink || typo.noteColor;
    const nBox = boxIn(art, note ? card.nameWithNoteBoxNorm : card.nameBoxNorm, safe);
    const start = d.base * (typo.namePt / 31);
    const place = (fit, f, lh, box, ink, role) => {
      const size = fit.pt * PT, lineH = size * lh;
      let y = box.y + (box.h - fit.lines.length * lineH) / 2;
      fit.lines.forEach(text => { items.push({ type: 'text', role, text, x: box.x + box.w / 2, y: y + (lineH - size) / 2 + size * 0.8, size, pt: fit.pt, font: f, ink }); y += lineH; });
    };
    let nFit = null, tFit = null;
    if (name) { nFit = fitBox(name, font, start, typo.minNamePt, d.lh, 3, nBox, measure, Array.isArray(card.nameLines) && card.nameLines.join(' ') === name ? card.nameLines : null); if (!nFit) return { ok: false, overflow: 'name', items: [] }; place(nFit, font, d.lh, nBox, nameInk, 'name'); }
    if (note) {
      const tBox = boxIn(art, card.noteBoxNorm, safe);
      tFit = fitBox(note, NOTE_FONT, typo.notePt, typo.minNotePt, 1.12, 2, tBox, measure);
      if (!tFit) return { ok: false, overflow: 'note', items: [] };
      place(tFit, NOTE_FONT, 1.12, tBox, noteInk, 'note');
    }
    return { ok: true, items, namePt: nFit && nFit.pt, notePt: tFit && tFit.pt, art, nameBox: nBox };
  }

  // greedy word wrap; null if one word is wider than the line at this size (words are never cut)
  function wrap(text, sizePt, font, width, measure) {
    const words = text.split(' ').filter(Boolean), lines = [];
    let cur = '';
    for (const w of words) {
      if (measure(w, font, sizePt) > width) return null;
      const next = cur ? cur + ' ' + w : w;
      if (!cur || measure(next, font, sizePt) <= width) cur = next; else { lines.push(cur); cur = w; }
    }
    if (cur) lines.push(cur);
    return lines;
  }

  /* Fit one face. Keeps the name as large as it can: the painting shrinks first, then the name, never below
     template.editor.textFit.minNamePt (14 pt) or minNotePt (10 pt). Words are wrapped, never cut or clipped.
     Returns { ok, items, overflow } where overflow is 'name' or 'note' when it cannot fit. */
  function layoutFace(dish, opts, measure, G) {
    const fit = (G && G.editor && G.editor.textFit) || { minNamePt: 14, minNotePt: 10 };
    const safe = (G && G.faces.back.safe) || { x: 8, y: 8, w: 84, h: 59 };
    const font = LETTERING[opts.lettering] || LETTERING.italic;
    const name = clean(dish.name, 60), note = clean(dish.note, 80);
    const aspect = opts.motifAspect || 0; // width / height; 0 = no painting
    const motifHs = aspect ? MOTIF_H : [0];
    const maxW = safe.w;
    const nameBlock = (lines, pt) => lines.length * pt * PT * font.lh;
    const noteBlock = (lines, pt) => lines.length * pt * PT * NOTE_FONT.lh;
    let best = null;
    const start = font.base;
    outer:
    for (let pt = start; pt >= fit.minNamePt - 1e-9; pt -= 0.5) {
      const nLines = name ? wrap(name, pt, font, maxW, measure) : [];
      if (nLines === null || nLines.length > 3) continue;
      for (const mh of motifHs) {
        const mw = mh ? Math.min(mh * aspect, 34) : 0, mhh = mw && aspect ? mw / aspect : 0;
        for (const np of note ? NOTE_PT.filter(p => p >= fit.minNotePt) : [0]) {
          const tLines = note ? wrap(note, np, NOTE_FONT, maxW, measure) : [];
          if (tLines === null || tLines.length > 3) continue;
          const parts = [mhh, name ? nameBlock(nLines, pt) : 0, note ? noteBlock(tLines, np) : 0];
          const gaps = (mhh && (name || note) ? GAP_MOTIF : 0) + (note && name ? GAP_NOTE : 0);
          const total = parts[0] + parts[1] + parts[2] + gaps;
          if (total <= safe.h + 1e-9) { best = { pt, nLines, mw, mh: mhh, np, tLines, total }; break outer; }
        }
      }
    }
    if (!best) {
      // say which part does not fit, so the editor can point at it
      let nameFits = !name;
      for (let pt = fit.minNamePt; name && !nameFits; ) { const l = wrap(name, pt, font, maxW, measure); nameFits = !!l && l.length <= 3 && nameBlock(l, pt) <= safe.h; break; }
      return { ok: false, overflow: nameFits ? 'note' : 'name', items: [] };
    }
    const items = [];
    // a blank sign keeps its painting at the top, leaving the space below for handwriting
    let y = !name && !note ? safe.y : safe.y + (safe.h - best.total) / 2;
    const cx = safe.x + safe.w / 2;
    if (best.mh) { items.push({ type: 'motif', key: opts.motif, x: cx - best.mw / 2, y, w: best.mw, h: best.mh }); y += best.mh + (name || note ? GAP_MOTIF : 0); }
    const lineItems = (lines, pt, f, role) => {
      const size = pt * PT, lh = size * f.lh;
      lines.forEach(text => { items.push({ type: 'text', role, text, x: cx, y: y + (lh - size) / 2 + size * 0.8, size, pt, font: f }); y += lh; });
    };
    if (name) lineItems(best.nLines, best.pt, font, 'name');
    if (note) { if (name) y += GAP_NOTE; lineItems(best.tLines, best.np, NOTE_FONT, 'note'); }
    return { ok: true, items, namePt: best.pt, notePt: best.np, motifH: best.mh };
  }

  // a canvas-based measure for the browser (fonts must be loaded first)
  function canvasMeasure() {
    const c = typeof document !== 'undefined' ? document.createElement('canvas').getContext('2d') : null;
    const cache = new Map();
    return (text, font, pt) => {
      const k = font.family + font.style + font.weight + '|' + text;
      let w = cache.get(k);
      if (w == null) { c.font = cssFont(font, 100); w = c.measureText(text).width / 100; cache.set(k, w); }
      return w * pt * PT; // width in mm at this size
    };
  }

  /* ---------- SVG (preview, lesson, editor) ---------- */
  const NS = 'http://www.w3.org/2000/svg';
  function el(name, attrs, parent) {
    const e = document.createElementNS(NS, name);
    for (const k in attrs) if (attrs[k] != null) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  // draw one face's items into a <g> in face coordinates; user text goes in through textContent only
  function faceSVG(g, layout, ink, imgUrl) {
    for (const it of layout.items) {
      if (it.type === 'art') {
        // the design's own rectangle of the atlas, nothing outside it: a nested viewport clips it exactly
        const r = it.src, v = el('svg', { x: it.x, y: it.y, width: it.w, height: it.h, viewBox: `${r.x} ${r.y} ${r.width} ${r.height}`, preserveAspectRatio: 'xMidYMid meet', overflow: 'hidden' }, g);
        const url = imgUrl('atlas'); if (url) el('image', { href: url, x: 0, y: 0, width: it.aw || 1536, height: it.ah || 1024 }, v);
      }
      else if (it.type === 'motif') { const url = imgUrl(it.key); if (url) el('image', { href: url, x: it.x, y: it.y, width: it.w, height: it.h, preserveAspectRatio: 'xMidYMid meet' }, g); }
      else {
        const t = el('text', { x: it.x, y: it.y, 'text-anchor': 'middle', fill: it.ink || ink, 'font-family': `"${it.font.family}", Georgia, serif`, 'font-style': it.font.style, 'font-weight': it.font.weight, 'font-size': it.size.toFixed(3) }, g);
        t.textContent = it.text;
      }
    }
    return g;
  }

  /* ---------- Canvas (print) ---------- */
  function drawFaceCanvas(ctx, layout, ink, pxPerMm, images, turn) {
    const W = 100 * pxPerMm, H = 75 * pxPerMm;
    ctx.save();
    if (turn) { ctx.translate(W, H); ctx.rotate(Math.PI); } // a real 180° turn, not a mirror
    ctx.scale(pxPerMm, pxPerMm);
    for (const it of layout.items) {
      if (it.type === 'motif') { const im = images[it.key]; if (im && im.naturalWidth) ctx.drawImage(im, it.x, it.y, it.w, it.h); }
      else { ctx.font = cssFont(it.font, it.size); ctx.fillStyle = ink; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.fillText(it.text, it.x, it.y); }
    }
    ctx.restore();
  }

  /* ---------- PDF ----------
     One sign per portrait page, one page per copy, at 100% scale. Lettering is real vector text in the bundled fonts,
     turned 180° on the first face (a rotation, never a mirror). Each painting is placed at its native pixel size from
     its own rectangle of the atlas, never enlarged in pixels. Cut, scores, labels and the 50 mm line are vector.
     ctx: { layouts: { [pageKey]: layout }, fonts: { file: base64 }, art: (cardId, turned) => PNG data URL } */
  const PX = 12;
  function hexRGB(h) { const m = /^#?([0-9a-f]{6})$/i.exec(h || ''); const n = m ? parseInt(m[1], 16) : 0x183DA4; return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
  function registerFonts(doc, fonts) {
    FONT_FILES.forEach(f => { if (fonts[f.file]) { doc.addFileToVFS(f.file, fonts[f.file]); doc.addFont(f.file, f.pdf, 'normal'); } });
  }
  // characters the lettering can't draw, so nothing prints as an empty box
  function missingGlyphs(doc, layouts) {
    const out = new Set();
    Object.values(layouts).forEach(L => L.items.forEach(it => {
      if (it.type !== 'text') return;
      const m = doc.internal.getFont(it.font.pdf, 'normal').metadata, map = m && m.cmap && m.cmap.unicode && m.cmap.unicode.codeMap;
      if (!map) return;
      for (const ch of it.text) if (ch !== ' ' && map[ch.codePointAt(0)] == null) out.add(ch);
    }));
    return [...out];
  }
  function buildPdf(jsPDF, G, pages, fmtId, ctx) {
    const fmt = G.print.formats.find(f => f.id === fmtId) || G.print.formats[0];
    const doc = new jsPDF({ unit: 'mm', format: [fmt.width, fmt.height], orientation: 'portrait', compress: true });
    registerFonts(doc, ctx.fonts);
    const bad = missingGlyphs(doc, ctx.layouts);
    if (bad.length) { const e = new Error('missing glyphs'); e.glyphs = bad; throw e; }
    const x0 = (fmt.width - G.W) / 2, y0 = G.print.pageTopMm;
    const gray = [128, 128, 128], cobalt = [24, 61, 164], soft = [90, 90, 90];
    const label = fmt.id === 'A4' ? 'A4' : 'US Letter';
    pages.forEach((pg, i) => {
      if (i) doc.addPage([fmt.width, fmt.height], 'portrait');
      doc.setFont('helvetica', 'normal'); doc.setFontSize(6.5); doc.setTextColor(...cobalt);
      doc.text('LETTERSTAGE CLASS', 12, 14, { charSpace: 0.4 });
      doc.setTextColor(...soft); doc.text(`${label}  ·  page ${i + 1} of ${pages.length}`, fmt.width - 12, 14, { align: 'right' });
      doc.setFont('times', 'normal'); doc.setFontSize(17); doc.setTextColor(...cobalt); doc.text('The Help-Yourself Table', 12, 23);
      doc.setFont('helvetica', 'normal'); doc.setFontSize(7.5); doc.setTextColor(...soft);
      doc.text(pg.caption, 12, 29.5);
      doc.text('Print at 100% / Actual size, single-sided', fmt.width - 12, 29.5, { align: 'right' });
      const L = ctx.layouts[pg.key];
      ['front', 'back'].forEach(id => {
        const f = G.faces[id], T = faceTransform(f), turn = f.rot === 180;
        L.items.forEach(it => {
          if (it.type === 'art') {
            const a = T.map(it.x, it.y), b = T.map(it.x + it.w, it.y + it.h), data = ctx.art(it.card, turn);
            if (data) doc.addImage(data, 'PNG', x0 + Math.min(a[0], b[0]), y0 + Math.min(a[1], b[1]), it.w, it.h, 'art-' + it.card + (turn ? '-t' : ''), 'NONE');
          } else if (it.type === 'text') {
            doc.setFont(it.font.pdf, 'normal'); doc.setFontSize(it.pt); doc.setTextColor(...hexRGB(it.ink || ctx.ink));
            const w = doc.getTextWidth(it.text), p = T.map(it.x - w / 2, it.y);
            doc.text(it.text, x0 + p[0], y0 + p[1], turn ? { angle: 180 } : undefined);
          }
        });
      });
      // cut outline (solid) and scores (dashed)
      doc.setDrawColor(...gray); doc.setLineWidth(0.3);
      doc.rect(x0, y0, G.W, G.H, 'S');
      doc.setLineDashPattern([1.2, 1.2], 0);
      G.scores.forEach(s => doc.line(x0, y0 + s, x0 + G.W, y0 + s));
      doc.setLineDashPattern([], 0);
      doc.setFont('helvetica', 'normal'); doc.setFontSize(6); doc.setTextColor(...soft);
      doc.text('END A', x0 - 3, y0 + 4, { align: 'right' });
      const lx = x0 + G.W + 3;
      [['FRONT (prints upside down)', 37.5], ['75 mm  ·  ridge', G.scores[0]], ['BACK', 112.5], ['150 mm  ·  base fold', G.scores[1]], ['BASE  ·  40 mm', 170], ['190 mm  ·  flap fold', G.scores[2]], ['FLAP  ·  tape on this side', 200]]
        .forEach(([t, y]) => doc.text(t, lx, y0 + y + 1));
      doc.text('210 mm', x0 - 3, y0 + G.H, { align: 'right' });
      const yb = y0 + G.H + 7;
      doc.setFontSize(7); doc.setTextColor(...soft);
      doc.text('Cut the solid outline. Score the dashed lines. Fold with the lettering outside, then tape the flap inside the front panel.', 12, yb);
      const yc = yb + 8, cal = G.print.calibrationMm;
      doc.setDrawColor(40, 40, 40); doc.setLineWidth(0.3);
      doc.line(12, yc, 12 + cal, yc); doc.line(12, yc - 1.5, 12, yc + 1.5); doc.line(12 + cal, yc - 1.5, 12 + cal, yc + 1.5);
      doc.setTextColor(40, 40, 40); doc.setFont('helvetica', 'bold'); doc.text(`${cal} mm. Measure this line first.`, 12 + cal + 4, yc + 1);
      doc.setFont('helvetica', 'normal'); doc.setTextColor(...soft); doc.text(`${G.W} × ${G.H} mm trim`, fmt.width - 12, yc + 1, { align: 'right' });
    });
    return doc;
  }

  // dishes × quantity → pages; blank names stay blank for handwriting
  function pagesFor(dishes) {
    const out = [];
    dishes.forEach((d, di) => {
      const q = validQuantity(d.quantity) || 1;
      for (let c = 1; c <= q; c++) out.push({ dish: d, key: 'd' + di, caption: (clean(d.name, 60) || 'Blank sign for handwriting') + (q > 1 ? `  ·  copy ${c} of ${q}` : '') });
    });
    return out;
  }
  function validQuantity(v) {
    if (typeof v === 'string') { if (!/^\s*\d+\s*$/.test(v)) return null; v = Number(v); }
    return Number.isInteger(v) && v >= 1 && v <= 20 ? v : null;
  }

  /* ---------- the folded shape ----------
     A cabinet-style view of the real prism: 100 mm long, two 75 mm faces, 40 mm base, 72.284 mm tall.
     A flat face seen this way is an exact affine map, so its lettering stays crisp real text. */
  function prismView(G, kx = 0.55, ky = 0.32) {
    const P = G.prism, half = P.base / 2, h = P.height;
    const pr = (X, Y, Z) => [X + kx * Y, -Z - ky * Y];
    // front face: local (lx, ly), ly = 0 at the ridge → 3D (lx, half*(1-t), h*(1-t)), t = ly / side
    const o = pr(0, half, h), ax = pr(1, half, h), ay = pr(0, 0, 0);
    const m = [ax[0] - o[0], ax[1] - o[1], (ay[0] - o[0]) / P.side, (ay[1] - o[1]) / P.side, o[0], o[1]];
    return {
      face: m, // SVG matrix(a b c d e f) for the face box (100 × 75 local)
      front: [pr(0, 0, 0), pr(P.width, 0, 0), pr(P.width, half, h), pr(0, half, h)],
      end: [pr(P.width, 0, 0), pr(P.width, P.base, 0), pr(P.width, half, h)],
      ridge: [pr(0, half, h), pr(P.width, half, h)],
      shadow: [pr(-2, -1, 0), pr(P.width + 4, -1, 0), pr(P.width + 4, P.base + 3, 0), pr(-2, P.base + 3, 0)],
      box: (() => { const pts = [pr(-2, -1, 0), pr(P.width + 4, P.base + 3, 0), pr(0, half, h), pr(P.width, P.base, 0), pr(P.width + 4, -1, 0)]; const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]); return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; })(),
    };
  }

  return { PT, geometry, deepFreeze, faceTransform, layoutFace, layoutDesign, artRect, boxIn, FONT_FILES, missingGlyphs, wrap, clean, canvasMeasure, cssFont, LETTERING, NOTE_FONT, INKS, el, faceSVG, drawFaceCanvas, buildPdf, pagesFor, validQuantity, prismView, PX, NS };
});
