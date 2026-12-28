/* Letterstage Studio — Food gifts: 47 printable formats for homemade presents.
   Loads after templates.js (it adds formats, layouts and words) and before app.js.
   Every piece is a real dieline in millimetres: cut lines, folds, glue tabs, ribbon holes
   and, where it matters, measurements you can change to fit your own jar, bottle, loaf or box. */

/* ---------- die-cut outlines ---------- */

// Scalloped circle: jar bonnets and pie toppers.
SHAPE_EXTRA.scallopcircle = (w, h, i) => {
  const R = Math.min(w, h) / 2 - i, n = Math.max(12, Math.round(Math.PI * 2 * R / 15)), pts = [];
  for (let k = 0; k < n * 24; k++) {
    const t = k / (n * 24) * Math.PI * 2, bump = Math.abs(Math.sin(t * n / 2));
    const r = R - 4.5 + 4.5 * Math.pow(bump, 0.55);
    pts.push([w / 2 + r * Math.cos(t), h / 2 + r * Math.sin(t)]);
  }
  return pts;
};
// A thumb notch so the cookie comes out easily: a half circle bitten out of the top edge.
SHAPE_EXTRA.notcht = (w, h, i) => {
  const r = Math.min(13, w * 0.14), cx = w / 2;
  return [[i, i], ...arcPts(cx, i, r, Math.PI, 0, 18), [w - i, i], [w - i, h - i], [i, h - i]];
};
// Swallowtail flag ends: the notch sits on the left (flagl) or right (flagr) edge.
SHAPE_EXTRA.flagl = (w, h, i) => { const n = Math.min(10, w * 0.2); return [[i, i], [w - i, i], [w - i, h - i], [i, h - i], [n + i, h / 2]]; };
SHAPE_EXTRA.flagr = (w, h, i) => { const n = Math.min(10, w * 0.2); return [[i, i], [w - i, i], [w - n - i, h / 2], [w - i, h - i], [i, h - i]]; };
// Hexagon: honey pots.
SHAPE_EXTRA.hexagon = (w, h, i) => { const q = w / 4; return inset([[q, 0], [w - q, 0], [w, h / 2], [w - q, h], [q, h], [0, h / 2]], i); };
// Tuck flaps: rounded far corners. tuck:t attaches along its bottom edge, tuck:b along its top edge.
SHAPE_EXTRA.tuck = (w, h, i, dir) => {
  const r = Math.min(h * 0.8, w * 0.25), P = Math.PI;
  const pts = dir === 'b'
    ? [[i, i], [w - i, i], ...arcPts(w - r - i, h - r - i, r, 0, P / 2, 10), ...arcPts(r + i, h - r - i, r, P / 2, P, 10)]
    : [...arcPts(r + i, r + i, r, P, 1.5 * P, 10), ...arcPts(w - r - i, r + i, r, 1.5 * P, 2 * P, 10), [w - i, h - i], [i, h - i]];
  return pts;
};
// Lens-shaped ends of a pillow box: a body panel with a soft arc at the top and the bottom.
SHAPE_EXTRA.pillow = (w, h, i, e) => {
  e = +e || w * 0.3;
  const P = [], N = 40;
  for (let k = 0; k <= N; k++) { const u = k / N; P.push([i + (w - 2 * i) * u, e - (e - i) * Math.sin(Math.PI * u)]); }
  for (let k = 0; k <= N; k++) { const u = 1 - k / N; P.push([i + (w - 2 * i) * u, h - e + (e - i) * Math.sin(Math.PI * u)]); }
  return P;
};
// Treat cone: a sector of a circle, apex at the bottom. param = "radius,angle in degrees".
function conePts(r, A) {
  const a0 = -Math.PI / 2 - A / 2, pts = [[0, 0]];
  for (let k = 0; k <= 72; k++) { const a = a0 + A * k / 72; pts.push([r * Math.cos(a), r * Math.sin(a)]); }
  return pts;
}
SHAPE_EXTRA.cone = (w, h, i, param) => {
  const [r, deg] = String(param).split(',').map(Number), pts = conePts(r, deg * Math.PI / 180);
  return inset(pts.map(([x, y]) => [x + w / 2, y + h]), i);
};
// Cupcake collar: a slice of a ring with a scalloped top edge. param = "inner,outer,angle in degrees".
function arcbandPts(r1, r2, A, scallop = 2.2) {
  const a0 = -Math.PI / 2 - A / 2, pts = [], n = Math.max(6, Math.round(r2 * A / 13));
  for (let k = 0; k <= 160; k++) { const u = k / 160, a = a0 + A * u, bump = scallop * Math.pow(Math.abs(Math.sin(u * n * Math.PI)), 0.6); pts.push([(r2 + bump - scallop) * Math.cos(a), (r2 + bump - scallop) * Math.sin(a)]); }
  for (let k = 0; k <= 60; k++) { const a = a0 + A * (1 - k / 60); pts.push([r1 * Math.cos(a), r1 * Math.sin(a)]); }
  return pts;
}
function arcbandBox(r1, r2, A) {
  const pts = arcbandPts(r1, r2, A), xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
  return { pts, x0: Math.min(...xs), y0: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) };
}
SHAPE_EXTRA.arcband = (w, h, i, param) => {
  const [r1, r2, deg] = String(param).split(',').map(Number), b = arcbandBox(r1, r2, deg * Math.PI / 180);
  return inset(b.pts.map(([x, y]) => [x - b.x0, y - b.y0]), i);
};

/* ---------- nets ---------- */
const r1 = x => Math.round(x * 10) / 10;

// A tube open at both ends (sleeves and wrappers). Net from the inside: glue tab | back | side | front | side.
function sleeveNet(fw, d, h, tab = 12) {
  const xB = tab, xA = tab + fw, xF = tab + fw + d, xS = xF + fw;
  return {
    panels: [R(xF, 0, fw, h), R(xA, 0, d, h), R(xB, 0, fw, h), R(0, 0, tab, h, 'flap-l-tab'), R(xS, 0, d, h)],
    hinges: [{ p: 0, c: 1, closed: 90, open: 18, delay: 0.1 }, { p: 0, c: 4, closed: 90, open: 18 }, { p: 1, c: 2, closed: 90, open: 18, delay: 0.2 }, { p: 2, c: 3, closed: 90, open: 30, delay: 0.3 }],
    roles: { front: ['outside', 0], rear: ['outside', 2], sideA: ['outside', 1], sideB: ['outside', 4] }, glue: [3],
  };
}
// A reverse tuck-end box: lid on the back, base flap on the front, dust flaps on the sides.
function tuckBox(w, d, h, { tab = 12, ribbon = false } = {}) {
  const tk = Math.min(15, Math.max(10, d * 0.6)), df = r1(Math.min(d * 0.8, w * 0.45)), Y0 = tk + d;
  const xS1 = tab, xB = tab + d, xS2 = tab + d + w, xF = tab + 2 * d + w;
  const net = {
    panels: [R(xF, Y0, w, h), R(xS2, Y0, d, h), R(xB, Y0, w, h), R(xS1, Y0, d, h), R(0, Y0, tab, h, 'flap-l-tab'),
      R(xB, tk, w, d), R(xB, 0, w, tk, 'tuck:t'), R(xF, Y0 + h, w, d), R(xF, Y0 + h + d, w, tk, 'tuck:b'),
      R(xS1, Y0 - df, d, df, 'flap-t-tab'), R(xS2, Y0 - df, d, df, 'flap-t-tab'), R(xS1, Y0 + h, d, df, 'flap-b-tab'), R(xS2, Y0 + h, d, df, 'flap-b-tab')],
    hinges: [
      { p: 0, c: 1, closed: 90, open: 12, delay: 0.05 }, { p: 1, c: 2, closed: 90, open: 12, delay: 0.1 }, { p: 2, c: 3, closed: 90, open: 12, delay: 0.15 }, { p: 3, c: 4, closed: 90, open: 25, delay: 0.2 },
      { p: 3, c: 9, closed: 90, open: 30, delay: 0.25 }, { p: 1, c: 10, closed: 90, open: 30, delay: 0.25 }, { p: 3, c: 11, closed: 90, open: 30, delay: 0.25 }, { p: 1, c: 12, closed: 90, open: 30, delay: 0.25 },
      { p: 2, c: 5, closed: 90, open: 40, delay: 0.35 }, { p: 5, c: 6, closed: 90, open: 30, delay: 0.45 },
      { p: 0, c: 7, closed: 90, open: 40, delay: 0.35 }, { p: 7, c: 8, closed: 90, open: 30, delay: 0.45 },
    ],
    roles: { front: ['outside', 0], rear: ['outside', 2], lid: ['outside', 5], sideA: ['outside', 1], sideB: ['outside', 3] }, glue: [4],
  };
  if (ribbon) net.holes = [0.38, 0.62].flatMap(u => [{ x: r1(xF + w * u), y: r1(Y0 + 7.5), r: 2.5 }, { x: r1(xB + w * u), y: r1(tk - 7.5), r: 2.5 }]);
  return net;
}
// Matchbox drawer: base with four walls; the long walls carry corner tabs that glue inside the ends.
function trayNet(L, W, h) {
  const t = Math.min(10, h - 2);
  return {
    panels: [R(h, h, L, W), R(h, 0, L, h), R(h, h + W, L, h), R(0, h, h, W), R(h + L, h, h, W),
      R(h - t, 0, t, h, 'flap-l-tab'), R(h + L, 0, t, h, 'flap-r-tab'), R(h - t, h + W, t, h, 'flap-l-tab'), R(h + L, h + W, t, h, 'flap-r-tab')],
    hinges: [{ p: 0, c: 1, closed: 90, open: 20 }, { p: 0, c: 2, closed: 90, open: 20 }, { p: 0, c: 3, closed: 90, open: 20, delay: 0.2 }, { p: 0, c: 4, closed: 90, open: 20, delay: 0.2 },
      { p: 1, c: 5, closed: 90, open: 30, delay: 0.1 }, { p: 1, c: 6, closed: 90, open: 30, delay: 0.1 }, { p: 2, c: 7, closed: 90, open: 30, delay: 0.1 }, { p: 2, c: 8, closed: 90, open: 30, delay: 0.1 }],
    roles: { front: ['inside', 0], rear: ['outside', 0], end: ['outside', 4] }, glue: [5, 6, 7, 8],
  };
}
// A flat pocket or bag: front, a back that folds up behind it, a side seam tab and a base flap.
function pocketNet(w, h, hb, { tab = 14, base = 0 } = {}) {
  const net = {
    panels: [R(tab, 0, w, h, 'notcht'), R(tab, h, w, hb), R(0, h, tab, hb, 'flap-l-tab'), R(tab + w, h, tab, hb, 'flap-r-tab')],
    hinges: [{ p: 1, c: 2, closed: 178, open: 40, delay: 0.3 }, { p: 1, c: 3, closed: 178, open: 40, delay: 0.3 }],
    roles: { front: ['outside', 0], rear: ['outside', 1] }, glue: [2, 3],
  };
  // the back folds up behind the front; built from the front, the order of the hinges matters
  net.hinges.unshift({ p: 0, c: 1, closed: 178.6, open: 24 });
  return net;
}
// A paper bag with a glued base: front | back folded at one side, seam tab on the other, base flap.
function bagNet(w, h, { tab = 14, base = 18 } = {}) {
  return {
    panels: [R(tab, 0, w, h), R(0, 0, tab, h, 'flap-l-tab'), R(tab, h, w, base, 'flap-b-tab'), R(tab + w, 0, w, h)],
    hinges: [{ p: 0, c: 1, closed: 178, open: 50, delay: 0.3 }, { p: 0, c: 2, closed: 177.5, open: 50, delay: 0.3 }, { p: 0, c: 3, closed: 179, open: 28 }],
    roles: { front: ['outside', 0], rear: ['outside', 3] }, glue: [1, 2],
  };
}

