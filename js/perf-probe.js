/* ?perf: a load report for checking speed (Dec 29). Shows nothing unless ?perf is in the address. */
(function () {
  if (!/[?&]perf\b/.test(location.search)) { window.PERF = function () { }; return; }
  var marks = [];
  window.PERF = function (name) { marks.push([name, Math.round(performance.now())]); };
  window.PERF_REPORT = function () {
    var res = performance.getEntriesByType('resource'), nav = performance.getEntriesByType('navigation')[0];
    var tx = 0, dec = 0; res.forEach(function (r) { tx += r.transferSize || 0; dec += r.decodedBodySize || 0; });
    if (nav) { tx += nav.transferSize || 0; dec += nav.decodedBodySize || 0; }
    var big = res.slice().sort(function (a, b) { return (b.decodedBodySize || 0) - (a.decodedBodySize || 0); }).slice(0, 12)
      .map(function (r) { return Math.round((r.decodedBodySize || 0) / 1024) + 'KB ' + Math.round(r.responseEnd) + 'ms ' + r.name.replace(location.origin, '').slice(0, 90); });
    var slow = res.slice().sort(function (a, b) { return b.responseEnd - a.responseEnd; }).slice(0, 6)
      .map(function (r) { return Math.round(r.responseEnd) + 'ms ' + r.name.replace(location.origin, '').slice(0, 90); });
    var lines = ['PERF requests=' + (res.length + 1) + ' transferKB=' + Math.round(tx / 1024) + ' decodedKB=' + Math.round(dec / 1024),
      'marks ' + marks.map(function (m) { return m[0] + '=' + m[1]; }).join(' '), 'biggest:'].concat(big, ['last to arrive:'], slow);
    var out = document.createElement('pre'); out.id = 'perf-out';
    out.style.cssText = 'position:fixed;left:0;right:0;top:0;z-index:999;max-height:60vh;overflow:auto;margin:0;padding:8px;background:#fff;color:#000;font:11px/1.35 monospace;white-space:pre-wrap;border-bottom:2px solid #000';
    out.textContent = lines.join('\n'); document.body.append(out);
  };
  PERF('probe'); document.addEventListener('DOMContentLoaded', function () { PERF('dcl'); });
})();
/* ?perf also shows any script error on the page, for checking on a phone */
(function () {
  if (!/[?&]perf\b/.test(location.search)) return;
  function show(msg) { var b = document.getElementById('perf-err'); if (!b) { b = document.createElement('pre'); b.id = 'perf-err'; b.style.cssText = 'position:fixed;left:0;right:0;bottom:0;z-index:1000;max-height:40vh;overflow:auto;margin:0;padding:8px;background:#fee;color:#900;font:11px/1.35 monospace;white-space:pre-wrap'; document.body.append(b); } b.textContent += 'ERROR ' + msg + '\n'; }
  addEventListener('error', function (e) { show((e.message || '') + ' @' + (e.filename || '').split('/').pop() + ':' + e.lineno + ':' + e.colno + ' ' + (e.error && e.error.stack ? e.error.stack.split('\n').slice(0, 4).join(' | ') : '')); });
  addEventListener('unhandledrejection', function (e) { show('promise ' + (e.reason && (e.reason.stack || e.reason.message) || e.reason)); });
})();
