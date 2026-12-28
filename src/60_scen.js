// ------------------------------------------------------------- scenarios
const flat = (y, base, x, a, b, soft = 60) => {
  const t = x < a ? (a - x) / soft : x > b ? (x - b) / soft : 0;
  return t >= 1 ? y : lerp(base, y, smooth(clamp(t, 0, 1)));
};
const bump = (x, c, w, h) => {
  const t = abs(x - c) / w;
  return t >= 1 ? 0 : h * smooth(1 - t);
};
const rough = (x, s, a) => (noise(x / 38, 1, 1 << 20, s) - 0.5) * a + (noise(x / 11, 2, 1 << 20, s) - 0.5) * a * 0.22;
function paintBlob(m, cx, cy, rx, ry, s = 7) {
  for (let y = floor(cy - ry * 1.4); y <= cy + ry * 1.4; y++)
    for (let x = floor(cx - rx * 1.4); x <= cx + rx * 1.4; x++) {
      if (x < 1 || y < 1 || x >= W - 1 || y >= H - 1 || !bg[x + y * W]) continue;
      const j = 1 + (noise(x / 9, y / 9, 1 << 20, s) - 0.5) * 0.9 + (noise(x / 4, y / 4, 1 << 20, s + 1) - 0.5) * 0.3;
      if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 < j * j) mat[x + y * W] = m;
    }
}
function seedStuff(spec) {
  for (const id in spec)
    for (let k = 0; k < spec[id]; k++)
      for (let t = 0; t < 80; t++) {
        const x = ri(W - 40) + 20,
          y = ri(H - 60) + 30,
          i = x + y * W;
        if (
          mat[i] !== EARTH ||
          mat[i - 14 * W] === AIR ||
          !bg[i - 12 * W] ||
          mat[i + 3] !== EARTH ||
          mat[i - 3] !== EARTH ||
          mat[i - 6 * W] !== EARTH
        )
          continue;
        spawn(id, x, y + 3, { stuck: 1 });
        break;
      }
}
function plant(n, kinds, x0 = 20, x1 = W - 20, avoid = []) {
  for (let k = 0, t = 0; k < n && t < n * 20; t++) {
    const x = floor(rr(x0, x1)),
      y = topY(x);
    if (matAt(x, y) !== TURF && matAt(x, y) !== SNOW) continue;
    if (
      abs(topY(x - 6) - topY(x + 6)) > 9 ||
      avoid.some(([a, b]) => x > a && x < b) ||
      objs.some((o) => o.id === 'TREE' && abs(o.x - x) < 15)
    )
      continue;
    spawn('TREE', x, y + 1, { con: rr(0.7, 1), k: pick(kinds) });
    k++;
  }
}
function dress(fl = 1) {
  decos = [];
  if (fl)
    for (let x = 6; x < W - 6; x += 5 + ri(8)) {
      const y = topY(x);
      if (matAt(x, y) === TURF && !LIQ[matAt(x, y - 1)])
        deco(x, y + 1, rnd() < 0.1 ? 'BUSH' + ri(2) : 'GRASS' + (rnd() < 0.24 ? 3 + ri(2) : ri(3)));
    }
  for (let k = 0; k < W / 26; k++) {
    const x = ri(W - 20) + 10;
    let y = topY(x) + 30 + ri(H);
    if (y > H - 20 || matAt(x, y) !== AIR || !under(x, y)) continue;
    while (y < H - 4 && !solid(x, y)) y++;
    if (!LIQ[matAt(x, y - 1)]) deco(x, y, 'SHROOM');
  }
}
const fishIn = (n, x0, x1, y0, y1) => {
  for (let k = 0, t = 0; k < n && t < 400; t++) {
    const x = rr(x0, x1),
      y = rr(y0, y1);
    if (liquid(x, y) && liquid(x, y - 8) && matAt(x, y) === WATER) {
      spawn('FISH', x, y, { hp: 6, dir: rnd() < 0.5 ? 1 : -1 });
      k++;
    }
  }
};
const batsIn = (n) => {
  for (let k = 0, t = 0; k < n && t < 4000; t++) {
    const x = ri(W - 40) + 20,
      y = ri(H - 80) + 60;
    if (matAt(x, y) === AIR && under(x, y) && !solid(x, y + 10) && y > topY(x) + 60) {
      let q = y;
      while (q > 5 && !solid(x, q - 7)) q--;
      spawn('BAT', x, q, { hp: 12, hang: 1 });
      k++;
    }
  }
};
function camp(x, crew, bag, o = {}) {
  const y = topY(x);
  levelGround(x, y, 32);
  decos = decos.filter((d) => abs(d[0] - x) > 34);
  const h = spawn('HUT', x, y, { team: o.team || 0, bag: { ...bag } });
  layBed(h);
  for (let k = 0; k < crew; k++) {
    const cx = x + 40 + k * 15;
    newCrew(o.team || 0, cx, topY(cx), { col: o.team || 0 });
  }
  return h;
}
const goodsStart = { WOOD: 8, ROCK: 6, METAL: 3, FLINT: 8, TFLINT: 1, KIT: 1, LOAM: 3, BREAD: 2, COAL: 2 };
const EARN = (n) => ({ k: 'earn', n, t: 'Earn ' + n + ' coins from sales', f: () => G.stats.earned });
const MAKE = (id, n) => ({ k: id, n, t: 'Make ' + n + ' ' + DEF[id].name.toLowerCase() + 's', f: () => G.stats.made[id] || 0 });
const SELL = (id, n) => ({
  k: id,
  n,
  t: 'Sell ' + n + ' ' + (id === 'GOLD' ? 'gold nuggets' : DEF[id].name.toLowerCase() + 's'),
  f: () => G.stats.sold[id] || 0,
});
const HAVE = (id) => ({ k: id, n: 1, t: 'Build a ' + DEF[id].name.toLowerCase(), f: () => G.stats.built[id] || 0 });
const BLUE = [0x5b86b8, 0x9dc0dc, 0xdfe6e4],
  GREY = [0x8a90a4, 0xb6b8c4, 0xd9d4d0],
  DUSK = [0x4a3b58, 0xa8685c, 0xe8b07a],
  ICEY = [0x6f93b8, 0xb4cde0, 0xeef4f8],
  ASHY = [0x3a2c34, 0x7a4a40, 0xc47a4a];

