/* Letterstage: links for the info pages. Edit these two lines to switch the buttons on.
   Paste a form link between the quotes (for example a Google Form "Send → link" URL).
   While a link is empty, its buttons say "Opens soon" and do nothing. */
window.LETTERSTAGE_LINKS = {
  signup: '',   // tester signup form
  contact: '',  // contact / feedback form (can be the same form as signup)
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