/* ---------- the catalogue ---------- */
// group: bakery | jars | sweets | boxes | notes  (the quieter filters inside Food gifts)
const FOOD_GROUPS = [
  { id: 'all', name: 'All' }, { id: 'bakery', name: 'Bakery' }, { id: 'jars', name: 'Jars & bottles' }, { id: 'sweets', name: 'Sweets' },
  { id: 'boxes', name: 'Boxes & sleeves' }, { id: 'notes', name: 'Notes & recipes' }, { id: 'sets', name: 'Gift sets' },
];
const P90 = { min: 80, max: 120, rec: 90 }, P120 = { min: 90, max: 160, rec: 120 }, PCARD = { min: 250, max: 350, rec: 300 }, PBOX = { min: 250, max: 350, rec: 300 },
  PSLEEVE = { min: 160, max: 250, rec: 200 }, PSTICK = { min: 80, max: 160, rec: 120 };
const dimDefaults = f => Object.fromEntries((f.dims || []).map(d => [d.k, d.def]));

// formats whose dieline follows your measurements
const MEASURED = {
  sourdough: { dims: [{ k: 'len', label: 'Over the loaf, side to side', def: 260, min: 160, max: 800 }, { k: 'wide', label: 'Band width', def: 85, min: 50, max: 150 }],
    build: ({ len, wide }) => ({ panels: FLAT(len, wide), holes: [[9, 0.32], [9, 0.68], [len - 9, 0.32], [len - 9, 0.68]].map(([x, f]) => ({ x, y: r1(wide * f), r: 2.4 })), size: `Wraps a loaf · ${len} × ${wide} mm` }) },
  loafband: { dims: [{ k: 'len', label: 'Round the tin or box', def: 240, min: 120, max: 800 }, { k: 'wide', label: 'Band width', def: 55, min: 25, max: 120 }],
    build: ({ len, wide }) => ({ panels: FLAT(len + 15, wide), size: `Wraps a loaf cake · ${len + 15} × ${wide} mm` }) },
  cookiesleeve: { dims: [{ k: 'cookie', label: 'Cookie across', def: 85, min: 50, max: 140 }],
    build: ({ cookie }) => { const w = cookie + 12, h = cookie + 10, n = pocketNet(w, h, h + 10); return { ...n, size: `Holds a ${cookie} mm cookie · ${w} × ${h} mm` }; } },
  jarbonnet: { dims: [{ k: 'lid', label: 'Lid across', def: 70, min: 40, max: 120 }, { k: 'drop', label: 'How far it hangs down', def: 38, min: 20, max: 70 }],
    build: ({ lid, drop }) => {
      const D = lid + 2 * drop, R0 = lid / 2 + 12, n = 12;
      return { panels: FLAT(D, D, 'scallopcircle'), size: `Fits a ${lid} mm lid · ${D} mm across`,
        holes: Array.from({ length: n }, (_, k) => ({ x: r1(D / 2 + R0 * Math.cos(k / n * 2 * Math.PI)), y: r1(D / 2 + R0 * Math.sin(k / n * 2 * Math.PI)), r: 1.8 })) };
    } },
  jarseal: { dims: [{ k: 'lid', label: 'Lid across', def: 70, min: 40, max: 120 }, { k: 'drop', label: 'Down each side', def: 30, min: 10, max: 60 }],
    build: ({ lid, drop }) => ({ panels: FLAT(lid + 2 * drop, 25, 'rounded'), size: `Over a ${lid} mm lid · ${lid + 2 * drop} × 25 mm` }) },
  bottlehanger: { dims: [{ k: 'neck', label: 'Neck across, just under the cap', def: 30, min: 18, max: 60 }],
    build: ({ neck }) => {
      const w = 70, t = r1(neck + 20), hgt = 90, r = r1(neck / 2 + 1.5);
      return { panels: [R(0, hgt, w, t), R(0, 0, w, hgt), R(0, hgt + t, w, hgt)],
        hinges: [{ p: 0, c: 1, closed: 90, open: 30 }, { p: 0, c: 2, closed: 90, open: 30 }], holes: [{ x: w / 2, y: r1(hgt + t / 2), r }],
        roles: { front: ['outside', 2], rear: ['outside', 1], top: ['outside', 0] }, size: `Hangs from a ${neck} mm neck · 70 × 90 mm` };
    } },
  chocwrapper: { dims: [{ k: 'bw', label: 'Bar width', def: 80, min: 40, max: 110 }, { k: 'bl', label: 'Bar length', def: 156, min: 80, max: 200 }, { k: 'bd', label: 'Bar thickness', def: 9, min: 4, max: 25 }],
    build: ({ bw, bl, bd }) => { const fw = r1(bw + 1.5), d = r1(bd + 1), h = Math.round(bl * 0.8); return { ...sleeveNet(fw, d, h), size: `Fits a ${bw} × ${bl} mm bar · ${fw} × ${h} mm` }; } },
  biscuitsleeve: { dims: [{ k: 'bw', label: 'Box width', def: 85, min: 40, max: 200 }, { k: 'bd', label: 'Box depth', def: 25, min: 10, max: 120 }, { k: 'h', label: 'Sleeve height', def: 70, min: 30, max: 180 }],
    build: ({ bw, bd, h }) => { const fw = r1(bw + 1.5), d = r1(bd + 1.5); return { ...sleeveNet(fw, d, h), size: `Slides over a ${bw} × ${bd} mm box · ${h} mm tall` }; } },
  pillowbox: { dims: [{ k: 'w', label: 'Width', def: 80, min: 50, max: 120 }, { k: 'l', label: 'Length', def: 110, min: 60, max: 170 }],
    build: ({ w, l }) => {
      const e = r1(w * 0.3), H = l + 2 * e, tab = 12;
      const arc = (x0, y, dir) => Array.from({ length: 25 }, (_, k) => [r1(x0 + w * k / 24), r1(y + dir * e * Math.sin(Math.PI * k / 24))]);
      return { panels: [R(tab + w, 0, w, H, 'pillow:' + e), R(tab, 0, w, H, 'pillow:' + e), R(0, e, tab, l, 'flap-l-tab')],
        hinges: [{ p: 0, c: 1, closed: 172, open: 30 }, { p: 1, c: 2, closed: 176, open: 40, delay: 0.2 }],
        roles: { front: ['outside', 0], rear: ['outside', 1] }, glue: [2],
        scores: [tab, tab + w].flatMap(x0 => [arc(x0, e, 1), arc(x0, e + l, -1)]), size: `Pillow box · ${w} × ${l} mm` };
    } },
  bonbonbox: { dims: [{ k: 'w', label: 'Width', def: 70, min: 40, max: 110 }, { k: 'd', label: 'Depth', def: 45, min: 25, max: 90 }, { k: 'h', label: 'Height', def: 28, min: 15, max: 80 }],
    build: ({ w, d, h }) => ({ ...tuckBox(w, d, h), size: `Tuck box · ${w} × ${d} × ${h} mm` }) },
  favourbox: { dims: [{ k: 'w', label: 'Width', def: 45, min: 35, max: 90 }, { k: 'd', label: 'Depth', def: 45, min: 25, max: 90 }, { k: 'h', label: 'Height', def: 45, min: 25, max: 90 }],
    build: ({ w, d, h }) => ({ ...tuckBox(w, d, h, { ribbon: true }), size: `Ties with a ribbon · ${w} × ${d} × ${h} mm` }) },
  matchbox: { dims: [{ k: 'L', label: 'Drawer length', def: 55, min: 35, max: 120 }, { k: 'W', label: 'Drawer width', def: 36, min: 25, max: 90 }, { k: 'h', label: 'Drawer height', def: 15, min: 8, max: 40 }],
    build: ({ L, W, h }) => ({ ...sleeveNet(r1(W + 1.5), r1(h + 1), L), size: `Sleeve and drawer · ${L} × ${W} × ${h} mm` }) },
  matchtray: { dims: [{ k: 'L', label: 'Drawer length', def: 55, min: 35, max: 120 }, { k: 'W', label: 'Drawer width', def: 36, min: 25, max: 90 }, { k: 'h', label: 'Drawer height', def: 15, min: 8, max: 40 }],
    build: ({ L, W, h }) => ({ ...trayNet(L, W, h), size: `Drawer · ${L} × ${W} × ${h} mm` }) },
  cone: { dims: [{ k: 'top', label: 'Opening across', def: 80, min: 40, max: 150 }, { k: 'slant', label: 'Side length', def: 150, min: 80, max: 300 }],
    build: ({ top, slant }) => {
      top = Math.min(top, Math.round(slant * 0.9)); // wider than that, the cone would not close
      const A = Math.PI * top / slant + 14 / slant, w = r1(2 * slant * Math.sin(Math.min(A, Math.PI) / 2)), h = slant, deg = +(A * 180 / Math.PI).toFixed(3);
      const ov = 14 / slant, a1 = -Math.PI / 2 + A / 2, glue = [[0, 0], ...Array.from({ length: 9 }, (_, k) => { const a = a1 - ov + ov * k / 8; return [slant * Math.cos(a), slant * Math.sin(a)]; })].map(([x, y]) => [r1(x + w / 2), r1(y + h)]);
      return { panels: FLAT(w, h, `cone:${slant},${deg}`), glue: [glue], size: `Opens ${top} mm wide · ${slant} mm long` };
    } },
  cupcake: { dims: [{ k: 'bot', label: 'Base across', def: 50, min: 30, max: 90 }, { k: 'top', label: 'Top across', def: 64, min: 35, max: 110 }, { k: 'ht', label: 'Height', def: 38, min: 20, max: 70 }],
    build: ({ bot, top, ht }) => {
      top = Math.max(top, bot + 4);
      const s = Math.hypot(ht, (top - bot) / 2), r2 = s * top / (top - bot), r1_ = r2 - s, A = (Math.PI * top + 12) / r2, b = arcbandBox(r1_, r2, A);
      return { panels: FLAT(r1(b.w), r1(b.h), `arcband:${r1_.toFixed(2)},${r2.toFixed(2)},${(A * 180 / Math.PI).toFixed(3)}`), size: `Fits a ${bot} mm base · ${ht} mm tall` };
    } },
};
const fx = (id, def) => ({ id, ...def, ...(MEASURED[id] ? { dims: MEASURED[id].dims, build: MEASURED[id].build, ...MEASURED[id].build(dimDefaults(MEASURED[id])) } : {}) });
const env = (bw, bh, side, top, bottom, shape) => envelopeNet(bw, bh, side, top, bottom, shape);