const SCEN = {
  first: {
    name: 'First Shift',
    tag: 'Learn the ropes',
    sky: BLUE,
    w: 1080,
    h: 470,
    desc: 'Ten minutes, one hut, and somebody who shows you how it all works.',
    solo: 1,
    plusOnly: 1,
    wind: 0.8,
    start: 150,
    crew: 1,
    coins: 20,
    noon: 1,
    ground: (x) =>
      flat(196 + rough(x, 4, 16), 196, x, 90, 372, 40) - (x > 402 && x < 520 ? 54 : x >= 520 && x < 610 ? 54 * (1 - (x - 520) / 90) : 0),
    top: TURF,
    deposits: [
      [ROCK, 9, 8, 0.45, 0.95],
      [COAL, 3, 6, 0.4, 0.9],
    ],
    carve() {
      paintBlob(EARTH, 690, 250, 90, 50);
      paintBlob(EARTH, 330, 308, 60, 96);
      paintBlob(GOLD, 772, 262, 34, 19);
      paintBlob(AIR, 330, 392, 56, 17);
      paintBlob(CRYS, 378, 398, 13, 11);
      for (let x = 640; x < 860; x++)
        for (let y = 0; y < 14; y++) {
          const i = x + (topY(x) + y) * W;
          if (mat[i] !== TURF) mat[i] = EARTH;
        }
    },
    setup() {
      const h = camp(150, 1, { WOOD: 4, METAL: 2, KIT: 1, FLINT: 2 });
      h.noSell = 1;
      const w = spawn('WINDMILL', 238, topY(238));
      levelGround(238, w.y, 18);
      layBed(w);
      for (const [x, y] of [
        [662, 226],
        [684, 240],
        [706, 252],
        [640, 222],
      ])
        spawn('FLINT', x, y, { stuck: 1 });
      for (const x of [345, 372]) spawn('TREE', x, topY(x) + 1, { con: 1, k: x === 345 ? 0 : 2 });
      plant(9, [0, 1, 2], 430, 1060, [[610, 860]]);
      for (let k = 0; k < 5; k++) spawn('CRYS', 300 + k * 13, 398, {});
      G.tut = 0;
      G.freeze = 0;
    },
    goals: () => [{ k: 'CRYS', n: 3, t: 'Finish the lessons', f: () => (G.tut >= TUTOR.length ? 3 : 0), hide: 1 }],
  },
  vale: {
    name: 'Copper Vale',
    tag: 'Settlement',
    sky: BLUE,
    w: 2000,
    h: 820,
    desc: 'Gold in the hills, copper in the deep. Start with a hut and three miners and turn the valley into a working mine.',
    start: 640,
    crew: 3,
    coins: 50,
    rain: 0.42,
    storm: 0.6,
    ground: (x) =>
      flat(
        282 + 24 * sin(x / 170 + 1.2) + rough(x, 11, 44) - bump(x, 1780, 380, 130) - bump(x, 150, 260, 70) + bump(x, 1130, 150, 96),
        268,
        x,
        520,
        880,
        90,
      ),
    top: TURF,
    deposits: [
      [ROCK, 40, 22, 0.05, 1, 2, 1],
      [GRANITE, 9, 20, 0.6, 1, 3, 1],
      [SAND, 8, 11, 0.04, 0.5, 3, 1],
      [COAL, 13, 13, 0.08, 0.8, 3, 1],
      [SULF, 7, 8, 0.2, 0.9],
      [ORE, 15, 14, 0.12, 0.95, 2, 1],
      [GOLD, 13, 13, 0.06, 0.95, 2, 1],
      [CRYS, 5, 7, 0.7, 0.98],
      [AIR, 16, 22, 0.15, 0.95, 3, 1],
      [AIR, 5, 20, 0.4, 0.9, 3, 1, WATER],
      [AIR, 3, 18, 0.86, 0.98, 4, 1, LAVA],
      [AIR, 3, 10, 0.4, 0.8, 2, 1, GAS],
    ],
    carve() {
      fillLake(970, 1290, 318);
      paintBlob(GOLD, 742, 344, 24, 13);
      paintBlob(ORE, 560, 372, 26, 15);
      paintBlob(COAL, 826, 366, 30, 9);
    },
    setup() {
      camp(640, 3, goodsStart);
      plant(34, [0, 1, 2, 3], 20, W - 20, [[600, 720]]);
      spawn('LORRY', 716, topY(716));
      fishIn(7, 980, 1280, 324, 420);
      batsIn(5);
      seedStuff({ FLINT: 46, ROCK: 44, LOAM: 22, GOLD: 14, TFLINT: 7, COAL: 10, ORE: 8 });
      for (let k = 0; k < 5; k++) spawn('MOP', rr(100, 1900), 60, {});
    },
    goals: () => [HAVE('ELEVATOR'), MAKE('METAL', 10), EARN(700)],
  },
  crag: {
    name: 'Twin Crags',
    tag: 'Heights',
    sky: GREY,
    w: 1500,
    h: 900,
    desc: 'Two peaks and a gorge that swallows careless diggers. The crystals are on the other side.',
    start: 250,
    crew: 3,
    coins: 70,
    wind: 1.5,
    rain: 0.55,
    storm: 1.6,
    ground: (x) => {
      const l = 300 + rough(x, 31, 50) + max(0, x - 430) * 0.1,
        r = 236 + rough(x, 32, 60) - bump(x, 1160, 240, 80);
      const t = clamp((x - 560) / 34, 0, 1),
        u = clamp((x - 836) / 34, 0, 1);
      return flat(x < 700 ? lerp(l, 830, smooth(t)) : lerp(830, r, smooth(u)), 300, x, 170, 380, 50);
    },
    top: TURF,
    deposits: [
      [ROCK, 48, 26, 0.02, 1, 1, 2],
      [GRANITE, 9, 22, 0.5, 1, 1, 2],
      [COAL, 10, 12, 0.05, 0.8, 1, 2],
      [ORE, 14, 13, 0.1, 0.9, 1, 2],
      [GOLD, 12, 12, 0.1, 0.9, 1, 2],
      [SULF, 7, 8, 0.1, 0.8],
      [AIR, 16, 22, 0.1, 0.9, 1, 2],
    ],
    carve() {
      fillLake(560, 880, 838);
      for (const [x, y] of [
        [1010, 330],
        [1130, 300],
        [1230, 390],
        [1330, 330],
        [1090, 470],
      ])
        paintBlob(CRYS, x, y, 17, 14, x);
      paintBlob(GOLD, 380, 372, 22, 14);
    },
    setup() {
      camp(250, 3, { ...goodsStart, LOAM: 6, ROPE: 1 });
      plant(20, [2, 3], 20, W - 20, [[210, 330]]);
      fishIn(4, 600, 800, 842, 880);
      batsIn(6);
      seedStuff({ FLINT: 40, ROCK: 40, LOAM: 26, GOLD: 9, TFLINT: 6 });
    },
    goals: () => [SELL('CRYS', 12)],
  },
  deep: {
    name: 'The Flooded Deep',
    tag: 'Engineering',
    sky: DUSK,
    w: 1300,
    h: 960,
    desc: 'An old mine drowned long ago. Bring power, a pump and patience, and see what they left behind.',
    start: 330,
    crew: 3,
    coins: 90,
    rain: 0.3,
    dim: 1,
    ground: (x) => flat(210 + rough(x, 41, 36), 206, x, 200, 620, 60),
    top: TURF,
    deposits: [
      [ROCK, 44, 24, 0.05, 1, 2, 1],
      [GRANITE, 6, 20, 0.7, 1, 3, 1],
      [COAL, 12, 14, 0.05, 0.9, 3, 1],
      [SULF, 7, 8, 0.2, 0.9],
      [ORE, 12, 13, 0.1, 0.9],
      [GOLD, 9, 11, 0.15, 0.95],
      [AIR, 4, 12, 0.3, 0.7, 2, 1, GAS],
    ],
    carve() {
      const box = (x0, y0, x1, y1, m) => {
        for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) if (bg[x + y * W]) mat[x + y * W] = m;
      };
      box(660, topY(676) - 4, 692, 860, AIR);
      const lv = [340, 500, 660, 820];
      for (const y of lv) {
        box(420, y, 960, y + 34, AIR);
        for (let x = 430; x < 960; x += 60) {
          box(x, y - 3, x + 4, y + 34, AIR);
        }
      }
      for (const [x, y] of [
        [440, 850],
        [930, 850],
        [410, 690],
        [970, 690],
        [980, 520],
      ]) {
        paintBlob(CRYS, x, y, 20, 15, x);
      }
      box(660, 372, 692, 900, WATER);
      for (const y of lv.slice(1)) box(420, y, 960, y + 34, WATER);
      box(420, 356, 960, 374, WATER);
      paintBlob(GOLD, 380, 352, 26, 14);
      paintBlob(GOLD, 1000, 354, 24, 14);
    },
    setup() {
      camp(330, 3, { ...goodsStart, METAL: 5, WOOD: 10, KIT: 2 });
      const m = spawn('WINDMILL', 430, topY(430));
      levelGround(430, m.y, 18);
      layBed(m);
      plant(18, [0, 2, 3], 20, W - 20, [
        [290, 470],
        [640, 720],
      ]);
      batsIn(5);
      fishIn(9, 430, 950, 360, 850);
      seedStuff({ FLINT: 34, ROCK: 40, LOAM: 16, GOLD: 8, TFLINT: 6, SULF: 6 });
      for (let k = 0; k < 6; k++) spawn('CRYS', 480 + k * 80, 850);
    },
    goals: () => [
      HAVE('PUMP'),
      { k: 'WATER', n: 30, t: 'Pump water out of the mine', f: () => floor(G.stats.pumped / 500) },
      SELL('CRYS', 10),
    ],
  },
  ember: {
    name: 'Ember Mountain',
    tag: 'Disaster',
    sky: ASHY,
    w: 1600,
    h: 760,
    desc: 'The richest gold in the country lies inside a volcano. It would rather you left.',
    start: 270,
    crew: 3,
    coins: 70,
    meteors: 1.5,
    quake: 1,
    volcano: { x: 960, from: 2600 },
    dim: 1,
    ground: (x) => flat(400 + rough(x, 51, 40) - bump(x, 960, 520, 250) + bump(x, 960, 60, 66), 392, x, 160, 420, 60),
    top: 0,
    cap: EARTH,
    deposits: [
      [ROCK, 60, 26, 0.02, 1, 1, 1],
      [GRANITE, 10, 24, 0.5, 1, 2, 1],
      [SULF, 14, 10, 0.05, 0.8],
      [COAL, 8, 12, 0.1, 0.8],
      [ORE, 14, 13, 0.1, 0.95],
      [GOLD, 22, 15, 0.08, 0.95],
      [AIR, 12, 20, 0.15, 0.9, 2, 1],
      [AIR, 7, 20, 0.5, 0.95, 3, 1, LAVA],
    ],
    carve() {
      for (let y = topY(960); y < H - 20; y++)
        for (let x = 948 + floor(sin(y / 23) * 7); x < 972 + sin(y / 23) * 7; x++) if (y > topY(960) + 40) mat[x + y * W] = LAVA;
    },
    setup() {
      camp(270, 3, { ...goodsStart, FLINT: 12 });
      batsIn(6);
      seedStuff({ FLINT: 44, ROCK: 40, LOAM: 20, GOLD: 18, TFLINT: 8, SULF: 12 });
      for (let k = 0; k < 10; k++) {
        const x = rr(30, 700);
        spawn('TREE', x, topY(x) + 1, { con: rr(0.7, 1), k: 2, char: 0.8 });
      }
    },
    goals: () => [EARN(500), { k: 'METEOR', n: 12, t: 'Hold out for 12 minutes', f: () => floor(tick / TPS / 60) }],
  },
  mops: {
    name: 'Mopkin Rescue',
    tag: 'Race the lava',
    sky: DUSK,
    w: 1200,
    h: 820,
    desc: 'Lava is rising through the burrows. Get at least eight mopkins to the hut before it does.',
    start: 600,
    crew: 2,
    coins: 40,
    rise: { from: 2200, every: 26, top: 250 },
    dim: 1,
    ground: (x) => flat(220 + rough(x, 61, 50), 214, x, 500, 740, 60),
    top: TURF,
    deposits: [
      [ROCK, 34, 18, 0.05, 1, 2, 1],
      [SAND, 6, 10, 0.1, 0.6],
      [GOLD, 6, 9, 0.2, 0.9],
      [AIR, 26, 26, 0.12, 0.88, 3, 1],
    ],
    carve() {
      for (let x = 1; x < W - 1; x++) for (let y = H - 40; y < H - 14; y++) if (mat[x + y * W] !== GRANITE) mat[x + y * W] = LAVA;
    },
    setup() {
      camp(600, 2, { FLINT: 8, LOAM: 6, ROPE: 2, BREAD: 3, WOOD: 6, TFLINT: 4 });
      plant(16, [0, 1], 20, W - 20, [[540, 700]]);
      seedStuff({ FLINT: 26, ROCK: 24, LOAM: 22, TFLINT: 8 });
      for (let k = 0, t = 0; k < 15 && t < 9000; t++) {
        const x = ri(W - 60) + 30,
          y = ri(H - 330) + 280;
        if (bodyFree(x, y) && solid(x, y) && under(x, y) && !objs.some((o) => o.id === 'MOP' && hypot(o.x - x, o.y - y) < 46)) {
          spawn('MOP', x, y, {});
          k++;
        }
      }
      G.mopStart = objs.filter((o) => o.id === 'MOP').length;
    },
    goals: () => [{ k: 'MOP', n: 8, t: 'Carry 8 mopkins home', f: () => G.stats.mops || 0 }],
    fail: () => (objs.filter((o) => o.id === 'MOP').length + (G.stats.mops || 0) < 8 ? 'Too few mopkins are left.' : ''),
  },
  isles: {
    name: 'Skylands',
    tag: 'Airborne',
    sky: BLUE,
    w: 1900,
    h: 900,
    desc: 'Islands adrift above nothing at all. Build a blimp, or trust your grapple.',
    start: 330,
    crew: 3,
    coins: 80,
    wind: 1.3,
    rain: 0.25,
    isles: [
      [330, 440, 270, 150],
      [760, 320, 120, 80],
      [960, 560, 190, 130],
      [1290, 380, 150, 110],
      [1610, 520, 210, 170],
      [1180, 760, 130, 70],
      [620, 720, 130, 80],
      [1730, 230, 110, 70],
    ],
    solid(x, y) {
      for (const [cx, cy, rx, ry] of this.isles) {
        const u = (x - cx) / rx;
        if (abs(u) >= 1) continue;
        const t = cy + rough(x, cx, 26) * (abs(x - cx) < 90 ? 0.2 : 1),
          b = t + ry * (1 - u * u) ** 0.8 * (0.65 + noise(x / 22, cx, 1 << 20, 71) * 0.7) + 8;
        if (y >= t && y < b) return true;
      }
      return false;
    },
    top: TURF,
    deposits: [
      [ROCK, 70, 16, 0.3, 0.95, 1, 1],
      [ORE, 34, 11, 0.3, 0.95, 1, 1],
      [GOLD, 40, 11, 0.3, 0.95, 1, 1],
      [COAL, 24, 11, 0.3, 0.95, 2, 1],
      [CRYS, 14, 7, 0.3, 0.95],
      [SULF, 14, 7, 0.3, 0.95],
      [AIR, 20, 12, 0.35, 0.9, 2, 1],
    ],
    setup() {
      camp(330, 3, { ...goodsStart, WOOD: 14, METAL: 8, LOAM: 8, ROPE: 1, KIT: 2 });
      plant(30, [0, 1, 3], 20, W - 20, [[290, 410]]);
      seedStuff({ FLINT: 34, ROCK: 24, LOAM: 20, GOLD: 12, TFLINT: 5 });
    },
    goals: () => [{ k: 'BLIMP', n: 1, t: 'Build a blimp in the workshop', f: () => G.stats.made.BLIMP || 0 }, SELL('GOLD', 60)],
  },
  fight: {
    name: 'Flint Fight',
    tag: 'Versus',
    sky: GREY,
    w: 960,
    h: 500,
    desc: 'Flints rain from the sky. Three lives each. Last crew standing wins. Alone, you face the locals.',
    melee: 1,
    solo: 0,
    coins: 0,
    ground: (x) => 250 + rough(x, 81, 40) + bump(x, 480, 150, 110) - bump(x, 190, 120, 50) - bump(x, 770, 120, 50),
    top: TURF,
    deposits: [
      [ROCK, 18, 14, 0.1, 1],
      [GRANITE, 7, 12, 0.3, 1],
      [SAND, 6, 9, 0.05, 0.6],
      [AIR, 9, 16, 0.12, 0.8, 3, 1],
      [GOLD, 3, 6, 0.3, 0.8],
    ],
    carve() {
      fillLake(370, 590, 318);
    },
    setup() {
      plant(14, [0, 1, 2], 20, W - 20);
      fishIn(3, 380, 580, 324, 400);
      seedStuff({ FLINT: 30, SFLINT: 5, TFLINT: 8, ROCK: 24, LOAM: 10 });
      G.teams.forEach((t, k) => {
        const x = [150, 810, 330, 640][k];
        newCrew(t, x, topY(x), { col: t, shield: 60 });
      });
      for (let k = 0; k < 12; k++) {
        const x = rr(40, W - 40);
        spawn('FLINT', x, topY(x), { safe: 1 });
      }
    },
    goals: () => [],
  },
  free: {
    name: 'Endless Dig',
    tag: 'Sandbox',
    sky: BLUE,
    w: 2200,
    h: 1000,
    desc: 'A new valley every time. No goals, no hurry.',
    start: 700,
    crew: 4,
    coins: 120,
    rain: 0.4,
    storm: 0.6,
    meteors: 0.15,
    random: 1,
    ground(x) {
      const s = this.seed;
      return flat(300 + rough(x / 2.4, s, 170) + rough(x, s + 1, 40), 290, x, 580, 940, 110);
    },
    top: TURF,
    deposits: [
      [ROCK, 60, 24, 0.05, 1, 2, 1],
      [GRANITE, 14, 22, 0.5, 1, 3, 1],
      [SAND, 10, 12, 0.04, 0.6, 3, 1],
      [COAL, 18, 13, 0.08, 0.9, 3, 1],
      [SULF, 11, 8, 0.15, 0.9],
      [ORE, 22, 14, 0.1, 0.95],
      [GOLD, 20, 13, 0.08, 0.95],
      [CRYS, 9, 7, 0.6, 0.98],
      [AIR, 24, 24, 0.15, 0.95, 3, 1],
      [AIR, 7, 20, 0.3, 0.9, 3, 1, WATER],
      [AIR, 3, 14, 0.4, 0.8, 3, 1, OIL],
      [AIR, 4, 18, 0.85, 0.98, 4, 1, LAVA],
      [AIR, 5, 11, 0.4, 0.8, 2, 1, GAS],
    ],
    carve() {
      let lx = 1100,
        ly = 0;
      for (let x = 1000; x < W - 100; x += 10) {
        const y = topY(x);
        if (y > ly) {
          ly = y;
          lx = x;
        }
      }
      fillLake(lx - 220, lx + 220, ly - 46);
      this.lake = [lx - 200, lx + 200, ly - 40, ly + 10];
    },
    setup() {
      camp(700, 4, goodsStart);
      plant(44, [0, 1, 2, 3], 20, W - 20, [[660, 800]]);
      spawn('LORRY', 792, topY(792));
      fishIn(6, ...this.lake);
      batsIn(8);
      seedStuff({ FLINT: 60, ROCK: 60, LOAM: 30, GOLD: 20, TFLINT: 10, SFLINT: 4, COAL: 12, ORE: 12, SULF: 8 });
      for (let k = 0; k < 6; k++) spawn('MOP', rr(100, W - 100), 60, {});
    },
    goals: () => [],
  },
};
const ORDER = ['first', 'vale', 'crag', 'deep', 'ember', 'mops', 'isles', 'fight', 'free', 'claim', 'colony'],
  SHOWN = ['first', 'vale', 'colony', 'claim', ...ORDER.slice(2, -2)]; // the fixed maps are drawn from their place in ORDER

