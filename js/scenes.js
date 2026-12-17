/* Letterstage Studio: "see it in use" pictures. Until a real photo of a format exists (PREVIEW_PHOTOS in
   js/preview.js always wins), pointing at a tile shows the actual design on an illustrated jar, parcel, plate
   or shelf, so people can see what they would end up with. These are drawings and are labelled as such. */
const Scenes = (() => {
  const K = { cobalt: '#2443A8', sky: '#A9BCEB', coral: '#E2543A', pink: '#F4A6A0', blush: '#FAD3C8', gold: '#EFA52F', butter: '#F9DC8B', olive: '#59612B', leaf: '#8C9A3C', cream: '#FFF6E4', mint: '#B9DCC8', pine: '#2C4636', lilac: '#C9B6EC', brown: '#7A4526' };
  const W = 600, H = 480;
  const TYPE = { jarlabel: 'jar', jarlid: 'lid', jarbonnet: 'lid', jarseal: 'lid', bottlelabel: 'bottle', bottlehanger: 'bottle', tag: 'gift', archtag: 'gift', sticker: 'gift', sealsticker: 'envseal', ribbon: 'giftribbon', wrapping: 'giftwrap', bagtopper: 'bag', pastrybag: 'bag',
    fudgeband: 'box', loafband: 'box', sourdough: 'box', placecard: 'plate', menu: 'plate', menu57: 'plate', archmenu: 'plate', wavymenu: 'plate', tablenumber: 'shelf', nametag: 'badge', coaster: 'coaster', bookmark: 'book', welcomesign: 'wall', seatingchart: 'wall', visionboard: 'wall', printa4: 'wall', print8x10: 'wall', artprint: 'wall',
    'cal-month': 'wall', 'cal-month-letter': 'wall', 'cal-a5': 'wall', 'cal-year': 'wall', 'cal-perpetual': 'wall' };
  const GROUND = { jar: [K.sky, K.butter], lid: [K.pink, K.cream], bottle: [K.leaf, K.pink], gift: [K.butter, K.coral], envseal: [K.sky, K.sky], giftribbon: [K.mint, K.coral], giftwrap: [K.pink, K.olive], bag: [K.coral, K.butter], box: [K.sky, K.leaf], plate: [K.coral, K.coral], shelf: [K.pink, K.cobalt], badge: [K.butter, K.butter], coaster: [K.cobalt, K.cobalt], book: [K.mint, K.mint], wall: [K.blush, K.olive], stand: [K.butter, K.coral], desk: [K.sky, K.sky] };
  const art = (x, key, cx, cy, w, rot = 0) => { const a = typeof ART !== 'undefined' && (typeof artNow === 'function' ? artNow(key) : ART[key]); if (!a?.canvas) return; const h = w / a.aspect; x.save(); x.translate(cx, cy); x.rotate(rot); x.drawImage(a.canvas, -w / 2, -h / 2, w, h); x.restore(); };
  const soft = (x, on) => { x.shadowColor = on ? 'rgba(60,35,10,.26)' : 'transparent'; x.shadowBlur = on ? 18 : 0; x.shadowOffsetY = on ? 9 : 0; };
  const put = (x, c, cx, cy, w, h, rot = 0) => { const s = Math.min(w / c.width, h / c.height); x.save(); x.translate(cx, cy); x.rotate(rot); soft(x, true); x.drawImage(c, -c.width * s / 2, -c.height * s / 2, c.width * s, c.height * s); x.restore(); return [c.width * s, c.height * s]; };
  const rr = (x, a, b, w, h, r, fill) => { x.beginPath(); x.roundRect ? x.roundRect(a, b, w, h, r) : x.rect(a, b, w, h); x.fillStyle = fill; x.fill(); };
  // a folded piece is shown by its front panel only
  function front(f, flat) {
    if (!f || !['card', 'tent', 'programme', 'accordion', 'topper'].includes(f.kind)) return flat;
    const r = roleRect(f, f.kind === 'tent' || f.kind === 'topper' ? 'front' : 'cover'); if (!r) return flat;
    const g = geom(f), kx = flat.width / g.W, ky = flat.height / g.H, c = document.createElement('canvas');
    c.width = Math.round(r.w * kx); c.height = Math.round(r.h * ky); c.getContext('2d').drawImage(flat, -r.x * kx, -r.y * ky); return c;
  }
  const DRAW = {
    jar(x, c) { x.save(); soft(x, true); rr(x, 180, 110, 240, 290, 44, '#C8382A'); x.restore(); rr(x, 190, 120, 26, 250, 13, 'rgba(255,255,255,.28)'); rr(x, 186, 70, 228, 56, 14, K.cream); x.strokeStyle = K.cobalt; x.lineWidth = 6; for (let i = 0; i < 12; i++) { x.beginPath(); x.moveTo(200 + i * 18.5, 76); x.lineTo(200 + i * 18.5, 120); x.stroke(); } put(x, c, 300, 262, 214, 150); art(x, 'q-strawberry', 486, 350, 84, 0.2); art(x, 'q-strawberry', 108, 366, 66, -0.3); },
    lid(x, c) { x.save(); soft(x, true); x.beginPath(); x.arc(300, 240, 168, 0, 7); x.fillStyle = K.coral; x.fill(); x.restore(); x.beginPath(); x.arc(300, 240, 152, 0, 7); x.fillStyle = K.cream; x.fill(); x.save(); x.beginPath(); x.arc(300, 240, 152, 0, 7); x.clip(); put(x, c, 300, 240, 290, 290); x.restore(); art(x, 'q-strawberry', 82, 96, 92, -0.3); art(x, 'q-strawberry', 524, 400, 92, 0.4); art(x, 'q-daisy', 520, 84, 92); },
    bottle(x, c) { x.save(); soft(x, true); x.beginPath(); x.moveTo(268, 40); x.lineTo(332, 40); x.lineTo(332, 130); x.quadraticCurveTo(392, 170, 392, 230); x.lineTo(392, 420); x.quadraticCurveTo(392, 440, 372, 440); x.lineTo(228, 440); x.quadraticCurveTo(208, 440, 208, 420); x.lineTo(208, 230); x.quadraticCurveTo(208, 170, 268, 130); x.closePath(); x.fillStyle = K.pine; x.fill(); x.restore(); rr(x, 262, 28, 76, 44, 8, K.gold); rr(x, 222, 220, 14, 190, 7, 'rgba(255,255,255,.22)'); put(x, c, 300, 310, 172, 200); art(x, 'q-candles', 490, 300, 110); },
    parcel(x, fill) { x.save(); soft(x, true); rr(x, 130, 120, 340, 290, 8, K.sky); if (fill) { x.save(); x.beginPath(); x.rect(130, 120, 340, 290); x.clip(); const s = Math.max(340 / fill.width, 290 / fill.height) * 1.16, fw = fill.width * s, fh = fill.height * s; soft(x, false); x.drawImage(fill, 300 - fw / 2, 265 - fh / 2, fw, fh); x.restore(); } x.restore(); },
    gift(x, c) { DRAW.parcel(x); x.fillStyle = K.cobalt; x.fillRect(222, 120, 26, 290); x.fillRect(130, 196, 340, 26); art(x, 'q-bigbow', 236, 178, 170); put(x, c, 384, 300, 150, 200, 0.14); },
    giftwrap(x, c) { DRAW.parcel(x, c); x.fillStyle = K.cream; x.fillRect(286, 120, 28, 290); art(x, 'q-bigbow', 300, 124, 190); },
    giftribbon(x, c) { DRAW.parcel(x); const h = 340 * c.height / c.width, t = Math.max(h, 44); x.save(); x.beginPath(); x.rect(130, 250 - t / 2, 340, t); x.clip(); const rw = 340 * 1.22; x.drawImage(c, 300 - rw / 2, 250 - rw * c.height / c.width / 2, rw, rw * c.height / c.width); x.restore(); art(x, 'q-bigbow', 300, 138, 180); },
    bag(x, c) { x.save(); soft(x, true); x.beginPath(); x.moveTo(170, 130); x.lineTo(430, 130); x.lineTo(446, 430); x.lineTo(154, 430); x.closePath(); x.fillStyle = 'rgba(255,255,255,.72)'; x.fill(); x.restore(); [[220, 390], [280, 400], [340, 388], [396, 398], [250, 340], [312, 346], [370, 338], [226, 300]].forEach(([a, b], i) => { x.beginPath(); x.arc(a, b, 30, 0, 7); x.fillStyle = i % 2 ? '#B4621F' : '#C98B4E'; x.fill(); x.fillStyle = K.brown; for (const [p, q] of [[-9, -7], [8, -3], [-2, 10]]) { x.beginPath(); x.arc(a + p, b + q, 3.4, 0, 7); x.fill(); } }); put(x, c, 300, 142, 290, 190); },
    box(x, c) { x.save(); soft(x, true); rr(x, 96, 150, 408, 220, 10, K.cream); x.restore(); x.fillStyle = '#EAD9B8'; x.fillRect(96, 150, 408, 16); const s = Math.max(408 / c.width, 90 / c.height), h = Math.min(150, c.height * 408 / c.width + 20); x.save(); x.beginPath(); x.rect(96, 262 - h / 2, 408, h); x.clip(); x.drawImage(c, 300 - c.width * s / 2, 262 - c.height * s / 2, c.width * s, c.height * s); x.restore(); art(x, 'q-icecream', 60, 110, 66, -0.2); },
    plate(x, c, f) { x.save(); soft(x, true); x.beginPath(); x.arc(300, 250, 200, 0, 7); x.fillStyle = K.cream; x.fill(); x.restore(); x.beginPath(); x.arc(300, 250, 150, 0, 7); x.strokeStyle = K.cobalt; x.lineWidth = 7; x.stroke(); for (const [a, kind] of [[52, 0], [548, 1]]) { rr(x, a - 8, 130, 16, 250, 8, K.butter); if (kind) rr(x, a - 14, 120, 28, 120, 14, K.butter); else for (let i = -1; i < 2; i++) rr(x, a + i * 13 - 4, 96, 8, 84, 4, K.butter); } put(x, c, 300, 246, c.width > c.height ? 250 : 200, c.width > c.height ? 190 : 380, -0.04); },
    shelf(x, c) { put(x, c, 300, 218, 260, 330); art(x, 'q-candles', 96, 250, 100); art(x, 'q-tulips', 510, 244, 130); },
    stand(x, c) { put(x, c, 290, 216, 290, 336); art(x, 'q-teacup', 500, 338, 138); art(x, 'q-tulips', 76, 236, 118); },
    wall(x, c) { const s = Math.min(300 / c.width, 320 / c.height), w = c.width * s, h = c.height * s; x.save(); soft(x, true); rr(x, 300 - w / 2 - 16, 206 - h / 2 - 16, w + 32, h + 32, 4, K.gold); x.restore(); rr(x, 300 - w / 2 - 5, 206 - h / 2 - 5, w + 10, h + 10, 0, K.cream); x.drawImage(c, 300 - w / 2, 206 - h / 2, w, h); art(x, 'q-cat', 516, 352, 110); },
    badge(x, c) { art(x, 'q-bear', 300, 268, 366); put(x, c, 362, 410, 148, 110, 0.06); },
    coaster(x, c) { put(x, c, 270, 250, 330, 330); art(x, 'q-teacup', 480, 130, 180); },
    book(x, c) { x.save(); soft(x, true); rr(x, 70, 90, 460, 310, 10, K.cobalt); x.restore(); rr(x, 84, 100, 214, 288, 4, K.cream); rr(x, 302, 100, 214, 288, 4, K.cream); x.fillStyle = '#D9C9A6'; for (let i = 0; i < 13; i++) { x.fillRect(104, 126 + i * 19, i % 4 === 3 ? 110 : 172, 5); x.fillRect(326, 126 + i * 19, i % 5 === 4 ? 90 : 168, 5); } put(x, c, 300, 226, 120, 380, 0.03); },
    envseal(x, c) { x.save(); soft(x, true); rr(x, 90, 110, 420, 280, 8, K.cream); x.restore(); x.strokeStyle = '#E3D2AE'; x.lineWidth = 6; x.beginPath(); x.moveTo(92, 112); x.lineTo(300, 260); x.lineTo(508, 112); x.stroke(); put(x, c, 300, 258, 120, 120); },
    desk(x, c) { put(x, c, 292, 240, 360, 390, -0.05); art(x, 'q-teacup', 524, 92, 130); art(x, 'q-daisy', 70, 406, 104); x.save(); x.translate(530, 330); x.rotate(0.3); rr(x, -8, -90, 16, 180, 8, K.coral); rr(x, -8, 70, 16, 30, 8, K.butter); x.restore(); },
  };
  const cache = new Map();
  function picture(key, flat) {
    const f = typeof FORMAT !== 'undefined' ? FORMAT[key] : null, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
    const t = TYPE[key] || (f && ['card', 'programme', 'gatefold'].includes(f.kind) ? 'stand' : f?.kind === 'tag' ? 'gift' : f?.kind === 'topper' ? 'bag' : 'desk'), [a, b] = GROUND[t] || GROUND.desk;
    x.fillStyle = a; x.fillRect(0, 0, W, H); if (a !== b) { x.fillStyle = b; x.fillRect(0, 372, W, H - 372); }
    DRAW[t](x, front(f, flat), f); return c.toDataURL('image/webp', 0.86);
  }
  return { picture, TYPE };
})();
