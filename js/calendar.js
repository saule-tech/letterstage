/* Letterstage Studio — calendars and planners (Paper & planning).
   A calendar piece is one shared design plus a `cal` setting on the design:
   { year, start (0–11), count (months in the set), weekStart (1 Mon, 0 Sun), locale, cur, events }.
   The `calgrid` item draws the month the page is showing, so every month shares one style.
   Items with a `month` index only appear on that month; the rest appear on all of them. */

const CAL_LOCALES = { 'en-GB': 'English (UK)', 'en-US': 'English (US)', fr: 'Français', de: 'Deutsch', es: 'Español', it: 'Italiano', nl: 'Nederlands', lt: 'Lietuvių' };
const CAL_DATED = new Set(['month', 'year', 'habit']);
let CAL_NOW = null; // { cal, i } while a side is being painted

function defaultCal(kind) {
  const now = new Date(), next = now.getMonth() >= 9 ? now.getFullYear() + 1 : now.getFullYear();
  return { kind, year: kind === 'year' ? next : now.getMonth() >= 9 ? next : now.getFullYear(), start: kind === 'year' ? 0 : now.getMonth() >= 9 ? 0 : now.getMonth(), count: CAL_DATED.has(kind) && kind !== 'year' ? 12 : 1,
    weekStart: 1, locale: (navigator.language || 'en-GB').startsWith('en-US') ? 'en-US' : 'en-GB', cur: 0, events: {}, weekends: true };
}
// Month i of the set → a real year and month (wraps into the next year).
function calMonth(cal, i = cal.cur || 0) {
  const t = (cal.start || 0) + i;
  return { y: cal.year + Math.floor(t / 12), m: ((t % 12) + 12) % 12 };
}
const daysIn = (y, m) => new Date(y, m + 1, 0).getDate(); // the Date object handles leap years
const isLeap = y => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
const iso = (y, m, d) => `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
function monthName(locale, m, style = 'long') {
  try { const s = new Intl.DateTimeFormat(locale, { month: style }).format(new Date(2027, m, 1)); return s[0].toUpperCase() + s.slice(1); }
  catch { return ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][m]; }
}
// Day names starting from the chosen first day (2024-01-01 was a Monday).
function weekdayNames(locale, weekStart = 1, style = 'short') {
  return Array.from({ length: 7 }, (_, k) => {
    try { const s = new Intl.DateTimeFormat(locale, { weekday: style }).format(new Date(2024, 0, (weekStart === 1 ? 1 : 0) + k)).replace('.', ''); return s[0].toUpperCase() + s.slice(1); }
    catch { return ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'][(k + (weekStart === 1 ? 0 : 6)) % 7]; }
  });
}
// Weeks of a month: arrays of 7 day numbers (0 = outside the month).
function monthWeeks(y, m, weekStart = 1) {
  const first = new Date(y, m, 1).getDay(), lead = (first - weekStart + 7) % 7, n = daysIn(y, m), weeks = [];
  let d = 1 - lead;
  while (d <= n) { weeks.push(Array.from({ length: 7 }, (_, k) => (d + k >= 1 && d + k <= n ? d + k : 0))); d += 7; }
  return weeks;
}
const isWeekend = (k, weekStart) => { const dow = (k + weekStart) % 7; return dow === 0 || dow === 6; };

// Words on a calendar page can say {month}, {MONTH}, {year} or {monthshort}.
function calText(s) {
  if (!CAL_NOW || s.indexOf('{') < 0) return s;
  const { y, m } = calMonth(CAL_NOW.cal, CAL_NOW.i), L = CAL_NOW.cal.locale;
  return s.replace(/\{month\}/g, monthName(L, m)).replace(/\{MONTH\}/g, monthName(L, m).toUpperCase()).replace(/\{monthshort\}/g, monthName(L, m, 'short')).replace(/\{year\}/g, y);
}
const onThisMonth = it => it.month == null || !CAL_NOW || it.month === CAL_NOW.i;

/* ---------- drawing ---------- */
function rgba(hex, a) { const n = parseInt((hex || '#183DA4').slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; }
function fitText(ctx, s, maxW) { if (ctx.measureText(s).width <= maxW) return s; while (s.length > 1 && ctx.measureText(s + '…').width > maxW) s = s.slice(0, -1); return s + '…'; }

function drawCalGrid(ctx, it) {
  const cal = CAL_NOW?.cal || defaultCal(it.view || 'month'), ink = it.color || '#183DA4', acc = it.accent || '#E0452B';
  const w = it.w, h = it.h, x0 = -w / 2, y0 = -h / 2;
  const numFont = FONTS[it.font] || FONTS.serif, headFont = FONTS[it.headFont] || FONTS.sans;
  const line = (ax, ay, bx, by) => { ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke(); };
  ctx.lineWidth = it.stroke || 0.25; ctx.strokeStyle = rgba(ink, 0.42); ctx.textBaseline = 'middle';
  const view = it.view || 'month';

  if (view === 'month' || view === 'habit') {
    const { y, m } = calMonth(cal, CAL_NOW?.i ?? cal.cur);
    if (view === 'habit') return drawHabit(ctx, it, cal, y, m, ink, acc, numFont, headFont);
    const weeks = monthWeeks(y, m, cal.weekStart), names = weekdayNames(cal.locale, cal.weekStart, w < 120 ? 'narrow' : 'short');
    const hh = Math.min(8, h * 0.08), cw = w / 7, ch = (h - hh) / weeks.length;
    ctx.font = headFont.css(Math.min(3.1, cw * 0.15)); ctx.textAlign = 'center'; ctx.fillStyle = ink;
    if ('letterSpacing' in ctx) ctx.letterSpacing = `${Math.min(0.5, cw * 0.02)}px`;
    names.forEach((n, k) => ctx.fillText((w < 120 ? n : n.toUpperCase()), x0 + cw * (k + 0.5), y0 + hh / 2));
    if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
    weeks.forEach((wk, r) => wk.forEach((d, k) => {
      const cx = x0 + k * cw, cy = y0 + hh + r * ch;
      if (d && cal.weekends !== false && isWeekend(k, cal.weekStart)) { ctx.fillStyle = rgba(acc, 0.08); ctx.fillRect(cx, cy, cw, ch); }
      if (!d) return;
      const big = Math.min(ch * 0.3, cw * 0.3, 6.5);
      ctx.font = numFont.css(big); ctx.textAlign = 'left'; ctx.fillStyle = ink;
      ctx.fillText(String(d), cx + big * 0.32, cy + big * 0.78);
      const ev = cal.events?.[iso(y, m, d)];
      if (ev) {
        ctx.font = FONTS.sans.css(Math.min(2.3, ch * 0.13)); ctx.fillStyle = acc;
        const lines = String(ev).split('\n').slice(0, 2);
        lines.forEach((l, j) => ctx.fillText(fitText(ctx, l, cw - 2), cx + 1, cy + big * 1.7 + j * Math.min(2.3, ch * 0.13) * 1.25));
      }
    }));
    ctx.strokeStyle = rgba(ink, 0.42);
    if (it.grid !== 'none') {
      for (let r = 0; r <= weeks.length; r++) line(x0, y0 + hh + r * ch, x0 + w, y0 + hh + r * ch);
      if (it.grid !== 'rows') for (let k = 0; k <= 7; k++) line(x0 + k * cw, y0 + hh, x0 + k * cw, y0 + h);
    }
    return;
  }

  if (view === 'year' || view === 'perpetual') {
    const cols = w > h ? 4 : 3, rows = 12 / cols, gx = w * 0.035, gy = h * 0.05;
    const bw = (w - gx * (cols - 1)) / cols, bh = (h - gy * (rows - 1)) / rows;
    for (let i = 0; i < 12; i++) {
      const bx = x0 + (i % cols) * (bw + gx), by = y0 + Math.floor(i / cols) * (bh + gy);
      const { y, m } = view === 'year' ? calMonth(cal, i) : { y: 2027, m: (cal.start + i) % 12 };
      const th = Math.min(5.2, bh * 0.15);
      ctx.font = (FONTS[it.titleFont] || numFont).css(th); ctx.fillStyle = acc; ctx.textAlign = 'left';
      ctx.fillText(monthName(cal.locale, m), bx, by + th * 0.55);
      if (view === 'perpetual') {
        const n = 7, top = by + th * 1.6, step = (bh - th * 1.6) / n;
        ctx.strokeStyle = rgba(ink, 0.35);
        for (let j = 1; j <= n; j++) line(bx, top + j * step - 0.5, bx + bw, top + j * step - 0.5);
        continue;
      }
      const weeks = monthWeeks(y, m, cal.weekStart), names = weekdayNames(cal.locale, cal.weekStart, 'narrow');
      const cw = bw / 7, top = by + th * 1.45, ch = (bh - th * 1.45) / 7;
      const fs = Math.min(cw * 0.5, ch * 0.62, 3.2);
      ctx.textAlign = 'center';
      ctx.font = headFont.css(fs * 0.82); ctx.fillStyle = rgba(ink, 0.7);
      names.forEach((nm, k) => ctx.fillText(nm, bx + cw * (k + 0.5), top + ch * 0.5));
      ctx.font = numFont.css(fs);
      weeks.forEach((wk, r) => wk.forEach((d, k) => {
        if (!d) return;
        const ev = cal.events?.[iso(y, m, d)], cx = bx + cw * (k + 0.5), cy = top + ch * (r + 1.5);
        if (ev) { ctx.fillStyle = rgba(acc, 0.25); ctx.beginPath(); ctx.arc(cx, cy, fs * 0.72, 0, 7); ctx.fill(); }
        ctx.fillStyle = cal.weekends !== false && isWeekend(k, cal.weekStart) ? acc : ink;
        ctx.fillText(String(d), cx, cy);
      }));
    }
    return;
  }

  if (view === 'week') {
    const names = weekdayNames(cal.locale, cal.weekStart, 'long'), cells = [...names, it.notes || 'Notes'];
    const cols = 4, rows = 2, gx = w * 0.025, gy = h * 0.05, bw = (w - gx * (cols - 1)) / cols, bh = (h - gy) / rows;
    cells.forEach((nm, i) => {
      const bx = x0 + (i % cols) * (bw + gx), by = y0 + Math.floor(i / cols) * (bh + gy), th = Math.min(5, bh * 0.1);
      ctx.font = (FONTS[it.titleFont] || numFont).css(th); ctx.fillStyle = i === 7 ? acc : ink; ctx.textAlign = 'left';
      ctx.fillText(nm, bx, by + th * 0.6);
      ctx.strokeStyle = rgba(i === 7 ? acc : ink, 0.55); line(bx, by + th * 1.35, bx + bw, by + th * 1.35);
      ctx.strokeStyle = rgba(ink, 0.25);
      const n = Math.max(3, Math.floor((bh - th * 1.6) / 7)), step = (bh - th * 1.6) / n;
      for (let j = 1; j <= n; j++) {
        if (i === 7) { for (let k = 0; k <= Math.floor(bw / 5); k++) { ctx.fillStyle = rgba(ink, 0.3); ctx.beginPath(); ctx.arc(bx + k * 5, by + th * 1.6 + j * step - step / 2, 0.3, 0, 7); ctx.fill(); } }
        else line(bx, by + th * 1.6 + j * step, bx + bw, by + th * 1.6 + j * step);
      }
    });
    return;
  }

  if (view === 'meal') {
    const days = weekdayNames(cal.locale, cal.weekStart, 'short'), meals = it.meals || ['Breakfast', 'Lunch', 'Dinner'];
    const lw = w * 0.15, hh = h * 0.06, cw = (w - lw) / meals.length, rh = (h - hh) / 7;
    ctx.font = headFont.css(Math.min(2.8, cw * 0.1)); ctx.fillStyle = acc; ctx.textAlign = 'center';
    if ('letterSpacing' in ctx) ctx.letterSpacing = '0.4px';
    meals.forEach((ml, k) => ctx.fillText(ml.toUpperCase(), x0 + lw + cw * (k + 0.5), y0 + hh / 2));
    if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
    ctx.font = numFont.css(Math.min(5.4, rh * 0.32)); ctx.textAlign = 'left'; ctx.fillStyle = ink;
    days.forEach((d, r) => ctx.fillText(d, x0, y0 + hh + rh * (r + 0.5)));
    ctx.strokeStyle = rgba(ink, 0.4);
    for (let r = 0; r <= 7; r++) line(x0, y0 + hh + r * rh, x0 + w, y0 + hh + r * rh);
    for (let k = 0; k <= meals.length; k++) line(x0 + lw + k * cw, y0 + hh, x0 + lw + k * cw, y0 + h);
    return;
  }
}

function drawHabit(ctx, it, cal, y, m, ink, acc, numFont, headFont) {
  const n = daysIn(y, m), rows = it.rows || 10, w = it.w, h = it.h, x0 = -w / 2, y0 = -h / 2;
  const lw = w * 0.3, hh = h * 0.06, cw = (w - lw) / 31, rh = (h - hh) / rows;
  ctx.font = headFont.css(Math.min(2, cw * 0.62)); ctx.textAlign = 'center'; ctx.fillStyle = ink;
  for (let d = 1; d <= n; d++) ctx.fillText(String(d), x0 + lw + cw * (d - 0.5), y0 + hh / 2);
  ctx.font = numFont.css(Math.min(4, rh * 0.4)); ctx.textAlign = 'left';
  const habits = it.habits || ['Drink water', 'Walk outside', 'Read', 'Stretch', 'Write a line', 'No phone in bed'];
  ctx.strokeStyle = rgba(ink, 0.35); ctx.lineWidth = it.stroke || 0.22;
  for (let r = 0; r < rows; r++) {
    const cy = y0 + hh + rh * (r + 0.5);
    if (habits[r]) { ctx.fillStyle = ink; ctx.fillText(fitText(ctx, habits[r], lw - 2), x0, cy); }
    else { ctx.beginPath(); ctx.moveTo(x0, cy + rh * 0.3); ctx.lineTo(x0 + lw - 3, cy + rh * 0.3); ctx.stroke(); }
    for (let d = 1; d <= n; d++) { ctx.beginPath(); ctx.arc(x0 + lw + cw * (d - 0.5), cy, Math.min(cw, rh) * 0.34, 0, 7); ctx.stroke(); }
  }
  ctx.strokeStyle = rgba(acc, 0.6); ctx.beginPath(); ctx.moveTo(x0, y0 + hh); ctx.lineTo(x0 + w, y0 + hh); ctx.stroke();
}

/* ---------- templates: one layout per planner, styled by the chosen look ---------- */
const calgrid = (view, x, y, w, h, st, extra = {}) => ({ id: uid(), type: 'calgrid', view, x, y, w, h, color: st.ink, accent: st.accent, font: 'serif', headFont: 'sans', titleFont: st.title, rot: 0, ...extra });

LAYOUTS.calendar = (f, st) => {
  const d = blankDesign(st), g = geom(f), W = g.W, H = g.H, k = Math.min(W, H) / 210, view = f.cal;
  d.outside.pattern = 'none'; // a busy pattern behind a date grid makes the numbers hard to read
  d.cal = defaultCal(view);
  const art = st.art && !st.full ? st.art : 'bouquet', small = st.small === 'star' ? 'sprig' : st.small, ink = st.ink, it = d.outside.items;
  const m = 14 * k; // generous margins: home printers can't print the outer 4–6 mm
  if (view === 'month') {
    it.push(img(art, W / 2, H * 0.115, W * 0.34),
      txt('{month}', W / 2, H * 0.245, st.title, 50 * k, ink),
      txt('{year}', W / 2, H * 0.297, 'sans', 11 * k, st.accent, { ls: 0.4 }),
      calgrid('month', W / 2, H * 0.6, W - 2 * m, H * 0.5, st),
      txt('Notes', m + 9 * k, H * 0.885, 'serif-italic', 17 * k, ink),
      shape('lines', W / 2, H * 0.925, W - 2 * m, H * 0.045, PAL.cornflower, { n: 3 }),
      img(small, W - m - 6 * k, H * 0.885, 14 * k));
  } else if (view === 'year') {
    it.push(img(art, m + 22 * k, H * 0.1, 44 * k),
      txt('{year}', W / 2, H * 0.095, st.title, 46 * k, ink),
      txt('THE YEAR AT A GLANCE', W / 2, H * 0.16, 'sans', 6.5 * k, st.accent, { ls: 0.35 }),
      img(small, W - m - 14 * k, H * 0.1, 24 * k),
      calgrid('year', W / 2, H * 0.585, W - 2 * m, H * 0.7, st));
  } else if (view === 'perpetual') {
    it.push(txt('Birthdays & anniversaries', W / 2, H * 0.095, st.title, 34 * k, ink),
      txt('A CALENDAR FOR EVERY YEAR', W / 2, H * 0.155, 'sans', 6.5 * k, st.accent, { ls: 0.35 }),
      img(small, m + 12 * k, H * 0.1, 22 * k), img(art, W - m - 18 * k, H * 0.1, 34 * k),
      calgrid('perpetual', W / 2, H * 0.585, W - 2 * m, H * 0.7, st));
  } else if (view === 'week') {
    it.push(txt('This week', m + 30 * k, H * 0.09, st.title, 32 * k, ink),
      txt('WEEK OF  ______________', W - m - 34 * k, H * 0.095, 'sans', 6.5 * k, st.accent, { ls: 0.3 }),
      img(small, W / 2 + 18 * k, H * 0.085, 20 * k),
      calgrid('week', W / 2, H * 0.56, W - 2 * m, H * 0.74, st));
  } else if (view === 'habit') {
    it.push(txt('Little habits', W / 2, H * 0.085, st.title, 30 * k * 1.25, ink),
      txt('{MONTH} {year}', W / 2, H * 0.14, 'sans', 7 * k * 1.25, st.accent, { ls: 0.35 }),
      calgrid('habit', W / 2, H * 0.56, W - 2 * 10 * k, H * 0.7, st, { rows: 10 }),
      img(small, W / 2, H * 0.95, 14 * k * 1.3));
  } else if (view === 'meal') {
    it.push(txt('This week we’ll eat', W / 2, H * 0.08, st.title, 26 * k * 1.25, ink),
      img(small, W - 10 * k - 8 * k, H * 0.075, 12 * k * 1.3),
      calgrid('meal', W / 2, H * 0.52, W - 2 * 10 * k, H * 0.68, st),
      txt('SHOPPING LIST', 10 * k + 16 * k, H * 0.9, 'sans', 6 * k * 1.25, st.accent, { ls: 0.3 }),
      shape('lines', W / 2, H * 0.94, W - 2 * 10 * k, H * 0.04, PAL.cornflower, { n: 2 }));
  }
  return d;
};

/* ---------- print: one page per month, at the paper size the planner is named after ---------- */
const CAL_PX_PER_MM = 9; // ≈ 230 dpi keeps a 12-page PDF a sensible size
function renderMonth(f, design, i, s = CAL_PX_PER_MM) {
  const prev = RENDER.month; RENDER.month = i; RENDER.print = true;
  try { return renderSide(document.createElement('canvas'), f, design, 'outside', s); }
  finally { RENDER.month = prev; RENDER.print = false; }
}
function calPageCount(design) { const c = design.cal; return c && CAL_DATED.has(c.kind) && c.kind !== 'year' ? c.count : 1; }
function calLabel(cal, i) { if (!CAL_DATED.has(cal.kind) || cal.kind === 'year') return cal.kind === 'year' ? String(cal.year) : 'Page'; const { y, m } = calMonth(cal, i); return `${monthName(cal.locale, m)} ${y}`; }

async function exportCalendarPDF(f, design, months, pieceName) {
  const { jsPDF } = window.jspdf, g = geom(f), cal = design.cal;
  const onPage = !!f.page, A4 = [210, 297];
  const pw = onPage ? g.W : (g.W > g.H ? A4[1] : A4[0]), ph = onPage ? g.H : (g.W > g.H ? A4[0] : A4[1]);
  const doc = new jsPDF({ orientation: pw > ph ? 'landscape' : 'portrait', unit: 'mm', format: [Math.min(pw, ph), Math.max(pw, ph)] });
  months.forEach((i, n) => {
    if (n) doc.addPage();
    const c = renderMonth(f, design, i), url = c.toDataURL('image/jpeg', 0.9);
    const x = onPage ? 0 : (pw - g.W) / 2, y = onPage ? 0 : (ph - g.H) / 2;
    doc.addImage(url, 'JPEG', x - BLEED, y - BLEED, g.W + 2 * BLEED, g.H + 2 * BLEED);
    if (!onPage) { // trim marks when the page is smaller than the sheet
      doc.setDrawColor(90); doc.setLineWidth(0.15);
      for (const [cx, sx] of [[x, -1], [x + g.W, 1]]) for (const [cy, sy] of [[y, -1], [y + g.H, 1]]) { doc.line(cx + sx * 3, cy, cx + sx * 8, cy); doc.line(cx, cy + sy * 3, cx, cy + sy * 8); }
      doc.setFontSize(6.5); doc.setTextColor(120); doc.text(`LETTERSTAGE  ·  ${calLabel(cal, i).toUpperCase()}  ·  print at 100 %, trim on the corner marks`, 10, 8);
    }
  });
  const name = `letterstage-${(pieceName || f.id).toLowerCase().replace(/[^a-z0-9]+/g, '-')}${months.length > 1 ? '-' + months.length + '-months' : ''}.pdf`;
  return saveFile(name, doc.output('blob'));
}
