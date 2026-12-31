/* Letterstage: only Jana's own art in the app (her rule, Dec 28: "stop putting ai slop in my app").
   The drawings made in code (js/art.js, the paper menagerie in js/quirky.js and the holiday set in
   assets/holiday/*.svg) are taken out here, in one place, before anything lists or draws them.
   Wherever a template or a saved project placed one, the spot stays empty until her paintings arrive.
   The drawings themselves are kept in the code, so ?codeart shows them again for comparison. */
(function () {
  if (/[?&]codeart\b/.test(location.search)) return;
  var hidden = window.CODE_ART_HIDDEN = {};
  if (typeof VECTOR_ART !== 'undefined') for (var k in VECTOR_ART) { hidden[k] = VECTOR_ART[k]; delete VECTOR_ART[k]; }
  // the painted-library crops that shared a name with a drawing stay out too, so a drawing never turns into a stand-in
  if (typeof ASSET_DEFS !== 'undefined') for (var a in ASSET_DEFS) {
    if (hidden[a] || /^assets\/holiday\/.+\.svg$/.test(ASSET_DEFS[a].src || '')) { hidden[a] = hidden[a] || ASSET_DEFS[a]; delete ASSET_DEFS[a]; }
  }
  // older names that pointed at a drawing (flower → bloom) stay empty as well
  if (typeof ART_ALIAS !== 'undefined' && typeof ASSET_DEFS !== 'undefined') for (var o in ART_ALIAS) if (hidden[ART_ALIAS[o]] && ASSET_DEFS[o]) { hidden[o] = ASSET_DEFS[o]; delete ASSET_DEFS[o]; }
  window.isHiddenArt = function (key) { return !!hidden[key]; };
})();
