/* Paper shop: buying a finished card (Dec 31, test copy).
   A card is for sale only when js/site-config.js gives it a price and a Stripe payment link AND gives the purchase check
   (verifyUrl). Until then every card stays free to print, exactly as before, so this file changes nothing on its own.
   ?shoptest shows the whole journey with example prices and a pretend checkout: nothing is sent anywhere and nothing
   is charged.
   The journey: the buyer types their details, presses Buy, pays on Stripe's own checkout page, and comes back to
   letterstage.com/?bought=<checkout session>&card=<card id>. The purchase check asks Stripe whether that checkout was
   paid (the secret key lives in the check, never in the site), then the card is theirs on this device: the details they
   typed are put back and Download makes the print file in the browser, as for a free card. */
const ShopBuy = (() => {
  const CFG = window.LETTERSTAGE_SHOP || {};
  const TEST = /[?&]shoptest\b/.test(location.search);
  // Example prices for the test copy only. Which cards are paid and what they cost are Jana's choice.
  // Jana picked Stripe (Dec 31). Cocktail hour stays out until its "M.K." initials come off.
  const TEST_CARDS = {
    'first-edition-thinking-of-you': { price: 'C$4' },
    'new-years-eve-at-home': { price: 'C$4' },
    'painted-thank-you': { price: 'C$4' },
    'garden-supper-set': { price: 'C$9' }, // Jan 1: Jana tests a finished set at about C$9 beside single cards at C$4
  };
  const KEY_BOUGHT = 'letterstage.bought', KEY_PENDING = 'letterstage.shop.pending';
  const read = k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch { return null; } };
  const write = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch { } };

  // a card's sale, or null when the card is free to print
  function saleOf(id) {
    if (TEST) return TEST_CARDS[id] ? { ...TEST_CARDS[id], test: true } : null;
    const c = (CFG.cards || {})[id], verify = (CFG.verifyUrl || '').trim();
    if (!c || !verify || !/^https:\/\/buy\.stripe\.com\//.test(c.link || '') || !c.price) return null;
    return { price: c.price, link: c.link };
  }
  const bought = () => read(KEY_BOUGHT) || {};
  const owns = id => !!bought()[id] && (TEST || !String(bought()[id].s).startsWith('test_'));
  const needsBuying = id => !!saleOf(id) && !owns(id);
  const anyForSale = ids => ids.some(id => saleOf(id));

  // Buy: keep what they typed, then go to the checkout
  function start(it, vals, sheet) {
    const sale = saleOf(it.id); if (!sale) return;
    write(KEY_PENDING, { id: it.id, vals, sheet, at: Date.now() });
    track('shop_buy_started', { card: it.id, kind: it.set ? 'set' : 'card', price: sale.price, test: !!sale.test });
    if (sale.test) return testCheckout(it, sale);
    const u = new URL(sale.link); u.searchParams.set('client_reference_id', it.id);
    location.href = u.toString();
  }

  // the pretend checkout for ?shoptest: it only stands in for Stripe's page, and comes back the way Stripe would
  function testCheckout(it, sale) {
    const back = () => { dlg.close(); dlg.remove(); };
    const pay = () => {
      const u = new URL(location.href);
      u.hash = ''; u.searchParams.set('bought', 'test_' + Math.random().toString(36).slice(2, 10)); u.searchParams.set('card', it.id);
      location.replace(u.toString());
    };
    const dlg = el('dialog', { class: 'sb-test', 'aria-labelledby': 'sb-test-h' }, [
      el('div', { class: 'sb-test-in' }, [
        el('p', { class: 'sb-flag', text: 'Test checkout. Nothing is charged.' }),
        el('h2', { id: 'sb-test-h', text: 'Stripe’s checkout opens here' }),
        el('p', { text: `On the live site this is Stripe’s own payment page, with Apple Pay, Google Pay and cards. ${it.name}, ${sale.price}.` }),
        el('div', { class: 'sb-actions' }, [
          el('button', { type: 'button', class: 'btn', text: `Pay ${sale.price} (test)`, onclick: pay }),
          el('button', { type: 'button', class: 'btn ghost', text: 'Cancel', onclick: back })])])]);
    dlg.addEventListener('close', () => dlg.remove());
    document.body.append(dlg); dlg.showModal();
  }

  // Back from the checkout: ?bought=<session>&card=<id>. Returns true when it handled the page.
  function handleReturn() {
    const q = new URLSearchParams(location.search), session = q.get('bought'), card = q.get('card');
    if (!session) return false;
    // tidy the address first, so a reload or a shared link doesn't run the check again
    q.delete('bought'); q.delete('card');
    const rest = q.toString();
    history.replaceState(null, '', location.pathname + (rest ? '?' + rest : ''));
    const pending = read(KEY_PENDING), id = card || pending?.id;
    if (!id || typeof Shop === 'undefined' || !Shop.ITEMS.some(it => it.id === id)) { Shop?.open?.(); return true; }
    const vals = pending && pending.id === id ? pending.vals || {} : {};
    if (pending?.sheet) App.sheet = pending.sheet;
    Shop.openItem(id, vals, { checking: true });
    checkPaid(session, id).then(ok => {
      if (ok) { const b = bought(); b[id] = { s: session, at: Date.now() }; write(KEY_BOUGHT, b); write(KEY_PENDING, null); track('shop_bought', { card: id, kind: id.endsWith('-set') ? 'set' : 'card' }); }
      Shop.openItem(id, vals, ok ? { thanks: true } : { failed: true });
    });
    return true;
  }
  // ask the purchase check whether this checkout was paid, and for this card
  async function checkPaid(session, id) {
    if (TEST) return /^test_[a-z0-9]+$/.test(session);
    const verify = (CFG.verifyUrl || '').trim();
    if (!verify || !/^cs_(live|test)_[A-Za-z0-9]+$/.test(session)) return false;
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const r = await fetch(verify, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ session }) });
        if (r.ok) { const d = await r.json(); if (d.paid && d.card === id) return true; if (d.paid === false && d.final) return false; }
      } catch (e) { console.warn('purchase check', e); }
      await new Promise(res => setTimeout(res, 1500 * (attempt + 1)));
    }
    return false;
  }

  return { TEST, saleOf, owns, needsBuying, anyForSale, start, handleReturn };
})();
