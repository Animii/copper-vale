// ------------------------------------------------------------ Deep Claim
// One map, five layers. Every layer has something worth having and something
// that stops you, and the veins get thicker on the way down.
SCEN.claim = {
  name: 'Deep Claim', tag: 'The long dig', sky: BLUE, w: 1800, h: 2000, plusOnly: 1, random: 1, start: 700, level: 290, roofs: 900, crew: 3, coins: 80, rain: 0.4, storm: 0.5,
  desc: 'Five layers down to the sun gold. Every layer holds something new, and something that stops you. Fill orders and the camp grows into a town.',
  layers: [
    { y: 0, name: 'Topsoil', t: '' },
    { y: 560, name: 'Copper belt', tint: [1.1, 0.86, 0.74], t: 'Long copper veins, and flooded caves between them. A pump clears those.' },
    { y: 900, name: 'Hard rock', tint: [0.72, 0.78, 0.92], t: 'Iron and thick gold. No pick gets through rock here: drill and blast. Big rooms need pit props, or the roof comes down.' },
    { y: 1260, name: 'Gas caves', tint: [0.66, 0.9, 0.8], t: 'Crystals. The green haze explodes: open a way up and let it out before you blast.' },
    { y: 1600, name: 'The heat', tint: [0.86, 0.5, 0.46], t: 'The sun gold lies under a lake of lava. Water turns lava into rock: bring some down.' },
  ],
  ground(x) { const s = this.seed; return flat(292 + rough(x / 2.2, s, 120) + rough(x, s + 1, 36), 290, x, 520, 1120, 120); },
  top: TURF,
  deposits: [[ROCK, 20, 18, 0.05, 0.36, 2, 1], [SAND, 8, 11, 0.03, 0.15, 3, 1], [GRANITE, 7, 16, 0.4, 0.95, 3, 1], [AIR, 10, 22, 0.09, 0.36, 3, 1], [AIR, 9, 24, 0.39, 0.56, 3, 1], [AIR, 7, 28, 0.18, 0.34, 3, 1, WATER], [AIR, 5, 24, 0.58, 0.75, 3, 1], [AIR, 10, 26, 0.58, 0.75, 3, 1, GAS], [AIR, 6, 24, 0.79, 0.95, 4, 1, LAVA], [AIR, 2, 14, 0.3, 0.5, 3, 1, OIL]],
  carve() {
    const sd = this.seed, c = this.start, up = () => rr(-0.28, 0.28), side = () => (rnd() < 0.5 ? 1 : -1);
    for (let y = 860; y < H - 26; y++) for (let x = 1; x < W - 1; x++) { // how much of a layer is rock
      const i = x + y * W; if (mat[i] !== EARTH) continue; const w = y + WOB[x], k = w < 900 ? 9 : w < 1260 ? 0.33 : w < 1600 ? 0.54 : 0.44;
      if (k < 1 && noise(x / 46, y / 30, 1 << 20, sd + 11) * 0.7 + noise(x / 15, y / 11, 1 << 20, sd + 12) * 0.3 > k) mat[i] = ROCK;
    }
    const some = (m, n, y0, y1, l0, l1, a, b) => { for (let k = 0; k < n; k++) { const d = side(), len = rr(l0, l1), x = clamp((k + rnd()) * (W / n), d > 0 ? 20 : len + 20, d > 0 ? W - len - 20 : W - 20); seam(m, x, rr(y0, y1), len, a * rr(0.85, 1.15), b * rr(0.85, 1.15), d, up()); } };
    some(COAL, 7, 390, 540, 110, 190, 5, 8); some(GOLD, 4, 410, 540, 60, 100, 6, 8);
    some(ORE, 9, 600, 870, 200, 340, 8, 12); some(GOLD, 5, 580, 880, 110, 180, 8, 11); some(SULF, 5, 580, 880, 80, 130, 5, 8); some(COAL, 4, 580, 860, 120, 200, 7, 9);
    some(IRON, 9, 930, 1230, 240, 380, 9, 13); some(GOLD, 6, 930, 1240, 200, 320, 12, 16); some(COAL, 4, 930, 1230, 140, 220, 8, 10);
    some(CRYS, 10, 1290, 1580, 90, 160, 6, 9); some(GOLD, 2, 1290, 1580, 200, 300, 13, 17); some(SULF, 5, 1290, 1580, 100, 160, 7, 9); some(IRON, 4, 1290, 1580, 200, 300, 10, 13);
    some(GOLD, 2, 1640, 1930, 220, 340, 14, 18); some(CRYS, 4, 1640, 1930, 120, 180, 8, 10);
    // Close to the hut there is always a first piece of everything the first hours need.
    seam(GOLD, c + 150, 392, 70, 6, 8, 1, 0.15); seam(COAL, c + 72, 400, 130, 5, 8, -1, 0.2); seam(GOLD, c - 60, 470, 80, 6, 8, -1, 0.2); seam(ORE, c + 146, 628, 280, 8, 12, 1, 0.1); seam(ORE, c + 66, 660, 200, 8, 11, -1, 0.15); seam(IRON, c + 144, 950, 330, 9, 13, 1, 0.1); seam(CRYS, c + 40, 1318, 130, 7, 9, -1, 0.1);
    for (let y = 300; y < 1600; y++) for (let x = c + 80; x < c + 138; x++) { const i = x + y * W, m = mat[i]; if (y < 900 ? m !== TURF && bg[i] : m === GRANITE || (y < 1000 && SOLID[m] && m !== EARTH)) mat[i] = y < 900 ? EARTH : ROCK; } // room for a first shaft beside the hut
    for (let y = 300; y < 900; y++) for (const [x0, d] of [[c + 79, -1], [c + 138, 1]]) { let n = 0; while (n < 20 && mat[x0 + n * d + y * W] !== EARTH) n++; if (n < 20) for (let k = 0; k < n; k++) if (bg[x0 + k * d + y * W] && mat[x0 + k * d + y * W] !== TURF) mat[x0 + k * d + y * W] = EARTH; } // and no slivers beside it
    // The lake of lava, and the sun gold below it.
    const lx = rr(480, W - 480), ly = 1752, oval = (rx, up2, dn, f) => { for (let x = floor(lx - rx); x <= lx + rx; x++) { const q = sqrt(max(0, 1 - ((x - lx) / rx) ** 2)), n = 0.75 + noise(x / 26, 4, 1 << 20, sd) * 0.45 + noise(x / 7, 5, 1 << 20, sd) * 0.1; for (let y = floor(ly - up2 * q * n); y <= ly + dn * q * n; y++) mat[x + y * W] = f(y); } };
    oval(320, 70, 96, () => ROCK); oval(250, 44, 44, (y) => (y > ly - 6 ? LAVA : AIR)); seam(LODE, lx - 330, 1868, 660, 19, 27, 1, 0, 0.2);
  },
  setup() {
    const { COAL: _, ...bag } = goodsStart; camp(this.start, 3, { ...bag, KIT: 2, WOOD: 10 }); plant(40, [0, 1, 2, 3], 20, W - 20, [[656, 800]]); spawn('LORRY', 796, topY(796)); batsIn(14); seedStuff({ FLINT: 60, ROCK: 40, LOAM: 26, TFLINT: 16, SFLINT: 6, GOLD: 20 }); claimStart();
  },
  goals: () => [BROUGHT('ORE', 10, 'Bring home 10 copper ore'), BROUGHT('IRON', 10, 'Bring home 10 iron ore'), BROUGHT('CRYS', 8, 'Bring home 8 crystals'), BROUGHT('SUNG', 20, 'Bring home 20 sun gold'), { k: 'town', n: TOWN.length, t: 'Fill orders until the camp is a town', f: () => G.town }],
};
