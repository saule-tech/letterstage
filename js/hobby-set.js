/* Hobby: a shelf in Start by format for hosting hobby nights (painting, knitting, book club, games…).
   The shelf holds the pieces a host makes in the studio (invitation, name tags, place cards, table
   numbers, bookmarks), and a painted banner that opens the activity sheet maker at hobby/, where
   colouring pages, word searches, bingo and more download as one PDF. letterstage.com/#hobby opens the shelf. */

CATEGORIES.push({ id: 'hobby', name: 'Hobby night', blurb: 'Colouring pages, word searches and activity sheets for hobby nights, plus the invitations, name tags and place cards to host one', isNew: true });
CAT_ICON.hobby = '<path d="M14.5 4.5l5 5L9 20H4v-5z"/><path d="M12.5 6.5l5 5"/><circle cx="6.5" cy="6.5" r="2.5"/>';
CAT_ART.hobby = 'hobby';
for (const id of ['invite', 'wavyinvite', 'rsvp', 'nametag', 'placecard', 'tablenumber', 'menu', 'bookmark', 'artprint', 'postcard', 'tag', 'notepad', 'sticker'])
  if (FORMAT[id]) FORMAT[id].also = [...(FORMAT[id].also || []), 'hobby'];

COLLECTIONS.push({ id: 'hobby-night', name: 'Hobby night set', blurb: 'Invitation, name tags, place cards, table numbers and a bookmark to take home',
  formats: ['invite', 'nametag', 'placecard', 'tablenumber', 'bookmark'].filter(id => FORMAT[id]), style: 'garden' });

document.head.append(Object.assign(document.createElement('style'), { textContent: `
  .hobby-band { display: grid; grid-template-columns: 112px 1fr auto; gap: 18px; align-items: center; background: #FFFFFF; border: 1px solid #DCE3F2; color: #13286B; border-radius: 18px; padding: 14px 20px 14px 14px; margin: 4px 0 18px; text-decoration: none; }
  .hobby-band img { width: 112px; height: auto; }
  .hobby-band b { display: block; font: italic 500 24px/1.1 "Cormorant Garamond", Georgia, serif; margin-bottom: 3px; }
  .hobby-band small { display: block; font-size: 13.5px; line-height: 1.45; color: #4b5274; }
  .hobby-band .go { background: #183DA4; color: #fff; border-radius: 12px; padding: 11px 16px; font-weight: 600; font-size: 14px; white-space: nowrap; }
  @media (max-width: 760px) { .hobby-band { grid-template-columns: 76px 1fr; padding: 12px; } .hobby-band img { width: 76px; } .hobby-band .go { grid-column: 1 / -1; text-align: center; } }
` }));

// On the Hobby shelf, the activity sheets come first: a painted banner above the pieces.
const renderNewBeforeHobby = renderNew;
renderNew = function () {
  renderNewBeforeHobby();
  if (NP.step === 'theme' || NP.cat !== 'hobby') return;
  const grid = document.querySelector('#new-body .pick-grid'); if (!grid) return;
  const band = el('a', { class: 'hobby-band', href: 'hobby/', onclick: () => track('hobby_sheets_opened', { from: 'shelf' }) }, [
    el('img', { src: catArt('hobby'), alt: '' }),
    el('span', {}, [el('b', { text: 'Activity sheets for the night' }), el('small', { text: 'Colouring pages from our paintings, word searches, crosswords, bingo, trivia and more for 11 kinds of hobby night. Pick what you want and download one PDF on A4 or US Letter.' })]),
    el('span', { class: 'go', text: 'Make activity sheets →' }),
  ]);
  grid.before(band, el('h2', { class: 'new-h2 sm', text: 'And the pieces to host it' }));
};