// --------------------------------------------------------------- lessons
const me = () => O(G.players[0].cur) || {};
const touching = (c, m) => {
  for (let y = -20; y <= 3; y += 2) for (const x of [-12, -8, 0, 8, 12]) if (matAt(floor(c.x + x), floor(c.y + y)) === m) return true;
  return false;
};
const TUTOR = [
  { t: 'Walk over to the trees on the right.', k: 'move', at: [330, 0], ok: () => me().x > 318 },
  { t: 'Face the tree and hold {dig} to fell it.', k: 'dig', at: [345, 0], ok: () => G.stats.trees > 0 || G.stats.got.WOOD },
  { t: 'Walk into the cliff. Miners climb by themselves.', k: 'move', at: [408, 0], ok: () => me().x > 430 && me().y < 160 },
  {
    t: 'Go on to the right. Hold {dig} and aim down to tunnel to the red flints.',
    k: 'dig',
    at: [660, 226],
    ok: () => (G.stats.got.FLINT || 0) >= 2,
  },
  {
    t: 'Keep digging down and right until something stops your pick.',
    k: 'dig',
    at: [742, 258],
    ok: () => touching(me(), GOLD) || (G.stats.got.GOLD || 0) > 0,
  },
  {
    t: 'Gold! Back up a few steps, face it and tap {throw}. Flints explode on impact.',
    k: 'throw',
    at: [760, 260],
    ok: () => (G.stats.blasts > 0 && objs.some((o) => o.id === 'GOLD')) || (G.stats.got.GOLD || 0) > 0,
  },
  {
    t: 'Walk over the nuggets to pick them up. Another flint brings down more.',
    k: 'move',
    at: [760, 260],
    ok: () => me().inv && (invCount(me(), 'GOLD') >= 1 || (G.stats.sold.GOLD || 0) > 0),
  },
  {
    t: 'Climb out and carry the gold home. Stand at the door and press {use}.',
    k: 'use',
    at: [150, 0],
    ok: () => (G.stats.sold.GOLD || 0) > 0,
  },
  {
    t: 'Sold! Open Stock and take the construction kit, wood and copper bars.',
    k: 'use',
    at: [150, 0],
    ok: () => (me().inv && invCount(me(), 'KIT') > 0) || objs.some((o) => o.id === 'ELEVATOR'),
  },
  {
    t: 'Leave the hut and walk right. Press {item} to unpack the kit and place a lift past the windmill.',
    k: 'item',
    at: [312, 0],
    ok: () => objs.some((o) => o.id === 'ELEVATOR'),
  },
  {
    t: 'Hold {dig} at the site to build. Fetch missing wood and copper bars from the hut.',
    k: 'dig',
    at: [312, 0],
    ok: () => G.stats.built.ELEVATOR > 0,
  },
  { t: 'Step on the cage, press {use} and steer down.', k: 'use', btn: 'Drive lift', at: [312, 0], ok: () => plats.some((p) => p.y > 340) },
  { t: 'The cage broke through. Get off and collect three crystals.', k: 'move', at: [330, 398], ok: () => (G.stats.got.CRYS || 0) >= 3 },
];

