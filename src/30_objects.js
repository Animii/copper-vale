// --------------------------------------------------------------- objects
// Everything in the valley is an object: a lump of coal, a tree, a hut, a
// miner. References between objects are ids, so a save is plain data.
/* exported G, tick, objs, byId, parts, drops -- other files assign them */
let G = null,
  tick = 0,
  objs = [],
  byId = new Map(),
  uidN = 1,
  plats = [];
const GRAV = 0.2,
  TPS = 1000 / 28;
const O = (u) => (u ? byId.get(u) || null : null);
const D = (o) => DEF[o.id];
const DEF = {};
const def = (id, d) => {
  DEF[id] = { id, kind: 'item', w: 6, h: 6, mass: 10, value: 0, ...d };
};

// What you carry. Prices are in coins.
def('ROCK', { name: 'Rock', value: 1, auto: 0, desc: 'Building stone. Hurts when thrown.' });
def('GOLD', { name: 'Gold nugget', value: 5, desc: 'Sells by itself when you bring it home.' });
def('ORE', { name: 'Copper ore', value: 3, h: 7, desc: 'Smelt it in a foundry.' });
def('COAL', { name: 'Coal', value: 2, h: 7, flam: 0.004, desc: 'Fuel for foundry, steam engine and mole.' });
def('SULF', { name: 'Sulphur', value: 3, flam: 0.01, desc: 'The lab turns it into explosives.' });
def('CRYS', { name: 'Crystal', value: 9, h: 9, desc: 'Rare. Worth a lot, needed for the mole.' });
def('WOOD', { name: 'Wood', value: 2, flam: 0.03, float: 1, desc: 'Building material. Burns and floats.' });
def('METAL', { name: 'Copper bar', value: 8, desc: 'Machines are made of this.' });
def('LOAM', { name: 'Loam', value: 3, auto: 0, use: 'Bridge', desc: 'Pack it into a bridge or a ramp.' });
def('FLINT', { name: 'Flint', value: 5, boom: 18, desc: 'Explodes on impact. Throw it, or drill it into ore.' });
def('TFLINT', { name: 'Terra flint', value: 6, h: 8, desc: 'Three second fuse. Clears a huge hole. Drill it into ore.' });
def('SFLINT', { name: 'Super flint', value: 12, h: 8, boom: 30, desc: 'A flint with a temper.' });
def('DYNA', { name: 'Dynamite', value: 8, h: 10, use: 'Light', desc: 'Set it down, light it, leave.' });
def('IRON', { name: 'Iron ore', value: 5, h: 7, desc: 'Smelt it into steel.' });
def('STEEL', { name: 'Steel bar', value: 12, desc: 'For rails and the ore train.' });
def('SUNG', { name: 'Sun gold', value: 20, h: 8, desc: 'From the very bottom. It is still warm.' });
def('RUBC', { name: 'Copper rubble', value: 1, auto: 0, w: 8, desc: 'Half of it is stone. A crusher gets the copper out.' });
def('RUBI', { name: 'Iron rubble', value: 2, auto: 0, w: 8, desc: 'Half of it is stone. A crusher gets the iron out.' });
def('RUBG', { name: 'Gold rubble', value: 2, auto: 0, w: 8, desc: 'Half of it is stone. A crusher gets the gold out.' });
def('GRAVEL', { name: 'Gravel', auto: 0, w: 8, use: 'Pour', desc: 'Fills a hole, or makes a ramp a lorry can climb.' });
def('KIT', { name: 'Construction kit', value: 15, use: 'Build', desc: 'Starts any building.' });
def('LINE', { name: 'Cable reel', value: 8, use: 'Connect', desc: 'Join two machines to share power.' });
def('BREAD', { name: 'Bread', value: 4, use: 'Eat', desc: 'Restores 50 health.' });
def('ROPE', { name: 'Grapple', value: 12, use: 'Hook', plus: 1, desc: 'Hook a wall or ceiling and swing.' });
def('MUSH', { name: 'Mushroom', value: 1, h: 7, colony: 1, desc: 'Grows in the dark. Fills a stomach, but nobody likes it raw.' });
def('STEW', { name: 'Stew', value: 3, colony: 1, desc: 'Warm, brown and good.' });
def('PLUNGER', {
  name: 'Blasting box',
  value: 14,
  h: 10,
  use: 'Set up',
  plus: 1,
  desc: 'Set it up, drill in as many charges as you like, then blast them all at once.',
});
def('PROP', { name: 'Pit prop', value: 2, use: 'Set up', plus: 1, claim: 1, desc: 'Holds the roof of a blasted room.' });
def('CHUTE', { name: 'Ore chute', value: 4, use: 'Lay', plus: 1, desc: 'Ore slides down by itself. Park a lorry under the end.' });
def('RAIL', { name: 'Rails', value: 4, use: 'Lay', plus: 1, claim: 1, desc: 'Track for the ore train.' });
def('LAMP', { name: 'Lamp', value: 4, h: 9, plus: 1, desc: 'Lights a tunnel wherever you leave it.' });
def('INTAKE', { name: 'Pump intake', value: 0, h: 9, mass: 20, desc: 'Drop it into the water.' });
def('OUTLET', { name: 'Pump outlet', value: 0, h: 9, mass: 20, desc: 'Water comes out here.' });
def('MOP', { name: 'Mopkin', value: 0, w: 10, h: 10, mass: 12, animal: 1, auto: 0, desc: 'Small, round, easily startled.' });
const BUY = [
  'FLINT',
  'TFLINT',
  'SFLINT',
  'DYNA',
  'WOOD',
  'METAL',
  'ROCK',
  'LOAM',
  'COAL',
  'KIT',
  'LINE',
  'BREAD',
  'ROPE',
  'LAMP',
  'PLUNGER',
  'PROP',
  'CHUTE',
  'RAIL',
  'LORRY',
];

// Vehicles
def('TRUNK', {
  name: 'Tree trunk',
  kind: 'vehicle',
  w: 34,
  h: 6,
  ww: 13,
  mass: 60,
  flam: 0.02,
  float: 1,
  desc: 'Drag it to a sawmill, or chop it up here.',
});
def('LORRY', {
  name: 'Lorry',
  kind: 'vehicle',
  w: 26,
  h: 18,
  ww: 8,
  mass: 75,
  value: 20,
  cap: 50,
  desc: 'Holds 50 items. Grab it, then open Cargo. Rides in a lift too.',
});
def('CATAPULT', {
  name: 'Catapult',
  kind: 'vehicle',
  w: 28,
  h: 18,
  ww: 9,
  mass: 60,
  value: 25,
  cap: 6,
  flam: 0.01,
  desc: 'Lobs whatever you load.',
});
def('BLIMP', {
  name: 'Blimp',
  kind: 'flyer',
  w: 70,
  h: 62,
  mass: 80,
  value: 90,
  cap: 30,
  seats: 3,
  flam: 0.02,
  desc: 'Flies. Carries three miners and 30 items.',
});
def('MOLE', {
  name: 'Mole',
  kind: 'digger',
  w: 34,
  h: 22,
  mass: 160,
  value: 110,
  cap: 40,
  seats: 1,
  plus: 1,
  desc: 'Bores wide tunnels through earth and rock. Ore and granite stop it. Burns coal.',
});
def('TRAIN', {
  name: 'Ore train',
  kind: 'vehicle',
  w: 28,
  h: 18,
  ww: 8,
  mass: 110,
  value: 80,
  cap: 60,
  plus: 1,
  claim: 1,
  desc: 'Runs on rails and takes the lift by itself. Scoops up what lies on the track.',
});
// Things that stand where you put them.
def('POST', { name: 'Pit prop', kind: 'gear', w: 4, h: 20 });
def('BOX', { name: 'Blasting box', kind: 'gear', w: 12, h: 14 });
def('SLIDE', { name: 'Ore chute', kind: 'gear', w: 10, h: 10 });
def('CASE', { name: 'Lift cage', kind: 'case', w: 28, h: 28, mass: 100 });
def('CHUNK', { name: 'Falling ground', kind: 'chunk' });
def('METEOR', { name: 'Meteor', kind: 'meteor', w: 12, h: 12 });
def('TREE', { name: 'Tree', kind: 'tree', flam: 0.012 });
def('BAT', { name: 'Cave bat', kind: 'animal', hp: 12 });
def('FISH', { name: 'Fish', kind: 'animal', hp: 6 });
def('BIRD', { name: 'Bird', kind: 'animal', hp: 6 });
def('CREW', { name: 'Miner', kind: 'crew', w: 10, h: 20, mass: 50 });

