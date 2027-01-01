/* Letterstage Studio — two tabs beside "Your projects":
   Clubs: three Letterstage clubs to join, then the clubs someone runs or belongs to (a mail club,
   pen pals, a supper club, a book club…) with their people, next date and pieces, and at the bottom
   a short form to ask Letterstage to build a club of their own.
   Important dates: birthdays, anniversaries and holidays to remember, with what to send for each and
   when to start. Letterstage reminds them with the bell, a line on the studio home and, if they like,
   their own calendar (a .ics file with alarms). Everything is kept in this browser, like collections. */

const Life = (() => {
  const CLUB_KEY = 'letterstage.clubs.v1', DATE_KEY = 'letterstage.dates.v1', ASK_KEY = 'letterstage.clubs.requests.v1';

  /* ---------- club ideas people can make themselves ----------
     Names, pieces and timing are a first draft for Jana to change. Letterstage doesn't run, bill or post
     clubs yet, so nothing here may say that it does: each idea starts a set to make, print and post. */
  const OFFICIAL = [
    { id: 'paper-garden', name: 'The Paper Garden', kind: 'mail', every: 'month', style: 'w-cutouts', art: 'mailclub',
      line: 'A themed set of paper to make and post every month.',
      about: 'Each month has a new flower theme. Everything matches, and a band keeps the set together in the envelope.',
      formats: ['letter', 'artprint', 'postcard', 'recipe', 'bookmark', 'envelope', 'bellyband'],
      arrives: 'The first week of each month', good: 'Anyone who loves getting real post', months: null },
    { id: 'card-box', name: 'The Card Box', kind: 'swap', every: 'quarter', style: 'w-parade', art: 'cards',
      line: 'Cards for the season ahead, ready before you need them.',
      about: 'Folded cards with envelopes, postcards and gift tags for the birthdays, thank-yous and holidays coming up that season.',
      formats: ['bifold', 'postcard', 'envelope', 'tag'],
      arrives: 'The start of March, June, September and December', good: 'Keeping a card on hand for every important date', months: [2, 5, 8, 11] },
    { id: 'pen-pal-post', name: 'The Pen Pal Post', kind: 'penpal', every: 'month', style: 'w-snail', art: 'wrap',
      line: 'Writing paper to keep you writing to the people you love.',
      about: 'Letter sheets, envelopes, a postcard and stamp stickers, with a short prompt each month to get the first line down.',
      formats: ['letter', 'envelope', 'postcard', 'stampsticker'],
      arrives: 'The middle of each month', good: 'Pen pals, long-distance friends and grandparents', months: null, day: 15 },
  ];
  const EVERY_WORDS = { week: 'Every week', '2weeks': 'Every two weeks', month: 'Every month', quarter: 'Every three months', year: 'Every year', once: 'Just once' };
  // the next post for a club someone joins: the 1st (or its day) of the next month that fits
  function officialNext(o, from = today()) {
    for (let i = 0; i < 14; i++) {
      const d = new Date(from.getFullYear(), from.getMonth() + i, o.day || 1);
      if (d > from && (!o.months || o.months.includes(d.getMonth()))) return d;
    }
    return null;
  }

  /* ---------- "Create your own club": where requests go ----------
     Like the mail club waitlist (mail-club/waitlist.js), this can send to a Google Form so the
     answers land in Jana's own sheet. Fill in the form's "formResponse" address and the entry number
     of each question to switch it on. While `form` is empty it runs in test mode: requests stay in
     this browser and nothing is sent anywhere. */
  const ASK = window.LETTERSTAGE_CLUB_REQUESTS || {
    form: '',
    fields: { kind: '', name: '', about: '', every: '', size: '', email: '' },
  };
  const askLive = /^https:\/\/docs\.google\.com\/forms\/.+\/formResponse$/.test((ASK.form || '').trim()) && !!ASK.fields?.email;
  const put = (box, ...kids) => box.append(...kids.filter(x => x != null && x !== false)); // append() writes out “null” for a missing part
  const read = k => { try { const v = JSON.parse(localStorage.getItem(k)); return Array.isArray(v) ? v : []; } catch { return []; } };
  const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { toast('Couldn’t save in this browser. Its storage may be full.'); return false; } };

  /* ---------- kinds of club ---------- */
  const KINDS = {
    mail: { name: 'Mail club', blurb: 'A letter, a print and a postcard you post each month', art: 'mailclub', style: 'poppy', every: 'month', when: 'Post day', make: 'Make this month’s set', set: () => COLLECTIONS.find(c => c.id === 'mail-club')?.formats || ['letter', 'postcard', 'envelope'] },
    penpal: { name: 'Pen pals', blurb: 'Letters back and forth with a friend or a few', art: 'wrap', style: 'provence', every: 'month', when: 'Letters due', make: 'Write a letter', set: () => ['letter', 'envelope', 'postcard', 'stampsticker'] },
    swap: { name: 'Card swap', blurb: 'Everyone makes cards, then you trade them', art: 'cards', style: 'blossom', every: 'quarter', when: 'Swap day', make: 'Make swap cards', set: () => ['bifold', 'postcard', 'envelope', 'tag'] },
    supper: { name: 'Supper club', blurb: 'Take turns hosting dinner at home', art: 'table', style: 'garden', every: 'month', when: 'Next supper', make: 'Set the table', set: () => ['invite', 'menu', 'placecard', 'tablenumber'] },
    book: { name: 'Book club', blurb: 'Read the same book, then meet to talk', art: 'editorial', style: 'atelier', every: 'month', when: 'Next meeting', make: 'Make bookmarks and the invite', set: () => ['bookmark', 'invite', 'newsletter'] },
    craft: { name: 'Craft night', blurb: 'Make jars, cards and journals together', art: 'gifting', style: 'folkmarket', every: 'month', when: 'Next night', make: 'Make the night’s pieces', set: () => ['invite', 'nametag', 'jarlabel', 'recipe'] },
    other: { name: 'Another club', blurb: 'Garden, choir, running, school: any group', art: 'desk', style: 'citrus', every: 'month', when: 'Next meet-up', make: 'Make pieces', set: () => ['invite', 'nametag', 'newsletter'] },
  };
  const KIND_ORDER = ['mail', 'penpal', 'swap', 'supper', 'book', 'craft', 'other'];
  const EVERY = [['week', 'Every week'], ['2weeks', 'Every two weeks'], ['month', 'Every month'], ['quarter', 'Every three months'], ['year', 'Every year'], ['once', 'Just once']];

  /* ---------- kinds of date ---------- */
  const DKINDS = {
    birthday: { name: 'Birthday', send: ['bifold', 'envelope'], style: 'w-birthday', what: 'card', greet: 'happy birthday' },
    anniversary: { name: 'Anniversary', send: ['bifold', 'envelope'], style: 'w-swan', what: 'card', greet: 'happy anniversary' },
    holiday: { name: 'Holiday', send: ['postcard', 'envelope', 'tag'], style: 'holiday', what: 'cards' },
    thanks: { name: 'Thank you', send: ['postcard', 'envelope'], style: 'w-snail', what: 'note', greet: 'thank you' },
    other: { name: 'Something else', send: ['bifold', 'envelope'], style: 'w-leopard', what: 'card' },
  };
  const SEND_CHOICES = ['bifold', 'postcard', 'gatefold', 'arch', 'butterfly', 'letter', 'tag', 'invite', 'envelope', 'stampsticker', 'wrapping'];
  const LEADS = [[3, '3 days before'], [7, '1 week before'], [14, '2 weeks before'], [21, '3 weeks before'], [30, '1 month before']];
  // when it goes in the post
  const POSTS = [[0, 'Give it by hand'], [3, '3 days before'], [5, '5 days before'], [7, '1 week before'], [10, '10 days before'], [14, '2 weeks before'], [21, '3 weeks before'], [28, '4 weeks before']];
  const postOf = d => d.post ?? (d.kind === 'holiday' ? 10 : 7);
  // Holidays with a fixed day, or a rule like "second Sunday in May" (Canada and the US)
  const HOLIDAYS = [
    { title: 'Valentine’s Day', month: 1, day: 14, style: 'w-swan', send: ['bifold', 'envelope'] },
    { title: 'Mother’s Day', rule: { month: 4, nth: 2, dow: 0 }, note: 'Canada and the US', style: 'w-ribbon', send: ['bifold', 'envelope'] },
    { title: 'Father’s Day', rule: { month: 5, nth: 3, dow: 0 }, note: 'Canada and the US', style: 'w-longdog', send: ['bifold', 'envelope'] },
    { title: 'Halloween', month: 9, day: 31, style: 'w-fox', send: ['tag', 'invite'] },
    { title: 'Christmas', month: 11, day: 25, style: 'w-merry', send: ['bifold', 'envelope', 'tag'] },
    { title: 'New Year', month: 0, day: 1, style: 'w-sunrise', send: ['postcard', 'envelope'] },
  ];

  /* ---------- dates ---------- */
  const DAY = 864e5;
  const today = () => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate()); };
  const parseISO = s => { const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(s || ''); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null; };
  const isoOf = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const daysBetween = (a, b) => Math.round((b - a) / DAY);
  const nthWeekday = (y, { month, nth, dow }) => { const first = new Date(y, month, 1).getDay(); return new Date(y, month, 1 + ((dow - first + 7) % 7) + (nth - 1) * 7); };
  // a date on a given year; 29 February is kept on 28 February in other years
  const onYear = (d, y) => d.rule ? nthWeekday(y, d.rule) : new Date(y, d.month, Math.min(d.day, new Date(y, d.month + 1, 0).getDate()));
  function nextOf(d, from = today()) {
    if (d.repeat === 'once') { const x = d.year ? new Date(d.year, d.month, d.day) : null; return x && x >= from ? x : null; }
    let x = onYear(d, from.getFullYear());
    if (x < from) x = onYear(d, from.getFullYear() + 1);
    return x;
  }
  const fmtDay = (d, opts = { weekday: 'short', day: 'numeric', month: 'short' }) => d.toLocaleDateString(undefined, opts);
  const fmtLong = d => d.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' });
  const inWords = n => n === 0 ? 'today' : n === 1 ? 'tomorrow' : n < 14 ? `in ${n} days` : n < 60 ? `in ${Math.round(n / 7)} weeks` : `in ${Math.round(n / 30.4)} months`;
  const ord = n => n + (n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');

  // a club's next date: the saved date, moved on by its rhythm until it isn't in the past
  function clubNext(c, from = today()) {
    let d = parseISO(c.next); if (!d) return null;
    let guard = 0;
    while (d < from && c.every !== 'once' && guard++ < 600) {
      if (c.every === 'week') d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 7);
      else if (c.every === '2weeks') d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 14);
      else d = new Date(d.getFullYear(), d.getMonth() + ({ month: 1, quarter: 3, year: 12 }[c.every] || 1), d.getDate());
    }
    return d < from ? null : d;
  }

  /* ---------- the list of everything coming up ---------- */
  function upcoming(horizon = 400) {
    const t = today(), out = [];
    for (const d of dates()) {
      const at = nextOf(d, t); if (!at) continue;
      const n = daysBetween(t, at); if (n > horizon) continue;
      const y = at.getFullYear(), sent = !!d.sent?.[y], lead = d.lead ?? 14;
      out.push({ type: 'date', d, at, n, y, sent, due: !sent && n <= lead, made: App.projects.find(p => p.forDate === d.id && p.forYear === y) });
    }
    for (const c of clubs()) {
      if (c.official) continue; // a Letterstage club arrives in the post; nothing to make for it
      const at = clubNext(c, t); if (!at) continue;
      const n = daysBetween(t, at); if (n > horizon) continue;
      out.push({ type: 'club', c, at, n, due: n <= 7, made: App.projects.find(p => p.club === c.id && p.forDay === isoOf(at)) });
    }
    return out.sort((a, b) => a.at - b.at);
  }
  const postDay = x => new Date(x.at.getFullYear(), x.at.getMonth(), x.at.getDate() - postOf(x.d));
  function postWords(x) {
    if (x.type !== 'date') return ''; if (!postOf(x.d)) return 'Give it by hand on the day.';
    const left = daysBetween(today(), postDay(x));
    return left > 0 ? `Post it by ${fmtDay(postDay(x), { weekday: 'long', day: 'numeric', month: 'short' })}.` : left === 0 ? 'Post it today.' : 'Post it as soon as you can, or give it by hand.';
  }
  const dueNow = () => upcoming(45).filter(x => x.due && !(x.type === 'club' && x.made));

  /* ---------- storage ---------- */
  const clubs = () => read(CLUB_KEY), dates = () => read(DATE_KEY);
  const saveClub = c => { const all = clubs().filter(x => x.id !== c.id); all.unshift(c); write(CLUB_KEY, all); };
  const saveDate = d => { const all = dates().filter(x => x.id !== d.id); all.unshift(d); write(DATE_KEY, all); };

  /* ---------- small pieces ---------- */
  // Playful Collector drawings for each kind of club (Dec 2026, in place of the watercolour shelf pictures)
  const PIC = { mailclub: 'q-octopus', wrap: 'q-snail', cards: 'q-postbox', table: 'q-sardines', editorial: 'q-mouse', gifting: 'q-matisse', desk: 'q-hare' };
  const art = key => el('img', { class: 'life-art', src: VECTOR_ART[PIC[key]] ? 'data:image/svg+xml,' + encodeURIComponent(VECTOR_ART[PIC[key]].svg) : `assets/icons/cat-${key}.webp`, alt: '', draggable: 'false' });
  // a Playful Collector drawing by name, for the coloured blocks on Clubs and Important dates (Dec 27 design)
  const q = (k, cls = '') => VECTOR_ART[k] ? el('img', { class: cls, src: 'data:image/svg+xml,' + encodeURIComponent(VECTOR_ART[k].svg), alt: '', draggable: 'false' }) : null;
  const OC_LOOK = { 'paper-garden': { ground: '#59612B', dark: true, pic: 'q-daisy' }, 'card-box': { ground: '#A9BCEB', pic: 'q-postbox' }, 'pen-pal-post': { ground: '#F4A6A0', pic: 'q-snail' } };
  const DATE_LOOK = { birthday: ['#F4A6A0', 'q-cake'], anniversary: ['#A9BCEB', 'q-swan'], holiday: ['#F9DC8B', 'q-bear'], thanks: ['#B9DCC8', 'q-postbox'], other: ['#F3E3C3', 'q-snail'] };
  const thumbCache = new Map();
  function pieceThumb(id, style, px = 120) {
    const f = FORMAT[id]; if (!f) return null;
    const k = `${id}:${style}:${px}`;
    if (!thumbCache.has(k)) { try { thumbCache.set(k, thumbnail(f, buildDesign(f, STYLES[style] ? style : 'garden'), 'outside', px, false).toDataURL()); } catch { thumbCache.set(k, null); } }
    const src = thumbCache.get(k);
    return src ? el('img', { class: 'life-thumb', src, alt: '' }) : null;
  }
  const names = ids => ids.map(id => FORMAT[id]?.name).filter(Boolean);
  const listWords = a => a.length <= 1 ? (a[0] || '') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
  const dateStyle = d => d.style && STYLES[d.style] ? d.style : DKINDS[d.kind]?.style || 'garden';
  const go = hash => { if (location.hash !== '#' + hash) history.replaceState(null, '', location.pathname + location.search + '#' + hash); };

  /* ---------- making pieces from a club or a date: the normal New project screen, already filled ---------- */
  // direct: the pieces are already picked for the occasion, so it opens straight on the card ("Add piece" is in the editor)
  function makeFor({ formats, style, name, event, link, title, greet, direct }) {
    openNew('new');
    Object.assign(NP, { step: 'pieces', themed: false, cat: 'popular', picked: formats.filter(id => FORMAT[id]), style: STYLES[style] ? style : 'garden', event: event || {}, details: greet ? { greet } : null, link });
    $('#new-title').textContent = title || 'New project';
    $('#np-name').value = name;
    if (direct && NP.picked.length) { createFromNew(); return; }
    renderNew();
  }
  // the card's words for a holiday ("happy new year"); Christmas keeps its look's own greeting
  const holidayGreet = title => /christmas/i.test(title) ? undefined : 'happy ' + title.toLowerCase();
  function makeForDate(item) {
    const { d, at, y } = item;
    if (item.made) { openProject(item.made); return; }
    const kind = DKINDS[d.kind] || DKINDS.other;
    track('date_pieces_started', { kind: d.kind });
    makeFor({ formats: d.send?.length ? d.send : kind.send, style: dateStyle(d), name: `${d.title} ${y}`, title: `For ${d.title}`,
      event: { occasion: d.title, date: fmtLong(at) }, link: { forDate: d.id, forYear: y }, greet: d.kind === 'holiday' ? (/christmas/i.test(d.title) ? undefined : 'happy ' + d.title.toLowerCase()) : kind.greet, direct: true });
  }
  function makeForClub(c) {
    const k = KINDS[c.kind] || KINDS.other, at = clubNext(c);
    const made = at && App.projects.find(p => p.club === c.id && p.forDay === isoOf(at));
    if (made) { openProject(made); return; }
    track('club_pieces_started', { kind: c.kind });
    const when = at ? (['week', '2weeks'].includes(c.every) ? fmtDay(at, { day: 'numeric', month: 'long' }) : fmtDay(at, { month: 'long', year: 'numeric' })) : '';
    makeFor({ formats: c.formats?.length ? c.formats : k.set(), style: c.style || k.style, name: when ? `${c.name} · ${when}` : c.name, title: `For ${c.name}`,
      event: { occasion: c.name, ...(at ? { date: fmtLong(at) } : {}), ...(c.role === 'run' && c.where ? { venue: c.where } : {}) },
      link: { club: c.id, ...(at ? { forDay: isoOf(at) } : {}) } });
  }

  /* ---------- the dialog shared by both tabs ---------- */
  function dialog(titleText, body, foot) {
    let dlg = $('#life-dlg');
    if (!dlg) { dlg = el('dialog', { id: 'life-dlg', 'aria-labelledby': 'life-dlg-title' }); document.body.append(dlg); }
    dlg.innerHTML = '';
    dlg.append(el('div', { class: 'dlg-head' }, [el('h2', { id: 'life-dlg-title', text: titleText }), el('button', { type: 'button', class: 'btn ghost sm', onclick: () => dlg.close(), text: 'Close' })]),
      el('div', { class: 'life-dlg-body' }, body), ...(foot ? [el('div', { class: 'life-dlg-foot' }, foot)] : []));
    if (!dlg.open) dlg.showModal();
    return dlg;
  }
  // a label for one box; a group (not a label) around chips, so a tap on the words doesn't press the first chip
  const field = (label, input, note) => {
    const one = input.matches?.('input, textarea, .select');
    return el(one ? 'label' : 'div', { class: 'field', ...(one ? {} : { role: 'group', 'aria-label': label }) }, [el('span', { text: label }), input, note ? el('small', { class: 'field-note', text: note }) : null]);
  };
  const selectBox = (opts, value, label) => el('div', { class: 'select' }, [el('select', { 'aria-label': label }, opts.map(([v, l]) => { const o = el('option', { value: v, text: l }); if (String(v) === String(value)) o.selected = true; return o; }))]);
  function chipPick(items, picked, multi, onChange) {
    const box = el('div', { class: 'life-chips', role: multi ? 'group' : 'radiogroup' });
    const draw = () => { box.innerHTML = ''; for (const [v, l] of items) { const on = multi ? picked.includes(v) : picked[0] === v; box.append(el('button', { type: 'button', class: 'chip' + (on ? ' on' : ''), 'aria-pressed': String(on), onclick: () => {
      if (multi) { const i = picked.indexOf(v); i >= 0 ? picked.splice(i, 1) : picked.push(v); } else picked.splice(0, picked.length, v);
      draw(); onChange && onChange(v);
    }, text: l })); } };
    draw(); return box;
  }

  /* ======================================================================
     Clubs tab
     ====================================================================== */
  function clubForm(c0 = {}, kindId) {
    const isNew = !c0.id, c = { id: pid(), members: [], ...clone(c0) };
    c.kind = c.kind || kindId || 'mail';
    c.role = c.role || (c.kind === 'mail' ? 'run' : 'member');
    const kind = [c.kind];
    const name = el('input', { type: 'text', value: c.name || '', placeholder: 'e.g. The Paper Garden', maxlength: 60, autocomplete: 'off' });
    const role = [c.role];
    const every = selectBox(EVERY, c.every || KINDS[c.kind].every, 'How often');
    const next = el('input', { type: 'date', value: c.next || isoOf(new Date(today().getFullYear(), today().getMonth() + 1, 1)) });
    const where = el('input', { type: 'text', value: c.where || '', placeholder: 'Optional: a home, a café, by post', maxlength: 80 });
    const people = el('textarea', { rows: 3, placeholder: 'One name per line, or separated by commas' }); people.value = (c.members || []).join('\n');
    const note = el('textarea', { rows: 2, placeholder: 'Optional: this month’s book, the theme, who’s hosting' }); note.value = c.note || '';
    const kindChips = chipPick(KIND_ORDER.map(k => [k, KINDS[k].name]), kind, false, k => { if (!c0.every) every.querySelector('select').value = KINDS[k].every; });
    const save = () => {
      const nm = name.value.trim();
      if (!nm) { name.focus(); name.setAttribute('aria-invalid', 'true'); toast('Give the club a name first.'); return; }
      Object.assign(c, { kind: kind[0], name: nm, role: role[0], every: every.querySelector('select').value, next: next.value || null, where: where.value.trim() || undefined,
        members: people.value.split(/[\n,]+/).map(s => s.trim()).filter(Boolean).slice(0, 200), note: note.value.trim() || undefined, updatedAt: Date.now() });
      if (isNew) { c.createdAt = Date.now(); c.style = KINDS[c.kind].style; track('club_added', { kind: c.kind, role: c.role }); }
      saveClub(c); $('#life-dlg').close(); openClubs(); toast(isNew ? `Added ${c.name} to your clubs` : 'Saved');
    };
    dialog(isNew ? 'Add a club' : `Edit ${c.name}`, [
      el('p', { class: 'new-sub', text: 'Add a club you run, or one you belong to. Kept in this browser, like your projects.' }),
      field('What kind of club', kindChips),
      field('Club name', name),
      field('You…', chipPick([['run', 'Run this club'], ['member', 'Belong to it']], role, false)),
      el('div', { class: 'life-2col' }, [field('Next date', next, 'Post day, swap day or the next meet-up'), field('How often', every)]),
      field('Where', where),
      field('People in the club', people, 'Names only. They’re used for place cards and name tags, and stay in this browser.'),
      field('Notes', note),
    ], [isNew ? null : el('button', { type: 'button', class: 'btn ghost', onclick: () => removeClub(c), text: c.role === 'run' ? 'Delete club' : 'Leave club' }), el('span', { class: 'grow' }),
      el('button', { type: 'button', class: 'btn', onclick: save, text: isNew ? 'Add club' : 'Save' })]);
    if (isNew) name.focus();
  }
  function removeClub(c) {
    const all = clubs(), i = all.findIndex(x => x.id === c.id); if (i < 0) return;
    all.splice(i, 1); write(CLUB_KEY, all); $('#life-dlg')?.open && $('#life-dlg').close(); openClubs();
    toast(`Removed ${c.name}`, { label: 'Undo', fn: () => { const a = clubs(); a.splice(i, 0, c); write(CLUB_KEY, a); openClubs(); } });
  }
  function clubDetail(c) {
    if (c.official) { const o = OFFICIAL.find(x => x.id === c.official); if (o) return officialDetail(o); }
    const k = KINDS[c.kind] || KINDS.other, at = clubNext(c), mine = App.projects.filter(p => p.club === c.id).sort((a, b) => b.updatedAt - a.updatedAt);
    const later = []; if (at) { let d = at; for (let i = 0; i < 3 && d; i++) { later.push(d); d = c.every === 'once' ? null : clubNext(c, new Date(d.getTime() + DAY)); } }
    dialog(c.name, [
      el('div', { class: 'club-hero' }, [art(k.art), el('div', {}, [el('p', { class: 'club-kind', text: `${k.name} · ${c.role === 'run' ? 'You run it' : 'You’re a member'}` }), c.note ? el('p', { class: 'new-sub', text: c.note }) : null])]),
      el('h3', { class: 'life-h3', text: 'Coming up' }),
      later.length ? el('ul', { class: 'club-dates' }, later.map(d => el('li', {}, [el('b', { text: fmtDay(d, { weekday: 'short', day: 'numeric', month: 'long' }) }), el('span', { text: `${k.when} · ${inWords(daysBetween(today(), d))}` })]))) : el('p', { class: 'new-sub', text: 'No date set. Edit the club to add one.' }),
      el('h3', { class: 'life-h3', text: `People (${c.members?.length || 0})` }),
      c.members?.length ? el('div', { class: 'life-people' }, c.members.map(m => el('span', { class: 'person', text: m }))) : el('p', { class: 'new-sub', text: 'No names yet.' }),
      el('h3', { class: 'life-h3', text: `Projects for this club (${mine.length})` }),
      mine.length ? el('div', { class: 'club-projs' }, mine.map(p => el('button', { type: 'button', class: 'club-proj', onclick: () => { $('#life-dlg').close(); openProject(p); } }, [
        p.pieces.some(x => x.design) ? el('img', { src: flatLay(p, 260, 195), alt: '' }) : el('span', { class: 'proj-empty', text: 'No pieces yet' }), el('b', { text: p.name }), el('small', { text: ago(p.updatedAt) })]))) : el('p', { class: 'new-sub', text: 'Nothing made yet.' }),
    ], [el('button', { type: 'button', class: 'btn ghost', onclick: () => clubForm(c), text: 'Edit club' }), el('span', { class: 'grow' }),
      el('button', { type: 'button', class: 'btn', onclick: () => { $('#life-dlg').close(); makeForClub(c); }, text: k.make })]);
  }
  function clubCard(c) {
    if (c.official) { const o = OFFICIAL.find(x => x.id === c.official); if (o) return joinedCard(c, o); }
    const k = KINDS[c.kind] || KINDS.other, at = clubNext(c), n = at ? daysBetween(today(), at) : null;
    const made = at && App.projects.find(p => p.club === c.id && p.forDay === isoOf(at)), count = App.projects.filter(p => p.club === c.id).length;
    const dots = el('button', { type: 'button', class: 'dots', 'aria-label': `More for ${c.name}`, text: '•••' });
    dots.onclick = e => { e.stopPropagation(); popMenu(dots, [['Open club', () => clubDetail(c)], ['Edit club', () => clubForm(c)], [c.role === 'run' ? 'Delete club' : 'Leave club', () => removeClub(c), 'danger']]); };
    const people = c.members || [];
    return el('article', { class: 'club-card', tabindex: 0, onclick: () => clubDetail(c), onkeydown: e => { if (e.key === 'Enter' && e.target === e.currentTarget) clubDetail(c); } }, [
      el('div', { class: 'club-top' }, [art(k.art), el('div', { class: 'club-txt' }, [el('h3', { text: c.name }), el('p', { class: 'club-kind' }, [k.name, el('i', { class: 'pill soft', text: c.role === 'run' ? 'You run it' : 'Member' })])]), dots]),
      el('dl', { class: 'club-facts' }, [
        el('div', {}, [el('dt', { text: k.when }), el('dd', { text: at ? `${fmtDay(at)} · ${inWords(n)}` : 'No date yet' })]),
        el('div', {}, [el('dt', { text: 'People' }), el('dd', { text: people.length ? listWords(people.length > 3 ? [...people.slice(0, 2), `${people.length - 2} more`] : people) : 'Just you so far' })]),
        el('div', {}, [el('dt', { text: 'Projects' }), el('dd', { text: count ? `${count} made` : 'None yet' })]),
      ]),
      el('div', { class: 'club-acts' }, [el('button', { type: 'button', class: 'btn sm', onclick: e => { e.stopPropagation(); makeForClub(c); }, text: made ? 'Open this month’s pieces' : k.make })]),
    ]);
  }
  /* ---------- the three Letterstage clubs ---------- */
  const joinedOf = o => clubs().find(c => c.official === o.id);
  const pieceWords = o => listWords(names(o.formats).map((n, i) => i ? n.toLowerCase() : n));
  function fan(o, n = 3, px = 120) {
    return el('div', { class: 'oc-fan', 'aria-hidden': 'true' }, o.formats.filter(id => id !== 'envelope' && id !== 'bellyband').slice(0, n).map(id => pieceThumb(id, o.style, px)).filter(Boolean));
  }
  function officialCard(o) {
    const mine = joinedOf(o), look = OC_LOOK[o.id] || { ground: '#F3E3C3', pic: 'q-hare' };
    return el('article', { class: 'oc-card pc' + (look.dark ? ' dark' : '') + (mine ? ' joined' : ''), style: `--ground:${look.ground}` }, [
      el('div', { class: 'oc-top' }, [fan(o, 3, 140), q(look.pic, 'oc-pic'), mine ? el('i', { class: 'pill oc-joined', text: '✓ Saved' }) : null]),
      el('div', { class: 'oc-body' }, [
        el('h3', { class: 'oc-name', text: o.name }),
        el('p', { class: 'oc-line', text: o.line }),
        el('p', { class: 'oc-chips' }, [el('span', { text: EVERY_WORDS[o.every] }), el('span', { text: `${o.formats.length} pieces` })]),
        el('div', { class: 'club-acts' }, [
          el('button', { type: 'button', class: 'btn sm', onclick: () => makeIdea(o), text: 'Make this set' }),
          el('button', { type: 'button', class: 'link', onclick: () => officialDetail(o), text: 'See what’s inside' }),
        ]),
      ]),
    ]);
  }
  function officialDetail(o) {
    const mine = joinedOf(o);
    track('club_official_opened', { club: o.id });
    dialog(o.name, [
      el('p', { class: 'oc-line', text: o.line }),
      el('p', { class: 'new-sub', text: o.about }),
      el('h3', { class: 'life-h3', text: 'What’s in it' }),
      el('div', { class: 'oc-pieces' }, o.formats.map(id => el('figure', {}, [pieceThumb(id, o.style, 150), el('figcaption', { text: FORMAT[id]?.name || id })]))),
      el('h3', { class: 'life-h3', text: 'How often' }),
      el('p', { class: 'new-sub', text: `${EVERY_WORDS[o.every]}. ${o.arrives} is a good time to post it.` }),
      el('h3', { class: 'life-h3', text: 'Good for' }),
      el('p', { class: 'new-sub', text: o.good + '.' }),
      el('p', { class: 'oc-preview', text: 'You design, print and post it yourself. Letterstage doesn’t run subscriptions or post anything yet.' }),
    ], [mine ? el('button', { type: 'button', class: 'btn ghost', onclick: () => leaveOfficial(o), text: 'Remove from My clubs' }) : null, el('span', { class: 'grow' }),
      el('button', { type: 'button', class: 'btn', onclick: () => { $('#life-dlg').close(); makeIdea(o); }, text: 'Make this set' })]);
  }
  function makeIdea(o) {
    track('club_idea_started', { club: o.id });
    const at = officialNext(o);
    makeFor({ formats: o.formats, style: o.style, name: at ? `${o.name} · ${fmtDay(at, { month: 'long', year: 'numeric' })}` : o.name, title: `Make ${o.name}` });
  }
  function leaveOfficial(o) { const c = joinedOf(o); if (c) { track('club_official_left', { club: o.id }); removeClub(c); } }
  function joinedCard(c, o) {
    const at = officialNext(o);
    return el('article', { class: 'club-card', tabindex: 0, onclick: () => officialDetail(o), onkeydown: e => { if (e.key === 'Enter' && e.target === e.currentTarget) officialDetail(o); } }, [
      el('div', { class: 'club-top' }, [art(o.art), el('div', { class: 'club-txt' }, [el('h3', { text: o.name }), el('p', { class: 'club-kind' }, ['Club idea', el('i', { class: 'pill soft', text: 'Saved' })])])]),
      el('dl', { class: 'club-facts' }, [
        el('div', {}, [el('dt', { text: 'Good time to post' }), el('dd', { text: at ? `${fmtDay(at)} · ${inWords(daysBetween(today(), at))}` : 'Not set' })]),
        el('div', {}, [el('dt', { text: 'What’s in it' }), el('dd', { text: pieceWords(o) })]),
      ]),
      el('div', { class: 'club-acts' }, [el('button', { type: 'button', class: 'btn sm ghost', onclick: e => { e.stopPropagation(); officialDetail(o); }, text: 'See what’s inside' })]),
    ]);
  }

  /* ---------- "Create your own club": a short request for the Letterstage team ---------- */
  const asks = () => read(ASK_KEY);
  function requestForm() {
    const box = el('section', { class: 'ask-box', id: 'club-ask', 'aria-labelledby': 'club-ask-h' });
    const kind = [], err = el('p', { class: 'ask-err', role: 'alert', hidden: true });
    const name = el('input', { type: 'text', placeholder: 'Optional: a name you like', maxlength: 60, autocomplete: 'off' });
    const about = el('textarea', { rows: 4, maxlength: 1200, placeholder: 'Who it’s for, what you’d love in the post or on the table, and anything else we should know' });
    const every = selectBox([['', 'Not sure yet'], ...EVERY.filter(([v]) => v !== 'once')], '', 'How often');
    const size = selectBox([['', 'Not sure yet'], ['2 to 10', 'A few friends (2 to 10)'], ['10 to 50', 'A small group (10 to 50)'], ['50 or more', 'A bigger community (50 or more)']], '', 'How many people');
    const email = el('input', { type: 'email', inputmode: 'email', autocomplete: 'email', placeholder: 'you@example.com', maxlength: 120 });
    const kinds = KIND_ORDER.map(k => [k, KINDS[k].name]).map(([k, n]) => [k, k === 'other' ? 'Something else' : n]);
    const fail = (msg, at) => { err.textContent = msg; err.hidden = false; at?.focus(); };
    const send = async () => {
      err.hidden = true;
      const mail = email.value.trim(), text = about.value.trim();
      if (!kind[0]) return fail('Pick the type of club first.', box.querySelector('.life-chips .chip'));
      if (!text) { about.setAttribute('aria-invalid', 'true'); return fail('Tell us a little about the club.', about); }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(mail)) { email.setAttribute('aria-invalid', 'true'); return fail('Please check your email address.', email); }
      const req = { id: pid(), kind: kind[0], kindName: kinds.find(([k]) => k === kind[0])[1], name: name.value.trim() || undefined, about: text,
        every: every.querySelector('select').value || undefined, size: size.querySelector('select').value || undefined, email: mail, at: Date.now(), sent: false };
      const btn = box.querySelector('.ask-send'); btn.disabled = true; btn.textContent = 'Sending…';
      if (askLive) {
        const f = ASK.fields, body = new URLSearchParams(), add = (k, v) => { if (f[k] && v) body.append(f[k], v); };
        add('kind', req.kindName); add('name', req.name); add('about', req.about); add('every', req.every && EVERY_WORDS[req.every]); add('size', req.size); add('email', req.email);
        try { await fetch(ASK.form.trim(), { method: 'POST', mode: 'no-cors', body }); req.sent = true; }
        catch { btn.disabled = false; btn.textContent = 'Send my club idea'; return fail('That didn’t go through. Please check your connection and try again.'); }
      }
      const all = asks(); all.unshift(req); write(ASK_KEY, all.slice(0, 50));
      track('club_request_sent', { kind: req.kind, live: askLive });
      openClubs(); $('#club-ask')?.scrollIntoView({ block: 'start', behavior: 'smooth' });
    };
    box.append(
      el('h2', { class: 'ask-h', id: 'club-ask-h', text: 'Create your own club' }),
      el('p', { class: 'life-lede', text: 'Want a club that isn’t here? Fill in the form and tell us what type of club you’d like to add. We’ll build it for you and email you to talk it through.' }),
      field('What type of club', chipPick(kinds, kind, false, () => { err.hidden = true; })),
      field('Club name', name),
      field('Tell us about it', about),
      el('div', { class: 'life-2col' }, [field('How often', every), field('How many people', size)]),
      field('Your email', email, 'We’ll use it only to talk to you about your club.'),
      err,
      el('div', { class: 'ask-foot' }, [el('button', { type: 'button', class: 'btn ask-send', onclick: send, text: 'Send my club idea' })]),
      askLive ? null : el('p', { class: 'oc-preview', text: 'This is a preview. Your request is saved on this device only, and nothing is sent.' }),
    );
    [about, email].forEach(x => x.addEventListener('input', () => x.removeAttribute('aria-invalid')));
    return box;
  }
  // until the club form is connected, ideas go through the contact form, which does reach Jana
  const contactURL = /^https:\/\//.test((window.LETTERSTAGE_LINKS?.contact || '').trim()) ? window.LETTERSTAGE_LINKS.contact.trim() : '';
  function contactBox() {
    return el('section', { class: 'ask-box pc-ask', id: 'club-ask', 'aria-labelledby': 'club-ask-h' }, [
      q('q-mouse', 'ask-pic'),
      el('h2', { class: 'ask-h', id: 'club-ask-h', text: 'Got an idea for a club?' }),
      el('p', { class: 'life-lede', text: 'Tell us what it is, who it’s for and what you’d love to make. We read every message.' }),
      el('div', { class: 'ask-foot' }, [el('a', { class: 'btn', href: contactURL, target: '_blank', rel: 'noopener', onclick: () => track('form_opened', { form: 'contact', from: 'clubs' }), text: 'Send us your idea' })]),
    ]);
  }
  function requestDone(last) {
    return el('section', { class: 'ask-box ask-done', id: 'club-ask', 'aria-labelledby': 'club-ask-h', tabindex: -1 }, [
      el('h2', { class: 'ask-h', id: 'club-ask-h', text: 'Thanks, we’ve got your club idea' }),
      el('p', { class: 'new-sub' }, [`Your ${last.name ? '“' + last.name + '” ' : ''}${last.kindName.toLowerCase()} request is with us. We’ll email `, el('b', { text: last.email }), ' to talk it through.']),
      last.sent ? null : el('p', { class: 'oc-preview', text: 'This is a preview. Your request is saved on this device only, and nothing was sent.' }),
      el('div', { class: 'ask-foot' }, [el('button', { type: 'button', class: 'btn ghost', onclick: () => { sessionStorage.setItem('letterstage.clubs.askAgain', '1'); openClubs(); $('#club-ask')?.scrollIntoView({ block: 'start' }); }, text: 'Ask for another club' })]),
    ]);
  }

  function openClubs() {
    show('clubs'); go('clubs'); refreshBadges();
    const v = $('#view-clubs'), list = clubs(); v.innerHTML = '';
    const order = { run: 0, member: 1 };
    list.sort((a, b) => (!!a.official - !!b.official) || (order[a.role] - order[b.role]) || ((clubNext(a)?.getTime() ?? 9e15) - (clubNext(b)?.getTime() ?? 9e15)));
    const last = asks()[0], again = sessionStorage.getItem('letterstage.clubs.askAgain');
    // the thank-you stays for the visit after a request; "Ask for another club" brings the form back
    const showDone = last && !again && Date.now() - last.at < 30 * 60e3;
    if (again) sessionStorage.removeItem('letterstage.clubs.askAgain');
    put(v, 
      el('section', { class: 'life-hero club-hero' }, [
        el('div', { class: 'lh-txt' }, [
          el('h1', { class: 'title studio-title', text: 'Clubs' }),
          el('p', { text: 'Paper clubs to run with your people. Start from one of ours, keep track of the ones you’re in, or tell us the club you wish existed.' }),
          el('div', { class: 'lh-acts' }, [el('button', { type: 'button', class: 'btn', onclick: () => clubForm(), text: '+ Add my club' }),
            el('button', { type: 'button', class: 'link', onclick: () => $('#club-ask')?.scrollIntoView({ block: 'start', behavior: 'smooth' }), text: 'Suggest a club' })]),
        ]),
        q('q-octopus', 'lh-pic'),
      ]),
      el('header', { class: 'life-sec-head oc-head' }, [el('h2', { class: 'proj-h', text: 'Club ideas to make yourself' }), el('span', { class: 'grow' }), el('small', { class: 'oc-swipe', text: 'Swipe for more' })]),
      el('div', { class: 'oc-grid pc-grid' }, OFFICIAL.map(officialCard)),
      el('p', { class: 'life-note', text: 'You print and post everything yourself. Letterstage doesn’t run subscriptions yet.' }),
      el('p', { class: 'life-note' }, ['Want Letterstage to handle subscribers and post one day? ', el('a', { href: 'mail-club/#waitlist', text: 'Join the mail club waitlist' }), '.']),
      el('header', { class: 'life-sec-head' }, [el('h2', { class: 'proj-h', text: 'My clubs' }), el('span', { class: 'grow' }), el('button', { type: 'button', class: 'btn sm ghost', onclick: () => clubForm(), text: '+ Add a club' })]),
      list.length ? el('div', { class: 'club-grid' }, list.map(clubCard))
        : el('div', { class: 'my-empty pc-empty' }, [q('q-hare', 'pe-pic'), el('div', {}, [el('b', { text: 'No clubs of your own yet' }), el('p', { text: 'Add a club you run or belong to, like pen pals or a supper club, and make its pieces from here.' })]),
          el('button', { type: 'button', class: 'btn sm ghost', onclick: () => clubForm(), text: '+ Add a club' })]),
      !askLive && contactURL ? contactBox() : showDone ? requestDone(last) : requestForm(),
    );
  }

  /* ======================================================================
     Important dates tab
     ====================================================================== */
  function dateForm(d0 = {}, preset) {
    const isNew = !d0.id, d = { id: pid(), kind: 'birthday', repeat: 'yearly', lead: 14, ...clone(d0), ...(preset || {}) };
    const kind = [d.kind], send = [...(d.send || DKINDS[d.kind].send)];
    const title = el('input', { type: 'text', value: d.title || '', placeholder: 'e.g. Mum’s birthday', maxlength: 60, autocomplete: 'off' });
    const t = today();
    const day = selectBox(Array.from({ length: 31 }, (_, i) => [i + 1, i + 1]), d.day || t.getDate(), 'Day');
    const month = selectBox(Array.from({ length: 12 }, (_, i) => [i, new Date(2027, i, 1).toLocaleDateString(undefined, { month: 'long' })]), d.month ?? t.getMonth(), 'Month');
    const year = el('input', { type: 'text', inputmode: 'numeric', value: d.year || '', placeholder: 'Optional', maxlength: 4, 'aria-label': 'Year' });
    const repeat = [d.repeat];
    const lead = selectBox(LEADS, d.lead, 'Remind me'), post = selectBox(POSTS, postOf(d), 'Post it');
    const note = el('textarea', { rows: 2, placeholder: 'Optional: an address, a gift idea, what you wrote last year' }); note.value = d.note || '';
    const sendBox = el('div');
    const drawSend = () => { sendBox.innerHTML = ''; sendBox.append(chipPick(SEND_CHOICES.filter(id => FORMAT[id]).map(id => [id, FORMAT[id].name]), send, true)); };
    drawSend();
    const kindChips = chipPick(Object.entries(DKINDS).map(([k, v]) => [k, v.name]), kind, false, k => { if (isNew && !preset) { send.splice(0, send.length, ...DKINDS[k].send); drawSend(); } });
    const ruled = !!d.rule;
    const save = () => {
      const tt = title.value.trim();
      if (!tt) { title.focus(); title.setAttribute('aria-invalid', 'true'); toast('Say what the date is for first.'); return; }
      const yr = parseInt(year.value, 10);
      const rep = repeat[0];
      if (rep === 'once' && !(yr > 1900)) { year.focus(); toast('Add the year for a date that happens once.'); return; }
      if (!send.length) { toast('Pick at least one thing to send.'); return; }
      Object.assign(d, { kind: kind[0], title: tt, repeat: rep, lead: Math.max(+lead.querySelector('select').value, LEADS.map(l => l[0]).find(n => n > +post.querySelector('select').value) || 30), post: +post.querySelector('select').value, send: [...send], note: note.value.trim() || undefined, updatedAt: Date.now() });
      if (!ruled) Object.assign(d, { day: +day.querySelector('select').value, month: +month.querySelector('select').value, year: yr > 1900 && yr < 2200 ? yr : undefined });
      if (isNew) { d.createdAt = Date.now(); track('date_added', { kind: d.kind, preset: !!preset }); }
      saveDate(d); $('#life-dlg').close(); openDates(); toast(isNew ? `Saved ${d.title}` : 'Saved');
    };
    dialog(isNew ? 'Add a date to remember' : `Edit ${d.title}`, [
      field('What it is', title),
      field('Kind of date', kindChips),
      ruled ? el('p', { class: 'new-sub', text: `${d.title} moves each year (${ord(d.rule.nth)} ${new Date(2024, 0, 7 + d.rule.dow).toLocaleDateString(undefined, { weekday: 'long' })} of ${new Date(2027, d.rule.month, 1).toLocaleDateString(undefined, { month: 'long' })}${d.note ? ', ' + d.note : ''}). Letterstage works out the day.` })
        : el('div', { class: 'life-3col' }, [field('Day', day), field('Month', month), field('Year', year, 'Shows their age or how many years')]),
      ruled ? null : field('Repeats', chipPick([['yearly', 'Every year'], ['once', 'Just once']], repeat, false)),
      field('What you’ll send', sendBox, 'Letterstage starts these pieces for you, in a look to match.'),
      field('Post it', post, 'We’ll show this as your posting day, here and in your calendar. You post it yourself: Letterstage can’t send it for you yet.'),
      field('Remind me to make it', lead, 'The bell and your studio home show it from then, always before your posting day.'),
      field('Notes', note),
    ], [isNew ? null : el('button', { type: 'button', class: 'btn ghost', onclick: () => removeDate(d), text: 'Delete date' }), el('span', { class: 'grow' }),
      el('button', { type: 'button', class: 'btn', onclick: save, text: isNew ? 'Save date' : 'Save' })]);
    if (isNew && !preset) title.focus();
  }
  function removeDate(d) {
    const all = dates(), i = all.findIndex(x => x.id === d.id); if (i < 0) return;
    all.splice(i, 1); write(DATE_KEY, all); $('#life-dlg')?.open && $('#life-dlg').close(); openDates();
    toast(`Deleted ${d.title}`, { label: 'Undo', fn: () => { const a = dates(); a.splice(i, 0, d); write(DATE_KEY, a); openDates(); } });
  }
  function markSent(item, on = true) {
    const d = dates().find(x => x.id === item.d.id); if (!d) return;
    d.sent = { ...(d.sent || {}) }; if (on) d.sent[item.y] = true; else delete d.sent[item.y];
    saveDate(d); if (on) track('date_marked_sent', { kind: d.kind });
    openDates(); if (on) toast(`Marked ${d.title} as sent`, { label: 'Undo', fn: () => markSent(item, false) });
  }

  function dateRow(item) {
    if (item.type === 'club') {
      const { c, at, n } = item, k = KINDS[c.kind] || KINDS.other;
      return el('article', { class: 'date-row club-row' + (item.due ? ' due' : '') }, [
        el('div', { class: 'date-badge' }, [el('b', { text: at.getDate() }), el('small', { text: fmtDay(at, { month: 'short' }) })]),
        el('div', { class: 'date-txt' }, [el('h3', {}, [c.name, el('i', { class: 'pill soft', text: 'Club' })]), el('p', { text: `${k.when} · ${fmtDay(at, { weekday: 'long' })} · ${inWords(n)}` })]),
        art(k.art),
        el('div', { class: 'date-acts' }, [el('button', { type: 'button', class: 'btn sm' + (item.made ? ' ghost' : ''), onclick: () => makeForClub(c), text: item.made ? 'Open pieces' : 'Make pieces' })]),
      ]);
    }
    const { d, at, n, y, sent, made } = item, k = DKINDS[d.kind] || DKINDS.other;
    const lead = d.lead ?? 14, startOn = new Date(at.getTime() - lead * DAY);
    const age = d.year && d.repeat !== 'once' && y - d.year > 0 ? (d.kind === 'birthday' ? `Turns ${y - d.year}` : d.kind === 'anniversary' ? `${ord(y - d.year)} anniversary` : null) : null;
    const status = sent ? 'Sent' : item.due ? (n === 0 ? 'It’s today' : 'Time to make it') : `Reminder on ${fmtDay(startOn, { day: 'numeric', month: 'short' })}`;
    const dots = el('button', { type: 'button', class: 'dots', 'aria-label': `More for ${d.title}`, text: '•••' });
    dots.onclick = () => popMenu(dots, [['Edit date', () => dateForm(d)], [sent ? 'Not sent yet' : 'Mark as sent', () => markSent(item, !sent)], ['Delete date', () => removeDate(d), 'danger']]);
    const [ground, pic] = DATE_LOOK[d.kind] || DATE_LOOK.other;
    return el('article', { class: 'date-row pc-row' + (item.due ? ' due' : '') + (sent ? ' sent' : '') }, [
      el('div', { class: 'date-stamp', style: `--ground:${ground}` }, [q(pic, 'ds-pic'), el('b', { text: at.getDate() }), el('small', { text: fmtDay(at, { month: 'short' }) })]),
      el('div', { class: 'date-txt' }, [el('h3', {}, [d.title, el('i', { class: 'pill soft', text: k.name })]),
        el('p', { text: [age, `${fmtDay(at, { weekday: 'long' })} · ${inWords(n)}`].filter(Boolean).join(' · ') }),
        el('p', { class: 'date-send' }, [el('span', { text: `Send: ${listWords(names(d.send || k.send))}` }), el('span', { class: 'date-status' + (item.due ? ' on' : ''), text: status }), sent ? null : el('span', { class: 'date-post', text: postWords(item) })])]),
      pieceThumb((d.send || k.send)[0], dateStyle(d)),
      el('div', { class: 'date-acts' }, [
        sent ? el('span', { class: 'sent-tick', text: '✓ Sent' }) : el('button', { type: 'button', class: 'btn sm' + (made ? ' ghost' : ''), onclick: () => makeForDate(item), text: made ? 'Open the ' + k.what : 'Make the ' + k.what }),
        !sent && made ? el('button', { type: 'button', class: 'link', onclick: () => markSent(item), text: 'Mark as sent' }) : null, dots]),
    ]);
  }

  function datesHero(all) {
    const next = all.find(x => x.type !== 'club' && !x.sent);
    const nk = next && (DKINDS[next.d.kind] || DKINDS.other);
    return el('section', { class: 'life-hero dates-hero' }, [
      el('div', { class: 'lh-txt' }, [
        el('h1', { class: 'title studio-title', text: 'Important dates' }),
        next ? el('div', { class: 'lh-next' }, [el('small', { text: next.due ? 'Time to make' : 'Coming up next' }), el('b', { text: next.d.title }),
          el('span', { text: `${fmtDay(next.at, { weekday: 'short', day: 'numeric', month: 'short' })} · ${inWords(next.n)}${postOf(next.d) && daysBetween(today(), postDay(next)) > 0 ? ' · post by ' + fmtDay(postDay(next), { weekday: 'short', day: 'numeric', month: 'short' }) : ''}` })])
          : el('p', { text: 'Birthdays, anniversaries and holidays, with what to send for each. Add them to your calendar and you’ll get a nudge in time to post.' }),
        el('div', { class: 'lh-acts' }, [
          next ? el('button', { type: 'button', class: 'btn cream', onclick: () => makeForDate(next), text: (next.made ? 'Open the ' : 'Make the ') + nk.what }) : null,
          el('button', { type: 'button', class: 'btn' + (next ? ' ghost-cream' : ' cream'), onclick: () => dateForm(), text: '+ Add a date' }),
          all.length ? el('button', { type: 'button', class: 'link life-ics', onclick: downloadICS, text: 'Add to my calendar' }) : null]),
      ]),
      q('q-moon', 'lh-pic'),
    ]);
  }
  function openDates() {
    show('dates'); go('dates'); refreshBadges();
    const v = $('#view-dates'); v.innerHTML = '';
    const all = upcoming(), due = all.filter(x => x.due && !x.sent), rest = all.filter(x => !due.includes(x));
    const have = new Set(dates().map(d => d.title));
    const groups = new Map();
    for (const x of rest) { const k = fmtDay(x.at, { month: 'long', year: 'numeric' }); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(x); }
    const past = dates().filter(d => d.repeat === 'once' && !nextOf(d));
    put(v, 
      datesHero(all),
      due.length ? el('section', { class: 'date-sec due-sec' }, [el('h2', { class: 'proj-h', text: `To make now (${due.length})` }), ...due.map(dateRow)]) : null,
      ...[...groups].map(([m, xs]) => el('section', { class: 'date-sec' }, [el('h2', { class: 'month-h', text: m }), ...xs.map(dateRow)])),
      !all.length ? el('div', { class: 'life-empty' }, [art('cards'), el('div', {}, [el('h2', { text: 'Nothing saved yet' }), el('p', { text: 'Add the birthdays and anniversaries you never want to miss. Each one says what to send. Add them to your calendar and you’ll get a nudge in time to post.' })])]) : null,
      el('h2', { class: 'proj-h life-sec', text: 'Add a holiday' }),
      el('div', { class: 'life-chips holiday-chips' }, HOLIDAYS.map(h => {
        const on = have.has(h.title);
        return el('button', { type: 'button', class: 'chip' + (on ? ' on' : ''), disabled: on || null, onclick: () => dateForm({}, { kind: 'holiday', title: h.title, month: h.month, day: h.day, rule: h.rule, note: h.note, style: h.style, send: h.send, lead: 21 }), text: (on ? '✓ ' : '+ ') + h.title });
      })),
      past.length ? el('details', { class: 'life-past' }, [el('summary', { text: `Past dates (${past.length})` }), ...past.map(d => el('p', {}, [`${d.title}, ${new Date(d.year, d.month, d.day).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' })} `, el('button', { type: 'button', class: 'link', onclick: () => removeDate(d), text: 'Delete' })]))]) : null,
      all.length ? el('p', { class: 'life-note', text: 'Reminders show on the bell and your studio home while Letterstage is open. “Add to my calendar” puts every date in your own calendar, with an alert on the reminder day.' }) : null,
    );
  }

  /* ---------- .ics for their own calendar: each date repeats, with an alert on the reminder day ---------- */
  async function downloadICS() {
    const esc = s => String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
    const ymd = d => isoOf(d).replace(/-/g, ''), stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
    const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Letterstage//Important dates//EN', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:Letterstage dates'];
    const ev = (uid, start, title, rrule, lead, what) => {
      const end = new Date(start.getTime() + DAY);
      L.push('BEGIN:VEVENT', `UID:${uid}@letterstage.com`, `DTSTAMP:${stamp}`, `DTSTART;VALUE=DATE:${ymd(start)}`, `DTEND;VALUE=DATE:${ymd(end)}`, `SUMMARY:${esc(title)}`);
      if (rrule) L.push(`RRULE:${rrule}`);
      L.push(`DESCRIPTION:${esc(what + ' Make it at letterstage.com')}`, 'BEGIN:VALARM', 'ACTION:DISPLAY', `TRIGGER:-P${lead}D`, `DESCRIPTION:${esc(title + ': ' + what)}`, 'END:VALARM', 'END:VEVENT');
    };
    const DOW = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];
    for (const d of dates()) {
      const at = nextOf(d); if (!at) continue;
      const k = DKINDS[d.kind] || DKINDS.other;
      const rrule = d.repeat === 'once' ? null : d.rule ? `FREQ=YEARLY;BYMONTH=${d.rule.month + 1};BYDAY=${d.rule.nth}${DOW[d.rule.dow]}` : 'FREQ=YEARLY';
      ev(d.id, at, d.title, rrule, d.lead ?? 14, `Send: ${listWords(names(d.send || k.send))}.`);
      // the posting day is its own entry; a date that moves each year gets this year's only
      if (postOf(d)) { const p = new Date(at.getFullYear(), at.getMonth(), at.getDate() - postOf(d)); if (p >= today()) ev(d.id + '-post', p, `Post: ${d.title}`, d.rule || d.repeat === 'once' ? null : 'FREQ=YEARLY', 1, 'Today is your posting day.'); }
    }
    for (const c of clubs()) {
      if (c.official) continue;
      const at = clubNext(c); if (!at) continue;
      const k = KINDS[c.kind] || KINDS.other;
      const rrule = { week: 'FREQ=WEEKLY', '2weeks': 'FREQ=WEEKLY;INTERVAL=2', month: 'FREQ=MONTHLY', quarter: 'FREQ=MONTHLY;INTERVAL=3', year: 'FREQ=YEARLY' }[c.every] || null;
      ev('club-' + c.id, at, `${c.name}: ${k.when.toLowerCase()}`, rrule, 7, `${k.make}.`);
    }
    L.push('END:VCALENDAR');
    const blob = new Blob([L.join('\r\n')], { type: 'text/calendar' });
    // the studio's own saver (js/print.js): Claude's download, the phone's share sheet, or a plain download
    const r = typeof saveFile === 'function' ? await saveFile('letterstage-dates.ics', blob) : (() => {
      const a = el('a', { href: URL.createObjectURL(blob), download: 'letterstage-dates.ics' });
      document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); return 'saved';
    })();
    if (r === 'declined' || r === 'inapp') return;
    if (r === 'unavailable' || r === 'failed') { toast('The calendar file couldn’t be saved from here. Try again, or open Letterstage in your browser.'); return; }
    track('dates_calendar_downloaded', { dates: dates().length, clubs: clubs().length });
    toast(r === 'shared' ? 'Pick Calendar to add the dates.' : 'Saved. Open the file to add the dates to your calendar.');
  }

  /* ---------- reminders: the bell, the sidebar counts and a line on the studio home ---------- */
  function refreshBadges() {
    const due = dueNow(), bell = $('#bell-btn');
    if (bell) { bell.querySelector('.bell-dot')?.remove(); if (due.length) bell.append(el('span', { class: 'bell-dot', text: due.length > 9 ? '9+' : due.length })); bell.setAttribute('aria-label', due.length ? `Notifications: ${due.length} date${due.length === 1 ? '' : 's'} coming up` : 'Notifications'); }
    const set = (sel, n) => { const b = $(sel); if (!b) return; b.querySelector('.count')?.remove(); if (n) b.append(el('span', { class: 'count', text: n })); };
    set('#side-clubs', clubs().length); set('#side-dates', due.filter(x => x.type === 'date').length || '');
  }
  function homeStrip() {
    refreshBadges();
    const box = $('#life-strip'); if (!box) return;
    box.innerHTML = ''; delete box.dataset.holiday; const due = dueNow(); box.hidden = !!App.filter; if (App.filter) return;
    // Season.art gives nothing while the code-drawn pictures are left out (js/no-code-art.js): show only the words then
    const say = (pic, title, rest, btn, fn, link, fn2) => { const art = Season.art(pic, 'ls-pic'); box.classList.toggle('no-pic', !art); box.append(...(art ? [art] : []), el('p', {}, [el('b', { text: title }), ' ' + rest]), el('div', { class: 'ls-acts' }, [el('button', { type: 'button', class: 'btn', onclick: fn, text: btn }), el('button', { type: 'button', class: 'link', onclick: fn2, text: link })])); };
    if (due.length) {
      const x = due[0], more = due.length > 1 ? ` ${due.length - 1} more coming up.` : '';
      if (x.type === 'club') say(Season.CPIC[x.c.kind] || 'q-hare', x.c.name, `${(KINDS[x.c.kind] || KINDS.other).when.toLowerCase()} is ${inWords(x.n)}.${more}`, 'Make pieces', () => makeForClub(x.c), 'See all dates', openDates);
      else say(Season.DPIC[x.d.kind] || 'q-snail', x.d.title, `is ${inWords(x.n)}. ${postWords(x)}${more}`, x.made ? 'Open it' : `Make the ${(DKINDS[x.d.kind] || DKINDS.other).what}`, () => makeForDate(x), 'See all dates', openDates);
      return;
    }
    // nothing saved is due: the next holiday in the coming four weeks, unless it is already saved
    const have = new Set(dates().map(d => d.title)), t = today();
    const h = HOLIDAYS.map(h => ({ h, at: nextOf(h, t) })).map(x => ({ ...x, n: daysBetween(t, x.at) })).filter(x => x.n <= 28 && !have.has(x.h.title)).sort((a, b) => a.n - b.n)[0];
    box.hidden = !h; if (!h) return;
    box.dataset.holiday = h.h.title;
    // already made for this holiday (this year): say it's ready and open it on its print sheet
    const yr = h.at.getFullYear(), made = App.projects.find(p => !p.example && ((p.forHoliday === h.h.title && p.forYear === yr) || p.name === `${h.h.title} ${yr}`));
    if (made) return say(/christmas/i.test(h.h.title) ? 'q-bear' : 'q-postbox', `Your ${h.h.title} ${/christmas/i.test(h.h.title) ? 'cards are' : 'card is'} ready.`,
      `${h.h.title} is ${inWords(h.n)}, so there’s still time to print and post.`, 'Print it', async () => { await openProject(made); setTimeout(() => { if (App.view === 'editor') openPrint(); }, 350); },
      'Make another', () => makeFor({ formats: h.h.send, style: h.h.style, name: `${h.h.title} ${yr}`, title: `For ${h.h.title}`, greet: holidayGreet(h.h.title), link: { forHoliday: h.h.title, forYear: yr } }));
    say(/christmas/i.test(h.h.title) ? 'q-bear' : 'q-postbox', h.h.title, `is ${inWords(h.n)}.${h.n > 6 ? ' Make the cards this week and post them as soon as you can.' : ' Still time for something given by hand.'}`, h.h.title === 'Christmas' ? 'Make the cards' : 'Make a card',
      () => makeFor({ formats: h.h.send, style: h.h.style, name: `${h.h.title} ${yr}`, title: `For ${h.h.title}`, greet: holidayGreet(h.h.title), link: { forHoliday: h.h.title, forYear: yr }, direct: true }), 'Remind me every year', () => { openDates(); dateForm({}, { kind: 'holiday', title: h.h.title, month: h.h.month, day: h.h.day, rule: h.h.rule, note: h.h.note, style: h.h.style, send: h.h.send, lead: 21 }); });
  }
  function bell() {
    const due = dueNow();
    if (due.length) openDates(); else toast(dates().length || clubs().length ? 'You’re all caught up. Nothing to make in the next few weeks.' : 'You’re all caught up. Save birthdays in Important dates and they’ll show here.');
  }

  return { makeFor, makeForDate, makeForClub, dialog, inWords, postWords, dateForm, openClubs, openDates, homeStrip, bell, refreshBadges, upcoming, dueNow, clubs, dates, nextOf, clubNext };
})();

// links into the tabs: letterstage.com/#clubs and /#dates
(function lifeRoutes() {
  const go = () => { Life.refreshBadges(); if (location.hash === '#clubs') Life.openClubs(); else if (location.hash === '#dates') Life.openDates(); };
  const ready = () => document.body.classList.contains('ready');
  if (ready()) go();
  else { const t = setInterval(() => { if (ready()) { clearInterval(t); go(); } }, 100); setTimeout(() => clearInterval(t), 20000); }
  window.addEventListener('hashchange', () => setTimeout(go, 60)); // after the editor has closed itself
})();
