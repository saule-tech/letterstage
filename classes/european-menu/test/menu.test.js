// node --test classes/european-menu/test/menu.test.js
const test = require('node:test');
const assert = require('node:assert');
const M = require('../menu.js');

// a stand-in for the browser's font measuring: about half an em per character
const measure = (t, font, pt) => String(t).length * pt * M.PT * (font === 'script' ? 0.42 : 0.48);
const texts = L => L.items.filter(i => i.type === 'text');

test('every sample fits one card at full size, centred, inside the margins', () => {
  for (const lang of ['fr', 'it', 'en']) {
    const L = M.layoutMenu(M.SAMPLES[lang], measure);
    assert.ok(L.fits, lang);
    assert.strictEqual(L.scale, 1, lang);
    for (const it of texts(L)) {
      assert.strictEqual(it.x, M.CARD.W / 2);
      assert.ok(it.x - it.w / 2 >= M.CARD.side - 0.01 && it.x + it.w / 2 <= M.CARD.W - M.CARD.side + 0.01, it.text);
      assert.ok(it.y > M.CARD.top && it.y < M.CARD.H - M.CARD.bottom + 0.01, it.text);
    }
  }
});

test('three levels: dishes are larger than course names and details', () => {
  const L = M.layoutMenu(M.SAMPLES.fr, measure);
  const size = r => Math.max(...texts(L).filter(i => i.role === r).map(i => i.pt));
  assert.ok(size('dish') > size('course') && size('dish') > size('detail'));
});

test('more space between courses than inside one', () => {
  const L = M.layoutMenu(M.SAMPLES.fr, measure);
  for (let i = 0; i + 1 < L.spans.length; i++) {
    const gap = L.spans[i + 1].top - L.spans[i].bottom;
    assert.ok(gap >= 7, 'gap ' + gap);
  }
});

test('courses keep serving order and never overlap the signature', () => {
  const L = M.layoutMenu(M.SAMPLES.it, measure);
  const heads = texts(L).filter(i => i.role === 'course').map(i => i.text);
  assert.deepStrictEqual(heads, ['Antipasto', 'Primo', 'Secondo', 'Dolce']);
  assert.ok(L.spans[L.spans.length - 1].bottom <= L.footTop + 0.01);
});

test('a full menu shrinks together, and an impossible one says so', () => {
  const seven = Object.assign({}, M.SAMPLES.en, { courses: Array.from({ length: 7 }, (_, i) => ({ course: 'Course', dish: 'A dish with a fairly long name ' + i, detail: 'and a second line about what comes with it' })) });
  const L = M.layoutMenu(seven, measure);
  assert.ok(L.scale < 1);
  const huge = Object.assign({}, seven, { courses: seven.courses.map(c => Object.assign({}, c, { detail: c.detail + ' and more and more words that keep going on' })) });
  const H = M.layoutMenu(huge, measure);
  assert.strictEqual(H.fits, false);
  assert.ok(H.scale >= 0.78);
});

test('a word too wide for the card is reported, not hidden', () => {
  const L = M.layoutMenu(Object.assign({}, M.SAMPLES.en, { courses: [{ course: 'Main', dish: 'W'.repeat(60), detail: '' }] }), measure);
  assert.strictEqual(L.fits, false);
  assert.ok(L.tooWide.length);
});

test('menus are cleaned: length limits, no control characters or emoji, at most seven courses', () => {
  const m = M.fixMenu({ lang: 'xx', title: 'Menu\u0007 🍋', courses: Array.from({ length: 12 }, () => ({ course: 'C', dish: 'x'.repeat(200) })) });
  assert.strictEqual(m.lang, 'fr');
  assert.strictEqual(m.title, 'Menu');
  assert.strictEqual(m.courses.length, M.MAX_COURSES);
  assert.strictEqual(m.courses[0].dish.length, 60);
  assert.strictEqual(m.art, 'lemon');
});

test('switching language: an untouched sample swaps; an edited menu only renames known course names', () => {
  assert.strictEqual(M.switchLang(M.SAMPLES.fr, 'it').occasion, 'Cena in giardino');
  const mine = Object.assign({}, M.SAMPLES.fr, { occasion: 'Chez nous', courses: [{ course: 'Entrée', dish: 'Soupe', detail: '' }, { course: 'Mon plat', dish: 'Poulet', detail: '' }] });
  const it = M.switchLang(mine, 'it');
  assert.strictEqual(it.occasion, 'Chez nous');
  assert.deepStrictEqual(it.courses.map(c => c.course), ['Antipasto', 'Mon plat']);
  assert.strictEqual(it.courses[0].dish, 'Soupe');
});

test('the next course added is the first not yet on the menu, in serving order', () => {
  assert.strictEqual(M.nextCourse(M.fixMenu(M.SAMPLES.fr)), 'Apéritif');
  assert.strictEqual(M.nextCourse(M.fixMenu(Object.assign({}, M.SAMPLES.it, { courses: [{ course: 'Aperitivo', dish: 'x' }] }))), 'Antipasto');
});

test('two menus to a sheet', () => {
  assert.strictEqual(M.sheets(1), 1); assert.strictEqual(M.sheets(2), 1); assert.strictEqual(M.sheets(7), 4); assert.strictEqual(M.sheets(99), 20);
  // two DL cards fit side by side on both papers, with room for crop marks
  for (const P of Object.values(M.PAGES)) assert.ok(P.w - 2 * M.CARD.W >= 11 && P.h - M.CARD.H >= 60);
});

test('an added course lands in serving order', () => {
  const m = M.fixMenu(M.SAMPLES.fr);
  const at = M.addCourse(m);
  assert.strictEqual(at, 0);
  assert.deepStrictEqual(m.courses.map(c => c.course), ['Apéritif', 'Entrée', 'Plat', 'Fromage', 'Dessert']);
  M.addCourse(m);
  assert.strictEqual(m.courses[m.courses.length - 1].course, 'Café');
});
