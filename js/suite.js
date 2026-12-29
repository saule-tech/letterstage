/* Shared suite fields (Phase 2, Dec 29).
   Every line of words that shows an event detail (what it's for, host, date, time, where, reply by, replies to)
   follows the project's details: change the date once and every piece changes with it.
   A line keeps a template (it.ev) with markers where the details go. Typing that line yourself
   detaches it (the template moves to it.evOff) so it keeps your words; "Follow the suite again" brings it back. */
const Suite = (() => {
  const OPEN = '\u0001', CLOSE = '\u0002', END = '\u0000';
  const mark = (k, v) => OPEN + k + (v ? '|' + v : '') + CLOSE;
  const MARK_RE = /\u0001(\w+)(?:\|([\w,]+))?\u0002/g;
  // the forms a detail takes in the templates' words: [before, value, after, variant]
  function forms(k, a) {
    if (k === 'venue') return a.includes(',') ? [['', a, '', ''], ['', a.split(',')[0], '', 'short']] : [['', a, '', '']];
    if (k === 'date') return shortDay(a) !== a ? [['', a, '', ''], ['', shortDay(a), '', 'short']] : [['', a, '', '']];
    if (k === 'rsvp') return [['by ', a, '', ''], ...(a === EVENT_SAMPLE.rsvp ? [['by ', 'the first of June', '', '']] : [])];
    if (k === 'host') return [['by ', a, END, ''], [',\n', a, '', ''], ['', a, '’s kitchen', ''], ['from ', a, ' ·', '']];
    return [['', a, '', '']];
  }
  const ORDER = ['occasion', 'venue', 'date', 'time', 'rsvp', 'email', 'host'];
  // values the project uses now, with the sample words where a detail is still empty
  function values(p) { const ev = p?.details?.event || {}; return Object.fromEntries(ORDER.map(k => [k, (ev[k] || '').trim() || EVENT_SAMPLE[k]])); }
  // skip: details a piece never shows (an envelope's address is the guest's, not the venue)
  function template(text, p, skip = []) {
    if (!text || text.includes(OPEN)) return null;
    let t = text + END, hit = false;
    const cur = values(p);
    for (const k of ORDER) {
      if (skip.includes(k)) continue;
      for (const a of [...new Set([cur[k], EVENT_SAMPLE[k]])]) {
        if (!a) continue;
        for (const [pre, val, post, v] of forms(k, a)) {
          const from = pre + val + post;
          if (t.includes(from)) { t = t.split(from).join(pre + mark(k, v) + post); hit = true; }
          const up = from.toUpperCase();
          if (up !== from && t.includes(up)) { t = t.split(up).join(pre.toUpperCase() + mark(k, (v ? v + ',' : '') + 'up') + post.toUpperCase()); hit = true; }
        }
      }
    }
    return hit ? t.slice(0, -1) : null;
  }
  function expand(tpl, vals) {
    return tpl.replace(MARK_RE, (m, k, v = '') => {
      let s = vals[k] ?? '';
      if (v.includes('short')) s = k === 'venue' ? s.split(',')[0] : k === 'date' ? shortDay(s) : s;
      if (v.includes('up')) s = s.toUpperCase();
      return s;
    });
  }
  const texts = p => p.pieces.flatMap(pc => pc.design ? ['outside', 'inside'].flatMap(s => pc.design[s].items.filter(it => it.type === 'text').map(it => ({ pc, it }))) : []);
  // link every line that shows a detail and isn't detached; returns how many lines follow the suite
  function link(p) {
    if (!p) return 0; let n = 0;
    for (const { pc, it } of texts(p)) {
      if (!it.ev && !it.evOff) { const t = template(it.text, p, FORMAT[pc.formatId]?.kind === 'envelope' ? ['venue', 'date', 'time', 'rsvp', 'occasion'] : []); if (t) it.ev = t; }
      if (it.ev) n++;
    }
    return n;
  }
  // write the project's details into every linked line; returns the pieces that changed
  function fill(p) {
    const vals = values(p), changed = new Set();
    for (const { pc, it } of texts(p)) if (it.ev) { const t = expand(it.ev, vals); if (t !== it.text) { it.text = t; changed.add(pc); } it.orig = t; }
    return changed;
  }
  // which pieces show each detail
  function uses(p) {
    const u = Object.fromEntries(ORDER.map(k => [k, new Set()]));
    for (const { pc, it } of texts(p)) if (it.ev) for (const m of it.ev.matchAll(MARK_RE)) u[m[1]]?.add(pc);
    return u;
  }
  const keysIn = it => it.ev ? [...new Set([...it.ev.matchAll(MARK_RE)].map(m => m[1]))] : [];
  function detach(it) { if (!it.ev) return; it.evOff = it.ev; delete it.ev; }
  function relink(it, p) { if (!it.evOff) return; it.ev = it.evOff; delete it.evOff; it.text = expand(it.ev, values(p)); it.orig = it.text; }
  // details still showing the template's sample words, for the pieces that use them
  const samples = p => { const ev = p?.details?.event || {}, u = uses(p); return ORDER.filter(k => !(ev[k] || '').trim() && u[k].size); };
  return { link, fill, uses, keysIn, detach, relink, values, samples, ORDER };
})();
