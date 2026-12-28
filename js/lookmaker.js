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
// Colour words that are also things you can draw: "lemon" means the yellow and the fruit.
const LM_THINGS = new Set(['cherry', 'cranberry', 'berry', 'tomato', 'poppy', 'pumpkin', 'lemon', 'marigold', 'honey', 'coffee', 'olive', 'fern', 'leaf', 'pine', 'eucalyptus', 'juniper', 'holly', 'cornflower', 'plum', 'lavender', 'heather', 'grape', 'orchid', 'wisteria', 'rose', 'raspberry', 'strawberry', 'watermelon', 'petal', 'shell', 'flamingo', 'mint', 'wine', 'candy']);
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
const LM_SYNONYMS = { citrus: ['lemon', 'orange'], lemons: ['lemon'], cherries: ['cherry', 'cherries'], tomatoes: ['tomato'], berries: ['berries', 'strawberry', 'blackberries'], fruit: ['fruit', 'cherries', 'lemon', 'pear'], flowers: ['flower', 'flowers'], blooms: ['flower', 'flowers'], floral: ['flower', 'flowers'], birds: ['bird'], butterflies: ['butterfly'], bows: ['bow'], ribbons: ['ribbon', 'bow'], poppies: ['poppy'], tulips: ['tulip'], daisies: ['daisy'], roses: ['rose'], christmas: ['christmas', 'bauble', 'ornament'], easter: ['easter', 'egg', 'bunny', 'chick', 'daffodil'], bunny: ['bunny', 'rabbit'], rabbit: ['rabbit', 'bunny'], eggs: ['egg'], chicks: ['chick'], daffodils: ['daffodil'], xmas: ['christmas', 'bauble'], ornaments: ['ornament', 'bauble'], baubles: ['bauble'], stars: ['star'], hearts: ['heart'], leaves: ['leaves', 'leaf'], greenery: ['leaves', 'sprig', 'fern', 'eucalyptus'], mushrooms: ['mushroom'], vases: ['vase'], cats: ['cat'], horses: ['horse'], jam: ['cherries', 'strawberry', 'fruit'], preserves: ['fruit'], strawberries: ['strawberry'], wedding: ['flowers', 'bow'], garden: ['flower', 'flowers'], spring: ['tulip', 'flower'], winter: ['winter', 'mittens'], picnic: ['cherries', 'fruit', 'gingham'], post: ['stamp', 'postage'], postal: ['stamp', 'postage'], letters: ['stamp'] };
const LM_STOP = new Set('a an and the of for with in on at to my our your me we us it its is are be some very really bit little lot like look looks feel feeling vibe vibes style theme kind sort mood set suite stationery card cards that this these those but or not no more less much make made please want would love using use from into by as all every piece pieces colours colors colour color palette tones tone shades shade touch touches hint hints'.split(' '));

const lmWords = s => String(s || '').toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9à-ÿ\- ]+/g, ' ').split(/\s+/).filter(Boolean);
const lmSingular = w => w.length > 4 && w.endsWith('ies') ? w.slice(0, -3) + 'y' : w.length > 3 && w.endsWith('es') && /(ch|sh|x|ss|o)es$/.test(w) ? w.slice(0, -2) : w.length > 3 && w.endsWith('s') && !w.endsWith('ss') ? w.slice(0, -1) : w;

