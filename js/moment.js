/* A small "it's ready" moment for the pages that stand on their own (vision board, place cards), Dec 2026.
   It matches the studio's ready moment: a picture that slips into an envelope, a few stars, three short steps,
   and one next thing to make that goes with it. Nothing leaves the device. */
(function () {
  if (window.LSMoment) return;
  const css = `
.lsm{position:fixed;inset:0;z-index:60;background:rgba(20,26,51,.42);display:grid;align-items:end;justify-items:center;animation:lsm-in .25s ease}
.lsm-sheet{position:relative;width:min(100%,520px);background:#FBF4E6;border-radius:26px 26px 0 0;padding:22px 24px calc(24px + env(safe-area-inset-bottom,0px));text-align:center;color:#183DA4;font-family:Inter,system-ui,sans-serif;animation:lsm-up .45s cubic-bezier(.2,.8,.2,1)}
@media(min-width:761px){.lsm{align-items:center}.lsm-sheet{border-radius:26px}}
.lsm-sheet h2{font:400 30px/1.12 "Young Serif",Georgia,serif;margin:4px 0 6px}
.lsm-sheet>p{margin:0 0 14px;color:rgba(24,61,164,.8);font-size:15px;line-height:1.45}
.lsm-stage{position:relative;height:170px;width:250px;margin:0 auto 6px}
.lsm-env{position:absolute;left:18px;right:18px;bottom:0;border-radius:6px}
.lsm-env.back{height:112px;background:#e3d6f3;box-shadow:0 10px 24px rgba(26,47,134,.16)}
.lsm-env.front{height:78px;background:#d6c3ee;clip-path:polygon(0 0,50% 58%,100% 0,100% 100%,0 100%);border-radius:0 0 6px 6px}
.lsm-pic{position:absolute;left:50%;top:0;width:170px;height:122px;object-fit:contain;transform:translateX(-50%) rotate(-5deg);filter:drop-shadow(0 8px 14px rgba(0,0,0,.18));animation:lsm-slip 1.1s .25s cubic-bezier(.3,.7,.2,1) both}
.lsm-star{position:absolute;font-size:18px;color:#f0b429;opacity:0;animation:lsm-twinkle 1.6s ease-out both}
.lsm-star.s0{left:-6px;top:34px;animation-delay:.9s}.lsm-star.s1{right:-2px;top:18px;color:#d8392b;font-size:14px;animation-delay:1s}
.lsm-star.s2{right:6px;bottom:30px;color:#183DA4;animation-delay:1.15s}.lsm-star.s3{left:8px;bottom:6px;color:#e98bb0;font-size:12px;animation-delay:1.25s}
.lsm-star.s4{left:46%;top:-10px;font-size:13px;animation-delay:1.05s}.lsm-star.s5{left:24%;top:4px;color:#e98bb0;font-size:11px;animation-delay:1.3s}
.lsm-steps{list-style:none;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;padding:0;margin:0 0 16px;font-size:13px;counter-reset:s}
.lsm-steps li{counter-increment:s;background:#fff;border-radius:14px;padding:10px 6px;line-height:1.3}
.lsm-steps li::before{content:counter(s);display:block;width:22px;height:22px;line-height:22px;margin:0 auto 4px;border-radius:50%;background:#183DA4;color:#fff;font-weight:600;font-size:12px}
.lsm-go{display:block;width:100%;min-height:50px;border:0;border-radius:999px;background:#183DA4;color:#fff;font:600 16px Inter,system-ui,sans-serif;cursor:pointer;text-decoration:none;line-height:50px}
.lsm-go:hover{background:#12307f}
.lsm-alt{display:inline-block;margin-top:10px;background:none;border:0;color:#183DA4;font:500 15px Inter,system-ui,sans-serif;text-decoration:underline;text-underline-offset:3px;cursor:pointer;padding:8px}
.lsm-x{position:absolute;right:12px;top:10px;width:40px;height:40px;border:0;border-radius:50%;background:rgba(24,61,164,.08);color:#183DA4;font-size:24px;line-height:40px;cursor:pointer}
.lsm-go:focus-visible,.lsm-alt:focus-visible,.lsm-x:focus-visible{outline:2px solid #183DA4;outline-offset:3px}
@keyframes lsm-in{from{opacity:0}}@keyframes lsm-up{from{transform:translateY(40px);opacity:0}}
@keyframes lsm-slip{0%{transform:translate(-50%,-30px) rotate(-12deg);opacity:0}55%{opacity:1}100%{transform:translateX(-50%) rotate(-5deg)}}
@keyframes lsm-twinkle{0%{opacity:0;transform:scale(.3)}40%{opacity:1;transform:scale(1.2)}100%{opacity:.85;transform:scale(1)}}
@media(prefers-reduced-motion:reduce){.lsm,.lsm-sheet,.lsm-pic,.lsm-star{animation:none!important}.lsm-star{opacity:.85}}`;
  const add = (tag, props = {}, kids = []) => { const n = document.createElement(tag); for (const [k, v] of Object.entries(props)) { if (k === 'text') n.textContent = v; else if (k === 'onclick') n.addEventListener('click', v); else n.setAttribute(k, v); } kids.forEach(k => k && n.append(k)); return n; };
  let styled = false;
  // show({ title, text, pic (image url), steps: [three short lines], next: { label, href }, alt: { label } })
  function show({ title, text, pic, steps = [], next, alt }) {
    if (!styled) { document.head.append(add('style', { text: css })); styled = true; }
    document.querySelector('.lsm')?.remove();
    const back = document.activeElement;
    const close = () => { box.remove(); document.removeEventListener('keydown', esc); back?.focus?.({ preventScroll: true }); };
    const esc = e => { if (e.key === 'Escape') close(); };
    const box = add('div', { class: 'lsm', role: 'dialog', 'aria-modal': 'true', 'aria-label': title }, [add('div', { class: 'lsm-sheet' }, [
      pic ? add('div', { class: 'lsm-stage', 'aria-hidden': 'true' }, [add('i', { class: 'lsm-env back' }), add('img', { class: 'lsm-pic', alt: '', src: pic }), add('i', { class: 'lsm-env front' }),
        ...[0, 1, 2, 3, 4, 5].map(i => add('span', { class: 'lsm-star s' + i, text: '✦' }))]) : null,
      add('h2', { text: title }),
      text ? add('p', { text }) : null,
      steps.length ? add('ol', { class: 'lsm-steps' }, steps.map(t => add('li', { text: t }))) : null,
      next ? add('a', { class: 'lsm-go', href: next.href, onclick: () => next.onclick?.() }, [document.createTextNode(next.label)]) : null,
      add('button', { type: 'button', class: 'lsm-alt', text: alt?.label || 'Keep going here', onclick: close }),
      add('button', { type: 'button', class: 'lsm-x', 'aria-label': 'Close', text: '×', onclick: close }),
    ])]);
    box.addEventListener('click', e => { if (e.target === box) close(); });
    document.addEventListener('keydown', esc);
    document.body.append(box);
    (box.querySelector('.lsm-go') || box.querySelector('.lsm-alt')).focus({ preventScroll: true });
    return close;
  }
  // "Made by you": the studio home shows a stamp for each thing saved, from any page (kept in this browser, newest first)
  const KEY = 'letterstage.made';
  function made() { try { const v = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(v) ? v : []; } catch (e) { return []; } }
  function remember({ id, name, pic, href }) {
    if (!pic) return;
    const v = made().filter(m => !id || m.id !== id);
    v.unshift({ id: id || 'm' + Date.now(), name: String(name || '').slice(0, 60), pic, href: href || '', at: Date.now() });
    try { localStorage.setItem(KEY, JSON.stringify(v.slice(0, 12))); } catch (e) { try { localStorage.setItem(KEY, JSON.stringify(v.slice(0, 4))); } catch (e2) {} }
  }
  // a small square-ish stamp picture from any canvas
  function stampPic(src, px = 150) {
    const c = document.createElement('canvas'), r = src.width / src.height; c.width = r >= 1 ? px : Math.round(px * r); c.height = r >= 1 ? Math.round(px / r) : px;
    c.getContext('2d').drawImage(src, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', .82);
  }
  window.LSMoment = { show, made, remember, stampPic };
})();