// Buildings. comp = materials for the site, door = entrance offset.
const bd = (id, d) => def(id, { kind: 'building', hp: 100, flam: 0.01, mass: 900, ...d });
bd('HUT', { name: 'Hut', w: 54, h: 46, door: 0, comp: { WOOD: 4, ROCK: 2 }, base: 1, desc: 'Home. Buy, sell, store and heal here.' });
bd('WINDMILL', { name: 'Windmill', w: 32, h: 60, comp: { WOOD: 4, METAL: 1 }, gen: 1, net: 1, desc: 'Power whenever the wind blows.' });
bd('SAWMILL', {
  name: 'Sawmill',
  w: 72,
  h: 50,
  door: -3,
  comp: { WOOD: 4, METAL: 2 },
  use: 20,
  net: 1,
  desc: 'Cuts five wood from every trunk. Needs power.',
});
bd('FOUNDRY', {
  name: 'Foundry',
  w: 68,
  h: 58,
  door: -15,
  comp: { ROCK: 5, WOOD: 3 },
  flam: 0.002,
  hp: 160,
  desc: 'Smelts copper bars from ore and coal.',
  make: [
    { out: 'METAL', n: 2, need: { ORE: 2, COAL: 1 }, t: 260, auto: 1 },
    { out: 'STEEL', n: 2, need: { IRON: 2, COAL: 1 }, t: 300, auto: 1 },
  ],
});
bd('CRUSHER', {
  name: 'Crusher',
  w: 70,
  h: 60,
  door: -10,
  comp: { WOOD: 4, METAL: 3 },
  use: 25,
  net: 1,
  plus: 1,
  claim: 1,
  mix: 1,
  flam: 0.004,
  hp: 140,
  desc: 'Breaks rubble into clean ore and gravel. Works down in the mine too. Needs power.',
});
bd('WORKSHOP', {
  name: 'Workshop',
  w: 74,
  h: 54,
  door: 18,
  comp: { WOOD: 5, METAL: 3 },
  use: 20,
  net: 1,
  desc: 'Builds vehicles, kits and tools. Needs power.',
  make: [
    { out: 'KIT', n: 1, need: { WOOD: 2, METAL: 1 }, t: 200 },
    { out: 'LINE', n: 1, need: { METAL: 1 }, t: 140 },
    { out: 'ROPE', n: 1, need: { WOOD: 1, METAL: 1 }, t: 160 },
    { out: 'LAMP', n: 3, need: { METAL: 1 }, t: 120 },
    { out: 'LORRY', n: 1, need: { METAL: 2 }, t: 320 },
    { out: 'CATAPULT', n: 1, need: { WOOD: 3, METAL: 1 }, t: 360 },
    { out: 'BLIMP', n: 1, need: { WOOD: 6, METAL: 4 }, t: 700 },
    { out: 'MOLE', n: 1, need: { METAL: 6, CRYS: 2 }, t: 800 },
    { out: 'PLUNGER', n: 1, need: { WOOD: 1, METAL: 1 }, t: 180 },
    { out: 'PROP', n: 4, need: { WOOD: 2 }, t: 120 },
    { out: 'CHUTE', n: 2, need: { WOOD: 2 }, t: 120 },
    { out: 'RAIL', n: 4, need: { STEEL: 1 }, t: 140 },
    { out: 'TRAIN', n: 1, need: { STEEL: 4, METAL: 2 }, t: 600 },
  ],
});
bd('ELEVATOR', {
  name: 'Lift',
  w: 38,
  h: 60,
  comp: { WOOD: 4, METAL: 2 },
  use: 25,
  net: 1,
  desc: 'Sinks its own shaft. Carries miners and lorries. Needs power.',
});
bd('DEPOT', {
  name: 'Depot',
  w: 60,
  h: 44,
  door: -17,
  comp: { WOOD: 5, ROCK: 3 },
  claim: 1,
  dock: 1,
  desc: 'Goes beside a shaft, down in the mine. Sends ore up with the lift. Supplies come down to it.',
});
bd('PUMP', {
  name: 'Pump',
  w: 28,
  h: 32,
  comp: { WOOD: 2, METAL: 2 },
  use: 22,
  net: 1,
  desc: 'Carry the intake into the water and the outlet away from it. Needs power.',
});
bd('STEAM', {
  name: 'Steam engine',
  w: 62,
  h: 52,
  door: -17,
  comp: { ROCK: 5, METAL: 3 },
  gen: 2,
  net: 1,
  flam: 0.002,
  hp: 160,
  desc: 'Burns coal or wood for steady power.',
});
bd('LAB', {
  name: 'Powder lab',
  w: 50,
  h: 60,
  door: -11,
  comp: { ROCK: 5, METAL: 2 },
  use: 15,
  net: 1,
  flam: 0.004,
  hp: 140,
  desc: 'Turns sulphur into explosives. Needs power.',
  make: [
    { out: 'FLINT', n: 4, need: { SULF: 1, ROCK: 1 }, t: 150 },
    { out: 'TFLINT', n: 3, need: { SULF: 1, COAL: 1 }, t: 170 },
    { out: 'SFLINT', n: 2, need: { SULF: 2, COAL: 1 }, t: 220 },
    { out: 'DYNA', n: 2, need: { SULF: 1, WOOD: 1 }, t: 180 },
  ],
});
bd('COTTAGE', { name: 'Cottage', w: 46, h: 42, comp: { WOOD: 4 }, town: 1, desc: 'Somebody lives here now.' });
bd('STORE', { name: 'Trading post', w: 62, h: 46, comp: { WOOD: 5 }, town: 1, desc: 'Pays better.' });
bd('TAVERN', { name: 'Tavern', w: 66, h: 56, comp: { WOOD: 6 }, town: 1, desc: 'Everybody sleeps better.' });
bd('HALL', { name: 'Town hall', w: 74, h: 84, comp: { ROCK: 8 }, town: 1, flam: 0.002, hp: 200, desc: 'It was a camp once.' });
// Furniture for a hall. `room` means it stands in a hall and nowhere else.
bd('BED', {
  name: 'Bed',
  w: 28,
  h: 14,
  comp: { WOOD: 2, METAL: 1 },
  room: 1,
  colony: 1,
  desc: 'One person sleeps here. Free beds bring newcomers.',
});
bd('LANTERN', {
  name: 'Lantern',
  w: 10,
  h: 34,
  comp: { METAL: 2 },
  room: 1,
  colony: 1,
  flam: 0.002,
  desc: 'Lights 11 m of the hall to either side. People sleep better in its light.',
});
bd('FARM', {
  name: 'Mushroom bed',
  w: 40,
  h: 14,
  comp: { WOOD: 3 },
  room: 1,
  colony: 1,
  desc: 'Three mushrooms every four minutes. With a kitchen that feeds five people.',
});
bd('KITCHEN', {
  name: 'Kitchen',
  w: 46,
  h: 38,
  comp: { ROCK: 4, METAL: 3 },
  room: 1,
  colony: 1,
  flam: 0.002,
  desc: 'Turns two mushrooms into three warm stews. People come here to eat.',
});
bd('SHELF', {
  name: 'Store',
  w: 42,
  h: 32,
  comp: { WOOD: 4, METAL: 2 },
  room: 1,
  colony: 1,
  desc: 'A second door to the stock of the hut. Saves the way up.',
});
const BUILDS = ['HUT', 'WINDMILL', 'SAWMILL', 'FOUNDRY', 'CRUSHER', 'ELEVATOR', 'DEPOT', 'WORKSHOP', 'PUMP', 'STEAM', 'LAB'];

function spawn(id, x, y, o = {}) {
  const n = { u: uidN++, id, x, y, vx: 0, vy: 0, px: x, py: y, ...o };
  if (DEF[id].cap || DEF[id].kind === 'building') n.bag = n.bag || {};
  if (DEF[id].kind === 'building') {
    n.hp = n.hp ?? DEF[id].hp;
    n.got = n.got || {};
    n.con = n.con ?? 100;
    n.team = n.team ?? 0;
  }
  objs.push(n);
  byId.set(n.u, n);
  return n;
}
const kill = (o) => {
  o.gone = true;
  byId.delete(o.u);
};
const bagN = (b) => {
  let n = 0;
  for (const k in b) n += b[k];
  return n;
};
const put = (b, id, n = 1) => {
  b[id] = (b[id] || 0) + n;
  if (b[id] <= 0) delete b[id];
};
const near = (o, x, y, r) => abs(o.x - x) <= r && abs(o.y - y) <= r;
const onPlat = (x, y) => {
  for (const p of plats) if (floor(p.y) === y && x >= floor(p.x) - 15 && x <= floor(p.x) + 15) return true;
  return false;
};
const gnd = (x, y) => solid(x, y) || (plats.length > 0 && onPlat(floor(x), floor(y)));

// --------------------------------------------------------------- effects
let parts = [],
  drops = [];
const dust = (x, y, c, vx = rr(-0.6, 0.6), vy = rr(-1.2, 0.2)) => {
  if (parts.length < 900) parts.push({ k: 0, x, y, vx, vy, c, l: 20 + ri(30) });
};
const smoke = (x, y, s = 2, tint = 0, vx = 0, vy = 0) => {
  if (parts.length < 900) parts.push({ k: 1, x, y, vx: vx + rr(-0.2, 0.2), vy: vy - rr(0.1, 0.5), s, l: 60 + ri(50), m: 110, tint });
};
const flame = (x, y, l = 14 + ri(12)) => {
  if (parts.length < 900) parts.push({ k: 2, x: x + rr(-2, 2), y, vx: 0, vy: -rr(0.1, 0.5), l, m: l, f: ri(4) });
};
const sparks = (x, y, n = 6, c = 0xffd27a) => {
  for (let i = 0; i < n; i++)
    if (parts.length < 900) parts.push({ k: 3, x, y, vx: rr(-2, 2), vy: rr(-2.4, 0.4), c: abgr(c), l: 8 + ri(12) });
};
const note = (x, y, t, c = '#ffe58a') => parts.push({ k: 4, x, y, vx: 0, vy: -0.5, t, c, l: 56, m: 56 });
const flash = (x, y, r) => parts.push({ k: 5, x, y, vx: 0, vy: 0, r, l: 5, m: 5 });
const pxs = (x, y, vx, vy, m) => {
  if (drops.length < 1500) drops.push({ x, y, vx, vy, m });
};
function heapUp(x, y) {
  // many grains land in the same tick, so each looks for the next free place above
  while (matAt(x, y) === GRAVEL) y--;
  if (!SOLID[matAt(x, y)]) return setM(x, y, GRAVEL);
  // the heap has reached the roof: on along under it, and down its side at the nearer end
  const ends = [-1, 1].map((d) => ({ x, y: y + 1, d }));
  for (let k = 0; k < 400; k++)
    for (const q of ends)
      if (underRoof(q)) {
        while (matAt(q.x, q.y + 1) === AIR) q.y++;
        return setM(q.x, q.y, GRAVEL);
      }
}
function underRoof(q) {
  // One step to the side, up or down with the roof. True where the heap ends, a wall stops it for good.
  if (!q.d) return false;
  q.x += q.d;
  for (let k = 0; k < 4 && matAt(q.x, q.y) !== GRAVEL && solid(q.x, q.y); k++) q.y++;
  while (matAt(q.x, q.y) === GRAVEL && (matAt(q.x, q.y - 1) === GRAVEL || !solid(q.x, q.y - 1))) q.y--;
  if (!solid(q.x, q.y)) return true;
  if (matAt(q.x, q.y) !== GRAVEL) q.d = 0;
  return false;
}
function stepFx() {
  let n = 0;
  for (const p of parts) {
    p.x += p.vx;
    p.y += p.vy;
    p.l--;
    if (p.k === 0 || p.k === 3) {
      p.vy += p.k ? 0.12 : 0.16;
      if (p.k === 0 && solid(p.x, p.y)) p.l = 0;
    } else if (p.k === 1) {
      p.vx += G.wind * 0.0009 * (under(p.x, p.y) ? 0.1 : 1) - p.vx * 0.02;
      p.vy *= 0.985;
      if (solid(p.x, p.y)) {
        p.x -= p.vx;
        p.y -= p.vy;
        p.vy *= 0.2;
        p.vx *= -0.3;
      }
    }
    if (p.l > 0) parts[n++] = p;
  }
  parts.length = n;
  n = 0;
  for (const p of drops) {
    p.vy = min(6, p.vy + 0.18);
    const k = ceil(max(abs(p.vx), abs(p.vy), 1));
    let live = true;
    for (let i = 0; i < k; i++) {
      const x = p.x + p.vx / k,
        y = p.y + p.vy / k,
        m = matAt(x, y);
      if (x < 1 || x >= W - 1 || y >= H - 1) {
        live = false;
        break;
      }
      if (SOLID[m] || (LIQ[m] && p.vy > 0)) {
        const X = floor(p.x),
          Y = floor(p.y);
        if (p.m === GRAVEL) heapUp(X, Y);
        else if (MOVER[p.m] && matAt(X, Y) === AIR) {
          const dry = p.rain && colony() && under(X, Y); // the shafts of a colony have a roof
          if (!dry && (p.m !== WATER || !p.rain || rnd() < 0.5)) setM(X, Y, p.m);
          if (p.m === LAVA) heat(X, Y, 7);
        }
        live = false;
        break;
      }
      p.x = x;
      p.y = y;
    }
    if (live) drops[n++] = p;
  }
  drops.length = n;
}
const shake = (x, y, n) => {
  for (const p of G.players) if (hypot(p.cam.x + p.vw / 2 - x, p.cam.y + p.vh / 2 - y) < 420) p.shake = max(p.shake || 0, n);
};

