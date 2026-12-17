/* Letterstage Studio — Describe a look.
   A few words and up to three pictures become a collection theme, worked out right here in the browser:
   colours from the words and the pictures, type and edges from the mood, and art from the painted
   library's tags and colours. There is no server: nothing is sent anywhere and the pictures stay on the device.
   The result is an ordinary STYLES entry kept with the project, so it works everywhere a built-in look does. */

/* ---------- colour maths ---------- */
const lmHex = h => { h = String(h || '').replace('#', ''); if (h.length === 3) h = h.replace(/./g, c => c + c); const n = parseInt(h.slice(0, 6), 16) || 0; return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const lmToHex = ([r, g, b]) => '#' + [r, g, b].map(v => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, '0')).join('').toUpperCase();
function lmHsl(hex) {
  let [r, g, b] = lmHex(hex).map(v => v / 255); const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2;
  if (mx === mn) return [0, 0, l];
  const d = mx - mn, s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
  const h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, s, l];
}
function lmFromHsl(h, s, l) {
  h = ((h % 360) + 360) % 360 / 360; s = Math.min(1, Math.max(0, s)); l = Math.min(1, Math.max(0, l));
  if (!s) return lmToHex([l * 255, l * 255, l * 255]);
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
  const f = t => { t = (t + 1) % 1; return t < 1 / 6 ? p + (q - p) * 6 * t : t < 1 / 2 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; };
  return lmToHex([f(h + 1 / 3) * 255, f(h) * 255, f(h - 1 / 3) * 255]);
}
const lmAdjust = (hex, { l = 0, s = 0, setL, setS } = {}) => { const [h, S, L] = lmHsl(hex); return lmFromHsl(h, setS ?? S * (1 + s), setL ?? L + l); };
const lmMix = (a, b, t) => { const x = lmHex(a), y = lmHex(b); return lmToHex(x.map((v, i) => v + (y[i] - v) * t)); };
function lmLab(hex) {
  const lin = v => { v /= 255; return v > 0.04045 ? ((v + 0.055) / 1.055) ** 2.4 : v / 12.92; };
  const [r, g, b] = lmHex(hex).map(lin);
  const x = (r * 0.4124 + g * 0.3576 + b * 0.1805) / 0.95047, y = r * 0.2126 + g * 0.7152 + b * 0.0722, z = (r * 0.0193 + g * 0.1192 + b * 0.9505) / 1.08883;
  const f = t => t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116;
  return [116 * f(y) - 16, 500 * (f(x) - f(y)), 200 * (f(y) - f(z))];
}
const lmDist = (a, b) => { const x = lmLab(a), y = lmLab(b); return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]); };
const lmLum = hex => { const [r, g, b] = lmHex(hex).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const lmContrast = (a, b) => { const x = lmLum(a), y = lmLum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
// Darken (or lighten) a colour, keeping its hue, until it reads on the paper.
function lmReadable(c, bg, need = 4.5) {
  const dark = lmLum(bg) > 0.35; let x = c;
  for (let k = 0; k < 24 && lmContrast(x, bg) < need; k++) x = lmAdjust(x, { l: dark ? -0.04 : 0.04, s: dark ? 0.02 : -0.02 });
  return x;
}

/* ---------- words ---------- */
const LM_COLOURS = {
  red: '#C8392B', scarlet: '#D2302A', crimson: '#A8243A', cherry: '#C21F3A', cranberry: '#9E1B32', berry: '#8E2349', ruby: '#9B1B30', wine: '#6E1F2E', burgundy: '#6D1A2A', claret: '#6E1F2E', oxblood: '#5E1C1D', tomato: '#E0452B', vermilion: '#E34234', poppy: '#E35335',
  coral: '#F57579', salmon: '#F08A7A', peach: '#F7B89A', apricot: '#F4A56C', orange: '#E8741E', tangerine: '#F28C28', terracotta: '#C4643F', rust: '#A8471F', copper: '#B5652B', clay: '#B66A50', cinnamon: '#9C5A2E', amber: '#E09A2B', pumpkin: '#E27728',
  yellow: '#F5C842', lemon: '#F6D743', butter: '#FBE7A1', sunshine: '#F8D451', mustard: '#D9A62B', ochre: '#C98E2A', saffron: '#F2B33D', gold: '#C9A13B', golden: '#D4A537', honey: '#E3A93A', marigold: '#F5B52F', custard: '#F6E2A0',
  cream: '#FFF4E0', ivory: '#FFFAEE', vanilla: '#FBF1D9', oat: '#EEE3CE', linen: '#F3EBDD', sand: '#E7D6B8', beige: '#E8DCC4', stone: '#D9D2C3', taupe: '#A8998A', kraft: '#C8A57A', caramel: '#B97A3D', toffee: '#9A6534', brown: '#7A4E2D', chocolate: '#5A3420', coffee: '#6B4A33', mocha: '#7B5A45', walnut: '#5C4033', espresso: '#3E2A1F',
  green: '#3F7A3A', olive: '#6F7A1E', sage: '#A9B79A', mint: '#BFE3CC', pistachio: '#B8CF8E', moss: '#6B7B3A', fern: '#4F7942', forest: '#24452F', pine: '#1F4A36', emerald: '#1F7A4E', bottle: '#1D4D3A', jade: '#3E8C6E', eucalyptus: '#86A99A', leaf: '#5E8C3A', lime: '#B6D24A', chartreuse: '#C2CE3A', khaki: '#A39E6A', avocado: '#6E7F2E', juniper: '#3C5B50', holly: '#2F5A3A',
  teal: '#1F7A7A', turquoise: '#3BB3B0', aqua: '#7FD1CF', duck: '#1C6A73', petrol: '#1E4F5C', seafoam: '#9FD6C2',
  blue: '#2F5FB0', cobalt: '#183DA4', navy: '#1F2A55', indigo: '#2E2F7A', denim: '#4A6A9E', sky: '#9CC6EA', cornflower: '#8DA7D4', powder: '#BCD3EA', ice: '#DCEAF3', royal: '#1F4AB0', sapphire: '#1B3F91', ocean: '#2B6C9E', sea: '#3A7CA5', cerulean: '#2E86C1', periwinkle: '#9FA8E0', delft: '#2A4C8C',
  purple: '#6B3FA0', violet: '#7A4FB0', lilac: '#C8B4E6', lavender: '#BCA9E0', plum: '#5B2A4E', aubergine: '#3D1F3A', mauve: '#B48AA4', heather: '#9E86A8', grape: '#5E2F6E', orchid: '#B35FA8', wisteria: '#A99BD8', amethyst: '#8A5CB8', magenta: '#C2186B', fuchsia: '#D23A8A',
  pink: '#F29AB4', blush: '#FCE3DC', rose: '#E8899C', rosy: '#E8899C', dusty: '#D9A5A8', bubblegum: '#F7A8C8', candy: '#F48FB1', raspberry: '#C72C5B', strawberry: '#E2405B', watermelon: '#EF5B6E', petal: '#F7C6D0', shell: '#F8DCD3', flamingo: '#F28AA6', hotpink: '#E9478F',
  black: '#1E1E1E', charcoal: '#36383B', ink: '#1C2340', graphite: '#4A4D52', slate: '#5B6770', grey: '#9A9A96', gray: '#9A9A96', silver: '#C4C6C8', white: '#FFFCF6', snow: '#FBFBF8', pearl: '#F2EFE8', smoke: '#8C8C8C',
};
// colour words people use for a whole look
const LM_COLOUR_ALIAS = { navyblue: 'navy', babyblue: 'sky', 'baby blue': 'sky', 'hot pink': 'hotpink', 'forest green': 'forest', 'bottle green': 'bottle', 'olive green': 'olive', 'sage green': 'sage', 'duck egg': 'aqua', 'dusty pink': 'dusty', 'dusty rose': 'dusty', 'burnt orange': 'rust', 'sky blue': 'sky', 'royal blue': 'royal', 'mint green': 'mint', 'pale pink': 'petal', 'brick': 'rust', 'brick red': 'rust', 'ox blood': 'oxblood' };
const LM_HUES = ['green', 'blue', 'red', 'pink', 'yellow', 'purple', 'orange', 'brown', 'grey', 'gray'];
const LM_MOD = { deep: { l: -0.14, s: 0.08 }, dark: { l: -0.16 }, rich: { l: -0.08, s: 0.12 }, pale: { setL: 0.86, s: -0.15 }, light: { l: 0.16 }, soft: { l: 0.1, s: -0.22 }, pastel: { setL: 0.84, s: -0.1 }, muted: { s: -0.4 }, dusty: { s: -0.38, l: 0.04 }, faded: { s: -0.35, l: 0.08 }, bright: { s: 0.3, l: 0.03 }, vivid: { s: 0.35 }, bold: { s: 0.22 }, neon: { s: 0.5, l: 0.05 }, warm: {}, cool: {} };

// Moods: what each kind of look tends to use. The first entry of each list is the closest match.
const LM_MOODS = [
  { id: 'folk', words: ['folk', 'market', 'naive', 'scandi', 'scandinavian', 'embroidered', 'farmhouse', 'handmade', 'craft', 'crafty', 'homemade', 'jam', 'preserve', 'bake', 'bakery', 'dopamine'],
    title: ['youngserif', 'fraunces', 'marker'], hand: ['grapenuts', 'marker'], edge: ['wavy', 'bigscallop'], pattern: ['none', 'gingham'], tags: ['folk', 'crayon'], palette: ['#1F2F8F', '#E2402B', '#F8B7C9', '#FFF6DC'] },
  { id: 'romantic', words: ['romantic', 'wedding', 'love', 'dreamy', 'delicate', 'valentine', 'bridal', 'engagement', 'anniversary', 'ethereal', 'whisper', 'tender'],
    title: ['vibes', 'script', 'serif-italic'], hand: ['vibes', 'hand'], edge: ['scallop', 'deckle'], pattern: ['none'], tags: ['watercolour', 'flowers', 'rose', 'poppy'], palette: ['#8E3424', '#E8899C', '#FCE3DC', '#FFF8F2'] },
  { id: 'elegant', words: ['elegant', 'classic', 'formal', 'luxury', 'luxe', 'refined', 'timeless', 'sophisticated', 'chic', 'black-tie', 'gala', 'couture', 'editorial', 'grand'],
    title: ['didone', 'serif-italic', 'italiana', 'caps'], hand: ['script', 'vibes'], edge: [null, 'deckle'], pattern: ['none', 'stripes'], tags: ['watercolour', 'line'], palette: ['#1F2A55', '#C9A13B', '#F3EBDD', '#FFFCF6'] },
  { id: 'vintage', words: ['vintage', 'retro', 'antique', 'old', 'nostalgic', 'heirloom', 'victorian', 'postal', 'post', 'letter', 'letters', 'grandma', 'granny', 'old-fashioned', 'apothecary', 'ephemera', 'seventies', '70s', 'fifties', '50s'],
    title: ['caps', 'display', 'serif-italic'], hand: ['hand', 'script'], edge: ['stamp', 'deckle', 'ticket'], pattern: ['stripes', 'none'], texture: 'laid', tags: ['vintage', 'stamp', 'postage', 'gouache'], palette: ['#7A2E2A', '#C98E2A', '#2F4A3A', '#F3E6CC'] },
  { id: 'playful', words: ['playful', 'fun', 'party', 'birthday', 'kids', 'kid', 'child', 'children', 'cheerful', 'happy', 'whimsical', 'silly', 'pop', 'colourful', 'colorful', 'joyful', 'confetti', 'celebration', 'celebrate', 'cute', 'quirky'],
    title: ['marker', 'fraunces', 'youngserif'], hand: ['marker', 'grapenuts'], edge: ['wavy', 'cloud', 'bigscallop'], pattern: ['confetti', 'dots', 'none'], tags: ['folk', 'flat', 'fruit', 'bow'], palette: ['#E0452B', '#F29AB4', '#F5C842', '#183DA4'] },
  { id: 'modern', words: ['modern', 'minimal', 'minimalist', 'clean', 'simple', 'contemporary', 'sleek', 'gallery', 'architectural', 'graphic', 'bauhaus', 'understated', 'quiet'],
    title: ['geo', 'italiana', 'sans'], hand: ['hand'], edge: [null, 'rounded'], pattern: ['none'], tags: ['line', 'flat'], palette: ['#1E1E1E', '#C4643F', '#EEE3CE', '#FBFAF6'] },
  { id: 'rustic', words: ['rustic', 'cabin', 'barn', 'country', 'cottage', 'cottagecore', 'woodland', 'forest', 'harvest', 'autumn', 'autumnal', 'fall', 'farm', 'orchard', 'mushroom', 'foraged', 'hygge', 'cosy', 'cozy', 'fireside'],
    title: ['display', 'serif-italic', 'marker'], hand: ['hand', 'grapenuts'], edge: ['deckle', null], pattern: ['none', 'check'], texture: 'recycled', tags: ['brown', 'olive', 'leaves', 'berries'], palette: ['#5C4033', '#A8471F', '#6F7A1E', '#F1E6D2'] },
  { id: 'seaside', words: ['seaside', 'beach', 'coastal', 'nautical', 'ocean', 'summer', 'sailing', 'lido', 'riviera', 'amalfi', 'positano', 'mediterranean', 'greek', 'island', 'holiday-at-sea', 'shell', 'shells', 'swim', 'pool'],
    title: ['fraunces', 'display', 'didone'], hand: ['marker', 'hand'], edge: ['wavy', 'scallop'], pattern: ['awning', 'waves', 'stripes'], tags: ['blue', 'lemon', 'fruit'], palette: ['#1F4AB0', '#F6D743', '#9CC6EA', '#FFF8EA'] },
  { id: 'bistro', words: ['trattoria', 'bistro', 'italian', 'italy', 'french', 'france', 'provence', 'paris', 'parisian', 'supper', 'dinner', 'tablecloth', 'picnic', 'brunch', 'cafe', 'café', 'restaurant', 'menu', 'wine', 'aperitivo', 'spritz', 'tuscan', 'tuscany'],
    title: ['fraunces', 'serif-italic', 'didone'], hand: ['hand', 'marker'], edge: ['scallop', null], pattern: ['check', 'gingham', 'awning'], tags: ['fruit', 'lemon', 'tomato', 'cherries'], palette: ['#B8331F', '#2F6B3A', '#F6D743', '#FFF8EC'] },
  { id: 'festive', words: ['christmas', 'xmas', 'holiday', 'holidays', 'festive', 'noel', 'yule', 'yuletide', 'advent', 'santa', 'ornament', 'ornaments', 'bauble', 'baubles', 'merry', 'jolly', 'gingerbread', 'mistletoe', 'stocking'],
    title: ['serif-italic', 'display', 'script'], hand: ['hand', 'script'], edge: ['stamp', 'scallop'], pattern: ['none', 'stripes'], greet: 'Merry Christmas', tags: ['christmas', 'bauble', 'ornament', 'winter'], palette: ['#2F4A3A', '#C0312F', '#C9A13B', '#F6EEDF'] },
  { id: 'winter', words: ['winter', 'wintry', 'snow', 'snowy', 'frost', 'frosty', 'icy', 'alpine', 'chalet', 'ski', 'nordic', 'december', 'january'],
    title: ['serif-italic', 'caps', 'display'], hand: ['hand'], edge: ['deckle', 'stamp'], pattern: ['none'], tags: ['winter', 'christmas', 'blue', 'white'], palette: ['#24452F', '#9E1B32', '#DCEAF3', '#FBFBF8'] },
  { id: 'evening', words: ['moody', 'evening', 'night', 'dark', 'candlelit', 'candlelight', 'midnight', 'velvet', 'dramatic', 'jewel', 'opulent', 'starry', 'stars', 'nye', 'new year', 'cocktail', 'speakeasy', 'gothic'],
    dark: true, title: ['didone', 'serif-italic', 'caps'], hand: ['script', 'vibes'], edge: [null, 'deckle'], pattern: ['none'], tags: ['gold', 'star', 'stars'], palette: ['#1B2440', '#C9A13B', '#7A1E3A', '#F3E6CC'] },
  { id: 'garden', words: ['garden', 'spring', 'bloom', 'blooms', 'blooming', 'floral', 'florals', 'botanical', 'meadow', 'wildflower', 'wildflowers', 'flower', 'flowers', 'petal', 'petals', 'easter', 'may', 'april', 'secret'],
    title: ['serif-italic', 'fraunces', 'vibes'], hand: ['hand', 'vibes'], edge: ['scallop', 'deckle', 'cloud'], pattern: ['none', 'gingham'], tags: ['flower', 'flowers', 'watercolour', 'tulip', 'poppy'], palette: ['#2F5A3A', '#E8899C', '#F5C842', '#FFF6EE'] },
  { id: 'tropical', words: ['tropical', 'tiki', 'jungle', 'palm', 'havana', 'hibiscus', 'mango', 'paradise', 'exotic', 'citrus', 'zesty', 'sunny'],
    title: ['fraunces', 'marker', 'display'], hand: ['marker'], edge: ['wavy', 'cloud'], pattern: ['awning', 'stripes', 'none'], tags: ['hibiscus', 'lemon', 'fruit', 'leaves'], palette: ['#1F7A4E', '#F28C28', '#F29AB4', '#FFF6E0'] },
];
// Words that ask for one thing directly.
const LM_PATTERN_WORDS = { gingham: 'gingham', checked: 'check', checks: 'check', checkered: 'check', chequered: 'check', tablecloth: 'check', stripe: 'stripes', stripes: 'stripes', striped: 'stripes', pinstripe: 'stripes', awning: 'awning', candystripe: 'awning', dots: 'dots', dotty: 'dots', polka: 'dots', spotty: 'dots', spots: 'dots', confetti: 'confetti', sprinkles: 'confetti', waves: 'waves', plain: 'none' };
const LM_EDGE_WORDS = { scallop: 'scallop', scalloped: 'scallop', scallops: 'bigscallop', wavy: 'wavy', wave: 'wavy', deckle: 'deckle', deckled: 'deckle', torn: 'deckle', stamp: 'stamp', perforated: 'stamp', ticket: 'ticket', cloud: 'cloud', clouds: 'cloud', rounded: 'rounded', arch: 'arch', arched: 'arch' };
const LM_TYPE_WORDS = { script: 'script', calligraphy: 'vibes', calligraphic: 'vibes', cursive: 'vibes', handwritten: 'hand', 'hand-lettered': 'marker', lettered: 'marker', brush: 'marker', serif: 'serif-italic', italic: 'serif-italic', sans: 'geo', 'sans-serif': 'geo', geometric: 'geo', caps: 'caps', engraved: 'caps', didone: 'didone', bodoni: 'didone', typewriter: 'sans' };
const LM_TEXTURE_WORDS = { linen: 'linen', cotton: 'cotton', vellum: 'vellum', laid: 'laid', recycled: 'recycled', kraft: 'recycled', handmade: 'handmade', 'hand-made': 'handmade', textured: 'handmade' };
// Subject words that mean the same thing as a tag in the painted library.
const LM_SYNONYMS = { citrus: ['lemon', 'orange'], lemons: ['lemon'], cherries: ['cherry', 'cherries'], tomatoes: ['tomato'], berries: ['berries', 'strawberry', 'blackberries'], fruit: ['fruit', 'cherries', 'lemon', 'pear'], flowers: ['flower', 'flowers'], blooms: ['flower', 'flowers'], floral: ['flower', 'flowers'], birds: ['bird'], butterflies: ['butterfly'], bows: ['bow'], ribbons: ['ribbon', 'bow'], poppies: ['poppy'], tulips: ['tulip'], daisies: ['daisy'], roses: ['rose'], christmas: ['christmas', 'bauble', 'ornament'], xmas: ['christmas', 'bauble'], ornaments: ['ornament', 'bauble'], baubles: ['bauble'], stars: ['star'], hearts: ['heart'], leaves: ['leaves', 'leaf'], greenery: ['leaves', 'sprig', 'fern', 'eucalyptus'], mushrooms: ['mushroom'], vases: ['vase'], cats: ['cat'], horses: ['horse'], jam: ['cherries', 'strawberry', 'fruit'], preserves: ['fruit'], strawberries: ['strawberry'], wedding: ['flowers', 'bow'], garden: ['flower', 'flowers'], spring: ['tulip', 'flower'], winter: ['winter', 'mittens'], picnic: ['cherries', 'fruit', 'gingham'], post: ['stamp', 'postage'], postal: ['stamp', 'postage'], letters: ['stamp'] };
const LM_STOP = new Set('a an and the of for with in on at to my our your me we us it its is are be some very really bit little lot like look looks feel feeling vibe vibes style theme kind sort mood set suite stationery card cards that this these those but or not no more less much make made please want would love using use from into by as all every piece pieces colours colors colour color palette tones tone shades shade touch touches hint hints'.split(' '));

const lmWords = s => String(s || '').toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9à-ÿ\- ]+/g, ' ').split(/\s+/).filter(Boolean);
const lmSingular = w => w.length > 4 && w.endsWith('ies') ? w.slice(0, -3) + 'y' : w.length > 3 && w.endsWith('es') && /(ch|sh|x|ss|o)es$/.test(w) ? w.slice(0, -2) : w.length > 3 && w.endsWith('s') && !w.endsWith('ss') ? w.slice(0, -1) : w;