// Read the words: colours (with their modifiers), moods, and anything asked for by name.
// out of season, Christmas words don't pull a Christmas look (js/formats.js)
if (!XMAS.on()) { const i = LM_MOODS.findIndex(m => m.id === 'festive'); if (i >= 0) LM_MOODS.splice(i, 1); }
function lmReadWords(text) {
  const raw = lmWords(text), joined = raw.join(' '), out = { colours: [], moods: {}, pattern: null, edge: null, type: null, texture: null, subjects: [], things: {}, dark: false, light: false, words: raw };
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
  raw.forEach((w, i) => {
    if (LM_STOP.has(w) || skip.has(w) || w.length <= 2 || ['no', 'not', 'without', 'avoid', 'except'].includes(raw[i - 1])) return;
    out.subjects.push(w);
    const t = lmSingular(w); // "cherry red" is mostly a colour; "cherry picnic" asks for cherries
    if (LM_THINGS.has(t)) out.things[t] = Math.max(out.things[t] || 0, LM_HUES.includes(raw[i + 1]) ? 2 : 5);
  });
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
    if (!a || a.upload || RETIRED_ART[key] || ART_ALIAS[key] || xmasAway('art', key)) continue;
    const p = painted.get(key);
    if (p && p.kind && p.kind !== 'motif') continue; // frames, papers and stamps don't sit well as a look's main art
    if (!p) continue; // only Jana's hand-painted library: no code-drawn pictures in a theme
    let palette = p?.palette || null;
    if (!palette && typeof VECTOR_ART !== 'undefined' && VECTOR_ART[key]) {
      const n = {}; for (const m of VECTOR_ART[key].svg.matchAll(/fill="(#[0-9A-Fa-f]{6})"/g)) n[m[1].toUpperCase()] = (n[m[1].toUpperCase()] || 0) + 1;
      const tot = Object.values(n).reduce((x, y) => x + y, 0) || 1; palette = Object.entries(n).sort((x, y) => y[1] - x[1]).slice(0, 5).map(([h, c]) => [h, c / tot]);
    }
    const words = new Set(lmWords(p ? p.words : [a.label, a.group, key.replace(/-/g, ' '), (typeof VECTOR_ART !== 'undefined' && VECTOR_ART[key]?.words) || ''].join(' ')).map(lmSingular));
    rows.push({ key, label: a.label || key, named: new Set(lmWords(a.label || key.replace(/-/g, ' ')).map(lmSingular)), words, palette: palette || [], painted: !!p });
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

// When several things were asked for ("lemons and poppies"), take turns so each one shows up near the top.
function lmShare(things, ranked) {
  const lists = things.map(t => ranked.filter(a => a.named.has(t) || a.hits.includes(t)).slice(0, 6)).filter(l => l.length);
  if (!lists.length) return ranked;
  if (lists.length === 1) return ranked.slice(0, 3).some(a => lists[0].includes(a)) ? ranked : [lists[0][0], ...ranked.filter(a => a !== lists[0][0])];
  const first = new Set(); for (let i = 0; i < 6; i++) for (const l of lists) if (l[i]) first.add(l[i]);
  return [...first, ...ranked.filter(a => !first.has(a))];
}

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
  const asked = new Set(r.subjects.map(lmSingular)), moodWords = new Set(moods.flatMap(m => m.words).map(lmSingular));
  const moodTags = new Set(moods.flatMap(m => m.tags || []).map(lmSingular));
  const colourNames = new Set(r.colours.map(c => c.name.split(' ').pop()));
  // rank the art
  const ranked = lmShare([...asked].filter(s => r.things[s] || !LM_COLOURS[s]).filter(s => !moodWords.has(s)), lmArtIndex().map(a => {
    let words = 0, mood = 0; const hits = [];
    for (const s of subj) if (a.words.has(s)) {
      if (r.things[s]) { words += a.named.has(s) ? r.things[s] : Math.min(3, r.things[s]); hits.push(s); }
      else if (LM_COLOURS[s]) words += 0.6;
      else { words += asked.has(s) && !moodWords.has(s) && a.named.has(s) ? 5 : 3; hits.push(s); }
    }
    for (const t of moodTags) if (a.words.has(t)) mood += 0.8;
    words += Math.min(1.6, mood); // a piece with every flower tag mustn't beat the thing that was asked for
    for (const c of colourNames) if (a.words.has(c)) words += 0.5;
    const colour = lmColourFit(a.palette, target);
    return { ...a, hits, score: words + colour * (target.length ? 3 : 1) + (a.painted ? 0.3 : 0) };
  }).sort((x, y) => y.score - x.score));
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
  return { understood, looks, ctx: { r, main, moods, palette, ranked, name, formats } };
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

/* ---------- the panel in the Design tab: describe, then two rounds ----------
   Round 1 lays out lots of small idea cards (colours, lettering, edges, patterns, pictures, paper)
   to say yes or no to. Round 2 makes one theme from those answers, puts it on every piece in the
   project, and keeps it editable: each change saves a new look and puts it on the suite again. */
const LM = { text: '', pictures: [], busy: false, round: 0, stage: 'describe', ideas: [], votes: {}, ctx: null, looks: [], finalKey: null };
const LM_IDEAS = ['Cosy winter cabin, pine green and cranberry, handwritten', 'Lemon grove picnic, blue and white stripes, scalloped edges', 'Moody plum dinner on dark paper, gold, calligraphy', 'Folk market jam, cherry red and cobalt, wavy edges'];
const LM_EDGE_NAMES = { wavy: 'wavy edge', scallop: 'scalloped edge', bigscallop: 'big scallops', deckle: 'deckled edge', stamp: 'stamp edge', ticket: 'ticket edge', cloud: 'cloud edge', rounded: 'rounded corners', arch: 'arch' };
const LM_MOOD_NAMES = { folk: 'folk', romantic: 'romantic', elegant: 'elegant', vintage: 'vintage', playful: 'playful', modern: 'modern', rustic: 'cosy and rustic', seaside: 'seaside', bistro: 'bistro supper', festive: 'festive', winter: 'wintry', evening: 'evening', garden: 'garden', tropical: 'sunny' };
const LM_KINDS = [
  { kind: 'colours', title: 'Colours' }, { kind: 'letters', title: 'Lettering' }, { kind: 'art', title: 'Pictures' },
  { kind: 'edge', title: 'Edges' }, { kind: 'pattern', title: 'Patterns' }, { kind: 'paper', title: 'Paper feel' },
];
const LM_TITLE_FONTS = ['serif-italic', 'display', 'didone', 'fraunces', 'youngserif', 'caps', 'italiana', 'modern', 'geo', 'marker', 'script', 'vibes'];
const LM_HAND_FONTS = ['hand', 'grapenuts', 'marker', 'easyscript', 'monoline', 'loveletter', 'feltpen', 'pencil', 'inkhand', 'script', 'vibes'];
const LM_ALL_EDGES = ['scallop', 'wavy', 'deckle', 'stamp', 'cloud', 'bigscallop', 'ticket', 'rounded', 'arch', 'rect'];
const LM_ALL_PATTERNS = ['gingham', 'stripes', 'dots', 'awning', 'waves', 'confetti', 'check', 'none'];
const LM_ALL_PAPERS = ['smooth', 'linen', 'laid', 'handmade', 'cotton', 'vellum', 'recycled'];
const lmEdgeName = e => !e || e === 'rect' ? 'Plain edge' : (SHAPE_LIB.find(s => s.id === e)?.name || e);
const lmIcon = d => svgIcon(`<path d="${d}" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>`);
const LM_YES = 'M5 12.5l4.5 4.5L19 7.5', LM_NO = 'M6.5 6.5l11 11M17.5 6.5l-11 11';

function lookMakerPanel() {
  // the words, answers and finished theme belong to the project they were made in
  if (LM.project !== App.project?.id) Object.assign(LM, { project: App.project?.id, text: '', pictures: [], round: 0, stage: 'describe', ideas: [], votes: {}, ctx: null, looks: [], understood: null, finalKey: null });
  const box = el('section', { class: 'lm lm-at-' + LM.stage, 'aria-label': 'Describe your theme' });
  box.append(el('div', { class: 'lm-head' }, [el('h4', { text: 'Describe your theme' }), el('span', { class: 'pill', text: 'New' })]));
  if (LM.stage === 'theme' && LM.finalKey && STYLES[LM.finalKey]) { box.append(lmTheme()); return box; }
  const ta = el('textarea', { id: 'lm-text', rows: 3, maxlength: 280, 'aria-label': 'Describe your theme', placeholder: 'Describe your theme' });
  ta.value = LM.text;
  const go = el('button', { type: 'button', class: 'btn wide', id: 'lm-go', text: LM.busy ? 'Finding ideas…' : LM.stage === 'ideas' ? 'Show new ideas for these words' : 'Show me ideas' });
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
    el('p', { class: 'hint', style: 'margin-top:4px', text: 'Say what you picture and add a photo or two for colour. Then say yes or no to ideas, and get one theme for the whole suite.' }),
    ta, LM.stage === 'describe' ? ideas : null, pics,
    el('p', { class: 'field-note', text: 'Pictures are read on this device for their colours and aren’t uploaded.' }), go);
  sync();
  // a theme we already drew for these words ("bunny", "easter") is offered first, ready to use
  const ready = LM.stage === 'ideas' && typeof searchMatches === 'function' ? searchMatches(lmWords(LM.text).filter(w => !LM_STOP.has(w)).join(' ')).themes.slice(0, 2) : [];
  if (ready.length) box.append(el('div', { class: 'lm-ready' }, [el('h5', { text: 'Ready-made theme for these words' }), ...ready.map(k => el('button', { type: 'button', class: 'mini-tpl lm-ready-tpl', onclick: () => pickLook(k) }, [el('img', { src: thumbnail(F(), buildDesign(F(), k, App.project.details), 'outside', 120).toDataURL(), alt: '' }), el('small', { text: `Use ${STYLES[k].name}` })]))]));
  if (LM.stage === 'ideas' && LM.ideas.length) box.append(lmRound1());
  return box;
}