// ------------------------------------------------------- blasts and heat
function explode(x, y, level, by = -1, soft = 0) {
  G.stats.blasts++;
  flash(x, y, level * 1.5);
  sparks(x, y, level);
  for (let k = 0; k < level * 0.8; k++) {
    const a = rnd() * TAU,
      d = rnd() * level * 0.8;
    smoke(x + cos(a) * d, y + sin(a) * d, 1 + ri(5), 0, cos(a) * 0.5, sin(a) * 0.4);
  }
  snd('boom', x, y, level / 24);
  shake(x, y, level * 0.28);
  blastLand(x, y, level);
  freeStuck(x, y, level, level * 0.09);
  heat(x, y, level * 0.9, 0.5);
  const R = level + 8;
  for (const o of objs) {
    if (o.gone || o.cont || o.stuck) continue;
    const d = D(o),
      dx = o.x - x,
      dy = o.y - (d.h || 8) / 2 - y,
      L = hypot(dx, dy);
    if (d.kind === 'building') {
      if (abs(dx) < d.w / 2 + level * 0.6 && y > o.y - d.h - level * 0.6 && y < o.y + level * 0.5)
        hurtBuilding(o, level * (soft ? 0.5 : 1.3) * clamp(1.2 - max(0, abs(dx) - d.w / 2) / level, 0.3, 1), by);
      continue;
    }
    if (L > R) continue;
    const f = 1 - L / R,
      ux = L < 1 ? 0 : dx / L,
      uy = L < 1 ? -1 : dy / L;
    if (d.kind === 'gear') continue;
    if (d.kind === 'crew') {
      hurt(o, (soft ? 0.35 : 1) * level * (0.5 + 1.5 * f), by, 'blast');
      fling(o, ux * (1.4 + f * level * 0.17), uy * (1 + f * level * 0.12) - 1.4);
    } else if (d.kind === 'tree') {
      if (L < level) fellTree(o, sign(dx) || 1);
    } else if (d.kind === 'animal') {
      o.hp -= level;
    } else if (d.kind === 'case' || d.kind === 'chunk' || d.kind === 'meteor') continue;
    else {
      o.rest = false;
      const k = 9 / (d.mass + 8);
      o.vx += ux * f * level * k * 0.5;
      o.vy += (uy * f * level * 0.4 - f * 2) * min(1, k * 2);
      if (d.boom && !o.fresh) {
        o.fuse = o.fuse || 4 + ri(6);
      } else if ((o.id === 'TFLINT' || o.id === 'DYNA') && !o.fuse) o.fuse = 6 + ri(10);
      if (d.kind === 'flyer' || d.kind === 'vehicle' || d.kind === 'digger') {
        o.dmg = (o.dmg || 0) + f * level;
        if (o.dmg > (d.kind === 'digger' ? 130 : 70)) wreck(o);
      }
    }
  }
  if (gear.length) blastGear(x, y, level);
  looseGround(x, y, level);
  roomBlasted(x, y);
  echo(x, y, level * 2.4 + 20);
}
function heat(x, y, r, chance = 0.35) {
  for (const o of objs) {
    if (o.gone || o.cont || o.stuck || o.fire) continue;
    const d = D(o),
      w = d.kind === 'building' ? d.w / 2 : 0;
    if (abs(o.x - x) > r + w || y > o.y + r || y < o.y - (d.kind === 'tree' ? 50 : d.h || 8) - r) continue;
    if (d.kind === 'crew') {
      if (rnd() < chance) ignite(o);
    } else if (d.flam && rnd() < chance * (d.kind === 'building' ? (d.flam > 0.005 ? 0.6 : 0.1) : 1)) ignite(o);
  }
  const X = floor(x),
    Y = floor(y);
  for (let k = 0; k < r; k++) {
    const a = X + ri(r * 2) - floor(r),
      b = Y + ri(r * 2) - floor(r);
    if (a > 0 && b > 0 && a < W && b < H) {
      const m = mat[a + b * W];
      if (m === OIL || m === GAS) igniteCell(a + b * W);
    }
  }
}
function ignite(o) {
  if (o.fire || o.gone || (o.con !== undefined && D(o).kind === 'building' && o.con < 20)) return;
  if (liquid(o.x, o.y - 3)) return;
  o.fire = 1;
  snd('ignite', o.x, o.y);
}
function stepFire(o, d) {
  o.fire++;
  const w = d.kind === 'building' ? d.w * 0.8 : d.kind === 'tree' ? 26 : 6,
    h = d.kind === 'building' ? d.h * 0.7 : d.kind === 'tree' ? 46 : d.h || 6;
  if (o.fire % (d.kind === 'item' ? 5 : 2) === 0) flame(o.x + rr(-w, w) / 2, o.y - rnd() * h);
  if (o.fire % 9 === 0) smoke(o.x + rr(-w, w) / 2, o.y - h, 1 + ri(4));
  if (o.fire % 40 === 5) snd('fire', o.x, o.y);
  if (liquid(o.x, o.y - min(8, h / 2)) || (G.rain > 0.3 && !under(o.x, o.y - h - 2) && rnd() < 0.012)) {
    o.fire = 0;
    smoke(o.x, o.y - h, 3);
    snd('hiss', o.x, o.y);
    return;
  }
  if (o.fire % 24 === 0) heat(o.x + rr(-w, w) / 2, o.y - h / 2, 12 + w / 3, 0.16);
  if (d.kind === 'building') {
    o.hp -= 0.05;
    if (o.hp <= 0) razeBuilding(o);
    if (o.fire > 1500) o.fire = 0;
  } else if (d.kind === 'tree') {
    o.char = min(1, (o.char || 0) + 0.003);
    if (o.fire > 420) {
      smoke(o.x, o.y - 20, 5);
      if (rnd() < 0.5) spawn('COAL', o.x, o.y - 8, { vy: -1 });
      kill(o);
    }
  } else if (d.kind === 'crew') {
    hurt(o, 0.16, -1, 'fire');
    if (o.fire > 150) o.fire = 0;
  } else if (d.boom || o.id === 'TFLINT' || o.id === 'DYNA') {
    if (o.fire > 30) {
      o.fire = 0;
      o.fuse = 1;
    }
  } else if (o.fire > (d.kind === 'item' ? 200 : 380)) {
    if (d.kind !== 'item') wreck(o);
    else kill(o);
  }
}
function hurtBuilding(o, n, by) {
  if (o.con < 100) {
    o.con = max(1, o.con - n * 0.6);
    return;
  }
  o.hp -= n;
  if (o.hp <= 0) razeBuilding(o, by);
}
function razeBuilding(o) {
  if (o.gone) return;
  const d = D(o);
  for (const c of objs)
    if (c.inside === o.u) {
      c.inside = 0;
      fling(c, rr(-2, 2), -2);
      hurt(c, 15, -1, 'fire');
    }
  for (const k in d.comp)
    for (let i = 0; i < ceil(d.comp[k] / 2); i++)
      spawn(k, o.x + rr(-d.w, d.w) / 3, o.y - rr(4, d.h * 0.7), { vx: rr(-2, 2), vy: -rr(1, 3) });
  for (const k in o.bag)
    for (let i = 0; i < min(12, o.bag[k]); i++)
      if (DEF[k].kind === 'item') spawn(k, o.x + rr(-d.w, d.w) / 3, o.y - rr(4, 20), { vx: rr(-2, 2), vy: -rr(1, 3), fresh: 40 });
  for (let i = 0; i < 26; i++) smoke(o.x + rr(-d.w, d.w) / 2, o.y - rnd() * d.h, 2 + ri(4));
  snd('crumble', o.x, o.y);
  shake(o.x, o.y, 5);
  if (o.id === 'ELEVATOR') {
    const c = O(o.case);
    if (c) kill(c);
  }
  for (const e of [O(o.in), O(o.out)]) if (e) dropAnywhere(e);
  G.lines = G.lines.filter((l) => l[0] !== o.u && l[1] !== o.u);
  for (const [a, b, y] of bedOf(o))
    for (let Y = y; Y < y + BED; Y++)
      for (let X = a; X <= b; X++) if (matAt(X, Y) === GRANITE && X > 0 && X < W - 1 && Y < H - 1) setM(X, Y, ROCK); // the ruin can be cleared
  say(o.team, d.name + ' destroyed');
  kill(o);
}
function dropAnywhere(e) {
  for (const c of objs) if (c.inv) c.inv = c.inv.filter((i) => i !== e);
  kill(e);
}
function wreck(o) {
  if (o.gone) return;
  for (const c of objs)
    if (c.tgt === o.u) {
      c.tgt = 0;
      setAct(c, 'fall');
      if (D(o).seats) fling(c, rr(-1, 1), -1);
    }
  for (const k in o.bag)
    for (let i = 0; i < min(16, o.bag[k]); i++) spawn(k, o.x + rr(-8, 8), o.y - 8, { vx: rr(-2, 2), vy: -rr(1, 3), fresh: 40 });
  if (o.id !== 'TRUNK')
    for (let i = 0; i < 2; i++) spawn(o.id === 'LORRY' || o.id === 'MOLE' ? 'METAL' : 'WOOD', o.x, o.y - 8, { vx: rr(-2, 2), vy: -2 });
  for (let i = 0; i < 9; i++) smoke(o.x + rr(-9, 9), o.y - rnd() * 14, 2 + ri(3));
  kill(o);
}