// Read the words: colours (with their modifiers), moods, and anything asked for by name.
function lmReadWords(text) {
  const raw = lmWords(text), joined = raw.join(' '), out = { colours: [], moods: {}, pattern: null, edge: null, type: null, texture: null, subjects: [], dark: false, light: false, words: raw };
  for (let i = 0; i < raw.length; i++) {
    const w = raw[i], pair = w + ' ' + (raw[i + 1] || '');
    let key = null, span = 1;
    if (LM_COLOUR_ALIAS[pair]) { key = LM_COLOUR_ALIAS[pair]; span = 2; }
    else if (LM_COLOURS[w] && LM_HUES.includes(raw[i + 1]) && w !== raw[i + 1]) { key = w; span = 2; } // pine green, duck egg blue
    else if (LM_COLOUR_ALIAS[w]) key = LM_COLOUR_ALIAS[w];
    else if (LM_COLOURS[w]) key = w;
    else if (/ish$/.test(w) && LM_COLOURS[w.slice(0, -3)]) key = w.slice(0, -3);
    if (!key) continue;
    const skip = ['no', 'not', 'without', 'avoid', 'except'].includes(raw[i - 1]); // "no pink" is a colour to leave out
    i += span - 1; if (skip) continue;
    let hex = LM_COLOURS[key]; const mods = [];
    for (const back of [raw[i - span], raw[i - span - 1]]) if (LM_MOD[back]) { hex = lmAdjust(hex, LM_MOD[back]); mods.unshift(back); }
    if (!out.colours.some(c => c.hex === hex)) out.colours.push({ hex, name: [...mods, key].join(' '), w: 1 });
  }
  for (const m of LM_MOODS) for (const w of m.words) if (new RegExp(`(^|\\s)${w}(\\s|$)`).test(joined)) out.moods[m.id] = (out.moods[m.id] || 0) + 1;
  raw.forEach((w, i) => {
    const next = raw[i + 1] || '';
    if (w === 'wavy' || w === 'wave') { if (/^(line|lines|stripe|stripes|pattern|print)$/.test(next)) out.pattern ||= 'waves'; else out.edge ||= 'wavy'; return; }
    if (LM_PATTERN_WORDS[w]) out.pattern ||= LM_PATTERN_WORDS[w];
    if (LM_EDGE_WORDS[w]) out.edge ||= LM_EDGE_WORDS[w];
    if (LM_TYPE_WORDS[w]) out.type ||= LM_TYPE_WORDS[w];
    if (LM_TEXTURE_WORDS[w]) out.texture ||= LM_TEXTURE_WORDS[w];
  });
  if (/(polka dot|polka-dot)/.test(joined)) out.pattern = 'dots';
  if (/(dark|deep|night|midnight|moody|black) (background|paper|card|ground)/.test(joined) || /\bon (dark|black|navy|midnight)/.test(joined)) out.dark = true;
  if (/(light|pale|white|cream|airy|bright) (background|paper|card|ground)/.test(joined)) out.light = true;
  const skip = new Set([...Object.keys(LM_MOD), ...Object.keys(LM_PATTERN_WORDS), ...Object.keys(LM_EDGE_WORDS), ...Object.keys(LM_TYPE_WORDS), 'edge', 'edges', 'paper', 'background', 'type', 'font', 'fonts', 'lettering']);
  for (const w of raw) if (!LM_STOP.has(w) && !skip.has(w) && w.length > 2) out.subjects.push(w);
  return out;
}

