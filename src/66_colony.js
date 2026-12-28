// ------------------------------------------------------------- Colony, the map
// Mostly soft ground, so that a hall fits nearly everywhere. A little copper and coal in plain sight, the big
// veins have to be found.

function colonyVeins(S0) {
  // small ones all around, and whole bodies of ore that keep away from each other
  const some = (m, n, y0, y1, len, r) => {
    for (let k = 0; k < n; k++) {
      const d = rnd() < 0.5 ? 1 : -1,
        x = clamp((k + rnd()) * (W / n), d > 0 ? 30 : len + 30, d > 0 ? W - len - 30 : W - 30),
        y = rr(y0, y1);
      if (abs(x + (d * len) / 2 - S0) < 230 && y < 440) continue; // room for the first hall
      seam(m, x, y, len * rr(0.8, 1.2), r, r + 2, d, rr(-0.25, 0.25));
    }
  };
  some(COAL, 7, 330, 860, 130, 7);
  some(ORE, 8, 340, 880, 100, 7);
  some(GOLD, 6, 420, 880, 80, 6);
  const big = (m, n, y0, y1, rx, ry) => {
    for (let k = 0; k < n; k++) {
      const a = rx * rr(0.88, 1.12);
      let x, y;
      for (let t = 0; t < 300; t++) {
        const need = 1 - t / 300;
        x = rr(a + 30, W - a - 30);
        y = rr(y0, y1);
        if (hypot(x - S0, y - 330) > 330 * need && G.lodes.every((l) => abs(l.y - y) > 150 * need || abs(l.x - x) > (l.rx + a + 60) * need))
          break;
      }
      lode(m, x, y, a, ry);
      G.lodes.push({ m, x: round(x), y: round(y), rx: round(a), ry, n: 0, hit: 0, found: 0 });
    }
  };
  big(ORE, 4, 440, 860, 95, 32);
  big(COAL, 2, 430, 800, 85, 22);
  big(GOLD, 2, 600, 870, 70, 26);
}

SCEN.colony = {
  name: 'Colony',
  tag: 'A town below',
  sky: BLUE,
  w: 1500,
  h: 960,
  plusOnly: 1,
  solo: 1,
  random: 1,
  colony: 1,
  start: 750,
  level: 230,
  crew: 6,
  coins: 0,
  rain: 0.35,
  storm: 0.2,
  desc: 'Six people and a patch of ground. Mark halls, tunnels and furniture in the plan, and they dig, build, cook and sleep on their own. No coins: what you dig up is what the place is built of. You still steer a miner of your own.',
  layers: [
    { y: 0, name: 'Topsoil', t: '' },
    { y: 520, name: 'Copper belt', tint: [1.1, 0.86, 0.74], t: '' },
  ],
  ground(x) {
    const s = this.seed;
    return flat(232 + rough(x / 2.2, s, 110) + rough(x, s + 1, 30), 230, x, 560, 960, 110);
  },
  top: TURF,
  deposits: [
    [ROCK, 16, 16, 0.22, 0.95, 2, 1],
    [AIR, 8, 16, 0.3, 0.9, 3, 1],
  ],
  looks(x, y) {
    const s = this.seed,
      k = y < 470 ? 9 : 0.66;
    return k < 1 && noise(x / 46, y / 30, 1 << 20, s + 11) * 0.7 + noise(x / 15, y / 11, 1 << 20, s + 12) * 0.3 > k ? ROCK : EARTH;
  },
  carve() {
    const S0 = this.start;
    G.lodes = [];
    for (let y = 470; y < H - 26; y++) for (let x = 1; x < W - 1; x++) if (mat[x + y * W] === EARTH) mat[x + y * W] = this.looks(x, y);
    // nothing in the way of a first hall below the hut
    for (let y = 260; y < 430; y++)
      for (let x = S0 - 220; x < S0 + 220; x++) if (mat[x + y * W] !== TURF && bg[x + y * W]) mat[x + y * W] = EARTH;
    colonyVeins(S0);
    seam(ORE, S0 + 170, 300, 130, 9, 11, 1, 0.12);
    seam(COAL, S0 - 175, 300, 120, 8, 10, -1, 0.12);
    seam(ORE, S0 - 60, 452, 130, 8, 10, 1, 0.05);
    for (const l of G.lodes) l.n = round(lodeCells(l) / YIELD_BLAST[l.m][1]);
  },
  setup() {
    Object.assign(G, colonyState());
    camp(this.start, this.crew, { WOOD: 16, ROCK: 12, METAL: 20, BREAD: 10, MUSH: 6, COAL: 2, FLINT: 4, LOAM: 4 });
    objs.filter((c) => c.id === 'CREW').forEach((c, k) => (c.col = k % SHIRT.length));
    plant(46, [0, 1, 2, 3], 20, W - 20, [[this.start - 70, this.start + 130]]);
    seedStuff({ FLINT: 14, ROCK: 20, LOAM: 14 });
    for (const [x, y] of [
      [this.start + 200, 305],
      [this.start + 270, 318],
      [this.start - 205, 305],
      [this.start - 270, 318],
    ])
      reveal(x, y, 62); // the first copper and coal are in plain sight
    G.banner = {
      t: 'Six people, one hut and a lot of ground. Tap <b>Plan</b> and mark a hall for them below.',
      until: tick + 900,
    };
  },
  goals: colonyGoals,
};