// ------------------------------------------------------------ game state
const GAME = {
  hostile(a, b) {
    return this.melee ? a !== b : a !== b && a !== undefined && b !== undefined && a !== null && b !== null && (a > 5 || b > 5);
  },
  isPlayer(c) {
    return this.players.some((p) => p.cur === c.u);
  },
  controlled(c) {
    return this.players.some((p) => p.cur === c.u);
  },
  onDeath(c) {
    const p = this.players.find((q) => q.cur === c.u);
    if (p) UI.closeMenu(p);
    if (this.melee) {
      this.lives[c.team]--;
      if (this.lives[c.team] > 0) this.respawn.push({ team: c.team, at: tick + 70, p: p ? p.i : -1, name: c.name });
      else if (p) say(c.team, 'Out of lives');
      return;
    }
    if (p) {
      const n = nextCrew(p, 1);
      if (n) selectCrew(p, n);
      else this.respawn.push({ team: c.team, at: tick + 80, p: p.i });
    }
  },
  onEnter(c, b) {
    const p = this.players.find((q) => q.cur === c.u);
    if (p) UI.building(p, c, b);
  },
  openBuild(c) {
    const p = this.players.find((q) => q.cur === c.u);
    if (p) UI.buildMenu(p, c);
  },
  openSpan(c) {
    const p = this.players.find((q) => q.cur === c.u);
    if (p) {
      p.span = { t: c.in.y || null };
      p.sy = c.in.y;
      UI.refresh();
    }
  },
  openCargo(c, v) {
    const p = this.players.find((q) => q.cur === c.u);
    if (p) UI.cargo(p, c, v);
  },
  menuOpen(c) {
    const p = this.players.find((q) => q.cur === c.u);
    return !!(p && p.menu);
  },
};
function nextCrew(p, dir = 1) {
  const L = objs.filter((c) => c.id === 'CREW' && alive(c) && c.team === p.team && !G.players.some((q) => q !== p && q.cur === c.u));
  if (!L.length) return null;
  const i = L.findIndex((c) => c.u === p.cur);
  if (i < 0) return L[0];
  return L.length > 1 ? L[(i + dir + L.length) % L.length] : null;
}
function selectCrew(p, c) {
  UI.closeMenu(p);
  const o = O(p.cur);
  if (o) {
    o.in = blankIn();
    o.charge = 0;
    o.path = null;
    o.wait = 0;
  }
  if (c.nap) getUp(c);
  p.cur = c.u;
  c.path = null;
  c.only = null;
  c.in = blankIn();
  p.menu = null;
  p.place = null;
  p.span = null;
  c.mark = tick + 40;
  if (c.inside) {
    const b = O(c.inside);
    if (b) UI.building(p, c, b);
  }
  UI.refresh();
}
function say(team, t) {
  if (!G) return;
  G.log.push({ t, at: tick, team });
  if (G.log.length > 5) G.log.shift();
}