/* ---------- pictures: the main colours of each, read on this device ---------- */
async function lmReadPicture(file) {
  const url = URL.createObjectURL(file);
  try {
    const im = await loadImage(url), c = document.createElement('canvas'), s = Math.min(1, 120 / Math.max(im.naturalWidth, im.naturalHeight));
    c.width = Math.max(1, Math.round(im.naturalWidth * s)); c.height = Math.max(1, Math.round(im.naturalHeight * s));
    const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, c.width, c.height);
    const d = x.getImageData(0, 0, c.width, c.height).data, px = [];
    for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200) px.push([d[i], d[i + 1], d[i + 2]]);
    const thumb = document.createElement('canvas'), ts = Math.min(1, 160 / Math.max(im.naturalWidth, im.naturalHeight)); thumb.width = Math.round(im.naturalWidth * ts); thumb.height = Math.round(im.naturalHeight * ts);
    thumb.getContext('2d').drawImage(im, 0, 0, thumb.width, thumb.height);
    const colours = lmKMeans(px, 6), lum = px.reduce((a, p) => a + lmLum(lmToHex(p)), 0) / Math.max(1, px.length);
    return { name: file.name, thumb: thumb.toDataURL('image/jpeg', 0.8), colours, lum };
  } finally { URL.revokeObjectURL(url); }
}
// A small k-means: the k colours that cover most of the picture, with how much of it each covers.
function lmKMeans(px, k) {
  if (!px.length) return [];
  const step = Math.max(1, Math.floor(px.length / 2500)), pts = px.filter((_, i) => i % step === 0);
  let cs = []; for (let i = 0; i < k; i++) cs.push(pts[Math.floor((i + 0.5) * pts.length / k)].slice());
  let lab = new Array(pts.length);
  for (let it = 0; it < 10; it++) {
    const sum = cs.map(() => [0, 0, 0, 0]);
    pts.forEach((p, j) => { let b = 0, bd = Infinity; cs.forEach((c, i) => { const dd = (p[0] - c[0]) ** 2 + (p[1] - c[1]) ** 2 + (p[2] - c[2]) ** 2; if (dd < bd) { bd = dd; b = i; } }); lab[j] = b; const s = sum[b]; s[0] += p[0]; s[1] += p[1]; s[2] += p[2]; s[3]++; });
    cs = cs.map((c, i) => sum[i][3] ? [sum[i][0] / sum[i][3], sum[i][1] / sum[i][3], sum[i][2] / sum[i][3]] : c);
  }
  const n = cs.map(() => 0); lab.forEach(i => n[i]++);
  let out = cs.map((c, i) => ({ hex: lmToHex(c), w: n[i] / pts.length })).filter(c => c.w > 0.03);
  // join near twins
  out.sort((a, b) => b.w - a.w);
  const merged = []; for (const c of out) { const t = merged.find(m => lmDist(m.hex, c.hex) < 12); if (t) t.w += c.w; else merged.push({ ...c }); }
  return merged;
}