// ----------------------------------------------------------- loose items
function freeStuck(cx, cy, r, force) {
  for (const o of objs) {
    if (!o.stuck || abs(o.x - cx) > r || abs(o.y - 3 - cy) > r) continue;
    const Y = o.y - 3;
    if (solid(o.x, Y) && solid(o.x, Y - 3) && !force) continue;
    if (solid(o.x, Y)) {
      if (hypot(o.x - cx, Y - cy) > r) continue;
      for (let y = -7; y < 0; y++)
        for (let x = -4; x < 4; x++) {
          const m = matAt(o.x + x, o.y + y);
          if (DIGF[m]) setM(floor(o.x) + x, floor(o.y) + y, AIR);
        }
    }
    o.stuck = 0;
    o.rest = false;
    if (force) {
      const L = hypot(o.x - cx, Y - cy) || 1;
      o.vx = ((o.x - cx) / L) * force * rnd();
      o.vy = -force * rnd() - 0.5;
      if (D(o).boom || o.id === 'TFLINT') o.fuse = 5 + ri(8);
    }
  }
}
const shotFree = (x, y, h) => !solid(x, y - 1) && !solid(x - 2, y - 3) && !solid(x + 2, y - 3) && !solid(x, y - h);
function stepItem(o, d) {
  if (o.stuck) return;
  if (o.fresh) o.fresh--;
  if (o.fuse) {
    if (o.fuse % 4 === 0) sparks(o.x, o.y - d.h, 1);
    if (--o.fuse <= 0) return burst(o);
  }
  if (o.plug) {
    let n = 0;
    for (let k = 0; k < 8; k++) if (solid(o.x + cos((k / 8) * TAU) * 7, o.y - 3 + sin((k / 8) * TAU) * 7)) n++;
    if (n > 2 || (o.wire && o.fuse)) return;
    o.plug = 0;
  } // sits tight in its drill hole
  if (o.fire) {
    stepFire(o, d);
    if (o.gone) return;
  }
  if (slides.length) {
    const s = onSlide(o);
    if (s) return slideDown(o, s);
  }
  const h = d.h,
    wet = liquid(o.x, o.y - h / 2);
  if (o.rest) {
    if ((tick + o.u) % 6 === 0 && (!gnd(o.x, o.y) || (wet && d.float))) o.rest = false;
    if (matAt(o.x, o.y - 2) === LAVA && d.flam) ignite(o);
    if (o.id === 'GRAVEL') return spill(o);
    if (o.rest) return;
  }
  if (wet) {
    if (!o.wet) {
      o.wet = 1;
      if (abs(o.vy) > 1.2) splash(o.x, o.y - h, abs(o.vy));
      if (matAt(o.x, o.y - 2) === LAVA) {
        if (d.boom) return burst(o);
        if (d.flam) {
          flame(o.x, o.y);
          kill(o);
          return;
        }
      }
    }
    o.vy += d.float ? (liquid(o.x, o.y - h) ? -0.12 : 0.05) : 0.06;
    o.vx *= 0.93;
    o.vy *= 0.9;
  } else {
    o.wet = 0;
    o.vy += GRAV;
  }
  o.vy = min(o.vy, 9);
  o.vx = clamp(o.vx, -9, 9);
  const v = hypot(o.vx, o.vy),
    n = ceil(max(abs(o.vx), abs(o.vy), 0.01));
  if (solid(o.x, o.y - h / 2) && !shotFree(o.x, o.y, h)) {
    // Buried. Sink into the ground like everything else in the soil.
    if (solid(o.x, o.y - 1) && solid(o.x, o.y - h)) {
      let up = 0;
      while (up < 9 && solid(o.x, o.y - 1 - up)) up++;
      if (up < 9) o.y -= up;
      else {
        o.stuck = 1;
        o.vx = o.vy = 0;
      }
      return;
    }
  }
  for (let i = 0; i < n; i++) {
    const nx = o.x + o.vx / n,
      ny = o.y + o.vy / n;
    if (floor(nx) !== floor(o.x)) {
      const s = sign(o.vx);
      if (solid(nx + s * 2, o.y - 3) || solid(nx, o.y - 1) || nx < 3 || nx > W - 3) {
        if (!solid(nx, o.y - 3) && !solid(nx + s * 2, o.y - 5) && abs(o.vy) < 1.5 && nx > 3 && nx < W - 3) {
          o.x = nx;
          o.y -= 1;
        } else {
          if (contact(o, d, v)) return;
          o.vx *= -0.35;
          break;
        }
      } else o.x = nx;
    } else o.x = nx;
    if (floor(ny) > floor(o.y)) {
      if (gnd(o.x, floor(o.y))) {
        if (contact(o, d, v)) return;
        if (o.vy > 1.3) {
          o.vy *= -0.32;
          o.vx *= 0.72;
        } else {
          o.vy = 0;
          o.y = floor(o.y);
          const L = !solid(o.x - 1, o.y) && !solid(o.x - 2, o.y - 2),
            R = !solid(o.x + 1, o.y) && !solid(o.x + 2, o.y - 2);
          if (L !== R && !onPlat(floor(o.x), floor(o.y))) o.vx += R ? 0.2 : -0.2;
          else o.vx *= 0.6;
          if (abs(o.vx) < 0.12) {
            o.vx = 0;
            o.rest = true;
          }
        }
        break;
      }
    } else if (floor(ny) < floor(o.y) && solid(o.x, floor(ny) - h)) {
      if (contact(o, d, v)) return;
      o.vy = 0.2;
      break;
    }
    o.y = ny;
  }
  if (v > 2) strike(o, d, v);
  if (o.y > H + 30) kill(o);
}
// A thrown lump is a weapon, a gift to a team mate, or freight for a lorry.
function strike(o, d, v) {
  for (const c of objs) {
    if (c.gone || c.cont || c === o) continue;
    if (c.id === 'CREW') {
      if (c.u === o.by && o.fresh) continue;
      if (c.inside || c.act === 'dead' || abs(c.x - o.x) > 6 || o.y < c.y - 20 || o.y > c.y + 2) continue;
      if (d.boom && G.hostile(o.team, c.team)) {
        burst(o);
        return;
      }
      if (G.hostile(o.team, c.team) || (v > 6.5 && d.mass >= 10 && o.by !== c.u)) {
        if (v > 2.6 && !d.boom) {
          hurt(c, v * d.mass * (G.hostile(o.team, c.team) ? 0.13 : 0.06), o.by, 'hit');
          fling(c, o.vx * 0.5, -1.5);
          o.vx *= -0.3;
          o.vy *= 0.4;
          snd('hit', c.x, c.y);
        }
      } else if (canTake(c) && v < 3.6 && !isHose(o)) take(c, o);
      return;
    }
    if (c.id === 'BAT' && abs(c.x - o.x) < 7 && abs(c.y - o.y) < 9) {
      c.hp -= v * d.mass * 0.2;
      if (d.boom) {
        burst(o);
        return;
      }
    }
  }
}
function contact(o, d, v) {
  if (d.boom && v > 1.5 && !o.safe) {
    burst(o);
    return true;
  }
  if (v > 1.5) snd(o.id === 'WOOD' ? 'wood' : 'knock', o.x, o.y, min(1, v / 7));
  return false;
}
function burst(o) {
  const { x, y, by } = o,
    h = D(o).h,
    big = o.big || 0; // one of many charges on one box hits harder
  kill(o);
  if (o.id === 'TFLINT') explode(x, y - 4, 27 + big, by, 1);
  else if (o.id === 'DYNA') explode(x, y - 4, 26 + big, by);
  else explode(x, y - h / 2, (D(o).boom || 18) + big, by);
}
const splash = (x, y, v) => {
  snd('splash', x, y, min(1, v / 5));
  for (let i = 0; i < v * 3; i++) parts.push({ k: 0, x: x + rr(-4, 4), y, vx: rr(-1, 1), vy: -rr(0.6, 1 + v * 0.4), c: 0xffe8c890, l: 26 });
};

// Freight falls into open lorries and onto blimp decks.
function catchFreight(v, d) {
  if (bagN(v.bag) >= d.cap) return;
  for (const o of objs) {
    if (o.gone || o.cont || o.stuck || o.fuse || o.wire || D(o).kind !== 'item' || o.id === 'INTAKE' || o.id === 'OUTLET' || o.id === 'MOP')
      continue;
    if (o.fresh && o.by && o.vy < 0) continue;
    if (abs(o.x - v.x) > d.w / 2 || o.y < v.y - d.h - 3 || o.y > v.y - 2) continue;
    if (v.id === 'BLIMP' && o.y < v.y - 14) continue;
    if (v.id !== 'BLIMP' && o.rest) continue;
    if (D(o).boom && hypot(o.vx, o.vy) > 5) continue;
    put(v.bag, o.id);
    kill(o);
    snd('stow', v.x, v.y, 0.5);
    if (bagN(v.bag) >= d.cap) return;
  }
}

