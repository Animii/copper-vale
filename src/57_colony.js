// ------------------------------------------------------------ the colony
// People who live underground. The player marks halls, tunnels and furniture, the people do the rest:
// dig, build, haul, grow food, eat and sleep. Nothing has a price here, goods are what the place is made of.

const colony = () => !!(G && G.S.colony);
// What the trader brings: goods, how many, and the price in gold nuggets.
const TRADE = [
  ['METAL', 2, 3],
  ['COAL', 3, 2],
  ['WOOD', 4, 2],
  ['BREAD', 3, 2],
  ['FLINT', 2, 2],
  ['TFLINT', 1, 2],
  ['DYNA', 1, 2],
  ['ROPE', 1, 3],
  ['LAMP', 2, 2],
];
const FED = 14000, // ticks until a full stomach is empty
  AWAKE = 17000, // and until somebody well rested falls over
  NAP = 1100, // a night in a bed
  HUNGRY = 40,
  TIRED = 28,
  FOLK_MAX = 12,
  LANTERN_R = 115, // how far a lantern shines
  RIB = 60; // one arch every six metres
const WORKS = {
  build: { n: 'Build', d: 'Arches, furniture and houses' },
  food: { n: 'Food', d: 'Pick mushrooms, keep the kitchen going' },
  dig: { n: 'Dig', d: 'Halls and tunnels you have marked' },
  haul: { n: 'Haul', d: 'Bring in what lies about, feed the foundry' },
  chop: { n: 'Fell trees', d: 'When wood runs low' },
};
const OFTEN = ['Never', 'Rarely', 'Normal', 'First'];
const colonyState = () => ({
  halls: [],
  digs: [],
  puts: [],
  ladders: [],
  crumbs: {},
  advised: {},
  prio: { build: 2, food: 2, dig: 2, haul: 2, chop: 2 },
});

// ---- halls and tunnels: areas of ground that are to become air
const wide = (a) => a.x1 - a.x0,
  tall = (a) => a.y1 - a.y0;
const roofAt = (h, x) => floor(h.y1 - tall(h) * sqrt(max(0, 1 - abs((x + 0.5 - (h.x0 + h.x1) / 2) / (wide(h) / 2)) ** 3.2)));
function inArea(a, x, y) {
  if (x < a.x0 || x >= a.x1 || y < a.y0 || y >= a.y1) return false;
  if (a.hall) return y >= roofAt(a, x);
  return min(x - a.x0, a.x1 - 1 - x) + (y - a.y0) >= 4; // a tunnel has round shoulders
}
const digging = () => [...G.digs, ...G.halls.filter((h) => h.st === 'dig')];
const areaBy = (u) => digging().find((a) => a.u === u);
const hallAt = (x, y, all = false) =>
  G.halls.find((h) => (all || h.st === 'done') && x > h.x0 && x < h.x1 && y > h.y0 && y < h.y1 + 6 && y - 4 > roofAt(h, x));
const ribsOf = (h) => {
  const n = max(2, round(wide(h) / RIB)),
    L = [];
  for (let k = 0; k < n; k++) L.push(round(h.x0 + ((k + 0.5) * wide(h)) / n));
  return L;
};
const barsPerRib = (h) => max(1, round(tall(h) / 26));
const barsFor = (h) => ribsOf(h).length * barsPerRib(h);
const dugShare = (a) => (a.n0 ? clamp(1 - cellsOf(a).length / a.n0, 0, 1) : 0);

// What is left to dig, in cells of 8 px. Made from the land, so it is right after loading and when the player helps.
const GRAIN = 8,
  todo = new Map();
function cellsOf(a) {
  let q = todo.get(a.u);
  if (!q || q.g !== G) {
    q = { g: G, t: -99, L: [] };
    for (let y = a.y0; y < a.y1; y += GRAIN)
      for (let x = a.x0; x < a.x1; x += GRAIN) q.L.push({ x: x + GRAIN / 2, y: y + GRAIN / 2, skip: 0, by: 0, byT: 0 });
    todo.set(a.u, q);
  }
  if (tick < q.t || tick - q.t > 40) {
    q.t = tick;
    q.L = q.L.filter((p) => !swept(grainsIn(a, p)));
    if (!a.n0) a.n0 = q.L.length;
  }
  return q.L;
}
function swept(L) {
  // Three grains are not worth a stroke, but left hanging they would be in the way.
  if (L.length > 3) return false;
  for (const [x, y] of L) setM(x, y, AIR);
  return true;
}
function grainsIn(a, p) {
  const L = [];
  for (let y = p.y - GRAIN / 2; y < p.y + GRAIN / 2; y++)
    for (let x = p.x - GRAIN / 2; x < p.x + GRAIN / 2; x++) {
      const m = matAt(x, y);
      if (SOLID[m] && m !== GRANITE && inArea(a, x, y)) L.push([x, y, m]);
    }
  return L;
}
const holding = (c) =>
  c.scaf ||
  tick - (c.creepT || -9) < 2 ||
  gnd(floor(c.x), floor(c.y)) ||
  gnd(floor(c.x), floor(c.y) + 1) ||
  wallAt(c.x, c.y, 1) ||
  wallAt(c.x, c.y, -1) ||
  ceilAt(c.x, c.y);
const reaches = (x, y, p) => abs(p.x - x) <= 19 && p.y - y >= -27 && p.y - y <= 13;
const bare = (p) => !solid(p.x - 6, p.y) || !solid(p.x + 6, p.y) || !solid(p.x, p.y - 6) || !solid(p.x, p.y + 6);
const SIDEWAYS = [0, 9, -9, 14, -14, 18, -18],
  BESIDE = [];