const FOOD_FORMATS = [
  /* the twelve starred formats (Episode 4) */
  fx('sourdough', { group: 'bakery', star: true, kind: 'stack', gc: 'sourdough', name: 'Sourdough wrap', pose: 'lie', oneSided: true, noShapes: true, hinges: [], roles: FR, paper: P120,
    guide: ['Wrap the band over the top of the cooled loaf, thread twine through the holes at each end and tie it underneath. Wrap the loaf in baking paper first.'] }),
  fx('cookiesleeve', { group: 'bakery', star: true, kind: 'gift', gc: 'cookiesleeve', name: 'Cookie sleeve', pose: 'lie', noShapes: true, paper: { min: 200, max: 300, rec: 250 },
    assembly: ['Fold the two side tabs in, then fold the back up behind the front.', 'Glue the outside of each side tab to the inside of the front. Leave the top open.', 'Slip the cookie into a glassine or baking-paper bag first, then into the sleeve, so butter never touches the card.'] }),
  fx('jarbonnet', { group: 'jars', star: true, kind: 'stack', gc: 'jarbonnet', name: 'Jar bonnet', pose: 'lie', oneSided: true, noShapes: true, hinges: [], roles: FR, paper: P90,
    guide: ['Thread a thin ribbon in and out through the ring of holes, set the bonnet over the lid and pull the ribbon to gather it under the rim. Tie a bow.', 'Thin paper (80–100 gsm) drapes best. For a fabric bonnet, print on iron-on transfer and press it onto cotton.'] }),
  fx('jarseal', { group: 'jars', star: true, kind: 'stack', gc: 'jarseal', name: 'Jar seal', pose: 'lie', sticker: true, oneSided: true, noShapes: true, hinges: [], roles: FR, paper: PSTICK,
    guide: ['Centre the seal on the lid and press each end down the side of the jar, so it shows if the jar has been opened.'] }),
  fx('bottlehanger', { group: 'jars', star: true, kind: 'gift', gc: 'bottlehanger', name: 'Bottle neck hanger', pose: 'lie', noShapes: true, paper: { min: 250, max: 350, rec: 300 },
    assembly: ['Fold both long panels down, printed side out, so the hole sits flat on top like a collar.', 'Slip the hole over the bottle cap and let the panels hang either side of the neck.'] }),
  fx('chocwrapper', { group: 'sweets', star: true, kind: 'gift', gc: 'chocwrapper', name: 'Chocolate bar wrapper', pose: 'lie', noShapes: true, paper: { min: 100, max: 160, rec: 120 },
    assembly: ['Wrap the bar in foil first.', 'Fold along each score round the bar, then glue the outside of the narrow tab to the inside of the far side panel.', 'Slide the wrapped bar in; the foil shows at both ends.'] }),
  fx('pillowbox', { group: 'boxes', star: true, kind: 'gift', gc: 'pillowbox', name: 'Pillow box', pose: 'lie', noShapes: true, paper: { min: 200, max: 300, rec: 250 },
    assembly: ['Score the straight fold between the two panels and the curved lines at each end. Score the curves slowly, they make the pillow shape.', 'Glue the outside of the side tab to the inside of the far panel edge.', 'Fill the box (wrap anything buttery in baking paper first), then press each curved end in, one flap at a time.'] }),
  fx('concertina', { group: 'notes', star: true, kind: 'accordion', gc: 'concertina', name: 'Recipe concertina', size: '4 panels · 60 × 150 mm', pose: 'stand', noShapes: true,
    panels: [R(180, 0, 60, 150), R(120, 0, 60, 150), R(60, 0, 60, 150), R(0, 0, 60, 150)],
    hinges: [{ p: 0, c: 1, closed: 178, open: 50, delay: 0.28 }, { p: 1, c: 2, closed: -178, open: -50, delay: 0.14 }, { p: 2, c: 3, closed: 178, open: 50, delay: 0 }],
    roles: { cover: ['outside', 3], back: ['outside', 0], pages: ['inside', [3, 2, 1, 0]] }, paper: { min: 160, max: 250, rec: 200 } }),
  fx('kitchen', { group: 'notes', star: true, kind: 'stack', gc: 'kitchen', name: 'From my kitchen', size: 'Note card · 105 × 74 mm', pose: 'lie', panels: FLAT(105, 74), hinges: [], roles: FR, paper: PCARD }),
  fx('serving', { group: 'notes', star: true, kind: 'stack', gc: 'serving', name: 'Serving suggestion card', size: 'Hangs on a ribbon · 74 × 105 mm', pose: 'lie', panels: FLAT(74, 105), hinges: [], holes: [{ x: 37, y: 8, r: 2.5 }], roles: FR, paper: PCARD }),
  fx('flavour', { group: 'sweets', star: true, kind: 'stack', gc: 'flavour', name: 'Flavour guide', size: 'Card · 95 × 150 mm', pose: 'lie', panels: FLAT(95, 150), hinges: [], roles: FR, paper: PCARD }),
  fx('wordgame', { group: 'notes', star: true, kind: 'stack', gc: 'wordgame', name: 'Food gift word game', size: 'Word search · A6 · 105 × 148 mm', pose: 'lie', panels: FLAT(105, 148), hinges: [], roles: FR, paper: { min: 160, max: 300, rec: 250 },
    guide: ['Change the words in the grid’s settings: the letters reshuffle and the answers on the back follow.'] }),

  /* bakery & baked goods */
  fx('breadlabel', { group: 'bakery', kind: 'stack', gc: 'breadlabel', name: 'Bread bag label', size: 'Big sticker · 100 × 130 mm', pose: 'lie', sticker: true, oneSided: true, panels: FLAT(100, 130, 'arch'), hinges: [], roles: FR, paper: PSTICK }),
  fx('biscuitsleeve', { group: 'boxes', kind: 'gift', gc: 'biscuitsleeve', name: 'Biscuit box sleeve', pose: 'lie', noShapes: true, paper: PSLEEVE,
    assembly: ['Fold along each score round the box, then glue the outside of the narrow tab to the inside of the far side panel.', 'Slide the sleeve over the box (line plain boxes with baking paper).'] }),
  fx('cakeflag', { group: 'bakery', kind: 'gift', gc: 'cakeflag', name: 'Cake flag', size: 'Folds round a pick · 60 × 32 mm', pose: 'lie', noShapes: true,
    panels: [R(0, 0, 60, 32, 'flagl'), R(60, 0, 60, 32, 'flagr')], hinges: [{ p: 0, c: 1, closed: 178, open: 60 }], roles: { front: ['outside', 0], rear: ['outside', 1] }, paper: { min: 120, max: 200, rec: 160 },
    assembly: ['Fold the flag in half along the score, slip a wooden skewer or paper straw into the fold and glue the two halves together.'] }),
  fx('pietopper', { group: 'bakery', kind: 'stack', gc: 'pietopper', name: 'Pie box topper', size: 'Scalloped circle · 120 mm', pose: 'lie', noShapes: true, panels: FLAT(120, 120, 'scallopcircle'), hinges: [], roles: FR, paper: PCARD,
    guide: ['Tie it to the box with baker’s twine, or use a little double-sided tape.'] }),
  fx('loafband', { group: 'bakery', kind: 'stack', gc: 'loafband', name: 'Loaf cake band', pose: 'lie', oneSided: true, noShapes: true, hinges: [], roles: FR, paper: P120,
    guide: ['Wrap the band round the tin or wrapped cake and glue the plain end under the printed end.'] }),
  fx('cupcake', { group: 'bakery', kind: 'stack', gc: 'cupcake', name: 'Cupcake wrapper', pose: 'lie', oneSided: true, noShapes: true, hinges: [], roles: FR, paper: { min: 120, max: 200, rec: 160 },
    guide: ['Curl the wrapper round the cupcake case and glue the plain end under the other end. Keep the paper case on inside it.'] }),
  fx('pastrybag', { group: 'bakery', kind: 'gift', gc: 'pastrybag', name: 'Pastry bag', size: 'Little bag · 110 × 150 mm', pose: 'lie', noShapes: true, ...bagNet(110, 150), paper: { min: 100, max: 160, rec: 120 },
    assembly: ['Fold the side tab and the base flap in along their scores.', 'Fold the back over and glue it to both tabs. Line the bag with a glassine bag for anything buttery.', 'Fold the top over twice and close it with a sticker or a bag topper.'] }),
  fx('cone', { group: 'sweets', kind: 'stack', gc: 'cone', name: 'Treat cone', pose: 'lie', oneSided: true, noShapes: true, hinges: [], roles: FR, paper: { min: 120, max: 200, rec: 160 },
    guide: ['Roll the cone, printed side out, and glue the shaded strip under the other straight edge. Hold it for a minute with a peg.', 'Put a glassine or baking-paper cone inside before you fill it.'] }),

  /* preserves & pantry */
  fx('jarneck', { group: 'jars', kind: 'tag', gc: 'jarneck', name: 'Jar neck tag', size: 'Hanging tag · 50 × 80 mm', pose: 'lie', panels: FLAT(50, 80, 'tag'), hinges: [], holes: [{ x: 25, y: 11, r: 3 }], roles: FR, paper: PCARD }),
  fx('bottleback', { group: 'jars', kind: 'stack', gc: 'bottleback', name: 'Bottle back label', size: 'Rounded · 70 × 90 mm', pose: 'lie', sticker: true, oneSided: true, hidden: true, panels: FLAT(70, 90, 'rounded'), hinges: [], roles: FR, paper: PSTICK }),
  fx('honeylabel', { group: 'jars', kind: 'stack', gc: 'honey', name: 'Honey pot label', size: 'Hexagon sticker · 70 × 61 mm', pose: 'lie', sticker: true, oneSided: true, noShapes: true, panels: FLAT(70, 61, 'hexagon'), hinges: [], roles: FR, paper: PSTICK }),
  fx('spicesachet', { group: 'jars', kind: 'envelope', gc: 'spice', name: 'Spice sachet', size: 'Mini envelope · 60 × 80 mm', pose: 'lie', ...env(60, 80, 12, 36, 32, 'point'), paper: P120,
    guide: ['Put the spices in a small food-safe bag or glassine envelope before they go in the sachet.'] }),
  fx('seedpacket', { group: 'jars', kind: 'envelope', gc: 'seeds', name: 'Seed packet', size: 'Envelope · 90 × 125 mm', pose: 'lie', ...env(90, 125, 16, 46, 40, 'tab'), paper: P120 }),
  fx('butterwrap', { group: 'jars', kind: 'stack', gc: 'butter', name: 'Butter wrap', size: 'Wrapping sheet · 230 × 170 mm', pose: 'lie', oneSided: true, noShapes: true, panels: FLAT(230, 170), hinges: [], roles: FR, paper: { min: 60, max: 100, rec: 80 },
    guide: ['Wrap the butter in baking paper or greaseproof paper first, then fold this sheet round it like a parcel. Ink should never touch the butter.'] }),
  fx('teaenvelope', { group: 'jars', kind: 'envelope', gc: 'tea', name: 'Tea envelope', size: 'Scalloped · 70 × 90 mm', pose: 'lie', ...env(70, 90, 13, 40, 36, 'scallop'), paper: P120 }),

  /* sweets & chocolate */
  fx('sweetwrapper', { group: 'sweets', kind: 'stack', gc: 'sweet', name: 'Sweet wrapper', size: 'Twist wrap · 90 × 70 mm', pose: 'lie', oneSided: true, noShapes: true, panels: FLAT(90, 70), hinges: [], roles: FR, paper: { min: 60, max: 90, rec: 80 },
    guide: ['Wrap each sweet in waxed or baking paper, then roll this wrapper round it and twist both ends.'] }),
  fx('bonbonbox', { group: 'sweets', kind: 'gift', gc: 'bonbon', name: 'Bonbon box', pose: 'lie', noShapes: true, paper: PBOX,
    assembly: ['Fold every score, then glue the outside of the long side tab to the inside of the far side panel.', 'Tuck the base flap in, add a paper liner or mini cases, then close the dust flaps and tuck the lid.'] }),
  fx('matchbox', { group: 'boxes', kind: 'gift', gc: 'matchbox', name: 'Matchbox', pose: 'lie', noShapes: true, paper: { min: 200, max: 300, rec: 250 }, pair: ['matchtray'],
    assembly: ['Fold the sleeve round and glue the outside of its tab to the inside of the far side.', 'Make the drawer: fold the four walls up, glue the small corner tabs inside the end walls, and slide it into the sleeve.'] }),
  fx('matchtray', { group: 'boxes', kind: 'gift', gc: 'matchtray', name: 'Matchbox drawer', pose: 'lie', noShapes: true, hidden: true, paper: { min: 200, max: 300, rec: 250 },
    assembly: ['Fold the four walls up along the scores.', 'Glue the outside of each small corner tab to the inside of the end walls.'] }),
  fx('truffleguide', { group: 'sweets', kind: 'stack', gc: 'truffle', name: 'Truffle guide', size: 'Card · 100 × 150 mm', pose: 'lie', panels: FLAT(100, 150), hinges: [], roles: FR, paper: PCARD }),
  fx('barksleeve', { group: 'sweets', kind: 'envelope', gc: 'bark', name: 'Chocolate bark sleeve', size: 'Pouch · 110 × 135 mm', pose: 'lie', ...env(110, 135, 16, 50, 45, 'tab'), paper: { min: 120, max: 200, rec: 160 },
    guide: ['Bag the bark in a glassine or cellophane bag first, then slide it into the pouch and tuck the flap.'] }),
  fx('favourbox', { group: 'boxes', kind: 'gift', gc: 'favour', name: 'Favour box', pose: 'lie', noShapes: true, paper: PBOX,
    assembly: ['Fold every score and glue the outside of the long side tab to the inside of the far side panel.', 'Tuck the base in, fill it, then close the lid so the holes line up. Thread a ribbon through all four holes and tie a bow.'] }),

  /* notes & recipes */
  fx('familyrecipe', { group: 'notes', kind: 'stack', gc: 'familyrecipe', name: 'Family recipe card', size: 'A6 · 148 × 105 mm', pose: 'lie', panels: FLAT(148, 105), hinges: [], roles: FR, paper: PCARD }),
  fx('pairing', { group: 'notes', kind: 'stack', gc: 'pairing', name: 'Pairing card', size: 'Card · 74 × 105 mm', pose: 'lie', panels: FLAT(74, 105), hinges: [], roles: FR, paper: PCARD }),
  fx('bakeathome', { group: 'notes', kind: 'stack', gc: 'bakeathome', name: 'Bake-at-home card', size: 'A6 · 105 × 148 mm', pose: 'lie', panels: FLAT(105, 148), hinges: [], roles: FR, paper: PCARD }),
  fx('storage', { group: 'notes', kind: 'stack', gc: 'storage', name: 'Storage & care card', size: 'Little card · 85 × 55 mm', pose: 'lie', panels: FLAT(85, 55), hinges: [], roles: FR, paper: PCARD }),
  fx('batchlabel', { group: 'jars', kind: 'stack', gc: 'batch', name: 'Batch label', size: 'Sticker · 70 × 40 mm', pose: 'lie', sticker: true, oneSided: true, panels: FLAT(70, 40, 'rounded'), hinges: [], roles: FR, paper: PSTICK }),
  fx('tearoff', { group: 'notes', kind: 'stack', gc: 'tearoff', name: 'Tear-off recipe', size: 'DL · 99 × 210 mm', pose: 'lie', panels: FLAT(99, 210), hinges: [], roles: FR, paper: { min: 160, max: 250, rec: 200 },
    guide: ['Score the dashed line firmly (or run a perforating wheel along it) so the recipe tears off cleanly.'] }),
  fx('returnjar', { group: 'notes', kind: 'stack', gc: 'returnjar', name: 'Return the jar card', size: 'Little card · 85 × 55 mm', pose: 'lie', panels: FLAT(85, 55), hinges: [], roles: FR, paper: PCARD }),
  fx('giftanother', { group: 'notes', kind: 'stack', gc: 'giftanother', name: 'Gift another card', size: 'Note card · 105 × 74 mm', pose: 'lie', panels: FLAT(105, 74), hinges: [], roles: FR, paper: PCARD }),
];
for (const f of FOOD_FORMATS) { f.cat = 'gifting'; if (!f.roles) f.roles = FR; if (!f.hinges) f.hinges = []; FORMATS.push(f); FORMAT[f.id] = f; }
// the five Food gifts we already had keep their ids (and saved projects); two pieces from other shelves join in
Object.assign(FORMAT.jarlid, { group: 'jars' }); Object.assign(FORMAT.jarlabel, { group: 'jars' }); Object.assign(FORMAT.bagtopper, { group: 'bakery' });
Object.assign(FORMAT.fudgeband, { group: 'boxes' }); Object.assign(FORMAT.ingredients, { group: 'notes' });
for (const [id, group] of [['bottlelabel', 'jars'], ['recipe', 'notes']]) { const f = FORMAT[id]; f.also = [...new Set([...(f.also || []), 'gifting'])]; f.group = group; }
FORMAT.bottlelabel.pair = ['bottleback'];
// order: category, then inside Food gifts the starred twelve, the five we had, then the rest by group
{
  const order = CATEGORIES.map(c => c.id), g = ['bakery', 'jars', 'sweets', 'boxes', 'notes'];
  const rank = f => f.cat !== 'gifting' ? 0 : f.star ? 0 : !f.gc ? 1 : 2 + g.indexOf(f.group);
  const pos = new Map(FORMATS.map((f, k) => [f, k]));
  FORMATS.sort((a, b) => order.indexOf(a.cat) - order.indexOf(b.cat) || rank(a) - rank(b) || pos.get(a) - pos.get(b));
}
// Food gifts in the order the shelf shows them: the starred twelve, the five we had (plus the bottle label and
// recipe card from other shelves), then the rest by group.
const foodFormats = () => {
  const g = ['bakery', 'jars', 'sweets', 'boxes', 'notes'], list = FORMATS.filter(f => (f.cat === 'gifting' || f.also?.includes('gifting')) && !f.hidden);
  const rank = f => f.star ? 0 : !f.gc ? 1 : 2 + g.indexOf(f.group);
  return list.map((f, i) => [f, i]).sort((a, b) => rank(a[0]) - rank(b[0]) || a[1] - b[1]).map(([f]) => f);
};

