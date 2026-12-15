/* Letterstage mail club waitlist.

   Where signups go: a Google Form, so the answers land in a Google Sheet that Jana owns, like the
   tester and contact forms. The page sends the answers to the form in the background, so people
   stay on Letterstage.

   To switch it on, fill in the form's "formResponse" address and the entry number of each question
   (open the form, ⋮ → Get pre-filled link, fill every answer, Get link: each answer shows as entry.123…).
   While `form` is empty the page runs in test mode: signups stay in this browser and nothing is sent. */
window.LETTERSTAGE_WAITLIST = window.LETTERSTAGE_WAITLIST || {
  // Jana's "Letterstage Mail Club waitlist" form (answers go to her private response sheet).
  form: 'https://docs.google.com/forms/d/e/1FAIpQLSfqq99IOcttVMDRVzMYIhCqRghoOsSDEssAFqdEckKdlan6NA/formResponse',
  // The plain form, offered if sending from the page fails.
  open: 'https://docs.google.com/forms/d/e/1FAIpQLSfqq99IOcttVMDRVzMYIhCqRghoOsSDEssAFqdEckKdlan6NA/viewform',
  fields: {
    email: 'entry.1388112480',  // "Email" (short answer)
    role: 'entry.1911143514',   // "Would you rather…" (multiple choice)
    pieces: 'entry.1613853755', // "What would you love in the post?" (checkboxes)
    price: 'entry.755315613',   // "What would feel fair for a monthly collection like this?" (multiple choice)
    link: 'entry.617114903',    // "Instagram, shop or website" (short answer)
    source: 'entry.43125730',   // "Source" (short answer): where they came from, filled in by the page
  },
};

(() => {
  const C = window.LETTERSTAGE_WAITLIST;
  const $ = s => document.querySelector(s);
  const form = $('#waitlist'), thanks = $('#thanks'), error = $('#error'), linkRow = $('#link-row');
  const live = /^https:\/\/docs\.google\.com\/forms\/.+\/formResponse$/.test((C.form || '').trim()) && !!C.fields?.email;
  const KEY = 'letterstage.mailclub.waitlist';
  const track = (name, data) => { try { window.umami?.track(name, data); } catch { } };
  const toast = msg => { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('on'), 2600); };

  // Where they came from (the campaign link's utm_source, or the site that sent them), for the sheet.
  const q = new URLSearchParams(location.search);
  const source = [q.get('utm_source'), q.get('utm_campaign'), q.get('ref')].filter(Boolean).join(' / ').slice(0, 120)
    || (document.referrer && !document.referrer.startsWith(location.origin) ? new URL(document.referrer).hostname : '') || 'direct';

  const showThanks = (test) => {
    form.hidden = true; thanks.hidden = false; $('#test-note').hidden = !test;
    thanks.focus(); thanks.scrollIntoView({ block: 'center', behavior: 'smooth' });
  };
  try { const done = JSON.parse(localStorage.getItem(KEY) || 'null'); if (done?.at) showThanks(!done.sent); } catch { }

  form.addEventListener('change', () => {
    const role = form.role.value;
    linkRow.hidden = !(role === 'Start my own mail club' || role === 'Both');
  });

  form.email.addEventListener('input', () => { error.hidden = true; });

  let started = false;
  form.addEventListener('input', () => { if (!started) { started = true; track('mailclub_waitlist_started'); } }, { once: true });

  form.addEventListener('submit', async e => {
    e.preventDefault();
    const email = form.email.value.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      error.textContent = 'Please check your email address.'; error.hidden = false; form.email.focus(); return;
    }
    error.hidden = true;
    const role = form.role.value, price = form.price.value;
    const pieces = [...form.querySelectorAll('[name=pieces]:checked')].map(x => x.value);
    const link = linkRow.hidden ? '' : form.link.value.trim();
    const btn = form.querySelector('button[type=submit]'); btn.disabled = true; btn.textContent = 'Joining…';

    if (live) {
      const f = C.fields, body = new URLSearchParams();
      body.append(f.email, email);
      if (f.role && role) body.append(f.role, role);
      if (f.pieces) pieces.forEach(p => body.append(f.pieces, p));
      if (f.price && price) body.append(f.price, price);
      if (f.link && link) body.append(f.link, link);
      if (f.source) body.append(f.source, source);
      try {
        // Google Forms doesn't answer cross-site requests, so this can only tell that the request went out.
        await fetch(C.form.trim(), { method: 'POST', mode: 'no-cors', body });
      } catch {
        btn.disabled = false; btn.textContent = 'Join the waitlist';
        error.textContent = 'That didn’t go through. Please check your connection and try again';
        if (/^https:\/\/docs\.google\.com\/forms\//.test(C.open || '')) {
          const a = document.createElement('a'); a.href = C.open; a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'join on our Google Form';
          error.append(', or ', a, '.');
        } else error.append('.');
        error.hidden = false;
        track('mailclub_waitlist_failed'); return;
      }
    }
    try { localStorage.setItem(KEY, JSON.stringify({ at: Date.now(), sent: live })); } catch { }
    // Counted in Umami without the email: what they'd do, what they'd pay, how many pieces they picked.
    track('mailclub_waitlist_joined', { role: role || 'not said', price: price || 'not said', pieces: pieces.length, source, test: !live });
    showThanks(!live);
  });

  $('#share').addEventListener('click', async () => {
    const url = location.origin + location.pathname, text = 'Start your own mail club on Letterstage';
    track('mailclub_waitlist_shared');
    if (navigator.share) { try { await navigator.share({ title: text, url }); return; } catch { return; } }
    try { await navigator.clipboard.writeText(url); toast('Link copied'); } catch { toast(url); }
  });
})();