for (let k = 0; k < 19; k++) BESIDE.push(k, -k); // where there may be a wall to hang on to
// Everybody has a side of their own, so that they do not all stand on one spot.
const sides = (c) => SIDEWAYS.slice(c.u % 5).concat(SIDEWAYS.slice(0, c.u % 5));
const taken = (c, x, y) => crowd.some((q) => q !== c && abs(q.x - x) < 7 && abs(q.y - y) < 14);
let crowd = [];
function floorNear(x, y) {
  // so little above the floor that nobody would climb there, a scaffold does better
  for (let k = 1; k < 16; k++) if (gnd(x, y + k)) return true;
  return false;
}
function standFor(c, p) {
  return spotFor(c, p, true) || spotFor(c, p, false);
}
function spotFor(c, p, alone) {
  // somewhere to stand, or at least to hang on, with the cell in reach
  const S = sides(c),
    ok = (x, y) => bodyFree(x, y) && !(alone && taken(c, x, y));
  for (const dx of S) for (let y = p.y - 12, x = p.x + dx; y <= p.y + 25; y++) if (gnd(x, y + 1) && !solid(x, y) && ok(x, y)) return [x, y];
  for (const dy of [4, 12, 20, 26])
    for (const dx of BESIDE) {
      const x = p.x + dx,
        y = p.y + dy;
      if ((wallAt(x, y, 1) || wallAt(x, y, -1) || ceilAt(x, y)) && ok(x, y) && !floorNear(x, y)) return [x, y];
    }
  return null;
}
function scaffoldFor(c, p) {
  // too high up for anybody on the floor: a place for a scaffold, and how high it has to be
  for (const dx of sides(c)) {
    const x = p.x + dx,
      y = p.y + 24;
    if (!bodyFree(x, y) || crowd.some((q) => q !== c && q.scaf && abs(q.x - x) < 22)) continue;
    for (let f = y; f < y + 130 && !solid(x, f); f++) if (gnd(x, f + 1)) return roomUp(x, f, y) ? { at: [x, f], up: y } : null;
  }
  return null;
}
const pickable = (p) => folk().some((c) => standFor(c, p) || scaffoldFor(c, p));
function pickCell(c, a) {
  // From the top down, so that everybody stands on what is dug next. From below only when there is no other way.
  // Two at the same spot is fine, but everybody likes one of their own.
  const L = cellsOf(a).filter((p) => p.skip <= tick);
  crowd = folk();
  for (const p of L)
    p.s =
      (p.y - a.y0) * 1.4 + hypot(p.x - c.x, p.y - c.y) - (reaches(c.x, c.y, p) ? 60 : 0) + (p.by && p.by !== c.u && p.byT > tick ? 90 : 0);
  L.sort((p, q) => p.s - q.s);
  for (const strict of [1, 0])
    for (const p of L) {
      if (!bare(p) || (strict && solid(p.x, p.y - GRAIN) && inArea(a, p.x, p.y - GRAIN))) continue;
      if (reaches(c.x, c.y, p) && holding(c)) return { p, at: [c.x, c.y] };
      const at = standFor(c, p);
      if (at) return { p, at };
    }
  for (const p of L) {
    const q = bare(p) && scaffoldFor(c, p);
    if (q) return { p, ...q };
  }
  return null;
}
function roomUp(x, y, up) {
  // is there nothing in the way between here and higher up
  for (; y > up; y -= 3) if (!bodyFree(x, y)) return false;
  return bodyFree(x, up);
}
function aloft(c, a, t) {
  // on a scaffold: everything in reach from here, then a little higher, false when it is time to climb down
  const free = (p) => p.skip <= tick && abs(p.x - c.x) <= 19 && bare(p);
  if (!t.p || !free(t.p)) {
    const L = cellsOf(a).filter((p) => free(p) && p.y < c.y + 13 && p.y + 24 > c.scaf - 130 && roomUp(c.x, c.y, min(c.y, p.y + 24)));
    L.sort((p, q) => q.y - p.y);
    t.p = L[0] || null;
    if (!t.p) return false;
  }
  c.hewT = tick;
  if (reaches(c.x, c.y, t.p)) {
    if (!hew(c, a, t.p)) t.p.skip = tick + 60;
  } else if (t.p.y < c.y && bodyFree(c.x, c.y - 1)) c.y -= 0.8;
  else t.p.skip = tick + 150;
  return true;
}
function creep(c, [x, y]) {
  // The last bit up to a handhold, which walking there leaves out. False when there or when something is in the way.
  const a = c.x + clamp(x - c.x, -0.8, 0.8),
    b = c.y + clamp(y - c.y, -0.8, 0.8);
  if (hypot(x - c.x, y - c.y) < 0.5 || !bodyFree(a, b)) return false;
  Object.assign(c, { x: a, y: b, creepT: tick, hewT: tick, path: null });
  setAct(c, 'hew');
  return true;
}
function hew(c, a, p) {
  // Slow and steady: also through rock and ore, for which a player needs an explosion.
  if (c.act !== 'hew') setAct(c, 'hew');
  c.hewT = tick;
  c.dir = sign(p.x - c.x) || c.dir;
  p.by = c.u;
  p.byT = tick + 30;
  c.hew = min(24, (c.hew || 0) + pace(c));
  if ((tick + c.u) % 4) return true;
  const L = grainsIn(a, p);
  if (swept(L)) return false;
  L.sort((q, r) => hypot(q[0] - c.x, q[1] - c.y + 9) - hypot(r[0] - c.x, r[1] - c.y + 9));
  let hard = 0;
  for (const [x, y, m] of L) {
    const cost = DIGF[m] ? 0.8 : 2.4;
    if (c.hew < cost) break;
    c.hew -= cost;
    if (!DIGF[m]) hard = 1;
    setM(x, y, AIR);
    G.stats.dug++;
    crumble(x, y, m);
  }
  const loose = objs.filter((o) => o.stuck && abs(o.x - p.x) < 12 && abs(o.y - p.y) < 14);
  freeStuck(p.x, p.y, 10, 0);
  for (const o of loose) if (!o.stuck) o.safe = 1; // a flint must not go off when it drops down the shaft
  gainXp(c, 0.008);
  if ((tick + c.u) % 16 < 4) snd(hard ? 'clink' : 'dig', c.x, c.y, 0.4);
  return true;
}
function crumble(x, y, m) {
  // every so many grains make a lump
  const q = YIELD_BLAST[m];
  if (rnd() < 0.05) dust(x, y, TEX[m][(x & 127) | ((y & 127) << 7)]);
  if (!q) return;
  G.crumbs[m] = (G.crumbs[m] || 0) + 1;
  // a hall leaves plenty of rock, and coal has to last as long as the ore it smelts
  if (G.crumbs[m] < q[1] * (m === ROCK ? 3 : m === COAL ? 0.45 : 1)) return;
  G.crumbs[m] = 0;
  spawn(q[0], x, y, { vx: rr(-0.4, 0.4), vy: -0.6 });
}

// Somebody who does not get to a thing leaves it alone for a while. The others may have more luck.
function shun(c, o, t) {
  const L = {};
  for (const u in c.shuns) if (c.shuns[u] > tick) L[u] = c.shuns[u];
  L[o.u] = tick + t;
  c.shuns = L;
}
const shunned = (c, o) => !!c.shuns && c.shuns[o.u] > tick;

