/* V2 "The Illustrated Print Shop" (Dec 30): Jana's rotating welcome and the art the Studio hero uses.
   Her handoff (Welcome_Rotation/README.md): one welcome component, six artwork variants, live text and buttons, the real
   wordmark, the app's own routes. One picture per visit, picked before it is drawn; Skip is always there; no timer.
   A deliberate new entry (a new browser session reaching the studio, or "Show the welcome again") moves the rotation on
   once. Re-renders, resizes and in-app moves never do. A link into the app or a reopened project skips the welcome.
   Only a small number is kept in this browser (letterstage.welcome.last.v1). Pictures: the six paintings she supplied. */
const PrintShop = (() => {
  const THEMES = [
    { id: 'lemon', title: ['Good things are', 'taking shape.'], label: 'Lemon letter', color: '#DCE8F7' },
    { id: 'birthday', title: ['Make a little', 'birthday magic.'], label: 'Birthday confetti', color: '#F6E1E7' },
    { id: 'lilac', title: ['Send a little', 'love.'], label: 'Special delivery', color: '#E9E1F2' },
    { id: 'garden', title: ['Gather round', 'the good things.'], label: 'Garden supper', color: '#E9EEDB' },
    { id: 'snail', title: ['Good mail.', 'Good days.'], label: 'Snail mail', color: '#F8E4D0' },
    { id: 'coast', title: ['Wish you', 'were here.'], label: 'Postcards from the coast', color: '#DFEBF2' },
  ].map((t, i) => ({ ...t, n: i, prefix: String(i + 1).padStart(2, '0') + '-' + t.id }));
  const KEY = 'letterstage.welcome.last.v1', OFF = 'letterstage.welcome.off', SESSION = 'letterstage.welcome.session';
  const q = new URLSearchParams(location.search);
  let mem = -1;
  const get = (store, k) => { try { return store.getItem(k); } catch { return null; } };
  const set = (store, k, v) => { try { store.setItem(k, v); } catch { } };
  function last() { const v = get(localStorage, KEY); if (v !== null && /^\d+$/.test(v) && +v < THEMES.length) return +v; return mem; }
  const peek = () => (last() + 1) % THEMES.length;
  function advance() { const n = peek(); mem = n; set(localStorage, KEY, String(n)); return n; }
  const src = (t, w) => `assets/welcome/${t.prefix}-${w}.webp`;
  const srcset = t => `${src(t, 640)} 640w, ${src(t, 840)} 840w`;
  // ?welcome shows it on every load (for review), ?nowelcome never
  const wanted = () => !q.has('nowelcome') && (q.has('welcome') || (!get(localStorage, OFF) && !get(sessionStorage, SESSION)));

  // The Studio hero takes the painting the last welcome showed (picked once, as the page loads), so the welcome that
  // opens next is always a different one. A brand new visitor's hero is the coast; their first welcome is the lemon letter.
  // Garden supper is full to its top edge, so the Studio's words would sit on the painting: the hero shows the lemon letter then.
  const HERO = (t => t.id === 'garden' ? THEMES[0] : t)(THEMES[last() < 0 ? 5 : last()]);

  // the selected welcome picture starts downloading as soon as the page knows it will show (one picture, never six)
  function preload() {
    if (!wanted() || location.hash) return;
    const t = THEMES[peek()], l = document.createElement('link');
    l.rel = 'preload'; l.as = 'image'; l.setAttribute('imagesrcset', srcset(t)); l.setAttribute('imagesizes', '(min-width: 600px) 560px, 100vw'); l.href = src(t, 640);
    document.head.appendChild(l);
  }

  let dlg = null;
  function build() {
    dlg = document.createElement('dialog'); dlg.id = 'ps-welcome'; dlg.className = 'ps-welcome'; dlg.setAttribute('aria-labelledby', 'ps-wel-h');
    document.body.appendChild(dlg);
    dlg.addEventListener('cancel', () => { set(sessionStorage, SESSION, '1'); track('welcome_skip', { how: 'escape' }); });
    return dlg;
  }
  function welcome(explicit = false) {
    if (!explicit && !wanted()) return false;
    const t = THEMES[advance()], d = dlg || build();
    const close = how => { set(sessionStorage, SESSION, '1'); track('welcome_' + how, { art: t.id }); if (d.open) d.close(); };
    d.innerHTML = '';
    const art = el('img', { class: 'ps-wel-art', alt: '', width: 840, height: 1822, decoding: 'async', fetchpriority: 'high', sizes: '(min-width: 600px) 560px, 100vw', srcset: srcset(t), src: src(t, 640) });
    art.addEventListener('error', () => { art.hidden = true; }, { once: true }); // the pastel paper and the words carry on alone
    const h = el('h1', { id: 'ps-wel-h', tabindex: '-1', autofocus: '' }, t.title.map(line => el('span', { text: line })));
    d.append(el('div', { class: 'ps-wel-card', 'data-theme': t.id, style: `--wel-paper:${t.color}` }, [
      el('header', { class: 'ps-wel-head' }, [el('span', { class: 'logo', role: 'img', 'aria-label': 'Letterstage' }), h]),
      el('div', { class: 'ps-wel-figure' }, [art]),
      el('div', { class: 'ps-wel-actions' }, [
        el('button', { type: 'button', class: 'ps-wel-btn primary', onclick: () => { close('personalise'); openNew('new'); }, text: 'Personalise a suite' }),
        el('button', { type: 'button', class: 'ps-wel-btn', onclick: () => { close('shop'); if (typeof Shop !== 'undefined') Shop.open(); }, text: 'Explore the paper shop' }),
        el('button', { type: 'button', class: 'ps-wel-skip', onclick: () => close('skip'), text: 'Skip' }),
        el('button', { type: 'button', class: 'ps-wel-off', onclick: () => { set(localStorage, OFF, '1'); close('off'); toast('The welcome won’t show at the start. You can bring it back from You.'); }, text: 'Don’t show this at the start' })])]));
    d.showModal(); // focus lands on the headline, so a screen reader starts there and no button looks pressed
    track('welcome_shown', { art: t.id, explicit });
    return true;
  }
  function again() { try { localStorage.removeItem(OFF); } catch { } welcome(true); }

  /* ---------- Studio: the hero picture and the paper shop shelves ---------- */
  function heroPic(img) {
    if (!img) return;
    if (typeof LANDING_HERO !== 'undefined' && LANDING_HERO) { if (img.getAttribute('src') !== LANDING_HERO) { img.removeAttribute('srcset'); img.src = LANDING_HERO; } return; }
    if (img.dataset.theme === HERO.id) return;
    img.dataset.theme = HERO.id; img.sizes = '(min-width: 761px) 460px, 100vw'; img.srcset = srcset(HERO); img.src = src(HERO, 640);
    // under a welcome that is about to open, the hero waits its turn for the network
    if (wanted() && !location.hash) img.setAttribute('fetchpriority', 'low');
    img.closest('.ps-hero')?.style.setProperty('--hero-paper', HERO.color);
    img.closest('.ps-hero')?.setAttribute('data-art', HERO.id);
  }
  // the two shelf tiles: a painting of hers that fits each, never the one the hero is showing
  function tileArt(kind) {
    const pick = kind === 'invitations' ? (HERO.id === 'garden' ? 'lilac' : 'garden') : (HERO.id === 'coast' ? 'snail' : 'coast');
    return THEMES.find(t => t.id === pick);
  }
  function tile(kind, label, onclick, href) {
    const t = tileArt(kind);
    return el(href ? 'a' : 'button', { class: 'shop-card ps-tile', 'data-art': t.id, ...(href ? { href } : { type: 'button' }), onclick }, [
      el('img', { src: src(t, 640), alt: '', width: 640, height: 1388, loading: 'lazy', decoding: 'async' }), el('span', { class: 'shop-label', text: label.replace(/ →$/, '\u00a0→') })]);
  }
  // Ready to print: her First Edition cards, as they stand in the shop, one tap to the card's own page
  function readyShelf() {
    if (typeof Shop === 'undefined') return null;
    const TINTS = ['#F5D9DC', '#FCEDB8', '#DDE9D7', '#E5E0F4', '#DCE7F7', '#F5D9DC', '#FCEDB8'];
    const list = Shop.ITEMS.filter(it => it.group === 'first-edition');
    return el('section', { class: 'ps-ready', id: 'ps-ready', 'aria-labelledby': 'ps-ready-h' }, [
      el('div', { class: 'sec-head' }, [el('h2', { class: 'proj-h', id: 'ps-ready-h', text: 'Ready to print' }), el('button', { type: 'button', class: 'link sec-link', onclick: () => { track('home_shop_all', {}); Shop.open(); }, text: 'The paper shop →' })]),
      el('div', { class: 'ps-ready-row', role: 'list' }, list.map((it, i) => el('button', { type: 'button', role: 'listitem', class: 'ps-ready-card', onclick: () => { track('home_shop_card', { card: it.id }); Shop.openItem(it.id); } }, [
        el('span', { class: 'ps-ready-pic', style: `--tint:${TINTS[i % TINTS.length]}` }, [el('img', { src: Shop.PAINTINGS[it.paint].src, alt: '', loading: 'lazy', decoding: 'async' })]),
        el('span', { class: 'ps-ready-t', text: it.name })])))]);
  }

  return { THEMES, HERO, welcome, again, preload, heroPic, tile, readyShelf, wanted };
})();
