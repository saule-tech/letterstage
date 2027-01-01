/* Letterstage class: The European Menu (draft, Dec 2026).
   Three moments: 1 Discover (#class)  2 Learn (#step-1 … #step-6)  3 Make your menu (#make, with printing).
   Each lesson shows the real menu card with the part it teaches picked out, never a drawing.
   Progress and the menu stay in this browser. */
(() => {
  'use strict';
  const M = window.EUMenu;
  const $ = id => document.getElementById(id);
  const track = (n, d) => { try { window.umami && window.umami.track(n, d); } catch (e) { } };
  const KEY = 'ls-class-eumenu';
  const ART_SCREEN = 'art/lemon.webp', ART_PRINT = 'art/lemon.png';
  let C, MEDIA = {};

  /* ---------- saved state ---------- */
  let st;
  function load() {
    let s = null;
    try { s = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { }
    if (!s || typeof s !== 'object') s = {};
    return {
      v: 1,
      checks: s.checks && typeof s.checks === 'object' ? s.checks : {},
      menu: M.fixMenu(s.menu),
      page: s.page === 'A4' || s.page === 'US_Letter' ? s.page : (/^en-(US|CA)|^es-(MX|US)|^fr-CA/.test(navigator.language || '') ? 'US_Letter' : 'A4'),
      copies: Number.isInteger(s.copies) && s.copies >= 1 && s.copies <= 40 ? s.copies : 6,
    };
  }
  let saveT = 0;
  const flush = () => { clearTimeout(saveT); try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { } };
  const save = () => { clearTimeout(saveT); saveT = setTimeout(flush, 150); };
  window.addEventListener('pagehide', flush);

  /* ---------- measuring with the real fonts ---------- */
  const cv = document.createElement('canvas').getContext('2d');
  function measure(text, font, pt) {
    const f = M.FONTS[font];
    cv.font = `${f.style || 'normal'} ${f.weight || 400} ${pt * M.PT * 10}px ${f.css}, Georgia, serif`;
    return cv.measureText(text).width / 10;
  }
  let fontsP = null;
  const fontsReady = () => fontsP || (fontsP = Promise.all(Object.values(M.FONTS).map(f => document.fonts.load(`${f.style || 'normal'} ${f.weight || 400} 20px ${f.css}`))).catch(() => { }));

  /* ---------- drawing ---------- */
  const el = (tag, attrs = {}, kids = []) => {
    const n = document.createElement(tag);
    for (const k in attrs) { if (k === 'text') n.textContent = attrs[k]; else if (k.startsWith('on')) n[k] = attrs[k]; else if (attrs[k] != null && attrs[k] !== false) n.setAttribute(k, attrs[k] === true ? '' : attrs[k]); }
    [].concat(kids).forEach(c => c != null && n.append(c));
    return n;
  };
  // the card, with an optional highlight of what a lesson teaches
  const TINT = { course: '#DCE7F7', dish: '#FCEDB8', detail: '#F5D9DC', foot: '#DDE9D7' };
  function cardSVG(menu, focus, label) {
    const L = M.layoutMenu(menu, measure);
    const svg = M.el('svg', { viewBox: `0 0 ${M.CARD.W} ${M.CARD.H}`, role: 'img', 'aria-label': label, xmlns: M.NS });
    const under = M.el('g', {}, svg), card = M.el('g', {}, svg), over = M.el('g', {}, svg);
    M.drawCard(card, L, menu.art === 'lemon' ? ART_SCREEN : null);
    svg.insertBefore(M.el('rect', { x: 0, y: 0, width: M.CARD.W, height: M.CARD.H, fill: '#FFFFFF' }), under);
    card.firstChild.remove(); // the white paper sits under the highlights
    const box = (it, fill) => {
      const asc = it.pt * M.PT * 0.78, h = it.pt * M.PT * 1.08;
      M.el('rect', { x: it.x - it.w / 2 - 1.2, y: it.y - asc - 0.4, width: it.w + 2.4, height: h + 0.8, rx: 1, fill }, under);
    };
    const texts = L.items.filter(i => i.type === 'text');
    const sans = { 'font-family': 'Inter, system-ui, sans-serif', 'font-weight': 600 };
    if (focus === 'course') texts.filter(i => i.role === 'course').forEach(i => box(i, TINT.course));
    if (focus === 'dish') texts.filter(i => i.role === 'dish' || i.role === 'detail').forEach(i => box(i, i.role === 'dish' ? TINT.dish : TINT.detail));
    if (focus === 'levels') texts.filter(i => TINT[i.role]).forEach(i => box(i, TINT[i.role]));
    if (focus === 'foot') texts.filter(i => !i.role && i.y > L.footTop).forEach(i => box(i, TINT.foot));
    if (focus === 'order') L.spans.forEach((sp, n) => {
      M.el('rect', { x: 9, y: sp.top - 1, width: M.CARD.W - 18, height: sp.bottom - sp.top + 1.4, rx: 1.6, fill: 'none', stroke: '#153A99', 'stroke-width': 0.3, 'stroke-dasharray': '1 1' }, over);
      const t = M.el('text', Object.assign({ x: 5.2, y: (sp.top + sp.bottom) / 2 + 1.3, 'text-anchor': 'middle', 'font-size': 3.6, fill: '#153A99' }, sans), over); t.textContent = n + 1;
    });
    if (focus === 'space') {
      const side = M.CARD.side;
      [[0, side], [M.CARD.W - side, side]].forEach(([x, w]) => M.el('rect', { x, y: 0, width: w, height: M.CARD.H, fill: TINT.course, opacity: 0.75 }, under));
      L.spans.forEach((sp, i) => { const nx = L.spans[i + 1]; if (nx) M.el('rect', { x: side, y: sp.bottom, width: M.CARD.W - 2 * side, height: nx.top - sp.bottom, fill: TINT.foot, opacity: 0.9 }, under); });
      const t = M.el('text', Object.assign({ x: side / 2, y: M.CARD.H / 2, 'text-anchor': 'middle', 'font-size': 2.6, fill: '#153A99', transform: `rotate(-90 ${side / 2} ${M.CARD.H / 2})` }, sans), over); t.textContent = '12 mm';
    }
    return { svg, L };
  }

  /* ---------- routing ---------- */
  const views = ['loading', 'oops', 'class', 'step', 'make'];
  function show(v) { views.forEach(x => $('v-' + x).classList.toggle('on', x === v)); }
  function dock(btns) {
    const d = $('dock'); d.innerHTML = '';
    if (!btns || !btns.length) { d.hidden = true; return; }
    d.hidden = false; d.className = 'dock' + (btns.length === 2 ? ' two' : '');
    btns.forEach(b => d.append(b));
  }
  function route() {
    const h = location.hash.slice(1);
    const m = /^step-(\d)$/.exec(h);
    if (m && +m[1] >= 1 && +m[1] <= C.steps.length) renderStep(+m[1]);
    else if (h === 'make') renderMake();
    else renderClass();
    window.scrollTo(0, 0);
    const h1 = document.querySelector('.view.on h1, .view.on h2');
    if (h1 && document.activeElement && document.activeElement !== document.body) { h1.setAttribute('tabindex', '-1'); h1.focus({ preventScroll: true }); }
  }

  /* ---------- 1 discover ---------- */
  function renderClass() {
    const v = $('v-class'); v.innerHTML = '';
    const doneCount = C.steps.filter((_, i) => st.checks[i + 1]).length;
    const start = doneCount && doneCount < C.steps.length ? C.steps.findIndex((_, i) => !st.checks[i + 1]) + 1 : 1;
    v.append(el('div', { class: 'wrap' }, [
      el('div', { class: 'hero' }, [
        el('figure', {}, [el('img', { src: 'art/cover.webp', srcset: 'art/cover-720.webp 720w, art/cover.webp 1200w', sizes: '(max-width: 900px) 92vw, 600px', width: 1200, height: 800, alt: 'A painting of a gingham menu card and a cobalt arched menu, each with four courses, beside a thank-you card, a lemon invitation and a lemon sprig' })]),
        el('div', {}, [
          el('p', { class: 'label', text: C.category }),
          el('h1', { id: 'c-title', text: C.title }),
          el('p', { class: 'dek', text: C.dek }),
          el('p', { class: 'meta', text: `${C.time}. ${C.makes}.` }),
          el('div', { class: 'row' }, [
            el('a', { class: 'go', href: '#step-' + start, text: doneCount ? (doneCount === C.steps.length ? 'Go over the lessons' : 'Carry on') : 'Start the class' }),
            el('a', { class: 'link', href: '#make', text: 'Go straight to making a menu' }),
          ]),
        ]),
      ]),
      el('div', { class: 'cols' }, [
        el('div', {}, [el('h2', { text: 'What you need' }), el('ul', { class: 'need' }, C.need.map(n => el('li', {}, [el('b', { text: n.item }), el('span', { text: n.note })])))]),
        el('div', {}, [el('h2', { text: 'The six lessons' }), el('ol', { class: 'steps-list' }, C.steps.map((s, i) => el('li', { class: st.checks[i + 1] ? 'done' : null }, [el('div', {}, [el('a', { href: '#step-' + (i + 1), text: s.title }), el('p', { text: s.short })])])))]),
      ]),
    ]));
    show('class');
    dock([el('a', { class: 'go', href: '#step-' + start, text: doneCount ? 'Carry on' : 'Start the class' })]);
    document.title = `${C.title} · A Letterstage class`;
  }

  /* ---------- 2 learn ---------- */
  const CAPTION = { course: 'Picked out: the course names.', order: 'The courses, numbered in serving order.', dish: 'Picked out: each dish, and its smaller second line.', levels: 'Blue: course names. Yellow: dishes. Pink: details.', space: 'Blue: the side margins. Green: the space between courses.', foot: 'Picked out: the date at the bottom.' };
  // Step video and voice-over (data/media.json). A step without files shows its menu card and no Listen button.
  let playing = null;
  const stopNarration = () => { if (playing) { playing.pause(); playing.currentTime = 0; playing = null; } };
  addEventListener('hashchange', stopNarration);
  function stepMedia(n) { const m = MEDIA.steps && MEDIA.steps[n]; return m || {}; }
  function clipFrame(n, card, label) {
    const clip = stepMedia(n).clip;
    if (!clip || !clip.src) return { frame: el('div', { class: 'board' }, [card]), vid: null, toggle: null };
    const frame = el('div', { class: 'board has-clip' });
    const vid = el('video', { src: clip.src, poster: clip.poster || null, muted: true, loop: true, playsinline: true, autoplay: true, preload: 'metadata', 'aria-label': clip.alt || label });
    vid.muted = true;
    const showCard = () => { vid.pause(); frame.classList.remove('has-clip'); frame.replaceChildren(card); };
    vid.addEventListener('error', () => { showCard(); toggle.remove(); });
    frame.append(vid);
    const bClip = el('button', { type: 'button', 'aria-pressed': 'true', text: 'Video' }), bCard = el('button', { type: 'button', 'aria-pressed': 'false', text: 'Menu card' });
    bClip.onclick = () => { if (frame.firstChild !== vid) { frame.classList.add('has-clip'); frame.replaceChildren(vid); vid.play().catch(() => { }); } bClip.setAttribute('aria-pressed', 'true'); bCard.setAttribute('aria-pressed', 'false'); };
    bCard.onclick = () => { showCard(); bCard.setAttribute('aria-pressed', 'true'); bClip.setAttribute('aria-pressed', 'false'); };
    const toggle = el('div', { class: 'seg mini', role: 'group', 'aria-label': 'Show' }, [bClip, bCard]);
    return { frame, vid, toggle };
  }
  function listenBtn(n, vid) {
    const nar = stepMedia(n).narration;
    if (!nar || !nar.src) return null;
    const who = MEDIA.voice || 'the narrator', secs = Math.max(1, Math.round(nar.seconds || 0));
    const audio = el('audio', { src: nar.src, preload: 'none' });
    const label = el('span', { text: 'Listen' });
    const btn = el('button', { type: 'button', class: 'listen', 'aria-pressed': 'false', 'aria-label': `Listen to this lesson, read by ${who}${nar.seconds ? `, ${secs} seconds` : ''}` }, [el('i', { class: 'ico' }), label, nar.seconds ? el('small', { text: `${secs} s` }) : null]);
    const set = on => { btn.setAttribute('aria-pressed', String(on)); btn.classList.toggle('on', on); label.textContent = on ? 'Stop' : 'Listen'; };
    btn.onclick = () => {
      if (!audio.paused) { audio.pause(); audio.currentTime = 0; set(false); playing = null; return; }
      stopNarration();
      if (vid && vid.isConnected) { vid.currentTime = 0; vid.play().catch(() => { }); }
      audio.currentTime = 0; playing = audio; set(true);
      audio.play().catch(() => set(false));
      track('class_listen', { cls: C.id, step: n });
    };
    audio.addEventListener('ended', () => { set(false); playing = null; });
    const wrap = el('div', { class: 'narr' }, [btn, audio, el('details', {}, [el('summary', { text: `What ${who} says` }), el('p', { text: nar.script })])]);
    audio.addEventListener('error', () => wrap.remove());
    return wrap;
  }
  async function renderStep(n) {
    await fontsReady();
    const s = C.steps[n - 1], v = $('v-step'); v.innerHTML = '';
    const sample = M.fixMenu(Object.assign({}, M.SAMPLES.fr, { art: 'lemon' }));
    const { svg } = cardSVG(sample, s.focus, `A French menu card, ${CAPTION[s.focus]}`);
    const media = clipFrame(n, svg, `Hands showing: ${s.title}`);
    const chk = el('input', { type: 'checkbox', checked: !!st.checks[n] });
    chk.onchange = () => { st.checks[n] = chk.checked; save(); track('class_check', { cls: C.id, step: n, on: chk.checked }); };
    const last = n === C.steps.length;
    const prev = el('a', { class: 'ghost', href: n > 1 ? '#step-' + (n - 1) : '#class', text: 'Back' });
    const next = el('a', { class: 'go', href: last ? '#make' : '#step-' + (n + 1), text: last ? 'Make your menu' : 'Next lesson' });
    v.append(
      el('div', { class: 'progress', role: 'progressbar', 'aria-label': 'Class progress', 'aria-valuemin': 0, 'aria-valuemax': C.steps.length, 'aria-valuenow': n }, [el('i', { style: `width:${n / C.steps.length * 100}%` })]),
      el('div', { class: 'wrap' }, [
        el('div', { class: 'crumb' }, [el('a', { href: '#class', text: '‹ ' + C.title }), el('span', { text: `Lesson ${n} of ${C.steps.length}` })]),
        el('div', { class: 'lesson' }, [
          el('figure', { style: 'margin:0' }, [media.frame, media.toggle, el('figcaption', { class: 'cap', text: media.vid ? `Video: ${s.title.toLowerCase()}. ${CAPTION[s.focus]}` : CAPTION[s.focus] })]),
          el('div', {}, [
            el('h2', { text: s.title }),
            listenBtn(n, media.vid),
            el('div', { class: 'do' }, s.do.map(p => el('p', { text: p }))),
            el('div', { class: 'tip' }, [el('b', { text: 'A tip' }), s.tip]),
            el('label', { class: 'check' }, [chk, el('span', { text: s.check })]),
            el('div', { class: 'nav' }, [prev.cloneNode(true), next.cloneNode(true)]),
          ]),
        ]),
      ]));
    show('step');
    dock([prev, next]);
    document.title = `${s.title} · ${C.title}`;
    track('class_step', { cls: C.id, step: n });
  }

  /* ---------- 3 make your menu ---------- */
  let stageBox, fitLine;
  function redraw() {
    if (!stageBox) return;
    const m = st.menu;
    const { svg, L } = cardSVG(m, null, `Your menu: ${[m.title, m.occasion].filter(Boolean).join(', ') || 'untitled'}`);
    stageBox.replaceChildren(svg);
    fitLine.className = 'fit' + (L.fits ? '' : ' bad');
    fitLine.textContent = L.fits ? (L.scale < 1 ? `Everything fits, with the type set a little smaller (${Math.round(L.scale * 100)}%).` : 'Everything fits on one card.') : 'This is more than one card holds. Shorten a line or take a course off.';
    return L;
  }
  const input = (id, label, val, max, on, cls) => {
    const i = el('input', { type: 'text', id, value: val, maxlength: max, autocomplete: 'off', class: cls || null });
    i.oninput = () => { on(i.value); save(); redraw(); };
    return el('div', { class: 'field' }, [el('label', { for: id, text: label }), i]);
  };
  function pills(label, opts, cur, on, clsFn) {
    const wrap = el('div', { class: 'pills', role: 'group', 'aria-label': label });
    const btns = opts.map(([k, name, extra]) => {
      const b = el('button', { type: 'button', 'aria-pressed': String(k === cur), class: clsFn ? clsFn(k) : null }, extra ? [extra, name] : [name]);
      b.onclick = () => { btns.forEach(x => x.setAttribute('aria-pressed', String(x === b))); on(k); save(); redraw(); };
      return b;
    });
    btns.forEach(b => wrap.append(b));
    return el('div', {}, [el('span', { class: 'flabel', text: label }), wrap]);
  }
  function seg(label, opts, cur, on) {
    const wrap = el('div', { class: 'seg', role: 'group', 'aria-label': label });
    const btns = opts.map(([k, name]) => {
      const b = el('button', { type: 'button', 'aria-pressed': String(k === cur), text: name, lang: k.length === 2 ? k : null });
      b.onclick = () => { btns.forEach(x => x.setAttribute('aria-pressed', String(x === b))); on(k); };
      return b;
    });
    btns.forEach(b => wrap.append(b));
    return el('div', {}, [el('span', { class: 'flabel', text: label }), wrap]);
  }
  async function renderMake() {
    await fontsReady();
    const v = $('v-make'); v.innerHTML = '';
    stageBox = el('div', { class: 'board' }); fitLine = el('p', { class: 'fit', 'aria-live': 'polite' });
    const panel = el('div', { class: 'panel' });
    const build = () => {
      const m = st.menu;
      panel.replaceChildren();
      panel.append(
        seg('Course names in', [['fr', 'Français'], ['it', 'Italiano'], ['en', 'English']], m.lang, k => { st.menu = M.switchLang(st.menu, k); save(); build(); redraw(); track('class_lang', { cls: C.id, lang: k }); }),
        el('div', { class: 'pair' }, [
          input('f-title', 'Title', m.title, 30, x => { st.menu.title = M.clean(x, 30); }),
          input('f-occ', 'Under the title', m.occasion, 60, x => { st.menu.occasion = M.clean(x, 60); }),
        ]),
        pills('Title lettering', Object.entries(M.TITLES).map(([k, t]) => [k, t.name]), m.titleStyle, k => { st.menu.titleStyle = k; }, k => 't-' + k),
      );
      const list = el('div', { class: 'courses' });
      m.courses.forEach((c, i) => {
        const rm = el('button', { type: 'button', text: 'Remove', 'aria-label': `Remove course ${i + 1}` });
        rm.onclick = () => { st.menu.courses.splice(i, 1); if (!st.menu.courses.length) st.menu.courses.push({ course: M.nextCourse(st.menu), dish: '', detail: '' }); save(); build(); redraw(); };
        const f = (k, ph, max, cls, lbl) => { const x = el('input', { type: 'text', value: c[k], maxlength: max, placeholder: ph, class: cls, 'aria-label': `Course ${i + 1}: ${lbl}`, autocomplete: 'off' }); x.oninput = () => { st.menu.courses[i][k] = M.clean(x.value, max); save(); redraw(); }; return x; };
        list.append(el('div', { class: 'course' }, [
          el('div', { class: 'head' }, [el('span', { text: `Course ${i + 1}` }), m.courses.length > 1 ? rm : null]),
          f('course', 'Course name', 30, 'c-course', 'course name'),
          f('dish', 'The dish', 60, 'c-dish', 'dish'),
          f('detail', 'What comes with it (optional)', 80, 'c-detail', 'what comes with it'),
        ]));
      });
      const add = el('button', { type: 'button', class: 'add', text: m.courses.length >= M.MAX_COURSES ? `${M.MAX_COURSES} courses is the most a card holds` : 'Add a course', disabled: m.courses.length >= M.MAX_COURSES });
      add.onclick = () => { const at = M.addCourse(st.menu); save(); build(); redraw(); const ins = panel.querySelectorAll('.c-dish'); if (ins[at]) ins[at].focus(); };
      panel.append(el('div', {}, [el('h3', { text: 'Courses' }), list]), add,
        el('div', { class: 'pair' }, [
          input('f-wine', 'Wine (optional)', m.wine, 70, x => { st.menu.wine = M.clean(x, 70); }, 'c-detail'),
          input('f-date', 'Place and date', m.date, 60, x => { st.menu.date = M.clean(x, 60); }),
        ]),
        pills('Painting at the top', [['lemon', 'Lemon sprig'], ['none', 'None']], m.art, k => { st.menu.art = k; }),
        pills('Ink', Object.entries(M.INKS).map(([k, t]) => [k, t.name, el('span', { class: 'dotc', style: `background:${t.hex}` })]), m.ink, k => { st.menu.ink = k; }),
        printPanel(),
        el('p', { class: 'studio' }, ['Want to add more pieces, like place cards? ', el('a', { href: studioLink(), text: 'Open a menu and place card in the studio' }), '. The studio starts with its own wording, so copy your dishes across.']),
        el('div', { class: 'row' }, [el('button', { type: 'button', class: 'link', text: 'Start again from the sample', onclick: () => { st.menu = M.fixMenu(Object.assign({}, M.SAMPLES[st.menu.lang], { titleStyle: st.menu.titleStyle, ink: st.menu.ink, art: st.menu.art })); save(); build(); redraw(); } })]),
      );
    };
    build();
    v.append(el('div', { class: 'wrap' }, [
      el('div', { class: 'crumb' }, [el('a', { href: '#class', text: '‹ ' + C.title }), el('span', { text: 'Make your menu' })]),
      el('h1', { id: 'm-title', text: 'Make your menu' }),
      el('div', { class: 'work' }, [el('div', { class: 'stage' }, [stageBox, fitLine]), panel]),
    ]));
    redraw();
    show('make');
    const dl = el('button', { type: 'button', class: 'go', text: 'Download the PDF', onclick: () => { if (statusEl) statusEl.scrollIntoView({ block: 'center' }); makePdf(); } });
    dock([dl]);
    document.title = `Make your menu · ${C.title}`;
  }
  const studioLink = () => '../../?make=menu,placecard&name=' + encodeURIComponent(M.clean([st.menu.title, st.menu.occasion].filter(Boolean).join(' '), 50) || 'Menu');

  let statusEl;
  function printPanel() {
    const qn = el('input', { type: 'text', inputmode: 'numeric', value: st.copies, 'aria-label': 'How many menus' });
    const set = n => { st.copies = Math.max(1, Math.min(40, n)); qn.value = st.copies; note.textContent = sheetsText(); save(); };
    qn.onchange = () => set(parseInt(qn.value, 10) || 1);
    const note = el('span', { class: 'cap', text: sheetsText() });
    statusEl = el('p', { class: 'status', role: 'status' });
    return el('div', { class: 'print' }, [
      el('h3', { text: 'Print' }),
      el('div', { class: 'row' }, [
        el('span', { class: 'flabel', style: 'margin:0', text: 'Menus' }),
        el('div', { class: 'qty' }, [el('button', { type: 'button', text: '−', 'aria-label': 'One fewer', onclick: () => set(st.copies - 1) }), qn, el('button', { type: 'button', text: '+', 'aria-label': 'One more', onclick: () => set(st.copies + 1) })]),
        note,
      ]),
      seg('Paper', [['A4', 'A4'], ['US_Letter', 'US Letter']], st.page, k => { st.page = k; save(); }),
      el('button', { type: 'button', class: 'go', text: 'Download the PDF', onclick: () => makePdf() }),
      statusEl,
      el('p', { class: 'cap', style: 'margin:0', text: 'Two menus print on each sheet. Print at 100% (Actual size) on card, then cut on the crop marks.' }),
    ]);
  }
  const sheetsText = () => { const n = M.sheets(st.copies); return `${n} sheet${n === 1 ? '' : 's'}`; };

  const b64 = buf => { let s = ''; const b = new Uint8Array(buf); for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000)); return btoa(s); };
  let fontData = null, artData = null;
  const getFonts = () => fontData || (fontData = Promise.all(Object.values(M.FONTS).map(f => fetch(M.FONT_DIR + f.file).then(r => { if (!r.ok) throw new Error(f.file); return r.arrayBuffer(); }).then(b => [f.file, b64(b)]))).then(Object.fromEntries).catch(e => { fontData = null; throw e; }));
  const getArt = () => artData || (artData = fetch(ART_PRINT).then(r => { if (!r.ok) throw new Error('art'); return r.arrayBuffer(); }).then(b => 'data:image/png;base64,' + b64(b)).catch(e => { artData = null; throw e; }));
  let busy = false;
  async function makePdf() {
    if (busy) return;
    const say = (t, bad) => { if (statusEl) { statusEl.textContent = t; statusEl.className = 'status' + (bad ? ' bad' : ''); } };
    if (window.LSInApp?.is()) { LSInApp.sheet('file'); return; } // Instagram's or Facebook's browser can't save files (js/inapp.js)
    const L = redraw();
    if (!L.fits) { say('This menu is more than one card holds. Shorten a line or take a course off, then try again.', true); return; }
    busy = true; say('Making your PDF…');
    try {
      const [, fonts, art] = await Promise.all([window.loadJsPDF(), getFonts(), st.menu.art === 'lemon' ? getArt() : null]);
      let doc;
      try { doc = M.buildPdf(window.jspdf.jsPDF, L, { page: st.page, copies: st.copies, fonts, art }); }
      catch (e) { if (e.glyphs) { say(`These characters can't be printed in the menu's lettering: ${e.glyphs.join(' ')}. Change them and try again.`, true); return; } throw e; }
      const name = (M.clean(st.menu.occasion || st.menu.title, 40).replace(/[^\p{L}\p{N} -]/gu, '').trim().replace(/\s+/g, '-') || 'menu') + (st.page === 'A4' ? '-A4' : '-Letter') + '.pdf';
      doc.save(name);
      say(`Your PDF is ready: ${st.copies} menu${st.copies === 1 ? '' : 's'} on ${sheetsText()}.`);
      track('class_pdf', { cls: C.id, page: st.page, copies: st.copies, lang: st.menu.lang });
    } catch (e) {
      console.warn(e);
      say('The PDF couldn\'t be made. Check your connection and try again.', true);
    } finally { busy = false; }
  }

  /* ---------- start ---------- */
  async function start() {
    show('loading');
    try {
      const r = await fetch('data/class.json', { cache: 'no-cache' });
      if (!r.ok) throw new Error('class');
      C = await r.json();
      try { const m = await fetch('data/media.json', { cache: 'no-cache' }); MEDIA = m.ok ? await m.json() : {}; } catch (e) { MEDIA = {}; }
      st = load();
      window.addEventListener('hashchange', route);
      route();
    } catch (e) { console.warn(e); show('oops'); }
  }
  $('retry').onclick = start;
  start();
})();