// ---- the one stock of the colony. A store down in a hall is a second door to it.
const stock = () => {
  const h = baseOf(0);
  return h ? h.bag : {};
};
const have = (id) => stock()[id] || 0;
const storeNear = (c) => {
  let b = null,
    d0 = 1e9;
  for (const o of objs) {
    if (o.gone || !ready(o) || (o.id !== 'HUT' && o.id !== 'SHELF') || shunned(c, o)) continue;
    const d = abs(o.x - c.x) + abs(o.y - c.y) * 2.5;
    if (d < d0) {
      d0 = d;
      b = o;
    }
  }
  return b;
};
function toStore(c) {
  // 'there', 'going' or 'fail'
  const s = storeNear(c);
  if (!s) return 'fail';
  const r = goHome(c, s.x + (D(s).door || 0), s.y, 8);
  if (r === 'fail' && s.id === 'SHELF') shun(c, s, 900);
  return r;
}
function stow(c, keep = null) {
  // carry everything in, except what the work needs
  const L = c.inv.filter((o) => !isHose(o) && o.id !== keep);
  if (!L.length) return false;
  if (toStore(c) === 'there') {
    const h = baseOf(0);
    for (const o of L) deposit(c, h, o);
    c.wait = 10;
  }
  return true;
}
function draw1(c, id, n) {
  // take up to n of something out of the stock
  let k = 0;
  while (k < n && have(id) && c.inv.length < slots(c)) {
    put(stock(), id, -1);
    give(c, id).old = 1;
    k++;
  }
  if (k) snd('stow', c.x, c.y, 0.5);
  c.wait = 8;
  return k;
}
const holds = (c, id) => c.inv.filter((o) => o.id === id).length;
const folk = () => objs.filter((c) => c.id === 'CREW' && alive(c) && c.team === 0);
const carried = (id, but) => folk().reduce((n, c) => n + (c === but ? 0 : holds(c, id)), 0);
const furniture = (id) => objs.filter((o) => o.id === id && !o.gone && ready(o));

// ---- the work. `find` offers something to do and how far off it is, `run` does one tick of it and is false when it is over.
const farTo = (c, x, y) => abs(c.x - x) + abs(c.y - y) * 2;
const busyWith = (k, id, but) => folk().filter((c) => c !== but && !G.isPlayer(c) && c.task && c.task.k === k && c.task.id === id).length;
const best = (L) => L.filter(Boolean).reduce((a, b) => (!a || b.d < a.d ? b : a), null);

const JOB = {
  dig: {
    find(c) {
      return best(
        digging().map((a) => {
          if (busyWith('dig', a.u, c) > cellsOf(a).length / 3 || c.noDig > tick) return null;
          const q = pickCell(c, a);
          if (!q) return null;
          return { k: 'dig', id: a.u, d: farTo(c, q.at[0], q.at[1]) - (a.first ? 4000 : 0) };
        }),
      );
    },
    run(c, t) {
      const a = areaBy(t.id);
      if (!a) return false;
      if (c.inv.length) return stow(c);
      if (!t.p) {
        const q = pickCell(c, a);
        if (!q) {
          c.noDig = tick + 60; // nothing in reach: look again a little later
          return false;
        }
        Object.assign(t, q, { t0: tick });
        q.p.by = c.u;
        q.p.byT = tick + 400;
      }
      if (reaches(c.x, c.y, t.p) && holding(c) && bare(t.p)) {
        c.path = null;
        if (!hew(c, a, t.p)) {
          t.p.skip = tick + 60; // done, the list notices a little later
          t.p = null;
        }
        return true;
      }
      const r = goTo(c, t.at[0], t.at[1], 4);
      if (r === 'there' && t.up) {
        c.x = t.at[0];
        c.scaf = t.at[1];
        c.path = null;
        setAct(c, 'hew');
        return aloft(c, a, t);
      }
      if (r === 'there' && !reaches(c.x, c.y, t.p) && creep(c, t.at)) return true;
      if (r === 'fail' || (r === 'there' && !reaches(c.x, c.y, t.p)) || tick - t.t0 > 900) {
        t.p.skip = tick + 150;
        t.p = null;
        t.bad = (t.bad || 0) + 1;
        return t.bad < 6;
      }
      return true;
    },
  },
  build: {
    find(c) {
      const L = G.halls
        .filter((h) => h.st === 'arch' && h.got + carried('METAL', c) < barsFor(h) && (have('METAL') || holds(c, 'METAL')))
        .map((h) => ({ k: 'arch', id: h.u, d: farTo(c, (h.x0 + h.x1) / 2, h.y1) }));
      for (const s of objs)
        if (!s.gone && D(s).kind === 'building' && s.con < 100 && s.team === 0 && !shunned(c, s) && busyWith('site', s.u, c) < 2)
          if (s.con < siteProgressCap(s) - 0.1 || Object.keys(siteLeft(s)).some((id) => have(id) || holds(c, id)))
            L.push({ k: 'site', id: s.u, d: farTo(c, s.x, s.y) });
      return best(L);
    },
  },
  arch: {
    run(c, t) {
      const h = G.halls.find((q) => q.u === t.id);
      if (!h || h.st !== 'arch') return false;
      if (c.inv.some((o) => o.id !== 'METAL')) return stow(c, 'METAL');
      if (!holds(c, 'METAL')) {
        const want = barsFor(h) - h.got - carried('METAL', c);
        if (want < 1 || !have('METAL')) return false;
        const r = toStore(c);
        if (r === 'there') draw1(c, 'METAL', want);
        return r !== 'fail';
      }
      const R = ribsOf(h),
        k = min(R.length - 1, floor(h.got / barsPerRib(h))),
        x = R[k] + (c.u % 2 ? 9 : -9),
        r = goTo(c, x, h.y1, 7);
      if (r === 'fail') {
        c.wait = 60;
        return false;
      }
      if (r !== 'there') return true;
      if (!hammer(c, R[k], 50)) return true;
      invUse(c, 'METAL');
      h.got++;
      note(R[k], roofAt(h, R[k]) + 12, h.got + '/' + barsFor(h), '#ffcf9a');
      if (h.got >= barsFor(h)) hallDone(h);
      return true;
    },
  },
  site: {
    run(c, t) {
      const s = O(t.id);
      if (!s || s.con >= 100) return false;
      const left = siteLeft(s),
        k = Object.keys(left),
        got = c.inv.find((o) => left[o.id]);
      if (got || s.con < siteProgressCap(s) - 0.1) {
        const r = goTo(c, s.x + ((c.u % 3) - 1) * 9, s.y, 10);
        if (r === 'there') workAt(c, s, () => siteNear(c));
        if (r === 'fail') shun(c, s, 600);
        return r !== 'fail';
      }
      if (c.inv.length) return stow(c);
      const id = k.find((q) => have(q));
      if (!id) return false;
      const r = toStore(c);
      if (r === 'there') for (const q of k) draw1(c, q, left[q]);
      return r !== 'fail';
    },
  },
  food: {
    find(c) {
      const L = furniture('FARM')
        .filter((o) => o.ripe >= 100 && !busyWith('pick', o.u, c))
        .map((o) => ({ k: 'pick', id: o.u, d: farTo(c, o.x, o.y) }));
      for (const o of furniture('KITCHEN'))
        if (mealsAt(o) < 12 && (o.bag.MUSH || 0) < 4 && (have('MUSH') || holds(c, 'MUSH')) && !busyWith('feed', o.u, c))
          L.push({ k: 'feed', id: o.u, d: farTo(c, o.x, o.y) });
      return best(L);
    },
  },
  pick: {
    run(c, t) {
      const o = O(t.id);
      if (!o || o.ripe < 100 || c.inv.length >= slots(c)) return false;
      const r = goTo(c, o.x + ((c.u % 3) - 1) * 8, o.y, 8);
      if (r === 'there' && hammer(c, o.x, 40, 'kneel')) {
        o.ripe = 0;
        for (let k = 0; k < 3; k++)
          if (c.inv.length < slots(c)) give(c, 'MUSH');
          else spawn('MUSH', o.x + rr(-8, 8), o.y - 8, { vy: -1 });
        G.stats.got.MUSH = (G.stats.got.MUSH || 0) + 3;
        note(o.x, o.y - 24, '3 mushrooms');
        const b = furniture('KITCHEN').find((q) => mealsAt(q) < 12 && (q.bag.MUSH || 0) < 4);
        if (b) c.task = { k: 'feed', id: b.u };
        return !!b;
      }
      return r !== 'fail';
    },
  },
  feed: {
    // the raw goods a kitchen, a foundry or a steam engine works on
    run(c, t) {
      const o = O(t.id),
        want = o && ready(o) ? wants(o) : {},
        got = c.inv.find((q) => want[q.id]);
      if (got) {
        const r = goTo(c, o.x + (D(o).door || 0), o.y, 8);
        if (r === 'there') {
          for (const q of c.inv.slice())
            if (want[q.id] > 0) {
              want[q.id]--;
              invUse(c, q.id);
              put(o.bag, q.id);
            }
          snd('stow', o.x, o.y);
          c.wait = 8;
        }
        return r !== 'fail';
      }
      if (c.inv.length) return stow(c);
      if (!Object.keys(want).some((id) => have(id))) return false;
      const r = toStore(c);
      if (r === 'there') for (const id in want) draw1(c, id, want[id]);
      return r !== 'fail';
    },
  },
  haul: {
    find(c) {
      const L = [];
      if (c.inv.length) L.push({ k: 'carry', d: 0 });
      const o = looseFor(c, 1e9);
      if (o) L.push({ k: 'carry', id: o.u, d: farTo(c, o.x, o.y) });
      for (const b of objs) {
        if (b.gone || !ready(b) || (b.id !== 'FOUNDRY' && b.id !== 'STEAM') || busyWith('feed', b.u, c)) continue;
        const w = wants(b);
        if (canStart(b) && Object.keys(w).some((id) => have(id) || holds(c, id))) L.push({ k: 'feed', id: b.u, d: farTo(c, b.x, b.y) });
      }
      return best(L);
    },
  },
  carry: {
    run(c) {
      if (c.inv.length >= slots(c)) return stow(c);
      let o = O(c.want);
      if (!o || o.cont || o.stuck || !openFor(c, o) || !worthIt(o)) {
        o = looseFor(c, c.inv.length ? 260 : 1e9); // a full trip is worth a small detour
        c.want = o ? o.u : 0;
      }
      if (!o) return stow(c);
      reserve(c, o);
      const r = goTo(c, o.x, o.y, 7);
      if (r === 'there') {
        take(c, o);
        c.want = 0;
      } else if (r === 'fail') {
        shun(c, o, 900);
        c.want = 0;
      }
      return true;
    },
  },
  chop: {
    find(c) {
      const need = objs.reduce((n, s) => n + (!s.gone && D(s).kind === 'building' && s.con < 100 ? siteLeft(s).WOOD || 0 : 0), 0);
      if (have('WOOD') + carried('WOOD', null) >= 12 + need || busyWith('chop', 0, c) > 1) return null;
      const q = nearestOf(c, (o) => (o.id === 'TREE' && o.con > 0.8 && !o.fall) || o.id === 'TRUNK', 1100);
      return q ? { k: 'chop', id: 0, d: farTo(c, q.x, q.y) + 200 } : null;
    },
    run(c, t) {
      t.t0 = t.t0 || tick;
      if (tick - t.t0 > 1600 || c.inv.length >= slots(c)) return stow(c);
      c.only = ['WOOD'];
      chopJob(c);
      return true;
    },
  },
};
const worthIt = (o) =>
  homeItem(o) || o.id === 'MUSH' || o.id === 'STEW' || o.id === 'BREAD' || (o.id === 'ROCK' && have('ROCK') < 24) || o.id === 'LOAM';
