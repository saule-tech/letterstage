/* Letterstage: links for the info pages. Edit these two lines to switch the buttons on.
   Paste a form link between the quotes (for example a Google Form "Send → link" URL).
   While a link is empty, its buttons say "Opens soon" and do nothing. */
window.LETTERSTAGE_LINKS = {
  signup: 'https://docs.google.com/forms/d/e/1FAIpQLSeZSyad_4khhYCaP0Nss4-7Pqx1tCudY4_1sbTa74U89k6X9w/viewform',   // tester feedback form (Google Form, answers go to the "Tester feedback (responses)" sheet)
  contact: 'https://docs.google.com/forms/d/e/1FAIpQLScADmLDM0o8FU4maLR73Ozsp8fMP_XE-_6FgvsFaH1ujtAkww/viewform',  // contact form (Google Form; each message is emailed to Jana by the "Letterstage contact form" Apps Script)
};

/* wires every <a data-link="signup|contact"> on the page */
document.addEventListener('DOMContentLoaded', () => {
  const L = window.LETTERSTAGE_LINKS || {};
  document.querySelectorAll('a[data-link]').forEach(a => {
    const url = (L[a.dataset.link] || '').trim();
    if (/^https:\/\//.test(url)) {
      a.href = url; a.target = '_blank'; a.rel = 'noopener';
      a.addEventListener('click', () => { try { window.umami?.track('form_opened', { form: a.dataset.link }); } catch { } });
    } else {
      a.removeAttribute('href'); a.classList.add('soon'); a.setAttribute('aria-disabled', 'true');
      a.textContent = a.dataset.soon || 'Opens soon';
    }
  });
});

/* Shared projects (invite someone to see and change a project). While these two are empty, sharing runs as a
   preview inside each browser and nothing leaves it. Fill them from the Supabase project's Settings > API page
   (the URL and the "anon public" key; that key is meant to be public) to switch real sharing on.
   The tables and rules it needs are in supabase/schema.sql. */
window.LETTERSTAGE_SHARE = {
  url: '',
  anonKey: '',
};

/* Paper shop sales. While verifyUrl is empty, or a card has no price and link here, every card stays free to print.
   To sell a card: make a Stripe Payment Link for it (Managed Payments on, tax code txcd_10505001 "Digital finished
   artwork, downloaded, permanent rights"), set its "after payment" redirect to
     https://letterstage.com/?bought={CHECKOUT_SESSION_ID}&card=<card id>
   and add a line below. verifyUrl is the purchase check in supabase/functions/verify-purchase (see supabase/README.md).
   Card ids are in js/shop.js (for example first-edition-thinking-of-you, new-years-eve-at-home, cocktail-hour). */
window.LETTERSTAGE_SHOP = {
  verifyUrl: '',
  cards: {
    // 'first-edition-thinking-of-you': { price: 'C$4', link: 'https://buy.stripe.com/...' },
  },
};