// ------------------------------------------------------------- vehicles
function footing(x, y, range = 8) {
  x = floor(x);
  y = floor(y);
  for (let k = -range; k <= range; k++) if (gnd(x, y + k) && !solid(x, y + k - 1)) return y + k;
  return null;
}
function stepVehicle(o, d) {
  if (o.fire) {
    stepFire(o, d);
    if (o.gone) return;
  }
  const wet = liquid(o.x, o.y - 4);
  let a = footing(o.x - d.ww, o.y, 9),
    b = footing(o.x + d.ww, o.y, 9);
  const c = footing(o.x, o.y, 5);
  if (c !== null && (a === null) !== (b === null)) {
    const k = c - (a ?? b);
    if (abs(k) >= 6 && abs(k) <= 9) {
      if (a === null) a = c + k;
      else b = c + k;
    }
  } // a double step on a steep slope: the slope goes on
  const on = o.vy >= 0 && (a !== null || b !== null || c !== null);
  if (d.float && wet) {
    o.vy += -0.18;
    o.vy *= 0.88;
    o.vx *= 0.96;
    o.y += o.vy;
    o.ang = (o.ang || 0) * 0.9;
  } else if (on) {
    const l = a ?? (c !== null ? c + 2 : b + 4),
      r = b ?? (c !== null ? c + 2 : a + 4),
      g = (l + r) / 2,
      want = atan2(r - l, d.ww * 2);
    if (o.vy > 4) snd('clank', o.x, o.y, min(1, o.vy / 8));
    o.y = c !== null ? min(g, c + 1) : g;
    o.vy = 0;
    o.ang = lerp(o.ang || 0, want, 0.4);
    if (!o.grab) {
      o.vx *= abs(want) > 0.4 && o.id !== 'TRUNK' ? 0.99 : 0.86;
      if (abs(want) > 0.4) o.vx += sin(want) * 0.12;
    }
  } else {
    o.vy = min(8, o.vy + GRAV);
    o.ang = (o.ang || 0) * 0.96;
    for (let k = 0; k < ceil(abs(o.vy)); k++) {
      if (o.vy > 0 && (gnd(o.x - d.ww, floor(o.y)) || gnd(o.x + d.ww, floor(o.y)) || gnd(o.x, floor(o.y)))) {
        if (o.vy > 3) snd('clank', o.x, o.y, min(1, o.vy / 8));
        o.vy = 0;
        break;
      }
      o.y += o.vy / ceil(abs(o.vy));
    }
  }
  o.vx = clamp(o.vx, -4, 4);
  if (abs(o.vx) > 0.02) {
    const n = ceil(abs(o.vx)),
      s = sign(o.vx),
      lean = on ? clamp(-s * Math.tan(o.ang || 0), 0, 1.1) * (d.w / 2 - 2) : 0; // on a ramp the front end is higher up
    for (let k = 0; k < n; k++) {
      const nx = o.x + o.vx / n;
      let hit = nx < d.w / 2 || nx > W - d.w / 2;
      for (let y = 7; y < d.h && !hit; y += 3) if (solid(nx + s * (d.w / 2 - 2), o.y - lean - y)) hit = true;
      if (hit) {
        o.vx *= -0.15;
        o.jam = 6;
        break;
      }
      o.x = nx;
    }
    o.roll = (o.roll || 0) + o.vx * 0.25;
  } else o.vx = 0;
  if (o.jam) o.jam--;
  o.grab = 0;
  if (o.id === 'LORRY' || o.id === 'TRAIN') catchFreight(o, d);
  if (o.tip) stepTip(o);
  if (o.id === 'CATAPULT' && o.cool) o.cool--;
  if (o.y > H + 40) kill(o);
}
function pushVehicle(o, dir, power) {
  const d = D(o),
    load = 1 + (o.bag ? bagN(o.bag) / 80 : 0);
  o.grab = 1;
  const top = (1.75 / sqrt(load)) * (d.mass > 55 && !o.bag ? 0.62 : 1);
  if (dir) o.vx = clamp(o.vx + dir * 0.14 * power, -top, top);
  else o.vx *= 0.7;
}
function fireCatapult(o, c) {
  if (o.cool) return;
  let it = c && c.inv.length ? c.inv.splice(c.sel, 1)[0] : null;
  if (!it) {
    const k = Object.keys(o.bag)[0];
    if (!k) {
      sayC(c, 'Nothing to launch. Load it first.');
      return;
    }
    put(o.bag, k, -1);
    it = spawn(k, o.x, o.y);
  }
  if (c) c.sel = clamp(c.sel, 0, max(0, c.inv.length - 1));
  const a = o.aim ?? 0.9,
    dir = o.dir || 1,
    P = 6.4;
  release(it, o.x + dir * 6, o.y - 22, dir * cos(a) * P, -sin(a) * P, c);
  it.fresh = 14;
  o.cool = 26;
  snd('launch', o.x, o.y);
}
const boxFree = (x, y, w, h) => {
  for (let k = -w; k <= w; k += 6) if (solid(x + k, y - 1) || solid(x + k, y - h)) return false;
  for (let k = 1; k < h; k += 6) if (solid(x - w, y - k) || solid(x + w, y - k)) return false;
  return true;
};
function stepFlyer(o, d) {
  if (o.fire) {
    stepFire(o, d);
    if (o.gone) return;
  }
  const p = objs.find((c) => c.tgt === o.u && c.act === 'ride' && c.seat === 0),
    ix = p ? p.in.x : 0,
    iy = p ? p.in.y : 0;
  o.vx += ix * 0.05 + G.wind * 0.00035;
  o.vy += iy * 0.045 - (p ? 0 : -0.002);
  o.vx *= 0.975;
  o.vy *= 0.965;
  if (ix) o.dir = sign(ix);
  if (o.fire) o.vy += 0.05;
  const X = o.x + o.vx,
    Y = o.y + o.vy;
  if (boxFree(X, o.y, 18, 12) && !solid(X, o.y - 60) && !solid(X + 32, o.y - 40) && !solid(X - 32, o.y - 40) && X > 40 && X < W - 40)
    o.x = X;
  else {
    if (abs(o.vx) > 1.4) o.dmg = (o.dmg || 0) + 3;
    o.vx *= -0.4;
  }
  if (boxFree(o.x, Y, 18, 12) && !solid(o.x, Y - 60) && !solid(o.x + 28, Y - 40) && !solid(o.x - 28, Y - 40) && Y > 40) o.y = Y;
  else {
    if (abs(o.vy) > 2) o.dmg = (o.dmg || 0) + 3;
    o.vy *= -0.3;
  }
  o.ang = lerp(o.ang || 0, o.vx * 0.05, 0.1);
  catchFreight(o, d);
}
const GRIND = { [ROCK]: 0.3 }; // ore is for flints: the mole only makes the way to it
function stepDigger(o, d) {
  const p = objs.find((c) => c.tgt === o.u && c.act === 'ride'),
    ix = p ? sign(p.in.x) : 0,
    iy = p ? sign(p.in.y) : 0;
  let run = false;
  if (p && (ix || iy)) {
    if (!(o.fuel > 0)) {
      if (o.bag.COAL) {
        put(o.bag, 'COAL', -1);
        o.fuel = 900;
      } else if (tick % 60 === 0) sayC(p, 'No coal. Load some into the mole.');
    }
    if (o.fuel > 0) {
      run = true;
      o.fuel--;
      if (ix) o.dir = ix;
      let slow = 1,
        hard = 0;
      const cx = o.x + ix * 5,
        cy = o.y - 11 + iy * 4,
        R = 14.5,
        gain = {};
      let budget = 26;
      for (let y = floor(cy - R) - 2; y <= cy + R + 2; y++)
        for (let x = floor(cx - R) - 6; x <= cx + R + 6; x++) {
          if (
            (x - cx) ** 2 + (y - cy) ** 2 > R * R &&
            !(abs(x - o.x - ix) <= 10.5 && y >= o.y - 20 + iy && y < o.y + (iy > 0 ? 1.5 : -0.5))
          )
            continue; // drill head, and room for the hull
          if (y >= floor(o.y) + (iy > 0 ? 2 : 0)) continue; // level is level, and down is no steeper than the stick
          const m = matAt(x, y);
          if (!SOLID[m]) continue;
          if (DIGF[m]) {
            setM(x, y, AIR);
            gain[m] = (gain[m] || 0) + 1;
          } else if (GRIND[m]) {
            slow = min(slow, GRIND[m]);
            if (budget > 0) {
              budget--;
              setM(x, y, AIR);
              gain[m] = (gain[m] || 0) + 1;
            }
          } else hard = m;
        }
      freeStuck(cx, cy, R, 0);
      o.dug = o.dug || {};
      for (const m in gain) {
        const q = YIELD_BLAST[m] || YIELD_DIG[m];
        if (!q) continue;
        o.dug[m] = (o.dug[m] || 0) + gain[m];
        while (o.dug[m] >= q[1]) {
          o.dug[m] -= q[1];
          if (bagN(o.bag) < d.cap) put(o.bag, q[0]);
          else spawn(q[0], o.x, o.y - 14, { vy: -1 });
        }
      }
      const sp = 0.85 * slow,
        nx = o.x + ix * sp,
        ny = o.y + iy * sp,
        x0 = o.x,
        y0 = o.y;
      if (boxFree(nx, o.y, 9, 18) && nx > 24 && nx < W - 24) o.x = nx;
      if (boxFree(o.x, ny, 9, 18) && ny < H - 6) o.y = ny;
      if (hard && o.x === x0 && o.y === y0 && tick % 24 === 0) {
        snd('clink', o.x, o.y);
        sayC(p, MATNAME[hard] + (hard === GRANITE ? '. No way through.' : '. Blast it out of the way.'));
      }
      if (tick % 3 === 0) sparks(o.x + ix * 18, o.y - 10 + iy * 12, 1, slow < 1 ? 0xffd27a : 0xa07a50);
      if (tick % 8 === 0) {
        smoke(o.x - (o.dir || 1) * 12, o.y - 22, 1 + ri(2));
        snd('grind', o.x, o.y);
      }
      for (const q of objs)
        if (
          !q.gone &&
          !q.cont &&
          !q.stuck &&
          D(q).kind === 'item' &&
          !D(q).animal &&
          !q.fuse &&
          !q.wire &&
          q.id !== 'INTAKE' &&
          q.id !== 'OUTLET' &&
          near(q, o.x, o.y - 8, 20) &&
          bagN(o.bag) < d.cap
        ) {
          put(o.bag, q.id);
          kill(q);
        }
    }
  }
  const slope = footing(o.x, o.y, 3);
  if (!run || !(iy < 0)) {
    if (slope === null && !gnd(o.x - 8, floor(o.y)) && !gnd(o.x + 8, floor(o.y))) {
      o.vy = min(6, o.vy + GRAV);
      for (let k = 0; k < ceil(o.vy); k++) {
        if (gnd(o.x, floor(o.y)) || gnd(o.x - 8, floor(o.y)) || gnd(o.x + 8, floor(o.y))) {
          o.vy = 0;
          break;
        }
        o.y += 1;
      }
    } else {
      o.vy = 0;
    }
  }
  const tilt = run ? clamp(iy * (ix ? 0.6 : 1.2), -1.2, 1.2) : 0;
  o.ang = lerp(o.ang || 0, tilt * (o.dir || 1), 0.15);
}

