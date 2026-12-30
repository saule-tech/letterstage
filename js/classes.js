/* Classes on the home page (draft, Dec 2026). Nothing shows unless the draft switch is on:
   open the studio once with ?classes to turn it on in that browser, or ?classes=off to turn it off.
   Classes: The Help-Yourself Table (classes/help-yourself-table/) and The European Menu (classes/european-menu/). */
(function () {
  const FLAG = 'letterstage.classes';
  let on = false;
  try {
    const q = new URLSearchParams(location.search);
    if (q.has('classes')) { if (q.get('classes') === 'off') localStorage.removeItem(FLAG); else localStorage.setItem(FLAG, 'on'); }
    on = localStorage.getItem(FLAG) === 'on';
  } catch (e) { }
  if (!on) return;
  const css = `
.cls-sec{margin:34px 0 30px}.cls-sec .proj-h{margin:0 0 14px}
.cls-card{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.1fr);align-items:center;gap:8px 28px;background:#FFFFFF;border:1px solid #DCE3F2;border-radius:24px;padding:22px 26px;color:#16307F;text-decoration:none;transition:transform .18s}
.cls-card+.cls-card{margin-top:14px}
.cls-card:hover{transform:translateY(-3px)}
.cls-card img{width:100%;height:auto;display:block;border-radius:14px}
.cls-card small{display:block;font:500 11.5px Inter,system-ui,sans-serif;letter-spacing:.18em;text-transform:uppercase;opacity:.75}
.cls-card b{display:block;font:400 clamp(26px,3vw,36px)/1.05 var(--title,"EB Garamond",Georgia,serif);margin:8px 0 6px}
.cls-card span{display:block;font-size:14.5px;line-height:1.45;max-width:46ch}
.cls-card i{display:inline-block;margin-top:10px;font:600 14px Inter,system-ui,sans-serif;font-style:normal;text-decoration:underline;text-underline-offset:4px}
.cls-card em{display:inline-block;margin-top:10px;margin-left:10px;font:500 11.5px Inter,system-ui,sans-serif;font-style:normal;background:#FBE7A6;color:#6B4A0E;border-radius:999px;padding:3px 10px}
@media(max-width:700px){.cls-card{grid-template-columns:1fr;padding:18px}}
@media(prefers-reduced-motion:reduce){.cls-card{transition:none}}`;
  function add() {
    const after = document.getElementById('this-month');
    if (!after || document.getElementById('home-classes')) return;
    const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    const sec = document.createElement('section');
    sec.className = 'cls-sec'; sec.id = 'home-classes'; sec.setAttribute('aria-label', 'Classes');
    sec.innerHTML = '<h2 class="proj-h">Classes</h2>'
      + '<a class="cls-card" href="classes/help-yourself-table/">'
      + '<img src="classes/help-yourself-table/card-cover.webp" width="1200" height="760" alt="A folded Lemon potatoes sign, painted with lemons inside a wavy cobalt border, standing beside a bowl of roasted potatoes" onerror="this.onerror=null;this.src=\'classes/help-yourself-table/card.webp\'">'
      + '<div><small>Hosting · Hands-on learning</small><b>The Help-Yourself Table</b>'
      + '<span>Turn a flat piece of card into a freestanding, double-sided food sign, so guests can find their favourites and you can enjoy the gathering too. About 5 minutes a sign.</span>'
      + '<i>Start the class</i><em>Draft</em></div></a>'
      + '<a class="cls-card" href="classes/european-menu/">'
      + '<img src="classes/european-menu/art/cover-720.webp" width="720" height="480" loading="lazy" alt="A painting of a gingham menu card and a cobalt arched menu beside a thank-you card, a lemon invitation and a lemon sprig">'
      + '<div><small>Hosting · Hands-on learning</small><b>The European Menu</b>'
      + '<span>Design a dinner menu the way French bistros and Italian trattorias set theirs, then print one for every guest. About 20 minutes.</span>'
      + '<i>Start the class</i><em>Draft</em></div></a>';
    after.insertAdjacentElement('afterend', sec);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', add); else add();
})();
