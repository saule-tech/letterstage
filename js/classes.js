/* Classes on the studio home: The Help-Yourself Table (classes/help-yourself-table/) and
   The European Menu (classes/european-menu/). Open to everyone. */
(function () {
  const css = `
.cls-sec{margin:34px 0 30px}.cls-sec .proj-h{margin:0 0 14px}
.cls-card{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.1fr);align-items:center;gap:8px 24px;background:#FFFFFF;border:1px solid #DCE3F2;border-radius:14px;padding:16px;color:#16307F;text-decoration:none;transition:border-color .15s}
.cls-card+.cls-card{margin-top:12px}
.cls-card:hover{border-color:#16307F}
.cls-card img{width:100%;height:auto;display:block;border-radius:10px}
.cls-card small{display:block;font:var(--t-meta,400 12px/16px Inter,system-ui,sans-serif);color:#5B6785}
.cls-card b{display:block;font:var(--t-section,400 22px/28px "EB Garamond",Georgia,serif);margin:6px 0 6px}
.cls-card span{display:block;font:var(--t-body,400 14px/20px Inter,system-ui,sans-serif);max-width:46ch}
.cls-card i{display:inline-block;margin-top:10px;font:var(--t-button,500 14px/20px Inter,system-ui,sans-serif);font-style:normal;text-decoration:underline;text-underline-offset:4px}
@media(max-width:700px){.cls-card{grid-template-columns:1fr}}`;
  function add() {
    const after = document.getElementById('this-month');
    if (!after || document.getElementById('home-classes')) return;
    const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    const sec = document.createElement('section');
    sec.className = 'cls-sec'; sec.id = 'home-classes'; sec.setAttribute('aria-labelledby', 'classes-h');
    sec.innerHTML = '<h2 class="proj-h" id="classes-h">Classes</h2>'
      + '<a class="cls-card" href="classes/help-yourself-table/">'
      + '<img src="classes/help-yourself-table/art/summer-atlas.webp" width="1536" height="1024" loading="lazy" alt="A painting of six summer sign designs: lemons, rosemary, citrus, tomatoes, sourdough and a lemon ribbon">'
      + '<div><small>Hosting class · About 5 minutes a sign</small><b>The Help-Yourself Table</b>'
      + '<span>Turn a flat piece of card into a freestanding, double-sided food sign, so guests can find their favourites and you can enjoy the gathering too.</span>'
      + '<i>Start the class</i></div></a>'
      + '<a class="cls-card" href="classes/european-menu/">'
      + '<img src="classes/european-menu/art/cover-720.webp" width="720" height="480" loading="lazy" alt="A painting of a gingham menu card and a cobalt arched menu beside a thank-you card, a lemon invitation and a lemon sprig">'
      + '<div><small>Hosting class · About 20 minutes</small><b>The European Menu</b>'
      + '<span>Design a dinner menu the way French bistros and Italian trattorias set theirs, then print one for every guest.</span>'
      + '<i>Start the class</i></div></a>';
    after.insertAdjacentElement('afterend', sec);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', add); else add();
})();
