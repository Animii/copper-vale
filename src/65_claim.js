// ------------------------------------------------------------ Deep Claim
// One map, five layers. Every layer has something worth having and something
// that stops you, and the veins get thicker on the way down.

// ---- the granite: a sheet under every layer but the last, with a few gaps
const SHEETS = [886, 1246, 1586];
function planGaps(S0, lake) {
  // No gap lies below another one, so every level is a way to the side. Whoever comes down has one not far to the left or right.
  const between = (L) => L.slice(1).map((x, i) => (x + L[i]) / 2 + rr(-45, 45)),
    a = [rr(110, 240), S0 - rr(210, 300), S0 + rr(210, 300), rr(1420, 1690)],
    b = between(a);
  if (a[3] < 1500) b.push(W - rr(100, 130));
  const c = [rr(100, min(190, b[0] - 160)), ...between(b), ...(b.length < 4 ? [rr(1620, 1690)] : [])].filter((x) => abs(x - lake) > 390);
  for (let t = 0; t < 400 && c.length < 2; t++) {
    const x = rr(110, W - 110);
    if (abs(x - lake) > 390 && c.every((q) => abs(q - x) > 200)) c.push(x);
  }
  return [a, b, c].flatMap((L, i) => L.map((x) => ({ x: round(x), y: SHEETS[i], w: round(rr(52, 74)) })));
}
const gapsIn = (i) => G.gaps.filter((q) => q.y === SHEETS[i]);
function graniteSheets(sd) {
  SHEETS.forEach((Y, n) => {
    const gaps = gapsIn(n);
    for (let x = 0; x < W; x++) {
      const a = Y + (noise(x / 120, n, 1 << 20, sd + 21) - 0.5) * 26 + (noise(x / 17, n, 1 << 20, sd + 22) - 0.5) * 8,
        t = 17 + noise(x / 40, n, 1 << 20, sd + 23) * 11,
        k = min(...gaps.map((q) => abs(x - q.x) - q.w)) - (noise(a / 5, x / 60, 1 << 20, sd + 24) - 0.5) * 10;
      if (k > 0) for (let y = floor(a - t / 2); y <= a + t / 2; y++) mat[x + y * W] = GRANITE;
    }
    gaps.forEach((q, i) => {
      dryGround(q);
      fault(q, n * 7 + i, sd);
    });
  });
}
function dryGround(q) {
  // soft enough for a lift, and no water, gas or lava waiting beside it
  for (let x = q.x - q.w; x <= q.x + q.w; x++)
    for (let y = q.y - 76; y < q.y + 30; y++) {
      const i = x + y * W,
        m = mat[i];
      if (m === GRANITE || !SOLID[m] || (TREASURE[m] && abs(x - q.x) <= 20)) mat[i] = EARTH; // ore would stop the lift
    }
}
function fault(q, n, sd) {
  // the crack goes on below the gap: softer ground, with some hard sheets
  const end = q.y === SHEETS[2] ? H - 30 : q.y + 330;
  for (let x = q.x - 34; x <= q.x + 34; x++)
    for (let y = q.y + 24; y < end; y++) {
      const i = x + y * W,
        m = mat[i],
        d = abs(x - q.x);
      if (d <= 24 && (m === GRANITE || LIQ[m])) mat[i] = ROCK;
      if (d <= 20 && TREASURE[m]) mat[i] = EARTH;
      if (
        mat[i] === ROCK &&
        d < 20 + noise(y / 15, n, 1 << 20, sd + 25 + (x > q.x ? 9 : 0)) * 14 &&
        noise(y / 21, x / 60, 1 << 20, sd + 26) < 0.6
      )
        mat[i] = EARTH;
    }
}
function softRoad(n, sd) {
  // Through the hard layers runs a band of soft ground, down on the granite, past every shaft and every gap.
  // Here and there a wall of rock crosses it: one good charge each.
  const gaps = [...gapsIn(n - 1), ...gapsIn(n)],
    xs = gaps.map((q) => q.x),
    x0 = min(...xs),
    x1 = max(...xs),
    walls = max(1, round((x1 - x0) / 175)),
    L = (x1 - x0) / walls,
    wall = [];
  for (let k = 0; k < walls; k++) {
    const x = x0 + (k + rr(0.25, 0.75)) * L;
    if (gaps.every((q) => abs(q.x - x) > q.w + 20)) wall.push([x, rr(10, 17)]);
  }
  const s = sd + 30 + n;
  for (let x = max(2, x0 - 40); x <= min(W - 3, x1 + 40); x++) {
    const c = SHEETS[n] - 40 + (noise(x / 90, n - 1, 1 << 20, s) - 0.5) * 14,
      h = (27 + noise(x / 24, n - 1, 1 << 20, s + 5) * 12) * sqrt(clamp(min(x - x0 + 44, x1 + 44 - x) / 44, 0, 1));
    for (let y = floor(c - h); y < c + 44 * min(1, h / 27); y++) {
      const i = x + y * W,
        m = mat[i];
      if ((!ROCKY[m] && m !== GRANITE) || wall.some(([w, r]) => abs(x - w + (noise(y / 13, w, 1 << 20, s + 9) - 0.5) * 12) < r)) continue;
      mat[i] = EARTH;
    }
  }
}