const newState = () => ({ home: {}, roofs: [], rails: [], orders: [], deals: 0, town: 0, deepest: 0, banner: null, wave: null, down: [] }); // older saves do not have these
function newGame(id, o = {}) {
  const S = SCEN[id];
  S.seed = o.seed || (S.random ? 1 + floor(Math.random() * 1e8) : 1000 + ORDER.indexOf(id) * 77);
  objs = [];
  byId = new Map();
  uidN = 1;
  plats = [];
  parts = [];
  drops = [];
  burning = [];
  burnT.clear();
  decos = [];
  tick = 0;
  const two = o.players === 2,
    melee = !!S.melee,
    plus = S.plusOnly ? true : o.plus !== false;
  G = Object.assign(Object.create(GAME), {
    v: 3,
    id,
    seed: S.seed,
    plus,
    melee,
    wealth: [S.coins, 0, 0, 0, 0, 0],
    lines: [],
    wind: 10,
    rain: 0,
    rainT: 0,
    time: 0.3,
    skill: o.skill ?? 0.8,
    maxTrees: 40,
    log: [],
    respawn: [],
    hostileNear: melee ? 1 : 0,
    ...newState(),
    stats: { blasts: 0, trees: 0, dug: 0, earned: 0, pumped: 0, sold: {}, made: {}, built: {}, got: {} },
    lives: [3, 3, 3, 3, 3],
    teams: [],
    players: [{ i: 0, team: 0 }].concat(two ? [{ i: 1, team: melee ? 1 : 0 }] : []),
  });
  Object.defineProperty(G, 'S', { value: S, enumerable: false });
  for (const p of G.players) Object.assign(p, { cur: 0, cam: { x: 0, y: 0 }, vw: 400, vh: 240, menu: null, place: null });
  G.teams = melee ? [0, 1].concat(two ? (o.bots ? [2] : []) : [2]).slice(0, 4) : [0];
  if (S.looks) G.hide = 1;
  setVeil(S, G.hide);
  genLand(S);
  for (let k = 0; k < 1400 && qn; k++) stepFlow();
  S.setup();
  srand(S.seed + 99);
  dress(S.top === TURF);
  pathInit();
  for (const c of objs)
    if (D(c).kind === 'building' && c.con >= 100) decos = decos.filter((d) => abs(d[0] - c.x) > D(c).w / 2 + 3 || abs(d[1] - c.y) > 14);
  if (!melee && S.start && id !== 'first') {
    const w = objs.find((o2) => o2.id === 'WINDMILL');
    if (w) G.stats.built = {};
  }
  G.goals = S.goals();
  if (S.dim) G.time = 0.74;
  if (S.noon) G.time = 0.35;
  for (const p of G.players) {
    const c = objs.find((q) => q.id === 'CREW' && q.team === p.team && !G.players.some((z) => z.cur === q.u));
    if (c) p.cur = c.u;
  }
  for (let k = 0; k < (S.top ? 5 : 0); k++) spawn('BIRD', rr(50, W - 50), rr(40, 150), { hp: 6 });
  for (const p of G.players) snapCam(p);
  if (!plus)
    for (const q of objs)
      if (q.bag) {
        delete q.bag.ROPE;
        delete q.bag.LAMP;
      }
  G.stats.got = {};
  G.stats.trees = 0;
  sortGear();
}
function snapCam(p) {
  const c = O(p.cur);
  if (c) {
    p.cam.x = c.x - p.vw / 2;
    p.cam.y = c.y - 14 - p.vh / 2;
  }
}