async function lmRun(more) {
  if (LM.busy) return;
  LM.busy = true; if (more) LM.round++; else { LM.round = 0; LM.ideas = []; LM.votes = {}; }
  const go = document.getElementById('lm-go'); if (go) { go.disabled = true; go.textContent = 'Finding ideas…'; }
  try {
    const p = App.project, formats = [...new Map(p.pieces.map(q => [q.formatId, FORMAT[q.formatId]])).values()];
    const res = lmMakeLooks({ text: LM.text, pictures: LM.pictures, formats, round: LM.round });
    if (!more) { LM.ctx = res.ctx; LM.understood = res.understood; LM.looks = []; }
    const fresh = lmMakeIdeas(res, more);
    const keys = [...LM.looks.flatMap(st => [st.art, st.small, ...Object.values(st.vary || {}).flatMap(v => [v.art, v.small])]), ...fresh.filter(c => c.kind === 'art').map(c => c.key)].filter(Boolean);
    await Promise.all([...new Set(keys)].map(ensureArt));
    LM.ideas.push(...fresh); LM.stage = 'ideas';
    if (typeof trackEd === 'function') trackEd(more ? 'theme_more_ideas' : 'theme_ideas_shown', { words: lmWords(LM.text).length, pictures: LM.pictures.length, mood: res.understood.moods[0] || 'none', ideas: fresh.length });
  } catch (e) { console.warn('theme ideas', e); toast('Those ideas couldn’t be made. Try a few different words.'); }
  LM.busy = false; buildLeft();
  if (!more) requestAnimationFrame(() => document.querySelector('.lm-round')?.scrollIntoView({ block: 'start', behavior: 'smooth' }));
}

