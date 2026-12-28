/* This week at Letterstage (Dec 2026): thank-you notes for after the presents, and a New Year's Eve party pack
   to sit beside the New Year's ticket place cards. Five new pieces (a thank-you note, a thank-you card for
   children to fill in, a midnight toast card, a countdown card and wish slips) and two ready-made sets.
   The pictures are our own, drawn in code in js/quirky.js; the two themes are in js/worlds.js. */
(() => {
  // the year being welcomed: from October on, that's next year
  const NY = (d => d.getMonth() >= 9 ? d.getFullYear() + 1 : d.getFullYear())(new Date());

  // a card for children: the gaps to fill on the left, a box to draw the present on the right
  function kidsLayout(f, st) {
    const d = blankDesign(st), r = roleRect(f, 'front'), b = roleRect(f, 'rear'), rule = PAL.cornflower, sm = st.small === 'star' ? 'sprig' : st.small;
    d.outside.items.push(txt('Thank you!', ...C(r, 0.32, 0.13), 'marker', 24, st.ink));
    for (const [t, y] of [['Dear', 0.29], ['thank you for the', 0.47], ['I like it because', 0.65], ['love from', 0.83]])
      d.outside.items.push(txt(t, ...C(r, 0.32, y), 'hand', 15, st.accent), shape('lines', ...C(r, 0.32, y + 0.085), r.w * 0.5, 0, rule, { n: 1, stroke: 0.4 }));
    d.outside.items.push(shape('rect', ...C(r, 0.775, 0.49), r.w * 0.36, r.h * 0.68, rule, { radius: 3, dash: true, stroke: 0.5 }),
      txt('draw it here', ...C(r, 0.775, 0.92), 'hand', 12, rule),
      img(sm, ...C(r, 0.93, 0.16), fitW(sm, r.w * 0.13, r.h * 0.2), { rot: 8 }));
    d.inside.items.push(img(st.art, ...C(b, 0.5, 0.42), fitW(st.art, b.w * 0.5, b.h * 0.5)),
      txt('a thank-you, made by hand', ...C(b, 0.5, 0.8), 'hand', 13, st.accent));
    return d;
  }
  const baseStack = LAYOUTS.stack;
  LAYOUTS.stack = (f, st) => f.layout ? f.layout(f, st) : baseStack(f, st);

  FORMATS.push(
    { id: 'thanksnote', cat: 'seasons', kind: 'stack', name: 'Thank-you note', size: 'A6 · 148 × 105 mm · fits C6 envelopes', pose: 'lie',
      panels: FLAT(148, 105), hinges: [], roles: FR, paper: { min: 250, max: 350, rec: 300 }, copy: 'thanksnote', also: ['cards'] },
    { id: 'kidsthanks', cat: 'seasons', kind: 'stack', name: 'Children’s thank-you card', size: 'Fill in and draw · A6 · 148 × 105 mm', pose: 'lie',
      panels: FLAT(148, 105), hinges: [], roles: FR, paper: { min: 200, max: 300, rec: 250 }, layout: kidsLayout, also: ['cards'],
      guide: ['Print one for each present. They fill in the gaps and draw what they got in the box.'] },
    { id: 'toastcard', cat: 'seasons', kind: 'stack', name: 'Midnight toast card', size: 'Ticket edge · 105 × 148 mm', pose: 'lie',
      panels: FLAT(105, 148, 'ticket'), hinges: [], roles: FR, paper: { min: 250, max: 350, rec: 300 }, copy: 'toastcard', also: ['table'],
      guide: ['Stand it by the glasses and ask whoever is nearest to read it out just before midnight.'] },
    { id: 'countdown', cat: 'seasons', kind: 'stack', name: 'Countdown card', size: 'Ticket edge · 105 × 148 mm', pose: 'lie',
      panels: FLAT(105, 148, 'ticket'), hinges: [], roles: FR, paper: { min: 250, max: 350, rec: 300 }, copy: 'countdown', also: ['table'],
      guide: ['The front counts down to midnight; the back has the plan for the evening, to change to yours.'] },
    { id: 'wishslip', cat: 'seasons', kind: 'stack', name: `${NY} wish slip`, size: 'Ticket edge · 90 × 55 mm', pose: 'lie',
      panels: FLAT(90, 55, 'ticket'), hinges: [], roles: FR, paper: { min: 160, max: 250, rec: 200 }, copy: 'wishslip', also: ['table'],
      guide: ['Give everyone a slip and a pencil. Fold the wishes into a jar and open it next New Year’s Eve.'] },
  );
  for (const id of ['thanksnote', 'kidsthanks', 'toastcard', 'countdown', 'wishslip']) FORMAT[id] = FORMATS.find(f => f.id === id);

  Object.assign(COPY, {
    thanksnote: { front: [['small', 0.2, 0.2, { fx: 0.86, h: 0.26 }], ['t', 'thank you', 0.2, 'title', 26], ['line', 0.33, 0.16, { accent: true }], ['lines', 0.68, 0.8, 0.42, 5]],
      rear: [['art', 0.44, 0.5, { h: 0.52 }], ['t', 'with love', 0.84, 'hand', 14, { accent: true }]] },
    toastcard: { front: [['small', 0.13, 0.2, { h: 0.13 }], ['t', 'A toast\nat midnight', 0.3, 'title', 24], ['line', 0.41, 0.16, { accent: true }],
      ['t', 'To old friends and new ones,\nand to the year just starting:\ngood news, good company\nand plenty of post.', 0.6, 'serif-italic', 13],
      ['t', 'RAISE YOUR GLASSES', 0.84, 'sans', 7, { ls: 0.3, accent: true }]],
      rear: [['art', 0.42, 0.6, { h: 0.42 }], ['t', `cheers to ${NY}`, 0.76, 'title', 20]] },
    countdown: { front: [['t', 'THE COUNTDOWN', 0.12, 'sans', 7.5, { ls: 0.3 }], ['art', 0.34, 0.5, { h: 0.26 }], ['t', '10 · 9 · 8 · 7 · 6\n5 · 4 · 3 · 2 · 1', 0.6, 'title', 20],
      ['t', `Happy ${NY}!`, 0.8, 'hand', 22, { accent: true }]],
      rear: [['t', 'Tonight', 0.13, 'title', 22], ['t', '8 PM  drinks\n9 PM  supper\n10.30 PM  games\n11.45 PM  fill your glass\nMIDNIGHT  the countdown', 0.36, 'serif', 12],
        ['small', 0.84, 0.16, { h: 0.14 }]] },
    wishslip: { front: [['t', 'ADMIT ONE WISH', 0.17, 'sans', 5.5, { ls: 0.3 }], ['t', `my wish for ${NY}`, 0.36, 'title', 13], ['lines', 0.7, 0.72, 0.3, 3]],
      rear: [['small', 0.42, 0.3, { h: 0.42 }], ['t', 'open next New Year’s Eve', 0.8, 'hand', 12, { accent: true }]] },
  });

  const sets = [
    { id: 'new-years-eve', name: 'New Year’s Eve party', blurb: `Invitation, countdown card, midnight toast card, ${NY} wish slips and place cards`, formats: ['invite', 'countdown', 'toastcard', 'wishslip', 'placecard'], style: 'w-nye',
      words: `new year new years new year’s eve nye midnight countdown toast cheers champagne party hogmanay wishes wish resolutions ${NY} place cards` },
    { id: 'thank-you', name: 'Thank-you notes', blurb: 'Thank-you card and note, a card for children to fill in, gift tag, envelope and seal', formats: ['bifold', 'thanksnote', 'kidsthanks', 'tag', 'envelope', 'sealsticker'], style: 'w-thanks',
      words: 'thank you thanks thank-you thankyou grateful gratitude gift gifts present presents note notes kids children child boxing day christmas birthday' },
  ].map(c => ({ ...c, formats: c.formats.filter(id => FORMAT[id]) }));
  // first in the sets from December to mid-January, at the end the rest of the year
  const now = new Date(), inSeason = now.getMonth() === 11 || (now.getMonth() === 0 && now.getDate() <= 15);
  if (inSeason) COLLECTIONS.unshift(...sets); else COLLECTIONS.push(...sets);
  window.NEW_YEAR = NY;
})();