/* ---------- the art library, with words and colours for each piece ---------- */
let _lmIndex = null;
function lmArtIndex() {
  if (_lmIndex) return _lmIndex;
  const rows = [];
  const painted = new Map((typeof PAINTED !== 'undefined' ? PAINTED : []).map(p => [p.key, p]));
  for (const [key, a] of Object.entries(ART)) {
    if (!a || a.upload || RETIRED_ART[key] || ART_ALIAS[key]) continue;
    const p = painted.get(key);
    if (p && p.kind && p.kind !== 'motif') continue; // frames, papers and stamps don't sit well as a look's main art
    let palette = p?.palette || null;
    if (!palette && typeof VECTOR_ART !== 'undefined' && VECTOR_ART[key]) {
      const n = {}; for (const m of VECTOR_ART[key].svg.matchAll(/fill="(#[0-9A-Fa-f]{6})"/g)) n[m[1].toUpperCase()] = (n[m[1].toUpperCase()] || 0) + 1;
      const tot = Object.values(n).reduce((x, y) => x + y, 0) || 1; palette = Object.entries(n).sort((x, y) => y[1] - x[1]).slice(0, 5).map(([h, c]) => [h, c / tot]);
    }
    const words = new Set(lmWords(p ? p.words : [a.label, a.group, key.replace(/-/g, ' ')].join(' ')).map(lmSingular));
    rows.push({ key, label: a.label || key, words, palette: palette || [], painted: !!p });
  }
  return (_lmIndex = rows);
}
// How close a piece's colours sit to the colours asked for (0 far … 1 close), weighted by how much of each.
function lmColourFit(palette, target) {
  if (!palette.length || !target.length) return 0.4;
  let s = 0, tw = 0;
  for (const [hex, w] of palette) { const d = Math.min(...target.map(t => lmDist(hex, t.hex) / Math.max(0.6, t.w))); s += w * Math.max(0, 1 - d / 60); tw += w; }
  return s / (tw || 1);
}

