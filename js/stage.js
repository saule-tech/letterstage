/* Letterstage Studio — 3D "see it real" stage (three.js r128).
   The flat dieline becomes a tree of hinged panel meshes. Each face samples
   the same canvas the flat editor draws, so edits appear on the paper live. */

/* three.js is about 200 KB and only the 3D views need it, so it downloads after the studio is up (Dec 2026):
   Stage starts as a stand-in that quietly does nothing, Stage.init(host) remembers where to draw, and Stage.load()
   fetches three.js and swaps in the real stage. If three.js never arrives, the studio works without 3D. */
const STAGE_SCENES = {
    linen:   { label: 'Linen', surface: 'linen', sky: ['#efe4d0', '#d8c7a8'], hemi: [0xfff6e6, 0xb39a76, 0.72], key: [0xfff0dc, 0.5], fill: 0.2, env: 0.35, props: ['envelope', 'vase', 'lemons'] },
    oak:     { label: 'Oak desk', surface: 'oak', sky: ['#efe5d4', '#d6c4a6'], hemi: [0xfff4e4, 0x8a6440, 0.7], key: [0xffeccc, 0.52], fill: 0.2, env: 0.45, props: ['envelope', 'pencil', 'lemons'] },
    marble:  { label: 'Marble', surface: 'marble', sky: ['#f3f1ed', '#d9d5cf'], hemi: [0xffffff, 0xb9b4ad, 0.75], key: [0xfffaf2, 0.48], fill: 0.22, env: 0.7, props: ['glass', 'envelope', 'lemons'] },
    evening: { label: 'Evening', surface: 'linen', base: '#2a3f86', sky: ['#1a2b66', '#0d1638'], hemi: [0x9fb4ff, 0x1a1a2e, 0.3], key: [0xffd7a8, 0.22], fill: 0.06, env: 0.15, props: ['candle', 'envelope', 'glass'], candle: true },
  };
const THREE_URLS = ['https://cdn.jsdelivr.net/npm/three@0.128.0/build/three.min.js', 'https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/controls/OrbitControls.js'];
const Stage = (() => {
  let impl = stand_in(), host = null, loading = null, onPose = null;
  const script = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.async = false; s.onload = ok; s.onerror = no; document.head.append(s); });
  function load() {
    return loading ||= (async () => {
      try { if (typeof THREE === 'undefined') { await script(THREE_URLS[0]); await script(THREE_URLS[1]); } } catch (e) { console.warn('3D view is off: three.js did not load'); return false; }
      if (typeof THREE === 'undefined') return false;
      const real = makeStage(); real.onPose = onPose;
      if (host) real.init(host);
      impl = real; document.dispatchEvent(new CustomEvent('stage-ready', { detail: real.ready }));
      return real.ready;
    })();
  }
  return new Proxy({}, {
    get(_, k) {
      if (k === 'load') return load;
      if (k === 'loading') return !!loading;
      if (k === 'init') return h => { host = h; };
      return impl[k];
    },
    set(_, k, v) { if (k === 'onPose') onPose = v; impl[k] = v; return true; },
  });
})();