const looseFor = (c, r) =>
  nearestOf(c, (o) => D(o).kind === 'item' && !o.stuck && worthIt(o) && openFor(c, o) && !shunned(c, o) && !o.fuse, r);
const mealsAt = (o) => o.bag.STEW || 0;
const foodText = () => {
  const n = furniture('KITCHEN').reduce((k, o) => k + mealsAt(o), have('STEW'));
  return `${n} stews, ${have('BREAD')} bread, ${have('MUSH')} mushrooms`;
};
function wants(o) {
  // what is missing in there, by id
  const w = {},
    need = { KITCHEN: { MUSH: 4 }, FOUNDRY: { ORE: 4, COAL: 2 }, STEAM: { COAL: 2 } }[o.id] || {};
  for (const id in need) if ((o.bag[id] || 0) < need[id]) w[id] = need[id] - (o.bag[id] || 0);
  return w;
}
const canStart = (o) => o.id !== 'FOUNDRY' || ['ORE', 'COAL'].every((id) => (o.bag[id] || 0) + have(id) > 0); // half a load is a wasted trip
function hammer(c, x, n, act = 'build') {
  // work on something that is not a building site; true when it is done
  c.dir = sign(x - c.x) || c.dir;
  c.toil = tick - (c.toilT || 0) > 3 ? 0 : (c.toil || 0) + pace(c);
  c.toilT = tick;
  c.pose = act;
  if ((tick + c.u) % 16 === 0) snd(act === 'build' ? 'hammer' : 'take', c.x, c.y, 0.6);
  if (c.toil < n) return false;
  c.toil = 0;
  return true;
}
const pace = (c) => (0.62 + (c.mood ?? 60) * 0.0065) * (1 + rank(c) * 0.08);

