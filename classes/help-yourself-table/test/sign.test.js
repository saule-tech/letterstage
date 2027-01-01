// Unit tests for the Help-Yourself Table class: paper geometry, face mapping, text fitting and print pages.
// Run from the repository root:  node --test classes/help-yourself-table/test/
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const fs = require('fs');
const S = require('../sign.js');

const dir = path.join(__dirname, '..', 'data');
const read = f => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
const T = S.deepFreeze(read('template.json'));
const C = read('class.json');
const COL = S.deepFreeze(read('collection.json'));
const G = S.geometry(T);
// a stand-in for canvas measuring: every character is 0.5 em wide
const measure = (text, font, pt) => text.length * 0.5 * pt * S.PT;
const near = (a, b, e = 1e-6) => Math.abs(a - b) <= e;

test('class and template agree', () => {
  assert.equal(C.templateId, T.id);
  assert.deepEqual(C.steps.map(s => s.id), ['prepare', 'score', 'front', 'reverse', 'fold', 'serve']);
  assert.equal(C.status, 'published');
  assert.equal(C.episodeNumber, null);
  assert.equal(C.demoMenu.length, 6);
  assert.equal(COL.templateId, T.id); assert.equal(COL.classId, C.id);
  assert.deepEqual(C.demoMenu.map(d => d.artworkId), COL.cards.map(c => c.id), 'each demo dish has its matching design');
  assert.equal(C.actions.start, 'Start making');
  assert.equal(C.actions.print, 'Download print-ready PDF');
  assert.ok(Object.isFrozen(T) && Object.isFrozen(T.panels[0].rect), 'master template is frozen');
});

test('P01 trim and score lines', () => {
  assert.equal(G.W, 100); assert.equal(G.H, 210);
  assert.deepEqual(G.scores, [75, 150, 190]);
  assert.equal(G.ridge, 75);
  assert.deepEqual(['front', 'back', 'base', 'flap'].map(id => [G.panels[id].rect.y, G.panels[id].rect.height]), [[0, 75], [75, 75], [150, 40], [190, 20]]);
});

test('P01 front face turned 180°, back upright, both tops on the ridge, never mirrored', () => {
  const f = S.faceTransform(G.faces.front), b = S.faceTransform(G.faces.back);
  assert.equal(G.faces.front.rot, 180); assert.equal(G.faces.back.rot, 0);
  // local top edge (y = 0) lands on y = 75 for both faces
  assert.deepEqual(f.map(0, 0), [100, 75]); assert.deepEqual(f.map(100, 0), [0, 75]);
  assert.deepEqual(b.map(0, 0), [0, 75]); assert.deepEqual(b.map(100, 0), [100, 75]);
  // a turn keeps handedness: local left→right becomes strip right→left AND top→bottom flips (determinant +1)
  const [a0, a1] = [f.map(0, 0), f.map(1, 0)], [c0, c1] = [f.map(0, 0), f.map(0, 1)];
  const det = (a1[0] - a0[0]) * (c1[1] - c0[1]) - (a1[1] - a0[1]) * (c1[0] - c0[0]);
  assert.equal(det, 1);
  assert.match(f.svg, /rotate\(180 50 37\.5\)/);
  assert.doesNotMatch(f.svg + b.svg, /scale\(-1/);
});

test('safe areas stay 8 mm inside face edges and folds', () => {
  for (const id of ['front', 'back']) assert.deepEqual(G.faces[id].safe, { x: 8, y: 8, w: 84, h: 59 });
  // front safe rect mapped back to the strip is x 8..92, y 8..67
  const m = S.faceTransform(G.faces.front).map, a = m(8, 8), b = m(92, 67);
  assert.deepEqual([Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1])], [8, 8, 92, 67]);
});

test('P02 the folded prism is physically valid', () => {
  assert.ok(near(G.prism.height, 72.284, 0.001));
  assert.equal(G.prism.width, 100); assert.equal(G.prism.side, 75); assert.equal(G.prism.base, 40);
  const pv = S.prismView(G), [a, b, c, d] = pv.face;
  assert.ok(a * d - b * c > 0, 'face drawn without a mirror');
  // the face's bottom-left corner (0, 75) maps to the table edge at the front
  assert.ok(near(c * 75 + pv.face[4], pv.front[0][0]) && near(d * 75 + pv.face[5], pv.front[0][1]));
});