/* ---------- making the looks ---------- */
const lmPick = (list, i) => list.length ? list[Math.min(i, list.length - 1)] : null;
const lmTitleCase = s => s.charAt(0).toUpperCase() + s.slice(1);

// words + pictures → what we understood, and three looks built from it
function lmMakeLooks({ text, pictures = [], formats = [], round = 0 }) {
  const r = lmReadWords(text);
  const moodIds = Object.entries(r.moods).sort((a, b) => b[1] - a[1]).map(([id]) => id);
  const moods = moodIds.map(id => LM_MOODS.find(m => m.id === id));
  const main = moods[0] || null;
  // colours: named ones first, then each picture's main colours
  const target = [...r.colours.map(c => ({ ...c, w: 1.2 }))];
  for (const p of pictures) for (const c of p.colours.slice(0, 5)) target.push({ hex: c.hex, name: 'from your picture', w: 0.5 + c.w, pic: true });
  // subjects: the words that are not colours or moods, widened by synonyms
  const subj = new Set();
  for (const w of r.subjects) { const sw = lmSingular(w); subj.add(sw); for (const x of (LM_SYNONYMS[w] || LM_SYNONYMS[sw] || [])) subj.add(lmSingular(x)); }
  const moodTags = new Set(moods.flatMap(m => m.tags || []).map(lmSingular));
  const colourNames = new Set(r.colours.map(c => c.name.split(' ').pop()));
  // rank the art
  const ranked = lmArtIndex().map(a => {
    let words = 0, hits = [];
    for (const s of subj) if (a.words.has(s)) { const isColour = !!LM_COLOURS[s] && !['cherry', 'lemon', 'poppy', 'tomato', 'strawberry', 'rose', 'lavender', 'holly', 'fern', 'leaf', 'plum', 'peach', 'apricot', 'mint', 'orchid', 'heather', 'pine', 'juniper', 'eucalyptus', 'shell', 'petal'].includes(s); words += isColour ? 0.6 : 3; if (!isColour) hits.push(s); }
    for (const t of moodTags) if (a.words.has(t)) words += 0.8;
    for (const c of colourNames) if (a.words.has(c)) words += 0.5;
    const colour = lmColourFit(a.palette, target);
    return { ...a, hits, score: words + colour * (target.length ? 3 : 1) + (a.painted ? 0.3 : 0) };
  }).sort((x, y) => y.score - x.score);
  const subjectHits = [...new Set(ranked.slice(0, 8).flatMap(a => a.hits))];
  // with no colours given, the art leads: its colours become the palette
  let palette = target.slice();
  if (!palette.length) {
    const lead = ranked.slice(0, 3).filter(a => a.hits.length || subj.size === 0);
    for (const a of lead) for (const [hex, w] of a.palette.slice(0, 3)) palette.push({ hex, w: w * 0.8, name: 'from the art' });
    if (!palette.length && main) palette = main.palette.map((hex, i) => ({ hex, w: 1 - i * 0.15, name: main.id }));
    if (!palette.length) palette = [{ hex: PAL.cobalt, w: 1 }, { hex: PAL.coral, w: 0.8 }, { hex: PAL.paper, w: 0.6 }];
  }
  const picDark = pictures.length && pictures.reduce((a, p) => a + p.lum, 0) / pictures.length < 0.18;
  const dark = !!(r.dark || (!r.light && ((main && main.dark) || picDark)));
  const understood = {
    colours: (r.colours.length ? r.colours.map(c => ({ hex: c.hex, name: c.name })) : []).concat(pictures.length ? [{ pic: pictures.length }] : []),
    moods: moods.map(m => m.id), subjects: subjectHits, pattern: r.pattern, edge: r.edge, type: r.type, texture: r.texture, dark,
  };
  const name = lmName(text, pictures);
  const variants = [
    { label: 'Closest to your words', i: 0, tone: dark ? 'dark' : 'light' },
    { label: 'Softer', i: 1, tone: dark ? 'deep-soft' : 'soft' },
    { label: 'Bolder', i: 2, tone: dark ? 'light' : 'bold' },
  ];
  const looks = variants.map(v => lmBuild({ v, r, main, moods, palette, ranked, name, formats, round }));
  return { understood, looks };
}

