/* Paper shop (Dec 29): finished cards to print at home, for people who want a finished card rather than an editor.
   Pick a card, type only the essentials it needs (or nothing), download the print file. "Edit this design" opens the
   same card in the studio for people who want to change it.
   Pictures: only Jana's own paintings (assets/shop) and looks whose every picture is hand-painted. No code-drawn
   drawings (art.js, quirky.js, holiday SVGs) and no pictures of unknown origin. Free to print unless js/site-config.js
   puts a card on sale (Dec 31: buying lives in js/shop-buy.js; with nothing on sale every card stays free).
   Route: letterstage.com/#shop (and /shop/ redirects there); one card: #shop/<card id>. */
const Shop = (() => {
  // Jana's paintings as card art, drawn at full size for print (1536 px across ≈ 290 dpi on a 5 × 7 in card)
  const PAINTINGS = {
    'jana-thank-you': { src: 'assets/shop/thank-you.webp', w: 1536, h: 1024, label: 'Thank you (Jana’s painting)' },
    'jana-new-years-eve': { src: 'assets/shop/new-years-eve.webp', w: 1536, h: 1024, label: 'New Year’s Eve at home (Jana’s painting)' },
    'jana-cocktail-hour': { src: 'assets/shop/cocktail-hour.webp', w: 1374, h: 1145, label: 'Cocktail hour (Jana’s painting)' },
    // Jan 1: two more of her Dec 28 paintings, as art prints and postcards (1536 px across ≈ 250 dpi on a 7 × 5 in print)
    'jana-scissors-and-paper': { src: 'assets/shop/scissors-and-paper.webp', w: 1536, h: 1024, label: 'Scissors and paper (Jana’s painting)' },
    'jana-garden-supper': { src: 'assets/shop/garden-supper.webp', w: 1536, h: 1024, label: 'Garden supper (Jana’s painting)' },
    // the lemon sprig from her Garden supper painting, as cut for the European Menu class (479 px: sharp on a 60 mm tag)
    'jana-lemon-sprig': { src: 'classes/european-menu/art/lemon.png', w: 479, h: 296, label: 'Lemon sprig (from Jana’s Garden supper painting)' },
  };
  // a framed print that fits a 7 × 5 in frame and prints on A4 or US Letter at home; her painting sits on a white mat
  if (!FORMAT.shopprint) FORMAT.shopprint = { id: 'shopprint', cat: 'artprints', kind: 'stack', name: 'Art print', size: 'Fits a 7 × 5 in frame · 178 × 127 mm', pose: 'lie', oneSided: true,
    panels: FLAT(178, 127), hinges: [], roles: FR, paper: { min: 250, max: 350, rec: 300 }, copy: 'bigprint' };
  // Jana's First Edition cards (Dec 29), cut from her sheet. The first six are about 330 × 450 px: fine on screen, soft in
  // print until she sends larger files (a folded A6 card wants about 1100 × 1550 px for its front). Thinking of you is 756 × 1321.
  const FIRST = [['birthday', 'Birthday', 335, 452], ['thank-you', 'Thank you', 302, 456], ['just-because', 'Just because', 332, 460],
    ['love', 'Love', 332, 448], ['celebrate', 'Celebrate', 328, 456], ['new-year', 'New Year', 318, 444], ['thinking-of-you', 'Thinking of you', 756, 1321]];
  for (const [k, label, w, h] of FIRST) PAINTINGS['jana-fe-' + k] = { src: `assets/shop/first-edition/${k}.png`, cut: `assets/shop/first-edition/cut/${k}.png`, w, h, label: `${label} (Jana’s First Edition)` };
  // cut: the same painting with the white paper around it made clear (Dec 31), for showing on soft tints; print keeps src
  const shown = key => PAINTINGS[key].cut || PAINTINGS[key].src;
  for (const [key, p] of Object.entries(PAINTINGS)) if (!ART[key]) {
    const ph = document.createElement('canvas'); ph.width = 2; ph.height = 2;
    ART[key] = { canvas: ph, aspect: p.w / p.h, label: p.label, group: 'Jana’s paintings', painted: true, kind: 'painting', src: p.src };
  }

  const GROUPS = [['first-edition', 'First Edition'], ['sets', 'Finished sets'], ['prints', 'Art prints'], ['invitations', 'Invitations'], ['thanks', 'Thank you'], ['postcards', 'Postcards'], ['table', 'For the table'], ['tags', 'Gift tags']];
  // what a First Edition card can be made into: the same painting on a folded card or a gift tag
  const MAKES = { bifold: 'Folded card', tag: 'Gift tag' };
  // fmt: the format; look: a ready look (every picture hand-painted); paint: one of Jana's paintings
  const ITEMS = [
    ...FIRST.map(([k, label]) => ({ id: 'first-edition-' + k, group: 'first-edition', name: label, fmt: 'bifold', paint: 'jana-fe-' + k, folded: true, makes: ['bifold', 'tag'] })),
    { id: 'print-scissors-and-paper', group: 'prints', name: 'Scissors and paper', fmt: 'shopprint', paint: 'jana-scissors-and-paper' },
    { id: 'print-garden-supper', group: 'prints', name: 'Garden supper', fmt: 'shopprint', paint: 'jana-garden-supper' },
    { id: 'print-thank-you', group: 'prints', name: 'Thank you bouquet', fmt: 'shopprint', paint: 'jana-thank-you' },
    { id: 'print-new-years-eve', group: 'prints', name: 'New Year’s Eve', fmt: 'shopprint', paint: 'jana-new-years-eve' },
    { id: 'new-years-eve-at-home', group: 'invitations', name: 'New Year’s Eve at home', fmt: 'invite', paint: 'jana-new-years-eve',
      example: { date: 'Thursday 31 December', time: '8 PM', venue: '4 Orchard Lane', rsvp: '30 December' } },
    { id: 'cocktail-hour', group: 'invitations', name: 'Cocktail hour', fmt: 'invite', paint: 'jana-cocktail-hour',
      example: { date: 'Saturday 23 January', time: '6 PM', venue: '4 Orchard Lane', rsvp: '16 January' } },
    { id: 'poppy-invitation', group: 'invitations', name: 'Icelandic poppy invitation', fmt: 'invite', look: 'poppy' },
    { id: 'poppy-reply-card', group: 'invitations', name: 'Icelandic poppy reply card', fmt: 'rsvp', look: 'poppy' },
    { id: 'tomato-invitation', group: 'invitations', name: 'Tomato supper invitation', fmt: 'invite', look: 'tomato' },
    { id: 'atelier-invitation', group: 'invitations', name: 'Atelier green invitation', fmt: 'invite', look: 'atelier' },
    { id: 'folk-market-invitation', group: 'invitations', name: 'Folk market invitation', fmt: 'invite', look: 'folkmarket' },
    { id: 'painted-thank-you', group: 'thanks', name: 'Thank you, painted', fmt: 'postcard', paint: 'jana-thank-you' },
    { id: 'poppy-thank-you', group: 'thanks', name: 'Icelandic poppy thank-you note', fmt: 'thanksnote', look: 'poppy' },
    { id: 'tomato-thank-you', group: 'thanks', name: 'Tomato supper thank-you note', fmt: 'thanksnote', look: 'tomato' },
    { id: 'atelier-thank-you', group: 'thanks', name: 'Atelier green thank-you note', fmt: 'thanksnote', look: 'atelier' },
    { id: 'folk-market-thank-you', group: 'thanks', name: 'Folk market thank-you note', fmt: 'thanksnote', look: 'folkmarket' },
    { id: 'postcard-scissors-and-paper', group: 'postcards', name: 'Scissors and paper', fmt: 'postcard', paint: 'jana-scissors-and-paper' },
    { id: 'postcard-garden-supper', group: 'postcards', name: 'Garden supper', fmt: 'postcard', paint: 'jana-garden-supper' },
    // the two class makers, where you type your dishes and print (her paintings: the summer atlas sign and the Garden supper menu)
    { id: 'buffet-signs', group: 'table', name: 'Buffet signs', href: 'classes/help-yourself-table/#make', pic: 'assets/shop/table/buffet-sign.webp', meta: 'Type your dishes, print six signs' },
    { id: 'garden-supper-menu', group: 'table', name: 'Garden supper menu', href: 'classes/european-menu/#make', pic: 'assets/shop/table/menu.webp', meta: 'Type your courses, print the menu' },
    { id: 'poppy-gift-tag', group: 'tags', name: 'Icelandic poppy gift tag', fmt: 'tag', look: 'poppy' },
    { id: 'tomato-gift-tag', group: 'tags', name: 'Tomato supper gift tag', fmt: 'tag', look: 'tomato' },
    { id: 'atelier-gift-tag', group: 'tags', name: 'Atelier green gift tag', fmt: 'tag', look: 'atelier' },
    { id: 'folk-market-gift-tag', group: 'tags', name: 'Folk market gift tag', fmt: 'tag', look: 'folkmarket' },
    // Finished sets (Jan 1, test copy): a whole occasion in one print file, beside the single cards. Jana is testing a
    // set at about C$9 against single cards at C$4. Pieces are her paintings only, each sharp in print (1536 px across).
    { id: 'garden-supper-set', group: 'sets', name: 'Garden supper set', meta: 'Invitation, lemon gift tags and thank-you card', set: [
      { id: 'garden-supper-set-invitation', name: 'Invitation', fmt: 'invite', paint: 'jana-garden-supper',
        example: { date: 'Saturday 6 June', time: '7 PM', venue: '4 Orchard Lane', rsvp: '30 May' } },
      { id: 'garden-supper-set-tag', name: 'Lemon gift tags', fmt: 'tag', paint: 'jana-lemon-sprig' },
      { id: 'garden-supper-set-thanks', name: 'Thank-you card', fmt: 'postcard', paint: 'jana-thank-you' }] },
  ].filter(it => it.href || (it.set && it.set.every(p => FORMAT[p.fmt])) || (FORMAT[it.fmt] && (it.paint || STYLES[it.look])));
  const byId = id => ITEMS.find(it => it.id === id);

  /* ---------- the essentials a card shows (the same detail fields as a suite) ---------- */
  const FIELD = Object.fromEntries(EVENT_FIELDS.map(([k, label, ph]) => [k, { label, ph }]));
  const PAINT_FIELDS = ['date', 'time', 'venue', 'rsvp', 'email'];
  const MARK_RE = /\u0001(\w+)(?:\|([\w,]+))?\u0002/g;
  const value = (vals, k, v = '') => {
    let s = (vals[k] || '').trim(); if (!s) return '';
    if (v.includes('short')) s = k === 'venue' ? s.split(',')[0] : k === 'date' ? shortDay(s) : s;
    return v.includes('up') ? s.toUpperCase() : s;
  };
  // A line of words with details in it. A part whose detail is empty is left off (between " · ", or the whole line),
  // so an empty field leaves room to write by hand rather than printing sample words.
  function expand(tpl, vals) {
    return tpl.split('\n').map(line => {
      if (!line.includes('\u0001')) return line;
      const parts = line.split(' · ').filter(part => [...part.matchAll(MARK_RE)].every(m => value(vals, m[1], m[2])));
      return parts.map(part => part.replace(MARK_RE, (m, k, v) => value(vals, k, v))).join(' · ');
    }).filter((line, i, all) => line.trim() || !all.some(l => l.trim())).join('\n').trim();
  }
  const fmtOf = it => it.paint ? { ...FORMAT[it.fmt], oneSided: true } : FORMAT[it.fmt];

  // a painting at the top of a 5 × 7 in card with the details under it, or a painted postcard
  function paintingDesign(it, vals) {
    const f = FORMAT[it.fmt], g = geom(f), a = ART[it.paint].aspect, ink = PAL.cobalt;
    const d = { outside: { bg: '#FFFFFF', pattern: 'none', items: [] }, inside: { bg: '#FFFFFF', pattern: 'none', items: [] } };
    if (it.folded) { // her card on the front of a folded card; the back and inside stay white for writing
      const r = roleRect(f, 'cover'), w = Math.min(r.w * 0.86, r.h * 0.86 * a);
      d.outside.items.push(img(it.paint, r.x + r.w / 2, r.y + r.h / 2, w)); return d;
    }
    if (it.fmt === 'postcard') { d.outside.items.push(img(it.paint, g.W / 2, g.H / 2, Math.max(g.W, g.H * a) + 2 * BLEED)); return d; }
    if (it.fmt === 'shopprint') { const m = 12; d.outside.items.push(img(it.paint, g.W / 2, g.H / 2, Math.min(g.W - 2 * m, (g.H - 2 * m) * a))); return d; }
    if (it.fmt === 'tag') { // under the ribbon hole, with room for "to" and "from" on the back
      const top = 21, bot = g.H - SAFE - 2, w = Math.min(g.W - 2 * (SAFE + 1), (bot - top) * a);
      d.outside.items.push(img(it.paint, g.W / 2, (top + bot) / 2, w)); return d;
    }
    const w = g.W + 2 * BLEED, h = w / a, top = h - BLEED, room = g.H - top;
    d.outside.items.push(img(it.paint, g.W / 2, h / 2 - BLEED, w));
    const lines = [
      ['\u0001date\u0002 · \u0001time\u0002', 'serif', 22, 0.22],
      ['\u0001venue\u0002', 'serif', 18, 0.42],
      ['Kindly reply by \u0001rsvp\u0002', 'serif-italic', 16, 0.63],
      ['\u0001email\u0002', 'sans', 8.5, 0.79],
    ];
    for (const [tpl, font, size, fy] of lines) {
      const text = expand(tpl, vals);
      if (!text) continue;
      const t = txt(text, g.W / 2, top + room * fy, font, size, ink, font === 'sans' ? { ls: 0.08 } : {});
      const fit = g.W - 2 * (SAFE + 6), m = typeof textMetrics === 'function' ? textMetrics(t) : null;
      if (m && m.w > fit) t.size = Math.max(9, t.size * fit / m.w); // a long address gets smaller, never wider than the card
      d.outside.items.push(t);
    }
    return d;
  }
  // a ready look, with its detail lines linked the way a suite links them
  function lookDesign(it, vals, example) {
    const f = FORMAT[it.fmt], d = buildDesign(f, it.look);
    if (example) return d;
    const p = { details: { event: {} }, pieces: [{ formatId: it.fmt, design: d }] };
    Suite.link(p);
    for (const side of ['outside', 'inside']) for (const t of d[side].items) if (t.type === 'text' && t.ev) { t.text = expand(t.ev, vals); delete t.ev; }
    for (const side of ['outside', 'inside']) d[side].items = d[side].items.filter(t => t.type !== 'text' || String(t.text).trim());
    return d;
  }
  function fieldsOf(it) {
    if (it.paint) return it.fmt === 'invite' ? PAINT_FIELDS : [];
    const d = buildDesign(FORMAT[it.fmt], it.look), p = { details: { event: {} }, pieces: [{ formatId: it.fmt, design: d }] };
    Suite.link(p);
    const used = new Set();
    for (const side of ['outside', 'inside']) for (const t of d[side].items) if (t.ev) for (const m of t.ev.matchAll(MARK_RE)) used.add(m[1]);
    return Suite.ORDER.filter(k => used.has(k)).sort((a, b) => EVENT_FIELDS.findIndex(x => x[0] === a) - EVENT_FIELDS.findIndex(x => x[0] === b));
  }
  const typed = vals => Object.values(vals).some(v => (v || '').trim());
  function designFor(it, vals, example) {
    if (it.paint) return paintingDesign(it, example ? { ...it.example } : vals);
    return lookDesign(it, vals, example);
  }

  /* ---------- views ---------- */
  const state = { filter: 'all', vals: {}, side: 'outside' };
  const setHash = h => history.replaceState(history.state, '', location.pathname + location.search + h);
  const sizeOf = f => ((f.size || '').match(/[\d.]+ × [\d.]+ mm|[\d.]+ mm/) || [f.size || ''])[0];
  const metaOf = it => { if (it.href || it.set) return it.meta; const f = FORMAT[it.fmt]; return it.makes ? it.makes.map(k => MAKES[k]).join(' or ') : it.fmt === 'shopprint' ? 'Art print · fits a 7 × 5 in frame' : `${f.name} · ${sizeOf(f)}`; };
  // one card made as another of its formats (a First Edition card as a gift tag)
  const asMake = (it, k) => (!it.makes || !k || k === it.fmt) ? it : { ...it, fmt: k, folded: k === 'bifold' };
  const picture = (it, side = 'outside', px = 360, vals = null) => {
    const f = fmtOf(it), example = !vals || !typed(vals), d = designFor(it, vals || {}, example);
    return lazyImg({ alt: '' }, () => {
      if (!it.folded) return thumbnail(f, d, side, px, false).toDataURL();
      // a folded card shows its front, as it stands on a shelf
      const g = geom(f), r = roleRect(f, 'cover'), full = thumbnail(f, d, 'outside', px * g.W / r.w, false), k = full.width / g.W, c = document.createElement('canvas');
      c.width = Math.round(r.w * k); c.height = Math.round(r.h * k); c.getContext('2d').drawImage(full, -r.x * k, -r.y * k); return c.toDataURL();
    }, () => ensureDesign(d));
  };

  // V2 (Dec 30, "The Illustrated Print Shop"): the shop opens like a little paper shop. A shelf of Jana's real First Edition
  // cards leads (real product pictures, laid out by the page, not a picture of a page), then the groups, each card on a soft tile.
  const TINTS = ['#F5D9DC', '#FCEDB8', '#DDE9D7', '#E5E0F4', '#DCE7F7'];
  const GROUP_OF = Object.fromEntries(GROUPS);
  function openGroup(g) { state.filter = GROUP_OF[g] ? g : 'all'; open(); }
  function open(id) {
    if (id && byId(id)) return openItem(byId(id));
    if (id && GROUP_OF[id]) state.filter = id;
    show('shop'); Journey.navOn('explore'); setHash('#shop');
    const v = $('#view-shop'); v.innerHTML = '';
    const results = el('div', { class: 'sh-results' });
    let tint = 0;
    const card = it => {
      const sale = it.href ? null : buy()?.saleOf(it.id), owned = sale && buy().owns(it.id);
      const go = it.href ? 'Make →' : !sale ? 'Print →' : owned ? 'Yours to print →' : `${sale.price} →`;
      return el('button', { type: 'button', class: 'sh-card' + (it.href ? ' sh-link' : ''), 'aria-label': `${it.name}. ${metaOf(it)}. ${it.href ? 'Make' : sale && !owned ? sale.price : 'Print'}`,
        onclick: () => { if (it.href) { track('shop_maker_opened', { card: it.id }); location.href = it.href; } else openItem(it); } }, [
        el('span', { class: 'sh-pic', style: `--tint:${TINTS[tint++ % TINTS.length]}` }, [it.set ? setPicture(it) : it.pic ? el('img', { src: it.pic, alt: '', loading: 'lazy', decoding: 'async' })
          : PAINTINGS[it.paint]?.cut ? el('img', { src: shown(it.paint), alt: '', loading: 'lazy', decoding: 'async' }) : picture(it)]),
        el('span', { class: 'jr-card-txt' }, [el('b', { text: it.name }), el('small', { text: metaOf(it) }), el('span', { class: 'sh-go', 'aria-hidden': 'true', text: go })])]);
    };
    const paint = () => {
      results.innerHTML = ''; tint = 0;
      for (const [g, name] of GROUPS) {
        if (state.filter !== 'all' && state.filter !== g) continue;
        const list = ITEMS.filter(it => it.group === g);
        if (!list.length) continue;
        results.append(el('section', { class: 'jr-sec sh-sec' }, [el('h2', { class: 'ps-h2', text: name }), el('div', { class: 'sh-grid' }, list.map(card))]));
      }
    };
    const chips = el('div', { class: 'ps-chips', role: 'group', 'aria-label': 'Show' }, [['all', 'All'], ...GROUPS].map(([k, l]) =>
      el('button', { type: 'button', class: 'ps-chip' + (state.filter === k ? ' on' : ''), 'aria-pressed': String(state.filter === k), text: l,
        onclick: e => { state.filter = k; chips.querySelectorAll('.ps-chip').forEach(c => { c.classList.toggle('on', c === e.currentTarget); c.setAttribute('aria-pressed', String(c === e.currentTarget)); }); paint(); } })));
    // the shop window: five of her First Edition cards, standing as they would on a counter
    const win = ITEMS.filter(it => it.group === 'first-edition').slice(0, 5);
    const windowRow = el('div', { class: 'sh-window', role: 'list', 'aria-label': 'First Edition cards' }, win.map((it, i) =>
      el('button', { type: 'button', role: 'listitem', class: 'sh-win-card w' + i, 'aria-label': `${it.name}, First Edition card`, onclick: () => openItem(it) },
        [el('img', { src: shown(it.paint), alt: '', loading: i < 3 ? 'eager' : 'lazy', decoding: 'async', width: PAINTINGS[it.paint].w, height: PAINTINGS[it.paint].h })])));
    v.append(
      el('header', { class: 'ps-page-head' }, [
        el('button', { type: 'button', class: 'link back', onclick: () => openExplore(), text: '← Explore' }),
        el('h1', { class: 'ps-display', text: 'The paper shop.' }),
        el('p', { class: 'ps-lede', text: 'Ready to print.' })]),
      windowRow, chips, results,
      el('p', { class: 'sh-note', text: buy()?.anyForSale(ITEMS.map(it => it.id))
        ? 'Most cards are free to print at home. A card with a price is yours once bought: print it as often as you like.'
        : 'Free to print at home. Some cards ask only for your date and place.' }));
    paint();
    track('shop_opened', {});
  }

  // make: Folded card or Gift tag. vals: the details typed before paying; flags (back from the checkout): checking, thanks or failed.
  function openItem(base, make, vals, flags = {}) {
    if (base.set) return openSet(base, vals, flags);
    show('shop'); Journey.navOn('explore'); setHash('#shop/' + base.id);
    if (vals) { state.vals = { ...vals }; state.side = 'outside'; } else if (!make) { state.vals = {}; state.side = 'outside'; }
    const it = asMake(base, make || base.fmt);
    const sale = buy()?.saleOf(base.id), locked = !!sale && !buy().owns(base.id);
    const f = fmtOf(it), fields = fieldsOf(it), v = $('#view-shop'); v.innerHTML = '';
    const makeSeg = base.makes ? el('div', { class: 'seg', role: 'group', 'aria-label': 'Make it a' }, base.makes.map(k =>
      el('button', { type: 'button', class: k === it.fmt ? 'on' : '', 'aria-pressed': String(k === it.fmt), text: MAKES[k], onclick: () => { if (k !== it.fmt) { track('shop_make_changed', { card: base.id, make: k }); openItem(base, k); } } }))) : null;
    const pic = el('div', { class: 'sh-big' });
    const sideSeg = f.oneSided ? null : el('div', { class: 'seg', role: 'group', 'aria-label': 'Side' }, [['outside', 'Front'], ['inside', 'Back']].map(([k, l]) =>
      el('button', { type: 'button', class: k === state.side ? 'on' : '', text: l, onclick: e => { state.side = k; sideSeg.querySelectorAll('button').forEach(b => b.classList.toggle('on', b === e.currentTarget)); draw(); } })));
    const draw = () => {
      pic.innerHTML = ''; pic.append(picture(it, state.side, 760, state.vals));
    };
    let timer = 0;
    const inputs = fields.map(k => {
      const id = 'sh-f-' + k, input = el('input', { id, type: 'text', value: state.vals[k] || '', inputmode: k === 'email' ? 'email' : 'text', autocapitalize: k === 'email' ? 'off' : 'sentences', placeholder: it.example?.[k] || FIELD[k].ph, autocomplete: 'off', oninput: e => { state.vals[k] = e.target.value; clearTimeout(timer); timer = setTimeout(draw, 250); } });
      return el('div', { class: 'field' }, [el('label', { for: id, text: FIELD[k].label }), input]);
    });
    if (!SHEETS[App.sheet]) App.sheet = 'a4';
    const perSheet = el('small', { class: 'sh-per' });
    const sheetNote = () => { const n = sheetLayout(f, App.sheet, true).n; perSheet.textContent = n > 1 ? `${n} on each ${SHEETS[App.sheet].label} sheet` : `One on each ${SHEETS[App.sheet].label} sheet`; };
    const sheetSeg = el('div', { class: 'seg', role: 'group', 'aria-label': 'Paper' }, ['a4', 'letter'].map(k => el('button', { type: 'button', class: App.sheet === k ? 'on' : '', text: SHEETS[k].label,
      onclick: e => { App.sheet = k; sheetSeg.querySelectorAll('button').forEach(b => b.classList.toggle('on', b === e.currentTarget)); sheetNote(); } })));
    const status = el('p', { class: 'hint', role: 'status' });
    const printBtn = locked
      ? el('button', { type: 'button', class: 'btn', text: `Buy · ${sale.price}`, disabled: !!flags.checking, onclick: () => buy().start(it, state.vals, App.sheet) })
      : el('button', { type: 'button', class: 'btn', text: 'Download to print', onclick: () => printIt(it, printBtn, status) });
    // a paid card opens in the studio once it is bought (Jana's choice to change: see js/shop-buy.js)
    const editBtn = locked ? null : el('button', { type: 'button', class: 'btn ghost', text: 'Edit this design', onclick: () => editIt(it) });
    const saleNote = !sale ? null : flags.checking ? el('p', { class: 'sb-note', role: 'status', text: 'Checking your payment…' })
      : flags.failed ? el('p', { class: 'sb-note bad', role: 'status', text: 'We couldn’t confirm your payment yet. If you were charged, your card is safe: reload this page in a minute, or write to us and we’ll send it.' })
      : flags.thanks ? el('p', { class: 'sb-note ok', role: 'status', text: 'Thank you. The card is yours: download it and print it as often as you like on this device.' })
      : locked ? el('p', { class: 'sb-price' }, [el('b', { text: sale.price }), el('span', { text: ' · pay once, print as often as you like' })])
      : el('p', { class: 'sb-note ok', text: 'You bought this card. Print it as often as you like on this device.' });
    v.append(
      el('button', { type: 'button', class: 'link back', onclick: () => open(), text: '← Paper shop' }),
      el('div', { class: 'sh-item' }, [
        el('div', { class: 'sh-left' }, [pic, sideSeg].filter(Boolean)),
        el('div', { class: 'sh-right' }, [
          el('h1', { class: 'jr-title', text: it.name }),
          makeSeg ? el('div', { class: 'field' }, [el('label', { text: 'Make it a' }), makeSeg]) : null,
          el('p', { class: 'sh-meta', text: `${FORMAT[it.fmt].name} · ${FORMAT[it.fmt].size}${it.folded ? ' · prints on one side, then folds in half' : it.fmt === 'tag' ? ' · back left blank for to and from' : f.oneSided ? ' · prints on one side' : ' · front and back'}` }),
          saleNote,
          fields.length ? el('section', { class: 'sh-fields' }, [el('h2', { class: 'jr-h3', text: 'Your details' }), ...inputs, el('p', { class: 'sh-cap', text: 'A line you leave empty is left off, so you can write it by hand.' })]) : null,
          el('div', { class: 'field' }, [el('label', { text: 'Paper' }), el('div', { class: 'sh-paper' }, [sheetSeg, perSheet])]),
          el('div', { class: 'jr-actions' }, [printBtn, editBtn].filter(Boolean)), status,
          locked ? el('p', { class: 'sh-cap', text: 'You pay on Stripe’s secure checkout and come straight back here to download.' + (sale.test ? ' (Test copy: nothing is charged.)' : '') }) : null,
        ].filter(Boolean)),
      ]));
    sheetNote(); draw(); if (!make) window.scrollTo(0, 0);
    track('shop_card_opened', { card: it.id });
  }

  /* ---------- a finished set: its pieces side by side, one set of details, one print file ---------- */
  const setPicture = (it, px = 300, vals = null) => el('span', { class: 'sh-set n' + it.set.length }, it.set.map(p => picture(p, 'outside', px, vals)));
  function openSet(it, vals, flags = {}) {
    show('shop'); Journey.navOn('explore'); setHash('#shop/' + it.id);
    state.vals = { ...(vals || {}) }; state.side = 'outside';
    const sale = buy()?.saleOf(it.id), locked = !!sale && !buy().owns(it.id);
    const fields = [...new Set(it.set.flatMap(fieldsOf))], v = $('#view-shop'); v.innerHTML = '';
    const pic = el('div', { class: 'sh-setbig' });
    const draw = () => {
      pic.innerHTML = '';
      for (const p of it.set) pic.append(el('figure', {}, [el('span', { class: 'sh-setpic' }, [picture(p, 'outside', 520, state.vals)]), el('figcaption', { text: `${p.name} · ${sizeOf(FORMAT[p.fmt])}` })]));
    };
    let timer = 0;
    const inputs = fields.map(k => {
      const id = 'sh-f-' + k, ex = it.set.find(p => p.example)?.example || {};
      const input = el('input', { id, type: 'text', value: state.vals[k] || '', inputmode: k === 'email' ? 'email' : 'text', autocapitalize: k === 'email' ? 'off' : 'sentences', placeholder: ex[k] || FIELD[k].ph, autocomplete: 'off', oninput: e => { state.vals[k] = e.target.value; clearTimeout(timer); timer = setTimeout(draw, 250); } });
      return el('div', { class: 'field' }, [el('label', { for: id, text: FIELD[k].label }), input]);
    });
    if (!SHEETS[App.sheet]) App.sheet = 'a4';
    const sheetSeg = el('div', { class: 'seg', role: 'group', 'aria-label': 'Paper' }, ['a4', 'letter'].map(k => el('button', { type: 'button', class: App.sheet === k ? 'on' : '', text: SHEETS[k].label,
      onclick: e => { App.sheet = k; sheetSeg.querySelectorAll('button').forEach(b => b.classList.toggle('on', b === e.currentTarget)); } })));
    const status = el('p', { class: 'hint', role: 'status' });
    const printBtn = locked
      ? el('button', { type: 'button', class: 'btn', text: `Buy the set · ${sale.price}`, disabled: !!flags.checking, onclick: () => buy().start(it, state.vals, App.sheet) })
      : el('button', { type: 'button', class: 'btn', text: 'Download the set', onclick: () => printSet(it, printBtn, status) });
    const saleNote = !sale ? null : flags.checking ? el('p', { class: 'sb-note', role: 'status', text: 'Checking your payment…' })
      : flags.failed ? el('p', { class: 'sb-note bad', role: 'status', text: 'We couldn’t confirm your payment yet. If you were charged, your set is safe: reload this page in a minute, or write to us and we’ll send it.' })
      : flags.thanks ? el('p', { class: 'sb-note ok', role: 'status', text: 'Thank you. The set is yours: download it and print it as often as you like on this device.' })
      : locked ? el('p', { class: 'sb-price' }, [el('b', { text: sale.price }), el('span', { text: ` · all ${it.set.length} pieces, print as often as you like` })])
      : el('p', { class: 'sb-note ok', text: 'You bought this set. Print it as often as you like on this device.' });
    v.append(
      el('button', { type: 'button', class: 'link back', onclick: () => open(), text: '← Paper shop' }),
      el('div', { class: 'sh-item sh-item-set' }, [
        el('div', { class: 'sh-left' }, [pic]),
        el('div', { class: 'sh-right' }, [
          el('h1', { class: 'jr-title', text: it.name }),
          el('p', { class: 'sh-meta', text: `${it.meta} · one print file, each piece on its own sheets` }),
          saleNote,
          fields.length ? el('section', { class: 'sh-fields' }, [el('h2', { class: 'jr-h3', text: 'Your details' }), ...inputs, el('p', { class: 'sh-cap', text: 'Your details go on the invitation. A line you leave empty is left off, so you can write it by hand.' })]) : null,
          el('div', { class: 'field' }, [el('label', { text: 'Paper' }), el('div', { class: 'sh-paper' }, [sheetSeg])]),
          el('div', { class: 'jr-actions' }, [printBtn]), status,
          locked ? el('p', { class: 'sh-cap', text: 'You pay on Stripe’s secure checkout and come straight back here to download.' + (sale.test ? ' (Test copy: nothing is charged.)' : '') }) : null,
        ].filter(Boolean)),
      ]));
    draw(); window.scrollTo(0, 0);
    track('shop_card_opened', { card: it.id, kind: 'set' });
  }
  async function printSet(it, btn, status) {
    if (buy()?.needsBuying(it.id)) return;
    if (typeof blockedInApp === 'function' && blockedInApp(() => null)) { status.textContent = `${LSInApp.app}’s browser can’t save files. Open Letterstage in ${LSInApp.browser} to print.`; return; }
    const label = btn.textContent; btn.textContent = 'Preparing…'; btn.disabled = true; btn.classList.add('busy');
    status.textContent = 'Making your set. This takes a few seconds…';
    await new Promise(r => requestAnimationFrame(() => setTimeout(r, 40)));
    let msg;
    try {
      await window.PDF_READY;
      if (!window.jspdf) throw new Error('The PDF maker did not load. Check your connection and try again.');
      let doc = null;
      for (const p of it.set) {
        const f = fmtOf(p), d = designFor(p, state.vals, false);
        await ensureDesign(d); for (const k of designArt(d)) artNow(k);
        doc = piecePages(doc, f, d, App.sheet, f.paper.rec, `${it.name}: ${p.name}`, true);
      }
      const f0 = fmtOf(it.set[0]); makingPage(doc, f0, f0.paper.rec, sheetLayout(f0, App.sheet, true).sheet, false);
      const r = await saveFile(`letterstage-${it.id}-${App.sheet}.pdf`, doc.output('blob'));
      if (r === 'saved' || r === 'shared') track('shop_card_printed', { card: it.id, sheet: App.sheet, kind: 'set' });
      msg = { saved: inClaude() ? 'Done. Claude may ask you to confirm the download: look for the prompt at the top of the window.' : 'Saved to your downloads.', shared: 'Done.', declined: 'Download cancelled.',
        unavailable: 'This view can’t save files. Open Letterstage in its own browser tab (or from letterstage.com) to download.' }[r] || 'The download did not go through. Try again.';
    } catch (e) { console.error(e); msg = 'Something went wrong making the file: ' + (e.message || e); }
    status.textContent = msg; toast(msg);
    btn.classList.remove('busy'); btn.disabled = false; btn.textContent = label;
  }

  // one card, its sheet (or sheets) and a page of making notes; no 3D picture, so a phone keeps its memory for the print
  async function shopPDF(it, f, design, sheetKey) {
    const gsm = f.paper.rec, doc = piecePages(null, f, design, sheetKey, gsm, it.name, true);
    makingPage(doc, f, gsm, sheetLayout(f, sheetKey, true).sheet, false);
    return saveFile(`letterstage-${it.id}${it.fmt === 'tag' && it.makes ? '-tag' : ''}-${sheetKey}.pdf`, doc.output('blob'));
  }
  const buy = () => typeof ShopBuy !== 'undefined' ? ShopBuy : null;
  async function printIt(it, btn, status) {
    if (buy()?.needsBuying(it.id)) return; // a paid card prints once bought
    if (typeof blockedInApp === 'function' && blockedInApp(() => null)) { status.textContent = `${LSInApp.app}’s browser can’t save files. Open Letterstage in ${LSInApp.browser} to print.`; return; }
    const label = btn.textContent; btn.textContent = 'Preparing…'; btn.disabled = true; btn.classList.add('busy');
    status.textContent = 'Making your file. This takes a few seconds…';
    await new Promise(r => requestAnimationFrame(() => setTimeout(r, 40)));
    let msg;
    try {
      const f = fmtOf(it), d = designFor(it, state.vals, false);
      await Promise.all([window.PDF_READY, ensureDesign(d)]);
      if (!window.jspdf) throw new Error('The PDF maker did not load. Check your connection and try again.');
      for (const k of designArt(d)) artNow(k); // full size for print
      const r = await shopPDF(it, f, d, App.sheet);
      if (r === 'saved' || r === 'shared') track('shop_card_printed', { card: it.id, sheet: App.sheet });
      msg = { saved: inClaude() ? 'Done. Claude may ask you to confirm the download: look for the prompt at the top of the window.' : 'Saved to your downloads.', shared: 'Done.', declined: 'Download cancelled.',
        unavailable: 'This view can’t save files. Open Letterstage in its own browser tab (or from letterstage.com) to download.' }[r] || 'The download did not go through. Try again.';
    } catch (e) { console.error(e); msg = 'Something went wrong making the file: ' + (e.message || e); }
    status.textContent = msg; toast(msg);
    btn.classList.remove('busy'); btn.disabled = false; btn.textContent = label;
  }

  // the same card as a project of its own, in the studio
  function editIt(it) {
    if (buy()?.needsBuying(it.id)) return;
    const ev = Object.fromEntries(Object.entries(state.vals).map(([k, v]) => [k, (v || '').trim()]).filter(([, v]) => v));
    let pc;
    if (it.look) pc = newPiece(it.fmt, it.look, it.name);
    else { const f = FORMAT[it.fmt]; pc = { id: pid(), name: it.name, formatId: it.fmt, styleKey: 'blank', shape: null, design: paintingDesign(it, ev), rev: 0, gsm: f.paper.rec }; }
    const p = { id: pid(), name: it.name, createdAt: Date.now(), updatedAt: Date.now(), source: 'shop', details: { event: ev }, pieces: [pc] };
    track('shop_card_edited', { card: it.id });
    App.projects.push(p); Store.save(p); setHash(''); openProject(p);
  }

  return { open, openGroup, openItem: (id, vals, flags) => byId(id) && openItem(byId(id), null, vals, flags), picture, shown, ITEMS, PAINTINGS, GROUPS, designFor, fieldsOf };
})();
