/* Letterstage Studio: the welcoming part of the home screen.
   "This month at Letterstage" (a few seasonal sets shown large, each with a small story), the first-visit hero,
   and the illustrated profile. The month's editions change by themselves; add or edit them in MONTHS. */
const Season = (() => {
  // title, story, theme, pieces, colour of the card, words on the front of a card
  // after Christmas: thank-you notes, and the party on the last night of the year
  const THANKS = ['Thank-you notes', 'Sit down with the list your mother used to make you write. The children get a card of their own to fill in and draw on.', 'w-thanks', ['bifold', 'kidsthanks', 'thanksnote', 'tag'], '#F4A6A0', 'thank you'];
  const NYE = ['New Year’s Eve at home', 'A countdown on the mantelpiece, a toast by the glasses, and everyone’s wish folded into a jar until next year.', 'w-nye', ['countdown', 'toastcard', 'wishslip', 'placecard'], '#2443A8', 'happy new year'];
  const MONTHS = [
    [['A letter for the dark evenings', 'The decorations are down and the house is quiet. A good month to write to someone you think of often.', 'w-fox', ['letter', 'envelope', 'postcard', 'stampsticker'], '#2C4636'],
      ['Soup on a Sunday', 'One pot, a short menu, and whoever can walk over.', 'w-sardine', ['invite', 'menu', 'placecard', 'coaster'], '#E2543A']],
    [['Valentines for everybody', 'Remember the shoebox with a slot cut in the lid? One for each friend, the neighbour and the dog.', 'w-swan', ['postcard', 'tag', 'sticker', 'envelope'], '#B9DCC8', 'be mine'],
      ['Pancake Tuesday', 'Lemon, sugar, and a race for the last one.', 'w-longdog', ['invite', 'menu', 'recipe', 'placecard'], '#F9DC8B']],
    [['The first warm Saturday', 'Windows open, radio on. Invite people before everyone’s weekends fill up.', 'w-sunrise', ['invite', 'menu', 'placecard', 'tag'], '#C9B6EC'],
      ['Seeds to swap', 'Saved in jam jars last autumn, posted to a friend with a garden.', 'w-cutouts', ['seedpacket', 'sticker', 'postcard', 'envelope'], '#EFA52F']],
    [['Rainy day post', 'For the afternoons when the garden has to wait.', 'w-snail', ['letter', 'envelope', 'postcard', 'stampsticker'], '#E2543A']],
    [['Breakfast for Mum', 'A wobbly tray, cold toast, and a card she’ll keep in a drawer for thirty years.', 'w-ribbon', ['bifold', 'menu', 'tag', 'envelope'], '#59612B', 'for you, Mum'],
      ['The street party', 'Trestle tables and someone’s uncle on the barbecue.', 'w-sunrise', ['invite', 'menu', 'nametag', 'tablenumber'], '#C9B6EC']],
    [['The long table', 'Candles in bottles, bare feet on the grass, nobody in a hurry to go home.', 'tomato', ['invite', 'menu', 'placecard', 'tablenumber'], '#B8331F'],
      ['Two swans say yes', 'A wedding suite for people who would rather smile than be formal.', 'w-swan', ['invite', 'rsvp', 'details', 'envelope'], '#B9DCC8']],
    [['Postcards home', 'Sand in the envelope, a stamp you had to queue for, and not quite enough room to write.', 'w-cat', ['postcard', 'letter', 'envelope', 'stampsticker'], '#E2543A', 'wish you were here'],
      ['Jam on the stove', 'Fourteen jars, purple fingers, and a label for each one.', 'w-sardine', ['jarlabel', 'jarlid', 'tag', 'recipe'], '#2443A8']],
    [['Tins on the beach', 'Bread, butter, sardines and a blanket that never lies flat.', 'w-sardine', ['invite', 'menu', 'bottlelabel', 'coaster'], '#2443A8'],
      ['The last week of summer', 'One more sleepover before the new shoes.', 'w-rocket', ['invite', 'nametag', 'bookmark', 'sticker'], '#2443A8']],
    [['New pencils', 'Name labels, a sharp point, and a seat by the window.', 'w-longdog', ['bookmark', 'sticker', 'notepad', 'planner-week'], '#F9DC8B'],
      ['Apples on the doorstep', 'Too many to eat, so everyone on the road gets a pie.', 'w-fox', ['tag', 'recipe', 'jarlabel', 'bagtopper'], '#2C4636']],
    [['A very polite haunting', 'Sheets with eye holes, a bowl by the door, and one brave fox.', 'w-fox', ['invite', 'bagtopper', 'tag', 'placecard'], '#2C4636', 'boo'],
      ['Leaves in a book', 'Press them now and find them again in ten years.', 'w-cutouts', ['bookmark', 'journalcard', 'letter', 'envelope'], '#EFA52F']],
    [['The table with the extra chairs', 'The piano stool counts as a chair, and the children get the wobbly one.', 'tomato', ['invite', 'menu', 'placecard', 'recipe'], '#B8331F'],
      ['The card list', 'Write them now, with the good pen, before December starts running.', 'w-merry', ['bifold', 'envelope', 'tag', 'sticker'], '#2C4636', 'merry & bright']],
    [['The merry menagerie', 'The box comes down from the loft. Someone untangles the lights, someone puts a jumper on the bear.', 'w-merry', ['bifold', 'envelope', 'tag', 'sticker', 'wrapping'], '#2C4636', 'merry & bright'],
      ['Biscuits for next door', 'Still warm, in a bag with a paper top, left on the step before anyone can say you shouldn’t have.', 'w-birthday', ['bagtopper', 'tag', 'recipe', 'jarlabel'], '#5C7A2E', 'for next door'],
      THANKS],
  ];
  const MONTH = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const artURL = k => 'data:image/svg+xml,' + encodeURIComponent(VECTOR_ART[k]?.svg || '');
  const art = (k, cls = '') => VECTOR_ART[k] ? el('img', { class: cls, src: artURL(k), alt: '', draggable: 'false' }) : null; // drawings made in code are left out (js/no-code-art.js)
  // Easter moves (22 March to 25 April), so its edition comes first in the five weeks before it, whichever month that is
  const EASTER = ['The egg hunt edit', 'Clues under the flowerpots, and one egg nobody finds until June.', 'w-easter', ['invite', 'tag', 'bagtopper', 'placecard'], '#A9BCEB', 'happy easter'];
  const easterDay = y => { const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), mo = Math.floor((h + l - 7 * m + 114) / 31), da = ((h + l - 7 * m + 114) % 31) + 1; return new Date(y, mo - 1, da); };
  const nearEaster = (now = new Date()) => { const days = (easterDay(now.getFullYear()) - new Date(now.getFullYear(), now.getMonth(), now.getDate())) / 864e5; return days >= 0 && days <= 35; };
  // from Boxing Day to New Year's Eve the party and the thank-yous lead December
  const afterChristmas = (d = new Date()) => d.getMonth() === 11 && d.getDate() >= 26;
  const monthList = m => m === new Date().getMonth() && nearEaster() ? [EASTER, ...MONTHS[m].slice(0, 2)] : m === 11 && afterChristmas() ? [NYE, THANKS] : MONTHS[m];
  const editions = (m = new Date().getMonth()) => monthList(m).filter(([, , style]) => !xmasAway('themes', style)).map(([title, story, style, formats, ground, greet]) => ({ title, story, style, formats: formats.filter(id => FORMAT[id]), ground, greet }));
  const thumbs = new Map();
  const designs = new Map(), designOf = (id, style, greet) => { const k = [id, style, greet].join(); if (!designs.has(k)) designs.set(k, buildDesign(FORMAT[id], style, greet ? { greet } : null)); return designs.get(k); };
  function piece(id, style, greet, px) {
    const k = [id, style, greet, px].join(); if (!thumbs.has(k)) {
      const f = FORMAT[id], c = thumbnail(f, designOf(id, style, greet), 'outside', px, false);
      // folded pieces show their front, the way they look on a table
      const r = f.kind === 'card' ? roleRect(f, 'cover') : f.kind === 'tent' ? roleRect(f, 'front') : f.kind === 'topper' ? roleRect(f, 'front') : null; let out = c;
      if (r) { const g = geom(f), a = c.width / g.W, b = c.height / g.H; out = document.createElement('canvas'); out.width = r.w * a; out.height = r.h * b; out.getContext('2d').drawImage(c, -r.x * a, -r.y * b); }
      thumbs.set(k, out.toDataURL());
    } return thumbs.get(k);
  }
  const start = e => { track('edition_started', { edition: e.title }); Life.makeFor({ formats: e.formats, style: e.style, name: e.title, title: e.title, greet: e.greet }); };
  function card(e, big) {
    const dark = isDark(e.ground), same = STYLES[e.style]?.bg?.toLowerCase() === e.ground.toLowerCase();
    return el('button', { type: 'button', class: 'ed-card' + (big ? ' big' : '') + (dark ? ' dark' : ''), style: `background:${e.ground}`, onclick: () => start(e) }, [
      el('span', { class: 'ed-fan' + (same ? ' lined' : ''), 'aria-hidden': 'true' }, e.formats.slice(0, big ? 4 : 3).map((id, i) => lazyImg({ class: 'f' + i, alt: '' }, () => piece(id, e.style, e.greet, big ? 460 : 320), () => ensureDesign(designOf(id, e.style, e.greet))))),
      el('span', { class: 'ed-words' }, [el('b', { text: e.title }), el('span', { text: e.story }), el('i', { text: 'Make it →' })])]);
  }
  // New Year: from Boxing Day to the end of January the vision board leads the month, as the big card
  const visionTime = (d = new Date()) => (d.getMonth() === 11 && d.getDate() >= 26) || d.getMonth() === 0;
  // after Christmas it follows the party and the thank-yous; from New Year's Day it leads, as the big card
  function visionCard(big) {
    const y = new Date().getMonth() === 11 ? new Date().getFullYear() + 1 : new Date().getFullYear();
    return el('a', { class: 'ed-card vision' + (big ? ' big' : ''), href: 'vision/', onclick: () => track('edition_started', { edition: 'vision board' }) }, [
      el('span', { class: 'vb-pic', 'aria-hidden': 'true' }, [el('img', { src: 'vision/sample-board.webp', alt: '', loading: 'lazy', width: 600, height: 848 })]),
      el('span', { class: 'ed-words' }, [el('b', { text: `Your ${y} vision board` }), el('span', { text: 'A word for the year and the things you want more of, on painted tiles with silver charms. Print it, or save it as your phone background.' }), el('i', { text: 'Make yours →' })])]);
  }
  // New Year: the vision board sits near the top of home, under the finished suites, from Boxing Day to the end of January
  function spot() {
    const box = $('#vision-spot'); if (!box) return; box.innerHTML = '';
    box.hidden = !!App.filter || !visionTime(); if (box.hidden) return;
    const y = new Date().getMonth() === 11 ? new Date().getFullYear() + 1 : new Date().getFullYear();
    box.append(el('a', { class: 'vs-card', href: 'vision/', onclick: () => track('edition_started', { edition: 'vision board', from: 'home spotlight' }) }, [
      el('span', { class: 'vs-pic', 'aria-hidden': 'true' }, [el('img', { src: 'vision/sample-board.webp', alt: '', width: 600, height: 848 })]),
      el('span', { class: 'vs-words' }, [el('small', { text: 'New year, new board' }), el('b', { text: `Your ${y} vision board` }),
        el('span', { text: 'A word for the year and the things you want more of, on painted tiles with silver charms.' }), el('i', { text: 'Make yours →' })])]));
  }
  // Dec 28 design standard: each feature is one quiet horizontal card, picture on the left, words on the right
  const dayMs = 864e5, daysTo = (m, d) => { const t = new Date(), now = new Date(t.getFullYear(), t.getMonth(), t.getDate()); let at = new Date(t.getFullYear(), m, d); if (at < now) at = new Date(t.getFullYear() + 1, m, d); return Math.round((at - now) / dayMs); };
  const countdown = n => n === 0 ? 'Tonight' : n === 1 ? 'Tomorrow' : `${n} days to go`;
  function feature(e) {
    const nye = e.style === 'w-nye', n = nye ? daysTo(11, 31) : null;
    const art = { 'w-nye': 'assets/studio/jana/new-years-eve.webp', 'w-thanks': 'assets/studio/jana/thank-you.webp' }[e.style]; // Jana's own paintings
    const go = () => start(e);
    return el('article', { class: 'mc' + (nye ? ' nye' : ''), onclick: go }, [
      art ? el('span', { class: 'mc-pic jana', 'aria-hidden': 'true' }, [el('img', { src: art, alt: '', width: 900, height: 600, loading: 'lazy', decoding: 'async' })])
        : el('span', { class: 'mc-pic art-slot', 'aria-hidden': 'true' }), // waits for Jana's own painting
      el('div', { class: 'mc-words' }, [el('h3', { text: e.title }), nye ? el('small', { class: 'mc-meta', text: countdown(n) }) : null,
        el('div', { class: 'mc-acts' }, [el('button', { type: 'button', class: 'link mc-go', onclick: ev => { ev.stopPropagation(); go(); }, text: 'Make it →' })])])]);
  }
  function visionFeature() {
    const y = new Date().getMonth() === 11 ? new Date().getFullYear() + 1 : new Date().getFullYear();
    return el('a', { class: 'mc vision', href: 'vision/', onclick: () => track('edition_started', { edition: 'vision board', from: 'this month' }) }, [
      el('span', { class: 'mc-pic', 'aria-hidden': 'true' }, [el('img', { src: 'vision/sample-board.webp', alt: '', loading: 'lazy', width: 600, height: 848 })]),
      el('div', { class: 'mc-words' }, [el('h3', { text: `Your ${y} vision board` }), el('span', { class: 'mc-go', text: 'Make yours →' })])]);
  }
  function clubFeature() {
    return el('a', { class: 'mc club', href: 'mail-club/' }, [
      el('span', { class: 'mc-pic', 'aria-hidden': 'true' }, [el('img', { src: 'assets/icons/cat-mailclub.webp', alt: '', loading: 'lazy', width: 300, height: 300 })]),
      el('div', { class: 'mc-words' }, [el('h3', { text: 'Start your own mail club' }), el('span', { class: 'mc-go', text: 'Explore the idea →' }), el('small', { class: 'mc-meta', text: 'Subscriptions coming later' })])]);
  }
  function month() {
    const box = $('#this-month'); if (!box) return; box.innerHTML = ''; box.hidden = !!App.filter; if (App.filter) return;
    // after Christmas: the New Year's Eve party (with the New Year reminder folded in), the vision board, the thank-yous, then the mail club
    const list = editions(), cards = list.map(feature);
    const head = el('div', { class: 'month-head sec-head' }, [el('h2', { class: 'proj-h', text: 'This month' }), el('span', { class: 'proj-n', text: MONTH[new Date().getMonth()] })]);
    if (document.body.classList.contains('simple-home')) { // the simpler home: one card, the vision board as one line under it
      const vy = new Date().getMonth() === 11 ? new Date().getFullYear() + 1 : new Date().getFullYear();
      box.append(head, el('div', { class: 'mc-list' }, cards.slice(0, 1)),
        visionTime() ? el('a', { class: 'link mc-line', href: 'vision/', text: `Your ${vy} vision board →` }) : null);
      return;
    }
    if (visionTime()) cards.splice(Math.min(1, cards.length), 0, visionFeature());
    box.append(head, el('div', { class: 'mc-list' }, [...cards, clubFeature()]));
  }
  // the New Year nudge from Important dates joins the New Year's Eve card instead of standing as a second module
  function merge() {
    const ls = $('#life-strip'), nye = $('#this-month .mc.nye'); if (!ls || !nye || ls.hidden || ls.dataset.holiday !== 'New Year') return;
    const acts = ls.querySelector('.ls-acts'); if (!acts) return;
    const box = nye.querySelector('.mc-acts'); box.replaceChildren(...acts.children);
    box.querySelectorAll('button').forEach(b => { const fn = b.onclick; b.onclick = ev => { ev.stopPropagation(); fn?.(ev); }; });
    box.querySelector('.btn')?.classList.add('sm');
    const t = ls.querySelector('p b')?.textContent || ''; if (/ready/i.test(t)) nye.querySelector('.mc-meta').textContent += ' · your card is ready';
    ls.hidden = true; ls.innerHTML = '';
  }
  // before there is a project of their own: say hello, and offer the three ways in
  function hero(cont) {
    cont.className = 'hello'; cont.removeAttribute('tabindex'); cont.onclick = cont.onkeydown = null;
    const way = (cls, pic, b, s, fn) => el('button', { type: 'button', class: 'way ' + cls, onclick: fn }, [art(pic), el('span', {}, [el('b', { text: b }), el('small', { text: s })])]);
    cont.append(el('div', { class: 'hello-card' }, [el('div', { class: 'hello-txt' }, [el('h2', { text: 'Make something personal.' }), el('p', { text: 'Cards, menus, labels and letters, designed here and held in someone’s hands.' }), el('button', { type: 'button', class: 'btn big', onclick: () => openNew('new'), text: 'Start a project' })]), art('q-dog', 'hello-pic')]),
      el('div', { class: 'ways' }, [way('w1', 'q-cake', 'Create', 'Pick a theme, then your pieces', () => openNew('new')), way('w2', 'q-leopard', 'Explore', 'Swaps, suppers and post with friends', () => Life.openClubs()), way('w3', 'q-moon', 'Plan', 'Birthdays, remembered in time', () => Life.openDates())]));
  }

  /* ---------- the profile: what is coming up, your clubs, then the plain links ---------- */
  const DPIC = { birthday: 'q-cake', anniversary: 'q-swan', holiday: 'q-bear', thanks: 'q-postbox', other: 'q-snail' }, CPIC = { mail: 'q-octopus', penpal: 'q-snail', swap: 'q-postbox', supper: 'q-sardines', book: 'q-mouse', craft: 'q-matisse', other: 'q-hare' };
  function profile() {
    track('profile_opened', {});
    const close = () => $('#life-dlg')?.close(), up = Life.upcoming(60).filter(x => !x.sent).slice(0, 3), clubs = Life.clubs();
    const moment = (cls, pic, h, t, btn, fn) => el('article', { class: 'moment ' + cls }, [el('div', {}, [el('h3', { text: h }), el('p', { text: t }), el('button', { type: 'button', class: 'btn sm', onclick: () => { close(); fn(); }, text: btn })]), art(pic)]);
    const cards = up.map((x, i) => x.type === 'club' ? moment('m' + i, CPIC[x.c.kind] || 'q-hare', x.c.name, `It’s ${Life.inWords(x.n)}. Get your pieces ready.`, x.made ? 'Open pieces' : 'Make pieces', () => Life.makeForClub(x.c))
      : moment('m' + i, DPIC[x.d.kind] || 'q-snail', x.d.title, `${cap(Life.inWords(x.n))}. ${Life.postWords(x)}`, x.made ? 'Open it' : 'Start now', () => Life.makeForDate(x)));
    if (!cards.length) cards.push(moment('m0', 'q-cake', 'Whose birthday is next?', 'Save the date, add it to your calendar and you’ll get a nudge in time to post.', 'Add a date', () => { Life.openDates(); Life.dateForm(); }));
    const item = (t, fn) => el('button', { type: 'button', class: 'prof-link', onclick: () => { close(); fn(); }, text: t });
    Life.dialog('Your account', [typeof Account !== 'undefined' ? Account.card(close) : null, el('h3', { class: 'prof-h', text: 'Your moments' }), el('div', { class: 'moments' }, cards), el('button', { type: 'button', class: 'link', onclick: () => { close(); Life.openDates(); }, text: 'See all dates' }),
      el('h3', { class: 'prof-h', text: 'Your clubs' }), el('div', { class: 'moments' }, [clubs.length ? moment('m3', CPIC[clubs[0].kind] || 'q-hare', clubs.length === 1 ? clubs[0].name : `${clubs[0].name} and ${clubs.length - 1} more`, 'See what’s next and who’s in.', 'Open clubs', () => Life.openClubs()) : moment('m3', 'q-hare', 'Better together', 'A supper club, a card swap, a pen pal. Start one, or borrow one of our ideas.', 'See club ideas', () => Life.openClubs())]),
      el('h3', { class: 'prof-h', text: 'Everything else' }), el('div', { class: 'prof-links' }, [...accountItems().map(([t, fn]) => fn ? item(t, fn) : el('p', { class: 'hint', text: t }))])]);
  }
  const cap = s => s[0].toUpperCase() + s.slice(1);
  const clear = () => thumbs.clear();
  return { month, merge, spot, visionTime, hero, profile, art, artURL, editions, DPIC, CPIC, clear };
})();