// The look's name: the first phrase of the description ("cosy winter cabin, pine and cranberry" → "Cosy winter cabin").
function lmName(text, pictures) {
  const chunk = String(text || '').split(/[,.;:!?\n]/)[0].trim();
  // a short first phrase stays whole, so lemon and navy keeps its and
  const first = lmWords(chunk).length <= 4 ? chunk : chunk.split(/\s(?:with|and|on|in|using|plus|but)\s/i)[0].trim();
  const words = lmWords(first).filter(w => !['a', 'an', 'the', 'my', 'our', 'some', 'please', 'make', 'me', 'it'].includes(w)).slice(0, 4);
  if (words.length) return lmTitleCase(words.join(' ')).slice(0, 32);
  return pictures.length ? 'From your pictures' : 'My look';
}

// One look. `v.i` picks the 1st, 2nd or 3rd choice from each list so the three looks differ in type, art and paper.
function lmBuild({ v, r, main, moods, palette, ranked, name, formats, round = 0 }) {
  const cyc = (list, i) => list.length ? list[(i + round) % list.length] : null;
  const byWeight = palette.slice().sort((a, b) => b.w - a.w);
  const sat = h => lmHsl(h)[1] * (1 - Math.abs(lmHsl(h)[2] - 0.5) * 1.4);
  const lights = byWeight.filter(c => lmHsl(c.hex)[2] > 0.82), darks = byWeight.filter(c => lmLum(c.hex) < 0.12);
  const strong = byWeight.filter(c => sat(c.hex) > 0.25).sort((a, b) => b.w * (0.6 + sat(b.hex)) - a.w * (0.6 + sat(a.hex)));
  const hero = (strong[0] || byWeight[0]).hex; // the colour the look is about
  let bg, ink, accent, inBg, inInk;
  if (v.tone === 'dark' || v.tone === 'deep-soft') {
    const base = v.base || darks[0]?.hex || lmAdjust(hero, { setL: 0.16, s: -0.1 });
    bg = v.tone === 'deep-soft' ? lmAdjust(base, { l: 0.06, s: -0.2 }) : lmAdjust(base, { setL: Math.min(0.2, lmHsl(base)[2]) });
    ink = lights[0]?.hex || lmMix('#FFF6E6', hero, 0.08);
    ink = lmReadable(ink, bg, 7);
    accent = (strong.find(c => lmDist(c.hex, bg) > 30 && lmDist(c.hex, base) > 20) || { hex: '#C9A13B' }).hex;
    accent = lmReadable(lmAdjust(accent, { l: 0.08 }), bg, 3);
    inBg = lmMix(lights[0]?.hex || '#FFF6E6', '#FFFFFF', 0.3); inInk = lmReadable(bg, inBg, 7);
  } else {
    const paper = lights.find(c => lmHsl(c.hex)[1] < 0.7)?.hex || lmMix('#FBF6EC', hero, 0.05);
    const deepOne = byWeight.find(c => lmLum(c.hex) < 0.09 && sat(c.hex) > 0.1)?.hex;
    if (v.tone === 'bold' && deepOne && !r.light) return lmBuild({ v: { ...v, tone: 'dark', base: deepOne }, r, main, moods, palette, ranked, name, formats, round });
    if (v.tone === 'bold') bg = lmAdjust(hero, { setL: 0.84, s: -0.1 });
    else if (v.tone === 'soft') bg = lmMix(paper, lmAdjust(strong[1]?.hex || hero, { setL: 0.9 }), 0.35);
    else bg = paper;
    if (r.light) bg = paper;
    const dk = byWeight.filter(c => lmLum(c.hex) < 0.2 && sat(c.hex) > 0.12).sort((a, b) => b.w - a.w)[0]?.hex;
    ink = lmReadable(v.tone === 'soft' ? (strong[1]?.hex || dk || hero) : (dk || hero), bg, 4.6);
    const acc = strong.find(c => lmDist(c.hex, ink) > 28 && lmDist(c.hex, bg) > 25) || strong[0] || { hex: PAL.coral };
    accent = lmReadable(acc.hex, bg, 2.2);
    inBg = v.tone === 'bold' ? lmMix(bg, '#FFFFFF', 0.72) : lmMix(bg, '#FFFFFF', 0.45);
    inInk = lmReadable(ink, inBg, 4.6);
  }
  // type, edge, pattern
  const titleList = [...new Set([r.type, ...moods.flatMap(m => m.title.slice(0, 1)), ...(main?.title || []), 'serif-italic', 'fraunces', 'display'].filter(Boolean))];
  const title = round ? cyc(titleList, v.i) : lmPick(titleList, v.i);
  const handList = [...new Set([...(main?.hand || []), 'hand', 'grapenuts'])].filter(f => f !== title);
  const hand = round ? cyc(handList, v.i) : lmPick(handList, v.i);
  const edges = main?.edge || [null, 'scallop', 'deckle'], edge = r.edge || (round ? cyc(edges, v.i) : lmPick(edges, v.i));
  const patterns = r.pattern ? [r.pattern] : (main?.pattern || ['none']);
  const pattern = lmPick(patterns, v.i === 2 ? 1 : 0);
  // art: each look leads with a different top piece, and the rest of the set shares the next ones
  const pool = ranked.slice(round * 3, round * 3 + 9).length >= 3 ? ranked.slice(round * 3, round * 3 + 9) : ranked.slice(0, 9);
  const order = [pool[v.i], ...pool.filter((_, k) => k !== v.i)].filter(Boolean);
  const art = order[0]?.key, small = order[1]?.key;
  const vary = {};
  // envelopes turn the colours round, so the set opens on its own colour
  const envelope = { bg: ink, ink: lmReadable(bg, ink, 4.6), inBg: lmMix(accent, '#FFFFFF', 0.6), inPattern: 'none' };
  formats.forEach((f, k) => {
    const a = order[(k % Math.max(1, order.length - 1)) + 1];
    const art2 = a && k ? { art: a.key, small: order[(k + 2) % order.length]?.key } : {};
    if (f.kind === 'envelope') vary[f.id] = { ...envelope, ...art2 }; else if (k && a) vary[f.id] = art2;
  });
  vary.envelope = envelope;
  const swatches = [...new Set([ink, accent, ...byWeight.slice(0, 3).map(c => lmReadable(c.hex, bg, 1.2)), bg, inBg].map(h => h.toUpperCase()))].slice(0, 6);
  const style = {
    name, custom: true, made: Date.now(), variant: v.label,
    bg, inBg, ink, inInk, accent, art, small, title, hand, edge: edge || undefined, swatches, vary,
    pattern: pattern !== 'none' && v.tone !== 'dark' ? pattern : undefined, inPattern: pattern !== 'none' && v.i !== 0 ? pattern : undefined,
    texture: r.texture || (v.i === 1 ? main?.texture : undefined) || undefined,
    greet: moods.find(m => m.greet)?.greet,
  };
  if (style.pattern && v.i === 0 && !r.pattern) delete style.pattern;
  if (v.i === 2) style.variant = v.tone === 'dark' && !main?.dark && !r.dark ? 'On deep colour' : v.tone === 'light' ? 'On light paper' : 'Bolder'; // the closest look keeps the paper plain unless a pattern was asked for
  return style;
}