/* ---------- ready-made sets ---------- */
const FOOD_SETS = [
  { id: 'sourdough-club', name: 'The Sourdough Club', blurb: 'Bread wrap, recipe card, care card and starter jar label', formats: ['sourdough', 'recipe', 'storage', 'jarlabel'], names: { jarlabel: 'Starter jar label' } },
  { id: 'little-sweet', name: 'A Little Something Sweet', blurb: 'Cookie sleeve, bag topper and a personal note', formats: ['cookiesleeve', 'bagtopper', 'kitchen'] },
  { id: 'summer-jar', name: 'Summer in a Jar', blurb: 'Jar bonnet, label, seal and pairing card', formats: ['jarbonnet', 'jarlabel', 'jarseal', 'pairing'] },
  { id: 'chocolatier', name: 'The Homemade Chocolatier', blurb: 'Chocolate wrapper, bonbon box and flavour guide', formats: ['chocwrapper', 'bonbonbox', 'flavour'] },
  { id: 'breakfast', name: 'The Breakfast Basket', blurb: 'Bread band, butter wrap, jam label and menu', formats: ['sourdough', 'butterwrap', 'jarlabel', 'menu'], names: { sourdough: 'Bread band', jarlabel: 'Jam label', menu: 'Breakfast menu' } },
  { id: 'christmas-kitchen', name: 'The Christmas Kitchen', blurb: 'Treat box, gift tags, recipe concertina and word game', formats: ['favourbox', 'tag', 'concertina', 'wordgame'], names: { favourbox: 'Treat box' }, style: 'holiday' },
  { id: 'garden-harvest', name: 'The Garden Harvest', blurb: 'Produce label, seed packet and recipe card', formats: ['sticker', 'seedpacket', 'recipe'], names: { sticker: 'Produce label' }, style: 'garden' },
  { id: 'sunday-baker', name: 'The Sunday Baker', blurb: 'Cake band, bakery bag and a handwritten note', formats: ['loafband', 'pastrybag', 'kitchen'], names: { loafband: 'Cake band', pastrybag: 'Bakery bag', kitchen: 'Handwritten note' } },
  { id: 'hostess', name: 'The Hostess Gift', blurb: 'Bottle hanger, pairing card and a folded thank-you card', formats: ['bottlehanger', 'pairing', 'bifold'], names: { bifold: 'Thank-you card' } },
  { id: 'recipe-sharing', name: 'A Recipe Worth Sharing', blurb: 'Family recipe, illustrated envelope and story card', formats: ['familyrecipe', 'envelope', 'giftanother'], names: { giftanother: 'Story card' } },
];
for (const s of FOOD_SETS) COLLECTIONS.push({ ...s, style: s.style || 'folkmarket', food: true });