// ---- what lies in the ground
// Copper, iron and gold have a pure heart, and rock with a little metal in it all around. The topsoil has only the pure kind.
const isMixed = (m, y) => !!MIXOF[m] && y > 560;
const vein = (m, x, y, len, r0, r1, dir, a) => {
  if (isMixed(m, y)) seam(m, x, y, len, r0 * 0.75, r1 * 0.75, dir, a, 0.5, 1.8);
  else seam(m, x, y, len, r0, r1, dir, a);
};
function smallVeins(S0) {
  // all over a layer
  const some = (m, n, y0, y1, l0, l1, a, b, keep = 0) => {
    for (let k = 0; k < n; k++) {
      const d = rnd() < 0.5 ? 1 : -1,
        len = rr(l0, l1),
        x = clamp((k + rnd()) * (W / n), d > 0 ? 20 : len + 20, d > 0 ? W - len - 20 : W - 20),
        y = rr(y0, y1),
        r0 = a * rr(0.85, 1.15),
        r1 = b * rr(0.85, 1.15),
        t = rr(-0.28, 0.28);
      if (max(x, x + d * len) > S0 - keep && min(x, x + d * len) < S0 + keep) continue;
      vein(m, x, y, len, r0, r1, d, t);
    }
  };
  some(COAL, 7, 390, 540, 110, 190, 5, 8);
  some(GOLD, 4, 410, 540, 60, 100, 6, 8);
  some(ORE, 7, 600, 850, 90, 150, 6, 9, 260);
  some(GOLD, 5, 580, 860, 80, 130, 8, 11, 260);
  some(SULF, 5, 580, 860, 80, 130, 5, 8);
  some(COAL, 4, 580, 850, 120, 200, 7, 9);
  some(IRON, 6, 940, 1210, 90, 150, 7, 9);
  some(GOLD, 6, 940, 1130, 110, 170, 12, 16); // the thick ones stay off the road along the granite
  some(COAL, 4, 940, 1130, 140, 220, 8, 10);
  some(CRYS, 6, 1300, 1550, 60, 100, 6, 8);
  some(GOLD, 3, 1300, 1470, 140, 200, 13, 17);
  some(SULF, 5, 1300, 1550, 100, 160, 7, 9);
  some(IRON, 3, 1300, 1470, 120, 180, 9, 12);
  some(GOLD, 2, 1640, 1930, 220, 340, 14, 18);
  some(CRYS, 4, 1640, 1930, 120, 180, 8, 10);
  // A little of what the layer has lies beside every shaft, enough to get going.
  for (const [i, m, y, len] of [
    [0, IRON, 985, 80],
    [1, CRYS, 1345, 60],
  ])
    for (const q of gapsIn(i)) {
      const d = q.x < 200 ? 1 : q.x > W - 200 ? -1 : rnd() < 0.5 ? 1 : -1;
      vein(m, q.x + d * 34, y + rr(-15, 15), len, 7, 9, d, 0.1);
    }
}
function bigVeins(S0) {
  // Whole bodies of ore, worth rails and a train. They keep away from each other and from the way in.
  const big = (m, n, y0, y1, rx, ry, ways, r) => {
    for (let k = 0; k < n; k++) {
      const a = rx * rr(0.88, 1.12);
      let x, y;
      for (let t = 0; t < 400; t++) {
        const need = 1 - t / 400;
        x = rr(a + 30, W - a - 30);
        y = rr(y0, y1);
        if (G.lodes.every((l) => abs(l.y - y) > 200 || abs(l.x - x) > (l.rx + a + 70) * need) && ways.every((q) => abs(q - x) > r * need))
          break;
      }
      if (isMixed(m, y)) lode(m, x, y, a, ry, 0.5, 1.15);
      else lode(m, x, y, a, ry);
      G.lodes.push({ m, x: round(x), y: round(y), rx: round(a), ry, mix: isMixed(m, y) ? 1 : 0, n: 0, hit: 0, found: 0 });
    }
  };
  const above = (i) => gapsIn(i).map((q) => q.x);
  big(ORE, 2, 690, 780, 135, 42, [S0], 330);
  big(IRON, 2, 1020, 1110, 130, 42, above(0), 150);
  big(GOLD, 1, 1020, 1110, 90, 34, above(0), 130);
  big(CRYS, 2, 1390, 1470, 105, 36, above(1), 140);
  big(GOLD, 1, 1390, 1470, 95, 34, above(1), 130);
}
function lode(m, x, y, rx, ry, heart = 0.92, ring = 0) {
  const s = ri(1e6),
    far = max(heart, ring) + 0.5;
  for (let Y = max(0, floor(y - ry * far)); Y < min(H, y + ry * far); Y++)
    for (let X = max(2, floor(x - rx * far)); X < min(W - 2, x + rx * far); X++) {
      const i = X + Y * W,
        q = mat[i];
      if (!bg[i] || q === GRANITE || q === TURF) continue;
      const d =
        hypot((X - x) / rx, (Y - y) / ry) +
        (noise(X / 30, Y / 17, 1 << 20, s) - 0.5) * 0.75 +
        (noise(X / 6, Y / 6, 1 << 20, s + 1) - 0.5) * 0.22;
      if (d < heart) mat[i] = m;
      else if (d < ring) mat[i] = MIXOF[m];
    }
}
function lodePieces(l) {
  // half of what comes out of mixed rock is stone
  let n = 0;
  const far = l.mix ? 1.7 : 1.4;
  for (let y = floor(l.y - l.ry * far); y <= l.y + l.ry * far; y++)
    for (let x = floor(l.x - l.rx * far); x <= l.x + l.rx * far; x++) {
      const m = matAt(x, y);
      if (m === l.m) n += 1 / YIELD_BLAST[m][1];
      else if (m === MIXOF[l.m]) n += 0.5 / YIELD_BLAST[m][1];
    }
  return round(n);
}
function firstShaft(S0) {
  // Some gold, coal and copper on the way down, and soft ground for a first shaft beside the hut.
  seam(GOLD, S0 + 41, 392, 70, 6, 8, 1, 0.15);
  seam(COAL, S0 - 37, 400, 130, 5, 8, -1, 0.2);
  seam(GOLD, S0 - 169, 470, 80, 6, 8, -1, 0.2);
  vein(ORE, S0 + 37, 628, 130, 8, 10, 1, 0.1);
  vein(ORE, S0 - 43, 700, 90, 7, 9, -1, 0.15);
  for (let y = 300; y < 880; y++) {
    for (let x = S0 - 29; x < S0 + 29; x++) {
      const i = x + y * W;
      if (mat[i] !== TURF && bg[i]) mat[i] = EARTH;
    }
    for (const [x0, d] of [
      [S0 - 30, -1],
      [S0 + 29, 1],
    ]) {
      let n = 0;
      while (n < 20 && mat[x0 + n * d + y * W] !== EARTH) n++;
      if (n < 20)
        for (let k = 0; k < n; k++) if (bg[x0 + k * d + y * W] && mat[x0 + k * d + y * W] !== TURF) mat[x0 + k * d + y * W] = EARTH;
    } // and no slivers beside it
  }
}
function lavaLake(lx, sd) {
  // and the sun gold below it
  const ly = 1752,
    oval = (rx, up, down, f) => {
      for (let x = floor(lx - rx); x <= lx + rx; x++) {
        const q = sqrt(max(0, 1 - ((x - lx) / rx) ** 2)),
          n = 0.75 + noise(x / 26, 4, 1 << 20, sd) * 0.45 + noise(x / 7, 5, 1 << 20, sd) * 0.1;
        for (let y = floor(ly - up * q * n); y <= ly + down * q * n; y++) mat[x + y * W] = f(y);
      }
    };
  oval(320, 70, 96, () => ROCK);
  oval(250, 44, 44, (y) => (y > ly - 6 ? LAVA : AIR));
  seam(LODE, lx - 330, 1868, 660, 19, 27, 1, 0, 0.2);
  G.lodes.push({ m: LODE, x: round(lx), y: 1868, rx: 330, ry: 34, n: 0, hit: 0, found: 0 });
}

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
  desc: 'Five layers down to the sun gold, with granite between them. Nobody knows where the ore lies: knock on the rock, follow the sound, lay rails to the big veins and watch the mine and the town grow.',
  layers: [
    { y: 0, name: 'Topsoil', t: '' },
    {
      y: 560,
      name: 'Copper belt',
      tint: [1.1, 0.86, 0.74],
      t: 'Copper. Small veins near the shaft, the big ones wait to be found. A pump clears flooded caves.',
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
  // What the ground is made of where nothing else is. Ore that nobody has found yet looks like this too.
  looks(x, y) {
    const w = y + WOB[x],
      k = y < 860 || w < 900 ? 9 : w < 1260 ? 0.36 : w < 1600 ? 0.54 : 0.44,
      s = this.seed;
    return k < 1 && noise(x / 46, y / 30, 1 << 20, s + 11) * 0.7 + noise(x / 15, y / 11, 1 << 20, s + 12) * 0.3 > k ? ROCK : EARTH;
  },
  carve() {
    const S0 = this.start + 109, // where the first shaft goes
      lake = round(pick([rr(350, 520), rr(820, 980), rr(1280, 1450)]));
    G.mix = 1;
    G.gaps = planGaps(S0, lake);
    G.lodes = [];
    for (let y = 860; y < H - 26; y++) for (let x = 1; x < W - 1; x++) if (mat[x + y * W] === EARTH) mat[x + y * W] = this.looks(x, y);
    smallVeins(S0);
    bigVeins(S0);
    firstShaft(S0);
    lavaLake(lake, this.seed);
    for (const n of [1, 2]) softRoad(n, this.seed);
    graniteSheets(this.seed);
    for (const l of G.lodes) l.n = lodePieces(l);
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