// ----------------------------------------------------------- one tick
function stepGame() {
  tick++;
  for (const o of objs) {
    o.px = o.x;
    o.py = o.y;
  }
  pathBudget = 2;
  stepWeather();
  stepPower();
  for (const p of plats) if (!p.gone) stepCase(p);
  plats = plats.filter((p) => !p.gone);
  const L = objs.length;
  for (let i = 0; i < L; i++) {
    const o = objs[i];
    if (o.gone) continue;
    const d = DEF[o.id];
    if (o.cont) {
      if (o.fuse && --o.fuse <= 0) {
        const c = O(o.cont);
        if (c) {
          c.inv = c.inv.filter((q) => q !== o);
          c.sel = 0;
          o.cont = 0;
          o.x = c.x;
          o.y = c.y - 6;
          burst(o);
        }
      }
      continue;
    }
    switch (d.kind) {
      case 'item':
        if (o.id === 'MOP') stepMop(o);
        if (!o.gone) stepItem(o, d);
        break;
      case 'crew':
        if (alive(o) && !G.isPlayer(o)) {
          if (G.melee) rival(o);
          else brain(o);
        }
        stepCrew(o);
        break;
      case 'building':
        stepBuilding(o, d);
        break;
      case 'vehicle':
        if (o.run) stepTrain(o);
        stepVehicle(o, d);
        break;
      case 'gear':
        stepGear(o);
        break;
      case 'flyer':
        stepFlyer(o, d);
        break;
      case 'digger':
        if (o.fire) o.fire = 0;
        stepDigger(o, d);
        break;
      case 'tree':
        stepTree(o, d);
        break;
      case 'animal':
        stepAnimal(o);
        break;
      case 'chunk':
        stepChunk(o);
        break;
      case 'meteor':
        stepMeteor(o);
        break;
    }
  }
  if (isVoid()) stepVoid();
  // Resting items that are never on the grid keep the list compact.
  if (tick % 4 === 0) objs = objs.filter((o) => !o.gone);
  stepFlow();
  stepBurn();
  stepFx();
  stepDeco();
  if (G.plus) stepClaim();
  if (G.plus && !G.S.noon) G.time = (G.time + 1 / 21000) % 1;
  for (let i = G.respawn.length - 1; i >= 0; i--) {
    const r = G.respawn[i];
    if (tick >= r.at) {
      G.respawn.splice(i, 1);
      reviveFor(r);
    }
  }
  if (tick % 50 === 0) trimBought();
  if (G.melee) stepMelee();
  else if (tick % 12 === 0) stepGoals();
}
// Whatever reaches the bottom of the sky is gone. Pump hoses are reeled back in, a pump is useless without them.
function stepVoid() {
  for (const o of objs) {
    if (o.gone || o.cont || o.y < H - 2) continue;
    const k = D(o).kind,
      pump = (o.id === 'INTAKE' || o.id === 'OUTLET') && O(o.of);
    if (pump) {
      o.x = o.px = pump.x;
      o.y = o.py = pump.y - 4;
      o.vx = o.vy = 0;
      o.rest = false;
    } else if (k === 'crew') {
      if (alive(o)) hurt(o, 999, -1, 'fall');
      else kill(o);
    } else if (k === 'item' || k === 'vehicle' || k === 'digger') kill(o);
  }
}
function reviveFor(r) {
  if (G.melee) {
    let x = 0;
    for (let t = 0; t < 60; t++) {
      x = rr(60, W - 60);
      const y = topY(x);
      if (!LIQ[matAt(x, y - 3)] && y > 60 && !objs.some((o) => o.id === 'CREW' && alive(o) && abs(o.x - x) < 120)) break;
    }
    const c = newCrew(r.team, x, topY(x), { col: r.team, name: r.name, shield: tick + 70 });
    if (r.p >= 0) selectCrew(G.players[r.p], c);
    return;
  }
  const b = baseOf(r.team),
    p = G.players[r.p],
    free = p && nextCrew(p);
  if (free) {
    selectCrew(p, free);
    return;
  }
  // The other player is still on their feet: wait for a hut, or for coins.
  if ((!b || (!G.plus && G.wealth[r.team] < 25)) && objs.some((c) => c.id === 'CREW' && c.team === r.team && alive(c))) {
    if (!r.told) say(r.team, 'Player ' + (r.p + 1) + (b ? ' returns once there are 25 coins' : ' returns once there is a hut'));
    r.told = 1;
    r.at = tick + 80;
    G.respawn.push(r);
    return;
  }
  if (!b) {
    endGame(false, 'No crew and no hut left.');
    return;
  }
  if (G.wealth[r.team] >= 25) G.wealth[r.team] -= 25;
  else if (!G.plus) {
    endGame(false, 'No crew left, and no coins to hire anyone.');
    return;
  } else G.wealth[r.team] = 0;
  const c = newCrew(r.team, b.x, b.y);
  if (p) selectCrew(p, c);
  say(r.team, c.name + ' joins the crew');
}
function stepMelee() {
  if (tick % 110 === 0 && objs.filter((o) => o.id === 'FLINT' && !o.stuck && !o.cont).length < 16)
    spawn(rnd() < 0.12 ? 'SFLINT' : rnd() < 0.2 ? 'TFLINT' : 'FLINT', rr(30, W - 30), 4, { safe: 1, vx: rr(-1, 1) });
  if (tick % 700 === 0) spawn('BREAD', rr(60, W - 60), 4);
  for (const o of objs) if (o.id === 'CREW' && alive(o) && o.y > H - 4) hurt(o, 999);
  if (G.over) return;
  const live = G.teams.filter((t) => G.lives[t] > 0);
  if (live.length > 1) return;
  const w = live[0],
    mine = G.players.find((p) => p.team === w);
  if (!G.overT) G.overT = tick + 60;
  if (tick < G.overT) return;
  endGame(
    !!mine,
    mine ? (G.players.length > 1 ? 'Player ' + (mine.i + 1) + ' wins the fight.' : 'You outlasted them all.') : 'The locals win this one.',
  );
}
function stepGoals() {
  const S = G.S;
  if (G.id === 'first' && G.tut < TUTOR.length) {
    if (TUTOR[G.tut].ok()) {
      G.tut++;
      snd('goal');
    }
    // Wasted every flint? The lesson goes on anyway.
    const c = me();
    if (
      G.tut === 5 &&
      tick % 60 === 0 &&
      c.inv &&
      !c.inside &&
      c.inv.length < slots(c) &&
      !invCount(c, 'FLINT') &&
      !objs.some((o) => (o.id === 'FLINT' && !o.stuck && !o.cont) || o.id === 'GOLD')
    ) {
      give(c, 'FLINT');
      sayC(c, 'One more in my pocket');
      UI.refresh();
    }
  }
  if (G.over || !G.goals.length) return;
  if (S.fail) {
    const f = S.fail();
    if (f && tick > 60) return endGame(false, f);
  }
  for (const g of G.goals)
    if (!g.done && g.f() >= g.n) {
      g.done = 1;
      if (!g.hide) {
        say(0, 'Done: ' + g.t);
        snd('goal');
      }
    }
  if (G.goals.every((g) => g.done))
    endGame(true, G.id === 'first' ? 'That is the whole trade. Copper Vale is waiting.' : 'All goals reached.');
}
function endGame(win, text) {
  if (G.over) return;
  G.over = win ? 1 : 2;
  if (win && !G.melee) {
    const k = store('done') || {};
    const s = round(tick / TPS);
    if (!k[G.id] || k[G.id] > s) k[G.id] = s;
    store('done', k);
  }
  snd(win ? 'win' : 'lose');
  UI.end(win, text);
}