// “Complete the gift”: finishing touches suggested after you pick a format.
const COMPLETE_GIFT = {
  jarlabel: ['jarbonnet', 'jarseal', 'kitchen', 'concertina', 'serving'], jarlid: ['jarbonnet', 'jarlabel', 'jarneck', 'returnjar'],
  jarbonnet: ['jarlabel', 'jarseal', 'jarneck', 'serving'], jarseal: ['jarlabel', 'jarbonnet', 'batchlabel'], jarneck: ['jarlabel', 'jarbonnet', 'returnjar'],
  honeylabel: ['jarbonnet', 'jarneck', 'pairing'], bottlelabel: ['bottlehanger', 'pairing', 'serving'], bottlehanger: ['bottlelabel', 'pairing', 'kitchen'],
  sourdough: ['recipe', 'storage', 'butterwrap', 'kitchen'], breadlabel: ['storage', 'bakeathome', 'kitchen'], bagtopper: ['kitchen', 'ingredients', 'storage'],
  cookiesleeve: ['bagtopper', 'kitchen', 'recipe'], biscuitsleeve: ['storage', 'kitchen', 'recipe'], loafband: ['recipe', 'kitchen', 'storage'],
  cakeflag: ['loafband', 'kitchen'], pietopper: ['bakeathome', 'kitchen', 'storage'], cupcake: ['cakeflag', 'pastrybag', 'kitchen'], pastrybag: ['bagtopper', 'kitchen'],
  chocwrapper: ['flavour', 'bonbonbox', 'kitchen'], bonbonbox: ['truffleguide', 'flavour', 'kitchen'], truffleguide: ['bonbonbox', 'kitchen'], barksleeve: ['flavour', 'kitchen'],
  sweetwrapper: ['cone', 'favourbox', 'kitchen'], cone: ['sweetwrapper', 'kitchen'], pillowbox: ['kitchen', 'ingredients'], favourbox: ['tag', 'kitchen'], matchbox: ['kitchen', 'flavour'],
  fudgeband: ['ingredients', 'kitchen', 'storage'], spicesachet: ['recipe', 'kitchen'], teaenvelope: ['kitchen', 'pairing'], seedpacket: ['recipe', 'kitchen'], butterwrap: ['sourdough', 'storage'],
};
const completeFor = ids => {
  const out = [];
  for (const id of ids) for (const s of COMPLETE_GIFT[id] || []) if (!ids.includes(s) && !out.includes(s) && FORMAT[s]) out.push(s);
  return out.slice(0, 5);
};