// Round 1: a spread of single ideas, each one thing to say yes or no to.
function lmMakeIdeas(res, more) {
  const { r, main, moods, palette, ranked, name, formats } = LM.ctx, have = new Set(LM.ideas.map(c => c.id)), out = [];
  const add = c => { if (!have.has(c.id)) { have.add(c.id); out.push(c); } };
  const take = (kind, n) => out.filter(c => c.kind === kind).length < n;
  // colours: the three looks, plus a wild card from a neighbouring mood (or the far side of the colour wheel)
  const colourLooks = res.looks.slice();
  const other = (r.colours.length && main) ? main : moods[1] || LM_MOODS[(LM_MOODS.indexOf(main) + 4 + LM.round) % LM_MOODS.length] || LM_MOODS[4];
  const hero = palette.slice().sort((a, b) => b.w - a.w)[0]?.hex || PAL.cobalt;
  const wildPal = other && other !== main ? other.palette : [lmAdjust(hero, { l: 0 }), ...[150, 200, 40].map(h => lmFromHsl(lmHsl(hero)[0] + h, 0.55, 0.55))];
  const wild = lmBuild({ v: { label: 'Wild card', i: 1, tone: 'light' }, r, main: other || main, moods, palette: wildPal.map((hex, i) => ({ hex, w: 1 - i * 0.15 })), ranked, name, formats, round: LM.round });
  wild.variant = 'Wild card'; colourLooks.push(wild);
  const names = ['Closest to your words', 'Softer', null, 'Wild card'];
  colourLooks.forEach((st, k) => {
    const id = 'colours:' + [st.bg, st.ink, st.accent].join('').toUpperCase();
    if (LM.ideas.some(c => c.kind === 'colours' && lmDist(c.style.bg, st.bg) < 6 && lmDist(c.style.accent, st.accent) < 6)) return;
    LM.looks.push(st);
    add({ id, kind: 'colours', label: (more ? ['Another mix', 'Gentler mix', 'Stronger mix', 'Wild card'][k] : names[k]) || st.variant, style: st });
  });
  // lettering: a headline face with a handwriting
  const pairs = res.looks.map(st => [st.title, st.hand]);
  const titles = [r.type, ...moods.flatMap(m => m.title), ...LM_TITLE_FONTS].filter(f => f && FONTS[f]);
  const hands = [...moods.flatMap(m => m.hand), ...LM_HAND_FONTS].filter(f => f && FONTS[f]);
  for (let k = 0; k < 12; k++) pairs.push([titles[(k + LM.round * 2) % titles.length], hands[(k * 2 + 1 + LM.round) % hands.length]]);
  for (const [t, h] of pairs) if (t && h && t !== h && take('letters', more ? 2 : 4)) add({ id: `letters:${t}+${h}`, kind: 'letters', label: FONTS[t].label, sub: `with ${FONTS[h].label}`, title: t, hand: h });
  // pictures: the best matches from the painted library
  for (const a of ranked.slice(more ? 6 + (LM.round - 1) * 4 : 0, more ? 10 + (LM.round - 1) * 4 : 6)) add({ id: 'art:' + a.key, kind: 'art', label: a.label, key: a.key });
  // edges, patterns and paper: what the words and moods suggest first, then the rest of the range
  const edges = [r.edge, ...(main?.edge || []), ...moods.flatMap(m => m.edge || []), ...LM_ALL_EDGES].map(e => e || 'rect');
  for (const e of edges) if (take('edge', more ? 2 : 4)) add({ id: 'edge:' + e, kind: 'edge', label: lmEdgeName(e), edge: e });
  const pats = [r.pattern, ...(main?.pattern || []), ...moods.flatMap(m => m.pattern || []), ...LM_ALL_PATTERNS].filter(x => x && PATTERNS[x]);
  for (const x of pats) if (take('pattern', more ? 2 : 4)) add({ id: 'pattern:' + x, kind: 'pattern', label: x === 'none' ? 'Plain paper' : PATTERNS[x], pattern: x });
  const papers = [r.texture, main?.texture, ...moods.map(m => m.texture), ...LM_ALL_PAPERS].filter(x => x && TEXTURES[x]);
  for (const x of papers) if (take('paper', more ? 2 : 3)) add({ id: 'paper:' + x, kind: 'paper', label: `${TEXTURES[x]} paper`, texture: x });
  return out;
}

