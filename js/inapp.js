/* Letterstage: the browsers built into Instagram, Facebook, TikTok and other apps can't save files.
   A download there says nothing, or looks done while nothing lands on the phone (Dec 29 phone audit).
   So before a file is made we check, and offer a way to Safari (or Chrome) that carries the work along:
   the link holds the project, packed small, and the studio opens it on the other side (#carry=…).
   ?inapp=Instagram (or any app name) acts as if we were inside that app, for testing. */
(function () {
  var ua = navigator.userAgent || '';
  var APPS = [[/Instagram/i, 'Instagram'], [/FBAN|FBAV|FB_IAB|FBIOS|FB4A/, 'Facebook'], [/Messenger/i, 'Messenger'],
    [/musical_ly|TikTok|BytedanceWebview/i, 'TikTok'], [/Snapchat/i, 'Snapchat'], [/LinkedInApp/i, 'LinkedIn'], [/ Line\//, 'LINE']];
  var forced = (location.search.match(/[?&]inapp=?([^&]*)/) || [])[1];
  var app = forced !== undefined ? (decodeURIComponent(forced) || 'Instagram') : (APPS.find(function (a) { return a[0].test(ua); }) || [])[1] || null;
  var ios = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var browser = ios || forced !== undefined ? 'Safari' : 'your browser';

  // ---- packing a project (or any plain data) into a link ----
  var b64 = function (bytes) { var s = ''; for (var i = 0; i < bytes.length; i += 8192) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 8192)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
  var unb64 = function (t) { t = t.replace(/-/g, '+').replace(/_/g, '/'); var s = atob(t), out = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) out[i] = s.charCodeAt(i); return out; };
  var stream = function (bytes, T) { return new Response(new Blob([bytes]).stream().pipeThrough(new T('gzip'))).arrayBuffer().then(function (b) { return new Uint8Array(b); }); };
  function pack(data) {
    var raw = new TextEncoder().encode(JSON.stringify(data));
    if (window.CompressionStream) return stream(raw, CompressionStream).then(function (z) { return 'z' + b64(z); });
    return Promise.resolve('j' + b64(raw));
  }
  function unpack(text) {
    var kind = text[0], bytes = unb64(text.slice(1));
    var done = kind === 'z' ? stream(bytes, DecompressionStream) : Promise.resolve(bytes);
    return done.then(function (b) { return JSON.parse(new TextDecoder().decode(b)); });
  }
  // the link to open elsewhere: this page, plus the work when there is some (very large work stays behind)
  function linkFor(data) {
    var base = location.origin + location.pathname + location.search.replace(/[?&]inapp=?[^&]*/, '').replace(/^&/, '?');
    if (!data) return Promise.resolve({ url: base + (/^#carry=/.test(location.hash) ? '' : location.hash), carried: false });
    // data may be a list, fullest first (a project with its photos, then without them): the first that fits is used
    var tries = Array.isArray(data) ? data : [data];
    var next = function (i) {
      if (i >= tries.length) return Promise.resolve({ url: base, carried: false, tooBig: true });
      return pack(tries[i]).then(function (t) { return t.length < 60000 ? { url: base + '#carry=' + t, carried: true, lighter: i > 0 } : next(i + 1); },
        function () { return { url: base, carried: false }; });
    };
    return next(0);
  }
  // the link this page was opened with, if it carries work: read once, then taken off the address
  function takeCarried() {
    var m = location.hash.match(/^#carry=([\w-]+)/); if (!m) return Promise.resolve(null);
    history.replaceState(history.state, '', location.pathname + location.search);
    return unpack(m[1]).catch(function () { return null; });
  }

  // ---- the sheet ----
  var css = 'dialog.ia-veil{position:fixed;inset:0;z-index:2147483000;width:100%;height:100%;max-width:none;max-height:none;margin:0;border:0;border-radius:0;box-shadow:none;overflow:auto;background:rgba(20,24,40,.32);align-items:flex-end;justify-content:center;padding:0}dialog.ia-veil[open]{display:flex}dialog.ia-veil::backdrop{background:transparent;backdrop-filter:none}' +
    '@media (min-width:640px){dialog.ia-veil{align-items:center;padding:24px}}' +
    '.ia-sheet{background:#fff;color:#1F2433;width:100%;max-width:440px;border-radius:16px 16px 0 0;padding:24px 22px calc(22px + env(safe-area-inset-bottom));font:400 16px/1.5 Inter,system-ui,-apple-system,sans-serif;box-shadow:0 -1px 0 #DCE3F2}' +
    '@media (min-width:640px){.ia-sheet{border-radius:16px;border:1px solid #DCE3F2;box-shadow:none}}' +
    '.ia-sheet h2{font:400 22px/1.25 "EB Garamond","Cormorant Garamond",Georgia,serif;margin:0 0 8px;color:#1F2433}' +
    '.ia-sheet p{margin:0 0 14px;font-size:16px;color:#3A4054}' +
    '.ia-sheet ol{margin:0 0 18px;padding-left:22px;font-size:16px;color:#3A4054}.ia-sheet li{margin:0 0 6px}' +
    '.ia-sheet .ia-small{font-size:12px;color:#6B7185;margin:-6px 0 14px}' +
    '.ia-row{display:flex;gap:10px}.ia-row button{flex:1;min-height:44px;border-radius:12px;font:500 16px Inter,system-ui,sans-serif;cursor:pointer}' +
    '.ia-go{background:#183DA4;color:#fff;border:1px solid #183DA4}.ia-no{background:#fff;color:#1F2433;border:1px solid #DCE3F2}' +
    '.ia-link{width:100%;box-sizing:border-box;font:400 12px/1.4 Inter,system-ui,sans-serif;color:#3A4054;border:1px solid #DCE3F2;border-radius:10px;padding:8px 10px;margin:0 0 12px}' +
    '.ia-bar{position:sticky;top:0;z-index:2147482000;display:flex;align-items:center;gap:10px;background:#fff;border-bottom:1px solid #DCE3F2;padding:10px 14px;font:400 14px/1.4 Inter,system-ui,sans-serif;color:#1F2433}' +
    '.ia-bar span{flex:1;min-width:0}.ia-bar button{font:500 14px Inter,system-ui,sans-serif;border-radius:10px;min-height:36px;padding:0 12px;cursor:pointer}' +
    '@media (max-width:360px){.ia-bar{font-size:12px;padding:8px 10px;gap:8px}}' +
    '.ia-bar .ia-how{background:#183DA4;color:#fff;border:1px solid #183DA4}.ia-bar .ia-x{background:#fff;border:1px solid #DCE3F2;color:#1F2433;width:36px;padding:0}';
  function style() { if (document.getElementById('ia-css')) return; var s = document.createElement('style'); s.id = 'ia-css'; s.textContent = css; document.head.appendChild(s); }
  function node(tag, attrs, kids) { var n = document.createElement(tag); for (var k in attrs || {}) { if (k === 'text') n.textContent = attrs[k]; else if (k === 'on') n.addEventListener('click', attrs[k]); else n.setAttribute(k, attrs[k]); } (kids || []).forEach(function (c) { if (c) n.appendChild(c); }); return n; }
  function copy(text, input) {
    var fallback = function () { input.hidden = false; input.focus(); input.select(); input.setSelectionRange(0, text.length); try { return document.execCommand('copy'); } catch (e) { return false; } };
    if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(text).then(function () { return true; }, function () { return fallback(); });
    return Promise.resolve(fallback());
  }

  // what: 'file' (a download was asked for) or 'visit' (the banner's "How"); getData: () => the work to carry, or null
  function sheet(what, getData) {
    style();
    var old = document.querySelector('.ia-veil'); if (old) old.remove();
    var data = null; try { data = getData ? getData() : null; } catch (e) { data = null; }
    var ready = linkFor(data);
    var input = node('input', { class: 'ia-link', readonly: '', 'aria-label': 'Link to open in ' + browser }); input.hidden = true;
    var said = node('p', { class: 'ia-small', role: 'status', 'aria-live': 'polite' });
    var close = function () { if (veil.open && veil.close) veil.close(); veil.remove(); };
    var go = node('button', { type: 'button', class: 'ia-go', text: 'Copy link' });
    go.addEventListener('click', function () {
      ready.then(function (l) {
        input.value = l.url;
        return copy(l.url, input).then(function (ok) {
          input.hidden = false;
          said.textContent = ok ? (l.carried ? 'Link copied, with your work in it. Paste it into ' + browser + '.' : 'Link copied. Paste it into ' + browser + '.')
            : 'Press and hold the link above, then Copy.';
          if (ok) go.textContent = 'Copied';
          if (l.lighter) said.textContent += ' Photos you added are too big for a link, so add them again there.';
          if (l.tooBig) said.textContent += ' This project is too big to carry in a link, so it stays in ' + app + '’s browser.';
        });
      });
    });
    // a dialog of its own, so it sits above the studio's print dialog when that is open
    var veil = node('dialog', { class: 'ia-veil', 'aria-label': 'Open Letterstage in ' + browser }, [
      node('div', { class: 'ia-sheet' }, [
        node('h2', { text: what === 'file' ? 'Open in ' + browser + ' to save your file' : 'Open Letterstage in ' + browser }),
        node('p', { text: app + '’s built-in browser can’t save files to your phone, so downloads and prints don’t arrive. In ' + browser + ' they do.' }),
        node('ol', {}, [
          node('li', { text: 'Tap Copy link below.' }),
          node('li', { text: 'Open ' + browser + ' and paste it into the address bar.' + (data ? ' Your work comes with it.' : '') }),
        ]),
        node('p', { class: 'ia-small', text: data ? 'Tapping ••• at the top of ' + app + ' and choosing Open in browser works too, but only the link brings your work along.' : 'Or tap ••• at the top of ' + app + ' and choose Open in browser.' }),
        input, said,
        node('div', { class: 'ia-row' }, [node('button', { type: 'button', class: 'ia-no', text: 'Not now', on: close }), go]),
      ])]);
    veil.addEventListener('click', function (e) { if (e.target === veil) close(); });
    veil.addEventListener('cancel', function (e) { e.preventDefault(); close(); });
    document.body.appendChild(veil);
    if (veil.showModal) veil.showModal(); else veil.setAttribute('open', '');
    setTimeout(function () { go.focus(); }, 30);
  }

  // a slim line at the top on arrival, once a visit, so nobody makes a whole suite here first
  function banner(getData) {
    if (!app) return;
    try { if (sessionStorage.getItem('ia-bar') === 'off') return; } catch (e) {}
    style();
    var bar = node('div', { class: 'ia-bar', role: 'region', 'aria-label': 'Browser notice' }, [
      node('span', { text: 'Files can’t save in ' + app + '’s browser.' }),
      node('button', { type: 'button', class: 'ia-how', text: 'Open in ' + (browser === 'Safari' ? 'Safari' : 'browser'), on: function () { sheet('visit', getData); } }),
      node('button', { type: 'button', class: 'ia-x', 'aria-label': 'Close', text: '×', on: function () { bar.remove(); try { sessionStorage.setItem('ia-bar', 'off'); } catch (e) {} } }),
    ]);
    document.body.insertBefore(bar, document.body.firstChild);
  }

  window.LSInApp = { app: app, is: function () { return !!app; }, browser: browser, sheet: sheet, banner: banner, pack: pack, unpack: unpack, takeCarried: takeCarried };
})();