// ---- one tick of somebody nobody steers
function colonist(c) {
  settle(c);
  c.only = []; // nothing gets picked up in passing
  if (c.nap) return sleepOn(c);
  if (c.act !== 'hew') c.scaf = 0;
  if (c.scaf) {
    // up on a scaffold: stay as long as there is work, stepCrew brings everybody down who does nothing
    const a = c.task && c.task.k === 'dig' && c.rested > TIRED && c.fed > HUNGRY && areaBy(c.task.id);
    if (a) aloft(c, a, c.task);
    return;
  }
  if (c.act === 'dig' || c.act === 'swim') setAct(c, 'jump');
  if (c.rested < TIRED && !c.eating && goSleep(c)) return;
  if ((c.eating || c.fed < HUNGRY) && goEat(c)) return;
  const t = c.task;
  if (t) {
    if (JOB[t.k] && JOB[t.k].run(c, t)) return;
    if (c.task !== t) return; // one thing led to the next
    c.task = null;
    c.want = 0;
    c.path = null;
    c.wait = c.wait || 4;
    return;
  }
  if ((tick + c.u * 7) % 12 === 0) c.task = pickWork(c);
  if (!c.task) loiter(c);
}
function pickWork(c) {
  for (let p = 3; p > 0; p--) {
    const L = Object.keys(WORKS)
      .filter((k) => G.prio[k] === p)
      .map((k) => {
        const t = JOB[k].find(c);
        if (t) t.d += folk().filter((q) => q !== c && q.task && q.task.w === k).length * 160; // not everybody after the same thing
        return t && { ...t, w: k };
      });
    const t = best(L);
    if (t) return t;
  }
  return null;
}
function loiter(c) {
  if (c.inv.length) return stow(c);
  const h = G.halls.find((q) => q.st === 'done') || null,
    b = baseOf(0);
  if (!c.spot || tick > c.spotT) {
    c.spotT = tick + 500 + ri(500);
    c.spot = h ? [round(rr(h.x0 + 30, h.x1 - 30)), h.y1] : b ? [b.x + rr(-60, 60), b.y] : null;
  }
  if (c.spot && c.spot !== 1 && goTo(c, c.spot[0], c.spot[1], 26) !== 'going') c.spot = 1;
  return true;
}
const doing = (c) => {
  // for the list of people
  const t = c.task;
  if (G.isPlayer(c)) return 'Steered by you';
  if (c.nap) return 'Asleep';
  if (c.eating) return 'Off to eat';
  if (!t) return 'Has nothing to do';
  if (t.k === 'dig') return areaBy(t.id) && areaBy(t.id).hall ? 'Digs the hall' : 'Digs a tunnel';
  if (t.k === 'arch') return 'Raises arches';
  if (t.k === 'site') return O(t.id) ? 'Builds: ' + D(O(t.id)).name.toLowerCase() : 'Builds';
  return { pick: 'Picks mushrooms', feed: 'Brings supplies', carry: 'Hauls', chop: 'Fells trees' }[t.k] || 'Works';
};

// ---- food, sleep and mood
function settle(c) {
  if (c.fed !== undefined) return;
  Object.assign(c, { fed: rr(60, 100), rested: rr(55, 100), mood: 60, job: 'colony' });
}
function mealFor(c) {
  const k = furniture('KITCHEN').filter((o) => mealsAt(o) && !shunned(c, o)),
    s = storeNear(c);
  if (k.length) {
    const o = k.reduce((a, b) => (farTo(c, b.x, b.y) < farTo(c, a.x, a.y) ? b : a));
    return { o, id: 'STEW', bag: o.bag, n: 75 };
  }
  for (const [id, n] of [
    ['STEW', 75],
    ['BREAD', 60],
    ['MUSH', 34],
  ])
    if (s && have(id)) return { o: s, id, bag: stock(), n };
  return null;
}
function goEat(c) {
  const m = mealFor(c);
  if (!m) {
    c.eating = 0;
    if (c.fed < 15 && (tick + c.u * 31) % 400 === 0) sayC(c, 'There is nothing to eat');
    return false;
  }
  if (!c.eating) {
    c.eating = 1;
    c.path = null;
  }
  const r = goHome(c, m.o.x + (D(m.o).door || 0) + ((c.u % 5) - 2) * 4, m.o.y, 9);
  if (r === 'fail') shun(c, m.o, m.o.id === 'HUT' ? 60 : 600);
  if (r !== 'there') return true;
  put(m.bag, m.id, -1);
  c.fed = min(100, c.fed + m.n);
  c.ate = m.id;
  c.wait = 60;
  c.pose = 'kneel';
  c.toilT = tick + 60;
  G.stats.meals = (G.stats.meals || 0) + 1;
  snd('eat', c.x, c.y);
  if (c.fed > HUNGRY + 20) c.eating = 0;
  return true;
}
const sleeperOf = (b) => folk().find((c) => c.bed === b.u);
function ownBed(c) {
  const b = O(c.bed);
  if (b && ready(b)) return b;
  c.bed = 0;
  const free = nearestOf(c, (o) => o.id === 'BED' && ready(o) && !sleeperOf(o));
  if (free) c.bed = free.u;
  return free;
}
function goSleep(c) {
  const b = ownBed(c) || baseOf(0); // no bed: the floor of the hut
  if (!b) return false;
  if (c.inv.length) return stow(c);
  const r = goHome(c, b.x + (D(b).door || 0), b.y, 7);
  if (r === 'fail' && b.id === 'BED') c.bed = 0;
  if (r !== 'there') return true;
  c.inside = b.u;
  c.nap = 1;
  c.vx = c.vy = 0;
  setAct(c, 'walk');
  return true;
}
function sleepOn(c) {
  const b = O(c.inside),
    bed = b && b.id === 'BED';
  if (!b) {
    c.nap = 0;
    c.inside = 0;
    return;
  }
  c.rested = min(100, c.rested + (bed ? 100 : 62) / NAP);
  if ((tick + c.u * 13) % 70 === 0) note(b.x + (bed ? -6 : 12), b.y - (bed ? 14 : D(b).h), 'z', '#cfe0ff');
  if (c.rested < 100) return;
  c.sleptIn = bed ? (litAt(b.x, b.y) ? 'lit' : 'dark') : 'floor';
  getUp(c);
}
function getUp(c) {
  c.nap = 0;
  if (c.inside) leave(c);
}
const litAt = (x, y) => furniture('LANTERN').some((o) => abs(o.x - x) < LANTERN_R && abs(o.y - y) < 80);
// What makes somebody happy, with the reason, so that the player can read it.
function feelings(c) {
  const L = [];
  if (c.sleptIn === 'lit') L.push([14, 'Has a bed in the light']);
  if (c.sleptIn === 'dark') L.push([-4, 'Sleeps in the dark, a lantern would help']);
  if (c.sleptIn === 'floor') L.push(bedsN() < folk().length ? [-16, 'Slept on the floor of the hut'] : [4, 'Looks forward to a real bed']);
  if (c.ate === 'STEW') L.push([14, 'Had a warm stew']);
  if (c.ate === 'MUSH') L.push([-6, 'Had to eat raw mushrooms']);
  if (c.fed < 15) L.push([-28, 'Is starving']);
  if (c.rested < 10) L.push([-14, 'Can hardly stand']);
  const h = hallAt(c.x, c.y - 4);
  if (h && furniture('LANTERN').some((o) => hallAt(o.x, o.y - 4) === h)) L.push([6, 'Likes the bright hall']);
  return L;
}
const mainFeeling = (c) => {
  const L = feelings(c).sort((a, b) => (c.mood < 50 ? a[0] - b[0] : b[0] - a[0]));
  return L.length ? L[0][1] : 'Is waiting to see what this place becomes';
};
const moodWord = (m) => (m >= 72 ? 'Happy' : m >= 52 ? 'Content' : m >= 34 ? 'Grumpy' : 'Miserable');
const avgMood = () => {
  const L = folk().filter((c) => c.mood !== undefined);
  return L.length ? L.reduce((n, c) => n + c.mood, 0) / L.length : 60;
};
const STEP = 20,
  RIPE = 8600; // ticks until a mushroom bed can be picked
