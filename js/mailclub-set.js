/* Mail club set: a ready-made set in the normal New project screen, for people trying out mail clubs.
   The waitlist page (mail-club/) sends people here with letterstage.com/#mail-club after they join.
   It opens New project with the set picked, so they choose a look, add or drop pieces, then make
   it in the editor like any other project: photos, details, patterns and their own words. */

// Two pieces a monthly club needs that the studio didn't have yet.
FORMATS.push(
  { id: 'artprint', cat: 'cards', also: ['editorial'], kind: 'stack', name: 'Art print', size: '5 × 7 in · 127 × 178 mm', pose: 'lie',
    panels: FLAT(127, 178), hinges: [], roles: FR, paper: { min: 250, max: 350, rec: 300 }, copy: 'artprint' },
  { id: 'bellyband', cat: 'wrap', kind: 'stack', name: 'Belly band', size: 'Wraps a 5 × 7 in stack · 280 × 50 mm', pose: 'lie', oneSided: true,
    panels: FLAT(280, 50), hinges: [], roles: FR, paper: { min: 90, max: 120, rec: 100 }, copy: 'bellyband' },
);
for (const id of ['artprint', 'bellyband']) FORMAT[id] = FORMATS.find(f => f.id === id);

// A Mail club shelf in Start by format, next to Cards and Invitations: the pieces a month is made of.
CATEGORIES.push({ id: 'mailclub', name: 'Mail club', blurb: 'Letters, art prints, postcards, bookmarks and the envelope and band that hold them', isNew: true });
CAT_ICON.mailclub = '<rect x="3" y="7" width="18" height="13" rx="1.5"/><path d="M3.5 8l8.5 6 8.5-6"/><rect x="15" y="3" width="5" height="5.5" rx=".6"/>';
CAT_ART.mailclub = 'mailclub';
for (const id of ['letter', 'artprint', 'postcard', 'recipe', 'bookmark', 'envelope', 'bellyband', 'liner', 'newsletter', 'tag', 'stampsticker', 'compliment'])
  if (FORMAT[id]) FORMAT[id].also = [...(FORMAT[id].also || []), 'mailclub'];

COPY.artprint = {
  front: [['frame', 6, 'line'], ['art', 0.42, 0.72, { h: 0.6 }], ['t', 'Iceland poppy', 0.83, 'title', 18], ['t', 'Papaver nudicaule', 0.9, 'serif-italic', 10]],
  rear: [['t', 'Issue no. 1', 0.46, 'serif-italic', 11], ['t', 'PRINTED FOR OUR MAIL CLUB', 0.54, 'sans', 5.5, { ls: 0.25 }]],
};
COPY.bellyband = {
  front: [['small', 0.5, 0.08, { fx: 0.1, h: 0.7 }], ['t', 'OUR MAIL CLUB · ISSUE NO. 1', 0.5, 'sans', 8, { ls: 0.3 }], ['small', 0.5, 0.08, { fx: 0.9, h: 0.7 }]],
};

COLLECTIONS.unshift({ id: 'mail-club', name: 'Mail club set', blurb: 'Letter, art print, postcard, recipe card, bookmark, envelope and belly band for one month',
  formats: ['letter', 'artprint', 'postcard', 'recipe', 'bookmark', 'envelope', 'bellyband'], style: 'poppy' });

function openMailClubSet() {
  const set = COLLECTIONS.find(c => c.id === 'mail-club');
  history.replaceState(null, '', location.pathname + location.search);
  openNew('new');
  Object.assign(NP, { step: 'pieces', set, cat: 'mailclub', picked: [...set.formats], style: set.style, details: null });
  $('#new-title').textContent = 'Your mail club set';
  $('#np-name').value = 'My mail club · Issue 1';
  renderNew();
  track('mailclub_set_opened', {});
}

(function waitForStudio() {
  const go = () => { if (location.hash === '#mail-club') openMailClubSet(); };
  const ready = () => document.body.classList.contains('ready');
  if (ready()) go();
  else { const t = setInterval(() => { if (ready()) { clearInterval(t); go(); } }, 100); setTimeout(() => clearInterval(t), 20000); }
  window.addEventListener('hashchange', go);
})();