test('a broken template is refused', () => {
  const clone = () => JSON.parse(JSON.stringify(T));
  const bad1 = clone(); bad1.scoreLines[0].y1 = bad1.scoreLines[0].y2 = 74; assert.throws(() => S.geometry(bad1));
  const bad2 = clone(); bad2.panels[0].rotationDeg = 0; assert.throws(() => S.geometry(bad2), /ridge/);
  const bad3 = clone(); bad3.assembled.height = 80; assert.throws(() => S.geometry(bad3));
  const bad4 = clone(); bad4.panels[3].rect.height = 25; assert.throws(() => S.geometry(bad4));
});

test('demo dishes fit inside the safe area at full size', () => {
  for (const d of C.demoMenu) {
    const L = S.layoutFace(d, { lettering: 'italic', motif: 'm', motifAspect: 1 }, measure, G);
    assert.ok(L.ok, d.name);
    for (const it of L.items) {
      if (it.type === 'motif') { assert.ok(it.x >= 8 && it.x + it.w <= 92 && it.y >= 8 && it.y + it.h <= 67); }
      else { const w = measure(it.text, it.font, it.pt); assert.ok(it.x - w / 2 >= 8 - 1e-6 && it.x + w / 2 <= 92 + 1e-6, it.text); assert.ok(it.y <= 67 && it.y - it.size * 0.8 >= 8 - 1e-6); }
    }
  }
});

test('E03 long names wrap, then shrink, never below 14 pt; words are never cut', () => {
  const name = 'Slow-roasted lamb with salsa verde and greens'; // 45 characters
  const L = S.layoutFace({ name, note: 'Serve warm, with the green sauce beside' }, { lettering: 'serif', motifAspect: 1 }, measure, G);
  assert.ok(L.ok);
  const lines = L.items.filter(i => i.role === 'name').map(i => i.text);
  assert.equal(lines.join(' '), name, 'nothing dropped or truncated');
  assert.ok(L.namePt >= 14 && L.notePt >= 10);
  const big = S.layoutFace({ name: 'Supercalifragilisticexpialidociousandmorewords', note: '' }, { lettering: 'serif' }, measure, G);
  assert.equal(big.ok, false); assert.equal(big.overflow, 'name');
  const noteBad = S.layoutFace({ name: 'Cake', note: 'Abcdefghijklmnopqrstuvwxyzabcdefghijklmnopqrstuvwxyzabcdefghijklmnop' }, { lettering: 'serif' }, measure, G);
  assert.equal(noteBad.ok, false); assert.equal(noteBad.overflow, 'note');
});

test('blank names are allowed for handwriting; control characters are removed', () => {
  assert.equal(S.layoutFace({ name: '', note: '' }, { lettering: 'italic' }, measure, G).items.length, 0);
  assert.equal(S.clean('Lemon\u0000 \u202Epotatoes\n', 60), 'Lemon potatoes');
  assert.equal(S.clean('x'.repeat(90), 60).length, 60);
});

test('E04 quantities are whole numbers from 1 to 20', () => {
  for (const v of [1, 20, '3', ' 7 ']) assert.ok(S.validQuantity(v), String(v));
  for (const v of [0, -1, 1.5, 21, '1.5', 'abc', '', null, NaN, '2e1']) assert.equal(S.validQuantity(v), null, String(v));
});

test('X02 three dishes at 1/2/3 copies make six pages with the right captions', () => {
  const pages = S.pagesFor([{ name: 'Lemon potatoes', quantity: 1 }, { name: 'Herbed roast chicken', quantity: 2 }, { name: 'Citrus cake', quantity: 3 }]);
  assert.equal(pages.length, 6);
  assert.deepEqual(pages.map(p => p.key), ['d0', 'd1', 'd1', 'd2', 'd2', 'd2']);
  assert.equal(pages[5].caption, 'Citrus cake  ·  copy 3 of 3');
  assert.equal(S.pagesFor([{ name: '', quantity: 1 }])[0].caption, 'Blank sign for handwriting');
});

test('X01 print formats from the template', () => {
  assert.deepEqual(T.print.formats.map(f => [f.id, f.width, f.height]), [['A4', 210, 297], ['US_Letter', 215.9, 279.4]]);
  assert.equal(T.print.pageTopMm, 35); assert.equal(T.print.calibrationMm, 50); assert.equal(T.print.scale, 1);
  for (const f of T.print.formats) assert.ok(T.print.pageTopMm + 210 + 15 + 3 < f.height, 'strip, notes and calibration fit on ' + f.id);
});