function lmRound1() {
  const yes = Object.values(LM.votes).filter(v => v === 'yes').length, no = Object.values(LM.votes).filter(v => v === 'no').length;
  const base = LM.ideas.find(c => c.kind === 'colours')?.style || LM.looks[0];
  const wrap = el('div', { class: 'lm-round' }, [
    el('div', { class: 'lm-round-head' }, [el('span', { class: 'lm-step', text: 'Round 1' }), el('b', { text: 'Yes or no?' })]),
    el('p', { class: 'hint', style: 'margin:2px 0 0', text: 'Tap ✓ on anything you love and ✕ on anything you don’t. Skip what you don’t mind either way.' }),
    lmPickedUp(),
  ]);
  for (const { kind, title } of LM_KINDS) {
    const cards = LM.ideas.filter(c => c.kind === kind); if (!cards.length) continue;
    const y = cards.filter(c => LM.votes[c.id] === 'yes').length;
    wrap.append(el('div', { class: 'lm-kind' }, [el('h5', { text: title }), y ? el('span', { class: 'lm-count', text: `${y} yes` }) : null]),
      el('div', { class: 'lm-deck', role: 'list' }, cards.map((c, i) => lmIdeaCard(c, i, base))));
  }
  wrap.append(el('button', { type: 'button', class: 'btn ghost sm wide', id: 'lm-more', onclick: () => lmRun(true), text: 'Show me more ideas' }));
  wrap.append(el('div', { class: 'lm-bar' }, [
    el('span', { class: 'lm-tally', text: yes || no ? `${yes} yes · ${no} no` : 'No answers yet' }),
    el('button', { type: 'button', class: 'btn', id: 'lm-make', onclick: lmMakeTheme, text: 'Make my theme' })]));
  return wrap;
}

function lmPickedUp() {
  const u = LM.understood || { colours: [], moods: [], subjects: [] }, chips = [];
  for (const c of u.colours) chips.push(c.pic ? el('span', { class: 'lm-tag', text: `colours from ${c.pic === 1 ? 'your picture' : `your ${c.pic} pictures`}` }) : el('span', { class: 'lm-tag' }, [el('i', { style: `background:${c.hex}` }), c.name]));
  for (const m of u.moods.slice(0, 2)) chips.push(el('span', { class: 'lm-tag', text: LM_MOOD_NAMES[m] || m }));
  const moodWords = new Set(u.moods.flatMap(m => [m, ...(LM_MOOD_NAMES[m] || '').split(' ')])), colourWords = new Set(u.colours.map(c => c.name));
  for (const s of u.subjects.filter(s => LM_THINGS.has(s) && colourWords.has(s)).slice(0, 3)) chips.push(el('span', { class: 'lm-tag', text: `${s} pictures` }));
  for (const s of u.subjects.filter(s => !moodWords.has(s) && !moodWords.has(s + 'y') && !colourWords.has(s)).slice(0, 3)) chips.push(el('span', { class: 'lm-tag', text: s }));
  return el('div', { class: 'lm-read' }, [el('small', { text: chips.length ? 'Picked up from your words' : 'Nothing specific picked up, so these start from the art' }), ...chips]);
}

// One idea card: a little picture of the idea, its name, and ✕ / ✓.
function lmIdeaCard(c, i, base) {
  const vote = LM.votes[c.id];
  const set = v => { LM.votes[c.id] = LM.votes[c.id] === v ? undefined : v; if (!LM.votes[c.id]) delete LM.votes[c.id]; lmRefreshRound(); };
  const face = el('button', { type: 'button', class: 'lm-face', 'aria-label': `Yes to ${c.label}`, onclick: () => set('yes') }, [lmIdeaArt(c, base)]);
  return el('div', { class: 'lm-idea' + (vote ? ' ' + vote : ''), role: 'listitem', 'data-id': c.id, style: `--tilt:${[-1.6, 1.1, -0.7, 1.5, -1.2, 0.8][i % 6]}deg` }, [
    face,
    el('span', { class: 'lm-stamp', 'aria-hidden': 'true', text: vote === 'yes' ? 'Yes!' : vote === 'no' ? 'Nope' : '' }),
    el('div', { class: 'lm-idea-name' }, [el('b', { text: c.label }), c.sub ? el('small', { text: c.sub }) : null]),
    el('div', { class: 'lm-vote' }, [
      el('button', { type: 'button', class: 'lm-no', 'aria-pressed': String(vote === 'no'), 'aria-label': `No to ${c.label}`, onclick: () => set('no') }, [lmIcon(LM_NO)]),
      el('button', { type: 'button', class: 'lm-yes', 'aria-pressed': String(vote === 'yes'), 'aria-label': `Yes to ${c.label}`, onclick: () => set('yes') }, [lmIcon(LM_YES)])]),
  ]);
}
// Redraw the round in place, so the decks keep where they were scrolled to.
function lmRefreshRound() {
  const old = document.querySelector('.lm-round'); if (!old) return buildLeft();
  const scrolls = [...old.querySelectorAll('.lm-deck')].map(d => d.scrollLeft);
  const next = lmRound1(); old.replaceWith(next);
  next.querySelectorAll('.lm-deck').forEach((d, k) => { d.scrollLeft = scrolls[k] || 0; });
}

