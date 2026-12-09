/* Letterstage Studio — photographic procedural surfaces for the 3D table.
   Seamless value-noise (fBm) builds colour + a height field; the height field
   becomes a normal map so the table catches light like real wood, linen or stone. */

const Surfaces = (() => {
  const cache = {};

  function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  // Seamless value noise with independent integer periods on x and y.
  function noise2(px, py, seed) {
    const r = rng(seed), g = new Float32Array(px * py);
    for (let i = 0; i < g.length; i++) g[i] = r();
    return (x, y) => {
      const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
      const x0 = ((xi % px) + px) % px, y0 = ((yi % py) + py) % py, x1 = (x0 + 1) % px, y1 = (y0 + 1) % py;
      const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
      const a = g[y0 * px + x0], b = g[y0 * px + x1], c = g[y1 * px + x0], d = g[y1 * px + x1];
      return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
    };
  }
  // fBm sampled in tile space (u, v in 0..1), base periods fx × fy.
  function fbm(fx, fy, oct, seed) {
    const ns = []; for (let o = 0; o < oct; o++) ns.push(noise2(fx << o, fy << o, seed + o * 101));
    return (u, v) => { let s = 0, a = 0.5, n = 0; for (let o = 0; o < oct; o++) { s += ns[o](u * (fx << o), v * (fy << o)) * a; n += a; a *= 0.5; } return s / n; };
  }
  const mix = (a, b, t) => a + (b - a) * t;
  const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];

  function build(size, fn, normalStrength) {
    const col = document.createElement('canvas'); col.width = col.height = size;
    const cx = col.getContext('2d'), im = cx.createImageData(size, size), d = im.data;
    const H = new Float32Array(size * size);
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const [r, g, b, h] = fn(x / size, y / size), i = y * size + x;
      d[i * 4] = r; d[i * 4 + 1] = g; d[i * 4 + 2] = b; d[i * 4 + 3] = 255; H[i] = h;
    }
    cx.putImageData(im, 0, 0);
    const nor = document.createElement('canvas'); nor.width = nor.height = size;
    const nx = nor.getContext('2d'), nm = nx.createImageData(size, size), nd = nm.data;
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const l = H[y * size + (x - 1 + size) % size], r = H[y * size + (x + 1) % size];
      const t = H[((y - 1 + size) % size) * size + x], b = H[((y + 1) % size) * size + x];
      let vx = (l - r) * normalStrength, vy = (t - b) * normalStrength, vz = 1; // y flipped for GL
      const len = Math.hypot(vx, vy, vz); vx /= len; vy /= len; vz /= len;
      const i = (y * size + x) * 4;
      nd[i] = (vx * 0.5 + 0.5) * 255; nd[i + 1] = (-vy * 0.5 + 0.5) * 255; nd[i + 2] = (vz * 0.5 + 0.5) * 255; nd[i + 3] = 255;
    }
    nx.putImageData(nm, 0, 0);
    return { color: col, normal: nor };
  }

  const KINDS = {
    // pale oak planks, satin oil finish
    oak: { size: 1024, repeat: 5, rough: 0.48, normal: 5, gen() {
      const light = hex('#cda57a'), dark = hex('#a77a4f'), seam = hex('#6e4a2b');
      const warp = fbm(3, 3, 3, 7), grain = fbm(2, 40, 4, 11), pores = fbm(16, 512, 2, 23), tone = fbm(2, 8, 3, 31);
      const planks = 4, tints = [0, 0.08, -0.05, 0.04];
      return (u, v) => {
        const p = Math.floor(v * planks), pv = v * planks - p, offset = p * 0.37;
        const w = warp(u + offset, v);
        const ring = 0.5 + 0.5 * Math.sin((pv * 7 + grain(u + offset, v) * 3.5 + w * 1.6) * Math.PI * 2);
        const ringS = Math.pow(ring, 3);
        const por = pores(u + offset, v);
        let t = ringS * 0.55 + tone(u + offset, v) * 0.35 + tints[p] + (por < 0.32 ? 0.18 : 0);
        t = Math.min(1, Math.max(0, t));
        let c = light.map((L, i) => mix(L, dark[i], t));
        const edge = Math.min(pv, 1 - pv) * 256; // seams between planks, in pixels
        if (edge < 1.6) c = c.map((x, i) => mix(seam[i], x, edge / 1.6));
        return [c[0], c[1], c[2], ringS * 0.25 + (por < 0.32 ? -0.6 : 0) + (edge < 1.6 ? -1.2 * (1 - edge / 1.6) : 0)];
      };
    } },
    // natural linen cloth, ~1 thread per mm
    linen: { size: 1024, repeat: 22, rough: 0.96, normal: 7, base: '#ead4ad', gen(base = this.base) {
      const B = hex(base), threads = 220, slubU = fbm(4, threads, 2, 5), slubV = fbm(threads, 4, 2, 9), blot = fbm(3, 3, 4, 13);
      return (u, v) => {
        const wu = 0.5 + 0.5 * Math.cos(u * threads * Math.PI * 2), wv = 0.5 + 0.5 * Math.cos(v * threads * Math.PI * 2);
        const cell = (Math.floor(u * threads) + Math.floor(v * threads)) & 1;
        const warpH = wu * (0.75 + slubU(u, v) * 0.5), weftH = wv * (0.75 + slubV(u, v) * 0.5);
        const h = cell ? Math.max(warpH, weftH * 0.7) : Math.max(weftH, warpH * 0.7);
        const k = 0.84 + h * 0.2 + (blot(u, v) - 0.5) * 0.16;
        return [B[0] * k, B[1] * k, B[2] * k, h];
      };
    } },
    // honed white marble with soft grey veins
    marble: { size: 1024, repeat: 4, rough: 0.22, normal: 0.8, gen() {
      const w = hex('#f2eee8'), g = hex('#8d8892'), warm = hex('#e3d9cc');
      const t1 = fbm(4, 4, 5, 41), t2 = fbm(6, 6, 4, 43), cloud = fbm(2, 2, 4, 47);
      return (u, v) => {
        const a = Math.abs(Math.sin((u * 2 + v * 3 + t1(u, v) * 3.2) * Math.PI));
        const b = Math.abs(Math.sin((u * 5 - v * 2 + t2(u, v) * 4) * Math.PI));
        const vein = Math.pow(1 - a, 22) * 0.75 + Math.pow(1 - b, 40) * 0.4;
        const cl = cloud(u, v);
        let c = w.map((x, i) => mix(x, warm[i], cl * 0.5));
        c = c.map((x, i) => mix(x, g[i], Math.min(1, vein)));
        return [c[0], c[1], c[2], -vein * 0.3];
      };
    } },
  };

  function get(kind, base) {
    const key = kind + (base || '');
    if (!cache[key]) {
      const k = KINDS[kind];
      const out = build(k.size, kind === 'linen' ? k.gen.call(k, base || k.base) : k.gen.call(k), k.normal);
      cache[key] = { ...out, repeat: k.repeat, rough: k.rough };
    }
    return cache[key];
  }

  // Subtle uneven tone of real card stock (used as an ambient-occlusion map on the paper).
  function paperMottle(size = 512) {
    if (cache.mottle) return cache.mottle;
    const f = fbm(6, 6, 5, 77), fib = fbm(64, 64, 2, 79);
    const c = document.createElement('canvas'); c.width = c.height = size;
    const x = c.getContext('2d'), im = x.createImageData(size, size), d = im.data;
    for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
      const v = 236 + (f(i / size, j / size) - 0.5) * 34 + (fib(i / size, j / size) - 0.5) * 26, k = (j * size + i) * 4;
      d[k] = d[k + 1] = d[k + 2] = Math.min(255, v); d[k + 3] = 255;
    }
    x.putImageData(im, 0, 0);
    return (cache.mottle = c);
  }

  return { get, paperMottle };
})();