test('V2 the six designs sit inside the atlas and never overlap', () => {
  const W = COL.atlas.widthPx, H = COL.atlas.heightPx;
  assert.equal(COL.cards.length, 6);
  const rs = COL.cards.map(c => c.sourceRectPx);
  for (const r of rs) assert.ok(r.x >= 0 && r.y >= 0 && r.x + r.width <= W && r.y + r.height <= H);
  for (let i = 0; i < rs.length; i++) for (let j = i + 1; j < rs.length; j++) {
    const a = rs[i], b = rs[j], apart = a.x + a.width <= b.x || b.x + b.width <= a.x || a.y + a.height <= b.y || b.y + b.height <= a.y;
    assert.ok(apart, `${COL.cards[i].id} and ${COL.cards[j].id}`);
  }
  // the atlas file really is that size (PNG header)
  const png = fs.readFileSync(path.join(__dirname, '..', 'art', 'summer-atlas.png'));
  assert.equal(png.readUInt32BE(16), W); assert.equal(png.readUInt32BE(20), H);
});

test('V2 painting is drawn contain with a 2 mm inset, aspect kept, never cropped', () => {
  for (const c of COL.cards) {
    const a = S.artRect(c, COL.atlas.faceInsetMm), r = c.sourceRectPx;
    assert.ok(near(a.w / a.h, r.width / r.height, 1e-9));
    assert.ok(a.x >= 2 - 1e-9 && a.y >= 2 - 1e-9 && a.x + a.w <= 98 + 1e-9 && a.y + a.h <= 73 + 1e-9);
    assert.ok(near(a.w, 96) || near(a.h, 71), 'touches the inset box on one side');
  }
});

test('V2 default names and notes fit their design boxes, inside the safe area, on both faces', () => {
  for (const c of COL.cards) {
    const L = S.layoutDesign({ name: c.name, note: c.note }, c, { lettering: 'italic' }, measure, G, COL);
    assert.ok(L.ok, c.id);
    assert.equal(L.items[0].type, 'art'); assert.deepEqual(L.items[0].src, c.sourceRectPx);
    const names = L.items.filter(i => i.role === 'name');
    assert.equal(names.map(i => i.text).join(' '), c.name);
    assert.deepEqual(names.map(i => i.text), c.nameLines, 'the design’s own line split is used for its default name');
    for (const it of L.items.filter(i => i.type === 'text')) {
      const w = measure(it.text, it.font, it.pt);
      assert.ok(it.x - w / 2 >= 8 - 1e-6 && it.x + w / 2 <= 92 + 1e-6, `${c.id}: ${it.text}`);
      assert.ok(it.y <= 67 + 1e-6 && it.y - it.size * 0.8 >= 8 - 1e-6, `${c.id}: ${it.text} vertical`);
    }
    if (c.note) assert.ok(L.items.some(i => i.role === 'note'), 'note placed');
    assert.equal(L.items.find(i => i.role === 'name').ink, c.ink, 'designed ink colour');
  }
});

test('V2 a note switches the name into its smaller box; long names wrap or warn on every design', () => {
  for (const c of COL.cards) {
    const a = S.layoutDesign({ name: 'Roast squash', note: '' }, c, { lettering: 'italic' }, measure, G, COL);
    const b = S.layoutDesign({ name: 'Roast squash', note: 'Vegetarian, served warm' }, c, { lettering: 'italic' }, measure, G, COL);
    assert.ok(a.ok && b.ok, c.id);
    assert.ok(b.nameBox.h <= a.nameBox.h + 1e-9, c.id + ' uses nameWithNoteBoxNorm');
    const long = S.layoutDesign({ name: 'Slow-roasted lamb with salsa verde and greens', note: '' }, c, { lettering: 'serif' }, measure, G, COL);
    if (long.ok) assert.equal(long.items.filter(i => i.role === 'name').map(i => i.text).join(' '), 'Slow-roasted lamb with salsa verde and greens');
    else assert.equal(long.overflow, 'name');
    const huge = S.layoutDesign({ name: 'Supercalifragilisticexpialidociousandmorewords', note: '' }, c, { lettering: 'italic' }, measure, G, COL);
    assert.equal(huge.ok, false);
    const blank = S.layoutDesign({ name: '', note: '' }, c, { lettering: 'italic' }, measure, G, COL);
    assert.ok(blank.ok && blank.items.length === 1 && blank.items[0].type === 'art', 'blank keeps the painting for hand lettering');
  }
});

test('emoji are left out of names, since the lettering cannot print them', () => {
  assert.equal(S.clean('Crème brûlée 🍮', 60), 'Crème brûlée');
});
