/* Junk journal: a shelf in Start by format for collage journaling, the paper-craft habit that
   Michaels' 2026 Creativity Trend Report put at +63% in searches year on year. Pages, journaling
   cards and ticket ephemera to print, cut and glue in, made from the studio's paintings, plus the
   tags, stamps, mini envelopes and belly bands that already exist. Paper is used up as the journal
   grows, so it is bought again. */

FORMATS.unshift(
  { id: 'jjpage', cat: 'junkjournal', kind: 'stack', name: 'Junk journal page', size: 'A5 · 148 × 210 mm', pose: 'lie', oneSided: true,
    panels: FLAT(148, 210, 'deckle'), hinges: [], roles: FR, paper: { min: 100, max: 170, rec: 120 }, copy: 'jjpage',
    guide: ['Print on light paper so it folds into a signature, or glue it straight onto a journal page.'] },
  { id: 'journalcard', cat: 'junkjournal', kind: 'stack', name: 'Journaling card', size: '3 × 4 in · 76 × 102 mm', pose: 'lie',
    panels: FLAT(76, 102), hinges: [], roles: FR, paper: { min: 160, max: 300, rec: 220 }, copy: 'journalcard',
    guide: ['Tuck it into a pocket or glue it down, and write on the lines.'] },
  { id: 'ephticket', cat: 'junkjournal', kind: 'stack', name: 'Ephemera ticket', size: 'Ticket edge · 110 × 48 mm', pose: 'lie', oneSided: true,
    panels: FLAT(110, 48, 'ticket'), hinges: [], roles: FR, paper: { min: 120, max: 250, rec: 160 }, copy: 'ephticket' },
);
for (const id of ['jjpage', 'journalcard', 'ephticket']) FORMAT[id] = FORMATS.find(f => f.id === id);

CATEGORIES.push({ id: 'junkjournal', name: 'Junk journal', blurb: 'Collage pages, journaling cards, tickets, tags and stamps from our paintings, to print, cut and glue in', isNew: true });
CAT_ICON.junkjournal = '<rect x="5" y="3.5" width="12" height="17" rx="1.5"/><path d="M9 8h5M9 11h5"/><path d="M13 15l6-2 1.5 4-6 2z"/>';
CAT_ART.junkjournal = 'junkjournal';
for (const id of ['tag', 'archtag', 'stampsticker', 'sticker', 'bookmark', 'minienvelope', 'bellyband', 'ribbon', 'postcard', 'scallopnote'])
  if (FORMAT[id]) FORMAT[id].also = [...(FORMAT[id].also || []), 'junkjournal'];

COPY.jjpage = { front: [['art', 0.34, 0.86, { h: 0.5 }], ['t', 'little things', 0.67, 'hand', 26, { accent: true }], ['lines', 0.82, 0.7, 0.18, 4]] };
COPY.journalcard = { front: [['small', 0.13, 0.3, { h: 0.14 }], ['t', 'today I noticed', 0.28, 'hand', 15, { accent: true }], ['lines', 0.66, 0.78, 0.5, 7]],
  rear: [['art', 0.5, 0.86, { h: 0.86 }]] };
COPY.ephticket = { front: [['small', 0.5, 0.2, { fx: 0.2, h: 0.62 }], ['t', 'ADMIT ONE', 0.26, 'sans', 5.5, { ls: 0.3, fx: 0.6 }], ['t', 'the good days', 0.54, 'title', 15, { fx: 0.6 }], ['t', 'No. 0427', 0.78, 'serif-italic', 7, { accent: true, fx: 0.6 }]] };

const JJ_KIT = { id: 'junk-journal-kit', name: 'Junk journal kit', blurb: 'Collage page, journaling card, ticket, tag, stamp and a mini envelope to keep them in',
  formats: ['jjpage', 'journalcard', 'ephticket', 'tag', 'stampsticker', 'minienvelope'].filter(id => FORMAT[id]), style: 'folkmarket' };
COLLECTIONS.splice(2, 0, JJ_KIT);