// ---------------------------------------------------------------- trees
function stepTree(o, d) {
  if (o.fire) {
    stepFire(o, d);
    if (o.gone) return;
  }
  if (o.fall) {
    o.spin = (o.spin || 0.004) * 1.075 + 0.0006;
    o.ang = (o.ang || 0) + o.spin * o.fall;
    const L = 52 * o.con,
      tx = o.x + sin(o.ang) * L,
      ty = o.y - cos(o.ang) * L;
    if (abs(o.ang) > 1.5 || (abs(o.ang) > 0.5 && solid(tx, ty))) {
      snd('timber', o.x, o.y);
      shake(o.x, o.y, 2);
      for (let k = 0; k < 26; k++)
        dust(
          o.x + sin(o.ang) * L * rnd() + rr(-8, 8),
          o.y - cos(o.ang) * L * rnd() - rr(0, 9),
          abgr(pick([0x5d9a34, 0x7aa83a, 0x4d8a4e])),
          rr(-1, 1),
          -rr(0, 1.6),
        );
      for (const c of objs)
        if (
          c.id === 'CREW' &&
          c.act !== 'dead' &&
          !c.inside &&
          (c.job !== 'chop' || G.isPlayer(c)) &&
          abs(c.y - o.y) < 24 &&
          (c.x - o.x) * o.fall > 6 &&
          (c.x - o.x) * o.fall < L
        ) {
          hurt(c, 12, -1, 'tree');
          fling(c, o.fall, -1.6);
        }
      const t = spawn('TRUNK', o.x + sin(o.ang) * 20, o.y - 3, { con: o.con, fire: o.fire });
      deco(o.x, o.y, 'STUMP');
      kill(o);
      G.stats.trees++;
      return t;
    }
    return;
  }
  if ((tick + o.u) % 20 === 0) {
    if (!solid(o.x, o.y + 1) && !solid(o.x, o.y)) {
      let k = 0;
      while (k < 6 && !solid(o.x, o.y + 1)) {
        o.y++;
        k++;
      }
      if (k > 4) fellTree(o, rnd() < 0.5 ? 1 : -1);
    }
    if (o.con < 1) o.con = min(1, o.con + 0.004);
    else if (rnd() < 0.0016 && objs.filter((t) => t.id === 'TREE').length < G.maxTrees) {
      const x = o.x + rr(-90, 90),
        y = topY(x);
      if (
        x > 20 &&
        x < W - 20 &&
        matAt(x, y) === TURF &&
        !objs.some((t) => (t.id === 'TREE' || D(t).kind === 'building') && abs(t.x - x) < (t.id === 'TREE' ? 16 : 44))
      )
        spawn('TREE', x, y, { con: 0.18, k: o.k });
    }
  }
}
function fellTree(o, dir) {
  if (o.fall || o.gone) return;
  o.fall = dir;
  o.spin = 0.006;
  snd('creak', o.x, o.y);
}
let decos = [];
const deco = (x, y, s) => decos.push([round(x), round(y), s]);
function stepDeco() {
  if (tick % 15 === 0) decos = decos.filter((d) => solid(d[0], d[1]) && !SOLID[matAt(d[0], d[1] - 3)] && !LIQ[matAt(d[0], d[1] - 3)]);
}

// ------------------------------------------------- buildings and power
const ready = (o) => o && !o.gone && o.con >= 100;
const baseOf = (team) => objs.find((o) => o.id === 'HUT' && o.team === team && ready(o));
const siteLeft = (o) => {
  const n = {};
  for (const k in D(o).comp) {
    const q = D(o).comp[k] - (o.got[k] || 0);
    if (q > 0) n[k] = q;
  }
  return n;
};
function siteProgressCap(o) {
  let a = 0,
    b = 0;
  for (const k in D(o).comp) {
    b += D(o).comp[k];
    a += min(D(o).comp[k], o.got[k] || 0);
  }
  return (a / b) * 100;
}
function placeProblem(id, x, y) {
  const d = DEF[id],
    half = d.w / 2;
  if (x < half + 4 || x > W - half - 4) return 'Too close to the edge';
  if (d.room && !hallAt(x, y - 4)) return 'It belongs in a finished hall';
  let lo = -99,
    hi = 99;
  for (let k = -half + 3; k <= half - 3; k += 4) {
    const f = footing(x + k, y, 11);
    if (f === null || !solid(x + k, f)) return 'Needs level ground';
    lo = max(lo, y - f);
    hi = min(hi, y - f);
  }
  if (lo - hi > 9) return 'Too steep here';
  const own = deepSite(x, y); // down in the mine the site digs its own room
  for (let k = -half + 4; k <= half - 4; k += 5)
    for (let j = 12; j < d.h - 4; j += 5)
      if (solid(x + k, y - j) && (!own || matAt(x + k, y - j) === GRANITE))
        return own ? 'Granite is in the way' : 'Something is in the way';
  if (liquid(x, y - 6)) return 'Under water';
  for (const o of objs)
    if (D(o).kind === 'building' && !o.gone && abs(o.x - x) < (D(o).w + d.w) / 2 - 3 && abs(o.y - y) < 40)
      return 'Too close to the ' + D(o).name.toLowerCase();
  if (d.dock) {
    if (!own) return 'It goes down into the mine';
    const k = plats.find((p) => O(p.of) && O(p.of).y < y - 40 && abs(p.x - x) < 90);
    if (!k) return 'Needs a shaft beside it that comes down to this floor';
    if (abs(k.x - x) < half + 17) return 'Keep the shaft free';
  }
  return '';
}
function levelGround(x, y, half) {
  for (let k = -half; k <= half; k++) {
    for (let j = 0; j < 12; j++) {
      const X = floor(x + k);
      if (SOLID[matAt(X, y - 1 - j)] && DIGF[matAt(X, y - 1 - j)]) setM(X, y - 1 - j, AIR);
      if (j < 11 && !SOLID[matAt(X, y + j)]) setM(X, y + j, EARTH);
    }
  }
}
// Every building stands on a strip of granite that nobody can dig or blast away. The lift has one under each side, so its shaft stays open.
const BED = 8,
  bedOf = (o) => {
    const x = floor(o.x),
      y = floor(o.y),
      w = ceil(D(o).w / 2);
    return o.id === 'ELEVATOR'
      ? [
          [x - 24, x - 16, y],
          [x + 16, x + 24, y],
        ]
      : [[x - w, x + w, y]];
  };
