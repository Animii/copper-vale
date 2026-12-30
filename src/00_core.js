'use strict';
// ---------------------------------------------------------------- helpers
const { abs, min, max, floor, round, ceil, sin, cos, sqrt, hypot, atan2, sign, PI } = Math;
const TAU = PI * 2;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
let _seed = 1;
const srand = (s) => {
  _seed = s >>> 0 || 1;
};
function rnd() {
  _seed = (_seed + 0x6d2b79f5) | 0;
  let t = Math.imul(_seed ^ (_seed >>> 15), 1 | _seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const ri = (n) => floor(rnd() * n);
const rr = (a, b) => a + rnd() * (b - a);
const pick = (a) => a[ri(a.length)];
function hash(x, y = 0, s = 0) {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
const smooth = (t) => t * t * (3 - 2 * t);
// Value noise on a lattice that repeats every `p` cells, so textures tile.
function noise(x, y, p = 1 << 20, s = 0) {
  const x0 = floor(x),
    y0 = floor(y),
    u = smooth(x - x0),
    v = smooth(y - y0);
  const m = (a) => ((a % p) + p) % p;
  const a = hash(m(x0), m(y0), s),
    b = hash(m(x0 + 1), m(y0), s);
  const c = hash(m(x0), m(y0 + 1), s),
    d = hash(m(x0 + 1), m(y0 + 1), s);
  return lerp(lerp(a, b, u), lerp(c, d, u), v);
}
function worley(x, y, p, s) {
  const x0 = floor(x),
    y0 = floor(y);
  const m = (a) => ((a % p) + p) % p;
  let f1 = 9,
    f2 = 9,
    id = 0;
  for (let j = -1; j < 2; j++)
    for (let i = -1; i < 2; i++) {
      const a = m(x0 + i),
        b = m(y0 + j);
      const d = hypot(x0 + i + hash(a, b, s) - x, y0 + j + hash(a, b, s + 9) - y);
      if (d < f1) {
        f2 = f1;
        f1 = d;
        id = hash(a, b, s + 5);
      } else if (d < f2) f2 = d;
    }
  return [f1, f2, id];
}
const shade = (c, l) => (min(255, ((c >> 16) & 255) * l) << 16) | (min(255, ((c >> 8) & 255) * l) << 8) | min(255, (c & 255) * l);
const mix = (a, b, t) =>
  (lerp((a >> 16) & 255, (b >> 16) & 255, t) << 16) | (lerp((a >> 8) & 255, (b >> 8) & 255, t) << 8) | lerp(a & 255, b & 255, t);
const css = (c) => '#' + (c & 0xffffff).toString(16).padStart(6, '0');
const abgr = (c, a = 255) => ((a << 24) | ((c & 255) << 16) | (c & 0xff00) | ((c >> 16) & 255)) >>> 0;

// -------------------------------------------------------------- materials
const AIR = 0,
  EARTH = 1,
  SAND = 2,
  ROCK = 3,
  GRANITE = 4,
  GOLD = 5,
  ORE = 6,
  COAL = 7,
  SULF = 8,
  CRYS = 9,
  LOAM = 10,
  ICE = 11,
  SNOW = 12,
  TURF = 13,
  IRON = 14,
  LODE = 15,
  MIXC = 16,
  MIXI = 17,
  MIXG = 18,
  GRAVEL = 19,
  WATER = 20,
  LAVA = 21,
  OIL = 22,
  GAS = 23,
  NM = 24;
const SOLID = new Uint8Array(NM),
  LIQ = new Uint8Array(NM),
  DIGF = new Uint8Array(NM),
  BLASTF = new Uint8Array(NM),
  MOVER = new Uint8Array(NM),
  DENS = new Uint8Array(NM);
// Rock with a little metal in it, and the pure ore it comes from.
const MIXED = [MIXC, MIXI, MIXG],
  PURE = { [MIXC]: ORE, [MIXI]: IRON, [MIXG]: GOLD },
  MIXOF = { [ORE]: MIXC, [IRON]: MIXI, [GOLD]: MIXG };
const pureOf = (m) => PURE[m] || m;
// What the lift grinds its way through.
const ROCKY = new Uint8Array(NM);
for (const m of [ROCK, ...MIXED]) ROCKY[m] = 1;
for (const m of [EARTH, SAND, ROCK, GRANITE, GOLD, ORE, COAL, SULF, CRYS, LOAM, ICE, SNOW, TURF, IRON, LODE, ...MIXED, GRAVEL]) {
  SOLID[m] = 1;
  DENS[m] = 50;
}
for (const m of [WATER, LAVA, OIL]) LIQ[m] = 1;
DENS[WATER] = 25;
DENS[LAVA] = 30;
DENS[OIL] = 20;
DENS[GAS] = 1;
// A pick goes through soft ground. Everything worth money needs an explosion.
for (const m of [EARTH, SAND, COAL, SULF, LOAM, ICE, SNOW, TURF, GRAVEL]) DIGF[m] = 1;
for (const m of [EARTH, SAND, ROCK, GOLD, ORE, COAL, SULF, CRYS, LOAM, ICE, SNOW, TURF, IRON, LODE, ...MIXED, GRAVEL]) BLASTF[m] = 1;
for (const m of [SAND, SNOW, GRAVEL, WATER, LAVA, OIL, GAS]) MOVER[m] = 1;
const MATNAME = {
  1: 'Earth',
  2: 'Sand',
  3: 'Rock',
  4: 'Granite',
  5: 'Gold',
  6: 'Copper ore',
  7: 'Coal',
  8: 'Sulphur',
  9: 'Crystal',
  10: 'Loam',
  11: 'Ice',
  12: 'Snow',
  13: 'Turf',
  14: 'Iron ore',
  15: 'Sun gold',
  16: 'Copper rock',
  17: 'Iron rock',
  18: 'Gold rock',
  19: 'Gravel',
  20: 'Water',
  21: 'Lava',
  22: 'Oil',
  23: 'Firedamp',
};
// Cells removed per loose object.
const YIELD_BLAST = {
  [GOLD]: ['GOLD', 75],
  [ROCK]: ['ROCK', 110],
  [ORE]: ['ORE', 90],
  [COAL]: ['COAL', 200],
  [SULF]: ['SULF', 110],
  [CRYS]: ['CRYS', 100],
  [IRON]: ['IRON', 90],
  [LODE]: ['SUNG', 110],
  [MIXC]: ['RUBC', 90],
  [MIXI]: ['RUBI', 90],
  [MIXG]: ['RUBG', 90],
};
const YIELD_DIG = { [COAL]: ['COAL', 230], [SULF]: ['SULF', 170] };

// --------------------------------------------------------------- textures
const TS = 128,
  TEX = [],
  TUNNEL = 0;
function buildTextures() {
  const make = (fn) => {
    const t = new Uint32Array(TS * TS);
    for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) t[x + y * TS] = abgr(fn(x, y));
    return t;
  };
  const n = (x, y, size, s) => noise(x / size, y / size, TS / size, s);
  const g = (x, y, s) => hash(x, y, s) - 0.5;
  const soil = (x, y, s) => n(x, y, 16, s) * 0.5 + n(x, y, 8, s + 1) * 0.3 + n(x, y, 4, s + 2) * 0.2;
  TEX[TUNNEL] = make((x, y) => shade(0x4b3626, 0.66 + soil(x, y, 70) * 0.5 + g(x, y, 3) * 0.1));
  TEX[EARTH] = make((x, y) => {
    let l = 0.72 + soil(x, y, 1) * 0.55 + g(x, y, 1) * 0.16;
    const p = worley(x / 16, y / 16, 8, 44);
    if (p[0] < 0.13) l *= p[2] > 0.5 ? 1.22 : 0.74;
    return shade(mix(0x8d6a43, 0x9c7a55, n(x, y, 32, 6)), l);
  });
  TEX[TURF] = make((x, y) => shade(mix(0x5f8f2e, 0x7da83a, n(x, y, 8, 5)), 0.8 + hash(x, y, 2) * 0.42));
  TEX[LOAM] = make((x, y) => shade(0xa5713c, 0.8 + n(x, y, 8, 3) * 0.28 + g(x, y, 4) * 0.1 - (y % 5 === 0 ? 0.13 : 0)));
  TEX[SAND] = make((x, y) => shade(0xd9bf83, 0.82 + n(x, y, 16, 9) * 0.22 + g(x, y, 5) * 0.16));
  const stone = (base, s, k) => (x, y) => {
    const [a, b, id] = worley(x / k, y / k, TS / k, s);
    let l = 0.7 + id * 0.24 + n(x, y, 4, s) * 0.2 + g(x, y, s) * 0.12 + (0.5 - a) * 0.2;
    if (b - a < 0.09) l *= 0.68;
    return shade(base, l);
  };
  TEX[ROCK] = make(stone(0x8c8d93, 21, 16));
  // The same stone with grains of metal in it.
  const flecked = (base, dark, light, s) => {
    const bare = stone(base, 21, 16);
    return make((x, y) => {
      const [a, , id] = worley(x / 8, y / 8, 16, s);
      if (id < 0.52 || a > 0.3 + (id - 0.52) * 0.35) return bare(x, y);
      return shade(id > 0.78 ? light : dark, 1.05 - a * 0.9 + g(x, y, s) * 0.2);
    });
  };
  TEX[MIXC] = flecked(0x86848a, 0xa9563a, 0xe8813f, 59);
  TEX[MIXI] = flecked(0x7d7e86, 0x8a4f3c, 0xa9bbd6, 67);
  TEX[MIXG] = flecked(0x86878d, 0xd99c14, 0xffd23f, 61);
  TEX[GRAVEL] = make((x, y) => {
    const [a, b, id] = worley(x / 4, y / 4, 32, 71);
    return shade(mix(0x77787f, 0x9b958c, id), 0.74 + (1 - a) * 0.4 - (b - a < 0.16 ? 0.26 : 0));
  });
  TEX[GRANITE] = make(stone(0x565a66, 24, 16));
  const crumb = (s, col, lo) =>
    make((x, y) => {
      const [a, b, id] = worley(x / 8, y / 8, 16, s);
      let l = lo + (1 - a) * 0.4 + g(x, y, s) * 0.2;
      if (b - a < 0.12) l *= 0.68;
      return shade(col(id), l);
    });
  TEX[GOLD] = crumb(31, (id) => mix(0xd99c14, 0xf6c92f, id), 0.62);
  TEX[ORE] = crumb(37, (id) => (id > 0.55 ? 0xd2733c : id > 0.3 ? 0xa9563a : 0x8d5a4a), 0.64);
  TEX[IRON] = crumb(43, (id) => (id > 0.6 ? 0x8fa0b8 : id > 0.28 ? 0x66738a : 0x8a4f3c), 0.62);
  TEX[LODE] = make((x, y) => {
    const [a, b, id] = worley(x / 8, y / 8, 16, 47);
    let l = 0.82 + (1 - a) * 0.42 + g(x, y, 47) * 0.16;
    if (b - a < 0.1) l *= 0.76;
    if (hash(x, y, 48) > 0.975) l = 1.7;
    return shade(mix(0xffb52e, 0xfff0a0, id), l);
  });
  TEX[COAL] = make((x, y) => {
    const [a, b, id] = worley(x / 8, y / 8, 16, 41);
    let l = 0.75 + id * 0.5 + g(x, y, 9) * 0.3;
    if (b - a < 0.14) l *= 0.6;
    if (hash(x, y, 77) > 0.985) l = 2.6;
    return shade(0x3a373e, l);
  });
  TEX[SULF] = make((x, y) => shade(mix(0x9ea33c, 0xc9cf55, n(x, y, 8, 12)), 0.74 + n(x, y, 4, 13) * 0.3 + g(x, y, 10) * 0.2));
  TEX[CRYS] = make((x, y) => {
    const [a, b, id] = worley(x / 8, y / 16, 16, 51);
    return shade(mix(0x4aa3cf, 0xb7ecff, id), 0.66 + (b - a) * 0.5 + (hash(x, y, 71) > 0.98 ? 0.6 : 0));
  });
  TEX[ICE] = make((x, y) => shade(mix(0x9fcbe6, 0xd6f0fb, n(x, y, 16, 14)), 0.9 + g(x, y, 11) * 0.06 + ((x + y * 2) % 32 === 0 ? 0.1 : 0)));
  TEX[SNOW] = make((x, y) => shade(0xeef3fa, 0.9 + n(x, y, 8, 15) * 0.1 + g(x, y, 12) * 0.05));
  TEX[WATER] = make((x, y) => shade(0x2f6cc0, 0.9 + n(x, y, 16, 16) * 0.14 + g(x, y, 13) * 0.05));
  TEX[LAVA] = make((x, y) => {
    const v = n(x, y, 16, 17) * 0.6 + n(x, y, 8, 18) * 0.4;
    return shade(mix(0xc62a06, 0xffc02a, smooth(clamp(v * 1.7 - 0.45, 0, 1))), 0.95 + g(x, y, 14) * 0.12);
  });
  TEX[OIL] = make((x, y) => shade(0x2a2430, 0.85 + n(x, y, 16, 19) * 0.4 + g(x, y, 15) * 0.1));
  TEX[GAS] = make((x, y) => shade(0x9fbf6a, 0.8 + n(x, y, 16, 20) * 0.4));
}
