/* Letterstage Studio — project storage.
   In a published Artifact each signed-in person's projects live in the artifact's
   db under their private path (data/users/<id>/projects). Anywhere else — or for
   viewers who can't write — projects stay in this browser's localStorage. */

const Store = (() => {
  const LS_KEY = 'letterstage.projects.v2';
  let db = null, base = null, mode = 'local';
  const queue = new Map(); // project id → { running, next }

  const lsRead = () => { try { return JSON.parse(localStorage.getItem(LS_KEY) || '[]'); } catch { return []; } };
  const lsWrite = list => { try { localStorage.setItem(LS_KEY, JSON.stringify(list)); return true; } catch { return false; /* storage full or blocked */ } };

  // Online storage gets 4 s to answer; after that the studio opens with this browser's projects and stays local,
  // so a late answer can't switch storage under a project that is already open (Dec 29).
  async function init(wait = 4000) {
    if (!window.claude?.use) return mode;
    let gaveUp = false;
    const tryCloud = (async () => {
      try {
        const [d, u] = await Promise.all([window.claude.use('db'), window.claude.use('user')]);
        const id = u ? await u.id() : null;
        if (d && id && !gaveUp) { db = d; base = `data/users/${id}/projects`; mode = 'cloud'; }
      } catch { /* stay local */ }
    })();
    await Promise.race([tryCloud, new Promise(r => setTimeout(() => { gaveUp = true; r(); }, wait))]);
    return mode;
  }

  async function list() {
    if (mode === 'cloud') {
      try {
        const snap = await db.collection(base).get();
        return snap.docs.map(d => ({ ...JSON.parse(JSON.stringify(d.data())), id: d.id }));
      } catch { mode = 'local'; }
    }
    return lsRead();
  }

  async function write(p) {
    const body = JSON.parse(JSON.stringify(p));
    if (mode === 'cloud') {
      try { await db.doc(`${base}/${p.id}`).set(body); return true; }
      catch { mode = 'local'; }
    }
    const all = lsRead().filter(x => x.id !== p.id); all.unshift(body); return lsWrite(all);
  }

  // One write at a time per project; the latest state always wins.
  function save(p) {
    if (p.shared && typeof Share !== 'undefined') return Share.save(p); // shared projects live online, see js/share.js
    const q = queue.get(p.id) || { running: false, next: null };
    queue.set(p.id, q);
    q.next = p;
    if (q.running) return;
    const run = async () => {
      q.running = true;
      while (q.next) { const cur = q.next; q.next = null; let ok = false; try { ok = await write(cur); } catch { ok = false; } Store.onSaved && Store.onSaved(mode, ok, cur); }
      q.running = false;
    };
    run();
  }

  async function remove(id) {
    if (String(id).startsWith('sh-')) return; // shared projects are left or deleted through Share
    if (mode === 'cloud') { try { await db.doc(`${base}/${id}`).delete(); return; } catch { mode = 'local'; } }
    lsWrite(lsRead().filter(x => x.id !== id));
  }

  return { init, list, save, remove, get mode() { return mode; }, onSaved: null };
})();