/* ---------- words and placements ---------- */
// Each list is [type, …, {options}] like the flat-piece copy in templates.js, keyed by role.
// `flip` lists roles that hang upside down on the flat sheet (they turn the right way up once folded).
const GIFT_COPY = {
  sourdough: { front: [['art', 0.5, 0.11, { fx: 0.12, h: 0.78 }], ['t', 'Country sourdough', 0.36, 'title', 20], ['t', 'baked this morning · June’s kitchen', 0.62, 'hand', 13, { accent: true }], ['small', 0.5, 0.1, { fx: 0.88, h: 0.7 }]] },
  loafband: { front: [['art', 0.5, 0.13, { fx: 0.11, h: 0.82 }], ['t', 'Lemon drizzle', 0.4, 'title', 17, { fx: 0.47 }], ['t', 'still warm · cut thick', 0.7, 'hand', 13, { fx: 0.47, accent: true }], ['small', 0.5, 0.1, { fx: 0.83, h: 0.66 }]] },
  cookiesleeve: { front: [['art', 0.42, 0.56, { h: 0.42 }], ['t', 'A cookie for you', 0.73, 'title', 16], ['t', 'brown butter & sea salt', 0.85, 'hand', 12, { accent: true }]],
    rear: [['small', 0.36, 0.28, { h: 0.2 }], ['t', 'made by June', 0.6, 'hand', 13, { accent: true }], ['t', 'BEST WITHIN 3 DAYS', 0.74, 'sans', 6, { ls: 0.25 }]], flip: ['rear'] },
  jarbonnet: { front: [['art', 0.42, 0.22, { h: 0.2 }], ['t', 'Sour cherry jam', 0.555, 'title', 12], ['t', 'June 2027', 0.615, 'hand', 10, { accent: true }], ['small', 0.12, 0.1, { h: 0.1 }], ['small', 0.88, 0.1, { h: 0.1 }]] },
  jarseal: { front: [['small', 0.5, 0.15, { h: 0.7 }], ['t', 'SOUR CHERRY', 0.5, 'sans', 5.5, { ls: 0.25, fx: 0.28 }], ['t', 'JUNE 2027', 0.5, 'sans', 5.5, { ls: 0.25, fx: 0.72 }]] },
  bottlehanger: { front: [['art', 0.38, 0.5, { h: 0.36 }], ['t', 'Elderflower cordial', 0.66, 'title', 14], ['t', 'dilute 1 to 10', 0.8, 'hand', 11, { accent: true }]],
    rear: [['small', 0.3, 0.24, { h: 0.18 }], ['t', 'Serve over ice with\na sprig of mint.', 0.56, 'serif', 10], ['t', 'made by June', 0.8, 'hand', 11, { accent: true }]],
    top: [['t', 'CHEERS', 0.82, 'sans', 6, { ls: 0.3 }]], flip: ['rear'] },
  chocwrapper: { front: [['frame', 5, 'double'], ['art', 0.33, 0.62, { h: 0.34 }], ['t', 'Dark chocolate', 0.6, 'title', 17], ['t', 'with sour cherry & almond', 0.7, 'hand', 12, { accent: true }], ['t', '70% COCOA · 100 G', 0.82, 'sans', 5.5, { ls: 0.25 }]],
    rear: [['t', 'What’s inside', 0.2, 'title', 13], ['t', 'Dark chocolate (cocoa mass,\nsugar, cocoa butter), dried sour\ncherries, toasted almonds.', 0.4, 'serif', 9.5], ['t', 'CONTAINS NUTS · MAY CONTAIN MILK', 0.58, 'sans', 5.5, { ls: 0.2, accent: true }], ['small', 0.8, 0.3, { h: 0.18 }]],
    sideA: [['t', 'HANDMADE', 0.5, 'sans', 5, { ls: 0.3 }]], sideB: [['t', '2027', 0.5, 'sans', 5, { ls: 0.3 }]] },
  biscuitsleeve: { front: [['art', 0.34, 0.6, { h: 0.5 }], ['t', 'Shortbread', 0.68, 'title', 17], ['t', 'twelve buttery fingers', 0.84, 'hand', 12, { accent: true }]],
    rear: [['t', 'Keep in the tin, somewhere cool.\nBest within two weeks.', 0.42, 'serif', 9.5], ['t', 'CONTAINS WHEAT AND MILK', 0.68, 'sans', 5.5, { ls: 0.22, accent: true }]] },
  pillowbox: { front: [['art', 0.42, 0.6, { h: 0.36 }], ['t', 'Little treats', 0.64, 'title', 16], ['t', 'with love from June', 0.74, 'hand', 12, { accent: true }]], rear: [['small', 0.5, 0.36, { h: 0.2 }]] },
  concertina: { cover: [['art', 0.34, 0.84, { h: 0.4 }], ['t', 'Sour\ncherry\njam', 0.68, 'title', 18], ['t', 'June’s recipe', 0.85, 'hand', 12, { accent: true }]],
    back: [['small', 0.78, 0.5, { h: 0.12 }], ['t', 'FROM MY KITCHEN', 0.88, 'sans', 5, { ls: 0.28 }]],
    pages: [[['t', 'You will need', 0.1, 'title', 12], ['t', '1 kg sour cherries\n750 g sugar\n1 lemon\n1 vanilla pod', 0.33, 'serif', 10], ['small', 0.7, 0.5, { h: 0.12 }]],
      [['t', '1', 0.1, 'title', 18, { accent: true }], ['t', 'Stir the\ncherries, sugar\nand lemon juice\nin a wide pan.\nLeave for\nan hour.', 0.42, 'serif', 10]],
      [['t', '2', 0.1, 'title', 18, { accent: true }], ['t', 'Add the\nvanilla, then\nboil hard for\n10 to 15\nminutes until\nit wrinkles\non a cold plate.', 0.45, 'serif', 10]],
      [['t', '3', 0.1, 'title', 18, { accent: true }], ['t', 'Pour into\nhot sterilised\njars and seal\nstraight away.', 0.38, 'serif', 10], ['art', 0.78, 0.7, { h: 0.2 }]]] },
  kitchen: { front: [['art', 0.5, 0.36, { fx: 0.22, h: 0.7 }], ['t', 'from my kitchen', 0.42, 'title', 17, { fx: 0.64 }], ['t', 'to yours', 0.62, 'hand', 15, { fx: 0.64, accent: true }]],
    rear: [['t', 'TO', 0.2, 'sans', 6, { ls: 0.3, fx: 0.14 }], ['line', 0.24, 0.62, { fx: 0.55 }], ['lines', 0.55, 0.78, 0.3, 4], ['t', 'made with love by June', 0.86, 'hand', 12, { accent: true }]] },
  serving: { front: [['art', 0.34, 0.6, { h: 0.34 }], ['t', 'Serving\nsuggestion', 0.64, 'title', 15], ['t', 'with sour cherry jam', 0.82, 'hand', 11, { accent: true }]],
    rear: [['t', 'Warm a round of brie\nfor ten minutes,\nspoon the jam over\nand add a few\nthyme leaves.', 0.42, 'serif', 10], ['small', 0.82, 0.3, { h: 0.14 }]] },
  flavour: { front: [['frame', 5, 'line'], ['t', 'The flavours', 0.1, 'title', 17], ['line', 0.16, 0.3, { accent: true }],
    ['circle', 0.17, 0.27, 9, { accent: true }], ['t', 'Sour cherry', 0.255, 'title', 11, { fx: 0.57 }], ['t', 'bright and jammy', 0.295, 'hand', 9.5, { fx: 0.57, accent: true }],
    ['circle', 0.17, 0.42, 9], ['t', 'Salted caramel', 0.405, 'title', 11, { fx: 0.57 }], ['t', 'soft, buttery, a little salt', 0.445, 'hand', 9.5, { fx: 0.57, accent: true }],
    ['circle', 0.17, 0.57, 9, { accent: true }], ['t', 'Lemon & thyme', 0.555, 'title', 11, { fx: 0.57 }], ['t', 'sharp and fresh', 0.595, 'hand', 9.5, { fx: 0.57, accent: true }],
    ['circle', 0.17, 0.72, 9], ['t', 'Dark & almond', 0.705, 'title', 11, { fx: 0.57 }], ['t', 'toasty, deep, crunchy', 0.745, 'hand', 9.5, { fx: 0.57, accent: true }],
    ['small', 0.88, 0.16, { h: 0.08 }]],
    rear: [['art', 0.4, 0.6, { h: 0.34 }], ['t', 'made by hand', 0.66, 'title', 15], ['t', 'KEEP COOL · BEST WITHIN 2 WEEKS', 0.78, 'sans', 5.5, { ls: 0.2 }]] },
  truffle: { front: [['t', 'Truffle guide', 0.09, 'title', 17], ['line', 0.15, 0.3, { accent: true }],
    ...[[0.27, 0.3, 'Raspberry'], [0.27, 0.7, 'Earl Grey'], [0.48, 0.3, 'Hazelnut'], [0.48, 0.7, 'Sea salt'], [0.69, 0.3, 'Orange'], [0.69, 0.7, 'Espresso']].flatMap(([y, x, n], k) =>
      [['circle', x, y, 18, { accent: k % 2 === 0 }], ['t', n, y + 0.1, 'hand', 11, { fx: x }]]), ['small', 0.9, 0.16, { h: 0.08 }]],
    rear: [['t', 'Eat within a week.\nKeep somewhere cool,\nnot in the fridge.', 0.4, 'serif', 10], ['t', 'CONTAINS MILK AND NUTS', 0.6, 'sans', 5.5, { ls: 0.22, accent: true }], ['art', 0.82, 0.4, { h: 0.2 }]] },
  wordgame: { front: [['t', 'Find the words', 0.08, 'title', 16], ['t', 'hidden in the kitchen', 0.135, 'hand', 11, { accent: true }], ['wordgrid', 0.47, 0.84, 0.56], ['wordlist', 0.86, 0.84]],
    rear: [['t', 'Answers', 0.12, 'title', 14], ['wordgrid', 0.48, 0.66, 0.46, { solved: true }], ['small', 0.86, 0.18, { h: 0.1 }]] },
  breadlabel: { front: [['art', 0.4, 0.5, { h: 0.3 }], ['t', 'Seeded rye', 0.6, 'title', 18], ['t', 'baked on Saturday', 0.7, 'hand', 13, { accent: true }], ['t', 'WHEAT · RYE · SESAME', 0.82, 'sans', 5.5, { ls: 0.25 }]] },
  cakeflag: { front: [['t', 'Happy\nbirthday', 0.5, 'title', 9, { fx: 0.45 }]], rear: [['small', 0.5, 0.4, { fx: 0.55, h: 0.6 }]] },
  pietopper: { front: [['art', 0.34, 0.42, { h: 0.3 }], ['t', 'Apple & bramble pie', 0.56, 'title', 12], ['t', 'warm before serving', 0.66, 'hand', 10, { accent: true }]],
    rear: [['t', '180°C for 20 minutes,\nthen rest for 10.', 0.5, 'serif', 10]] },
  cupcake: { front: [['small', 0.55, 0.1, { fx: 0.18, h: 0.5 }], ['t', 'with love', 0.55, 'title', 13], ['small', 0.55, 0.1, { fx: 0.82, h: 0.5 }]] },
  pastrybag: { front: [['art', 0.5, 0.46, { h: 0.36 }], ['t', 'Morning buns', 0.68, 'title', 15], ['t', 'cardamom & orange', 0.78, 'hand', 12, { accent: true }]], rear: [['small', 0.5, 0.3, { h: 0.2 }]] },
  cone: { front: [['art', 0.3, 0.18, { h: 0.2 }], ['t', 'Sugared almonds', 0.44, 'title', 12], ['t', 'for the journey home', 0.53, 'hand', 10, { accent: true }]] },
  jarneck: { front: [['art', 0.4, 0.36, { h: 0.24 }], ['t', 'Damson\ngin', 0.66, 'title', 12], ['t', 'autumn 2027', 0.84, 'hand', 10, { accent: true }]],
    rear: [['t', 'Ready by\nChristmas.\nShake now\nand then.', 0.55, 'serif', 9]] },
  bottleback: { front: [['frame', 4, 'line'], ['t', 'What’s inside', 0.16, 'title', 12], ['t', 'Elderflowers, sugar,\nlemons and water.', 0.36, 'serif', 9.5], ['t', 'KEEP IN THE FRIDGE\nDRINK WITHIN 4 WEEKS', 0.58, 'sans', 5.5, { ls: 0.2 }], ['small', 0.8, 0.28, { h: 0.16 }]] },
  honey: { front: [['small', 0.3, 0.3, { h: 0.24 }], ['t', 'Wildflower\nhoney', 0.58, 'title', 12], ['t', 'from the garden', 0.8, 'hand', 9.5, { accent: true }]] },
  spice: { front: [['art', 0.38, 0.5, { h: 0.34 }], ['t', 'Mulling\nspice', 0.66, 'title', 12], ['t', 'for one bottle', 0.84, 'hand', 9.5, { accent: true }]],
    flap: [['small', 0.5, 0.5, { h: 0.5 }]], back: [['t', 'STEEP 20 MINUTES', 0.5, 'sans', 5, { ls: 0.25 }]] },
  seeds: { front: [['art', 0.36, 0.6, { h: 0.4 }], ['t', 'Sweet peas', 0.66, 'title', 15], ['t', 'saved from the garden', 0.76, 'hand', 11, { accent: true }], ['t', 'SOW MARCH TO MAY', 0.87, 'sans', 5.5, { ls: 0.25 }]],
    flap: [['small', 0.5, 0.5, { h: 0.5 }]] },
  butter: { front: [['frame', 8, 'double'], ['art', 0.38, 0.3, { h: 0.34 }], ['t', 'Cultured butter', 0.58, 'title', 18], ['t', 'with flaky salt', 0.68, 'hand', 13, { accent: true }], ['t', 'KEEP COLD · USE WITHIN 2 WEEKS', 0.78, 'sans', 5.5, { ls: 0.25 }]] },
  tea: { front: [['art', 0.38, 0.46, { h: 0.34 }], ['t', 'Lemon verbena', 0.64, 'title', 12], ['t', 'one pot', 0.78, 'hand', 10, { accent: true }]], flap: [['small', 0.5, 0.45, { h: 0.5 }]],
    back: [['t', 'STEEP 5 MINUTES', 0.5, 'sans', 5, { ls: 0.25 }]] },
  sweet: { front: [['small', 0.5, 0.24, { fx: 0.24, h: 0.4 }], ['t', 'Salted\ncaramel', 0.5, 'title', 11], ['small', 0.5, 0.24, { fx: 0.76, h: 0.4 }]] },
  bonbon: { lid: [['art', 0.5, 0.56, { h: 0.7 }]], front: [['t', 'Bonbons', 0.42, 'title', 14], ['t', 'six by hand', 0.72, 'hand', 10, { accent: true }]], rear: [['small', 0.5, 0.3, { h: 0.5 }]] },
  matchbox: { front: [['art', 0.4, 0.62, { h: 0.5 }], ['t', 'Mint\ncreams', 0.6, 'title', 9]], rear: [['t', 'MADE BY JUNE', 0.5, 'sans', 4.5, { ls: 0.25 }]], sideA: [['t', '· · ·', 0.5, 'sans', 5]], sideB: [['t', '· · ·', 0.5, 'sans', 5]] },
  matchtray: { front: [['small', 0.5, 0.5, { h: 0.4 }]] },
  bark: { front: [['art', 0.38, 0.46, { h: 0.34 }], ['t', 'Chocolate bark', 0.62, 'title', 15], ['t', 'pistachio, rose & sour cherry', 0.72, 'hand', 11, { accent: true }]],
    flap: [['small', 0.5, 0.5, { h: 0.5 }]], back: [['t', 'CONTAINS NUTS AND MILK', 0.5, 'sans', 5, { ls: 0.22 }]] },
  favour: { lid: [['small', 0.5, 0.5, { h: 0.6 }]], front: [['t', XMAS.on() ? 'Merry\n& bright' : 'Something\nsweet', 0.55, 'title', 11]], rear: [['t', 'with love', 0.5, 'hand', 11, { accent: true }]] },
  familyrecipe: { front: [['art', 0.5, 0.3, { fx: 0.16, h: 0.62 }], ['t', 'Granny Rose’s scones', 0.16, 'title', 17, { fx: 0.6 }], ['t', 'from the kitchen of the Linden family', 0.27, 'hand', 11, { fx: 0.6, accent: true }],
    ['t', 'SERVES 8', 0.38, 'sans', 6, { ls: 0.28, fx: 0.6 }], ['lines', 0.66, 0.58, 0.4, 6, { fx: 0.6 }]],
    rear: [['t', 'Method', 0.12, 'title', 15], ['lines', 0.52, 0.82, 0.62, 8], ['t', 'passed down since 1962', 0.9, 'hand', 11, { accent: true }]] },
  pairing: { front: [['art', 0.34, 0.6, { h: 0.34 }], ['t', 'Lovely with', 0.62, 'title', 15], ['t', 'aged cheddar, oatcakes\nand a glass of port', 0.78, 'hand', 11, { accent: true }]],
    rear: [['t', 'More ideas', 0.2, 'title', 13], ['t', 'Stir into yoghurt.\nBrush over roast ham.\nSpoon onto warm\nporridge.', 0.5, 'serif', 10]] },
  bakeathome: { front: [['art', 0.3, 0.6, { h: 0.3 }], ['t', 'Bake at home', 0.55, 'title', 18], ['t', 'cinnamon buns, ready to rise', 0.64, 'hand', 12, { accent: true }], ['t', 'FROM THE FREEZER TO THE OVEN', 0.78, 'sans', 5.5, { ls: 0.25 }]],
    rear: [['t', 'How to bake', 0.1, 'title', 15], ['t', '1  Thaw overnight in the fridge.\n2  Rise somewhere warm for an hour.\n3  Bake at 190°C for 20 to 25 minutes.\n4  Brush with syrup while still hot.', 0.4, 'serif', 10], ['small', 0.82, 0.2, { h: 0.12 }]] },
  storage: { front: [['t', 'Storage & care', 0.2, 'title', 12], ['t', 'Keep in a cool, dry tin.\nBest within 5 days.\nRefresh in a hot oven\nfor 5 minutes.', 0.6, 'serif', 9]], rear: [['small', 0.4, 0.4, { h: 0.4 }], ['t', 'made by June', 0.78, 'hand', 11, { accent: true }]] },
  batch: { front: [['t', 'BATCH No.', 0.24, 'sans', 5.5, { ls: 0.25, fx: 0.3 }], ['t', '07', 0.26, 'title', 13, { fx: 0.62, accent: true }], ['t', 'MADE', 0.52, 'sans', 5, { ls: 0.25, fx: 0.2 }], ['line', 0.57, 0.5, { fx: 0.62 }],
    ['t', 'BEST BEFORE', 0.76, 'sans', 5, { ls: 0.25, fx: 0.26 }], ['line', 0.81, 0.4, { fx: 0.7 }]] },
  tearoff: { front: [['art', 0.2, 0.5, { h: 0.2 }], ['t', 'A pot of\nlemon curd', 0.38, 'title', 17], ['t', 'with love from June', 0.48, 'hand', 12, { accent: true }], ['t', 'tear off the recipe ✂', 0.63, 'sans', 5.5, { ls: 0.2 }],
    ['perf', 0.67], ['t', 'Lemon curd', 0.72, 'title', 13], ['t', '4 lemons · 200 g sugar · 100 g butter · 3 eggs\nWhisk over a gentle simmer until thick.\nPour into a hot clean jar. Fridge, 2 weeks.', 0.84, 'serif', 9]],
    rear: [['small', 0.3, 0.2, { h: 0.12 }], ['t', 'Make it your own:\nswap the lemons for limes\nor passion fruit.', 0.84, 'serif-italic', 9.5]] },
  returnjar: { front: [['t', 'Please return the jar', 0.3, 'title', 12], ['t', 'and I’ll fill it again', 0.52, 'hand', 12, { accent: true }], ['small', 0.8, 0.2, { h: 0.24 }]], rear: [['t', 'Empty jars back to June, any time.', 0.5, 'serif-italic', 9]] },
  giftanother: { front: [['art', 0.5, 0.36, { fx: 0.24, h: 0.66 }], ['t', 'Pass it on', 0.4, 'title', 17, { fx: 0.66 }], ['t', 'share a jar with\nsomeone you love', 0.62, 'hand', 12, { fx: 0.66, accent: true }]],
    rear: [['t', 'This gift was made for you, and one more for a friend.\nKeep this card going: write who it went to next.', 0.26, 'serif', 9], ['lines', 0.66, 0.78, 0.3, 4]] },
};
GIFT_COPY.matchtray.front = []; // the drawer is plain inside; its base shows a small motif on the outside
GIFT_COPY.matchtray.rear = [['small', 0.5, 0.5, { h: 0.4 }]];
for (const f of FOOD_FORMATS) if (f.gc && !GIFT_COPY[f.gc]) console.warn('No copy for', f.id);