function stepNeeds() {
  for (const c of folk()) {
    settle(c);
    if (!G.isPlayer(c) && !c.nap) {
      // somebody you steer yourself is never hungry or tired
      c.fed = max(0, c.fed - (100 * STEP) / FED);
      c.rested = max(0, c.rested - (100 * STEP) / AWAKE);
    }
    const goal = clamp(56 + feelings(c).reduce((n, q) => n + q[0], 0), 0, 100);
    c.mood += clamp(goal - c.mood, -0.24, 0.24);
    if (c.mood > 18 || G.isPlayer(c)) c.sad = 0;
    else c.sad = (c.sad || 0) + STEP;
    if (c.sad === 60 * STEP) {
      say(0, c.name + ' is miserable and wants to leave');
      sayC(c, 'I cannot live like this');
    }
    if (c.sad > 5000 && folk().length > 3) moveOut(c);
  }
}
function moveOut(c) {
  if (c.nap) getUp(c);
  dropAll(c);
  for (let k = 0; k < 8; k++) smoke(c.x, c.y - 8, 2);
  say(0, c.name + ' has packed up and left');
  kill(c);
}

function pullOut(c) {
  // Nobody is left behind, and nobody digs a way out that is not in the plan.
  const b = baseOf(0);
  if (!b) return;
  for (let k = 0; k < 6; k++) smoke(c.x, c.y - 8, 2);
  Object.assign(c, { x: b.x + 26, y: topY(b.x + 26), vx: 0, vy: 0, trap: 0, path: null, task: null, scaf: 0, eating: 0 });
  setAct(c, 'walk');
  say(0, c.name + ' was stuck down there. The others have pulled them out');
}

// ---- newcomers
const bedsN = () => furniture('BED').length;
function stepArrivals() {
  const L = folk(),
    b = baseOf(0);
  if (!b || L.length >= min(FOLK_MAX, bedsN()) || avgMood() < 45) {
    G.nextIn = 0;
    return;
  }
  if (!G.nextIn) G.nextIn = tick + 900;
  if (tick < G.nextIn) return;
  G.nextIn = tick + 1800;
  const x = b.x + 150,
    c = newCrew(0, x, topY(x), { col: L.length % SHIRT.length });
  settle(c);
  G.stats.came = (G.stats.came || 0) + 1;
  G.banner = { t: `<b>${c.name} moves in.</b> ${L.length + 1} people live here now.`, until: tick + 360 };
  snd('goal');
}

// ---- from marked ground to a hall
function hallDug(h) {
  // an even floor, but shafts that lead on down stay open
  const others = G.digs.filter((a) => a.y1 > h.y1 + 6);
  for (let x = h.x0; x < h.x1; x++) {
    if (others.some((a) => x >= a.x0 - 1 && x <= a.x1) || plats.some((k) => abs(k.x - x) < 17)) continue;
    let deep = 0;
    while (deep < 40 && !solid(x, h.y1 + deep)) deep++;
    if (deep >= 40) continue;
    for (let y = h.y1; y < h.y1 + max(6, deep); y++) if (matAt(x, y) !== GRANITE) setM(x, y, ROCK);
  }
  h.st = 'arch';
  h.got = h.got || 0;
  todo.delete(h.u);
  say(0, 'The hall is dug out. It needs ' + barsFor(h) + ' copper bars for its arches');
  snd('goal');
}
function hallDone(h) {
  h.st = 'done';
  G.stats.halls = (G.stats.halls || 0) + 1;
  G.banner = {
    t: '<b>The hall stands!</b> Now it needs beds, a lantern and something to eat. Open the plan to furnish it.',
    until: tick + 620,
  };
  snd('win');
  for (const x of ribsOf(h)) sparks(x, roofAt(h, x) + 6, 6);
}
function tunnelDug(a) {
  G.digs = G.digs.filter((q) => q !== a);
  todo.delete(a.u);
  if (wide(a) <= 40 && tall(a) >= 50) setLadder(a);
}
function setLadder(a) {
  // on the side that has a wall most of the way
  const wall = (x) => {
    let n = 0;
    for (let y = a.y0; y < a.y1; y += 4) if (solid(x, y)) n++;
    return n;
  };
  const s = a.side || (wall(a.x1 + 1) >= wall(a.x0 - 2) ? 1 : -1);
  G.ladders.push({ x: s > 0 ? a.x1 - 5 : a.x0 + 4, y0: a.y0, y1: a.y1, s });
}
const onLadder = (x, y) => colony() && G.ladders.some((l) => abs(l.x - x) < 12 && y > l.y0 - 8 && y < l.y1 + 4);
function crumbsOnly(a, L) {
  // The last bits that nobody can get at fall by themselves.
  if (a.still > 900 && L.length <= a.n0 * 0.1) return true;
  return L.length <= max(2, a.n0 * 0.02) && L.every((p) => p.skip > tick || !bare(p) || !pickable(p));
}
function stepAreas() {
  for (const a of digging()) {
    const L = cellsOf(a);
    a.still = L.length === a.stillN ? (a.still || 0) + 15 : 0; // ticks without any progress
    a.stillN = L.length;
    if (crumbsOnly(a, L)) for (const p of L) for (const [x, y] of grainsIn(a, p)) setM(x, y, AIR);
    if (L.length) continue;
    if (a.hall) hallDug(a);
    else tunnelDug(a);
  }
  for (const q of G.puts.slice()) {
    // furniture that was planned before its hall stood
    if (!hallAt(q.x, q.y - 4)) continue;
    G.puts = G.puts.filter((r) => r !== q);
    if (!placeProblem(q.id, q.x, q.y)) siteAt(q.id, q.x, q.y);
  }
}
function siteAt(id, x, y) {
  const s = spawn(id, x, y, { con: 2, team: 0, got: {} });
  if (!D(s).room) {
    levelGround(x, y, D(s).w / 2);
    decos = decos.filter((q) => abs(q[0] - x) > D(s).w / 2 + 4 || abs(q[1] - y) > 20);
  }
  layBed(s);
  return s;
}

