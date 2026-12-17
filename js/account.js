/* Letterstage: your account card and backups.
   Projects, dates, clubs and collections live in this browser (or in the artifact's db, see js/store.js).
   A backup is one file with all of them, so someone can keep a safe copy or open their studio on
   another device. Sign-in shows only when real accounts are switched on (Supabase keys in
   js/site-config.js); until then the card says plainly that there are no accounts yet. */

const Account = (() => {
  const KEYS = ['letterstage.clubs.v1', 'letterstage.dates.v1', 'letterstage.collections'];
  const readKey = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
  const plural = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`;
  const live = () => typeof Share !== 'undefined' && Share.mode === 'live';
  const own = () => App.projects.filter(p => !p.shared);

  function counts() {
    const mine = own().filter(p => !p.example).length;
    const d = (readKey('letterstage.dates.v1') || []).length, c = (readKey('letterstage.clubs.v1') || []).length;
    return [plural(mine, 'project'), d ? plural(d, 'date') : null, c ? plural(c, 'club') : null].filter(Boolean);
  }
  const listWords = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];

  function backup() {
    const data = {}; for (const k of KEYS) { const v = readKey(k); if (v != null) data[k] = v; }
    const file = { letterstage: 'backup', version: 1, savedAt: new Date().toISOString(), projects: JSON.parse(JSON.stringify(own())), data };
    const blob = new Blob([JSON.stringify(file)], { type: 'application/json' });
    const a = el('a', { href: URL.createObjectURL(blob), download: `letterstage-backup-${new Date().toISOString().slice(0, 10)}.json` });
    document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    try { localStorage.setItem('letterstage.backedUp', String(Date.now())); } catch { }
    track('backup_saved', { projects: file.projects.length });
    toast('Backup saved to your downloads. Open it on another device from Account.');
  }

  function restore() {
    const inp = el('input', { type: 'file', accept: '.json,application/json' });
    inp.addEventListener('change', async () => {
      const f = inp.files[0]; if (!f) return;
      let file; try { file = JSON.parse(await f.text()); } catch { file = null; }
      if (file && !file.projects && file.project && typeof importProject === 'function') return toast('That’s a single project. Use “Open a downloaded project” for it.');
      if (!file || file.letterstage !== 'backup' || !Array.isArray(file.projects)) return toast('That file isn’t a Letterstage backup.');
      let added = 0, updated = 0;
      for (const src of file.projects) {
        if (!src?.id || !Array.isArray(src.pieces) || !src.pieces.every(pc => FORMAT[pc.formatId])) continue;
        const p = JSON.parse(JSON.stringify(src)); delete p.shared;
        const i = App.projects.findIndex(x => x.id === p.id);
        if (i >= 0) { if ((p.updatedAt || 0) <= (App.projects[i].updatedAt || 0)) continue; App.projects[i] = p; updated++; }
        else { App.projects.push(p); added++; }
        registerLooks(p); await loadUploads(p); await Promise.all(p.pieces.map(pc => ensureDesignArt(pc.design)));
        Store.save(p);
      }
      const extra = [];
      for (const k of KEYS) {
        const theirs = file.data?.[k]; if (!Array.isArray(theirs)) continue;
        const mine = readKey(k) || (k === 'letterstage.collections' ? Colls.list() : []);
        const fresh = theirs.filter(x => x?.id && !mine.some(m => m.id === x.id));
        if (!fresh.length) continue;
        try { localStorage.setItem(k, JSON.stringify([...mine, ...fresh])); } catch { continue; }
        if (k !== 'letterstage.collections') extra.push(plural(fresh.length, k.includes('dates') ? 'date' : 'club'));
      }
      track('backup_opened', { added, updated });
      $('#life-dlg')?.open && $('#life-dlg').close();
      renderHome(); if (typeof Life !== 'undefined') Life.refreshBadges?.();
      const got = [added ? plural(added, 'project') : null, updated ? `${plural(updated, 'newer project')}` : null, ...extra].filter(Boolean);
      toast(got.length ? `Added ${listWords(got)} from your backup.` : 'Everything in that backup is already here.');
    });
    inp.click();
  }

  // the card at the top of the account dialog
  function card(close) {
    const cloud = Store.mode === 'cloud', me = typeof Share !== 'undefined' ? Share.me : null;
    const last = +(readKey('letterstage.backedUp') || 0);
    const where = cloud ? 'Saved to your account' : 'Saved in this browser';
    const say = cloud ? `${listWords(counts())}, kept with your account.`
      : `${listWords(counts())} on this device. To keep a safe copy, or to carry everything to your phone or another computer, save a backup and open it there.`;
    const sign = me ? el('div', { class: 'acct-row' }, [el('span', { text: `Signed in as ${me.email}` }), el('button', { type: 'button', class: 'link', onclick: async () => { close(); await Share.signOut(); paint(); }, text: 'Sign out' })])
      : live() ? el('div', { class: 'acct-row' }, [el('span', { text: 'Sign in with your email to share projects and open shared ones on any device.' }), el('button', { type: 'button', class: 'btn sm ghost', onclick: () => { close(); signIn(); }, text: 'Sign in' })])
      : el('p', { class: 'acct-note', text: 'There are no accounts in this test version, so there’s nothing to sign in to.' });
    return el('section', { class: 'acct-card', 'aria-label': 'Your work' }, [
      el('div', { class: 'acct-top' }, [el('span', { class: 'acct-dot', 'aria-hidden': 'true' }), el('b', { text: where })]),
      el('p', { text: say }),
      cloud ? null : el('div', { class: 'acct-acts' }, [
        el('button', { type: 'button', class: 'btn sm', onclick: backup, text: 'Save a backup' }),
        el('button', { type: 'button', class: 'link', onclick: () => { close(); restore(); }, text: 'Open a backup' })]),
      !cloud && last ? el('small', { class: 'acct-last', text: `Last backup ${new Date(last).toLocaleDateString(undefined, { day: 'numeric', month: 'long' })}` }) : null,
      sign]);
  }

  function signIn() { if (live() && Share.signIn) Share.signIn(() => paint()); }

  // header: a Sign in button only when there is something real to sign in to
  function paint() {
    const b = $('#signin-btn'); if (!b) return;
    b.hidden = !(live() && !Share.me);
  }

  return { card, backup, restore, signIn, paint };
})();