// The little picture on each idea card.
function lmIdeaArt(c, base) {
  const bg = base?.bg || PAL.paper, ink = base?.ink || PAL.cobalt, accent = base?.accent || PAL.coral;
  if (c.kind === 'colours') {
    const st = c.style, cols = [...new Set([st.bg, st.ink, st.accent, ...(st.swatches || [])].map(h => h.toUpperCase()))].slice(0, 5);
    return el('div', { class: 'lm-art lm-chips', style: `background:${st.bg}` }, [
      el('span', { class: 'lm-chip-word', style: `color:${st.ink};font:${FONTS[st.title]?.css(22) || ''}`, text: 'Aa' }),
      el('span', { class: 'lm-chip-row' }, cols.map(h => el('i', { style: `background:${h}` })))]);
  }
  if (c.kind === 'letters') {
    const word = (LM.ctx?.name || 'Our day').split(' ')[0];
    return el('div', { class: 'lm-art lm-letters', style: `background:${bg};color:${ink}` }, [
      el('span', { style: `font:${FONTS[c.title].css(25)}`, text: word }), el('span', { style: `font:${FONTS[c.hand].css(17)};color:${accent}`, text: 'see you there' })]);
  }
  if (c.kind === 'art') return el('div', { class: 'lm-art lm-pict', style: `background:${lmMix(bg, '#FFFFFF', 0.35)}` }, [artThumb(c.key)]);
  if (c.kind === 'edge') {
    const f = FORMAT.details, sh = c.edge === 'rect' ? null : c.edge;
    let img = null;
    try { STYLES['lm-plain'].bg = bg; const f2 = pieceFormat({ formatId: f.id, shape: sh }); const d = buildDesign(f2, 'lm-plain', null); if (sh) d.shape = sh; img = el('img', { src: thumbnail(f2, d, 'outside', 120).toDataURL(), alt: '' }); } catch (e) { console.warn(e); }
    return el('div', { class: 'lm-art lm-edge' }, [img]);
  }
  if (c.kind === 'pattern') {
    const cv = document.createElement('canvas'); cv.width = 240; cv.height = 180; const x = cv.getContext('2d');
    x.fillStyle = bg; x.fillRect(0, 0, 240, 180); x.scale(3, 3); drawPattern(x, c.pattern, bg, 0, 0, 80, 60, accent);
    return el('div', { class: 'lm-art lm-swatch' }, [cv]);
  }
  if (c.kind === 'paper') {
    const cv = document.createElement('canvas'); cv.width = 180; cv.height = 135; const x = cv.getContext('2d');
    x.fillStyle = lmMix(bg, '#FFFFFF', 0.2); x.fillRect(0, 0, 180, 135); x.scale(180 / 40, 180 / 40); drawTexture(x, c.texture, 0, 0, 40, 30);
    return el('div', { class: 'lm-art lm-paper' }, [cv]);
  }
  return el('div', { class: 'lm-art' });
}

/* ---------- round 2: one theme from the answers ---------- */
function lmChoose(kind) {
  const cards = LM.ideas.filter(c => c.kind === kind);
  return { yes: cards.filter(c => LM.votes[c.id] === 'yes'), no: new Set(cards.filter(c => LM.votes[c.id] === 'no').map(c => c.id)), ok: cards.filter(c => LM.votes[c.id] !== 'no') };
}
function lmCompose() {
  const col = lmChoose('colours'), base = (col.yes[0] || col.ok[0] || LM.ideas.find(c => c.kind === 'colours')).style;
  const st = JSON.parse(JSON.stringify(base)); delete st.variant;
  st.name = LM.ctx.name; st.made = Date.now();
  // a second favourite palette lends its accent
  if (col.yes[1]) { st.accent = lmReadable(col.yes[1].style.accent, st.bg, 2.2); st.swatches = [...new Set([st.ink, st.accent, ...(col.yes[1].style.swatches || []), ...(st.swatches || [])])].slice(0, 6); }
  const pick = (kind, cur, idOf) => { const c = lmChoose(kind); if (c.yes[0]) return c.yes[0]; if (c.no.has(idOf(cur))) return c.ok[0] || null; return undefined; };
  const L = pick('letters', `${st.title}+${st.hand}`, v => 'letters:' + v); if (L) { st.title = L.title; st.hand = L.hand; }
  const E = pick('edge', st.edge || 'rect', v => 'edge:' + v); if (E) st.edge = E.edge === 'rect' ? undefined : E.edge;
  const P = pick('pattern', st.pattern || 'none', v => 'pattern:' + v); if (P) { if (P.pattern === 'none') { delete st.pattern; delete st.inPattern; } else { st.pattern = P.pattern; st.inPattern = P.pattern; } }
  const T = pick('paper', st.texture || 'smooth', v => 'paper:' + v); if (T) st.texture = T.texture;
  // pictures: the ones you said yes to lead, then the best matches you didn't say no to
  const art = lmChoose('art'), noArt = art.no;
  const order = [...art.yes.map(c => c.key), ...LM.ctx.ranked.map(a => a.key).filter(k => !noArt.has('art:' + k))];
  const arts = [...new Set(order)].slice(0, 8);
  lmSetArt(st, arts);
  return st;
}
function lmSetArt(st, arts) {
  if (!arts.length) return;
  st.art = arts[0]; st.small = arts[1] || arts[0];
  (LM.ctx?.formats || []).forEach((f, k) => {
    if (!k) return;
    const v = st.vary[f.id] || (st.vary[f.id] = {});
    v.art = arts[(k % Math.max(1, arts.length - 1)) + 1] || arts[0]; v.small = arts[(k + 2) % arts.length];
  });
}
// The envelope turns the colours round, so it follows the paper and the words.
function lmEnvelope(st) {
  const env = { bg: st.ink, ink: lmReadable(st.bg, st.ink, 4.6), inBg: lmMix(st.accent, '#FFFFFF', 0.6) };
  for (const [k, v] of Object.entries(st.vary || {})) if (k === 'envelope' || FORMAT[k]?.kind === 'envelope') Object.assign(v, env);
}
async function lmMakeTheme() {
  const st = lmCompose();
  await Promise.all([st.art, st.small, ...Object.values(st.vary || {}).flatMap(v => [v.art, v.small])].filter(Boolean).map(ensureArt));
  const p = App.project, key = saveLook(p, st);
  LM.finalKey = key; LM.stage = 'theme';
  if (typeof trackEd === 'function') trackEd('theme_made', { yes: Object.values(LM.votes).filter(v => v === 'yes').length, no: Object.values(LM.votes).filter(v => v === 'no').length, pieces: p.pieces.length });
  applyTheme(key);
  lmToTop();
}
const lmToTop = () => requestAnimationFrame(() => { const l = document.getElementById('left'), b = document.querySelector('.lm'); if (l && b) l.scrollTop = Math.max(0, b.offsetTop - 8); });

