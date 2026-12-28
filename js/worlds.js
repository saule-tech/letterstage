/* Letterstage Studio: theme worlds. A world is a theme with its own composition: where the words sit, how big
   the picture is and what the ground does, not only a different picture in the same place.
   A world is an ordinary STYLES entry plus compose(k): it draws with k and returns the space left for the words,
   as fractions of the panel. Words keep their slots, so switching themes still carries over what people typed. */
(() => {
  const K = { cobalt: '#2443A8', sky: '#A9BCEB', coral: '#E2543A', pink: '#F4A6A0', blush: '#FAD3C8', gold: '#EFA52F', butter: '#F9DC8B', olive: '#59612B', leaf: '#8C9A3C', brown: '#6B3A1E', cream: '#FFF6E4', plum: '#6B2B4B', mint: '#B9DCC8', pine: '#2C4636', lilac: '#C9B6EC' };
  const W = {
    'w-leopard': { name: 'Leopard at large', bg: K.pink, inBg: K.cream, ink: K.plum, inInk: K.plum, art: 'q-leopard', small: 'q-matisse', accent: K.coral, title: 'display',
      story: ['q-leopard', 'q-matisse', 'q-burst', 'q-moon'],
      compose(k) {
        if (k.wide) { k.box(0.5, 0.94, 1.1, 0.2, K.coral); k.pic('q-leopard', 0.72, 0.58, { h: 0.78, mw: 0.64 }); return { x: 0.06, y: 0.08, w: 0.36, h: 0.72, align: 'left' }; }
        const g = k.dense ? 0.12 : 0.17; k.box(0.5, 1 - g / 2 + 0.02, 1.1, g + 0.04, K.coral);
        k.pic('q-matisse', 0.9, 1 - g - 0.2, { w: 0.4, rot: 14 }); k.pic('q-leopard', 0.62, 1 - g - (k.dense ? 0.055 : 0.1), { w: k.dense ? 0.86 : 1.16 });
        return { x: 0.09, y: 0.07, w: 0.82, h: k.dense ? 0.68 : 0.5, align: 'left', boost: 1.25 };
      } },
    'w-fox': { name: 'Moonlit fox', bg: K.pine, inBg: '#F3E9D2', ink: K.cream, inInk: K.pine, art: 'q-fox', small: 'q-mushroom', accent: K.gold, title: 'fraunces',
      story: ['q-fox', 'q-moon', 'q-mushroom', 'q-hare'],
      compose(k) {
        if (k.wide) { k.pic('q-moon', 0.9, 0.22, { h: 0.34 }); k.pic('q-fox', 0.24, 0.66, { h: 0.62 }); return { x: 0.45, y: 0.2, w: 0.42, h: 0.66 }; }
        k.pic('q-moon', 0.8, k.dense ? 0.09 : 0.14, { w: k.dense ? 0.2 : 0.34 }); k.pic('q-mushroom', 0.14, k.dense ? 0.93 : 0.88, { w: 0.4 }); k.pic('q-fox', 0.66, k.dense ? 0.91 : 0.85, { w: k.dense ? 0.56 : 0.74 });
        return { x: 0.09, y: k.dense ? 0.07 : 0.14, w: k.dense ? 0.78 : 0.54, h: k.dense ? 0.72 : 0.54, align: 'left', boost: 1.15 };
      } },
    'w-parade': { name: 'Animal parade', bg: K.sky, inBg: K.cream, ink: K.cobalt, inInk: K.cobalt, art: 'q-bear', small: 'q-partyhat', accent: K.coral, title: 'marker', hand: 'marker', greet: 'hip hip hooray',
      story: ['q-bear', 'q-goose', 'q-tiger', 'q-cake'],
      compose(k) {
        if (k.wide) { k.pic('q-checkband', 0.25, 0.97, { w: 0.5 }); k.pic('q-checkband', 0.75, 0.97, { w: 0.52 }); k.pic('q-goose', 0.14, 0.56, { h: 0.66, mw: 0.27 }); k.pic('q-bear', 0.86, 0.56, { h: 0.66, mw: 0.27 }); return { x: 0.29, y: 0.14, w: 0.42, h: 0.62 }; }
        k.pic('q-checkband', 0.25, 0.975, { w: 0.52 }); k.pic('q-checkband', 0.75, 0.975, { w: 0.52 });
        const s = k.dense ? 0.3 : 0.36, y = k.floor(0.92); k.stand('q-goose', 0.16, y, s); k.stand('q-tiger', 0.5, y, s); k.stand('q-bear', 0.84, y, s);
        if (!k.dense) { k.pic('q-partyhat', 0.49, y - 0.5 * s * k.ar * 2.36, { w: 0.12, rot: -8 }); k.pic('q-burst', 0.1, 0.08, { w: 0.2 }); k.pic('q-daisy', 0.92, 0.1, { w: 0.2 }); }
        return { x: 0.12, y: k.dense ? 0.06 : 0.1, w: 0.76, h: k.dense ? 0.68 : 0.46, boost: 1.2 };
      } },
    'w-easter': { name: 'Easter egg hunt', bg: K.cream, inBg: K.sky, inPattern: 'dots', ink: K.cobalt, inInk: K.cobalt, art: 'q-bunny', small: 'q-egg', accent: K.coral, title: 'fraunces', hand: 'grapenuts', greet: 'happy easter',
      words: 'easter egg eggs egg hunt bunny bunnies rabbit rabbits hare bunny rabbit chick chicks spring daffodil daffodils basket april hop hunt pastel',
      sample: [['in honour of June’s fortieth', 'for an egg hunt in the garden'], ['A garden supper for\nJune’s fortieth', 'An egg hunt in\nthe garden'], ['June’s fortieth', 'the egg hunt'], ['Saturday 14 June', 'Sunday 28 March'], ['SATURDAY 14 JUNE', 'SUNDAY 28 MARCH'], ['7 PM', '10 AM'], ['Rosemary focaccia', 'Easter treats'], ['baked this morning', 'left by the bunny'], ['Warm for 5 minutes at 180°C.', 'Found in the garden.'], ['Best eaten today.', 'Share them nicely.']],
      story: ['q-bunny', 'q-eggbasket', 'q-chick', 'q-daffodils'],
      compose(k) {
        if (k.wide) { k.box(0.5, 0.96, 1.1, 0.12, K.mint); k.pic('q-eggbasket', 0.6, 0.74, { h: 0.4 }); k.pic('q-bunny', 0.85, 0.55, { h: 0.82, mw: 0.26 }); k.pic('q-egg', 0.42, 0.14, { h: 0.18, rot: 14 }); return { x: 0.07, y: 0.16, w: 0.4, h: 0.68, align: 'left' }; }
        if (k.dense) { k.pic('q-egg', 0.88, 0.09, { w: 0.14, rot: 14 }); k.pic('q-bunny', 0.8, 0.86, { w: 0.3 }); return { x: 0.1, y: 0.07, w: 0.66, h: 0.74, align: 'left' }; }
        k.box(0.5, 0.97, 1.1, 0.1, K.mint);
        k.pic('q-egg', 0.12, 0.08, { w: 0.13, rot: -16 }); k.pic('q-egg', 0.9, 0.1, { w: 0.1, rot: 18 });
        k.pic('q-daffodils', 0.18, 0.82, { w: 0.34 }); k.pic('q-chick', 0.88, 0.89, { w: 0.2 }); k.stand('q-bunny', 0.58, 0.95, 0.42);
        return { x: 0.1, y: 0.16, w: 0.8, h: 0.42, boost: 1.2 };
      } },
    // Thank-you notes (Dec 2026): a bluebird brings the letter, the present it was for sits beside it
    'w-thanks': { name: 'Thank you kindly', bg: K.mint, inBg: K.cream, inPattern: 'dots', ink: K.cobalt, inInk: K.cobalt, art: 'q-lovebird', small: 'q-giftbox', accent: K.coral, title: 'fraunces', hand: 'grapenuts', greet: 'thank you',
      words: 'thank you thanks thank-you thankyou grateful gratitude gift gifts present presents note notes kind kindly appreciate appreciation boxing day kids children letter',
      vary: { kidsthanks: { bg: K.cream }, thanksnote: { bg: K.cream } },
      sample: [['For a wonderful evening,\nand the kind of company\nthat makes it special.', 'For the lovely present,\nand for thinking of me.\nIt made my whole week.'], ['Wish you\nwere here.\n\nThe lemons\nare ripe!', 'Thank you\nso much for\nthe lovely\npresent!'], ['WITH LOVE', 'THANK YOU']],
      story: ['q-lovebird', 'q-giftbox', 'q-postbox', 'q-crayons'],
      compose(k) {
        if (k.wide) { k.pic('q-giftbox', 0.9, 0.2, { h: 0.28 }); k.pic('q-lovebird', 0.7, 0.64, { h: 0.6, mw: 0.48 }); return { x: 0.07, y: 0.14, w: 0.42, h: 0.68, align: 'left' }; }
        if (k.dense) { k.pic('q-giftbox', 0.88, 0.1, { w: 0.16 }); k.pic('q-lovebird', 0.76, 0.88, { w: 0.42 }); return { x: 0.1, y: 0.07, w: 0.66, h: 0.72, align: 'left' }; }
        k.box(0.5, 0.97, 1.1, 0.1, K.blush);
        k.pic('q-giftbox', 0.2, 0.83, { w: 0.3, rot: -4 }); k.pic('q-lovebird', 0.66, 0.78, { w: 0.62 });
        return { x: 0.1, y: 0.1, w: 0.8, h: 0.46, boost: 1.2 };
      } },
    // New Year's Eve (Dec 2026): butter and cobalt with a ticket edge, to sit beside the New Year's ticket place cards
    'w-nye': { name: 'Midnight toast', bg: K.butter, inBg: K.cream, inPattern: 'confetti', ink: K.cobalt, inInk: K.cobalt, art: 'q-coupes', small: 'q-clock', accent: K.coral, title: 'fraunces', hand: 'grapenuts', greet: 'happy new year', edge: 'ticket', vary: { wishslip: { inPattern: 'none' } },
      words: 'new year new years new year’s eve nye midnight countdown toast cheers champagne party hogmanay december resolutions wishes celebrate',
      sample: [['in honour of June’s fortieth', 'to see in the new year'], ['You’re\ninvited', 'New Year’s\nEve'], ['SATURDAY 14 JUNE · 7 PM', '31 DECEMBER · 8 PM'], ['Kindly reply\nby 1 June', 'Kindly reply\nby 27 December'],
        ['Rosemary focaccia', 'Midnight treats'], ['baked this morning', 'for the countdown'], ['Warm for 5 minutes at 180°C.', 'Save one for midnight.'], ['Best eaten today.', 'Happy New Year!']],
      story: ['q-coupes', 'q-clock', 'q-confetti', 'q-moon'],
      compose(k) {
        if (k.wide) { k.pic('q-confetti', 0.86, 0.16, { h: 0.26, rot: 10 }); k.pic('q-coupes', 0.74, 0.64, { h: 0.62, mw: 0.4 }); return { x: 0.07, y: 0.14, w: 0.46, h: 0.7, align: 'left' }; }
        if (k.dense) { k.pic('q-clock', 0.87, 0.1, { w: 0.16 }); k.pic('q-coupes', 0.78, 0.87, { w: 0.36 }); return { x: 0.1, y: 0.07, w: 0.64, h: 0.72, align: 'left' }; }
        k.pic('q-confetti', 0.22, 0.1, { w: 0.34, rot: -8 }); k.pic('q-confetti', 0.8, 0.12, { w: 0.28, rot: 14, flip: true });
        k.pic('q-clock', 0.18, 0.84, { w: 0.26, rot: -6 }); k.pic('q-coupes', 0.66, 0.83, { w: 0.5 });
        return { x: 0.1, y: 0.24, w: 0.8, h: 0.38, boost: 1.2 };
      } },
    'w-longdog': { name: 'A very long dog', bg: K.butter, inBg: K.cream, inPattern: 'check', ink: K.brown, inInk: K.brown, art: 'q-dachshund', small: 'q-teacup', accent: K.coral, title: 'youngserif',
      story: ['q-dachshund', 'q-teacup', 'q-sun', 'q-bigbow'],
      compose(k) {
        if (k.wide) { k.box(0.5, 0.95, 1.1, 0.16, K.coral); k.pic('q-dachshund', 0.5, 0.66, { w: Math.min(0.94, 0.94 / k.ar * 1.2) }); return { x: 0.08, y: 0.06, w: 0.84, h: 0.32 }; }
        if (k.dense) { k.box(0.5, 0.17, 1.1, 0.02, K.coral); k.pic('q-dachshund', 0.5, 0.105, { w: 0.94 }); k.box(0.5, 0.985, 1.1, 0.06, K.coral); return { x: 0.1, y: 0.2, w: 0.8, h: 0.73 }; }
        k.box(0.5, 0.97, 1.1, 0.1, K.coral); k.pic('q-dachshund', 0.5, 0.8, { w: 1.02 }); k.pic('q-sun', 0.98, 0.03, { w: 0.46 });
        return { x: 0.09, y: 0.14, w: 0.68, h: 0.5, align: 'left', boost: 1.3 };
      } },
    'w-sardine': { name: 'Sardine supper', bg: K.cream, inBg: K.sky, ink: K.cobalt, inInk: K.cobalt, art: 'q-sardines', small: 'q-candles', accent: K.coral, title: 'youngserif',
      story: ['q-sardines', 'q-teacup', 'q-candles', 'q-strawberry'],
      compose(k) {
        if (k.wide) { for (const y of [0.0, 1.0]) for (const x of [0.17, 0.5, 0.83]) k.pic('q-checkband', x, y, { w: 0.335 }); k.pic('q-sardines', 0.24, 0.5, { h: 0.5, rot: -7 }); return { x: 0.46, y: 0.2, w: 0.47, h: 0.6 }; }
        for (const y of [0.012, 0.988]) for (const x of [0.25, 0.75]) k.pic('q-checkband', x, y, { w: 0.515 });
        k.pic('q-sardines', 0.5, k.dense ? 0.165 : 0.28, { w: k.dense ? 0.56 : 0.78, rot: -5 });
        return { x: 0.1, y: k.dense ? 0.27 : 0.48, w: 0.8, h: k.dense ? 0.65 : 0.42, boost: 1.1 };
      } },
    'w-ribbon': { name: 'Tied with a ribbon', bg: K.olive, inBg: '#F3E3C3', ink: K.cream, inInk: K.olive, art: 'q-bigbow', small: 'q-tulips', accent: K.sky, title: 'vibes',
      story: ['q-bigbow', 'q-tulips', 'q-swan', 'q-checkheart'],
      compose(k) {
        if (k.wide) { k.pic('q-ribbonframe', 0.5, 0.5, { h: 1.02, stretch: 1, rot: 0, w: 0.62, squash: true }); return { x: 0.26, y: 0.38, w: 0.48, h: 0.4 }; }
        k.pic('q-ribbonframe', 0.5, 0.49, { w: 0.94, fill: 0.94 });
        return { x: k.dense ? 0.16 : 0.18, y: k.dense ? 0.26 : 0.28, w: k.dense ? 0.68 : 0.64, h: k.dense ? 0.58 : 0.5, boost: 1.15 };
      } },
    'w-cutouts': { name: 'Paper cut-outs', bg: K.cream, inBg: K.cobalt, ink: K.cobalt, inInk: K.cream, art: 'q-matisse', small: 'q-daisy', accent: K.coral, title: 'italiana',
      story: ['q-flowershape', 'q-matisse', 'q-burst', 'q-swan'],
      compose(k) {
        const leaf = 'q-matisse';
        if (k.wide) { k.box(0.12, 0.25, 0.26, 0.54, K.pink); k.box(0.12, 0.77, 0.26, 0.5, K.cobalt); k.box(0.9, 0.5, 0.22, 1.1, K.gold); k.pic(leaf, 0.12, 0.25, { h: 0.42 }); k.pic('q-daisy', 0.12, 0.76, { h: 0.4, mw: 0.22 }); k.pic('q-flowershape', 0.9, 0.5, { h: 0.42, mw: 0.17 }); return { x: 0.3, y: 0.16, w: 0.45, h: 0.68 }; }
        const t = k.dense ? 0.13 : 0.19;
        [[K.pink, leaf], [K.cobalt, 'q-daisy'], [K.gold, 'q-flowershape']].forEach(([c, a], i) => { k.box((i + 0.5) / 3, t / 2 - 0.01, 0.345, t + 0.02, c); k.pic(a, (i + 0.5) / 3, t / 2, { w: a === leaf ? 0.2 : 0.25, maxh: t * 0.82 }); });
        [[K.coral, 'q-daisy'], [K.butter, 'q-strawberry'], [K.leaf, 'q-hare']].forEach(([c, a], i) => { k.box((i + 0.5) / 3, 1 - t / 2 + 0.01, 0.345, t + 0.02, c); k.pic(a, (i + 0.5) / 3, 1 - t / 2, { w: 0.27, maxh: t * 0.82 }); });
        return { x: 0.1, y: t + 0.03, w: 0.8, h: 1 - 2 * t - 0.06, boost: 1.3 };
      } },
    'w-rocket': { name: 'Rocket post', bg: K.cobalt, inBg: K.sky, ink: K.cream, inInk: K.cobalt, art: 'q-rocket', small: 'q-moon', accent: K.gold, title: 'poppins-medium', hand: 'marker', greet: 'out of this world',
      story: ['q-rocket', 'q-moon', 'q-sun', 'q-balloon'],
      compose(k) {
        k.stars();
        if (k.wide) { k.pic('q-rocket', 0.82, 0.5, { h: 0.92, rot: 24 }); return { x: 0.07, y: 0.16, w: 0.54, h: 0.68, align: 'left' }; }
        if (k.dense) { k.pic('q-rocket', 0.82, 0.12, { w: 0.24, rot: 22 }); k.pic('q-moon', 0.14, 0.93, { w: 0.2 }); return { x: 0.1, y: 0.07, w: 0.72, h: 0.8, align: 'left' }; }
        k.pic('q-rocket', 0.68, 0.3, { h: 0.58, rot: 26 }); k.pic('q-moon', 0.14, 0.13, { w: 0.22 });
        return { x: 0.09, y: 0.58, w: 0.82, h: 0.35, align: 'left', boost: 1.1 };
      } },
    'w-snail': { name: 'Snail mail', bg: K.cream, pattern: 'awning', pc: K.coral, inBg: K.sky, ink: K.cobalt, inInk: K.cobalt, art: 'q-snail', small: 'q-postbox', accent: K.coral, title: 'grapenuts', hand: 'grapenuts',
      story: ['q-snail', 'q-postbox', 'q-mouse', 'q-octopus'],
      compose(k) {
        const m = Math.min(5.5, Math.min(k.r.w, k.r.h) * 0.075); k.box(0.5, 0.5, 1 - 2 * m / k.r.w, 1 - 2 * m / k.r.h, K.cream, m * 0.5);
        if (k.wide) { k.pic('q-snail', 0.74, 0.62, { h: 0.52 }); return { x: 0.1, y: 0.16, w: 0.4, h: 0.68, align: 'left' }; }
        if (k.dense) { k.pic('q-snail', 0.66, 0.885, { w: 0.48 }); return { x: 0.13, y: 0.07, w: 0.74, h: 0.72, align: 'left' }; }
        k.pic('q-postbox', 0.8, 0.2, { w: 0.22 }); k.pic('q-snail', 0.55, 0.8, { w: 0.74 });
        return { x: 0.13, y: 0.11, w: 0.52, h: 0.48, align: 'left', boost: 1.35 };
      } },
    'w-cat': { name: 'Big blue cat', bg: K.coral, inBg: K.blush, inPattern: 'waves', ink: K.cream, inInk: K.cobalt, art: 'q-cat', small: 'q-sardines', accent: K.butter, title: 'didone',
      story: ['q-cat', 'q-sardines', 'q-teacup', 'q-moon'],
      compose(k) {
        if (k.wide) { k.pic('q-cat', 0.2, 0.68, { h: 1.15, mw: 0.5 }); return { x: 0.48, y: 0.16, w: 0.46, h: 0.68, align: 'left' }; }
        if (k.dense) { k.pic('q-cat', 0.74, 0.94, { w: 0.48 }); return { x: 0.1, y: 0.06, w: 0.8, h: 0.71, align: 'left' }; }
        k.pic('q-cat', 0.56, 0.86, { w: 0.92 }); return { x: 0.09, y: 0.07, w: 0.82, h: 0.44, align: 'left', boost: 1.35 };
      } },
    'w-sunrise': { name: 'Good morning, sun', bg: K.lilac, inBg: K.butter, ink: K.plum, inInk: K.plum, art: 'q-sun', small: 'q-cloud', accent: K.coral, title: 'display',
      story: ['q-sun', 'q-cloud', 'q-tulips', 'q-balloon'],
      compose(k) {
        if (k.wide) { k.pic('q-sun', 0.84, 0.72, { h: 1.2, mw: 0.6 }); return { x: 0.07, y: 0.16, w: 0.44, h: 0.68, align: 'left' }; }
        if (k.dense) { k.pic('q-sun', 0.5, 0.985, { w: 0.82 }); return { x: 0.1, y: 0.06, w: 0.8, h: 0.71 }; }
        k.pic('q-cloud', 0.12, 0.1, { w: 0.4 }); k.pic('q-balloon', 0.86, 0.13, { w: 0.22 }); k.pic('q-sun', 0.5, 0.99, { w: 1.16 });
        return { x: 0.12, y: 0.21, w: 0.76, h: 0.33, boost: 1.2 };
      } },
    'w-birthday': { name: 'The birthday edit', bg: K.leaf, inBg: K.blush, inPattern: 'confetti', ink: K.cream, inInk: K.coral, art: 'q-cake', small: 'q-partyhat', accent: K.butter, title: 'didone', greet: 'make a wish',
      story: ['q-cake', 'q-partyhat', 'q-icecream', 'q-bigbow'],
      compose(k) {
        if (k.wide) { k.pic('q-cake', 0.24, 0.53, { h: 0.88 }); return { x: 0.48, y: 0.16, w: 0.46, h: 0.68 }; }
        const h = k.dense ? 0.1 : 0.15; k.box(0.5, 1 - h / 2 + 0.01, 1.1, h + 0.03, K.pink); for (let i = 0; i < 7; i++) k.dot((i + 0.5) / 7, 1 - h, 1 / 14 * 1.04, K.pink);
        k.pic('q-cake', 0.5, 1 - h - (k.dense ? 0.065 : 0.155), { w: k.dense ? 0.4 : 0.72 });
        return { x: 0.1, y: 0.07, w: 0.8, h: k.dense ? 0.69 : 0.35, boost: 1.2 };
      } },
    'w-swan': { name: 'Two swans', bg: K.mint, inBg: K.blush, ink: K.pine, inInk: K.pine, art: 'q-swan', small: 'q-checkheart', accent: K.coral, title: 'vibes',
      story: ['q-swan', 'q-tulips', 'q-checkheart', 'q-ribbonframe'],
      compose(k) {
        if (k.wide) { k.pic('q-swan', 0.8, 0.6, { h: 0.66 }); return { x: 0.08, y: 0.2, w: 0.5, h: 0.6 }; }
        const y = k.dense ? 0.9 : 0.82, w = k.dense ? 0.44 : 0.56; k.pic('q-swan', 0.5 - w * 0.46, y, { w, flip: true }); k.pic('q-swan', 0.5 + w * 0.46, y, { w }); if (!k.dense) k.pic('q-checkheart', 0.5, 0.13, { w: 0.19 });
        return { x: 0.1, y: k.dense ? 0.07 : 0.22, w: 0.8, h: k.dense ? 0.7 : 0.42, boost: 1.2 };
      } },
    'w-merry': { name: 'Merry menagerie', seasonal: true, bg: K.pine, inBg: K.cream, inPattern: 'check', ink: K.cream, inInk: K.pine, art: 'q-bear', small: 'q-bigbow', accent: K.coral, title: 'youngserif', greet: 'merry & bright',
      story: ['q-bear', 'q-candles', 'q-goose', 'q-bigbow'],
      compose(k) {
        if (k.wide) { k.stars(); k.pic('q-bear', 0.17, 0.62, { h: 0.82, mw: 0.36 }); k.pic('q-candles', 0.91, 0.6, { h: 0.62 }); return { x: 0.37, y: 0.18, w: 0.4, h: 0.64 }; }
        k.stars(); const h = k.dense ? 0.07 : 0.1; k.box(0.5, 1 - h / 2 + 0.01, 1.1, h + 0.03, K.coral);
        const y = k.floor(1 - h * 0.7); if (k.dense) { k.stand('q-mouse', 0.3, y, 0.28); k.stand('q-bear', 0.68, y, 0.34); return { x: 0.1, y: 0.06, w: 0.8, h: 0.7 }; }
        k.stand('q-bear', 0.48, y, 0.52); k.stand('q-mouse', 0.87, y, 0.28); k.stand('q-goose', 0.13, y, 0.36);
        return { x: 0.1, y: 0.07, w: 0.8, h: 0.36, boost: 1.2 };
      } },
  };
  Object.assign(STYLES, W);
  const SMALLFIX = new Set(['circle', 'heart', 'pear', 'butterfly', 'lemonshape', 'liner']);
  const SKIP = new Set(['email', 'newsletter', 'liner', 'seatingchart', 'visionboard', 'trifold']);

  // the drawing kit for one panel: everything is in fractions of that panel
  function kit(r, f, dense) {
    const out = [], multi = f.panels.length > 1, g = geom(f), b = BLEED;
    const x0 = r.x <= 0.01 ? r.x - b : r.x, y0 = r.y <= 0.01 ? r.y - b : r.y, x1 = r.x + r.w >= g.W - 0.01 ? r.x + r.w + b : r.x + r.w, y1 = r.y + r.h >= g.H - 0.01 ? r.y + r.h + b : r.y + r.h;
    const clip = multi ? { x: x0, y: y0, w: x1 - x0, h: y1 - y0 } : null, put = it => { if (clip) it.clip = { ...clip }; it.behind = true; out.push(it); return it; };
    const k = {
      r, out, dense, ar: r.w / r.h, wide: r.w > r.h * 1.12, floor: y => y,
      pic(key, x, y, o = {}) {
        const a = aspectOf(key); let w = o.w ? r.w * o.w : r.h * o.h * a; if (o.maxh) w = Math.min(w, r.h * o.maxh * a); if (k.wide && o.h && !o.squash) w = Math.min(w, r.w * (o.mw || 0.4));
        const ex = { rot: o.rot || 0 }; if (o.flip) ex.flip = true;
        if (o.fill) { const h = r.h * o.fill; ex.stretch = Math.min(1.75, Math.max(0.7, h / (w / a))); }
        if (o.squash) { w = r.w * o.w; ex.stretch = Math.max(0.4, r.h * o.h / (w / a)); }
        return put(img(key, r.x + r.w * x, r.y + r.h * y, w, ex));
      },
      stand(key, x, y, w) { const a = aspectOf(key), ww = r.w * w; return put(img(key, r.x + r.w * x, r.y + r.h * y - ww / a / 2, ww)); },
      box: (x, y, w, h, c, radius = 0) => put(shape('rect', r.x + r.w * x, r.y + r.h * y, r.w * w, r.h * h, c, { fill: true, radius })),
      dot: (x, y, rad, c) => put(shape('circle', r.x + r.w * x, r.y + r.h * y, r.w * rad * 2, r.w * rad * 2, c, { fill: true })),
      stars() { [[0.08, 0.3], [0.2, 0.05], [0.36, 0.16], [0.5, 0.04], [0.93, 0.07], [0.9, 0.42], [0.06, 0.52], [0.95, 0.6], [0.72, 0.1], [0.4, 0.95], [0.9, 0.93]].forEach(([x, y], i) => put(shape('circle', r.x + r.w * x, r.y + r.h * y, i % 3 ? 1 : 1.8, 1, i % 2 ? K.butter : K.cream, { fill: true }))); },
    };
    return k;
  }
  // stack the words into the space a composition leaves, keeping their order and relative sizes
  function flow(items, r, z, st) {
    const list = items.slice().sort((a, b) => a.y - b.y), al = z.align || 'center', X = r.x + r.w * z.x, Y = r.y + r.h * z.y, w = r.w * z.w, h = r.h * z.h;
    const isT = i => i.type === 'text', first = list.filter(isT).sort((a, b) => b.size - a.size)[0];
    if (first && z.boost) first.size *= z.boost;
    const hh = i => isT(i) ? textMetrics(i).h : Math.max(i.h || 0, 0.4), ww = i => isT(i) ? textMetrics(i).w : i.w;
    const gap = list.map((i, n) => n ? Math.max(1.1, Math.min(r.h * 0.045, i.y - list[n - 1].y - (hh(i) + hh(list[n - 1])) / 2)) : 0);
    for (const i of list) if (isT(i)) { const m = ww(i); if (m > w) i.size *= w / m; }
    const total = list.reduce((s, i, n) => s + hh(i) + gap[n], 0), k = Math.min(1, h / total);
    let y = Y + (al === 'left' ? 0 : (h - total * k) / 2);
    list.forEach((i, n) => {
      if (isT(i)) i.size *= k; const H = isT(i) ? hh(i) : hh(i) * k; y += gap[n] * k;
      i.y = y + H / 2; const W = ww(i); i.x = al === 'left' ? X + W / 2 : X + w / 2; if (isT(i)) i.align = al; y += H;
    });
  }
  // half a turn about the middle of the far panel, so a folded place card reads from both sides of the table
  const turned = (it, from, to) => { const t = (x, y) => [to.x + to.w - (x - from.x), to.y + to.h - (y - from.y)], c = { ...it, id: uid() }; [c.x, c.y] = t(it.x, it.y); c.rot = (it.rot || 0) + 180; if (it.clip) { const [x, y] = t(it.clip.x + it.clip.w, it.clip.y + it.clip.h); c.clip = { x, y, w: it.clip.w, h: it.clip.h }; } return c; };

  window.dressWorld = function (f, st, d, details) {
    if (!st.compose) return d;
    if (st.pc) d.outside.pc = st.pc;
    for (const s of ['outside', 'inside']) {
      d[s].items.forEach((it, n) => { it.slot = s[0] + n; if (it.type === 'text') { it.text = fillDetails(it.text, details); readable(f, s, it); } });
      if (st.story) { let n = 0; if (f.kind === 'accordion' && s === 'inside') d[s].items.forEach(it => { if (it.type === 'image') { const h = it.w / aspectOf(it.key); it.key = st.story[n++ % st.story.length]; it.w = Math.min(it.w * 1.15, h * aspectOf(it.key)); } }); }
    }
    d.inside.items.forEach(i => { if (i.type === 'text' && i.color === st.accent) i.color = st.inInk; });
    // words over a busy inside pattern sit on a plain paper panel, so they can be read
    if (d.inside.pattern && d.inside.pattern !== 'none' && !['envelope', 'calendar'].includes(f.kind)) {
      const labels = [];
      f.panels.forEach((p, n) => {
        const r = sidePanelRect(f, 'inside', n), on = d.inside.items.filter(i => (i.type === 'text' || i.kind === 'lines') && i.x >= r.x && i.x <= r.x + r.w && i.y >= r.y && i.y <= r.y + r.h); if (!on.length) return;
        let a = 1e9, b = 1e9, c = -1e9, e = -1e9; on.forEach(i => { const m = i.type === 'text' ? textMetrics(i) : i; a = Math.min(a, i.x - m.w / 2); c = Math.max(c, i.x + m.w / 2); b = Math.min(b, i.y - m.h / 2); e = Math.max(e, i.y + m.h / 2); });
        const pad = Math.min(r.w, r.h) * 0.07; a = Math.max(r.x + 3, a - pad); b = Math.max(r.y + 3, b - pad); c = Math.min(r.x + r.w - 3, c + pad); e = Math.min(r.y + r.h - 3, e + pad);
        labels.push(shape('rect', (a + c) / 2, (b + e) / 2, c - a, e - b, K.cream, { fill: true, radius: Math.min(4, pad) }));
      });
      d.inside.items.unshift(...labels);
    }
    const side = d.outside, panels = f.panels.map((p, n) => ({ r: sidePanelRect(f, 'outside', n), shape: p.shape }));
    if (['envelope', 'ribbon', 'wrap', 'calendar', 'gatefold'].includes(f.kind) || SKIP.has(f.id)) { if (side.pattern === 'awning') { side.pattern = 'none'; if (f.kind === 'envelope') Object.assign(d.inside, { bg: st.bg, pattern: 'awning', pc: st.pc }); } return d; }
    const inR = (it, r) => it.x >= r.x && it.x <= r.x + r.w && it.y >= r.y && it.y <= r.y + r.h;
    let done = false; const plain = [];
    for (const { r, shape: sh } of panels) {
      const here = side.items.filter(i => inR(i, r)), words = here.filter(i => i.type === 'text' && !i.rot && String(i.text).trim()), art = here.filter(i => i.type === 'image');
      const bare = () => { if (side.pattern === 'awning') { const b = kit(r, f, false); b.box(0.5, 0.5, 1.2, 1.2, st.bg); plain.push(...b.out); } };
      if (f.kind !== 'tent' && f.panels.length > 1 && !art.some(i => i.key === st.art)) { bare(); continue; }
      if (SMALLFIX.has(sh) || !words.length || (!art.length && !here.some(i => i.kind === 'frame'))) continue;
      if (here.some(i => ['stamp', 'postmark', 'wordgrid', 'calgrid'].includes(i.type) || i.kind === 'lines' || i.kind === 'circle') || words.length > 12 || words.every(i => /LETTERSTAGE/.test(i.text))) continue;
      const rules = here.filter(i => i.kind === 'line' && i.w <= r.w * 0.5), keep = side.items.filter(i => !here.includes(i));
      const k = kit(r, f, words.length > 5), z = st.compose(k);
      if (f.holes?.length && !k.wide) { const top = Math.max(...f.holes.map(h => h.y + h.r)) / r.h + 0.03; if (z.y < top) { z.h -= top - z.y; z.y = top; } }
      // no stars behind the words, and nothing small sliced by a tag's punched hole
      const zx = r.x + r.w * z.x - 2, zy = r.y + r.h * z.y - 2, zw = r.w * z.w + 4, zh = r.h * z.h + 4;
      k.out = k.out.filter(i => !(i.kind === 'circle' && i.w < 2.5 && i.x > zx && i.x < zx + zw && i.y > zy && i.y < zy + zh)
        && !(i.type === 'image' && i.w < r.w * 0.3 && sideHoles(f, 'outside').some(h => Math.abs(h.x - i.x) < i.w / 2 + h.r && Math.abs(h.y - i.y) < i.w / aspectOf(i.key) / 2 + h.r)));
      const ink = z.ink || st.ink; words.forEach(t => { if (t.color === st.ink || t.color === PAL.cobalt) t.color = ink; });
      flow([...words, ...rules], r, z, st);
      let more = [...k.out, ...rules, ...words];
      if (f.kind === 'tent') { const b = roleRect(f, 'back'), far = keep.filter(i => inR(i, b)), t0 = far.find(i => i.type === 'text'); const tw = more.map(i => turned(i, r, b)); const m = tw.find(i => i.type === 'text'); if (t0 && m) { m.slot = t0.slot; } side.items = [...keep.filter(i => !far.includes(i)), ...tw, ...more]; done = true; break; }
      side.items = [...k.out, ...keep, ...rules, ...words]; done = true;
    }
    side.items.unshift(...plain);
    if (!done && side.pattern === 'awning') side.pattern = 'none'; // the striped edge needs its paper label
    let n = 0; for (const s of ['outside', 'inside']) d[s].items.forEach(it => { if (it.slot == null || /^w/.test(it.slot)) it.slot = 'w' + n++; });
    const seen = new Set(); side.items.forEach(it => { if (seen.has(it.slot)) it.slot = 'w' + n++; seen.add(it.slot); });
    return d;
  };
  window.WORLD_ORDER = ['w-leopard', 'w-ribbon', 'w-birthday', 'w-nye', 'w-thanks', 'w-fox', 'tomato', 'w-parade', 'w-easter', 'w-cutouts', 'w-cat', 'w-merry', 'w-sardine', 'w-swan', 'w-rocket', 'w-longdog', 'w-snail', 'w-sunrise'];
  // chosen first; the earlier look-alike themes stay for projects that use them and sit behind one button
  const old = STYLE_ORDER.filter(k => !WORLD_ORDER.includes(k) && k !== 'blank');
  STYLE_ORDER.splice(0, STYLE_ORDER.length, ...WORLD_ORDER, ...old, 'blank');
  window.EARLIER_THEMES = old;
  // Christmas themes rest out of season (js/formats.js): off the theme lists, but saved projects still use them
  for (const list of [WORLD_ORDER, STYLE_ORDER, old]) for (let i = list.length - 1; i >= 0; i--) if (xmasAway('themes', list[i])) list.splice(i, 1);
})();