const inBed = (o, X, Y) => bedOf(o).some(([a, b, y]) => X >= a && X <= b && Y >= y && Y < y + BED);
function layBed(o) {
  if (D(o).room) return; // furniture stands on the floor of its hall
  const body = [];
  for (const q of objs) {
    if (q === o || q.gone || q.cont || q.inside || q.y <= o.y || q.y > o.y + 40 || abs(q.x - o.x) > D(o).w / 2 + 30) continue;
    const d = D(q);
    if (d.kind === 'item') {
      if (inBed(o, q.x, q.y - 2)) {
        q.stuck = 0;
        q.rest = false;
        q.y = o.y - 1;
        q.vy = 0;
      }
    } // comes up to the surface
    else if (d.kind !== 'building' && d.kind !== 'case' && d.kind !== 'tree') body.push([q.x, q.y, (d.w || 10) / 2 + 2, (d.h || 18) + 2]); // never wall anybody in
  }
  for (const [a, b, y] of bedOf(o))
    for (let Y = y; Y < y + BED; Y++)
      for (let X = a; X <= b; X++) {
        if (X < 1 || X >= W - 1 || Y >= H - 1 || body.some(([x, f, w, h]) => abs(X - x) <= w && Y <= f && Y >= f - h)) continue;
        setM(X, Y, GRANITE);
      }
}
function finishBuilding(o) {
  const d = D(o);
  layBed(o);
  o.con = 100;
  o.hp = d.hp;
  snd('done', o.x, o.y);
  note(o.x, o.y - d.h - 6, d.name + ' finished');
  G.stats.built[o.id] = (G.stats.built[o.id] || 0) + 1;
  if (o.id === 'ELEVATOR') {
    const c = spawn('CASE', o.x, o.y, { of: o.u });
    o.case = c.u;
    plats.push(c);
  }
  if (o.id === 'PUMP') {
    o.in = spawn('INTAKE', o.x - 10, o.y - 4, { of: o.u, vx: -0.8, vy: -1 }).u;
    o.out = spawn('OUTLET', o.x + 10, o.y - 4, { of: o.u, vx: 0.8, vy: -1 }).u;
    o.on = 1;
  }
  if (G.plus && d.net) {
    // Plus crews string the first cable themselves.
    let best = null,
      bd2 = 340;
    for (const q of objs)
      if (q !== o && ready(q) && D(q).net && q.team === o.team) {
        const r = hypot(q.x - o.x, q.y - o.y);
        if (r < bd2) {
          bd2 = r;
          best = q;
        }
      }
    if (!best && deepMode()) best = shaftHere(o); // far down: along the tunnel and up the shaft
    if (best) {
      G.lines.push([best.u, o.u]);
      note(o.x, o.y - d.h - 16, 'Cable connected', '#a8d8ff');
    }
  }
}
function connect(a, b) {
  if (a === b || G.lines.some((l) => (l[0] === a && l[1] === b) || (l[0] === b && l[1] === a))) return false;
  G.lines.push([a, b]);
  return true;
}
function stepPower() {
  const seen = new Set(),
    adj = new Map();
  for (const [a, b] of G.lines) {
    if (!adj.has(a)) adj.set(a, []);
    if (!adj.has(b)) adj.set(b, []);
    adj.get(a).push(b);
    adj.get(b).push(a);
  }
  for (const o of objs) {
    if (!D(o).net || !ready(o) || seen.has(o.u)) continue;
    const net = [],
      q = [o.u];
    seen.add(o.u);
    while (q.length) {
      const n = O(q.pop());
      if (!n || !ready(n)) continue;
      net.push(n);
      for (const m of adj.get(n.u) || [])
        if (!seen.has(m)) {
          seen.add(m);
          q.push(m);
        }
    }
    let gen = 0,
      want = 0;
    const mills = net.filter((n) => D(n).gen);
    for (const n of net) if (n.busy) want += D(n).use || 0;
    for (const n of mills) {
      if (n.id === 'WINDMILL') gen += min(60, abs(G.wind) * 1.1);
      else {
        if (!(n.burn > 0) && want > 0) {
          const f = n.bag.COAL ? 'COAL' : n.bag.WOOD ? 'WOOD' : null;
          if (f) {
            put(n.bag, f, -1);
            n.burn = f === 'COAL' ? 1500 : 500;
          }
        }
        if (n.burn > 0) {
          n.burn--;
          gen += 110;
          if (tick % 14 === 0) smoke(n.x + 21, n.y - 53, 2 + ri(3));
          if (tick % 34 === 0) snd('steam', n.x, n.y);
        }
      }
    }
    let store = 0;
    for (const n of mills) store += n.store || 0;
    const ok = mills.length > 0 && gen + store >= want,
      spare = ok ? gen - want : 0;
    for (const n of mills) n.store = clamp((n.store || 0) + spare / mills.length, 0, 900);
    for (const n of net) {
      n.pow = ok ? 1 : 0;
      n.netGen = round(gen);
      n.netWant = want;
    }
  }
}
const hasAll = (bag, need) => {
  for (const k in need) if ((bag[k] || 0) < need[k]) return false;
  return true;
};
function eject(o, id) {
  const d = D(o),
    k = DEF[id];
  if (k.kind === 'item') {
    spawn(id, o.x + (d.door || 0), o.y - 8, { vx: rr(0.6, 1.4) * (rnd() < 0.5 ? -1 : 1), vy: -1.6, safe: 1, fresh: 20 });
  } else {
    const v = spawn(id, o.x + (d.door || 0), o.y - (k.kind === 'flyer' ? 30 : 0), { dir: 1 });
    if (k.kind === 'flyer') v.y = o.y - d.h - 6;
    return v;
  }
}
function stepBuilding(o, d) {
  if (o.con < 100) {
    if ((tick + o.u) % 12 === 0)
      for (const i of objs) {
        // materials tossed onto the site count
        if (i.gone || i.cont || i.stuck || D(i).kind !== 'item' || !near(i, o.x, o.y - 4, d.w / 2 + 4)) continue;
        const left = siteLeft(o);
        if (left[i.id]) {
          put(o.got, i.id);
          kill(i);
          snd('stow', o.x, o.y);
        }
      }
    return;
  }
  if (o.fire) {
    stepFire(o, d);
    if (o.gone) return;
  }
  if (o.hp < d.hp * 0.5 && tick % 26 === 0) smoke(o.x + rr(-d.w, d.w) / 3, o.y - d.h * 0.8, 1 + ri(3));
  const e = o.id === 'ELEVATOR' ? 20 : d.w * 0.36; // a lift stands beside its own shaft
  if ((tick + o.u) % 18 === 0 && !solid(o.x - e, o.y + 2) && !solid(o.x + e, o.y + 2) && (o.id === 'ELEVATOR' || !solid(o.x, o.y + 2))) {
    let k = 0;
    while (k < 4 && !solid(o.x - e, o.y + 1) && !solid(o.x + e, o.y + 1)) {
      o.y++;
      k++;
    }
    o.sink = (o.sink || 0) + k;
    if (o.sink > 40) razeBuilding(o);
  }
  if (o.id === 'SAWMILL') {
    if (!o.cut) {
      const t = objs.find((q) => q.id === 'TRUNK' && !q.gone && near(q, o.x, o.y, 44));
      o.busy = t ? 1 : 0;
      if (t && o.pow) {
        o.cut = 1;
        kill(t);
        snd('saw', o.x, o.y);
      }
    } else {
      o.busy = 1;
      if (o.pow) {
        o.cut++;
        o.sawA = (o.sawA || 0) + 0.5;
        if (tick % 3 === 0) dust(o.x + 22 + rr(-3, 3), o.y - 14, abgr(0xe2b979), rr(-1.5, 0.5), -rr(0.2, 1.4));
        if (o.cut % 40 === 0) {
          snd('saw', o.x, o.y);
          spawn('WOOD', o.x + 22, o.y - 16, { vx: rr(0.5, 1.5), vy: -1.6 });
        }
        if (o.cut >= 200) {
          o.cut = 0;
          o.busy = 0;
        }
      }
    }
  }
  if (d.make) {
    if (!o.job) {
      const q = (o.queue || [])[0];
      const r = q !== undefined ? d.make[q] : (o.bag.IRON ? d.make.slice().reverse() : d.make).find((m) => m.auto && hasAll(o.bag, m.need));
      if (r && hasAll(o.bag, r.need)) {
        for (const k in r.need) put(o.bag, k, -r.need[k]);
        o.job = { i: d.make.indexOf(r), t: 0 };
        if (q !== undefined) o.queue.shift();
      }
      o.busy = 0;
    } else {
      const r = d.make[o.job.i];
      o.busy = 1;
      if (!d.use || o.pow) {
        o.job.t++;
        if (o.id === 'FOUNDRY') {
          if (tick % 10 === 0) smoke(o.x + 22, o.y - 60, 2 + ri(3));
          if (tick % 60 === 0) snd('furnace', o.x, o.y);
        } else if (tick % 40 === 0) snd(o.id === 'LAB' ? 'bubble' : 'forge', o.x, o.y, 0.6);
        if (o.job.t >= r.t) {
          for (let k = 0; k < r.n; k++) eject(o, r.out);
          G.stats.made[r.out] = (G.stats.made[r.out] || 0) + r.n;
          note(o.x, o.y - d.h - 4, (r.n > 1 ? r.n + ' ' : '') + DEF[r.out].name);
          snd('done', o.x, o.y);
          o.job = null;
        }
      }
    }
  }
  if (o.id === 'PUMP') stepPump(o);
  if (d.dock) stepDepot(o);
  if (o.id === 'CRUSHER') stepCrusher(o);
  if (d.room) stepRoom(o);
  if (o.id === 'WINDMILL') o.spin = (o.spin || 0) + G.wind * 0.0022;
  if (d.base && !colony() && (tick + o.u) % 25 === 0) for (const k of Object.keys(o.bag)) if (k === 'GOLD') sell(o, 'GOLD', o.bag.GOLD);
}
// A hut close enough to carry a whole load across.
// A depot also takes what stops at its shaft, on either side of it.
const dockAt = (v, team) =>
  objs.find(
    (h) =>
      (D(h).base || D(h).dock) &&
      ready(h) &&
      !h.gone &&
      h.team === team &&
      v.y > h.y - (D(h).dock ? 34 : 80) &&
      v.y < h.y + 30 &&
      (abs(h.x - v.x) < D(h).w / 2 + (D(h).dock ? 24 : 45) || (D(h).dock && shaftOf(h) && abs(shaftOf(h).x - v.x) < 52)),
  );
function unloadAll(v, h, only = null) {
  let n = 0;
  for (const k of Object.keys(v.bag)) {
    if (only && !only.includes(k)) continue;
    const q = v.bag[k];
    n += q;
    put(v.bag, k, -q);
    put(h.bag, k, q);
    if (!D(h).base) continue;
    homeGot(h, k, q);
    if (k === 'GOLD' && !colony()) sell(h, k, q);
  }
  if (n) snd('stow', h.x, h.y);
  return n;
}
// Goods bought at the hut can be sold back for what they cost, but that is a refund, not income: it never counts towards a coin goal.
const stockOf = (id, held) => {
  let n = (G.down || []).filter((q) => q.id === id).length;
  for (const o of objs)
    if (!o.gone) {
      if (o.id === id && (!held || o.cont)) n++;
      if (o.bag) n += o.bag[id] || 0;
    }
  return n;
};
const boughtOf = (id) => (G.stats.bought && G.stats.bought[id]) || 0;
function noteBought(id) {
  const b = G.stats.bought || (G.stats.bought = {});
  b[id] = (b[id] || 0) + 1;
}
function trimBought() {
  for (const id in G.stats.bought || {}) {
    const n = min(boughtOf(id), stockOf(id));
    if (n) G.stats.bought[id] = n;
    else delete G.stats.bought[id];
  }
} // used up: no longer there to sell back
function saleOf(id, n) {
  // your own goods go first, the bought ones last
  const back = clamp(n - max(0, stockOf(id, true) - boughtOf(id)), 0, min(n, boughtOf(id))),
    income = priceOf(id) * (n - back);
  return { back, income, coins: income + DEF[id].value * back };
}
function sell(o, id, n = 1) {
  n = min(n, o.bag[id] || 0);
  if (!n) return;
  const { back, income, coins: m } = saleOf(id, n);
  put(o.bag, id, -n);
  if (back) put(G.stats.bought, id, -back);
  G.wealth[o.team] += m;
  G.stats.sold[id] = (G.stats.sold[id] || 0) + n;
  G.stats.earned += income;
  note(o.x + rr(-12, 12), o.y - D(o).h, '+' + m, '#ffe14a');
  snd('coin', o.x, o.y);
}
function stepPump(o) {
  o.busy = 0;
  if (!o.on) return;
  const a = O(o.in),
    b = O(o.out);
  if (!a || !b || a.cont || b.cont) return;
  const src = [],
    X = floor(a.x),
    Y = floor(a.y) - 4;
  for (let r = 0; r < 9 && src.length < 5; r++)
    for (let k = -r; k <= r && src.length < 5; k++)
      for (const [x, y] of [
        [X + k, Y - r],
        [X + k, Y + r],
        [X - r, Y + k],
        [X + r, Y + k],
      ])
        if (LIQ[matAt(x, y)] && !src.some((s) => s[0] === x && s[1] === y)) {
          src.push([x, y]);
          if (src.length > 4) break;
        }
  if (!src.length) return;
  o.busy = 1;
  if (!o.pow) return;
  o.stroke = (o.stroke || 0) + 0.2;
  if (tick % 30 === 0) snd('pump', o.x, o.y, 0.6);
  const u = floor(b.x),
    v = floor(b.y);
  for (const [x, y] of src) {
    for (let r = 0; r < 7; r++) {
      const p = u + ri(5) - 2,
        q = v - r;
      if (matAt(p, q) === AIR && q > 0) {
        const m = matAt(x, y);
        setM(x, y, AIR);
        setM(p, q, m);
        G.stats.pumped++;
        break;
      }
    }
  }
}