// Lay out a gift piece: every role that has words gets them, upside down where the panel hangs.
function giftLayout(f, st) {
  const d = blankDesign(st), spec = GIFT_COPY[f.gc] || {}, flip = new Set(spec.flip || []);
  for (const [role, list] of Object.entries(spec)) {
    if (role === 'flip' || !f.roles[role]) continue;
    const rr = roleRect(f, role), rects = Array.isArray(rr) ? rr : [rr];
    rects.forEach((r, n) => {
      const k = Array.isArray(f.roles[role][1]) ? f.roles[role][1][n] : f.roles[role][1];
      drawCopy(d[r.side].items, r, Array.isArray(rr) ? list[n] || [] : list, st, r.side, flip.has(role), f.panels[k]?.shape, role === 'front' || role === 'cover');
    });
  }
  return d;
}
function drawCopy(out, r, list, st, side, flipped, panelShape, main) {
  const ink = side === 'outside' ? st.ink : st.inInk, rot = flipped ? 180 : 0;
  const P = (fx, fy) => flipped ? C(r, 1 - fx, 1 - fy) : C(r, fx, fy);
  const fancy = !['rect', 'rounded', undefined, null].includes(panelShape);
  let tint = ink;
  if (main && side === 'outside' && st.full && list.some(e => e[0] === 'art')) {
    out.push(img(st.full, ...C(r, 0.5, 0.5), Math.max(r.w, r.h * 1.5) + 2 * BLEED));
    const ys = list.filter(e => e[0] === 't').map(e => e[2]);
    if (ys.length) out.push(shape('rect', ...P(0.5, (Math.min(...ys) + Math.max(...ys)) / 2), r.w * 0.82, (Math.max(...ys) - Math.min(...ys)) * r.h + 16, PAL.paper, { fill: true, radius: 2 }));
    tint = PAL.cobalt;
  }
  for (const e of list) {
    const [type] = e, o = e[e.length - 1] && typeof e[e.length - 1] === 'object' && !Array.isArray(e[e.length - 1]) ? e[e.length - 1] : {};
    const fx = o.fx ?? 0.5;
    if (type === 'art' && !(st.full && main && side === 'outside')) out.push(img(st.art, ...P(fx, e[1]), fitW(st.art, r.w * e[2], r.h * (o.h ?? 0.36)), { rot }));
    else if (type === 'small') { const k2 = st.small === 'star' ? 'sprig' : st.small; out.push(img(k2, ...P(fx, e[1]), fitW(k2, r.w * e[2], r.h * (o.h ?? 0.2)), { rot })); }
    else if (type === 't') out.push(txt(e[1], ...P(fx, e[2]), e[3] === 'title' ? st.title : e[3], e[4], o.accent ? st.accent : tint, { ls: o.ls || 0, align: o.align || 'center', rot }));
    else if (type === 'line') out.push(shape('line', ...P(fx, e[1]), r.w * e[2], 0.3, o.accent ? st.accent : PAL.cornflower));
    else if (type === 'lines') out.push(shape('lines', ...P(fx, e[1]), r.w * e[2], r.h * e[3], PAL.cornflower, { n: e[4] }));
    else if (type === 'perf') out.push(shape('line', ...P(0.5, e[1]), r.w + 2 * BLEED, 0.3, tint, { dash: true, stroke: 0.35 }));
    else if (type === 'circle') out.push(shape('circle', ...P(e[1], e[2]), e[3], e[3], o.accent ? st.accent : (st.swatches?.[2] || PAL.marigold), { fill: true }));
    else if (type === 'frame') { if (fancy) continue; out.push(frame(r.x + r.w / 2, r.y + r.h / 2, r.w - 2 * e[1], r.h - 2 * e[1], o.accent ? st.accent : tint, e[2], { rot })); }
    else if (type === 'wordgrid') out.push(wordgrid(...P(0.5, e[1]), r.w * e[2], r.h * e[3], st, { ...o, rot }));
    else if (type === 'wordlist') out.push(txt(wordListText(FOOD_WORDS), ...P(0.5, e[1]), 'sans', 6.5, tint, { ls: 0.18, rot, wordlist: true }));
  }
}
// every layout of the studio passes Food gift pieces to giftLayout
for (const k of Object.keys(LAYOUTS)) { const base = LAYOUTS[k]; LAYOUTS[k] = (f, st) => f.gc ? giftLayout(f, st) : base(f, st); }
LAYOUTS.gift = (f, st) => giftLayout(f, st);