// A change to the finished theme: a fresh look with the change, put on every piece again.
async function lmEdit(change, what) {
  const p = App.project, old = LM.finalKey, st = JSON.parse(JSON.stringify(STYLES[old]));
  change(st); st.made = Date.now();
  st.swatches = [...new Set([st.ink, st.accent, st.bg, st.inBg, ...(st.swatches || [])].map(h => String(h).toUpperCase()))].slice(0, 6);
  await Promise.all([st.art, st.small, ...Object.values(st.vary || {}).flatMap(v => [v.art, v.small])].filter(Boolean).map(ensureArt));
  const key = saveLook(p, st); LM.finalKey = key;
  const sc = document.getElementById('left')?.scrollTop;
  applyTheme(key, { quiet: true });
  if (old !== key && p.looks?.[old] && !p.pieces.some(q => q.styleKey === old)) { const { [old]: _, ...rest } = p.looks; p.looks = rest; touch(); }
  if (sc != null) requestAnimationFrame(() => { const l = document.getElementById('left'); if (l) l.scrollTop = sc; });
  if (typeof trackEd === 'function') trackEd('theme_edited', { what });
}

function lmTheme() {
  const p = App.project, key = LM.finalKey, st = STYLES[key];
  const yes = Object.values(LM.votes).filter(v => v === 'yes').length;
  const shown = [App.piece, ...p.pieces.filter(q => q !== App.piece)].slice(0, 3);
  const strip = el('button', { type: 'button', class: 'lm-final-strip', 'aria-label': 'See your theme on the suite', onclick: () => { if (isPhone()) closeSheets(); } },
    shown.map((q, k) => el('img', { class: k ? '' : 'lm-main', src: thumbnail(pieceFormat(q), q.design, 'outside', k ? 130 : 240).toDataURL(), alt: '' })));
  const name = el('input', { type: 'text', class: 'lm-name', maxlength: 32, value: st.name, 'aria-label': 'Theme name' });
  name.addEventListener('change', () => { const v = name.value.trim(); if (v && v !== st.name) lmEdit(s => { s.name = v; }, 'name'); });
  const row = (label, items) => el('div', { class: 'lm-edit' }, [el('h5', { text: label }), el('div', { class: 'lm-opts' }, items)]);
  const opt = (on, content, fn, title) => el('button', { type: 'button', class: 'lm-opt' + (on ? ' on' : ''), 'aria-pressed': String(!!on), title: title || '', onclick: on ? null : fn }, content);
  const colour = (label, prop) => {
    const inp = el('input', { type: 'color', value: String(st[prop]).slice(0, 7).toLowerCase(), 'aria-label': `${label} colour` });
    inp.addEventListener('change', () => lmEdit(s => {
      s[prop] = inp.value.toUpperCase();
      if (prop === 'ink') s.inInk = lmReadable(s.ink, s.inBg, 4.6);
      if (prop === 'bg') { s.inBg = lmMix(s.bg, '#FFFFFF', 0.45); s.inInk = lmReadable(s.inInk, s.inBg, 4.6); }
      lmEnvelope(s);
    }, 'colour'));
    return el('label', { class: 'lm-colour' }, [el('span', { class: 'lm-dot', style: `background:${st[prop]}` }, [inp]), el('small', { text: label })]);
  };
  const palettes = LM.ideas.filter(c => c.kind === 'colours').sort((a, b) => (LM.votes[b.id] === 'yes') - (LM.votes[a.id] === 'yes'));
  const usePalette = c => lmEdit(s => { for (const k of ['bg', 'ink', 'accent', 'inBg', 'inInk', 'swatches']) s[k] = JSON.parse(JSON.stringify(c.style[k])); lmEnvelope(s); }, 'palette');
  const letters = LM.ideas.filter(c => c.kind === 'letters');
  const titles = [...new Set([st.title, ...letters.map(c => c.title), ...LM_TITLE_FONTS])].filter(f => FONTS[f]).slice(0, 10);
  const hands = [...new Set([st.hand, ...letters.map(c => c.hand), ...LM_HAND_FONTS])].filter(f => FONTS[f]).slice(0, 10);
  const liked = kind => LM.ideas.filter(c => c.kind === kind && LM.votes[c.id] === 'yes');
  const edges = [...new Set([st.edge || 'rect', ...liked('edge').map(c => c.edge), ...LM_ALL_EDGES])];
  const pats = [...new Set([st.pattern || 'none', ...liked('pattern').map(c => c.pattern), ...LM_ALL_PATTERNS])];
  const arts = [...new Set([st.art, ...liked('art').map(c => c.key), ...LM.ideas.filter(c => c.kind === 'art' && LM.votes[c.id] !== 'no').map(c => c.key), ...LM.ctx.ranked.slice(0, 12).map(a => a.key)])].filter(k => ART[k]).slice(0, 12);
  const papers = [...new Set([st.texture || 'smooth', ...liked('paper').map(c => c.texture), ...LM_ALL_PAPERS])];
  const sample = (st.name || 'Aa').split(' ')[0];
  return el('div', { class: 'lm-final' }, [
    el('div', { class: 'lm-round-head' }, [el('span', { class: 'lm-step', text: 'Round 2' }), el('b', { text: 'Your theme' })]),
    el('p', { class: 'hint', style: 'margin:2px 0 0', text: `Made from your ${yes} yes${yes === 1 ? '' : 'es'} and on all ${p.pieces.length} piece${p.pieces.length === 1 ? '' : 's'}. Change anything below.` }),
    name, strip,
    isPhone() ? el('button', { type: 'button', class: 'btn wide', id: 'lm-see', onclick: () => closeSheets(), text: 'See it on the suite' }) : null,
    row('Colours', [colour('Paper', 'bg'), colour('Words', 'ink'), colour('Accent', 'accent'),
      ...palettes.map(c => opt(false, [el('span', { class: 'lm-mini-pal' }, [c.style.bg, c.style.ink, c.style.accent].map(h => el('i', { style: `background:${h}` })))], () => usePalette(c), c.label))]),
    row('Headline lettering', titles.map(f => opt(st.title === f, [el('span', { style: `font:${FONTS[f].css(18)}`, text: sample })], () => lmEdit(s => { s.title = f; if (s.hand === f) s.hand = 'hand'; }, 'headline'), FONTS[f].label))),
    row('Handwriting', hands.map(f => opt(st.hand === f, [el('span', { style: `font:${FONTS[f].css(18)}`, text: 'with love' })], () => lmEdit(s => { s.hand = f; }, 'handwriting'), FONTS[f].label))),
    row('Pictures', arts.map(k => opt(st.art === k, [artThumb(k)], () => lmEdit(s => { lmSetArt(s, [k, ...arts.filter(x => x !== k)]); }, 'picture'), ART[k]?.label))),
    row(p.pieces.some(q => ['rect', 'rounded'].includes(FORMAT[q.formatId]?.panels[0].shape)) ? 'Edge' : 'Edge (shows on square-cornered cards)', edges.map(e => opt((st.edge || 'rect') === e, [el('span', { text: lmEdgeName(e) })], () => lmEdit(s => { s.edge = e === 'rect' ? undefined : e; }, 'edge')))),
    row('Pattern', pats.map(x => opt((st.pattern || 'none') === x, [el('span', { text: x === 'none' ? 'Plain' : PATTERNS[x] })], () => lmEdit(s => { if (x === 'none') { delete s.pattern; delete s.inPattern; } else { s.pattern = x; s.inPattern = x; } }, 'pattern')))),
    row('Paper feel', papers.map(x => opt((st.texture || 'smooth') === x, [el('span', { text: TEXTURES[x] })], () => lmEdit(s => { s.texture = x; }, 'paper')))),
    el('div', { class: 'lm-final-btns' }, [
      el('button', { type: 'button', class: 'btn ghost sm', onclick: () => { LM.stage = 'ideas'; buildLeft(); lmToTop(); }, text: 'Back to round 1' }),
      el('button', { type: 'button', class: 'btn ghost sm', onclick: () => { LM.stage = 'describe'; LM.ideas = []; LM.votes = {}; buildLeft(); lmToTop(); requestAnimationFrame(() => document.getElementById('lm-text')?.focus({ preventScroll: true })); }, text: 'Describe a new theme' })]),
  ]);
}

// A plain card in the first colours, for showing edges on their own.
STYLES['lm-plain'] = { name: 'Plain', blank: true, bg: '#FFF8EC', ink: '#183DA4', accent: '#F57579', title: 'serif-italic', hand: 'hand' };