/* ---------- keeping looks with the project ---------- */
// A project's own looks live in project.looks; register them so every part of the studio can draw them.
function registerLooks(p) {
  for (const [key, st] of Object.entries(p?.looks || {})) STYLES[key] = st;
}
function saveLook(p, st) {
  const key = 'look-' + Math.random().toString(36).slice(2, 9);
  p.looks = { ...(p.looks || {}), [key]: st }; STYLES[key] = st;
  return key;
}
const projectLooks = p => Object.keys(p?.looks || {}).filter(k => STYLES[k]).reverse();

/* ---------- the panel in the Look tab ---------- */
const LM = { text: '', pictures: [], result: null, busy: false, round: 0 };
const LM_IDEAS = ['Cosy winter cabin, pine green and cranberry, handwritten', 'Lemon grove picnic, blue and white stripes, scalloped edges', 'Moody plum dinner on dark paper, gold, calligraphy', 'Folk market jam, cherry red and cobalt, wavy edges'];
const LM_EDGE_NAMES = { wavy: 'wavy edge', scallop: 'scalloped edge', bigscallop: 'big scallops', deckle: 'deckled edge', stamp: 'stamp edge', ticket: 'ticket edge', cloud: 'cloud edge', rounded: 'rounded corners', arch: 'arch' };
const LM_MOOD_NAMES = { folk: 'folk', romantic: 'romantic', elegant: 'elegant', vintage: 'vintage', playful: 'playful', modern: 'modern', rustic: 'cosy and rustic', seaside: 'seaside', bistro: 'bistro supper', festive: 'festive', winter: 'wintry', evening: 'evening', garden: 'garden', tropical: 'sunny' };

function lookMakerPanel() {
  const box = el('section', { class: 'lm', 'aria-label': 'Describe a look' });
  const ta = el('textarea', { id: 'lm-text', rows: 3, maxlength: 280, 'aria-label': 'Describe a look', placeholder: 'Describe a look, like “cosy winter cabin, pine green and cranberry, handwritten”' });
  ta.value = LM.text;
  const go = el('button', { type: 'button', class: 'btn wide', id: 'lm-go', text: LM.busy ? 'Making looks…' : LM.result ? 'Make new looks' : 'Make three looks' });
  const sync = () => { go.disabled = LM.busy || (!LM.text.trim() && !LM.pictures.length); };
  ta.addEventListener('input', () => { LM.text = ta.value; sync(); });
  ta.addEventListener('keydown', e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) go.click(); });
  go.onclick = () => lmRun(false);
  const ideas = el('div', { class: 'lm-ideas' }, [el('span', { text: 'Try' }), ...LM_IDEAS.map(t => el('button', { type: 'button', class: 'chip', text: t.split(',')[0], title: t, onclick: () => { LM.text = t; ta.value = t; sync(); lmRun(false); } }))]);
  const file = el('input', { type: 'file', accept: 'image/*', multiple: true, hidden: true, id: 'lm-file' });
  file.onchange = async () => {
    const files = [...file.files].slice(0, 3 - LM.pictures.length); file.value = '';
    for (const fl of files) { try { LM.pictures.push(await lmReadPicture(fl)); } catch (e) { toast('That picture couldn’t be read here. Try a JPG or PNG.'); } }
    buildLeft();
  };
  const pics = el('div', { class: 'lm-pics' }, [
    ...LM.pictures.map((p, i) => el('figure', { class: 'lm-pic' }, [el('img', { src: p.thumb, alt: 'Your reference picture' }),
      el('span', { class: 'lm-pic-dots' }, p.colours.slice(0, 5).map(c => el('i', { style: `background:${c.hex}` }))),
      el('button', { type: 'button', class: 'lm-x', 'aria-label': 'Remove this picture', text: '×', onclick: () => { LM.pictures.splice(i, 1); buildLeft(); } })])),
    LM.pictures.length < 3 ? el('button', { type: 'button', class: 'lm-add', onclick: () => file.click() }, [el('b', { text: '+' }), el('span', { text: LM.pictures.length ? 'Add another' : 'Add pictures' })]) : null, file]);
  box.append(
    el('div', { class: 'lm-head' }, [el('h4', { text: 'Describe a look' }), el('span', { class: 'pill', text: 'New' })]),
    el('p', { class: 'hint', style: 'margin-top:4px', text: 'Say what you picture, add a photo or two for colour, and get three looks for this project.' }),
    ta, ideas, pics,
    el('p', { class: 'field-note', text: 'Pictures are read on this device for their colours and aren’t uploaded.' }), go);
  sync();
  if (LM.result) box.append(lmResults(LM.result));
  return box;
}

