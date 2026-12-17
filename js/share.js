/* Letterstage Studio — shared projects.
   Invite someone into a project: they see every piece and can change it, and changes show up for
   everyone as they're made.

   Two back ends with the same shape:
   - Preview (the default): everything stays in this browser. Shared projects live in localStorage and
     tabs talk through BroadcastChannel, so a second tab signed in as another person sees edits as they
     happen. No email is sent and nothing leaves the browser.
   - Live: Supabase (database, sign-in by emailed code, live updates). It switches on when
     LETTERSTAGE_SHARE.url and .anonKey are filled in js/site-config.js. Tables: supabase/schema.sql.

   A shared project sits in App.projects like any other, with p.shared = { id, role, ownerId, members }.
   Store.save hands shared projects to Share.save, which writes only the pieces that changed. Your own
   favourites, collection and last-open piece stay in this browser (they're yours, not the group's). */

const Share = (() => {
  const PREFS_KEY = 'letterstage.shared-prefs';
  const TAB = Math.random().toString(36).slice(2, 10);
  const COLORS = ['#F57579', '#E39A1E', '#6F8FCB', '#5E9B6A', '#B47CC9', '#D9714A'];
  let B = null, me = null;
  const put = (node, ...kids) => node.append(...kids.flat().filter(k => k != null && k !== false));
  const synced = new Map();   // shared id -> { pieces: Map(id -> json), meta, name, uploads: Set }
  const here = new Map();     // shared id -> Map(userId -> { name, pieceId, at })
  const chains = new Map();   // shared id -> promise of the last write
  const toApp = new Map();    // shared id -> App project object

  /* ---------------- preview back end: this browser only ---------------- */
  const Demo = () => {
    const KEY = 'letterstage.sharedemo.v1', ME = 'letterstage.share.me', LAST = 'letterstage.share.lastme';
    const blank = () => ({ users: {}, projects: {}, pieces: {}, uploads: {}, members: {}, invites: {} });
    const read = () => { try { return Object.assign(blank(), JSON.parse(localStorage.getItem(KEY) || '{}')); } catch { return blank(); } };
    const write = db => { try { localStorage.setItem(KEY, JSON.stringify(db)); return true; } catch { return false; } };
    const rid = (n = 10) => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => 'abcdefghijkmnopqrstuvwxyz23456789'[b % 33]).join('');
    const bc = 'BroadcastChannel' in window ? new BroadcastChannel('letterstage-share-preview') : null;
    const subs = new Set();
    if (bc) bc.onmessage = e => subs.forEach(fn => fn(e.data));
    const emit = msg => { bc?.postMessage({ ...msg, tab: TAB }); };
    let pending = null;
    const need = (db, id, owner) => {
      if (!me) throw new Error('Sign in first.');
      const m = db.members[id]?.[me.id];
      if (!m) throw new Error('You’re not in this project any more.');
      if (owner && m.role !== 'owner') throw new Error('Only the person who shared this project can do that.');
    };
    const assemble = (db, id) => {
      const pr = db.projects[id]; if (!pr) return null;
      const order = pr.meta?.order || [], pcs = Object.values(db.pieces[id] || {}).map(r => r.data);
      pcs.sort((a, b) => (order.indexOf(a.id) + 1 || 1e9) - (order.indexOf(b.id) + 1 || 1e9));
      return { id, ownerId: pr.owner, name: pr.name, meta: pr.meta, updatedAt: pr.updatedAt, pieces: pcs, uploads: Object.values(db.uploads[id] || {}),
        members: Object.entries(db.members[id] || {}).map(([userId, m]) => ({ userId, ...m })) };
    };
    return {
      mode: 'preview',
      async restore() {
        let id = null; try { id = sessionStorage.getItem(ME); } catch { }
        // a fresh tab opened from an invite link starts signed out, so it can be someone else
        if (!id && !/^#invite/.test(location.hash)) { try { id = localStorage.getItem(LAST); } catch { } }
        const u = id && read().users[id];
        me = u ? { id, name: u.name, email: u.email } : null;
        if (me) try { sessionStorage.setItem(ME, me.id); } catch { }
        return me;
      },
      async requestCode(email, name) { pending = { email: email.trim().toLowerCase(), name: name.trim() }; return { sent: true }; },
      async verifyCode(code) {
        if (!pending) throw new Error('Ask for a code first.');
        if (!/^\d{6}$/.test(code.trim())) throw new Error('Type the 6 numbers from the email.');
        const db = read();
        let id = Object.keys(db.users).find(k => db.users[k].email === pending.email);
        if (!id) id = 'u' + rid(8);
        db.users[id] = { name: pending.name || db.users[id]?.name || pending.email.split('@')[0], email: pending.email };
        // keep names on member lists in step
        for (const pm of Object.values(db.members)) if (pm[id]) pm[id].name = db.users[id].name;
        write(db); pending = null;
        me = { id, ...db.users[id] };
        try { sessionStorage.setItem(ME, id); localStorage.setItem(LAST, id); } catch { }
        return me;
      },
      async signOut() {
        try { sessionStorage.removeItem(ME); if (localStorage.getItem(LAST) === me?.id) localStorage.removeItem(LAST); } catch { }
        me = null;
      },
      async list() {
        if (!me) return [];
        const db = read();
        return Object.keys(db.projects).filter(id => db.members[id]?.[me.id]).map(id => assemble(db, id));
      },
      async get(id) { const db = read(); return db.members[id]?.[me?.id] ? assemble(db, id) : null; },
      async create(p, meta) {
        if (!me) throw new Error('Sign in first.');
        const db = read(), id = 'p' + rid(10), now = Date.now();
        db.projects[id] = { owner: me.id, name: p.name, meta, createdAt: now, updatedAt: now, updatedBy: me.id };
        db.pieces[id] = Object.fromEntries(p.pieces.map(pc => [pc.id, { data: clone(pc), updatedAt: now, updatedBy: me.id }]));
        db.uploads[id] = Object.fromEntries((p.uploads || []).map(u => [u.id, clone(u)]));
        db.members[id] = { [me.id]: { role: 'owner', name: me.name, email: me.email, joinedAt: now } };
        if (!write(db)) throw new Error('This browser is full, so the project couldn’t be shared.');
        return id;
      },
      async put(id, ch) {
        const db = read(); need(db, id);
        const now = Date.now(), pr = db.projects[id];
        if (ch.name != null) pr.name = ch.name;
        if (ch.meta) pr.meta = ch.meta;
        for (const pc of ch.pieces || []) (db.pieces[id] ||= {})[pc.id] = { data: pc, updatedAt: now, updatedBy: me.id };
        for (const pcId of ch.removed || []) delete db.pieces[id]?.[pcId];
        for (const u of ch.uploads || []) (db.uploads[id] ||= {})[u.id] = u;
        pr.updatedAt = now; pr.updatedBy = me.id;
        if (!write(db)) throw new Error('This browser is full.');
        emit({ type: 'change', projectId: id, by: { id: me.id, name: me.name }, at: now, ...ch });
        return true;
      },
      async invite(id) {
        const db = read(); need(db, id, true);
        const token = rid(22);
        db.invites[token] = { projectId: id, role: 'editor', createdBy: me.id, createdAt: Date.now(), expiresAt: Date.now() + 14 * 864e5, uses: 0 };
        write(db); return token;
      },
      async invites(id) {
        const db = read(); if (db.members[id]?.[me?.id]?.role !== 'owner') return [];
        return Object.entries(db.invites).filter(([, v]) => v.projectId === id && !v.revokedAt && v.expiresAt > Date.now()).map(([token, v]) => ({ token, ...v }));
      },
      async revoke(token) { const db = read(), v = db.invites[token]; if (!v) return; need(db, v.projectId, true); v.revokedAt = Date.now(); write(db); },
      async preview(token) {
        const db = read(), v = db.invites[token];
        if (!v || !db.projects[v.projectId]) return { status: 'missing' };
        const pr = db.projects[v.projectId], from = db.users[v.createdBy]?.name || 'Someone';
        const base = { projectName: pr.name, from, pieces: Object.keys(db.pieces[v.projectId] || {}).length, projectId: v.projectId };
        if (v.revokedAt) return { ...base, status: 'off' };
        if (v.expiresAt < Date.now()) return { ...base, status: 'expired' };
        return { ...base, status: 'ok', member: !!(me && db.members[v.projectId]?.[me.id]) };
      },
      async accept(token) {
        if (!me) throw new Error('Sign in first.');
        const db = read(), v = db.invites[token];
        if (!v || v.revokedAt || v.expiresAt < Date.now() || !db.projects[v.projectId]) throw new Error('This invite link doesn’t work any more.');
        const m = (db.members[v.projectId] ||= {});
        if (!m[me.id]) { m[me.id] = { role: v.role, name: me.name, email: me.email, joinedAt: Date.now() }; v.uses++; }
        write(db); emit({ type: 'members', projectId: v.projectId, by: { id: me.id, name: me.name }, joined: true });
        return v.projectId;
      },
      async removeMember(id, userId) {
        const db = read(); need(db, id, userId !== me.id);
        if (db.members[id]?.[userId]?.role === 'owner') throw new Error('The owner can’t leave their own project. Delete it instead.');
        delete db.members[id][userId]; write(db);
        emit({ type: 'members', projectId: id, by: { id: me.id, name: me.name }, removed: userId });
      },
      async destroy(id) {
        const db = read(); need(db, id, true);
        for (const k of ['projects', 'pieces', 'uploads', 'members']) delete db[k][id];
        for (const [t, v] of Object.entries(db.invites)) if (v.projectId === id) delete db.invites[t];
        write(db); emit({ type: 'gone', projectId: id, by: { id: me.id, name: me.name } });
      },
      presence(id, pieceId) { if (me) emit({ type: 'presence', projectId: id, user: { id: me.id, name: me.name }, pieceId, at: Date.now() }); },
      ask() { emit({ type: 'presence-ask' }); },
      bye() { if (me) emit({ type: 'bye', user: { id: me.id } }); },
      watch(id, fn) { subs.add(fn); return () => subs.delete(fn); },
      onAny(fn) { subs.add(fn); },
    };
  };

  /* ---------------- live back end: Supabase ----------------
     NOT YET RUN against a real Supabase project (no account exists). The tables and rules it expects are in
     supabase/schema.sql, which has been tested on a local Postgres. */
  const Live = (cfg) => {
    let sb = null, pendingEmail = null;
    const subs = new Set(), chans = new Map();
    const fire = msg => subs.forEach(fn => fn(msg));
    const load = () => new Promise((res, rej) => {
      if (window.supabase?.createClient) return res();
      const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.min.js';
      s.onload = res; s.onerror = () => rej(new Error('Could not load sign-in.')); document.head.append(s);
    });
    const ok = ({ data, error }) => { if (error) throw new Error(error.message); return data; };
    const who = u => u ? { id: u.id, name: u.user_metadata?.name || u.email.split('@')[0], email: u.email } : null;
    const assemble = (pr, pieces, uploads, members) => {
      const order = pr.meta?.order || [];
      const pcs = pieces.map(r => r.data).sort((a, b) => (order.indexOf(a.id) + 1 || 1e9) - (order.indexOf(b.id) + 1 || 1e9));
      return { id: pr.id, ownerId: pr.owner_id, name: pr.name, meta: pr.meta, updatedAt: Date.parse(pr.updated_at), pieces: pcs,
        uploads: uploads.map(u => ({ id: u.id, ...u.data })), members: members.map(m => ({ userId: m.user_id, role: m.role, name: m.name, email: m.email })) };
    };
    return {
      mode: 'live',
      async restore() {
        await load(); sb = window.supabase.createClient(cfg.url, cfg.anonKey);
        const { data } = await sb.auth.getSession(); me = who(data.session?.user); return me;
      },
      async requestCode(email, name) {
        pendingEmail = email.trim().toLowerCase();
        ok(await sb.auth.signInWithOtp({ email: pendingEmail, options: { shouldCreateUser: true, data: { name: name.trim() } } }));
        return { sent: true };
      },
      async verifyCode(code) {
        const d = ok(await sb.auth.verifyOtp({ email: pendingEmail, token: code.trim(), type: 'email' }));
        me = who(d.user); return me;
      },
      async signOut() { await sb.auth.signOut(); me = null; },
      async list() {
        if (!me) return [];
        const prs = ok(await sb.from('shared_projects').select('*'));
        return Promise.all(prs.map(pr => this.get(pr.id, pr)));
      },
      async get(id, pr) {
        pr ||= ok(await sb.from('shared_projects').select('*').eq('id', id).maybeSingle()); if (!pr) return null;
        const [pieces, uploads, members] = await Promise.all([
          sb.from('shared_pieces').select('id,data').eq('project_id', id).then(ok),
          sb.from('shared_uploads').select('id,data').eq('project_id', id).then(ok),
          sb.from('project_members').select('user_id,role,name,email').eq('project_id', id).then(ok)]);
        return assemble(pr, pieces, uploads, members);
      },
      async create(p, meta) {
        const pr = ok(await sb.from('shared_projects').insert({ name: p.name, meta }).select().single());
        if (p.pieces.length) ok(await sb.from('shared_pieces').insert(p.pieces.map(pc => ({ project_id: pr.id, id: pc.id, data: pc }))));
        if (p.uploads?.length) ok(await sb.from('shared_uploads').insert(p.uploads.map(({ id, ...data }) => ({ project_id: pr.id, id, data }))));
        return pr.id;
      },
      async put(id, ch) {
        const row = {}; if (ch.name != null) row.name = ch.name; if (ch.meta) row.meta = ch.meta;
        const jobs = [];
        if (Object.keys(row).length) jobs.push(sb.from('shared_projects').update(row).eq('id', id).then(ok));
        if (ch.pieces?.length) jobs.push(sb.from('shared_pieces').upsert(ch.pieces.map(pc => ({ project_id: id, id: pc.id, data: pc }))).then(ok));
        if (ch.removed?.length) jobs.push(sb.from('shared_pieces').delete().eq('project_id', id).in('id', ch.removed).then(ok));
        if (ch.uploads?.length) jobs.push(sb.from('shared_uploads').upsert(ch.uploads.map(({ id: uid, ...data }) => ({ project_id: id, id: uid, data }))).then(ok));
        await Promise.all(jobs); return true;
      },
      async invite(id) { return ok(await sb.from('project_invites').insert({ project_id: id }).select('token').single()).token; },
      async invites(id) {
        const rows = ok(await sb.from('project_invites').select('*').eq('project_id', id).is('revoked_at', null).gt('expires_at', new Date().toISOString()));
        return rows.map(r => ({ token: r.token, createdAt: Date.parse(r.created_at), expiresAt: Date.parse(r.expires_at), uses: r.uses }));
      },
      async revoke(token) { ok(await sb.from('project_invites').update({ revoked_at: new Date().toISOString() }).eq('token', token)); },
      async preview(token) {
        const d = ok(await sb.rpc('invite_preview', { invite_token: token })) || { status: 'missing' };
        return { status: d.status, projectName: d.project_name, from: d.from_name, pieces: d.pieces, projectId: d.project_id, member: d.member };
      },
      async accept(token) { return ok(await sb.rpc('accept_invite', { invite_token: token })); },
      async removeMember(id, userId) { ok(await sb.from('project_members').delete().eq('project_id', id).eq('user_id', userId)); },
      async destroy(id) { ok(await sb.from('shared_projects').delete().eq('id', id)); },
      presence(id, pieceId) { chans.get(id)?.track({ id: me.id, name: me.name, pieceId, at: Date.now() }); },
      ask() { }, bye() { for (const c of chans.values()) c.untrack(); },
      tick() {
        for (const [id, c] of chans) for (const metas of Object.values(c.presenceState())) for (const m of metas) if (m.id !== me?.id) fire({ type: 'presence', projectId: id, user: { id: m.id, name: m.name }, pieceId: m.pieceId, at: Date.now() });
      },
      watch(id) {
        if (chans.has(id)) return () => { };
        const by = r => ({ id: r.updated_by, name: null });
        const c = sb.channel('project:' + id, { config: { presence: { key: me.id } } })
          .on('postgres_changes', { event: '*', schema: 'public', table: 'shared_pieces', filter: `project_id=eq.${id}` }, e => {
            if (e.eventType === 'DELETE') fire({ type: 'change', projectId: id, removed: [e.old.id], by: { id: null } });
            else fire({ type: 'change', projectId: id, pieces: [e.new.data], by: by(e.new) });
          })
          .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'shared_projects', filter: `id=eq.${id}` }, e => fire({ type: 'change', projectId: id, name: e.new.name, meta: e.new.meta, by: by(e.new) }))
          .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'shared_projects', filter: `id=eq.${id}` }, () => fire({ type: 'gone', projectId: id, by: { id: null } }))
          .on('postgres_changes', { event: '*', schema: 'public', table: 'project_members', filter: `project_id=eq.${id}` }, () => fire({ type: 'members', projectId: id, by: { id: null } }))
          .on('presence', { event: 'sync' }, () => this.tick())
          .subscribe();
        chans.set(id, c);
        return () => { };
      },
      onAny(fn) { subs.add(fn); },
    };
  };

  /* ---------------- shared helpers ---------------- */
  const prefsAll = () => { try { return JSON.parse(localStorage.getItem(PREFS_KEY) || '{}'); } catch { return {}; } };
  const prefsOf = id => prefsAll()[id] || {};
  function savePrefs(p) {
    const all = prefsAll(); all[p.shared.id] = { fav: !!p.fav, coll: p.coll || null, lastPiece: p.lastPiece || null };
    try { localStorage.setItem(PREFS_KEY, JSON.stringify(all)); } catch { }
  }
  const metaOf = p => ({ theme: p.theme || null, details: p.details || null, source: p.source || null, order: p.pieces.map(x => x.id), createdAt: p.createdAt || Date.now() });
  const strip = pc => clone(pc);
  function remember(row) {
    synced.set(row.id, { pieces: new Map(row.pieces.map(pc => [pc.id, JSON.stringify(pc)])), meta: JSON.stringify(row.meta || {}), name: row.name, uploads: new Set(row.uploads.map(u => u.id)) });
  }
  function rowToProject(row, into) {
    const pf = prefsOf(row.id), m = row.meta || {};
    const p = into || {};
    Object.assign(p, {
      id: 'sh-' + row.id, name: row.name, createdAt: m.createdAt || row.updatedAt, updatedAt: row.updatedAt || Date.now(),
      theme: m.theme || undefined, details: m.details || undefined, source: m.source || undefined,
      pieces: row.pieces, uploads: row.uploads, fav: pf.fav || undefined, coll: pf.coll || undefined, lastPiece: pf.lastPiece || undefined,
      example: undefined,
      shared: { id: row.id, ownerId: row.ownerId, role: row.members.find(x => x.userId === me?.id)?.role || 'editor', members: row.members },
    });
    remember(row); toApp.set(row.id, p);
    return p;
  }
  const initials = name => (name || '?').trim().split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase();
  const colorOf = id => COLORS[[...String(id)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7) % COLORS.length];
  function avatar(m, opts = {}) {
    const on = isHere(opts.project, m.userId);
    return el('span', { class: 'sh-av' + (on ? ' here' : '') + (opts.big ? ' big' : ''), style: `--c:${colorOf(m.userId)}`, title: m.name + (on ? ' · here now' : ''), 'aria-label': m.name, text: initials(m.name) });
  }
  const isHere = (sid, uid) => { const h = here.get(sid)?.get(uid); return !!h && Date.now() - h.at < 15000; };
  const herePeople = sid => [...(here.get(sid) || new Map()).entries()].filter(([, v]) => Date.now() - v.at < 15000).map(([id, v]) => ({ userId: id, ...v }));
  const firstName = n => (n || 'Someone').split(/\s+/)[0];

  /* ---------------- saving ---------------- */
  function save(p) {
    savePrefs(p);
    const sid = p.shared.id, prev = chains.get(sid) || Promise.resolve();
    const next = prev.then(() => push(p)).then(ok => Store.onSaved && Store.onSaved('shared', ok, p), err => { console.warn(err); Store.onSaved && Store.onSaved('shared', false, p); });
    chains.set(sid, next);
  }
  async function push(p) {
    const sid = p.shared.id, s = synced.get(sid) || { pieces: new Map(), meta: '', name: '', uploads: new Set() };
    const ch = {}, done = [];
    const pieces = [];
    for (const pc of p.pieces) { const j = JSON.stringify(pc); if (s.pieces.get(pc.id) !== j) { pieces.push(strip(pc)); done.push(() => s.pieces.set(pc.id, j)); } }
    const removed = [...s.pieces.keys()].filter(id => !p.pieces.some(x => x.id === id));
    const meta = metaOf(p), mj = JSON.stringify(meta);
    if (pieces.length) ch.pieces = pieces;
    if (removed.length) { ch.removed = removed; done.push(() => removed.forEach(id => s.pieces.delete(id))); }
    if (mj !== s.meta) { ch.meta = meta; done.push(() => { s.meta = mj; }); }
    if (p.name !== s.name) { ch.name = p.name; done.push(() => { s.name = p.name; }); }
    const ups = (p.uploads || []).filter(u => !s.uploads.has(u.id));
    if (ups.length) { ch.uploads = clone(ups); done.push(() => ups.forEach(u => s.uploads.add(u.id))); }
    if (!Object.keys(ch).length) return true;
    await B.put(sid, ch);
    done.forEach(f => f()); synced.set(sid, s);
    return true;
  }

  /* ---------------- remote changes ---------------- */
  let homeTimer, noteAt = {};
  const homeSoon = () => { clearTimeout(homeTimer); homeTimer = setTimeout(() => { if (App.view === 'home') renderHome(); }, 300); };
  function note(msg, key) { if (Date.now() - (noteAt[key] || 0) < 8000) return; noteAt[key] = Date.now(); toast(msg); }
  const nameOf = (sid, by) => by?.name || toApp.get(sid)?.shared.members.find(m => m.userId === by?.id)?.name || 'Someone';

  function onMessage(msg) {
    if (!msg || msg.tab === TAB) return;
    if (msg.type === 'presence-ask') { announce(); return; }
    if (msg.type === 'bye') { for (const m of here.values()) m.delete(msg.user.id); paintPresence(); return; }
    const p = toApp.get(msg.projectId);
    if (msg.type === 'presence') {
      if (!p || msg.user.id === me?.id) return;
      (here.get(msg.projectId) || here.set(msg.projectId, new Map()).get(msg.projectId)).set(msg.user.id, { name: msg.user.name, pieceId: msg.pieceId, at: msg.at });
      paintPresence(); return;
    }
    if (msg.type === 'members') { refreshMembers(msg.projectId, msg); return; }
    if (msg.type === 'gone') {
      if (!p) return;
      App.projects = App.projects.filter(x => x !== p); toApp.delete(msg.projectId);
      if (App.project === p) { renderHome(); toast(`${nameOf(msg.projectId, msg.by)} deleted “${p.name}” for everyone.`); } else homeSoon();
      return;
    }
    if (msg.type === 'change' && p) applyChange(p, msg);
  }

  function applyChange(p, msg) {
    const sid = p.shared.id, s = synced.get(sid), who = firstName(nameOf(sid, msg.by));
    const open = App.project === p && App.view === 'editor';
    // a drag on the same piece finishes first, then the change lands
    if (open && ed.drag && (msg.pieces || []).some(pc => pc.id === App.piece?.id)) { setTimeout(() => applyChange(p, msg), 250); return; }
    for (const u of msg.uploads || []) if (!(p.uploads ||= []).some(x => x.id === u.id)) { p.uploads.push(u); s?.uploads.add(u.id); registerUpload(u).then(() => open && changed()); }
    let touched = null;
    for (const data of msg.pieces || []) {
      const j = JSON.stringify(data); s?.pieces.set(data.id, j);
      let pc = p.pieces.find(x => x.id === data.id);
      if (pc && JSON.stringify(pc) === j) continue;
      if (!pc) { pc = data; p.pieces.push(pc); note(`${who} added ${pc.name}`, 'add' + pc.id); }
      else {
        const shapeWas = pc.shape || null, formatWas = pc.formatId;
        for (const k of Object.keys(pc)) delete pc[k];
        Object.assign(pc, data);
        if (open && App.piece === pc) {
          hist.cur = JSON.stringify(pc.design); hist.past = []; hist.future = []; updateHistUI();
          if (App.sel && !['inside', 'outside'].some(sd => pc.design?.[sd]?.items.some(i => i.id === App.sel))) App.sel = null;
          const nm = $('#ed-name'); if (document.activeElement !== nm) nm.value = pc.name;
          if ((pc.shape || null) !== shapeWas || pc.formatId !== formatWas) rebuildGeometry(); else changed(true);
        }
        touched = pc;
      }
      ensureDesignArt(pc.design).then(() => open && changed());
    }
    for (const id of msg.removed || []) {
      s?.pieces.delete(id);
      const i = p.pieces.findIndex(x => x.id === id); if (i < 0) continue;
      const [gone] = p.pieces.splice(i, 1);
      if (open && App.piece === gone) { if (p.pieces.length) openPiece(p.pieces[Math.max(0, i - 1)]); else renderHome(); toast(`${who} removed ${gone.name}`); }
      else note(`${who} removed ${gone.name}`, 'rm' + id);
    }
    if (msg.meta) {
      if (s) s.meta = JSON.stringify(msg.meta);
      const order = msg.meta.order || [];
      p.pieces.sort((a, b) => (order.indexOf(a.id) + 1 || 1e9) - (order.indexOf(b.id) + 1 || 1e9));
      p.theme = msg.meta.theme || undefined; p.details = msg.meta.details || undefined;
    }
    if (msg.name != null && msg.name !== p.name) {
      p.name = msg.name; if (s) s.name = msg.name;
      const pj = $('#ed-proj'); if (open && document.activeElement !== pj) pj.value = p.name;
    }
    p.updatedAt = msg.at || Date.now();
    if (touched) {
      p.shared.lastBy = { name: nameOf(sid, msg.by), at: Date.now(), pieceId: touched.id };
      if (open) { renderStrip(); if (App.piece !== touched) note(`${who} is changing ${touched.name}`, 'ch' + touched.id); flash(touched.id); }
    } else if (open) renderStrip();
    if (!open) homeSoon();
  }
  function flash(pieceId) {
    requestAnimationFrame(() => {
      const i = App.project?.pieces.findIndex(x => x.id === pieceId);
      const chip = $$('#pieces-strip .pc-wrap')[i]; if (chip) { chip.classList.remove('sh-flash'); void chip.offsetWidth; chip.classList.add('sh-flash'); }
    });
  }
  async function refreshMembers(sid, msg) {
    const p = toApp.get(sid);
    const row = await B.get(sid).catch(() => null);
    if (!row) {
      if (p) { App.projects = App.projects.filter(x => x !== p); toApp.delete(sid); if (App.project === p) { renderHome(); toast(`You’re no longer in “${p.name}”.`); } else homeSoon(); }
      return;
    }
    if (p) { p.shared.members = row.members; p.shared.role = row.members.find(x => x.userId === me?.id)?.role || 'editor'; }
    else { const np = rowToProject(row); App.projects.push(np); watch(np); homeSoon(); }
    if (msg?.joined && msg.by?.id !== me?.id) note(`${msg.by.name} joined “${row.name}”`, 'join' + msg.by.id);
    paintPresence();
    if ($('#share')?.open && Dlg.project === p) Dlg.render();
  }

  /* ---------------- presence: who's here, on which piece ---------------- */
  let beat = null;
  function announce() {
    if (!me || App.view !== 'editor' || !App.project?.shared) return;
    B.presence(App.project.shared.id, App.piece?.id || null);
  }
  function startBeat() { clearInterval(beat); beat = setInterval(() => { announce(); B.tick?.(); paintPresence(); }, 5000); }
  function paintPresence() {
    const p = App.project;
    const box = $('#share-faces'); if (!box) return;
    box.innerHTML = '';
    if (App.view !== 'editor' || !p?.shared) { box.hidden = true; return; }
    box.hidden = false;
    const sid = p.shared.id, others = p.shared.members.filter(m => m.userId !== me?.id);
    others.sort((a, b) => isHere(sid, b.userId) - isHere(sid, a.userId));
    for (const m of others.slice(0, 3)) put(box, avatar(m, { project: sid }));
    if (others.length > 3) put(box, el('span', { class: 'sh-av more', text: '+' + (others.length - 3) }));
    // little faces on the pieces someone else has open
    $$('#pieces-strip .sh-dot').forEach(d => d.remove());
    const wraps = $$('#pieces-strip .pc-wrap');
    for (const h of herePeople(sid)) {
      const i = p.pieces.findIndex(x => x.id === h.pieceId); if (i < 0 || !wraps[i]) continue;
      put(wraps[i], el('span', { class: 'sh-dot', style: `--c:${colorOf(h.userId)}`, title: `${h.name} is here`, text: initials(h.name) }));
    }
  }

  /* ---------------- watching ---------------- */
  const watching = new Set();
  function watch(p) { if (!p?.shared || watching.has(p.shared.id)) return; watching.add(p.shared.id); B.watch(p.shared.id, onMessage); }

  /* ---------------- the share dialog ---------------- */
  const Dlg = {
    project: null, step: 'start', email: '', name: '', err: '', busy: false, link: null, invite: null,
    open(p) { this.project = p; this.err = ''; this.link = null; this.step = me ? 'people' : 'signin'; this.render(); const d = $('#share'); if (!d.open) d.showModal(); },
    openAccount(then) { this.project = null; this.invite = null; this.account = then || (() => { }); this.err = ''; this.step = 'signin'; this.render(); const d = $('#share'); if (!d.open) d.showModal(); },
    openInvite(token) { this.project = null; this.invite = { token }; this.err = ''; this.step = 'invite'; this.render(); const d = $('#share'); if (!d.open) d.showModal(); },
    close() { const d = $('#share'); if (d.open) d.close(); this.invite = null; this.account = null; },
    async render() {
      const run = this.run = (this.run || 0) + 1;
      const body = $('#share-body'), title = $('#share-title'); body.innerHTML = '';
      const p = this.project;
      if (this.step === 'invite') return this.renderInvite(body, title, run);
      if (this.account) { title.textContent = 'Sign in'; if (!me) return this.renderSignIn(body, 'Sign in to Letterstage', 'Use your email and we’ll send you a 6-digit code. There’s no password. Signing in lets you share projects and open shared ones on any device.', () => { const t = this.account; this.close(); toast(`Signed in as ${me.email}.`); t(); }); const t = this.account; this.close(); return t(); }
      title.textContent = p ? `Share “${p.name}”` : 'Shared projects';
      if (!me) return this.renderSignIn(body, 'Sign in to share', 'So the people you invite know it’s you, and so you can open shared projects on any device. We email you a 6-digit code. There’s no password.', () => { this.step = 'people'; this.render(); });
      if (!p.shared) {
        put(body, 
          el('div', { class: 'sh-intro' }, [
            el('img', { src: flatLay(p, 420, 300), alt: '' }),
            el('div', {}, [
              el('p', { class: 'sh-lede', text: 'Invite people into this project. They’ll see every piece and can change any of them. Everyone sees changes as they’re made.' }),
              el('p', { class: 'field-note', text: `Sharing copies “${p.name}” to your Letterstage account so the people you invite can open it. Projects you don’t share stay in this browser only.` }),
              this.errLine(),
              el('button', { type: 'button', class: 'btn', disabled: this.busy, onclick: () => this.makeShared(), text: this.busy ? 'Sharing…' : 'Share this project' }),
            ])]));
        return;
      }
      const sid = p.shared.id, owner = p.shared.role === 'owner';
      const members = [...p.shared.members].sort((a, b) => (b.role === 'owner') - (a.role === 'owner'));
      const list = el('ul', { class: 'sh-people' }, members.map(m => {
        const isMe = m.userId === me.id, h = herePeople(sid).find(x => x.userId === m.userId);
        const on = h && p.pieces.find(x => x.id === h.pieceId);
        return el('li', {}, [avatar(m, { project: sid, big: true }),
          el('span', { class: 'sh-who' }, [el('b', { text: m.name + (isMe ? ' (you)' : '') }), el('small', { text: [m.email, h ? (on ? `here now, on ${on.name}` : 'here now') : null].filter(Boolean).join(' · ') })]),
          el('span', { class: 'sh-role', text: m.role === 'owner' ? 'Owner' : 'Can edit' }),
          owner && !isMe ? el('button', { type: 'button', class: 'link sh-x', onclick: () => this.remove(m), text: 'Remove' }) : null]);
      }));
      put(body, el('h4', { class: 'sh-h', text: 'People in this project' }), list);
      if (owner) {
        const inv = el('div', { class: 'send-opt sh-invite' }, [
          el('div', { class: 'send-head' }, [el('b', { text: 'Invite someone' }), el('small', { text: 'Make a link and send it however you like: a text, an email or a message. Whoever opens it signs in with their email and can then see and change every piece.' })]),
        ]);
        if (this.link) {
          const url = this.link, inp = el('input', { type: 'text', readonly: true, value: url, 'aria-label': 'Invite link', onfocus: e => e.target.select() });
          const subj = `Come and design “${p.name}” with me`, msg = `I’m making “${p.name}” in Letterstage. This link lets you see the pieces and change them with me:\n\n${url}\n\n${me.name}`;
          put(inv, el('div', { class: 'sh-link' }, [inp,
            el('button', { type: 'button', class: 'btn sm', onclick: async e => { try { await navigator.clipboard.writeText(url); e.target.textContent = 'Copied'; } catch { inp.select(); document.execCommand('copy'); e.target.textContent = 'Copied'; } }, text: 'Copy link' }),
            el('a', { class: 'btn ghost sm', href: `mailto:?subject=${encodeURIComponent(subj)}&body=${encodeURIComponent(msg)}`, text: 'Email it' })]),
            el('p', { class: 'field-note', text: 'Anyone with this link can join and edit until you turn it off. It stops working after 14 days.' }));
        } else put(inv, el('button', { type: 'button', class: 'btn', disabled: this.busy, onclick: () => this.makeLink(), text: 'Make an invite link' }));
        put(inv, this.errLine());
        put(body, inv);
        const links = await B.invites(sid).catch(() => []);
        if (run !== this.run) return;
        if (links.length) put(body, el('h4', { class: 'sh-h', text: 'Invite links that work now' }),
          el('ul', { class: 'sh-links' }, links.map(l => el('li', {}, [
            el('span', {}, [el('b', { text: `Made ${ago(l.createdAt)}` }), el('small', { text: ` · ${l.uses ? `${l.uses} joined` : 'nobody has joined yet'} · works until ${new Date(l.expiresAt).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}` })]),
            el('button', { type: 'button', class: 'link sh-x', onclick: async () => { await B.revoke(l.token); if (this.link?.endsWith(l.token)) this.link = null; this.render(); toast('That invite link is turned off.'); }, text: 'Turn off' })]))));
      } else put(body, el('p', { class: 'field-note', text: `${firstName(members.find(m => m.role === 'owner')?.name)} can invite more people.` }));
      put(body, el('div', { class: 'sh-foot' }, [
        el('small', { text: `Signed in as ${me.email}${B.mode === 'preview' ? ' · preview' : ''}` }),
        el('button', { type: 'button', class: 'link', onclick: () => owner ? this.destroy() : this.leave(), text: owner ? 'Delete for everyone' : 'Leave project' })]));
    },
    errLine() { return this.err ? el('p', { class: 'sh-err', role: 'alert', text: this.err }) : null; },
    renderSignIn(body, heading, why, then) {
      const preview = B.mode === 'preview';
      put(body, el('h3', { class: 'sh-h3', text: heading }), el('p', { class: 'sh-lede', text: why }));
      if (this.step !== 'code') {
        const nm = el('input', { type: 'text', autocomplete: 'name', value: this.name, placeholder: 'Your name' });
        const em = el('input', { type: 'email', autocomplete: 'email', value: this.email, placeholder: 'you@example.com' });
        const go = async () => {
          this.name = nm.value.trim(); this.email = em.value.trim(); this.err = '';
          if (!this.name) { this.err = 'Add your name so people know who you are.'; return this.render(); }
          if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(this.email)) { this.err = 'That email doesn’t look right.'; return this.render(); }
          try { await B.requestCode(this.email, this.name); this.back = this.step; this.step = 'code'; this.then = then; } catch (e) { this.err = e.message; }
          this.render();
        };
        [nm, em].forEach(i => i.onkeydown = e => { if (e.key === 'Enter') go(); });
        put(body, field('Your name', nm), field('Email', em), this.errLine(), el('button', { type: 'button', class: 'btn wide', onclick: go, text: 'Email me a code' }));
        requestAnimationFrame(() => (this.name ? em : nm).focus());
      } else {
        const code = el('input', { type: 'text', inputmode: 'numeric', autocomplete: 'one-time-code', maxlength: 6, placeholder: '6 numbers', class: 'sh-code' });
        const go = async () => {
          this.err = '';
          try { await B.verifyCode(code.value); await afterSignIn(); this.step = this.back === 'invite' ? 'invite' : 'people'; const t = this.then; this.then = null; if (t) return t(); } catch (e) { this.err = e.message; }
          this.render();
        };
        code.onkeydown = e => { if (e.key === 'Enter') go(); };
        put(body, el('p', {}, ['We sent a code to ', el('b', { text: this.email }), '.']),
          preview ? el('p', { class: 'sh-preview-note', text: 'Preview: no email is sent. Type any 6 numbers.' }) : null,
          field('Code', code), this.errLine(),
          el('button', { type: 'button', class: 'btn wide', onclick: go, text: 'Sign in' }),
          el('button', { type: 'button', class: 'link sh-back', onclick: () => { this.step = this.back || 'people'; this.err = ''; this.render(); }, text: 'Use a different email' }));
        requestAnimationFrame(() => code.focus());
      }
    },
    async renderInvite(body, title, run) {
      const tk = this.invite.token;
      const info = await B.preview(tk).catch(() => ({ status: 'missing' }));
      if (run !== this.run) return;
      title.textContent = info.projectName ? `You’re invited to “${info.projectName}”` : 'Invite link';
      body.innerHTML = '';
      if (info.status !== 'ok') {
        put(body, el('p', { class: 'sh-lede', text: info.status === 'off' ? `${info.from} turned this invite link off. Ask them for a new one.` : info.status === 'expired' ? `This invite link is more than 14 days old, so it no longer works. Ask ${info.from} for a new one.` : 'This invite link doesn’t work. Check that it was copied whole, or ask for a new one.' }),
          el('button', { type: 'button', class: 'btn', onclick: () => this.close(), text: 'Go to the studio' }));
        return;
      }
      put(body, el('div', { class: 'sh-card' }, [
        el('span', { class: 'sh-env', 'aria-hidden': 'true' }),
        el('div', {}, [el('b', { text: `${info.from} invited you to design together` }),
          el('small', { text: `“${info.projectName}” · ${info.pieces} piece${info.pieces === 1 ? '' : 's'}. You can see and change every piece, and you’ll see each other’s changes as they’re made.` })])]));
      if (!me) return this.renderSignIn(body, 'Sign in to join', 'Use your email. We send you a 6-digit code, so there’s no password to remember.', () => this.join(tk));
      if (info.member) {
        put(body, el('p', { class: 'field-note', text: `You’re already in this project as ${me.name}.` }),
          el('div', { class: 'sh-row' }, [el('button', { type: 'button', class: 'btn', onclick: () => this.join(tk), text: 'Open the project' }),
            B.mode === 'preview' ? el('button', { type: 'button', class: 'link', onclick: async () => { await B.signOut(); await afterSignIn(); this.name = ''; this.email = ''; this.render(); }, text: 'Try it as someone else' }) : null]));
        return;
      }
      put(body, this.errLine(),
        el('div', { class: 'sh-row' }, [el('button', { type: 'button', class: 'btn', onclick: () => this.join(tk), text: `Join as ${me.name}` }),
          el('button', { type: 'button', class: 'link', onclick: async () => { await B.signOut(); await afterSignIn(); this.name = ''; this.email = ''; this.render(); }, text: 'Not you?' })]));
    },
    async join(token) {
      try {
        const sid = await B.accept(token);
        let p = toApp.get(sid);
        const row = await B.get(sid);
        if (p) rowToProject(row, p); else { p = rowToProject(row); App.projects.push(p); }
        watch(p); await loadUploads(p); await Promise.all(p.pieces.map(pc => ensureDesignArt(pc.design)));
        history.replaceState(null, '', location.pathname);
        this.close(); openProject(p); announce();
        track('project_joined', { pieces: p.pieces.length });
        toast(`You’re in. Changes you make here show up for everyone in “${p.name}”.`);
      } catch (e) { this.err = e.message; this.render(); }
    },
    async makeShared() {
      const p = this.project; this.busy = true; this.err = ''; this.render();
      try {
        const sid = await B.create(p, metaOf(p));
        const row = await B.get(sid);
        const was = p.id;
        rowToProject(row, p); savePrefs(p);
        Store.remove(was);
        watch(p); announce(); renderStrip(); paintPresence(); $('#save-state').textContent = '✓ Shared';
        track('project_shared', { pieces: p.pieces.length });
        this.link = null; await this.makeLink(true);
      } catch (e) { this.err = e.message; }
      this.busy = false; this.render();
    },
    async makeLink(quiet) {
      try { const t = await B.invite(this.project.shared.id); this.link = `${location.origin}${location.pathname}#invite/${t}`; if (!quiet) track('invite_link_made', {}); } catch (e) { this.err = e.message; }
      if (!quiet) this.render();
    },
    async remove(m) {
      if (!confirm(`Remove ${m.name} from “${this.project.name}”? They won’t be able to open it any more.`)) return;
      try { await B.removeMember(this.project.shared.id, m.userId); await refreshMembers(this.project.shared.id); } catch (e) { this.err = e.message; }
      this.render();
    },
    async leave() {
      const p = this.project;
      if (!confirm(`Leave “${p.name}”? You won’t see it any more unless you’re invited again.`)) return;
      try { await B.removeMember(p.shared.id, me.id); dropLocal(p); this.close(); renderHome(); toast(`You left “${p.name}”.`); } catch (e) { this.err = e.message; this.render(); }
    },
    async destroy() {
      const p = this.project;
      if (!confirm(`Delete “${p.name}” for everyone? Nobody will be able to open it, and this can’t be undone. You can download a copy first from the piece menu.`)) return;
      try { await B.destroy(p.shared.id); dropLocal(p); this.close(); renderHome(); toast(`Deleted “${p.name}” for everyone.`); } catch (e) { this.err = e.message; this.render(); }
    },
  };
  function dropLocal(p) { App.projects = App.projects.filter(x => x !== p); toApp.delete(p.shared.id); watching.delete(p.shared.id); if (App.project === p) App.project = null; }

  async function afterSignIn() {
    // shared projects come and go with who's signed in
    App.projects = App.projects.filter(p => !p.shared); toApp.clear(); watching.clear(); here.clear();
    if (me) for (const row of await B.list().catch(() => [])) { const p = rowToProject(row); App.projects.push(p); watch(p); await loadUploads(p); await Promise.all(p.pieces.map(pc => ensureDesignArt(pc.design))); }
    announce(); B.ask(); paintPresence();
    if (App.view === 'home') renderHome();
  }

  return {
    get me() { return me; }, get mode() { return B?.mode; },
    async init() {
      const cfg = window.LETTERSTAGE_SHARE || {};
      B = /^https:\/\//.test(cfg.url || '') && cfg.anonKey ? Live(cfg) : Demo();
      try { await B.restore(); } catch (e) { console.warn(e); B = Demo(); await B.restore(); }
      B.onAny(onMessage);
      startBeat();
      addEventListener('pagehide', () => B.bye());
      document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { announce(); B.ask(); } });
    },
    async projects() {
      const out = [];
      for (const row of await B.list().catch(e => { console.warn(e); return []; })) { const p = rowToProject(row); out.push(p); watch(p); }
      setTimeout(() => { announce(); B.ask(); }, 50);
      return out;
    },
    save,
    open(p) { Dlg.open(p); },
    signIn(then) { Dlg.openAccount(then); },
    openInvite(token) { Dlg.openInvite(token); },
    close() { Dlg.close(); },
    entered() { announce(); paintPresence(); },
    faces: paintPresence,
    avatars(p, n = 3) { const sid = p.shared.id; return el('span', { class: 'sh-faces small' }, p.shared.members.slice(0, n).map(m => avatar(m, { project: sid }))); },
    leaveOrDelete(p) { Dlg.project = p; return p.shared.role === 'owner' ? Dlg.destroy() : Dlg.leave(); },
    async signOut() { await B.signOut(); await afterSignIn(); toast('Signed out of shared projects on this device.'); },
  };
})();