// The suites vary their art from piece to piece; Folk market gets food art on the new pieces.
Object.assign(STYLES.folkmarket.vary, {
  sourdough: { art: 'dopamine-lemon-branch', small: 'dopamine-cherries-bow' }, cookiesleeve: { art: 'ornament-strawberry', small: 'dopamine-cherries-bow' },
  jarbonnet: { art: 'dopamine-cherry-cluster', small: 'ornament-strawberry' }, jarseal: { small: 'dopamine-cherries-bow' },
  chocwrapper: { art: 'dopamine-cherry-cluster' }, flavour: { art: 'ornament-strawberry' }, serving: { art: 'fruit-cherry' }, kitchen: { art: 'dopamine-cherries-bow' },
  concertina: { art: 'dopamine-cherry-cluster', small: 'ornament-strawberry' }, wordgame: { small: 'dopamine-cherries-bow' }, pillowbox: { art: 'dopamine-red-tulips' },
  pietopper: { art: 'fruit-strawberry' }, breadlabel: { art: 'dopamine-lemon-branch' }, honeylabel: { small: 'dopamine-mimosa-sprig' },
});

/* ---------- word search ---------- */
const FOOD_WORDS = ['JAM', 'SCONE', 'HONEY', 'BUTTER', 'LEMON', 'CHERRY', 'FUDGE', 'BREAD'];
const wordListText = words => words.map(w => w.toUpperCase()).reduce((rows, w, k) => { if (k % 4 === 0) rows.push([]); rows[rows.length - 1].push(w); return rows; }, []).map(r => r.join('   ')).join('\n');
function wordgrid(x, y, w, h, st, o = {}) {
  return { id: uid(), type: 'wordgrid', x, y, w, h, words: [...FOOD_WORDS], n: 10, seed: 7, color: st.ink, accent: st.accent, font: 'sans', solved: !!o.solved, rot: o.rot || 0 };
}
// Place the words in an n × n grid (across, down and diagonally), then fill the gaps. Same words + seed = same grid.
function wordSearch(words, n, seed) {
  let s = (seed * 9301 + 49297) % 233280 || 1;
  const rnd = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
  const grid = Array.from({ length: n }, () => Array(n).fill('')), placed = [];
  const dirs = [[0, 1], [1, 0], [1, 1], [-1, 1]];
  const clean = words.map(w => String(w).toUpperCase().replace(/[^A-Z]/g, '')).filter(w => w.length > 1 && w.length <= n).sort((a, b) => b.length - a.length);
  for (const word of clean) {
    let done = false;
    for (let tries = 0; tries < 300 && !done; tries++) {
      const [dr, dc] = dirs[Math.floor(rnd() * dirs.length)], r0 = Math.floor(rnd() * n), c0 = Math.floor(rnd() * n);
      const r1_ = r0 + dr * (word.length - 1), c1 = c0 + dc * (word.length - 1);
      if (r1_ < 0 || r1_ >= n || c1 < 0 || c1 >= n) continue;
      let ok = true;
      for (let k = 0; k < word.length && ok; k++) { const ch = grid[r0 + dr * k][c0 + dc * k]; if (ch && ch !== word[k]) ok = false; }
      if (!ok) continue;
      for (let k = 0; k < word.length; k++) grid[r0 + dr * k][c0 + dc * k] = word[k];
      placed.push({ word, r: r0, c: c0, dr, dc }); done = true;
    }
  }
  const A = 'ABCDEFGHIJKLMNOPRSTUVWY';
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (!grid[r][c]) grid[r][c] = A[Math.floor(rnd() * A.length)];
  return { grid, placed, missing: clean.filter(w => !placed.some(p => p.word === w)) };
}
function drawWordGrid(ctx, it) {
  const n = Math.max(5, Math.min(16, it.n || 10)), { grid, placed } = wordSearch(it.words || [], n, it.seed || 1);
  const cell = Math.min(it.w, it.h) / n, x0 = -cell * n / 2, y0 = -cell * n / 2;
  if (it.solved) {
    ctx.save(); ctx.strokeStyle = it.accent || '#E2402B'; ctx.globalAlpha = 0.45; ctx.lineWidth = cell * 0.72; ctx.lineCap = 'round';
    for (const p of placed) { ctx.beginPath(); ctx.moveTo(x0 + (p.c + 0.5) * cell, y0 + (p.r + 0.5) * cell); ctx.lineTo(x0 + (p.c + p.dc * (p.word.length - 1) + 0.5) * cell, y0 + (p.r + p.dr * (p.word.length - 1) + 0.5) * cell); ctx.stroke(); }
    ctx.restore();
  }
  ctx.fillStyle = it.color; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = (FONTS[it.font] || FONTS.sans).css(cell * 0.58);
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) ctx.fillText(grid[r][c], x0 + (c + 0.5) * cell, y0 + (r + 0.52) * cell);
}
