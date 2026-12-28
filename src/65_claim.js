// ------------------------------------------------------------ Deep Claim
// One map, five layers. Every layer has something worth having and something
// that stops you, and the veins get thicker on the way down.
SCEN.claim = {
  name: 'Deep Claim',
  tag: 'The long dig',
  sky: BLUE,
  w: 1800,
  h: 2000,
  plusOnly: 1,
  random: 1,
  start: 700,
  level: 290,
  roofs: 900,
  crew: 3,
  coins: 80,
  rain: 0.4,
  storm: 0.5,
  desc: 'Five layers down to the sun gold, with granite between them. Find the gaps, sink new shafts, lay rails to the big veins and watch the mine and the town grow.',
  layers: [
    { y: 0, name: 'Topsoil', t: '' },
    {
      y: 560,
      name: 'Copper belt',
      tint: [1.1, 0.86, 0.74],
      t: 'Copper. Small veins here, the big one lies off to a side. A pump clears flooded caves.',
    },
    {
      y: 900,
      name: 'Hard rock',
      tint: [0.72, 0.78, 0.92],
      t: 'Iron and thick gold. Rock has to be drilled and blasted, and big rooms need pit props, or the roof comes down.',
    },
    {
      y: 1260,
      name: 'Gas caves',
      tint: [0.66, 0.9, 0.8],
      t: 'Crystals. The green haze explodes: open a way up and let it out before you blast.',
    },
    {
      y: 1600,
      name: 'The heat',
      tint: [0.86, 0.5, 0.46],
      t: 'The sun gold lies under a lake of lava. Water turns lava into rock: bring some down.',
    },
  ],
  ground(x) {
    const s = this.seed;
    return flat(292 + rough(x / 2.2, s, 120) + rough(x, s + 1, 36), 290, x, 520, 1120, 120);
  },
  top: TURF,
  // what blobs lie about, before the veins
  deposits: [
    [ROCK, 20, 18, 0.05, 0.36, 2, 1],
    [SAND, 8, 11, 0.03, 0.15, 3, 1],
    [GRANITE, 7, 16, 0.4, 0.95, 3, 1],
    [AIR, 10, 22, 0.09, 0.36, 3, 1],
    [AIR, 9, 24, 0.39, 0.56, 3, 1],
    [AIR, 7, 28, 0.18, 0.34, 3, 1, WATER],
    [AIR, 5, 24, 0.58, 0.75, 3, 1],
    [AIR, 10, 26, 0.58, 0.75, 3, 1, GAS],
    [AIR, 6, 24, 0.79, 0.95, 4, 1, LAVA],
    [AIR, 2, 14, 0.3, 0.5, 3, 1, OIL],
  ],
  carve() {
    const sd = this.seed,
      S0 = this.start + 109,
      up = () => rr(-0.28, 0.28),
      side = () => (rnd() < 0.5 ? 1 : -1),
      d1 = side();
    // The way down: under every layer lies granite with a single gap, each time somewhere else.
    const g1 = S0 + d1 * rr(380, 520),
      g2 = g1 - d1 * rr(620, 800),
      g3 = g2 + d1 * rr(500, 680),
      gaps = (G.gaps = [
        [g1, 886],
        [g2, 1246],
        [g3, 1586],
      ].map(([x, y]) => ({ x: round(x), y, w: 62 }))),
      entry = [S0, g1, g2, g3];
    for (let y = 860; y < H - 26; y++)
      for (let x = 1; x < W - 1; x++) {
        // how much of a layer is rock
        const i = x + y * W;
        if (mat[i] !== EARTH) continue;
        const w = y + WOB[x],
          k = w < 900 ? 9 : w < 1260 ? 0.36 : w < 1600 ? 0.54 : 0.44;
        if (k < 1 && noise(x / 46, y / 30, 1 << 20, sd + 11) * 0.7 + noise(x / 15, y / 11, 1 << 20, sd + 12) * 0.3 > k) mat[i] = ROCK;
      }
    // Small veins all over a layer, but not where you come in.
    const some = (m, n, y0, y1, l0, l1, a, b, l = -1) => {
      for (let k = 0; k < n; k++) {
        const d = side(),
          len = rr(l0, l1),
          x = clamp((k + rnd()) * (W / n), d > 0 ? 20 : len + 20, d > 0 ? W - len - 20 : W - 20),
          y = rr(y0, y1),
          r0 = a * rr(0.85, 1.15),
          r1 = b * rr(0.85, 1.15),
          t = up();
        if (l >= 0 && max(x, x + d * len) > entry[l] - 260 && min(x, x + d * len) < entry[l] + 260) continue;
        seam(m, x, y, len, r0, r1, d, t);
      }
    };
    // The big ones: a whole body of ore, worth rails and a train.
    const lode = (m, x, y, rx, ry) => {
      const s = ri(1e6);
      x = clamp(x, rx + 30, W - rx - 30);
      for (let Y = floor(y - ry * 1.5); Y < y + ry * 1.5; Y++)
        for (let X = floor(x - rx * 1.4); X < x + rx * 1.4; X++) {
          if (X < 2 || X > W - 3) continue;
          const i = X + Y * W,
            q = mat[i];
          if (!bg[i] || q === GRANITE || q === TURF) continue;
          if (
            hypot((X - x) / rx, (Y - y) / ry) +
              (noise(X / 30, Y / 17, 1 << 20, s) - 0.5) * 0.75 +
              (noise(X / 6, Y / 6, 1 << 20, s + 1) - 0.5) * 0.22 <
            0.92
          )
            mat[i] = m;
        }
    };
    some(COAL, 7, 390, 540, 110, 190, 5, 8);
    some(GOLD, 4, 410, 540, 60, 100, 6, 8);
    some(ORE, 7, 600, 850, 90, 150, 6, 9, 0);
    some(GOLD, 5, 580, 860, 80, 130, 8, 11, 0);
    some(SULF, 5, 580, 860, 80, 130, 5, 8);
    some(COAL, 4, 580, 850, 120, 200, 7, 9);
    some(IRON, 6, 940, 1210, 90, 150, 7, 9, 1);
    some(GOLD, 6, 940, 1210, 110, 170, 12, 16, 1);
    some(COAL, 4, 940, 1210, 140, 220, 8, 10);
    some(CRYS, 6, 1300, 1550, 60, 100, 6, 8, 2);
    some(GOLD, 3, 1300, 1550, 140, 200, 13, 17, 2);
    some(SULF, 5, 1300, 1550, 100, 160, 7, 9);
    some(IRON, 3, 1300, 1550, 120, 180, 9, 12, 2);
    some(GOLD, 2, 1640, 1930, 220, 340, 14, 18);
    some(CRYS, 4, 1640, 1930, 120, 180, 8, 10);
    lode(ORE, S0 - d1 * rr(440, 600), rr(690, 790), 150, 44);
    lode(IRON, g1 - d1 * rr(330, 430), rr(1020, 1130), 165, 44);
    lode(CRYS, g2 + d1 * rr(270, 350), rr(1390, 1490), 120, 38);
    lode(GOLD, g2 - d1 * rr(330, 430), rr(1380, 1500), 110, 36);
    // Close to where you come in there is a small vein of what the layer has, enough to get going.
    seam(GOLD, S0 + 41, 392, 70, 6, 8, 1, 0.15);
    seam(COAL, S0 - 37, 400, 130, 5, 8, -1, 0.2);
    seam(GOLD, S0 - 169, 470, 80, 6, 8, -1, 0.2);
    seam(ORE, S0 + 37, 628, 130, 8, 10, 1, 0.1);
    seam(ORE, S0 - 43, 700, 90, 7, 9, -1, 0.15);
    seam(IRON, g1 + d1 * 60, 985, 120, 8, 10, d1, 0.1);
    seam(CRYS, g2 - d1 * 55, 1345, 80, 7, 9, -d1, 0.1);
    for (let y = 300; y < 880; y++)
      for (let x = S0 - 29; x < S0 + 29; x++) {
        const i = x + y * W;
        if (mat[i] !== TURF && bg[i]) mat[i] = EARTH;
      } // room for a first shaft beside the hut
    for (let y = 300; y < 880; y++)
      for (const [x0, d] of [
        [S0 - 30, -1],
        [S0 + 29, 1],
      ]) {
        let n = 0;
        while (n < 20 && mat[x0 + n * d + y * W] !== EARTH) n++;
        if (n < 20)
          for (let k = 0; k < n; k++) if (bg[x0 + k * d + y * W] && mat[x0 + k * d + y * W] !== TURF) mat[x0 + k * d + y * W] = EARTH;
      } // and no slivers beside it
    // The lake of lava, and the sun gold below it.
    const lx = clamp(g3 - d1 * rr(430, 560), 345, W - 345),
      ly = 1752,
      oval = (rx, up2, dn, f) => {
        for (let x = floor(lx - rx); x <= lx + rx; x++) {
          const q = sqrt(max(0, 1 - ((x - lx) / rx) ** 2)),
            n = 0.75 + noise(x / 26, 4, 1 << 20, sd) * 0.45 + noise(x / 7, 5, 1 << 20, sd) * 0.1;
          for (let y = floor(ly - up2 * q * n); y <= ly + dn * q * n; y++) mat[x + y * W] = f(y);
        }
      };
    oval(320, 70, 96, () => ROCK);
    oval(250, 44, 44, (y) => (y > ly - 6 ? LAVA : AIR));
    seam(LODE, lx - 330, 1868, 660, 19, 27, 1, 0, 0.2);
    // Through the hard layers runs a band of soft ground, down on the granite, from one shaft to the next gap. Here and there a wall of rock crosses it: one good charge each.
    [
      [g1, g2, 1246, 4],
      [g2, g3, 1586, 4],
    ].forEach(([a, b, yg, n], j) => {
      const x0 = round(min(a, b)),
        x1 = round(max(a, b)),
        s = sd + 31 + j,
        L = (x1 - x0 - 150) / n,
        wall = [];
      for (let k = 0; k < n; k++) wall.push([x0 + 75 + (k + rr(0.25, 0.75)) * L, rr(10, 17)]);
      for (let x = x0 - 40; x <= x1 + 40; x++) {
        const c = yg - 40 + (noise(x / 90, j, 1 << 20, s) - 0.5) * 14,
          h = (27 + noise(x / 24, j, 1 << 20, s + 5) * 12) * sqrt(clamp(min(x - x0 + 44, x1 + 44 - x) / 44, 0, 1));
        for (let y = floor(c - h); y < c + 44 * min(1, h / 27); y++) {
          const i = x + y * W,
            m = mat[i];
          if ((m !== ROCK && m !== GRANITE) || wall.some(([w, r]) => abs(x - w + (noise(y / 13, w, 1 << 20, s + 9) - 0.5) * 12) < r))
            continue;
          mat[i] = EARTH;
        }
      }
    });
    // The granite, and its gaps. Around a gap the ground is dry and soft enough for a lift.
    gaps.forEach((q, n) => {
      const wave = (x) => q.y + (noise(x / 120, n, 1 << 20, sd + 21) - 0.5) * 26 + (noise(x / 17, n, 1 << 20, sd + 22) - 0.5) * 8,
        thick = (x) => 17 + noise(x / 40, n, 1 << 20, sd + 23) * 11;
      for (let x = 0; x < W; x++) {
        const a = wave(x),
          t = thick(x),
          k = abs(x - q.x) - q.w - (noise(a / 5, x / 60, 1 << 20, sd + 24) - 0.5) * 10;
        if (k > 0) for (let y = floor(a - t / 2); y <= a + t / 2; y++) mat[x + y * W] = GRANITE;
      }
      for (let x = q.x - q.w; x <= q.x + q.w; x++)
        for (let y = q.y - 76; y < q.y + 30; y++) {
          const i = x + y * W,
            m = mat[i];
          if (m === GRANITE || !SOLID[m]) mat[i] = EARTH;
        }
      for (let x = q.x - 34; x <= q.x + 34; x++)
        for (let y = q.y + 24; y < q.y + 330 && y < H - 30; y++) {
          const i = x + y * W,
            m = mat[i],
            d = abs(x - q.x);
          if (d <= 24 && (m === GRANITE || LIQ[m])) mat[i] = ROCK;
          if (
            mat[i] === ROCK &&
            d < 20 + noise(y / 15, n, 1 << 20, sd + 25 + (x > q.x ? 9 : 0)) * 14 &&
            noise(y / 21, x / 60, 1 << 20, sd + 26) < 0.6
          )
            mat[i] = EARTH;
        } // the fault goes on below it: softer ground, with some hard sheets
    });
  },
  setup() {
    const bag = { ...goodsStart, KIT: 2, WOOD: 10 };
    delete bag.COAL;
    camp(this.start, 3, bag);
    plant(40, [0, 1, 2, 3], 20, W - 20, [[656, 800]]);
    spawn('LORRY', 796, topY(796));
    batsIn(14);
    seedStuff({ FLINT: 60, ROCK: 40, LOAM: 26, TFLINT: 16, SFLINT: 6, GOLD: 20 });
    claimStart();
  },
  goals: () =>
    G.gaps
      ? mineGoals()
      : [
          BROUGHT('ORE', 10, 'Bring home 10 copper ore'),
          BROUGHT('IRON', 10, 'Bring home 10 iron ore'),
          BROUGHT('CRYS', 8, 'Bring home 8 crystals'),
          BROUGHT('SUNG', 20, 'Bring home 20 sun gold'),
          { k: 'town', n: TOWN.length, t: 'Fill orders at the hut, every few of them bring a house', f: () => G.town },
        ],
};
