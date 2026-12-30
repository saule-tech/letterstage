/* Phase 2 of the revamp (Dec 29): the core journey.
   Create starts with a route: an occasion, a format or blank paper (brief p.10, p.13).
   Occasion -> recommended suites first -> suite page (pieces with their names, other looks) -> Personalise suite.
   Explore is the library: search, occasions, every suite and every format.
   Pictures here are only Jana's own paintings (assets/studio/jana) and the real stationery previews. */

// A birthday has no ready-made suite yet: these pieces, in the birthday look, are the ones her 50th uses.
if (!COLLECTIONS.some(c => c.id === 'birthday-party')) COLLECTIONS.splice(0, 0, { id: 'birthday-party', name: 'Birthday party', blurb: 'Invitation, RSVP, place card, favour tag and envelope', formats: ['wavyinvite', 'cloudrsvp', 'placecard', 'archtag', 'envelope'], style: 'w-birthday', names: { wavyinvite: 'Invitation', cloudrsvp: 'RSVP', archtag: 'Favour tag' }, words: 'birthday party fiftieth fortieth thirtieth celebration' });

const Journey = (() => {
  const J = 'assets/studio/jana/';
  // occasions with a painting lead; the rest are a quiet list. rec: the words after "Recommended for"
  const OCCASIONS = [
    { id: 'birthday', name: 'Birthday', rec: 'a birthday', art: J + 'janas-50th.webp', sets: ['birthday-party'], looks: ['w-birthday', 'w-leopard', 'w-parade', 'w-cat', 'w-rocket', 'w-longdog'], words: 'birthday party celebration' },
    { id: 'supper', name: 'Supper or dinner party', rec: 'your supper', art: J + 'garden-supper.webp', sets: ['dinner-party', 'hobby-night'], looks: ['tomato', 'w-sardine', 'garden', 'w-fox', 'w-swan', 'w-sunrise'], words: 'supper dinner party lunch table menu' },
    { id: 'wedding', name: 'Wedding', rec: 'your wedding', art: J + 'wedding-suite.webp', sets: ['wedding-suite', 'wedding-day'], looks: ['poppy', 'w-swan', 'w-ribbon', 'garden'], words: 'wedding engagement marriage ceremony reception' },
    { id: 'thanks', name: 'Thank you', rec: 'saying thank you', art: J + 'thank-you.webp', sets: ['thank-you'], looks: ['w-thanks', 'w-snail', 'w-ribbon'], words: 'thank you thanks grateful' },
    { id: 'seasons', name: 'Holidays and seasons', rec: 'the season', art: J + 'new-years-eve.webp', sets: ['new-years-eve', 'easter', 'gift-set'], looks: ['w-nye', 'w-easter', 'w-ribbon'], words: 'new year christmas easter holiday season' },
    { id: 'kitchen', name: 'Gifts from your kitchen', rec: 'your kitchen gifts', sets: ['giving', 'sourdough-club', 'little-sweet', 'summer-jar', 'chocolatier', 'breakfast', 'garden-harvest', 'sunday-baker', 'hostess', 'recipe-sharing'], looks: [], words: 'gift jar baking food homemade' },
    { id: 'yours', name: 'Your own stationery', rec: 'your own stationery', sets: ['personal-set', 'business-set'], looks: [], words: 'personal business letter card name' },
    { id: 'planning', name: 'Planning the year', rec: 'planning', sets: ['year-planner', 'vision-kit'], looks: [], words: 'calendar planner year goals vision' },
    { id: 'clubs', name: 'Clubs and hobbies', rec: 'your club', sets: ['mail-club', 'hobby-night', 'junk-journal-kit'], looks: [], words: 'club mail hobby journal' },
    { id: 'walls', name: 'Art for your walls', rec: 'your walls', sets: ['gallery-wall'], looks: [], words: 'art print wall gallery' },
  ];
  const occ = id => OCCASIONS.find(o => o.id === id);
  const setById = id => shownSets().find(c => c.id === id);
  const setsFor = o => o.sets.map(setById).filter(Boolean);
  // a painting leads a suite page only where it is that suite (as on the studio home); elsewhere the real pieces speak for it
  const SUITE_ART_OF = { 'wedding-suite': J + 'wedding-suite.webp' };
  const pic = (src, cls) => el('img', { class: cls, src, alt: '', loading: 'lazy', decoding: 'async' });
  const look = c => (NP.themed && NP.style) || c.style || 'garden';
  const piecePic = (id, style, px = 160) => lazyImg({ alt: '' }, () => thumbnail(FORMAT[id], buildDesign(FORMAT[id], style, NP.details), 'outside', px).toDataURL(), () => ensureDesign(buildDesign(FORMAT[id], style)));
  const head = (title, sub) => [el('h2', { class: 'jr-title', text: title }), sub ? el('p', { class: 'jr-sub', text: sub }) : null].filter(Boolean);
  const go = step => { NP.step = step; renderNew(); window.scrollTo(0, 0); };

  // a suite as a card: the real pieces side by side, its name and what's in it. The whole card is one button.
  function suiteCard(c, from) {
    const style = look(c), n = c.formats.length;
    return el('button', { type: 'button', class: 'jr-suite', 'aria-label': `${c.name}, ${n} pieces`, onclick: () => { NP.set = c; if (!NP.themed) NP.style = c.style || 'garden'; NP.from = from; track('suite_opened', { set: c.id, from }); go('suite'); } }, [
      el('span', { class: 'jr-strip' }, c.formats.slice(0, 4).map(id => piecePic(id, style, 120))),
      el('span', { class: 'jr-card-txt' }, [el('b', { text: c.name }), el('small', { text: `${n} pieces` })])]);
  }

  function renderStart() {
    const body = $('#new-body'); body.innerHTML = '';
    const lead = OCCASIONS.filter(o => o.art), more = OCCASIONS.filter(o => !o.art);
    body.append(
      el('section', { class: 'jr-sec' }, [...head('What’s the occasion?', 'Every suite starts ready to personalise, with your names and date.'),
        el('div', { class: 'jr-occ-grid' }, lead.map(o => el('button', { type: 'button', class: 'jr-occ', onclick: () => { NP.occ = o.id; NP.occFrom = null; NP.themed = false; track('occasion_picked', { occasion: o.id }); go('occasion'); } }, [
          pic(o.art, 'jr-occ-pic'), el('span', { class: 'jr-card-txt' }, [el('b', { text: o.name }), el('small', { text: `${setsFor(o).length} suite${setsFor(o).length === 1 ? '' : 's'}` })])]))),
        el('div', { class: 'jr-more' }, more.map(o => el('button', { type: 'button', class: 'jr-row', onclick: () => { NP.occ = o.id; NP.themed = false; track('occasion_picked', { occasion: o.id }); go('occasion'); } }, [el('span', { text: o.name }), el('small', { text: `${setsFor(o).length}` })])))]),
      el('section', { class: 'jr-sec' }, [...head('Or start with a format', 'One piece first. You can add matching pieces later.'),
        el('div', { class: 'jr-fmt-grid' }, CATEGORIES.slice(0, 6).map(c => el('button', { type: 'button', class: 'jr-fmt', onclick: () => { Object.assign(NP, { cat: c.id, step: 'pieces' }); track('format_route', { cat: c.id }); renderNew(); window.scrollTo(0, 0); } }, [
          el('img', { src: catArt(c.id), alt: '', loading: 'lazy', decoding: 'async' }), el('span', { text: c.name })]))),
        el('button', { type: 'button', class: 'jr-link', onclick: () => openExplore('formats'), text: `All ${CATEGORIES.length} kinds of stationery` })]),
      el('section', { class: 'jr-sec jr-quiet' }, [
        el('button', { type: 'button', class: 'jr-link', onclick: () => { NP.style = 'blank'; NP.themed = true; NP.step = 'pieces'; renderNew(); window.scrollTo(0, 0); }, text: 'Start with blank paper' }),
        el('button', { type: 'button', class: 'jr-link', onclick: () => go('theme'), text: 'Choose a look first' })]));
  }

  function renderOccasion() {
    const body = $('#new-body'), o = occ(NP.occ); body.innerHTML = '';
    if (!o) return go('start');
    const sets = setsFor(o), others = shownSets().filter(c => !o.sets.includes(c.id) && !c.food);
    body.append(...head(o.name));
    if (o.looks.length) body.append(el('section', { class: 'jr-sec' }, [el('h3', { class: 'jr-h3', text: 'Looks' }),
      el('div', { class: 'jr-looks' }, o.looks.filter(k => STYLES[k]).map(k => el('button', { type: 'button', class: 'jr-look' + (NP.themed && NP.style === k ? ' on' : ''), 'aria-pressed': String(NP.themed && NP.style === k), onclick: () => { if (NP.themed && NP.style === k) { NP.themed = false; } else { NP.style = k; NP.themed = true; } track('theme_picked', { theme: k, from: 'occasion' }); renderNew(); } }, [
        piecePic(isOb(k) ? obMenuFormat(k) : 'invite', k, 140), el('span', { text: STYLES[k].name })])))]));
    body.append(el('section', { class: 'jr-sec' }, [el('h3', { class: 'jr-h3', text: `Recommended for ${o.rec}` }), el('div', { class: 'jr-suite-grid' }, sets.map(c => suiteCard(c, 'occasion:' + o.id)))]));
    if (others.length) body.append(el('details', { class: 'jr-sec jr-others' }, [el('summary', { text: 'Other suites' }), el('div', { class: 'jr-suite-grid' }, others.map(c => suiteCard(c, 'occasion:' + o.id)))]));
  }

  function renderSuite() {
    const body = $('#new-body'), c = NP.set; body.innerHTML = '';
    if (!c) return go('start');
    const style = look(c), o = occ(NP.occ), names = c.names || {};
    const looks = [...new Set([c.style, ...(o?.looks || [])])].filter(k => k && STYLES[k]);
    body.append(...head(c.name, `${c.formats.length} pieces · ${STYLES[style]?.name || 'Blank paper'}`));
    const art = SUITE_ART_OF[c.id] && style === c.style ? pic(SUITE_ART_OF[c.id], 'jr-hero') : null;
    if (art) body.append(art);
    body.append(el('div', { class: 'jr-pieces' }, c.formats.map(id => el('figure', { class: 'jr-piece' }, [el('span', { class: 'jr-piece-pic' }, [piecePic(id, style, 260)]), el('figcaption', {}, [el('b', { text: names[id] || FORMAT[id].name }), el('small', { text: FORMAT[id].size.split(' · ').slice(-1)[0] })])]))));
    if (looks.length > 1) body.append(el('section', { class: 'jr-sec' }, [el('h3', { class: 'jr-h3', text: 'Other looks' }),
      el('div', { class: 'jr-looks' }, looks.map(k => el('button', { type: 'button', class: 'jr-look' + (style === k ? ' on' : ''), 'aria-pressed': String(style === k), onclick: () => { NP.style = k; NP.themed = true; track('theme_picked', { theme: k, from: 'suite' }); renderNew(); } }, [piecePic(isOb(k) ? obMenuFormat(k) : 'invite', k, 140), el('span', { text: STYLES[k].name })])))]));
    body.append(el('div', { class: 'jr-actions' }, [
      el('button', { type: 'button', class: 'btn big', onclick: () => personaliseSuite(c, style), text: 'Personalise suite' }),
      el('button', { type: 'button', class: 'btn ghost', onclick: () => { NP.style = style; NP.themed = true; NP.picked = [...c.formats]; NP.details = c.details ? { ...DETAILS_DEFAULT } : null; go('pieces'); }, text: 'Pick pieces' })]),
      el('p', { class: 'jr-sub', text: 'Your names, date and place go in next, once for every piece.' }));
  }

  // one tap from a suite to your own draft, opened in Personalise
  function personaliseSuite(c, style) {
    NP.set = c; NP.style = style; NP.picked = [...c.formats]; NP.details = c.details ? { ...DETAILS_DEFAULT } : null;
    const ev = Object.fromEntries(Object.entries(NP.event || {}).map(([k, v]) => [k, (v || '').trim()]).filter(([, v]) => v));
    if (Object.keys(ev).length) NP.details = { ...(NP.details || {}), event: ev };
    const p = { id: pid(), name: c.name, createdAt: Date.now(), updatedAt: Date.now(), coll: NP.coll || undefined, details: NP.details || undefined, theme: style !== 'blank' ? style : undefined, pieces: newPieces(NP.picked, style, NP.details), ...(NP.link || {}) };
    App.projects.push(p); Store.save(p);
    track('suite_personalised', { set: c.id, look: style, from: NP.from || 'suite' });
    openProject(p).then(() => { if (isPhone() && App.view === 'editor') setEdMode('personalise', { open: true }); });
  }

  // V2 (Dec 30): the top of Explore is a shop floor, not a list. A seasonal feature, the painted occasions, then the paper shop.
  // Pictures: Jana's own paintings only; the shop shelf shows her real First Edition cards.
  function shopFloor() {
    const d = new Date(), m = d.getMonth(), day = d.getDate(), nye = (m === 11 && day >= 26) || (m === 0 && day <= 6);
    const feat = nye ? { t: 'The New Year table.', art: J + 'landing-new-years-eve.webp', occ: 'seasons' } : { t: 'The supper table.', art: J + 'garden-supper.webp', occ: 'supper' };
    const toOcc = id => { NP.occ = id; NP.themed = false; NP.occFrom = 'explore'; track('occasion_picked', { occasion: id, from: 'explore' }); go('occasion'); };
    const feature = el('button', { type: 'button', class: 'ps-feature', onclick: () => toOcc(feat.occ) }, [
      el('img', { src: feat.art, alt: '', loading: 'eager', decoding: 'async' }), el('span', { class: 'ps-feature-t' }, [el('span', { text: feat.t }), el('span', { class: 'ps-arrow', 'aria-hidden': 'true', text: '→' })])]);
    const occs = el('div', { class: 'ps-occ-row', role: 'list' }, OCCASIONS.filter(o => o.art).map(o => el('button', { type: 'button', role: 'listitem', class: 'ps-occ', onclick: () => toOcc(o.id) }, [
      el('span', { class: 'ps-occ-pic' }, [el('img', { src: o.art, alt: '', loading: 'lazy', decoding: 'async' })]), el('span', { class: 'ps-occ-t', text: o.short || o.name.replace(/ or dinner party| and seasons/, '') })])));
    const out = [el('section', { class: 'jr-sec ps-floor' }, [feature, occs])];
    if (typeof Shop !== 'undefined') {
      const fe = Shop.ITEMS.filter(it => it.group === 'first-edition').slice(0, 3);
      out.push(el('section', { class: 'jr-sec' }, [el('button', { type: 'button', class: 'ps-shelf', onclick: () => Shop.open() }, [
        el('span', { class: 'ps-shelf-cards', 'aria-hidden': 'true' }, fe.map(it => el('img', { src: Shop.PAINTINGS[it.paint].src, alt: '', loading: 'lazy', decoding: 'async' }))),
        el('span', { class: 'ps-shelf-t' }, [el('b', { text: 'The paper shop' }), el('small', { text: 'Finished cards, ready to print' }), el('span', { class: 'ps-go', text: 'Browse →' })])])]));
    }
    return out;
  }

  // Explore: the library. Search, occasions, every suite, every kind of stationery, and the collections.
  function renderExplore() {
    const body = $('#new-body'); body.innerHTML = '';
    const results = el('div', { class: 'jr-results' });
    const paint = () => {
      const qq = (NP.q || '').trim().toLowerCase(), ww = qq.split(/\s+/).filter(Boolean), has = hay => ww.every(w => hay.toLowerCase().includes(w));
      results.innerHTML = '';
      const f = NP.xf || 'all';
      const occs = OCCASIONS.filter(o => !ww.length || has(o.name + ' ' + o.words));
      const sets = shownSets().filter(c => !ww.length || has([c.name, c.blurb, c.words, ...c.formats.map(id => FORMAT[id]?.name)].join(' ')));
      const fmts = ww.length ? FORMATS.filter(x => !x.hidden && has(x.name + ' ' + (x.size || ''))).slice(0, 24) : [];
      const cats = CATEGORIES.filter(c => !ww.length || has(c.name));
      if ((f === 'all' || f === 'occasions') && occs.length) results.append(el('section', { class: 'jr-sec' }, [el('h3', { class: 'jr-h3', text: 'Occasions' }), el('div', { class: 'jr-chips' }, occs.map(o => el('button', { type: 'button', class: 'chip', onclick: () => { NP.occ = o.id; NP.themed = false; go('occasion'); }, text: o.name })))]));
      if ((f === 'all' || f === 'suites') && sets.length) {
        // a few to start with; the rest one tap away (brief p.13: a few well-chosen beat a long catalogue)
        const few = !ww.length && f === 'all' && !NP.allSuites && sets.length > 6, list = few ? sets.slice(0, 6) : sets;
        results.append(el('section', { class: 'jr-sec' }, [el('h3', { class: 'jr-h3', text: 'Suites ready to personalise' }), el('div', { class: 'jr-suite-grid' }, list.map(c => suiteCard(c, 'explore'))),
          few ? el('button', { type: 'button', class: 'jr-link', onclick: () => { NP.allSuites = true; paint(); }, text: `Show all ${sets.length} suites` }) : null].filter(Boolean)));
      }
      if ((f === 'all' || f === 'formats') && (cats.length || fmts.length)) results.append(el('section', { class: 'jr-sec' }, [el('h3', { class: 'jr-h3', text: 'Formats' }),
        fmts.length ? el('div', { class: 'jr-chips' }, fmts.map(x => el('button', { type: 'button', class: 'chip', onclick: () => { openNew('new', x.cat); NP.picked = [x.id]; renderNew(); }, text: x.name }))) : null,
        el('div', { class: 'jr-fmt-grid' }, cats.map(c => el('button', { type: 'button', class: 'jr-fmt', onclick: () => openShelf(c.id) }, [el('img', { src: catArt(c.id), alt: '', loading: 'lazy', decoding: 'async' }), el('span', { text: c.name })])))].filter(Boolean)));
      if (f === 'all' && !ww.length) results.prepend(...shopFloor());
      if (f === 'all' && !ww.length) results.append(el('section', { class: 'jr-sec' }, [el('h3', { class: 'jr-h3', text: 'Collections and clubs' }), el('div', { class: 'jr-more' }, [
        el('button', { type: 'button', class: 'jr-row', onclick: () => Life.openClubs() }, [el('span', { text: 'Clubs' }), el('small', { text: 'Mail club, supper club and more' })]),
        el('button', { type: 'button', class: 'jr-row', onclick: () => { location.hash = 'ooh-butter'; openOohButter(); } }, [el('span', { text: 'Ooh Butter! table settings' }), el('small', { text: 'From the book' })]),
        el('button', { type: 'button', class: 'jr-row', onclick: () => { location.href = 'vision/'; } }, [el('span', { text: 'Vision board' }), el('small', { text: 'Your word and wishes' })])])]));
      if (!results.childElementCount) results.append(el('div', { class: 'jr-empty' }, [el('p', { text: `Nothing called “${NP.q}” yet.` }), el('div', { class: 'jr-chips' }, OCCASIONS.slice(0, 5).map(o => el('button', { type: 'button', class: 'chip', onclick: () => { NP.occ = o.id; go('occasion'); }, text: o.name })))]));
    };
    const filters = el('div', { class: 'jr-chips jr-filters', role: 'group', 'aria-label': 'Show' }, [['all', 'All'], ['occasions', 'Occasions'], ['suites', 'Suites'], ['formats', 'Formats']].map(([k, l]) => el('button', { type: 'button', class: 'chip' + ((NP.xf || 'all') === k ? ' on' : ''), 'aria-pressed': String((NP.xf || 'all') === k), onclick: e => { NP.xf = k; filters.querySelectorAll('.chip').forEach(b => { const on = b === e.currentTarget; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); }); paint(); }, text: l })));
    body.append(el('h1', { class: 'ps-display ps-explore-h', text: 'Find your kind of paper.' }), searchBox(NP.q || '', matchMedia('(max-width: 380px)').matches ? 'Search occasions and formats' : 'Search suites, occasions and formats', v => { NP.q = v; paint(); }), filters, results);
    paint();
  }

  function render() {
    $('#view-new').classList.toggle('pick-theme', false);
    document.body.dataset.npstep = NP.step;
    $('#np-name-row').hidden = true;
    $('.new-foot').hidden = true;
    $('#new-title').textContent = NP.step === 'explore' ? 'Explore' : 'New project';
    $('#new-title').hidden = NP.step !== 'start';
    $('#new-back').textContent = NP.step === 'start' || NP.step === 'explore' ? '← Back to studio' : NP.step === 'suite' && NP.from === 'home' ? '← Back to studio' : NP.step === 'suite' && NP.from === 'explore' ? '← Back to Explore' : NP.step === 'suite' && NP.occ ? `← ${occ(NP.occ)?.name || 'Back'}` : NP.step === 'occasion' && NP.occFrom === 'explore' ? '← Explore' : '← All occasions';
    navOn(NP.step === 'explore' ? 'explore' : 'new');
    ({ start: renderStart, occasion: renderOccasion, suite: renderSuite, explore: renderExplore })[NP.step]();
  }
  const STEPS = new Set(['start', 'occasion', 'suite', 'explore']);
  // Back follows the journey: suite -> occasion (or Explore) -> start -> studio
  function back() {
    if (NP.mode !== 'new') return false;
    if (NP.step === 'suite' && NP.from === 'home') { renderHome(); return true; }
    if (NP.step === 'suite') { go(NP.from === 'explore' ? 'explore' : NP.occ ? 'occasion' : 'start'); return true; }
    if (NP.step === 'occasion') { go(NP.occFrom === 'explore' ? 'explore' : 'start'); return true; }
    if (NP.step === 'pieces' && !NP.themed) { go('start'); return true; }
    if (NP.step === 'pieces' && NP.set && (NP.occ || NP.from === 'explore')) { go('suite'); return true; }
    if (NP.step === 'theme') { go('start'); return true; }
    return false;
  }
  function navOn(tab) { $$('#bottom-nav [data-tab]').forEach(b => b.classList.toggle('on', b.dataset.tab === tab)); }
  return { render, back, STEPS, OCCASIONS, navOn };
})();

function openExplore(filter) {
  openNew('new'); Object.assign(NP, { step: 'explore', xf: filter || 'all', q: '', from: 'explore', allSuites: false }); renderNew(); window.scrollTo(0, 0);
}
// a suite's own page, from the studio home or a link
function openSuitePage(c, from = 'home') {
  openNew('new'); Object.assign(NP, { set: c, style: c.style || 'garden', themed: false, from, step: 'suite' }); renderNew(); window.scrollTo(0, 0);
}