// ------------------------------------------------------------------ lift
function stepCase(o) {
  const e = O(o.of);
  if (!e) {
    if (o.load) for (const id in o.load) for (let k = o.load[id]; k > 0; k--) spawn(id, o.x + rr(-10, 10), o.y - 4, { vy: -1 });
    kill(o);
    plats = plats.filter((p) => p !== o);
    return;
  }
  const rider = objs.find((c) => c.tgt === o.u && c.act === 'push');
  let want = 0;
  if (rider) {
    want = sign(rider.in.y);
    if (want) o.goal = 0;
    if (G.isPlayer(rider)) {
      o.hold = tick + 70;
      if (o.crew) o.goal = 0;
    }
  }
  if (!want && o.goal) {
    const dy = o.goal - o.y;
    if (abs(dy) < 1.5) {
      carry(o, dy);
      o.goal = 0;
      o.vy = 0;
      if (!o.crew) o.hold = tick + 150;
    } else want = sign(dy);
  } // called by the player: it waits there
  e.busy = want ? 1 : 0;
  const crank = want && !e.pow && G.plus; // Plus: no wind, no problem, just slow
  if (want && !e.pow && !crank) {
    if (tick % 50 === 0 && rider) sayC(rider, 'The lift has no power');
    want = 0;
  }
  if (crank && rider && tick % 90 === 0)
    sayC(rider, o.vy || !o.stall ? 'No power, cranking by hand' : 'No power. By hand it will not dig.');
  o.stall = 0;
  if (!want) {
    o.vy = lerp(o.vy, 0, 0.4);
    if (abs(o.vy) < 0.05) o.vy = 0;
  } else {
    const top = crank
      ? deepMode()
        ? 1.3
        : 0.45
      : !deepMode()
        ? 1.9
        : o.goal
          ? clamp(sqrt(abs(o.goal - o.y) * 0.2) + 0.5, 1, 4.4)
          : want < 0
            ? clamp(sqrt(max(0, o.y - e.y) * 0.2) + 0.5, 1, 4.4)
            : 4.4;
    o.vy = clamp(o.vy + want * (abs(o.vy) > 1.9 ? 0.06 : 0.12), -top, top);
  }
  let mv = o.vy;
  const mine = o.goal && !o.crew;
  if (mv > 0) {
    const y = floor(o.y + mv) + 1,
      x0 = floor(o.x) - 15,
      x1 = floor(o.x) + 16;
    let hard = 0,
      soft = 0,
      stop = 0;
    for (let v = floor(o.y); v <= y; v++)
      for (let x = x0; x < x1; x++) {
        const m = matAt(x, v);
        if (!SOLID[m]) continue;
        if (DIGF[m]) soft++;
        else if (ROCKY[m]) hard++;
        else stop = m;
      }
    if (crank && (hard || (soft && !deepMode()))) {
      // in Deep Claim a hand crank gets through earth, slowly
      mv = 0;
      o.vy = 0;
      o.stall = 1;
    } else if (stop) {
      if (stop === GRANITE && G.gaps && (rider || mine)) draught(o.x, o.y + 10);
      if (o.goal && !o.crew) note(o.x, o.y - 24, MATNAME[stop] + ' in the way', '#ffd0a0');
      mv = 0;
      o.vy = 0;
      o.goal = 0;
      if (tick % 30 === 0) {
        sparks(o.x + rr(-12, 12), o.y + 1, 4);
        snd('clink', o.x, o.y);
        if (rider) sayC(rider, MATNAME[stop] + (stop === GRANITE ? '. No way through.' : '. Blast it out of the way.'));
      }
    } else if (hard || soft) {
      const last = o.goal && !o.crew && !crank && o.goal - o.y < 23;
      mv = o.goal && !last ? 0 : crank ? 0.35 : hard ? (tick % (deepMode() ? 8 : 5) === 0 ? 1 : 0) : 0.7;
      if (o.goal && !last) {
        o.goal = 0;
        o.vy = 0;
      }
      if (mv) {
        for (let v = floor(o.y); v <= floor(o.y + mv) + 1; v++)
          for (let x = x0; x < x1; x++) {
            const m = matAt(x, v);
            if (SOLID[m] && (DIGF[m] || ROCKY[m])) {
              setM(x, v, AIR);
              if (x === x0 || x === x1 - 1) continue;
              if (rnd() < 0.05) dust(x, v, TEX[m][(x & 127) | ((v & 127) << 7)]);
            }
          }
        freeStuck(o.x, o.y, 18, 0);
        if (tick % 7 === 0) snd('grind', o.x, o.y, 0.7);
      }
    }
  }
  if (o.y + mv < e.y) {
    mv = e.y - o.y;
    o.vy = 0;
  }
  if (mv > 0 && o.y + mv > cableEnd()) {
    mv = 0;
    o.vy = 0;
    o.goal = 0;
    if (rider && cable0() && tick % 90 === 0) sayC(rider, cableText());
  }
  if (mine && !o.goal) o.hold = max(o.hold || 0, tick + 200); // stopped short, but it still came for the player
  if (mv) carry(o, mv);
  if (o.vy && tick % 24 === 0) snd('hum', o.x, o.y, 0.5);
  if (o.load) stepLoad(o, e);
  if (o.vy || o.goal) o.tail = 0;
  else if ((tick + o.u) % 12 === 0) hangRope(o);
}
function carry(k, dy) {
  for (const o of objs) {
    if (o === k || o.cont || o.gone || abs(o.x - k.x) > 15) continue;
    const kd = D(o).kind;
    if (kd !== 'item' && kd !== 'vehicle' && kd !== 'crew' && kd !== 'digger') continue;
    if (
      dy < 0 &&
      o.id === 'CREW' &&
      !o.inside &&
      (o.act === 'jump' || o.act === 'tumble' || o.act === 'scale') &&
      o.vy > dy &&
      o.y < k.y + 1 &&
      o.y >= k.y + dy
    ) {
      const v = o.vy - dy;
      o.y = k.y + dy;
      o.vy = 0;
      o.ang = 0;
      land(o, o.act === 'scale' ? 0 : v);
      o.y = k.y + dy;
      continue;
    }
    if (
      o.stuck ||
      (o.id === 'CREW' &&
        (o.inside || o.act === 'scale' || o.act === 'hangle' || o.act === 'jump' || o.act === 'rope' || o.act === 'winch'))
    )
      continue;
    if (abs(o.y - k.y) <= 3 && o.vy >= -0.01) {
      o.y = k.y + dy;
      if (kd === 'item') o.rest = true;
    }
  }
  k.y += dy;
}
// Is the next step the open shaft of a lift, with the cage somewhere else?
function shaftAhead(c, dx) {
  const nx = c.x + dx;
  for (const k of plats) {
    if (abs(nx - k.x) > 16 || abs(c.x - k.x) <= 15 || abs(nx - k.x) >= abs(c.x - k.x) || abs(k.y - c.y) <= 4) continue;
    const e = O(k.of);
    if (!e || c.y < e.y - 14) continue;
    let floorNear = false;
    for (let y = 0; y < 22 && !floorNear; y++) if (solid(k.x + sign(c.x - k.x) * 13, c.y + y)) floorNear = true;
    if (!floorNear) return k;
  }
  return null;
}
// Miners stop at the edge instead of strolling in. Down on the stick, or a jump, still goes in.
function waitAtShaft(c, k) {
  c.vx = 0;
  if (!G.isPlayer(c) || (k.goal && !k.crew) || objs.some((q) => q.tgt === k.u && q.act === 'push')) return;
  if (!G.plus) return sayC(c, 'The cage is away. Call it.');
  if ((c.rang || 0) < tick) {
    c.rang = tick + 40;
    if (callLift(c) && k.goal) sayC(c, 'Calling the cage');
  }
}
function callLift(c) {
  // Standing at a shaft and asking for the cage.
  for (const k of plats)
    if (abs(k.x - c.x) < 26 && abs(k.y - c.y) > 6) {
      const e = O(k.of);
      if (!e || c.y < e.y - 14) continue;
      if (!e.pow && !G.plus) {
        sayC(c, 'The lift has no power');
        return true;
      }
      let to = clamp(floor(c.y), e.y, cableEnd());
      if (to > k.y) {
        let y = floor(k.y);
        while (y < to && !solid(k.x, y + 1)) y++;
        if (to - y > 22) {
          if (y - k.y < 6) {
            sayC(
              c,
              !k.tail
                ? 'The shaft ends up there'
                : ropeReach(c, k) || c.y < k.y + ROPE_MAX
                  ? 'It ends up there. Take the rope'
                  : 'The rope does not get down here',
            );
            return true;
          }
          to = y;
          sayC(c, 'It comes as far as it can');
        }
      } // the last bit it digs for the one who called
      else {
        let y = to;
        while (y < k.y && !solid(k.x, y)) y++;
        if (y < k.y) {
          sayC(c, 'The shaft is blocked');
          return true;
        }
      }
      k.goal = to;
      k.crew = 0;
      snd('bell', c.x, c.y);
      return true;
    }
  const k = ropeCall(c);
  if (k) {
    const e = O(k.of);
    if (!e.pow && !G.plus) sayC(c, 'The lift has no power');
    else {
      k.goal = ropeLow(k);
      k.crew = 0;
      snd('bell', c.x, c.y);
      sayC(c, 'It comes as far as it can');
    }
    return true;
  } // from down in the pit: it brings the rope
  return false;
}