// ---- furniture that does something by itself
function stepRoom(o) {
  if (o.id === 'FARM') {
    if ((o.ripe || 0) < 100) o.ripe = min(100, (o.ripe || 0) + 100 / RIPE);
  } else if (o.id === 'KITCHEN') {
    o.busy = o.cook > 0 ? 1 : 0;
    if (!o.cook && (o.bag.MUSH || 0) >= 2 && mealsAt(o) < 12) {
      put(o.bag, 'MUSH', -2);
      o.cook = 1;
    }
    if (!o.cook) return;
    o.cook++;
    if (tick % 16 === 0) smoke(o.x - 8, o.y - 36, 1);
    if (tick % 60 === 0) snd('bubble', o.x, o.y, 0.5);
    if (o.cook < 320) return;
    o.cook = 0;
    put(o.bag, 'STEW', 3);
    note(o.x, o.y - 44, '3 stews');
  }
}

function seep() {
  // Water in the ground goes away again, or the rain would fill the halls. A strip of the land every tick.
  const n = N >> 8;
  for (let i = (tick & 255) * n, e = i + n; i < e; i++) if (mat[i] === WATER && bg[i]) setM(i % W, (i / W) | 0, AIR);
}
function stepColony() {
  stepScout();
  seep();
  if (tick % 15 === 0) stepAreas();
  if (tick % STEP === 0) stepNeeds();
  if (tick % 60 === 0) {
    stepArrivals();
    advise();
  }
}

// ---- what there is to do, and what is missing
function colonyHint() {
  const h = G.halls.find((q) => q.st !== 'done');
  if (h && h.st === 'dig') return `Hall <em>${floor(dugShare(h) * 100)} %</em> dug`;
  if (h)
    return `Arches <em>${h.got}/${barsFor(h)}</em>${noBars() ? (fuelOut() ? ' &nbsp; no coal for bars' : ' &nbsp; no copper bars left') : ''}`;
  return missing() || idleHint();
}
function shortOf() {
  // what a building site or the foundry is waiting for: [building, material]
  const lacks = (id) => !have(id) && !carried(id, null),
    s = objs.find((o) => !o.gone && D(o).kind === 'building' && o.con < 100 && o.team === 0),
    k = s && Object.keys(siteLeft(s)).find(lacks);
  if (k) return [s, k];
  const f = furniture('FOUNDRY')[0],
    w = f && !f.job && ['ORE', 'COAL'].find((id) => lacks(id) && !(f.bag[id] > 0));
  return w ? [f, w] : null;
}
const noBars = () => !have('METAL') && !carried('METAL', null),
  fuelOut = () => (shortOf() || [])[1] === 'COAL';
const ADVICE = {
  METAL: 'A foundry makes them from copper ore and coal, and the trader in the hut has some for gold nuggets.',
  ORE: 'Mark a tunnel through the orange veins.',
  COAL: 'The foundry burns it. Mark a tunnel through a black seam, or get some from the trader in the hut for gold nuggets. No seam in sight? <b>Knock</b> on the ground and listen.',
  ROCK: 'Mark a tunnel through grey stone.',
  WOOD: 'They fell trees for it if you let them, see Work in the list of people.',
};
function advise() {
  // The first time something runs out, say once where to get more.
  const h = G.halls.find((q) => q.st === 'arch' && q.got < barsFor(q)),
    q = shortOf(),
    id = h && noBars() && !fuelOut() ? 'METAL' : q && q[1];
  if (!ADVICE[id] || G.advised[id] || (G.banner && tick < G.banner.until)) return;
  G.advised[id] = 1;
  G.banner = { t: `<b>No ${DEF[id].name.toLowerCase()} left.</b> ${ADVICE[id]}`, until: tick + 640, keep: tick + 260 };
}
function missing() {
  const q = shortOf();
  if (q) return `${q[0].id === 'FOUNDRY' && q[0].con >= 100 ? 'The foundry' : D(q[0]).name} waits for ${DEF[q[1]].name.toLowerCase()}`;
  const waits = G.prio.dig && idle().length && digging().some((a) => a.still > 4000 && !busyWith('dig', a.u, null));
  return waits ? 'Nobody gets to one of your marks' : '';
}
const awake = () => folk().filter((c) => !G.isPlayer(c) && !c.nap),
  idle = () => awake().filter((c) => !c.task && !c.eating);
function idleHint() {
  if (folk().length > bedsN() && G.halls.length) return `Beds <em>${bedsN()}/${folk().length}</em>`;
  return !digging().length && idle().length > awake().length / 2 ? 'They have nothing to do' : '';
}
const BUILT = (id, n, t) => ({ k: id, n, t, f: () => furniture(id).length });
const colonyGoals = () => [
  { k: 'mark', n: 1, t: 'Open the plan and mark a hall', f: () => G.halls.length },
  { k: 'hall', n: 1, t: 'Let them dig it out and raise the arches', f: () => G.stats.halls || 0 },
  BUILT('BED', 3, 'Put 3 beds into the hall'),
  BUILT('LANTERN', 1, 'Light the hall with a lantern'),
  BUILT('FARM', 2, 'Grow food: 2 mushroom beds'),
  BUILT('KITCHEN', 1, 'Build a kitchen for warm meals'),
  BUILT('FOUNDRY', 1, 'Build a foundry for more copper bars'),
  { k: 'METAL', n: 12, t: 'Smelt 12 copper bars', f: () => G.stats.made.METAL || 0 },
  { k: 'folk', n: 9, t: 'A bed for everybody who wants to come: 9 people', f: () => folk().length },
  { k: 'halls', n: 2, t: 'Raise a second hall', f: () => G.stats.halls || 0 },
  { k: 'mood', n: 70, t: 'Make them happy: 70 % mood', f: () => (folk().length > 8 ? floor(avgMood()) : 0) },
];

