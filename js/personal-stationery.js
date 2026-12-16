/* Personal stationery: your name on correspondence cards, letter paper, envelopes and seals, made as a set.
   The twelfth shelf in Start by format, so the home tiles sit in an even grid on phones (3 × 4).
   Why this one: letter writing and snail-mail clubs are coming back, and the 2026 forecasts put
   personalisation, type and monograms as the hero, and tactile paper at the top. People buy it
   as a set and come back for more when the cards run out. */

// first on their own shelf, ahead of the letter paper and envelopes it shares
FORMATS.unshift(
  { id: 'corrcard', cat: 'personal', kind: 'stack', name: 'Correspondence card', size: 'Flat · 159 × 108 mm · fits C6 envelopes', pose: 'lie',
    panels: FLAT(159, 108), hinges: [], roles: FR, paper: { min: 300, max: 400, rec: 350 }, copy: 'corrcard',
    guide: ['Write on the plain part under your name, and on the back if you need more room.'] },
  { id: 'deckledcard', cat: 'personal', kind: 'stack', name: 'Deckled correspondence card', size: 'Deckled edge · 159 × 108 mm', pose: 'lie',
    panels: FLAT(159, 108, 'deckle'), hinges: [], roles: FR, paper: { min: 300, max: 400, rec: 350 }, copy: 'corrcard' },
  { id: 'sealsticker', cat: 'personal', kind: 'stack', name: 'Envelope seal', size: 'Round sticker · 38 mm', pose: 'lie', sticker: true, oneSided: true,
    panels: FLAT(38, 38, 'circle'), hinges: [], roles: FR, paper: { min: 80, max: 160, rec: 120 }, copy: 'seal',
    guide: ['Press it over the point of the envelope flap once the card is inside.'] },
);
for (const id of ['corrcard', 'deckledcard', 'sealsticker']) FORMAT[id] = FORMATS.find(f => f.id === id);
PREMIUM.formats.push('deckledcard');

CATEGORIES.unshift({ id: 'personal', name: 'Personal stationery', blurb: 'Your name on correspondence cards, letter paper, envelopes and seals, made as a set', isNew: true });
CAT_ICON.personal = '<rect x="3" y="6" width="15" height="11" rx="1"/><path d="M6 9.5h7M6 12.5h4"/><path d="M15.5 20.5c1-2.5 3-6 5.5-8.5"/>';
CAT_ART.personal = 'personal';
for (const id of ['letter', 'envelope', 'minienvelope', 'liner', 'notepad', 'scallopnote', 'stampsticker'])
  if (FORMAT[id]) FORMAT[id].also = [...(FORMAT[id].also || []), 'personal'];

// The name sits at the top like engraving; the rest of the card is left for writing.
COPY.corrcard = {
  front: [['small', 0.16, 0.1, { fx: 0.5, h: 0.17 }], ['t', '{name}', 0.32, 'title', 26], ['line', 0.44, 0.18, { accent: true }]],
  rear: [['mark', 0.88, 0.04]],
};
COPY.seal = { front: [['frame', 2.5, 'dotted'], ['small', 0.4, 0.46, { h: 0.34 }], ['t', 'with love', 0.76, 'title', 7]] };

COLLECTIONS.splice(1, 0, { id: 'personal-set', name: 'Personal stationery set', blurb: 'Correspondence card, letter paper, envelope, liner and seal, all with your name',
  formats: ['corrcard', 'letter', 'envelope', 'liner', 'sealsticker'], style: 'poppy' });
