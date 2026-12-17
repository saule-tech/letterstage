/* Letterstage Studio — the editor's format booklet.
   The info button in the editor opens a little booklet about the piece being made: a drawn mockup of the
   finished piece (with the person's own design on it), ways to use the format, how to make it (the same
   steps the print PDF gives, each with a small diagram), how to present it, and paper engineering tips.
   The last page keeps the print-guide legend and the keyboard shortcuts.
   Mockups are drawings, not photos, and are labelled as demo mockups on the page. */

const Booklet = (() => {
  const K = { cobalt: '#183DA4', coral: '#F57579', gold: '#F5B52F', paper: '#FFF6E4', cream: '#FFFCF6', sky: '#A9BCEB', blush: '#FAD3C8', butter: '#F9DC8B', mint: '#B9DCC8', kraft: '#D8B98E', leaf: '#8C9A3C', pink: '#F4A6A0' };

  /* ---------- small step diagrams, drawn in the studio's own line style ---------- */
  const svg = body => `<svg viewBox="0 0 120 72" aria-hidden="true" focusable="false"><g fill="none" stroke="${K.cobalt}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${body}</g></svg>`;
  const P = (x, y, w, h, fill = K.cream, r = 1.5) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"/>`;
  const fold = (x1, y1, x2, y2) => `<path d="M${x1} ${y1}L${x2} ${y2}" stroke="${K.coral}" stroke-dasharray="3 2.4"/>`;
  const arrow = (d, head) => `<path d="${d}" stroke="${K.gold}" stroke-width="2.2"/><path d="${head}" stroke="${K.gold}" stroke-width="2.2"/>`;
  const DIAG = {
    print: svg(`${P(28, 30, 64, 24, K.sky, 4)}${P(38, 12, 44, 22)}<path d="M44 20h22M44 25h30"/>${P(38, 48, 44, 18)}<path d="M44 56h18" stroke="${K.coral}"/><circle cx="84" cy="38" r="2" fill="${K.gold}" stroke="none"/>`),
    measure: svg(`${P(14, 8, 62, 56)}<rect x="24" y="20" width="16" height="16" fill="${K.butter}"/><path d="M24 42h16M24 40v4M40 40v4"/><path d="M84 10v54" stroke-width="6" stroke="${K.gold}"/><path d="M81 16h3M81 24h3M81 32h3M81 40h3M81 48h3M81 56h3"/><text x="27" y="31" font-size="7" fill="${K.cobalt}" stroke="none" font-family="Inter, sans-serif" font-weight="600">10</text>`),
    flip: svg(`${P(14, 16, 40, 44)}<path d="M22 28h22M22 34h16"/>${P(66, 16, 40, 44, K.blush)}<path d="M74 28h22" stroke="${K.coral}"/>${arrow('M40 10c10-8 30-8 40 0', 'M76 5l4 5-6 2')}`),
    trim: svg(`${P(16, 14, 70, 48)}<path d="M10 22h8M10 54h8M84 14v-6M24 66v-6" stroke-width="1"/><path d="M28 6l70 58" stroke="${K.gold}" stroke-width="5" opacity=".75"/><path d="M98 56l10 10" stroke-width="2.4"/><path d="M96 54l4 4" stroke="${K.coral}" stroke-width="3"/>`),
    curve: svg(`<path d="M18 60V30a24 24 0 0 1 48 0v30z" fill="${K.cream}"/><path d="M24 54V31a18 18 0 0 1 36 0v23" stroke-dasharray="2 2" stroke-width="1"/><path d="M80 14l18 22" stroke-width="2.4"/><circle cx="82" cy="46" r="7"/><circle cx="98" cy="54" r="7"/><path d="M87 41l18-24M93 49l-10-30"/>`),
    score: svg(`${P(10, 14, 92, 46)}${fold(56, 14, 56, 60)}<path d="M50 4v64" stroke="${K.gold}" stroke-width="5" opacity=".75"/><path d="M60 8l14 52" stroke-width="5" stroke="${K.cobalt}" opacity=".85"/><path d="M60 8l14 52" stroke-width="2.6" stroke="${K.paper}"/>`),
    fold: svg(`${P(56, 14, 46, 50)}<path d="M56 14l-30-8v50l30 8z" fill="${K.blush}"/>${fold(56, 14, 56, 64)}${arrow('M20 36c4 18 20 26 34 24', 'M48 56l6 4-6 3')}`),
    gate: svg(`${P(38, 12, 44, 50)}<path d="M38 12l-24 6v44l24-0z" fill="${K.blush}"/><path d="M82 12l24 6v44l-24 0z" fill="${K.blush}"/>${fold(38, 12, 38, 62)}${fold(82, 12, 82, 62)}${arrow('M12 8c10-4 18-2 24 4', 'M32 7l4 5-6 1')}${arrow('M108 8c-10-4-18-2-24 4', 'M88 7l-4 5 6 1')}`),
    zig: svg(`<path d="M12 56l22-40 22 40 22-40 22 40" fill="none"/><path d="M12 56l22-40v40zM56 56l22-40v40z" fill="${K.blush}" stroke="none"/>${fold(34, 16, 34, 56)}${fold(56, 56, 56, 56)}${fold(78, 16, 78, 56)}<path d="M12 56l22-40 22 40 22-40 22 40"/>`),
    tent: svg(`<path d="M20 60l40-42 40 42" fill="${K.cream}"/><path d="M20 60h80" stroke-width="1"/>${fold(60, 18, 60, 18)}<path d="M60 18l-14 42M60 18l14 42" stroke="${K.coral}" stroke-dasharray="3 2.4" opacity=".0"/><path d="M38 44h18M36 50h22" stroke="${K.coral}"/><circle cx="60" cy="18" r="2" fill="${K.coral}" stroke="none"/>`),
    punch: svg(`<path d="M20 12h36l16 16v32H20z" fill="${K.cream}"/><circle cx="34" cy="24" r="4.5"/><path d="M34 24c-14-6-22 4-28 16" stroke="${K.coral}" stroke-width="2.2"/><path d="M34 24c6-16 20-16 26-10" stroke="${K.coral}" stroke-width="2.2"/>${P(82, 18, 26, 18, K.sky, 4)}<path d="M86 36v12h18V36"/>`),
    peel: svg(`${P(14, 10, 92, 52, K.cream, 3)}<circle cx="44" cy="36" r="18" fill="${K.butter}"/><path d="M74 54c-4-14 6-28 22-30" fill="${K.blush}"/><path d="M74 54c10-2 20-14 22-30"/><path d="M60 44a18 18 0 0 0 6-16" stroke-dasharray="2 2" stroke-width="1"/>`),
    pad: svg(`${P(22, 26, 60, 36)}${P(19, 22, 60, 36)}${P(16, 18, 60, 36)}<path d="M14 18h66" stroke="${K.gold}" stroke-width="4"/><path d="M86 12l14 0 0 10-14 0z" fill="${K.coral}" stroke="none"/><path d="M86 17h-8l-6-4M78 17l-6 4"/>`),
    ribbon: svg(`<path d="M6 30h96l12 6-12 6H6l8-6z" fill="${K.blush}"/><path d="M20 36h70" stroke="${K.coral}" stroke-dasharray="1 4"/><path d="M50 50c-10 10-26 14-30 6 14 0 24-4 30-6zM50 50c10 10 26 14 30 6-14 0-24-4-30-6z" fill="${K.butter}"/>`),
    glue: svg(`${P(16, 14, 70, 46)}<path d="M86 14l16 6v34l-16 6z" fill="${K.butter}"/><path d="M89 22l10 6M89 30l10 6M89 38l10 6M89 46l8 5" stroke-width="1"/>${arrow('M104 10c4 12-2 24-14 26', 'M94 31l-4 5 6 2')}`),
    box: svg(`<path d="M30 28l30-14 30 14-30 14z" fill="${K.blush}"/><path d="M30 28v28l30 14V42zM90 28v28L60 70V42z" fill="${K.cream}"/><path d="M60 42v28"/><path d="M60 14l10-10 30 14-10 10" fill="${K.butter}"/>${arrow('M106 34c4 10 0 18-8 22', 'M100 50l-2 6 6 0')}`),
    env: svg(`${P(14, 18, 92, 48)}<path d="M14 18l46 28 46-28" fill="${K.blush}"/><path d="M14 66l34-22M106 66L72 44"/><path d="M14 18l46-14 46 14" fill="none" stroke-dasharray="3 2.4" stroke="${K.coral}"/>`),
    wrapband: svg(`<path d="M18 26l42-14 42 14v30l-42 14-42-14z" fill="${K.cream}"/><path d="M18 26l42 14 42-14M60 40v30"/><path d="M40 19l42 14v30l-0 0M30 22l42 14v30" fill="none"/><path d="M38 18.5l42 14v30.5l-10 3.4V36L30 22z" fill="${K.coral}" stroke="${K.coral}" opacity=".85"/>`),
    cone: svg(`<path d="M30 14l30 54 30-54" fill="${K.cream}"/><path d="M30 14c10 8 50 8 60 0" fill="${K.butter}"/><path d="M38 28l22 40" stroke="${K.coral}" stroke-dasharray="3 2.4"/>${arrow('M100 30c8 10 6 20-4 26', 'M98 50l-2 6 6-1')}`),
    dry: svg(`${P(20, 16, 56, 44)}<path d="M28 28h30M28 36h22"/><circle cx="92" cy="36" r="16" fill="${K.cream}"/><path d="M92 26v10l7 5"/>`),
    frame: svg(`${P(36, 6, 48, 52, K.gold, 2)}${P(41, 11, 38, 42)}<path d="M48 24h24M48 30h18" stroke="${K.coral}"/><path d="M60 58l-14 12M60 58l14 12M60 58v12"/>`),
    send: svg(`${P(42, 4, 36, 64, K.cream, 7)}<path d="M54 9h12"/>${P(48, 18, 24, 18, K.blush, 2)}<path d="M48 18l12 9 12-9"/><path d="M50 44h20M50 50h14"/>${arrow('M84 34c10 0 18-6 22-14', 'M100 19l6 1-1 6')}`),
    bonnet: svg(`${P(40, 34, 40, 34, K.sky, 6)}<path d="M28 34c4-10 12-14 32-14s28 4 32 14c-6 6-12 8-32 8s-26-2-32-8z" fill="${K.blush}"/><path d="M36 40c8 3 40 3 48 0" stroke="${K.coral}" stroke-width="2.2"/><path d="M60 42c-6 6-14 6-14 2M60 42c6 6 14 6 14 2" stroke="${K.coral}" stroke-width="2.2"/>`),
    flag: svg(`<path d="M30 66L74 6" stroke-width="3" stroke="${K.kraft}"/><path d="M60 26l34 6-22 22z" fill="${K.blush}"/><path d="M60 26l12 28" stroke="${K.coral}" stroke-dasharray="3 2.4"/>`),
    calendar: svg(`${P(28, 12, 64, 56)}<path d="M28 24h64"/><path d="M36 34h6M50 34h6M64 34h6M78 34h6M36 44h6M50 44h6M64 44h6M78 44h6M36 54h6M50 54h6" stroke="${K.coral}"/><path d="M52 12V4h16v8" stroke-width="2.2"/><circle cx="60" cy="4" r="2" fill="${K.gold}" stroke="none"/>`),
    stack: svg(`${P(26, 20, 58, 44, K.blush)}${P(32, 12, 58, 44)}<path d="M40 24h30M40 30h22"/><path d="M8 40h104" stroke="${K.coral}" stroke-width="2.4"/><path d="M60 40c-8-8-16-8-14 0 2 6 14 0 14 0zM60 40c8-8 16-8 14 0-2 6-14 0-14 0z" fill="${K.butter}" stroke="${K.coral}" stroke-width="1.6"/>`),
  };
  // which diagram goes with which making step (the steps are the print PDF's own words)
  const STEP_DIAG = [
    [/sticker paper|Load /, 'print'], [/Actual size|10 mm square/, 'measure'], [/Turn the sheet over|duplex/, 'flip'],
    [/repeats edge to edge|one side only/, 'print'], [/backing|kiss-cut/, 'peel'], [/padding glue|For a pad/, 'pad'],
    [/V notches|iron-on transfer/, 'ribbon'], [/hole/i, 'punch'], [/curves|curved|slot/, 'curve'], [/Cut |trim/i, 'trim'],
    [/Score/, 'score'], [/fan/, 'zig'], [/tent/, 'tent'], [/meet in the middle/, 'gate'], [/envelope|sachet|pouch/i, 'env'],
    [/cone/i, 'cone'], [/bonnet|lid/i, 'bonnet'], [/skewer|straw/, 'flag'], [/band|wrap/i, 'wrapband'], [/box|drawer|sleeve|tuck/i, 'box'],
    [/dry/, 'dry'], [/[Gg]lue|tape/, 'glue'], [/[Ff]old/, 'fold'],
  ];
  const diagFor = s => (STEP_DIAG.find(([re]) => re.test(s)) || [0, 'fold'])[1];

  /* ---------- how each kind of piece is built ---------- */
  const SLEEVES = ['cookiesleeve', 'chocwrapper', 'biscuitsleeve'];
  const BY_ID = { cupcake: 'band', cone: 'cone', jarbonnet: 'bonnet', cakeflag: 'flag', bottlehanger: 'hanger', pastrybag: 'bag', liner: 'liner', coaster: 'coaster', programme: 'fold',
    notepad: 'pad', scallopnote: 'pad', tearoff: 'pad', letter: 'sheet', letterhead: 'sheet', compliment: 'sheet', newsletter: 'sheet', fudgeband: 'band', loafband: 'band', bellyband: 'band', sourdough: 'band',
    butterwrap: 'wrap', sweetwrapper: 'wrap', artprint: 'print', welcomesign: 'print', seatingchart: 'print', visionboard: 'print', jarseal: 'sticker', trifold: 'zig', concertina: 'zig' };
  function build(f) {
    if (f.digital) return 'digital';
    if (BY_ID[f.id]) return BY_ID[f.id];
    if (f.cat === 'artprints') return 'print';
    if (f.cat === 'junkjournal') return 'journal';
    if (f.sticker) return 'sticker';
    const k = f.kind;
    if (k === 'card') return 'fold'; if (k === 'gatefold') return 'gate'; if (k === 'accordion') return 'zig'; if (k === 'tent') return 'tent';
    if (k === 'topper') return 'topper'; if (k === 'envelope') return 'env'; if (k === 'ribbon') return 'ribbon'; if (k === 'wrap') return 'wrap';
    if (k === 'calendar') return 'cal'; if (k === 'badge') return 'badge'; if (k === 'tag') return 'tag';
    if (k === 'gift') return SLEEVES.includes(f.id) ? 'sleeve' : 'box';
    if ((f.holes || []).length) return 'tag';
    if (f.panels.some(p => p.shape !== 'rect')) return 'shape';
    return 'flat';
  }
  const TOOLS = {
    base: ['Paper trimmer or craft knife', 'Metal ruler', 'Cutting mat'],
    fold: ['Bone folder (or an empty ballpoint)'], gate: ['Bone folder'], zig: ['Bone folder', 'A heavy book to press it'], tent: ['Bone folder'],
    shape: ['Small sharp scissors', 'Or a cutting machine and the SVG cut file'], tag: ['6 mm hole punch', 'Ribbon, twine or seam binding'],
    badge: ['Badge clip, pin or lanyard'], sticker: ['Matte sticker paper', 'Sharp scissors'], band: ['Glue stick or double-sided tape'],
    box: ['Bone folder', 'Double-sided tape', 'Baking paper to line it'], sleeve: ['Bone folder', 'Double-sided tape'], bag: ['Bone folder', 'Glue stick', 'Glassine bag'],
    flag: ['Wooden skewers or paper straws', 'Glue stick'], hanger: ['Bone folder', 'Hole punch'], topper: ['Bone folder', 'Stapler or twine'],
    env: ['Bone folder', 'Glue stick'], liner: ['Glue stick', 'Bone folder'], ribbon: ['Sharp scissors'], wrap: ['Clear tape', 'Twine or ribbon'],
    cone: ['Glue stick', 'A clothes peg'], bonnet: ['Thin ribbon', 'Small hole punch'], pad: ['Binder clips', 'Padding glue or PVA', 'Chipboard for the back'],
    sheet: ['Your home printer, plain or textured paper'], cal: ['Binder clip, washi tape or a clipboard'], print: ['A frame, clips or an easel'],
    coaster: ['Heavy card or thin board', 'Circle cutter or scissors', 'Clear matte sealer'], journal: ['Scissors', 'Glue stick', 'Washi tape'], flat: [], digital: [],
  };
  // lay = which flat-lay the "Present it" mockup uses
  const BUILDS = {
    fold: { lay: 'mail', present: ['Send it in a C6 envelope with a liner that echoes the inside colour.', 'Seal the flap with a round sticker or a dab of wax.', 'Standing on a shelf, open it to about 45° so both the cover and the inside show.'],
      tips: ['Fold with the grain. If a test fold cracks or kinks, print the next one with the sheet turned 90°.', 'The score’s dent goes on the inside of the fold and the raised ridge on the outside. That keeps dark ink from cracking.', 'Burnish through a scrap sheet so the bone folder never shines the print.'] },
    gate: { lay: 'mail', present: ['Close the two doors with a belly band or a little sticker where they meet.', 'Let it stand half open on a mantel, like a tiny stage set.', 'Write the surprise on the middle panel: it is the reveal.'],
      tips: ['If the doors rub when they close, trim 1 mm off each door edge. Thick paper needs that room.', 'Score both folds before folding either one, so the doors stay square.', 'Fold the doors in, press under a book for an hour, then open them: they spring back just enough.'] },
    zig: { lay: 'desk', present: ['Tie it closed with a thin ribbon round the middle.', 'Stand it open in a zigzag on a table, a shelf or a place setting.', 'Tuck it into a long envelope so it unfolds as it comes out.'],
      tips: ['Mountain, valley, mountain: fold the middle first, then fold each half back on itself.', 'Keep each panel a hair narrower than the one under it if the stack looks uneven when closed.', 'Lighter paper (160–200 gsm) folds crisper on many panels than heavy card.'] },
    tent: { lay: 'table', present: ['Rest it on the plate, against a glass, or on a folded napkin.', 'Add a sprig of rosemary or a ribbon through a slit for a finished setting.', 'Print names a size larger than you think: they are read from across a table.'],
      tips: ['Score on the outside so the tent stands with a crisp ridge.', 'If it splays, a dab of glue inside the bottom edges holds the angle.', 'Keep names within the top half: the bottom half sits flat on the table.'] },
    flat: { lay: 'mail', present: ['Slip it into a matching envelope, or stack it with the other pieces of the set.', 'Back it with a slightly larger coloured card for a framed edge.', 'Tie a stack with twine or a vellum band when it goes with others.'],
      tips: ['Heavy card (300 gsm and up) feels like a gift; feed it through the manual or rear tray.', 'Trim the long edges first, then the short ones, for square corners.', 'Print a plain-paper test first and hold it up to the light to check both sides line up.'] },
    shape: { lay: 'mail', present: ['Show the edge off: lay it on a contrasting colour or a plain envelope.', 'Pair it with a straight-edged card so the shape stands out.', 'Mail it in a padded or card-backed envelope so the curves don’t crease.'],
      tips: ['Cut curves by turning the paper, not the scissors. Your hand stays still.', 'Cut just outside the line on the first pass, then shave to it.', 'A cutting machine reads the SVG cut file: print first, then cut with the registration you set.'] },
    tag: { lay: 'gift', present: ['Thread seam binding or velvet ribbon and knot it close to the tag.', 'Tie it onto the gift’s bow so it hangs in front.', 'Write the name on the back so the design shows on the front.'],
      tips: ['Punch the hole at least 6 mm from the edge so it can’t tear through.', 'A hole reinforcer (or a little circle of card glued behind) makes it last.', 'Thick card (350 gsm) keeps a tag flat on the gift.'] },
    badge: { lay: 'desk', present: ['Clip it on with a badge pin or slip it into a clear lanyard sleeve.', 'Lay them out alphabetically on a welcome table.', 'Leave a few blank ones and a pen for guests who turn up unannounced.'],
      tips: ['Big first names, small last names: people read badges at arm’s length.', 'Round the corners with a corner punch so they don’t catch.', 'Laminate or use a sleeve if it will be worn outside.'] },
    sticker: { lay: 'gift', present: ['Press it on from the middle out, so no air is trapped.', 'Put it where it seals something: an envelope flap, a lid, a bag fold.', 'Give a sheet of spares in the parcel: people love extra stickers.'],
      tips: ['Matte sticker paper takes inkjet best; glossy smudges.', 'Leave a slim white edge when cutting by hand. It hides a wobbly cut.', 'Stick labels onto jars once the jar is cool and dry.'] },
    band: { lay: 'gift', present: ['Wrap it round the middle and seal the join at the back.', 'Tuck a sprig, a tag or a recipe card under the band.', 'Let the band hold the parcel paper in place: no tape on show.'],
      tips: ['Measure round your box first. The band should overlap itself by 10–15 mm.', 'Long bands print across two sheets: tape them on the back where the crosses meet.', 'Lighter paper (100–120 gsm) bends round corners without cracking.'] },
    box: { lay: 'gift', present: ['Line it with tissue, baking paper or mini cases before you fill it.', 'Close it with a ribbon, a sticker or a tag that names what’s inside.', 'Stack a few in a tower, smallest on top, for a party table.'],
      tips: ['Pre-crease every fold before any glue goes on. Glued boxes are hard to fold square.', 'Glue the long side seam first and let it set under a book.', 'Snip a tiny angle off each tuck flap corner so it slides in without catching.'] },
    sleeve: { lay: 'gift', present: ['Wrap the food first (foil, glassine or baking paper), then slide on the sleeve.', 'Let a little foil or paper show at each end: it reads as a finished wrapper.', 'Add a round sticker on the back seam with your name.'],
      tips: ['Measure the actual thing: bars and boxes vary by a few millimetres.', 'Glue the seam with the sleeve wrapped round the item so the fit is snug.', 'Score lightly on 120 gsm paper: it only needs a guide, not a deep dent.'] },
    bag: { lay: 'gift', present: ['Fold the top over twice and close it with a sticker or a bag topper.', 'Line it with a glassine bag for anything buttery.', 'Line them up on a tray as party favours.'],
      tips: ['Fold the base flap last so the bag stands.', 'A glue stick keeps thin paper flat; wet glue wrinkles it.', 'Pre-crease the side gusset in half for a bag that sits square.'] },
    flag: { lay: 'gift', present: ['Push two flags into a cake at an angle, like bunting.', 'Use them as food labels on a buffet.', 'Tuck one into a cupcake on a stand.'],
      tips: ['Glue the halves with the skewer in the fold so the flag can’t spin.', 'Cut the swallowtail last, once the glue has set.', 'Paper straws make prettier poles than skewers for drinks.'] },
    hanger: { lay: 'gift', present: ['Slip the hole over the bottle cap so the panels hang either side.', 'Write a pairing or a note on the inside panel.', 'Tie a bow under it to hold it level.'],
      tips: ['Punch the hole a size bigger than the cap needs: necks vary.', 'Score the fold so the collar sits flat on top.', 'Use 300 gsm so it doesn’t curl in a cold fridge.'] },
    topper: { lay: 'gift', present: ['Fold the bag top over twice, slip the topper on and staple through it.', 'Or thread twine through the holes and tie a bow.', 'Line a basket with them for a fair or a bake sale.'],
      tips: ['Score with the printed side out so the fold shows the design both sides.', 'Staple through the topper and the bag together, so it can’t slide off.', 'Cellophane bags show the treat; kraft bags look homemade.'] },
    env: { lay: 'mail', present: ['Add a liner and a wax or sticker seal for a slow-mail feel.', 'Write the address in your own hand: it’s part of the gift.', 'Stack sealed envelopes with a belly band for hand delivery.'],
      tips: ['Fold the side flaps first, then the bottom; glue the bottom only onto the side flaps.', 'Never glue inside where the card sits: it sticks to the card.', 'Lighter paper (100–120 gsm) folds cleaner on many-flap shapes.'] },
    liner: { lay: 'mail', present: ['Line the envelope and its flap so it opens to a surprise.', 'Match the liner to the card’s inside colour.', 'Use a liner on its own as a tiny wrapping sheet.'],
      tips: ['Slide the liner in, fold the flap over it, then glue only the flap part.', 'Leave a 5 mm gap below the gum line so the envelope still seals.', 'Thin paper (90 gsm) keeps the envelope flat.'] },
    ribbon: { lay: 'gift', present: ['Tie it once round the parcel with a simple knot.', 'Use it as a band round a stack of cards.', 'Cut a V or a swallowtail at each end.'],
      tips: ['Thin paper (90 gsm) ties best; heavy paper cracks.', 'Curl the ends over a scissor blade for movement.', 'For a fabric ribbon, print on iron-on transfer and press it onto cotton tape.'] },
    wrap: { lay: 'gift', present: ['Wrap with the pattern straight on the top face.', 'Finish with twine and a tag instead of shop ribbon.', 'Fold the ends into neat triangles and hide the tape underneath.'],
      tips: ['The pattern repeats edge to edge: trim sheets on the lines and tape them together.', 'Double-sided tape under a fold hides every join.', 'Wrap anything greasy in baking paper first: ink and butter don’t mix.'] },
    cone: { lay: 'gift', present: ['Stand cones in a glass or a box with holes for a party.', 'Fold the top over and close with a sticker.', 'Line it with a glassine cone before filling.'],
      tips: ['Roll the cone round a cone of paper first to learn the curve.', 'Hold the glued seam with a peg for a minute.', 'Light card (160 gsm) rolls smoothly; heavy card creases.'] },
    bonnet: { lay: 'gift', present: ['Gather the bonnet under the lid rim with ribbon and tie a bow.', 'Add a round label on top of the bonnet.', 'Tie a little tag to the bow with the date it was made.'],
      tips: ['Thin paper (80–100 gsm) drapes; card won’t.', 'Punch the ring of holes before you cut out the scallops.', 'Crumple the paper gently and flatten it again for a soft fabric look.'] },
    pad: { lay: 'desk', present: ['Wrap a pad with a belly band and a pencil for a teacher or host gift.', 'Leave one on the fridge with a magnet clip.', 'Pair a pad with matching envelopes as a little stationery set.'],
      tips: ['Clamp the stack between two boards, glue the top edge, let it dry, then a second coat.', 'Glue a piece of chipboard at the back so the pad stands up to writing.', 'A tear-off line scored with a perforating wheel tears cleanly.'] },
    sheet: { lay: 'desk', present: ['Fold it in thirds to fit a DL envelope, or in half for C5.', 'Print on a textured or laid paper for a classic feel.', 'Keep a stack in a box with matching envelopes.'],
      tips: ['Text-weight paper (100–120 gsm) runs through any home printer.', 'Write with a pen that doesn’t bleed: test on a spare sheet.', 'Fold so the letterhead shows first when the letter is opened.'] },
    cal: { lay: 'wall', present: ['Clip it to a board with a bulldog clip, or hang it from washi tape.', 'Print a year of months and bind the top with a ring or ribbon.', 'Give it framed, with a dry-erase pen.'],
      tips: ['Check the month and the first day of the week before you print the year.', 'Matte paper takes pen and pencil without smudging.', 'Punch two holes at the top for a ribbon hanger.'] },
    print: { lay: 'wall', present: ['Frame it with a mat a size up: a 5 × 7 print in an 8 × 10 frame looks gallery-made.', 'Prop it on an easel or a shelf ledge.', 'Hang a set of three in a row with even gaps.'],
      tips: ['Print at 100 % on heavy matte or cotton paper for the richest colour.', 'Let inkjet prints dry overnight before framing them behind glass.', 'For big signs, a print shop’s foam board is sturdier than home card.'] },
    coaster: { lay: 'table', present: ['Stack a set of four, tied with twine, as a host gift.', 'Set one at each place for a party.', 'Use them as table numbers on a buffet.'],
      tips: ['Glue the print onto 1–2 mm board before cutting the circle.', 'Seal it with a matte spray or clear coaster sealer so drinks wipe off.', 'Cut circles with a circle cutter, not scissors, for a perfect edge.'] },
    journal: { lay: 'desk', present: ['Glue it into a journal spread, half tucked behind a photo.', 'Layer it with tickets, stamps and a strip of washi tape.', 'Swap a few with friends in your next letter.'],
      tips: ['Tea-stain the edges with a damp tea bag for an old-paper feel.', 'Ink the edges with a brown pad for depth.', 'Light paper folds into a signature; card glues flat.'] },
    digital: { lay: 'phone', present: ['Send it from your own email or message app so replies come to you.', 'Share it in a group chat with a one-line note.', 'Save it as an image for social posts or stories.'],
      tips: ['Keep the important words in the middle: phones crop the edges.', 'Big type and strong contrast read best on small screens.', 'Send a test to yourself before you send it to everyone.'] },
  };
  const DIGITAL_STEPS = ['Finish the design, then press Send & share above.', 'Download it as an image, or copy it to send by email or message.', 'Send a test to yourself and open it on your phone.', 'Send it out, and keep a copy to post on the day.'];

  /* ---------- ways to use each format ---------- */
  const IDEAS = {
    jjpage: ['A background page for a travel spread', 'A torn layer behind photos and tickets', 'A daily page for a gratitude journal'],
    journalcard: ['A pocket card for a planner or spread', 'A quick note slipped into a letter', 'A title card for each journal month'],
    ephticket: ['A keepsake from a trip or a gig', 'A bookmark-sized label for a journal pocket', 'An admit-one ticket to a party'],
    corrcard: ['Quick thank-you notes after a dinner', 'A personal note tucked into a book you lend', 'Monthly pen-pal letters that fit a C6 envelope'],
    deckledcard: ['Wedding thank-you cards', 'A handwritten note in a gift box', 'A keepsake card with a pressed flower'],
    sealsticker: ['Seal your envelopes with your initials', 'Close gift bags and tissue paper', 'Brand your mail club parcels'],
    bifold: ['Birthday or thank-you cards', 'A congratulations card with a long note inside', 'A card that stands on a mantel'],
    arch: ['A wedding or baby shower card', 'A boutique-feeling thank-you card', 'A holiday card that stands on a shelf'],
    gatefold: ['A save-the-date with a reveal in the middle', 'A pregnancy or engagement announcement', 'A holiday card with a scene behind doors'],
    accordion: ['A mini photo story of a year', 'An itinerary for a trip, one panel per day', 'A tiny book card for a long message'],
    postcard: ['Travel or holiday postcards', 'A save-the-date to mail', 'A loyalty or thank-you postcard for customers'],
    butterfly: ['A spring birthday card', 'A garden party invitation', 'A note to say thank you to a teacher'],
    pear: ['A housewarming card', 'A cheeky card for “the perfect pair”', 'A harvest or kitchen party invitation'],
    tiered: ['A centrepiece card that stands open', 'A wedding welcome card', 'A holiday display card'],
    invite: ['Wedding, birthday or dinner invitations', 'A suite with RSVP and details cards', 'Baby or bridal shower invitations'],
    scallop: ['A garden party invitation', 'A christening or baby shower invite', 'A vintage-style wedding invitation'],
    rsvp: ['Reply cards for a wedding suite', 'Meal choice cards', 'A song request card for the dance floor'],
    details: ['Directions, parking and hotel notes', 'The weekend’s timetable', 'Dress code and gift notes'],
    wavyinvite: ['A summer party invitation', 'A playful birthday invite', 'A retro dinner invitation'],
    cloudrsvp: ['A baby shower RSVP', 'A dreamy reply card for a kids’ party', 'A “head in the clouds” wedding reply'],
    ticket: ['A movie night or show invitation', 'A boarding pass style destination wedding detail', 'Raffle and door-prize tickets'],
    menu: ['Dinner party menus, one per plate', 'A cocktail list at the bar', 'A wedding breakfast menu'],
    menu57: ['A shared menu in the middle of the table', 'A café-style menu at a bake sale', 'A drinks menu on an easel'],
    archmenu: ['A wedding menu with a boutique feel', 'A holiday dinner menu on each plate', 'A tasting menu for a supper club'],
    placecard: ['Name cards at a dinner party', 'Food labels on a buffet', 'Seat cards at a wedding'],
    tablenumber: ['Table numbers at a wedding', 'Station signs at a party', 'Game table labels at a fundraiser'],
    recipe: ['A recipe card tucked into a food gift', 'A family recipe swap at a shower', 'A recipe box set as a gift'],
    coaster: ['Party coasters with a monogram', 'Wedding favours', 'A café or bar giveaway'],
    wavymenu: ['A summer dinner menu', 'A playful brunch menu', 'A bar menu with a retro feel'],
    tag: ['Gift tags with a name and a note', 'Price tags at a market stall', 'Luggage-style tags on favours'],
    nametag: ['Names at a workshop or club night', 'A conference or meetup badge', 'Hello-my-name-is at a party'],
    sticker: ['Seal envelopes and bags', 'Brand your packaging', 'Party favour stickers'],
    stampsticker: ['Faux postage on envelopes', 'Journal and scrapbook decoration', 'A collectible sticker for a mail club'],
    bottlelabel: ['Homemade sauce, oil or cordial', 'Party drinks with your own label', 'A wedding wine or a birthday bottle'],
    archtag: ['A boutique-style gift tag', 'Product tags at a craft fair', 'A tag for a jar or a plant gift'],
    sourdough: ['Wrap a loaf for a neighbour', 'A bake sale bread wrap', 'A housewarming loaf with a note'],
    cookiesleeve: ['One giant cookie as a favour', 'A cookie with a thank-you note', 'Bake sale cookies, ready to sell'],
    jarbonnet: ['Jam and chutney jar covers', 'Pickles and preserves as gifts', 'Wedding favour jars'],
    jarseal: ['A seal that shows the jar is unopened', 'A strip with the jar’s name and date', 'A finishing band for jam gifts'],
    bottlehanger: ['A note on a bottle of wine', 'A pairing card for a gift bottle', 'A thank-you on a host gift'],
    chocwrapper: ['Custom chocolate bars as favours', 'A thank-you bar for a teacher', 'Wedding or party bars with names'],
    pillowbox: ['Favours with sweets or jewellery', 'A tiny gift box for a ring or a charm', 'Cookies or truffles for guests'],
    concertina: ['A recipe that unfolds step by step', 'A menu that stands on the table', 'A how-to for a baking kit'],
    kitchen: ['A note on any homemade gift', 'A card with a jar of jam', 'A label for a cake tin'],
    serving: ['Serving ideas tied to a jar', 'A pairing tip on a bottle', 'A “best with” card on cheese'],
    flavour: ['A guide to a box of truffles', 'A tasting card for a jam trio', 'A tea or spice flight guide'],
    wordgame: ['A puzzle tucked into a food gift', 'A table game for a party', 'A kids’ activity at a bake sale'],
    jarlid: ['Jam, honey and pickle lids', 'Candle tins', 'Spice jar tops'],
    jarlabel: ['Jams, chutneys and pickles', 'Pantry labels', 'Bath salts or candle jars'],
    bagtopper: ['Treat bags at a party', 'Bake sale bags', 'Favour bags for a shower'],
    fudgeband: ['Fudge or brownie boxes', 'A band round a cake box', 'A band round a soap or candle box'],
    ingredients: ['What’s inside a food gift', 'Allergy notes for a bake sale', 'A label on a gift basket'],
    breadlabel: ['Bread and bun bags', 'A bakery bag label at a market', 'Granola or cookie bags'],
    cakeflag: ['Cake toppers for a birthday', 'Food labels on a buffet', 'Cupcake flags for a party'],
    pietopper: ['A topper on a pie box', 'A label on a round cake tin', 'A wreath-style card on a gift box'],
    loafband: ['A band round a loaf cake', 'A band round a banana bread', 'A band on a brownie tray'],
    cupcake: ['Party cupcake wrappers', 'Wedding dessert table', 'A bake sale display'],
    pastrybag: ['Croissants or cookies to go', 'Party favour bags', 'Bake sale bags'],
    jarneck: ['A tag round a jar neck', 'A tag on a bottle of cordial', 'A tag on a candle jar'],
    bottleback: ['Ingredients on the back of a bottle', 'A story or date on a gift bottle', 'A batch number on homemade drinks'],
    honeylabel: ['Honey and bee-themed jars', 'Bath and body jars', 'Party favour jars'],
    spicesachet: ['Spice blends as gifts', 'Seeds or flower petals', 'Tea for one'],
    seedpacket: ['Wedding seed favours', 'A garden club swap', 'Kids’ seed planting packs'],
    butterwrap: ['Homemade butter as a gift', 'Soap bars', 'Fudge blocks'],
    teaenvelope: ['A tea bag with a note', 'A sachet of hot chocolate', 'A sachet of mulling spices'],
    batchlabel: ['Batch dates on preserves', 'Bake sale price labels', 'Freezer labels'],
    cone: ['Sweets at a party', 'Popcorn at a movie night', 'Confetti cones at a wedding'],
    sweetwrapper: ['Wrapped caramels and toffees', 'Favour sweets', 'Christmas cracker sweets'],
    bonbonbox: ['Truffles as a gift', 'Two macarons as a favour', 'Small jewellery or a candle'],
    truffleguide: ['A guide to a box of truffles', 'A tasting menu card', 'A chocolate advent guide'],
    barksleeve: ['Chocolate bark gifts', 'Brittle or toffee pieces', 'Granola or cookies'],
    biscuitsleeve: ['A sleeve round a biscuit box', 'A sleeve round a soap box', 'A gift box sleeve for a shop'],
    matchbox: ['A tiny gift in a drawer', 'Wedding favours with mints', 'A secret note or a ring'],
    matchtray: ['A drawer for the matchbox', 'A tray for tiny treats', 'A dish for rings or beads'],
    favourbox: ['Wedding favours', 'Party treats', 'Tiny gifts for a mail club'],
    familyrecipe: ['A family recipe to pass on', 'A recipe swap at a shower', 'A memory card at a celebration'],
    pairing: ['Cheese and wine pairing card', 'A tea pairing for a cake', 'A gift basket guide'],
    bakeathome: ['Instructions with a cookie dough gift', 'A bread mix kit card', 'A pizza night kit card'],
    storage: ['Keep-it-fresh notes with food gifts', 'Care cards for candles and soaps', 'Plant care notes'],
    tearoff: ['A recipe with a tear-off shopping list', 'A menu with a tear-off order slip', 'A note with a tear-off reply'],
    returnjar: ['Ask for the jar back, kindly', 'A note for a refill subscription', 'A swap card for a jar club'],
    giftanother: ['A note that invites a re-gift', 'A pass-it-on card for a mail club', 'A card for a gift chain'],
    letter: ['A long letter to a pen pal', 'A holiday letter to family', 'A letter to your future self'],
    notepad: ['A shopping list pad', 'A desk pad for to-dos', 'A teacher or host gift'],
    scallopnote: ['A cute note pad for the fridge', 'Notes in a lunch box', 'A party favour'],
    bookmark: ['A bookmark for a book you give', 'A reading club keepsake', 'A favour at a book launch'],
    'cal-month': ['A month on the fridge', 'A family schedule', 'A school year planner'],
    'cal-month-letter': ['A month on the fridge', 'A family schedule', 'A school year planner'],
    'cal-a5': ['A desk calendar', 'A month gift in a frame', 'A planner insert'],
    'cal-year': ['A year at a glance on the wall', 'A holiday planner', 'A goals year map'],
    'cal-perpetual': ['Birthdays that never go out of date', 'Anniversaries for a family', 'A gift for a new home'],
    'planner-week': ['A weekly plan on the desk', 'A family rota', 'A study timetable'],
    'planner-habit': ['A habit tracker for a month', 'A reading or water tracker', 'A practice log'],
    'planner-meal': ['A week of meals', 'A shopping list planner', 'A batch-cook plan'],
    newsletter: ['A family year in review', 'A club newsletter', 'A neighbourhood note'],
    programme: ['A wedding or concert programme', 'A memorial order of service', 'A school play programme'],
    trifold: ['A folded guide to a weekend', 'A how-to for a kit', 'A menu or price list'],
    envelope: ['Envelopes for your cards', 'Gift card envelopes', 'Wedding suite envelopes'],
    minienvelope: ['Tiny notes and tags', 'Gift cards and keys', 'Seeds or confetti'],
    liner: ['Line a C6 envelope', 'A tiny wrapping sheet', 'A backing for a framed card'],
    ribbon: ['Printed ribbon for gifts', 'A band round a stack of cards', 'A name ribbon on a bouquet'],
    wrapping: ['Wrap a small gift', 'Line a drawer or a box', 'Cover a book'],
    bizcard: ['Your business card', 'A card at a market stall', 'A thank-you insert in orders'],
    stampbiz: ['A business card with a stamp edge', 'A loyalty card', 'A card for a creative studio'],
    letterhead: ['Letters to clients', 'Invoices and quotes', 'A thank-you letter'],
    compliment: ['A note in an order', 'A slip with a sample', 'A thank-you note to a supplier'],
    email: ['A newsletter email', 'An announcement', 'A digital thank-you'],
    evite: ['A digital invitation', 'A save-the-date by message', 'A story post for an event'],
    artprint: ['A print for a gallery wall', 'A gift print', 'A shop print for a market'],
    bellyband: ['A band round a stack of invitations', 'A band round notepads', 'A band round a gift set'],
    welcomesign: ['A wedding welcome sign', 'A party welcome on an easel', 'A shop window sign'],
    seatingchart: ['A wedding seating chart', 'A dinner seating plan', 'A workshop group chart'],
    orderofday: ['A wedding day timeline', 'A party schedule', 'A conference agenda'],
    visionboard: ['A yearly vision board', 'A goal board for a team', 'A mood board for a project'],
    wordcard: ['A word of the year', 'Affirmation cards', 'Label words for a board'],
    goalcard: ['A goal card for the desk', 'A monthly intention', 'A gift for a friend'],
    print8x10: ['An 8 × 10 print for a frame', 'A gift print', 'A shop print'],
    printa4: ['An A4 print for a frame', 'A gallery wall print', 'A poster for a room'],
    roundprint: ['A round print for a frame', 'A circular sign', 'A wall plate print'],
    heartcard: ['A Valentine’s card', 'A love note', 'A wedding thank-you'],
    ornamentcard: ['A tree ornament card', 'A gift tag on a parcel', 'A keepsake with the year'],
  };
  const FTIP = {
    jjpage: 'Tear the deckled edge against a ruler for a natural rough edge.', ephticket: 'Rub the edges lightly with brown ink for an old-ticket look.',
    corrcard: 'A correspondence card is written on one side only: keep the back plain or add a small monogram.', deckledcard: 'Deckle edges tear best on cotton paper. Tear towards you, slowly.',
    accordion: 'Hide a photo in the last panel for a reveal.', postcard: 'Keep the right half of the back clear for the address and stamp.',
    butterfly: 'Bend the wings up slightly so the butterfly lifts off the table.', tiered: 'Score the arches very lightly so they stand without bowing.',
    invite: 'Send invites six to eight weeks ahead for a wedding, three for a party.', rsvp: 'Pre-stamp and address the reply envelope: more replies come back.',
    placecard: 'Print a spare sheet for the guests who change their minds.', recipe: 'A slightly heavier card survives the kitchen.',
    coaster: 'Seal both sides so the coaster doesn’t warp.', tag: 'A loop of seam binding looks finished; a knot looks homemade. Both are lovely.',
    stampsticker: 'A perforating cutter gives the real stamp edge.',
    jarseal: 'Wait for the jar to cool before sealing.', pillowbox: 'Score curves slowly with the tool upright.',
   
    cupcake: 'Keep the paper case on inside the wrapper.',
matchbox: 'Make the drawer a hair smaller than the sleeve so it slides.',
    favourbox: 'Line the holes up before you thread the ribbon.',
    bookmark: 'Round the corners so it slides into books.',
    'cal-perpetual': 'Laminate it and use a dry-erase pen for years of use.', programme: 'Fold the cover around the inside pages and staple at the spine.',
    trifold: 'The inside flap should be 2 mm narrower so it tucks in.', envelope: 'Address it before you fill it.',
    wrapping: 'Measure once around the box plus 5 cm overlap.',
    welcomesign: 'Have a print shop mount it on foam board for an easel.', seatingchart: 'Sort names alphabetically, then show the table.',
    visionboard: 'Leave space to add pictures through the year.', heartcard: 'Cut the dip at the top of the heart first.',
    ornamentcard: 'Write the year on the back so it becomes a keepsake.',
  };
  const UNIVERSAL = ['Print one test on plain paper first and hold it up to the light: both sides should line up.', 'Let inkjet prints dry for ten minutes before you cut or fold.'];
  const UNIVERSAL_ONE = ['Print one test on plain paper first and hold it against the real thing (the jar, the box, the frame) to check the size.', 'Let inkjet prints dry for ten minutes before you cut or peel.'];

  /* ---------- the flat-lay mockup on the "Present it" page ---------- */
  const LAY_BG = { mail: ['#F4DDD0', '#EBC8B5'], suite: ['#E7E1F3', '#D5CBEB'], table: ['#F6E6CF', '#E8C9A0'], gift: ['#E6EDD8', '#C9D6B0'], wall: ['#F7EAD7', '#E6D2B5'], desk: ['#E5ECF7', '#CAD6EE'], phone: ['#FAE7DE', '#F1CEC0'] };
  const W = 600, H = 420;
  function rr(x, a, b, w, h, r, fill) { x.beginPath(); x.roundRect ? x.roundRect(a, b, w, h, r) : x.rect(a, b, w, h); x.fillStyle = fill; x.fill(); }
  function shadow(x, on) { x.shadowColor = on ? 'rgba(60,35,10,.24)' : 'transparent'; x.shadowBlur = on ? 16 : 0; x.shadowOffsetY = on ? 8 : 0; }
  function place(x, c, cx, cy, maxW, maxH, rot) { const s = Math.min(maxW / c.width, maxH / c.height); x.save(); x.translate(cx, cy); x.rotate(rot); shadow(x, true); x.drawImage(c, -c.width * s / 2, -c.height * s / 2, c.width * s, c.height * s); x.restore(); }
  function art(x, key, cx, cy, w, rot = 0) { const a = typeof ART !== 'undefined' && (typeof artNow === 'function' ? artNow(key) : ART[key]); if (!a?.canvas) return; x.save(); x.translate(cx, cy); x.rotate(rot); x.drawImage(a.canvas, -w / 2, -w / a.aspect / 2, w, w / a.aspect); x.restore(); }
  function flatLay(f, design, lay) {
    const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
    const [a, b] = LAY_BG[lay] || LAY_BG.desk;
    const g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, a); g.addColorStop(1, b); x.fillStyle = g; x.fillRect(0, 0, W, H);
    const out = thumbnail(f, design, 'outside', 300, false);
    const two = !f.oneSided && !f.digital && !design.cal;
    const ins = two ? thumbnail(f, design, 'inside', 300, false) : null;
    if (lay === 'phone') {
      x.save(); shadow(x, true); rr(x, 220, 30, 170, 350, 28, '#1D2550'); x.restore(); rr(x, 230, 52, 150, 306, 10, '#fff');
      x.save(); x.beginPath(); x.rect(230, 52, 150, 306); x.clip(); const s = Math.max(150 / out.width, 306 / out.height); x.drawImage(out, 305 - out.width * s / 2, 205 - out.height * s / 2, out.width * s, out.height * s); x.restore();
      rr(x, 282, 40, 46, 6, 3, '#3A4473'); art(x, 'q-teacup', 500, 320, 120); art(x, 'q-daisy', 96, 110, 100, -0.3);
      return c;
    }
    if (lay === 'mail' || lay === 'suite') {
      // an envelope behind, flap open, with a stamp
      x.save(); x.translate(200, 230); x.rotate(-0.08); shadow(x, true); rr(x, -150, -95, 300, 200, 6, '#FFF8EC'); x.restore();
      x.save(); x.translate(200, 230); x.rotate(-0.08); x.strokeStyle = '#E2CFAE'; x.lineWidth = 3; x.beginPath(); x.moveTo(-150, -95); x.lineTo(0, 10); x.lineTo(150, -95); x.stroke(); rr(x, 92, -84, 46, 54, 3, K.coral); rr(x, 97, -79, 36, 44, 2, '#FFE8D9'); x.restore();
      if (ins) place(x, ins, 400, 210, 220, 250, 0.1);
      place(x, out, ins ? 330 : 360, 230, 240, 270, -0.03);
      art(x, 'q-tulips', 530, 340, 110, 0.2);
    } else if (lay === 'table') {
      x.save(); shadow(x, true); x.beginPath(); x.arc(300, 230, 170, 0, 7); x.fillStyle = '#FFFCF6'; x.fill(); x.restore();
      x.beginPath(); x.arc(300, 230, 130, 0, 7); x.strokeStyle = K.cobalt; x.lineWidth = 5; x.stroke();
      rr(x, 54, 90, 14, 260, 7, K.butter); rr(x, 532, 90, 14, 260, 7, K.butter);
      place(x, out, 300, 228, 230, 230, -0.04); if (ins) place(x, ins, 470, 90, 120, 120, 0.15);
    } else if (lay === 'gift') {
      x.save(); shadow(x, true); rr(x, 90, 90, 280, 250, 8, K.kraft); x.restore();
      x.fillStyle = K.coral; x.fillRect(206, 90, 22, 250); x.fillRect(90, 190, 280, 22); art(x, 'q-bigbow', 217, 160, 150);
      place(x, out, 420, 250, 200, 240, 0.12); if (ins) place(x, ins, 490, 120, 120, 140, -0.1);
    } else if (lay === 'wall') {
      const s = Math.min(240 / out.width, 280 / out.height), w = out.width * s, h = out.height * s;
      x.save(); shadow(x, true); rr(x, 300 - w / 2 - 18, 196 - h / 2 - 18, w + 36, h + 36, 3, '#C9A46B'); x.restore();
      rr(x, 300 - w / 2 - 8, 196 - h / 2 - 8, w + 16, h + 16, 0, '#FFFCF6'); x.drawImage(out, 300 - w / 2, 196 - h / 2, w, h);
      art(x, 'q-tulips', 512, 330, 120); art(x, 'q-cat', 90, 348, 100);
    } else {
      x.save(); x.translate(470, 230); x.rotate(0.35); rr(x, -7, -120, 14, 230, 7, K.gold); rr(x, -7, 96, 14, 22, 7, K.coral); x.restore();
      if (ins) place(x, ins, 360, 200, 220, 250, 0.08);
      place(x, out, ins ? 270 : 300, 220, 240, 280, -0.05); art(x, 'q-teacup', 520, 80, 120);
    }
    return c;
  }

  /* ---------- the booklet itself ---------- */
  const esc = s => String(s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  let pages = [], at = 0, root = null, track = null, sig = '';
  // Rendered mockups: the 3D stage photographs the piece as it really folds, on a surface with a few props
  // that suit how it is given. Falls back to the drawn picture when there is no WebGL or the piece is digital.
  const STYLE = {
    mail: { scene: 'linen', extras: [['envelope', 'left'], ['lemons', 'right']] },
    suite: { scene: 'evening', extras: [['candle', 'back'], ['envelope', 'left'], ['glass', 'right']] },
    table: { scene: 'oak', extras: [['vase', 'back'], ['glass', 'right']] },
    gift: { scene: 'oak', extras: [['lemons', 'right'], ['pencil', 'front']] },
    wall: { scene: 'oak', extras: [['vase', 'back'], ['pencil', 'front']] },
    desk: { scene: 'oak', extras: [['pencil', 'front'], ['vase', 'back']] },
  };
  const FOLDS = ['card', 'gatefold', 'accordion', 'programme'];
  function shots(f) {
    const lay = f.cat === 'invites' ? 'suite' : ((BUILDS[build(f)] || {}).lay || 'desk');
    const st = STYLE[lay] || STYLE.desk;
    const upright = f.pose === 'stand' || f.pose === 'tent';
    const gift = f.kind === 'gift', flat = !f.hinges?.length; // a flat piece lies with its front up; only folded ones open
    const pitch = upright ? 0.36 : 0.62;
    const extras = st.extras.filter(([n]) => !(n === 'envelope' && (f.kind === 'envelope' || build(f) === 'liner')));
    return {
      scene: { scene: lay === 'suite' ? 'evening' : (gift || lay === 'table' ? 'oak' : 'linen'), withProps: false, t: gift || flat ? 0 : FOLDS.includes(f.kind) ? 0.35 : 1, pitch, yaw: 0.45, fill: 0.84 },
      lay: { scene: st.scene, withProps: false, extras, around: 0.42, t: gift || flat ? 0 : f.kind === 'accordion' ? 0.75 : 1, pitch: Math.min(0.72, pitch + 0.1), yaw: 0.5, fill: 0.9, light: 0.8 },
    };
  }
  // a gentle photo grade: a touch more contrast and warmth, and a soft vignette
  function grade(src) {
    const c = document.createElement('canvas'); c.width = src.width; c.height = src.height;
    const x = c.getContext('2d');
    x.filter = 'contrast(1.08) saturate(1.12)'; x.drawImage(src, 0, 0); x.filter = 'none';
    const g = x.createRadialGradient(c.width / 2, c.height * 0.48, c.height * 0.35, c.width / 2, c.height / 2, c.width * 0.72);
    g.addColorStop(0, 'rgba(40,25,10,0)'); g.addColorStop(1, 'rgba(40,25,10,0.3)');
    x.fillStyle = g; x.fillRect(0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', 0.86);
  }
  let shooting = Promise.resolve();
  function photos(f, key) {
    if (f.digital || typeof Stage === 'undefined' || !Stage.photo || !Stage.ready) return;
    const plan = shots(f);
    shooting = shooting.then(async () => {
      for (const which of ['scene', 'lay']) {
        if (sig !== key || !track) return;
        const img = track.querySelector(`[data-mock="${which}"]`); if (!img) continue;
        const o = plan[which];
        let cv = null;
        try { cv = await Stage.photo({ w: which === 'scene' ? 880 : 900, h: which === 'scene' ? 660 : 630, ...o }); } catch (e) { console.warn('booklet photo', e); }
        if (!cv || sig !== key) continue;
        img.classList.add('bk-swap');
        img.src = grade(cv);
        img.alt = img.alt.replace('Drawn', 'Rendered');
        const cap = img.closest('figure')?.querySelector('.bk-how'); if (cap) cap.textContent = cap.dataset.rendered;
        await new Promise(r => setTimeout(r, 40));
      }
    }).catch(() => {});
  }

  const CHAPTERS = ['Cover', 'Ways to use it', 'Make it', 'Present it', 'Tips & tricks', 'On screen'];

  function pairsWith(f) {
    const same = FORMATS.filter(o => o.cat === f.cat && o.id !== f.id && !o.digital).map(o => o.name);
    return same.slice(0, 4);
  }
  function stepsFor(f, gsm) { if (f.digital) return DIGITAL_STEPS; try { return guideSteps(f, gsm); } catch (e) { return []; } }

  function pageHTML(i, f, pc) {
    const b = build(f), B = BUILDS[b] || BUILDS.flat, gsm = pc.gsm || f.paper?.rec, cat = (CATEGORIES.find(c => c.id === f.cat) || {}).name || '';
    const head = (n, title, kicker) => `<header class="bk-ph"><span class="bk-kick">${esc(kicker)}</span><h3>${esc(title)}</h3></header>`;
    const foot = n => `<footer class="bk-folio"><span>${esc(f.name)}</span><span>${n}</span></footer>`;
    if (i === 0) return `<section class="bk-page bk-cover" aria-label="Cover">
        <span class="bk-kick">A Letterstage booklet</span><h3>${esc(f.name)}</h3><p class="bk-size">${esc(f.size)}${cat ? ' · ' + esc(cat) : ''}</p>
        <figure class="bk-mock"><img alt="Drawn mockup of your ${esc(f.name.toLowerCase())} in use" data-mock="scene"><figcaption><span class="bk-demo">Demo mockup</span><span class="bk-how" data-rendered="Rendered from your design, folded and lit">Drawn with your design on it</span></figcaption></figure>
        <ol class="bk-toc">${CHAPTERS.slice(1).map((c, k) => `<li><button type="button" data-go="${k + 1}">${esc(c)}<span>${k + 2}</span></button></li>`).join('')}</ol>
        ${foot(1)}</section>`;
    if (i === 1) {
      const ideas = IDEAS[f.id] || ['A thank-you note', 'A gift for someone you love', 'A keepsake to frame'];
      const pairs = pairsWith(f);
      return `<section class="bk-page" aria-label="Ways to use it">${head(2, `Ways to use a ${f.name.toLowerCase()}`, 'Chapter one')}
        <ol class="bk-ideas">${ideas.map(t => `<li>${esc(t)}</li>`).join('')}</ol>
        ${pairs.length ? `<div class="bk-box"><b>Pairs well with</b><p class="bk-chips">${pairs.map(n => `<span>${esc(n)}</span>`).join('')}</p></div>` : ''}
        <div class="bk-box soft"><b>Make it a set</b><p>Use the same look on two or three pieces: the studio keeps colours and fonts matched across a project.</p></div>
        ${foot(2)}</section>`;
    }
    if (i === 2) {
      const steps = stepsFor(f, gsm), tools = [...(f.digital ? [] : TOOLS.base), ...(TOOLS[b] || [])];
      const paper = f.digital ? '' : `<div class="bk-paper"><span><small>Paper</small><b>${gsm} gsm</b></span><span><small>Works on</small><b>${f.paper.min}–${f.paper.max} gsm</b></span><span><small>Finish</small><b>${f.sticker ? 'Matte sticker' : gsm < 170 ? 'Matte text' : 'Matte card'}</b></span></div>`;
      return `<section class="bk-page" aria-label="Make it">${head(3, 'Make it', 'Chapter two')}${paper}
        ${tools.length ? `<p class="bk-tools"><b>You’ll need</b> ${tools.map(esc).join(' · ')}</p>` : ''}
        <ol class="bk-steps">${steps.map((s, k) => `<li><span class="bk-dg">${DIAG[f.digital ? 'send' : diagFor(s)]}</span><p><b>${k + 1}</b>${esc(s)}</p></li>`).join('')}</ol>
        ${foot(3)}</section>`;
    }
    if (i === 3) return `<section class="bk-page" aria-label="Present it">${head(4, 'Present it', 'Chapter three')}
        <figure class="bk-mock flat"><img alt="Drawn flat-lay mockup of your ${esc(f.name.toLowerCase())}" data-mock="lay"><figcaption><span class="bk-demo">Demo mockup</span><span class="bk-how" data-rendered="Rendered from your design, set out the way it could be given">Your design, laid out the way it could be given</span></figcaption></figure>
        <ul class="bk-present">${B.present.map(t => `<li>${esc(t)}</li>`).join('')}</ul>${foot(4)}</section>`;
    if (i === 4) {
      const tips = [...B.tips, ...(FTIP[f.id] ? [FTIP[f.id]] : []), ...(f.digital ? [] : f.oneSided ? UNIVERSAL_ONE : UNIVERSAL)];
      return `<section class="bk-page" aria-label="Tips and tricks">${head(5, 'Tips & tricks', 'Chapter four')}
        <ul class="bk-tips">${tips.map((t, k) => `<li${k === B.tips.length && FTIP[f.id] ? ' class="mine"' : ''}>${esc(t)}</li>`).join('')}</ul>${foot(5)}</section>`;
    }
    return `<section class="bk-page" aria-label="On screen">${head(6, 'On screen', 'Reading the canvas')}
        <ul class="legend-list"><li><i class="lg cut"></i>Cut line — the paper's edge</li><li><i class="lg fold"></i>Fold — scored and folded</li><li><i class="lg safe"></i>Safe area — keep words inside</li><li><i class="lg bleed"></i>Faded edge — bleed, trimmed off</li></ul>
        <b class="pop-sub">Shortcuts</b>
        <ul class="keys"><li><kbd>⌘Z</kbd>Undo · <kbd>⇧⌘Z</kbd>Redo</li><li><kbd>⌘D</kbd>Duplicate · <kbd>Delete</kbd>Remove</li><li><kbd>Arrows</kbd>Nudge 0.5 mm (⇧ for 5 mm)</li><li>Double-click words to type · drag empty space to move around</li><li><kbd>⌘ scroll</kbd>or pinch to zoom · <kbd>⌘0</kbd>Fit</li></ul>
        ${foot(6)}</section>`;
  }

  function go(n, focus) {
    at = Math.max(0, Math.min(pages.length - 1, n));
    track.style.transform = `translateX(${-at * 100}%)`;
    pages.forEach((p, k) => { p.setAttribute('aria-hidden', k !== at); p.inert = k !== at; });
    root.querySelector('.bk-prev').disabled = at === 0; root.querySelector('.bk-next').disabled = at === pages.length - 1;
    root.querySelector('.bk-count').textContent = `${at + 1} / ${pages.length}`;
    root.querySelectorAll('.bk-dots i').forEach((d, k) => d.classList.toggle('on', k === at));
    pages[at].scrollTop = 0;
    if (focus) pages[at].querySelector('h3')?.focus?.();
  }

  // Fill the booklet for the piece being edited. Called each time it opens.
  function render(rootEl) {
    root = rootEl; const pc = App.piece; if (!pc) return; const f = pieceFormat(pc);
    track = root.querySelector('.bk-track');
    root.querySelector('.bk-title').textContent = `Booklet · ${f.name}`;
    const key = pc.id + '|' + f.id + '|' + JSON.stringify(pc.design).length;
    if (key !== sig) {
      sig = key;
      track.innerHTML = CHAPTERS.map((_, i) => pageHTML(i, f, pc)).join('');
      pages = [...track.children];
      root.querySelector('.bk-dots').innerHTML = pages.map(() => '<i></i>').join('');
      track.querySelectorAll('[data-go]').forEach(btn => btn.onclick = () => go(+btn.dataset.go, true));
      pages.forEach(p => p.querySelector('h3')?.setAttribute('tabindex', '-1'));
      // mockups are drawn after the booklet shows, so opening it never waits on them: a quick drawn picture
      // first, then a rendered photo of the real folded piece on a styled surface fades in over it
      requestAnimationFrame(() => {
        let flat = null;
        try {
          flat = thumbnail(f, pc.design, 'outside', 320);
          const sc = track.querySelector('[data-mock="scene"]'); if (sc) sc.src = Scenes.picture(f.id, flat);
          const lay = (BUILDS[build(f)] || {}).lay || 'desk';
          const lv = track.querySelector('[data-mock="lay"]'); if (lv) lv.src = flatLay(f, pc.design, f.cat === 'invites' ? 'suite' : lay).toDataURL('image/webp', 0.86);
        } catch (e) { console.warn('booklet mockup', e); }
        photos(f, key);
      });
      at = 0;
    }
    go(at);
  }

  function wire(rootEl) {
    root = rootEl;
    root.querySelector('.bk-prev').onclick = () => go(at - 1);
    root.querySelector('.bk-next').onclick = () => go(at + 1);
    root.addEventListener('keydown', e => { if (e.key === 'ArrowRight' && !/INPUT/.test(e.target.tagName)) { go(at + 1); e.stopPropagation(); } if (e.key === 'ArrowLeft' && !/INPUT/.test(e.target.tagName)) { go(at - 1); e.stopPropagation(); } });
    // swipe between pages on touch screens
    let sx = null, sy = 0;
    const view = root.querySelector('.bk-view');
    view.addEventListener('touchstart', e => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
    view.addEventListener('touchend', e => { if (sx == null) return; const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy; sx = null; if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4) go(at + (dx < 0 ? 1 : -1)); }, { passive: true });
  }
  return { render, wire, build, go, IDEAS };
})();