// ---- drawing
function drawHalls(g, vis) {
  for (const l of G.ladders) if (vis(l.x, (l.y0 + l.y1) / 2, l.y1 - l.y0)) drawLadder(g, l);
  for (const c of folk()) if (c.scaf && c.act === 'hew') drawScaffold(g, c);
  for (const h of G.halls) if (h.st !== 'dig' && vis((h.x0 + h.x1) / 2, h.y1, wide(h))) drawArches(g, h);
}
function drawScaffold(g, c) {
  const x = round(c.x),
    y = round(c.y) + 1,
    f = round(c.scaf) + 1;
  if (f - y < 3) return;
  for (const [X, w, col] of [
    [x - 9, 2, '#6a4626'],
    [x + 8, 2, '#5a3a1e'],
  ]) {
    g.fillStyle = col;
    g.fillRect(X, y, w, f - y);
  }
  g.fillStyle = '#7a5230';
  for (let Y = f - 14; Y > y + 5; Y -= 14) g.fillRect(x - 9, Y, 19, 1);
  g.fillStyle = '#b98448';
  g.fillRect(x - 11, y, 23, 2);
}
function drawShaftRoof(g, l) {
  // where a shaft comes out in the open
  const m = l.x - l.s * 9,
    y = l.y0 - 24;
  g.fillStyle = '#6a4626';
  g.fillRect(m - 17, y, 2, 28);
  g.fillRect(m + 16, y, 2, 28);
  for (let k = 0; k < 9; k++) {
    g.fillStyle = k % 3 ? '#8a5a32' : '#5a3a1e';
    g.fillRect(m - 22 + k * 2, y - k, 45 - k * 4, 1);
  }
  g.fillStyle = '#4a2e18';
  g.fillRect(m - 23, y + 1, 47, 2);
}
function drawLadder(g, l) {
  if (!under(l.x, l.y0 - 12)) drawShaftRoof(g, l);
  for (let y = l.y0; y < l.y1; y++) {
    if (!solid(l.x + l.s * 6, y) || solid(l.x, y)) continue; // only where there is a wall to lean on
    g.fillStyle = '#6a4626';
    g.fillRect(l.x - 3, y, 1, 1);
    g.fillRect(l.x + 3, y, 1, 1);
    if (y % 6 === 0) {
      g.fillStyle = '#b98448';
      g.fillRect(l.x - 3, y, 7, 1);
    }
  }
}
function drawArches(g, h) {
  const R = ribsOf(h),
    per = barsPerRib(h),
    half = wide(h) / R.length / 2;
  R.forEach((x, k) => {
    const part = clamp((h.got - k * per) / per, 0, 1);
    if (h.st !== 'done' && part <= 0) {
      g.globalAlpha = 0.35;
      g.fillStyle = '#e8b07a';
      for (let y = ceil(roofAt(h, x)); y < h.y1; y += 6) g.fillRect(x, y, 2, 3);
      g.globalAlpha = 1;
      return;
    }
    const top = ceil(roofAt(h, x)),
      from = round(lerp(h.y1, top, part));
    g.fillStyle = '#6e3b22';
    g.fillRect(x - 1, from, 4, h.y1 - from);
    g.fillStyle = '#c47a48';
    g.fillRect(x - 1, from, 1, h.y1 - from);
    g.fillStyle = '#4c2614';
    g.fillRect(x - 3, h.y1 - 3, 8, 3);
    if (part < 1) return;
    for (let X = ceil(x - half); X < x + half; X++) {
      const y = floor(roofAt(h, X));
      if (y > h.y1 - 8 || solid(X, y + 3) || !solid(X, y - 4)) continue; // no lining across a shaft
      g.fillStyle = '#6e3b22';
      g.fillRect(X, y - 1, 1, 5);
      g.fillStyle = '#c47a48';
      g.fillRect(X, y - 1, 1, 1);
    }
  });
}
// What is marked but not dug yet, also outside the plan.
function drawMarks(g) {
  g.fillStyle = '#ffdf4a';
  for (const a of digging())
    for (const p of cellsOf(a)) {
      g.globalAlpha = 0.16;
      g.fillRect(p.x - 4, p.y - 4, 8, 8);
      g.globalAlpha = 0.5;
      if ((p.x + p.y) % 16 === 0) g.fillRect(p.x - 1, p.y - 1, 2, 2);
    }
  g.globalAlpha = 0.4;
  for (const q of G.puts) {
    const s = SPR[q.id];
    g.drawImage(s.c, round(q.x - s.ox), round(q.y - s.oy));
  }
  g.globalAlpha = 1;
}
function drawRoomExtras(g, o, x, y) {
  if (o.id === 'BED') {
    const c = objs.find((q) => q.id === 'CREW' && q.nap && q.inside === o.u);
    if (!c) return;
    g.fillStyle = '#f0b98a';
    g.fillRect(round(x) - 9, round(y) - 11, 5, 4);
    g.fillStyle = '#6a4226';
    g.fillRect(round(x) - 9, round(y) - 12, 5, 1);
    g.fillStyle = css(SHIRT[c.col % SHIRT.length]);
    g.fillRect(round(x) - 4, round(y) - 11 + ((tick >> 5) & 1), 15, 4);
  } else if (o.id === 'FARM') {
    const n = floor(((o.ripe || 0) / 100) * 5.99);
    for (let k = 0; k < 6; k++) {
      const s = min(3, floor((n + (k % 3)) / 2)),
        X = round(x) - 15 + k * 6;
      if (!s) continue;
      g.fillStyle = '#efe3c8';
      g.fillRect(X, round(y) - 8 - s, 1, s + 1);
      g.fillStyle = o.ripe >= 100 ? '#e2574a' : '#b98a6a';
      g.fillRect(X - s + 1, round(y) - 9 - s, s * 2 - 1, 2);
    }
  } else if (o.id === 'KITCHEN') {
    const n = mealsAt(o);
    for (let k = 0; k < min(4, ceil(n / 3)); k++) {
      g.fillStyle = '#c9783c';
      g.fillRect(round(x) + 4 + k * 4, round(y) - 17, 3, 2);
    }
    if (o.cook && tick % 8 < 5) {
      g.fillStyle = '#ffb03a';
      g.fillRect(round(x) - 11 + (tick % 3), round(y) - 6, 3, 3);
    }
  }
}
function drawThought(g, c, x, y) {
  // a small bubble over somebody who misses something
  const t = c.nap ? '' : c.fed < 18 ? 'MUSH' : c.rested < 14 ? 'z' : c.mood < 26 ? '!' : '';
  if (!t || (tick + c.u * 17) % 160 > 100) return;
  const X = round(x) + 5,
    Y = round(y) - 36;
  g.fillStyle = '#1a1216';
  g.fillRect(X - 1, Y - 1, 13, 12);
  g.fillStyle = '#f4ead6';
  g.fillRect(X, Y, 11, 10);
  g.fillRect(X, Y + 10, 2, 3);
  if (t === 'MUSH') return spr(g, 'MUSH', X + 5, Y + 9);
  g.fillStyle = t === 'z' ? '#3a5a9a' : '#b0301e';
  if (t === 'z') {
    g.fillRect(X + 3, Y + 2, 5, 1);
    g.fillRect(X + 6, Y + 3, 1, 1);
    g.fillRect(X + 5, Y + 4, 1, 1);
    g.fillRect(X + 4, Y + 5, 1, 1);
    g.fillRect(X + 3, Y + 6, 5, 1);
  } else {
    g.fillRect(X + 5, Y + 2, 2, 4);
    g.fillRect(X + 5, Y + 7, 2, 1);
  }
}