function makeStage() {
  return (() => {
  let renderer, scene, camera, controls, host, pmrem;
  let mottleTex, card, inner, fmt, texIn, texOut, grainTex, faceMats = [], edgeMat, groups = [], hingeData = [];
  let tOpen = 1, anim = null, thickness = 0.3, refCenter = new THREE.Vector3(), started = false, visible = false;
  let sceneKey = 'linen', props = new THREE.Group(), table, contactMat, lights = {};
  const D2R = Math.PI / 180;

  /* ---------- procedural textures ---------- */
  function canvasTex(w, h, draw, repeat, srgb = true) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c);
    if (srgb) t.encoding = THREE.sRGBEncoding;
    if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat, repeat); }
    t.anisotropy = renderer.capabilities.getMaxAnisotropy();
    return t;
  }
  function noise(ctx, w, h, amt) {
    const im = ctx.getImageData(0, 0, w, h), d = im.data;
    for (let i = 0; i < d.length; i += 4) { const n = (Math.random() - 0.5) * amt; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
    ctx.putImageData(im, 0, 0);
  }
  const SURFACES = {
    linen: (ctx, w, h) => {
      ctx.fillStyle = '#e8dcc6'; ctx.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 2) { ctx.fillStyle = `rgba(110,85,50,${0.03 + Math.random() * 0.06})`; ctx.fillRect(0, y, w, 1); }
      for (let x = 0; x < w; x += 2) { ctx.fillStyle = `rgba(255,255,255,${0.03 + Math.random() * 0.06})`; ctx.fillRect(x, 0, 1, h); }
      noise(ctx, w, h, 12);
    },
    oak: (ctx, w, h) => {
      ctx.fillStyle = '#b48558'; ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 260; i++) {
        const y = Math.random() * h, a = 0.04 + Math.random() * 0.1;
        ctx.strokeStyle = Math.random() > 0.5 ? `rgba(85,50,22,${a})` : `rgba(235,200,150,${a})`;
        ctx.lineWidth = 0.6 + Math.random() * 2.4; ctx.beginPath(); ctx.moveTo(0, y);
        for (let x = 0; x <= w; x += 32) ctx.lineTo(x, y + Math.sin(x / 90 + i) * 3 + Math.sin(x / 23) * 0.8);
        ctx.stroke();
      }
      noise(ctx, w, h, 10);
    },
    marble: (ctx, w, h) => {
      ctx.fillStyle = '#f1ede6'; ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 26; i++) {
        let x = Math.random() * w, y = Math.random() * h; ctx.beginPath(); ctx.moveTo(x, y);
        ctx.strokeStyle = `rgba(120,115,130,${0.05 + Math.random() * 0.12})`; ctx.lineWidth = 0.5 + Math.random() * 2;
        for (let k = 0; k < 40; k++) { x += 12 + Math.random() * 14; y += (Math.random() - 0.4) * 22; ctx.lineTo(x % w, y % h); }
        ctx.stroke();
      }
      noise(ctx, w, h, 6);
    },
    evening: (ctx, w, h) => {
      ctx.fillStyle = '#1b3480'; ctx.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 3) { ctx.fillStyle = `rgba(0,0,30,${0.05 + Math.random() * 0.08})`; ctx.fillRect(0, y, w, 1.4); }
      for (let x = 0; x < w; x += 3) { ctx.fillStyle = `rgba(140,170,255,${0.02 + Math.random() * 0.04})`; ctx.fillRect(x, 0, 1.4, h); }
      noise(ctx, w, h, 10);
    },
  };
  // Soft, low-contrast "window light" setups. surface = procedural table material.
  const SCENES = STAGE_SCENES;

  function makeGrain(W, H) {
    const s = 3, w = Math.round(W * s), h = Math.round(H * s);
    return canvasTex(w, h, ctx => {
      ctx.fillStyle = '#808080'; ctx.fillRect(0, 0, w, h); noise(ctx, w, h, 60);
      for (let i = 0; i < w * h / 700; i++) {
        ctx.strokeStyle = `rgba(${Math.random() > 0.5 ? 200 : 60},${Math.random() > 0.5 ? 200 : 60},128,0.14)`;
        const x = Math.random() * w, y = Math.random() * h, a = Math.random() * 6.3, l = 2 + Math.random() * 7;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); ctx.stroke();
      }
    }, 0, false);
  }

  // A soft studio "room" for reflections and gentle bounce light.
  function makeEnvironment() {
    const env = new THREE.Scene();
    const sky = new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), new THREE.MeshBasicMaterial({ side: THREE.BackSide, vertexColors: true }));
    const col = [], pos = sky.geometry.attributes.position, top = new THREE.Color(0xfff6e8), bot = new THREE.Color(0x9c8668);
    for (let i = 0; i < pos.count; i++) { const t = (pos.getY(i) / 50 + 1) / 2; const c = bot.clone().lerp(top, Math.pow(t, 0.8)); col.push(c.r, c.g, c.b); }
    sky.geometry.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    env.add(sky);
    const win = new THREE.Mesh(new THREE.PlaneGeometry(30, 22), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    win.position.set(-30, 26, 26); win.lookAt(0, 0, 0); env.add(win);
    const soft = new THREE.Mesh(new THREE.PlaneGeometry(40, 30), new THREE.MeshBasicMaterial({ color: 0x8890a8 }));
    soft.position.set(36, 12, 10); soft.lookAt(0, 0, 0); env.add(soft);
    return pmrem.fromScene(env, 0.04).texture;
  }

  /* ---------- init ---------- */
  function init(el) {
    try { init3d(el); } catch (e) {
      console.warn('3D view is off in this browser:', e.message);
      try { renderer?.dispose(); renderer?.domElement?.remove(); } catch { }
      started = false;
    }
  }
  function init3d(el) {
    host = el;
    renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.VSMShadowMap;
    host.appendChild(renderer.domElement);
    pmrem = new THREE.PMREMGenerator(renderer);

    scene = new THREE.Scene();
    scene.environment = makeEnvironment();
    camera = new THREE.PerspectiveCamera(26, 1, 5, 6000);
    controls = new THREE.OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true; controls.dampingFactor = 0.08;
    controls.minDistance = 120; controls.maxDistance = 1500;
    controls.maxPolarAngle = 1.47; controls.autoRotateSpeed = 1.1;

    lights.hemi = new THREE.HemisphereLight(0xffffff, 0xcccccc, 0.5);
    lights.key = new THREE.DirectionalLight(0xffffff, 1);
    lights.key.position.set(-380, 620, 300);
    lights.key.castShadow = true;
    Object.assign(lights.key.shadow.camera, { left: -340, right: 340, top: 340, bottom: -340, near: 50, far: 1600 });
    lights.key.shadow.mapSize.set(2048, 2048);
    lights.key.shadow.radius = 18; lights.key.shadow.blurSamples = 25; lights.key.shadow.bias = -0.0008;
    lights.fill = new THREE.DirectionalLight(0xe8ecff, 0.2); lights.fill.position.set(380, 220, 320);
    lights.rim = new THREE.DirectionalLight(0xfff3e0, 0.35); lights.rim.position.set(120, 260, -420);
    lights.candle = new THREE.PointLight(0xffb35c, 0, 800, 1.6); lights.candle.castShadow = true;
    lights.candle.shadow.mapSize.set(1024, 1024); lights.candle.shadow.radius = 10;
    scene.add(lights.hemi, lights.key, lights.fill, lights.rim, lights.candle, props);

    table = new THREE.Mesh(new THREE.PlaneGeometry(5000, 5000), new THREE.MeshStandardMaterial({ roughness: 0.92, envMapIntensity: 0.3 }));
    table.rotation.x = -Math.PI / 2; table.receiveShadow = true;
    scene.add(table);

    // soft contact shadow that grounds the paper where it touches the table
    const ct = canvasTex(256, 256, (ctx, w, h) => {
      const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
      g.addColorStop(0, 'rgba(30,20,8,0.5)'); g.addColorStop(0.55, 'rgba(30,20,8,0.16)'); g.addColorStop(1, 'rgba(30,20,8,0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    }, 0, false);
    contactMat = new THREE.MeshBasicMaterial({ map: ct, transparent: true, depthWrite: false, toneMapped: false, opacity: 0.8 });

    edgeMat = new THREE.MeshStandardMaterial({ color: 0xf6eedf, roughness: 0.95, envMapIntensity: 0.4 });
    ro = new ResizeObserver(resize); ro.observe(host);
    resize();
    setScene('linen');
    started = true; loop();
  }

  function resize() {
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    const was = camera.aspect;
    camera.aspect = w / h; camera.updateProjectionMatrix();
    if (suite && suiteBox && Math.abs(was - camera.aspect) > 0.01) { if ((camera.aspect < 0.9) !== suiteNarrow) layoutSuite(); else frameCamera(lastView); }
  }

  /* ---------- the card ---------- */
  // One printed piece as a tree of hinged panel groups. Several can share the table (suite view).
  let cards = [], suite = false, ro = null;
  const isStatic = f => f.oneSided && !f.hinges.length; // nothing to open or flip

  function makeCard(format, insideCanvas, outsideCanvas, thick) {
    const o = { fmt: format, groups: [], hingeData: [], thick, refCenter: new THREE.Vector3(), t: 1, ox: 0, oz: 0, spin: 0 };
    const g = geom(format), B = BLEED, TW = g.W + 2 * B, TH = g.H + 2 * B;
    const mkTex = c => { const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = renderer.capabilities.getMaxAnisotropy(); return t; };
    o.texIn = mkTex(insideCanvas); o.texOut = mkTex(outsideCanvas);
    o.grain = makeGrain(TW, TH);
    if (!mottleTex) { mottleTex = new THREE.CanvasTexture(Surfaces.paperMottle()); }
    const env = SCENES[sceneKey].env * 0.5;
    const faceMat = (map, side) => new THREE.MeshStandardMaterial({ map, side, roughness: 0.9, metalness: 0, bumpMap: o.grain, bumpScale: 0.025, aoMap: mottleTex, aoMapIntensity: 0.55, envMapIntensity: env });
    o.faceMats = [faceMat(o.texIn, THREE.FrontSide), faceMat(o.texOut, THREE.BackSide)];
    faceMats.push(...o.faceMats);

    o.card = new THREE.Group(); o.inner = new THREE.Group(); o.card.add(o.inner);
    const origin = [];
    const makePanel = (k, parentGroup, ox, oy, pOx, pOy) => {
      const p = format.panels[k], grp = new THREE.Group();
      grp.position.set(ox - pOx, -(oy - pOy), 0);
      parentGroup.add(grp); o.groups[k] = grp; origin[k] = [ox, oy];
      const local = netPanelPoly(format, k).map(([x, y]) => new THREE.Vector2(x - ox, -(y - oy)));
      const shape = new THREE.Shape(local);
      for (const h of sideHoles(format, 'inside')) {
        if (h.x < p.x || h.x > p.x + p.w || h.y < p.y || h.y > p.y + p.h) continue;
        const path = new THREE.Path();
        if (h.type === 'circle') path.absarc(h.x - ox, -(h.y - oy), h.r, 0, Math.PI * 2, true);
        else {
          const r = h.h / 2, cx = h.x - ox, cy = -(h.y - oy), hw = h.w / 2 - r;
          path.absarc(cx + hw, cy, r, -Math.PI / 2, Math.PI / 2, false); path.absarc(cx - hw, cy, r, Math.PI / 2, Math.PI * 1.5, false);
        }
        shape.holes.push(path);
      }
      const uvFor = (geo, outside) => {
        const pos = geo.attributes.position, uv = geo.attributes.uv;
        for (let i = 0; i < pos.count; i++) {
          const nx = pos.getX(i) + ox, ny = oy - pos.getY(i);
          uv.setXY(i, outside ? (B + g.W - nx) / TW : (B + nx) / TW, 1 - (B + ny) / TH);
        }
        uv.needsUpdate = true;
      };
      const front = new THREE.ShapeGeometry(shape, 1); uvFor(front, false); front.setAttribute('uv2', front.attributes.uv);
      const back = new THREE.ShapeGeometry(shape, 1); uvFor(back, true); back.setAttribute('uv2', back.attributes.uv);
      const mIn = new THREE.Mesh(front, o.faceMats[0]); mIn.name = 'in';
      const mOut = new THREE.Mesh(back, o.faceMats[1]); mOut.name = 'out';
      const edge = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 1, bevelEnabled: false, curveSegments: 1 }), [new THREE.MeshBasicMaterial({ visible: false }), edgeMat]);
      edge.name = 'edge';
      for (const m of [mIn, mOut, edge]) { m.castShadow = true; m.receiveShadow = true; grp.add(m); }
      // a notepad: a block of sheets under the printed top sheet
      if (format.stack && k === 0) {
        const pad = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 1, bevelEnabled: false, curveSegments: 1 }), [new THREE.MeshBasicMaterial({ visible: false }), padMat()]);
        pad.name = 'pad'; pad.castShadow = pad.receiveShadow = true; grp.add(pad);
      }
    };
    makePanel(0, o.inner, 0, 0, 0, 0);
    const pending = [...format.hinges];
    while (pending.length) {
      const i = pending.findIndex(h => o.groups[h.p]); const h = pending.splice(i, 1)[0];
      const info = hingeInfo(format, h), [pOx, pOy] = origin[h.p];
      const ox = info.dir === 'v' ? info.pos : pOx, oy = info.dir === 'h' ? info.pos : pOy;
      makePanel(h.c, o.groups[h.p], ox, oy, pOx, pOy);
      o.hingeData.push({ h, info, grp: o.groups[h.c] });
    }
    o.inner.position.set(-g.W / 2, g.H / 2, 0); // rotate about the middle of the sheet
    applyThickness(o, thick);
    scene.add(o.card);

    o.contact = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), contactMat);
    o.contact.rotation.x = -Math.PI / 2; o.contact.position.y = 0.06; o.contact.renderOrder = 1;
    scene.add(o.contact);
    poseCard(o, 1, true);
    o.card.position.set(0, 0, 0); o.card.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(o.card); box.getCenter(o.refCenter);
    o.size = box.getSize(new THREE.Vector3());
    o.contact.scale.set(Math.max(o.size.x, 40) * 1.35, Math.max(o.size.z, 30) * 1.6, 1);
    return o;
  }
  let padTex = null;
  function padMat() {
    if (!padTex) padTex = canvasTex(8, 256, (c, w, h) => { c.fillStyle = '#f7f1e4'; c.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 2) { c.fillStyle = `rgba(120,100,70,${0.05 + Math.random() * 0.1})`; c.fillRect(0, y, w, 1); } });
    return new THREE.MeshStandardMaterial({ color: 0xffffff, map: padTex, roughness: 0.95, envMapIntensity: 0.3 });
  }
  function applyThickness(o, mm) {
    o.thick = mm;
    const stack = o.fmt.stack || 0;
    o.groups.forEach(grp => grp.children.forEach(m => {
      if (m.name === 'edge') { m.position.z = -mm / 2; m.scale.z = mm; }
      else if (m.name === 'in') m.position.z = mm / 2 + stack;
      else if (m.name === 'out') m.position.z = -mm / 2;
      else if (m.name === 'pad') { m.position.z = mm / 2; m.scale.z = stack; }
    }));
  }
  function disposeCard(o) {
    scene.remove(o.card); scene.remove(o.contact);
    o.card.traverse(m => m.geometry && m.geometry.dispose());
    [o.texIn, o.texOut, o.grain].forEach(t => t && t.dispose());
    o.faceMats.forEach(m => { m.dispose(); const i = faceMats.indexOf(m); if (i >= 0) faceMats.splice(i, 1); });
  }
  function clearCards() { cards.forEach(disposeCard); cards = []; }

  function shadowExtent(e) {
    const cam = lights.key.shadow.camera; Object.assign(cam, { left: -e, right: e, top: e, bottom: -e }); cam.updateProjectionMatrix();
  }
  function build(format, insideCanvas, outsideCanvas) {
    clearCards(); suite = false; shadowExtent(340); controls.maxDistance = 1500;
    fmt = format;
    const o = makeCard(format, insideCanvas, outsideCanvas, thickness);
    cards = [o]; texIn = o.texIn; texOut = o.texOut;
    applyPose(tOpen);
    rebuildProps();
    frameCamera();
  }

  // Every piece of a project on one table: standing pieces at the back, flat ones in front.
  function buildSuite(list) {
    clearCards(); suite = true; anim = null;
    fmt = null; texIn = texOut = null;
    for (const x of list) cards.push(makeCard(x.f, x.inC, x.outC, gsmToMm(x.gsm || x.f.paper.rec || 120)));
    cards.forEach(o => { o.flip = false; });
    layoutSuite();
  }
  // lay the pieces out in rows; a tall, narrow window gets shorter rows so nothing ends up tiny
  let suiteNarrow = null;
  function layoutSuite() {
    const pose = o => o.fmt.pose === 'lie' ? (o.fmt.kind === 'envelope' ? 1 : 0) : 1;
    suiteNarrow = camera.aspect < 0.9;
    const gap = 26, maxRow = suiteNarrow ? 320 : Infinity;
    const measure = o => { o.card.rotation.set(0, 0, 0); poseCard(o, pose(o), true); o.card.position.set(0, 0, 0); o.card.updateMatrixWorld(true); return new THREE.Box3().setFromObject(o.card).getSize(new THREE.Vector3()); };
    const chunk = list => { const rows = []; let cur = [], w = 0; for (const o of list) { const sz = measure(o); if (cur.length && w + gap + sz.x > maxRow) { rows.push(cur); cur = []; w = 0; } cur.push({ o, sz }); w += (cur.length > 1 ? gap : 0) + sz.x; } if (cur.length) rows.push(cur); return rows; };
    const rows = [...chunk(cards.filter(o => o.fmt.pose !== 'lie')), ...chunk(cards.filter(o => o.fmt.pose === 'lie'))];
    let z = 0, k = 0;
    for (const row of rows) {
      const depth = Math.max(...row.map(r => r.sz.z)), total = row.reduce((a, r) => a + r.sz.x, 0) + gap * (row.length - 1);
      let x = -total / 2;
      for (const { o, sz } of row) { o.ox = x + sz.x / 2; o.oz = z + depth / 2; x += sz.x + gap; o.spin = ((k++ * 7919) % 11 - 5) * 0.012; }
      z += depth + gap;
    }
    cards.forEach(o => { o.pt = pose(o); poseCard(o, o.pt); });
    const box = new THREE.Box3(); cards.forEach(o => box.expandByObject(o.card));
    suiteBox = box;
    const ext = Math.max(340, box.getSize(new THREE.Vector3()).length() * 0.75);
    shadowExtent(ext); controls.maxDistance = 3200;
    rebuildProps();
    frameCamera(lastView);
  }
  let suiteBox = null;
  // suite view: turn one piece (or all of them) over to see the other side
  const ray = new THREE.Raycaster();
  function flipAt(clientX, clientY) {
    if (!suite) return null;
    const r = renderer.domElement.getBoundingClientRect();
    ray.setFromCamera(new THREE.Vector2(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1), camera);
    const hit = ray.intersectObjects(cards.map(o => o.card), true)[0];
    if (!hit) return null;
    const o = cards.find(o => { let n = hit.object; while (n) { if (n === o.card) return true; n = n.parent; } return false; });
    if (!o) return null;
    o.flip = !o.flip; poseCard(o, o.pt); return cards.indexOf(o);
  }
  function flipAll() { if (!suite) return; const to = !cards.every(o => o.flip); cards.forEach(o => { o.flip = to; poseCard(o, o.pt); }); return to; }
  function flipOne(i) { const o = cards[i]; if (!suite || !o) return; o.flip = !o.flip; poseCard(o, o.pt); }

  function setThickness(mm) { thickness = mm; if (!suite && cards[0]) applyThickness(cards[0], mm); }
  function setStock(hex) { edgeMat.color.set(hex); }
  function refreshTextures() { if (texIn) { texIn.needsUpdate = true; texOut.needsUpdate = true; } }

  const ease = x => x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  const hingeAngle = (f, h, t) => {
    const maxDelay = Math.max(0, ...f.hinges.map(x => x.delay || 0));
    const local = Math.min(1, Math.max(0, (t - (h.delay || 0)) / (1 - maxDelay)));
    return h.closed + (h.open - h.closed) * ease(local);
  };

  function poseCard(o, t, noPlace) {
    o.t = t;
    const f = o.fmt, card = o.card;
    for (const { h, info, grp } of o.hingeData) {
      const a = hingeAngle(f, h, t) * D2R;
      grp.rotation.set(0, 0, 0);
      if (info.dir === 'v') grp.rotation.y = info.side === 'left' ? a : -a;
      else grp.rotation.x = info.side === 'above' ? a : -a;
    }
    const e = isStatic(f) ? 0 : ease(t);
    if (f.pose === 'lie') {
      card.rotation.set(-Math.PI / 2, Math.PI * (1 - e) + (o.flip ? Math.PI : 0), 0, 'XYZ');
      card.rotateOnWorldAxis(new THREE.Vector3(0, 1, 0), suite ? o.spin : -0.16);
    } else if (f.pose === 'tent') {
      const a = hingeAngle(f, f.hinges[0], t);
      card.rotation.set((180 - a) / 2 * D2R, 0, Math.PI, 'XYZ');
      card.rotateOnWorldAxis(new THREE.Vector3(0, 1, 0), (suite ? o.spin : -0.12) + (o.flip ? Math.PI : 0));
    } else { card.rotation.set(0, 0, 0); if (suite) card.rotateOnWorldAxis(new THREE.Vector3(0, 1, 0), o.spin - 0.25 + (o.flip ? Math.PI : 0)); }
    if (noPlace) return;
    card.position.set(0, 0, 0); card.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(card), c = suite ? box.getCenter(new THREE.Vector3()) : o.refCenter;
    const lift = f.pose === 'lie' && !isStatic(f) && !suite ? Math.sin(Math.PI * e) * 22 : 0;
    card.position.set(o.ox - c.x, -box.min.y + 0.05 + lift, o.oz - c.z);
    o.contact.position.set(o.ox, 0.06, o.oz);
    if (suite) { const sz = box.getSize(new THREE.Vector3()); o.contact.scale.set(Math.max(sz.x, 30) * 1.3, Math.max(sz.z, 24) * 1.5, 1); }
    o.contact.visible = !(f.pose === 'lie' && lift > 18);
  }
  function applyPose(t, noCenter) {
    tOpen = t;
    if (!fmt || !cards[0] || suite) return;
    poseCard(cards[0], t, noCenter);
  }

  let lastView = 'three-quarter';
  function frameCamera(view = 'three-quarter') {
    if (suite && suiteBox) {
      const c = suiteBox.getCenter(new THREE.Vector3()), sz = suiteBox.getSize(new THREE.Vector3());
      const v = new THREE.Vector3(...{ 'three-quarter': [0.42, 0.95, 1.35], front: [0, 0.55, 1.6], top: [0, 2.1, 0.25] }[view]).normalize();
      const target = new THREE.Vector3(c.x, Math.min(sz.y / 2, 40), c.z);
      // the table's bounding sphere has to fit inside the narrower of the two view angles
      const R = Math.max(60, Math.hypot(sz.x, sz.z) / 2 * 0.78), vHalf = camera.fov * Math.PI / 360, hHalf = Math.atan(Math.tan(vHalf) * camera.aspect);
      const dist = R / Math.sin(Math.min(vHalf, hHalf)) * 1.04;
      camera.position.copy(target).addScaledVector(v, dist);
      if (scene.fog) { scene.fog.near = Math.max(900, dist * 0.9); scene.fog.far = Math.max(2600, dist * 2.2); }
      controls.target.copy(target); controls.update();
      lastView = view;
      return;
    }
    if (!fmt) return;
    const g = geom(fmt), lie = fmt.pose === 'lie';
    const size = lie ? Math.max(g.W, g.H) : Math.max(g.H, g.W * 0.72);
    const k = (size / 150) * 1.05 * Math.max(1, 1.2 / camera.aspect);
    const target = new THREE.Vector3(0, lie ? 0 : (fmt.pose === 'tent' ? g.H * 0.22 : g.H * 0.42), 0);
    const views = lie
      ? { 'three-quarter': [100, 360, 320], front: [0, 300, 330], top: [0, 500, 30] }
      : { 'three-quarter': [200, 110, 470], front: [0, 80, 520], top: [0, 540, 150] };
    const p = views[view];
    camera.position.set(p[0] * k, p[1] * k + target.y, p[2] * k);
    controls.target.copy(target); controls.update();
  }

  function play(dur = 2400) {
    if (tOpen > 0.98) applyPose(0);
    anim = { from: tOpen, to: 1, t0: performance.now(), dur: dur * (1 - tOpen) };
  }
  function stop() { anim = null; }

  /* ---------- scenes & props ---------- */
  function clearProps() { for (const o of [...props.children]) { props.remove(o); o.traverse(m => m.geometry && m.geometry.dispose()); } }

  function prop(name, g) {
    const grp = new THREE.Group();
    const std = (color, rough = 0.6, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, ...extra });
    const add = (geo, mat, setup) => { const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; setup && setup(m); grp.add(m); return m; };
    const spread = Math.max(1, Math.max(g.W, g.H) / 170), lie = suite || fmt.pose === 'lie';
    const side = x => x * spread + Math.sign(x) * (lie ? g.W * 0.18 : 0);
    if (name === 'envelope') {
      const ew = 165, eh = 118;
      const liner = ART['painting-1'] ? new THREE.CanvasTexture(artNow('painting-1').canvas) : null;
      if (liner) liner.encoding = THREE.sRGBEncoding;
      // envelope front: paper tone with the folded V seams and soft flap shading
      const envTex = canvasTex(660, 472, (c, w, h) => {
        c.fillStyle = sceneKey === 'evening' ? '#efe2cb' : '#fbf6ec'; c.fillRect(0, 0, w, h);
        const sh = (pts, a) => { c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); c.fillStyle = `rgba(120,100,70,${a})`; c.fill(); };
        sh([[0, 0], [w * 0.5, h * 0.55], [0, h]], 0.035); sh([[w, 0], [w * 0.5, h * 0.55], [w, h]], 0.05); sh([[0, h], [w * 0.5, h * 0.48], [w, h]], 0.02);
        c.strokeStyle = 'rgba(110,90,60,.22)'; c.lineWidth = 1.4;
        c.beginPath(); c.moveTo(0, h); c.lineTo(w * 0.5, h * 0.48); c.lineTo(w, h); c.moveTo(0, 0); c.lineTo(w * 0.5, h * 0.55); c.lineTo(w, 0); c.stroke();
        noise(c, w, h, 8);
      });
      const envSide = std(0xf6efe2, 0.9), top = std(0xffffff, 0.92, { map: envTex, bumpMap: grainTex || null, bumpScale: 0.02 });
      add(new THREE.BoxGeometry(ew, 0.8, eh), [envSide, envSide, top, envSide, envSide, envSide], m => m.position.y = 0.4);
      const flap = new THREE.Shape([new THREE.Vector2(-ew / 2, 0), new THREE.Vector2(ew / 2, 0), new THREE.Vector2(0, eh * 0.62)]);
      const fg = new THREE.ShapeGeometry(flap), pos = fg.attributes.position, uv = fg.attributes.uv;
      for (let i = 0; i < pos.count; i++) uv.setXY(i, (pos.getX(i) + ew / 2) / ew, pos.getY(i) / (eh * 0.62));
      add(fg, std(0xffffff, 0.8, { map: liner, side: THREE.DoubleSide }), m => { m.rotation.x = -Math.PI / 2; m.position.set(0, 1.3, -eh / 2); });
      grp.position.set(side(-250), 0, -30); grp.rotation.y = 0.32;
    } else if (name === 'vase') {
      const pts = [[0, 0], [26, 0], [30, 8], [36, 40], [34, 70], [22, 96], [16, 112], [19, 124], [17, 126], [0, 126]].map(([x, y]) => new THREE.Vector2(x, y));
      add(new THREE.LatheGeometry(pts, 64), std(0xf7f2ea, 0.18, { envMapIntensity: 1 }));
      const band = std(PAL.cobalt, 0.25, { envMapIntensity: 1 });
      add(new THREE.TorusGeometry(35.6, 1.6, 8, 48), band, m => { m.rotation.x = Math.PI / 2; m.position.y = 46; });
      add(new THREE.TorusGeometry(33, 1.2, 8, 48), band, m => { m.rotation.x = Math.PI / 2; m.position.y = 30; });
      const stem = std(0x6f7a2c, 0.7), bloom = std(PAL.marigold, 0.65);
      for (let i = 0; i < 5; i++) {
        const a = i * 1.3, h = 70 + i * 12, tilt = 0.22;
        add(new THREE.CylinderGeometry(0.9, 1.1, h, 6), stem, m => { m.position.set(Math.cos(a) * 5, 120 + h / 2 - 10, Math.sin(a) * 5); m.rotation.z = Math.cos(a) * tilt; m.rotation.x = Math.sin(a) * tilt; });
        const tx = Math.cos(a) * 5 - Math.cos(a) * tilt * (h - 10), tz = Math.sin(a) * 5 + Math.sin(a) * tilt * (h - 10);
        for (let j = 0; j < 7; j++) add(new THREE.SphereGeometry(3.4, 10, 8), bloom, m => m.position.set(tx + (Math.random() - 0.5) * 16, 110 + h + (Math.random() - 0.3) * 14, tz + (Math.random() - 0.5) * 16));
      }
      grp.position.set(side(260), 0, -190);
    } else if (name === 'lemons') {
      // lemon: lathe profile with pointed ends and a dimpled peel
      const prof = [];
      for (let i = 0; i <= 28; i++) {
        const t = i / 28, y = (t - 0.5) * 2, r = Math.sqrt(Math.max(0, 1 - y * y)) * 21 * (1 - 0.18 * Math.pow(Math.abs(y), 6));
        prof.push(new THREE.Vector2(Math.max(r, i === 0 || i === 28 ? 0 : 1.6), y * 34 + (y > 0.92 ? 3 : y < -0.92 ? -3 : 0)));
      }
      const peel = canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#808080'; c.fillRect(0, 0, w, h); for (let i = 0; i < 1800; i++) { c.fillStyle = `rgba(0,0,0,${Math.random() * 0.25})`; c.beginPath(); c.arc(Math.random() * w, Math.random() * h, 0.6 + Math.random() * 1.6, 0, 7); c.fill(); } }, 3, false);
      const tone = canvasTex(256, 256, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#e9b82a'); g.addColorStop(0.5, '#f4cf3e'); g.addColorStop(1, '#dcae22'); c.fillStyle = g; c.fillRect(0, 0, w, h); noise(c, w, h, 16); });
      const mat = std(0xffffff, 0.42, { map: tone, bumpMap: peel, bumpScale: 0.35, envMapIntensity: 0.9 });
      const lemonGeo = new THREE.LatheGeometry(prof, 48);
      [[0, 0, 0.4], [44, 8, -0.7], [18, 46, 1.5]].forEach(([x, z, r]) => add(lemonGeo, mat, m => { m.rotation.z = Math.PI / 2; m.rotation.y = r; m.position.set(x, 20.5, z); }));
      const leafShape = new THREE.Shape(); leafShape.moveTo(0, 0); leafShape.quadraticCurveTo(14, 12, 0, 46); leafShape.quadraticCurveTo(-14, 12, 0, 0);
      const leafMat = std(0x5f6d2a, 0.55, { side: THREE.DoubleSide, envMapIntensity: 0.6 });
      [[-30, 18, -0.9], [-24, 30, -0.3]].forEach(([x, z, r]) => add(new THREE.ShapeGeometry(leafShape, 8), leafMat, m => { m.rotation.x = -Math.PI / 2 + 0.08; m.rotation.z = r; m.position.set(x, 1.2, z); }));
      grp.position.set(side(200), 0, 40);
    } else if (name === 'pencil') {
      add(new THREE.CylinderGeometry(3.6, 3.6, 170, 6), std(PAL.cobalt, 0.45), m => { m.rotation.z = Math.PI / 2; m.position.y = 3.6; });
      add(new THREE.ConeGeometry(3.6, 18, 6), std(0xe8c9a0, 0.7), m => { m.rotation.z = -Math.PI / 2; m.position.set(94, 3.6, 0); });
      grp.position.set(side(190), 0, 110); grp.rotation.y = -0.5;
    } else if (name === 'candle') {
      add(new THREE.CylinderGeometry(30, 34, 14, 40), std(0xf7f2ea, 0.2), m => m.position.y = 7);
      add(new THREE.CylinderGeometry(11, 11, 120, 32), std(0xfff3dc, 0.7), m => m.position.y = 74);
      add(new THREE.SphereGeometry(4, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffd28a, toneMapped: false }), m => { m.scale.set(1, 2.2, 1); m.position.y = 143; });
      grp.position.set(side(210), 0, -150);
      lights.candle.position.set(grp.position.x, 150, grp.position.z);
    } else if (name === 'glass') {
      const pts = [[0, 0], [30, 0], [30, 2], [4, 6], [3, 80], [44, 104], [46, 112], [0, 112]].map(([x, y]) => new THREE.Vector2(x, y));
      add(new THREE.LatheGeometry(pts, 48), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.05, transmission: 0.9, transparent: true, opacity: 0.35, envMapIntensity: 1.2 }), m => m.castShadow = false);
      grp.position.set(side(-190), 0, -170);
    }
    return grp;
  }

  function skyTexture(top, bottom) {
    return canvasTex(4, 256, (ctx, w, h) => {
      const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, top); g.addColorStop(1, bottom);
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    });
  }

  function setScene(key) {
    sceneKey = key;
    const sc = SCENES[key];
    if (scene.background && scene.background.dispose) scene.background.dispose();
    scene.background = skyTexture(sc.sky[0], sc.sky[1]);
    scene.fog = new THREE.Fog(sc.sky[1], 900, 2600);
    const surf = Surfaces.get(sc.surface, sc.base);
    for (const k of ['map', 'normalMap']) if (table.material[k]) table.material[k].dispose();
    const mk = (c, srgb) => { const t = new THREE.CanvasTexture(c); if (srgb) t.encoding = THREE.sRGBEncoding; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(surf.repeat, surf.repeat); t.anisotropy = renderer.capabilities.getMaxAnisotropy(); return t; };
    table.material.map = mk(surf.color, true); table.material.normalMap = mk(surf.normal, false);
    table.material.normalScale.set(0.8, 0.8);
    table.material.roughness = surf.rough; table.material.envMapIntensity = sc.env; table.material.needsUpdate = true;
    lights.hemi.color.set(sc.hemi[0]); lights.hemi.groundColor.set(sc.hemi[1]); lights.hemi.intensity = sc.hemi[2];
    lights.key.color.set(sc.key[0]); lights.key.intensity = sc.key[1];
    lights.fill.intensity = sc.fill; lights.rim.intensity = sc.candle ? 0.12 : 0.35;
    lights.candle.intensity = sc.candle ? 1.6 : 0;
    faceMats.forEach(m => m.envMapIntensity = sc.env * 0.5); edgeMat.envMapIntensity = sc.env * 0.5;
    if (suite) frameCamera();
    rebuildProps();
  }
  function rebuildProps() {
    clearProps();
    if (suite && suiteBox) {
      const sz = suiteBox.getSize(new THREE.Vector3()), c = suiteBox.getCenter(new THREE.Vector3());
      for (const p of SCENES[sceneKey].props.filter(p => p !== 'envelope' || !cards.some(o => o.fmt.kind === 'envelope'))) { const pr = prop(p, { W: sz.x * 0.9, H: sz.z }); pr.position.x += c.x; pr.position.z += c.z - sz.z * 0.15; props.add(pr); }
    } else if (fmt) for (const p of SCENES[sceneKey].props) props.add(prop(p, geom(fmt)));
  }
  function attach(el) {
    if (host === el) return;
    host = el; el.appendChild(renderer.domElement);
    ro.disconnect(); ro.observe(el); resize();
  }

  function setAutoRotate(on) { controls.autoRotate = on; }
  function setVisible(v) { visible = v; if (v) resize(); }

  function loop(now = 0) {
    requestAnimationFrame(loop);
    if (!visible) return;
    if (anim) {
      const p = Math.min(1, (now - anim.t0) / Math.max(1, anim.dur));
      applyPose(anim.from + (anim.to - anim.from) * p);
      Stage.onPose && Stage.onPose(tOpen);
      if (p >= 1) anim = null;
    }
    if (lights.candle.intensity > 0) lights.candle.intensity = 1.55 + Math.sin(now / 90) * 0.06 + Math.sin(now / 37) * 0.04;
    controls.update();
    renderer.render(scene, camera);
  }

  // Film the piece for a GIF or a still: it opens (folding pieces) while the camera swings a little.
  // Returns n canvases of w × h. The live view is put back exactly as it was.
  async function record({ n = 36, w = 480, h = 360, swing = 0.6, zoom = 0.86 } = {}) {
    if (!fmt || suite) return [];
    const keep = { anim, auto: controls.autoRotate, pos: camera.position.clone(), tgt: controls.target.clone(), t: tOpen, pr: renderer.getPixelRatio() };
    anim = null; controls.autoRotate = false;
    renderer.setPixelRatio(1); renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    frameCamera('three-quarter');
    const base = camera.position.clone().sub(controls.target).multiplyScalar(zoom), up = new THREE.Vector3(0, 1, 0), still = isStatic(fmt), out = [];
    const ease = x => x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
    try {
      for (let i = 0; i < n; i++) {
        const p = n === 1 ? 1 : i / (n - 1);
        applyPose(still ? 1 : ease(Math.min(1, p / 0.7)));
        const v = base.clone().applyAxisAngle(up, -swing / 2 + swing * ease(p));
        camera.position.copy(controls.target).add(v); camera.lookAt(controls.target);
        renderer.render(scene, camera);
        const c = document.createElement('canvas'); c.width = w; c.height = h;
        c.getContext('2d').drawImage(renderer.domElement, 0, 0, w, h);
        out.push(c);
        if (i % 3 === 2) await new Promise(r => setTimeout(r));
      }
    } finally {
      renderer.setPixelRatio(keep.pr); resize();
      camera.position.copy(keep.pos); controls.target.copy(keep.tgt); controls.autoRotate = keep.auto;
      applyPose(keep.t); anim = keep.anim; controls.update();
    }
    return out;
  }

  // A still "product photo" of the piece for the format booklet: its own setting, pose, angle and framing.
  // Everything is put back as it was, the live view's setting included.
  async function photo({ w = 900, h = 640, scene: sk = null, t = 1, yaw = 0.42, pitch = 0.5, fill = 0.62, dx = 0, dy = 0, withProps = true, extras = null, light = 1, around = 0 } = {}) {
    if (!fmt || suite || !cards[0]) return null;
    const keep = { anim, auto: controls.autoRotate, pos: camera.position.clone(), tgt: controls.target.clone(), t: tOpen, pr: renderer.getPixelRatio(), scene: sceneKey, exp: renderer.toneMappingExposure };
    anim = null; controls.autoRotate = false;
    let lit = null, styled = null;
    try {
      if (sk && sk !== sceneKey && SCENES[sk]) setScene(sk);
      props.visible = withProps;
      // a little more like a studio photo: a firmer key light and less flat fill, so folds and shadows read
      lit = { hemi: lights.hemi.intensity, key: lights.key.intensity, fill: lights.fill.intensity };
      lights.hemi.intensity *= 1 - 0.3 * light; lights.key.intensity *= 1 + 0.9 * light; lights.fill.intensity *= 1 - 0.3 * light;
      renderer.toneMappingExposure = keep.exp * (1 - 0.04 * light);
      renderer.setPixelRatio(1); renderer.setSize(w, h, false);
      camera.aspect = w / h; camera.updateProjectionMatrix();
      applyPose(t);
      const o = cards[0]; o.card.updateMatrixWorld(true);
      const pb = new THREE.Box3().setFromObject(o.card);
      // styled props laid close round the piece, the way a photographer would, instead of the scene's own
      if (extras && extras.length) {
        props.visible = false; styled = new THREE.Group(); scene.add(styled);
        const g = geom(fmt), gap = Math.max(6, Math.min(14, (pb.max.x - pb.min.x) * 0.06)), at = { left: [pb.min.x - gap, pb.min.z + (pb.max.z - pb.min.z) * 0.3, 0.38], right: [pb.max.x + gap, pb.min.z + (pb.max.z - pb.min.z) * 0.2, -0.3], back: [(pb.min.x + pb.max.x) / 2 + 40, pb.min.z - 30, 0.1], front: [pb.max.x - 10, pb.max.z + 22, -0.5] };
        for (const [name, where] of extras) {
          const pr = prop(name, g), bb = new THREE.Box3().setFromObject(pr), sz = bb.getSize(new THREE.Vector3()), [x, z, rot] = at[where] || at.left;
          pr.position.set(0, 0, 0); pr.rotation.set(0, rot, 0); pr.updateMatrixWorld(true);
          const b2 = new THREE.Box3().setFromObject(pr), c2 = b2.getCenter(new THREE.Vector3()), s2 = b2.getSize(new THREE.Vector3());
          const ox = where === 'left' ? x - s2.x / 2 : where === 'right' ? x + s2.x / 2 : x, oz = where === 'back' ? z - s2.z / 2 : where === 'front' ? z + s2.z / 2 : z;
          pr.position.set(ox - c2.x, 0, oz - c2.z); styled.add(pr); void sz;
        }
      }
      const box = new THREE.Box3().setFromObject(o.card);
      // around > 0 frames the piece with that much room on each side, so styled props crop at the edges like a
      // stylist's shot and the piece stays the subject; around = 0 fits everything in
      if (around > 0) { const s = box.getSize(new THREE.Vector3()); box.expandByVector(new THREE.Vector3(s.x * around, 0, s.z * around)); }
      else if (styled) box.expandByObject(styled);
      const c = box.getCenter(new THREE.Vector3()), r = box.getSize(new THREE.Vector3()).length() / 2;
      const vHalf = camera.fov * Math.PI / 360, hHalf = Math.atan(Math.tan(vHalf) * camera.aspect);
      const dist = r / Math.sin(Math.min(vHalf, hHalf)) / Math.max(0.2, fill);
      const v = new THREE.Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
      const right = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), v).normalize();
      const tgt = c.clone().addScaledVector(right, -dx * r).add(new THREE.Vector3(0, -dy * r, 0));
      // fit the corners of what is in the picture, not a sphere round it, so flat lays fill the frame too
      const corners = []; for (const X of [box.min.x, box.max.x]) for (const Y of [box.min.y, box.max.y]) for (const Z of [box.min.z, box.max.z]) corners.push(new THREE.Vector3(X, Y, Z));
      let d = dist;
      for (let k = 0; k < 4; k++) {
        camera.position.copy(tgt).addScaledVector(v, d); camera.lookAt(tgt); camera.updateMatrixWorld(true);
        const m = Math.max(...corners.map(p => { const q = p.clone().project(camera); return Math.max(Math.abs(q.x), Math.abs(q.y)); }));
        d *= Math.min(1.6, Math.max(0.5, m / Math.max(0.2, fill)));
      }
      camera.position.copy(tgt).addScaledVector(v, d); camera.lookAt(tgt);
      if (scene.fog) { scene.fog.near = Math.max(900, camera.position.distanceTo(tgt) * 1.4); scene.fog.far = Math.max(2600, camera.position.distanceTo(tgt) * 3); }
      renderer.render(scene, camera);
      const out = document.createElement('canvas'); out.width = w; out.height = h;
      out.getContext('2d').drawImage(renderer.domElement, 0, 0, w, h);
      return out;
    } finally {
      if (styled) { scene.remove(styled); styled.traverse(m => m.geometry && m.geometry.dispose()); }
      if (lit) { lights.hemi.intensity = lit.hemi; lights.key.intensity = lit.key; lights.fill.intensity = lit.fill; }
      renderer.toneMappingExposure = keep.exp; props.visible = true;
      if (sceneKey !== keep.scene) setScene(keep.scene);
      renderer.setPixelRatio(keep.pr); resize();
      camera.position.copy(keep.pos); controls.target.copy(keep.tgt); controls.autoRotate = keep.auto;
      applyPose(keep.t); anim = keep.anim; controls.update();
    }
  }

  function snapshot() { if (fmt || suite) renderer.render(scene, camera); return renderer.domElement.toDataURL('image/jpeg', 0.85); }

  const api = { init, build, buildSuite, flipAt, flipAll, flipOne, attach, applyPose, play, stop, setScene, setThickness, setStock, refreshTextures, frameCamera, setAutoRotate, setVisible, snapshot, record, photo };
  // before 3D has started (or when it never can), every call quietly does nothing
  const out = { SCENES, isStatic, onPose: null, get t() { return tOpen; }, get suite() { return suite; }, get ready() { return started; } };
  for (const [k, fn] of Object.entries(api)) out[k] = k === 'init' ? fn : (...a) => started ? fn(...a) : (k === 'record' ? Promise.resolve([]) : undefined);
  return out;
  })();
}

/* stand-in used when three.js could not load: same calls, no 3D */
function stand_in() {
  const noop = () => { }, out = { SCENES: STAGE_SCENES, isStatic: f => !!(f && f.oneSided && !(f.hinges || []).length), onPose: null, t: 1, suite: null, ready: false };
  for (const k of ['init', 'build', 'buildSuite', 'flipAt', 'flipAll', 'flipOne', 'attach', 'applyPose', 'play', 'stop', 'setScene', 'setThickness', 'setStock', 'refreshTextures', 'frameCamera', 'setAutoRotate', 'setVisible', 'snapshot', 'photo']) out[k] = noop;
  out.record = () => Promise.resolve([]);
  return out;
}