async function lmRun(more) {
  if (LM.busy) return;
  LM.busy = true; if (more) LM.round++; else LM.round = 0;
  const go = document.getElementById('lm-go'); if (go) { go.disabled = true; go.textContent = 'Making looks…'; }
  try {
    const p = App.project, formats = [...new Map(p.pieces.map(q => [q.formatId, FORMAT[q.formatId]])).values()];
    const res = lmMakeLooks({ text: LM.text, pictures: LM.pictures, formats, round: LM.round });
    res.looks.forEach((st, i) => { STYLES['lm-preview-' + i] = st; });
    const keys = res.looks.flatMap(st => [st.art, st.small, ...Object.values(st.vary || {}).flatMap(v => [v.art, v.small])]).filter(Boolean);
    await Promise.all([...new Set(keys)].map(ensureArt));
    LM.result = res;
    if (typeof trackEd === 'function') trackEd('look_described', { words: lmWords(LM.text).length, pictures: LM.pictures.length, mood: res.understood.moods[0] || 'none', more: !!more });
  } catch (e) { console.warn('look maker', e); toast('Those looks couldn’t be made. Try a few different words.'); }
  LM.busy = false; buildLeft();
  document.querySelector('.lm-read')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}

function lmResults(res) {
  const u = res.understood, chips = [];
  for (const c of u.colours) chips.push(c.pic ? el('span', { class: 'lm-tag', text: `colours from ${c.pic === 1 ? 'your picture' : `your ${c.pic} pictures`}` }) : el('span', { class: 'lm-tag' }, [el('i', { style: `background:${c.hex}` }), c.name]));
  for (const m of u.moods.slice(0, 2)) chips.push(el('span', { class: 'lm-tag', text: LM_MOOD_NAMES[m] || m }));
  const moodWords = new Set(u.moods.flatMap(m => [m, ...(LM_MOOD_NAMES[m] || '').split(' ')]));
  const colourWords = new Set(u.colours.map(c => c.name));
  for (const s of u.subjects.filter(s => !moodWords.has(s) && !moodWords.has(s + 'y') && !colourWords.has(s)).slice(0, 3)) chips.push(el('span', { class: 'lm-tag', text: s }));
  if (u.pattern && u.pattern !== 'none') chips.push(el('span', { class: 'lm-tag', text: (PATTERNS[u.pattern] || u.pattern).toLowerCase() }));
  if (u.edge) chips.push(el('span', { class: 'lm-tag', text: LM_EDGE_NAMES[u.edge] || u.edge }));
  if (u.type) chips.push(el('span', { class: 'lm-tag', text: (FONTS[u.type]?.label || u.type).toLowerCase() }));
  if (u.texture) chips.push(el('span', { class: 'lm-tag', text: `${(TEXTURES[u.texture] || u.texture).toLowerCase()} paper` }));
  const wrap = el('div', { class: 'lm-out' }, [el('div', { class: 'lm-read' }, [el('small', { text: chips.length ? 'Picked up' : 'Nothing specific picked up, so these start from the art' }), ...chips])]);
  if (!u.subjects.length && lmReadWords(LM.text).subjects.some(w => !LM_COLOURS[w] && !LM_MOODS.some(m => m.words.includes(w)))) wrap.append(el('p', { class: 'field-note', text: 'No painted pieces match those subjects yet, so the art was matched by colour.' }));
  res.looks.forEach((st, i) => wrap.append(lmCard('lm-preview-' + i, st)));
  wrap.append(el('button', { type: 'button', class: 'btn ghost sm wide', onclick: () => lmRun(true), text: 'Show three more' }));
  return wrap;
}

function lmCard(key, st) {
  const p = App.project, pc = App.piece, base = FORMAT[pc.formatId];
  const preview = q => {
    const b = FORMAT[q.formatId], f2 = pieceFormat({ formatId: q.formatId, dims: q.dims, shape: themeEdge(b, key) || q.shape });
    const d = carryOver(q.design, buildDesign(f2, key, p.details), q.styleKey, key);
    return [f2, d];
  };
  const [f0, d0] = preview(pc);
  const others = p.pieces.filter(q => q !== pc).slice(0, 2);
  const many = p.pieces.length > 1 && App.lookAll;
  const use = () => {
    const copy = JSON.parse(JSON.stringify(st)); delete copy.variant;
    const k = saveLook(p, copy); touch();
    pickLook(k);
    if (isPhone()) closeSheets(); // on a phone, show the suite in its new look
  };
  return el('div', { class: 'lm-card' }, [
    el('button', { type: 'button', class: 'lm-strip', onclick: use, 'aria-label': `Use the ${st.variant.toLowerCase()} look` }, [
      el('img', { class: 'lm-main', src: thumbnail(f0, d0, 'outside', 220).toDataURL(), alt: '' }),
      ...others.map(q => { const [f, d] = preview(q); return el('img', { src: thumbnail(f, d, 'outside', 110).toDataURL(), alt: '' }); })]),
    el('div', { class: 'lm-info' }, [
      el('div', { class: 'lm-title' }, [el('b', { text: st.variant }), el('span', { class: 'lm-dots' }, (st.swatches || []).slice(0, 5).map(c => el('i', { style: `background:${c}`, title: c })))]),
      el('small', { text: [`${FONTS[st.title]?.label} with ${FONTS[st.hand]?.label}`, LM_EDGE_NAMES[st.edge], st.pattern ? (PATTERNS[st.pattern] || '').toLowerCase() : null].filter(Boolean).join(' · ') }),
      el('button', { type: 'button', class: 'btn sm wide', onclick: use, text: many ? `Use on all ${p.pieces.length} pieces` : 'Use this look' })]),
  ]);
}
