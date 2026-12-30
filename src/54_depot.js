// ------------------------------------------------------------ a mine with levels
// Granite lies under every layer and has a few gaps. The way down is a tunnel to one of them
// and another lift. A depot beside a shaft sends up whatever crew, lorries and trains bring.

// ---- the granite and its gaps
function gapsAt(y) {
  // the ones in the next granite below
  const L = (G.gaps || []).filter((q) => q.y > y - 20),
    next = min(...L.map((q) => q.y));
  return L.filter((q) => q.y === next);
}
const lifts = () => objs.filter((o) => o.id === 'ELEVATOR' && ready(o));
const through = (q) => lifts().some((e) => abs(e.x - q.x) < q.w + 8 && e.y < q.y && q.y - e.y < 420);
function draught(x, y) {
  // granite stopped somebody: which way is the nearest gap?
  const L = (G.gaps || []).filter((g) => abs(g.y - y) < 60),
    q = nearestTo(L, x, y, 1e9);
  if (!q || L.some((g) => g.seen || abs(x - g.x) < g.w) || (G.banner && G.banner.until > tick + 150)) return;
  q.seen = 1; // one message at a time
  const side = q.x > x ? 'right' : 'left',
    far = round(abs(q.x - x) / 10);
  G.banner = {
    t:
      L.length > 1
        ? `<b>Granite.</b> Nothing gets through. But you feel a draught from the ${side}: there is a gap ${far} m over there. It is not the only one.`
        : `<b>Granite, all the way across.</b> But you feel a draught from the ${side}. The only gap is ${far} m over there: dig a tunnel to it.`,
    until: tick + 700,
  };
  snd('goal');
}
function stepGaps() {
  for (const p of G.players) {
    const c = O(p.cur),
      L = c && alive(c) && !c.inside ? gapsAt(c.y) : [];
    if (!L.length) continue;
    const up = L[0].y - c.y,
      q = L.find((g) => !g.found && abs(c.x - g.x) < g.w);
    if (veil) for (const g of L) if (!g.seen && bg[g.x + g.y * W] & KNOWN) g.seen = 1; // somebody has looked there
    if (q && up < 90 && !newsWaits()) {
      q.found = q.seen = 1;
      G.banner = {
        t: `<b>A gap in the granite!</b> ${G.plus ? 'A lift gets through here.' : ''} The site digs its own room, and the power cable comes along the tunnel.`,
        until: tick + 700,
      };
      snd('goal');
    } else if (up < 46 && up > 0 && under(c.x, c.y - 8) && [2, 6, 10].some((k) => matAt(c.x, c.y + k) === GRANITE)) draught(c.x, c.y);
  }
}
function gapHint(c) {
  // for the goal bar: the nearest one on either side
  const all = c && under(c.x, c.y - 8) ? gapsAt(c.y) : [],
    L = all.filter((q) => q.seen);
  if (!L.length || all.some(through) || L[0].y - c.y > 330 || L.some((q) => abs(q.x - c.x) < 24)) return '';
  const d = (s) => min(...L.filter((q) => sign(q.x - c.x) === s).map((q) => round(abs(q.x - c.x) / 10))),
    left = d(-1) < 1e9 ? `← ${d(-1)} m` : '',
    right = d(1) < 1e9 ? `${d(1)} m →` : '';
  return `${left && right ? 'Gaps' : 'Gap'} in the granite <em>${left}${left && right ? ' &nbsp; ' : ''}${right}</em>`;
}

// ---- building underground: the site digs its own room
const deepSite = (x, y) => deepMode() && under(floor(x), floor(y) - 6) && y > topY(x) + 60;
function carveRoom(x, y, d) {
  const got = {},
    hw = floor(d.w / 2) + 5,
    h = d.h + 4;
  for (let Y = y - h; Y < y; Y++)
    for (let X = x - hw; X <= x + hw; X++) {
      if (X < 2 || X > W - 3) continue;
      const cut = 9 - (Y - (y - h));
      if (cut > 0 && abs(X - x) > hw - cut) continue; // corners stay round
      const m = matAt(X, Y);
      if (!SOLID[m] || m === GRANITE) continue;
      got[m] = (got[m] || 0) + 1;
      setM(X, Y, AIR);
      if (rnd() < 0.03) dust(X, Y, TEX[m][(X & 127) | ((Y & 127) << 7)]);
    }
  for (const m in got) {
    const q = YIELD_BLAST[m];
    if (q && +m !== ROCK) for (let k = floor(got[m] / q[1]); k > 0; k--) spawn(q[0], x + rr(-hw, hw) * 0.7, y - 6, { vy: -1, fresh: 20 });
  }
  for (const o of objs)
    if (o.stuck && !o.gone && abs(o.x - x) <= hw + 4 && o.y > y - h - 6 && o.y < y + 6) {
      o.stuck = 0;
      o.x = clamp(o.x, x - hw + 4, x + hw - 4);
      o.y = y - 1;
      o.vx = o.vy = 0;
    } // a flint in the wall is put down, not dropped
  freeStuck(x, y - h / 2, max(hw, h / 2) + 2, 0);
  snd('crumble', x, y);
}
// The lift whose shaft comes down to this level: that is where the power comes from.
function shaftHere(o) {
  let b = null,
    d0 = 1e9;
  for (const k of plats) {
    const e = O(k.of);
    if (!e || !ready(e) || e === o || e.team !== o.team || e.y > o.y - 60) continue;
    if (!liftStops(k).some((s) => abs(s[1] - o.y) < 90)) continue;
    const d = abs(k.x - o.x);
    if (d < d0) {
      d0 = d;
      b = e;
    }
  }
  return b;
}
function stepCables() {
  // a lift that was built before its tunnel reached a shaft gets its cable as soon as it does
  if (!G.plus) return;
  for (const e of lifts()) {
    if (e.y < topY(e.x) + 60 || G.lines.some((l) => l[0] === e.u || l[1] === e.u)) continue;
    const b = shaftHere(e);
    if (b && connect(b.u, e.u)) {
      note(e.x, e.y - D(e).h - 16, 'Cable connected', '#a8d8ff');
      snd('clank', e.x, e.y);
    }
  }
}
function noCable(x, y) {
  // for the placing tip
  return deepSite(x, y) && !shaftHere({ x, y, team: 0 }) ? '. No shaft reaches this floor yet, so no power until a tunnel does' : '';
}
function cableWay(g, u, v, c) {
  // along the tunnel and up the shaft, not straight through the rock
  const [t, b] = u.y < v.y ? [u, v] : [v, u];
  if (!deepMode() || t.id !== 'ELEVATOR' || b.y - t.y < 90 || abs(b.x - t.x) < 40) return false;
  const y = b.y - D(b).h * 0.6,
    x = t.x + sign(b.x - t.x) * 16;
  ln(g, x, t.y - 30, x, y - 4, c);
  const n = max(1, round(abs(b.x - x) / 70));
  for (let k = 0; k < n; k++) cable(g, lerp(x, b.x, k / n), y - 4, lerp(x, b.x, (k + 1) / n), y - 4, c, 0.06);
  return true;
}

// ---- the depot
const SKIP = 40,
  HEAP = 60; // what the cage takes in one go, and how much may lie about at the top
function shaftOf(o) {
  // the lift that stops beside a depot
  if (o.lkT !== undefined && tick >= o.lkT && tick - o.lkT < 30) return o.lk ? O(o.lk) || null : null;
  let b = null,
    d0 = 96;
  for (const k of plats) {
    const e = O(k.of),
      d = abs(k.x - o.x);
    if (!e || k.gone || !ready(e) || e.team !== o.team || e.y > o.y - 40 || d > d0) continue;
    if (liftStops(k).some((s) => abs(s[1] - o.y) < 26)) {
      b = k;
      d0 = d;
    }
  }
  o.lk = b ? b.u : 0;
  o.lkT = tick;
  return b;
}
const stopAt = (k, y) => {
  const L = liftStops(k);
  return L.length ? L.reduce((a, b) => (abs(b[1] - y) < abs(a[1] - y) ? b : a))[1] : y;
};
const depots = (team = 0) => objs.filter((o) => o.id === 'DEPOT' && !o.gone && ready(o) && o.team === team);
function upTop(k) {
  // who takes the load at the upper end: the hut, another depot, or nobody
  const e = O(k.of);
  return (
    objs.find((h) => D(h).base && ready(h) && !h.gone && h.team === e.team && abs(h.x - e.x) < 300 && abs(h.y - e.y) < 90) ||
    depots(e.team).find((d) => abs(d.x - e.x) < 96 && abs(d.y - e.y) < 40) ||
    null
  );
}
const heapAt = (e) => objs.filter((o) => !o.gone && !o.cont && HAULS().includes(o.id) && abs(o.x - e.x) < 70 && abs(o.y - e.y) < 30).length;
function hops(d, n = 1) {
  // how many shafts to the hut, 0 when the way is cut
  const k = shaftOf(d);
  if (!k || n > 6) return 0;
  const h = upTop(k),
    e = O(k.of);
  if (h && D(h).base) return n;
  const q = h && h !== d && shaftOf(h) ? h : depots(d.team).find((o) => o !== d && abs(o.y - e.y) < 90 && shaftOf(o));
  return q ? hops(q, n + 1) : 0;
}
const depotLoad = (o) => sendsUp(o).reduce((n, k) => n + (o.bag[k] || 0), 0);
function stepDepot(o) {
  if ((tick + o.u) % 6) return;
  const n = depotLoad(o),
    k = n ? shaftOf(o) : null;
  if (!k) {
    o.since = 0;
    return;
  }
  if (!o.since) o.since = tick;
  if (k.load || (n < 10 && tick - o.since < 420) || o.pause > tick || !cageFree(k, o)) return;
  const y = stopAt(k, o.y);
  if (!upTop(k) && heapAt(O(k.of)) > HEAP) {
    o.full = tick;
    return;
  }
  if (abs(k.y - y) > 3 || abs(k.vy) > 0.05) {
    keepCage(k, o);
    sendCage(k, floor(y));
    return;
  }
  keepCage(k, o);
  const L = {};
  let m = 0;
  for (const id of sendsUp(o))
    while (o.bag[id] && m < SKIP) {
      put(o.bag, id, -1);
      put(L, id);
      m++;
    }
  k.load = L;
  k.loadT = tick + 26;
  k.loadBy = o.u;
  o.since = 0;
  o.pause = tick + 60;
  snd('stow', k.x, k.y);
  snd('stow', k.x + 6, k.y);
}
function stepLoad(k, e) {
  // the cage with ore on it
  if (k.goal || abs(k.vy) > 0.05) return;
  if (abs(k.y - e.y) <= 2) {
    if (tick >= (k.loadT || 0)) tipOut(k, e);
    return;
  }
  if (tick >= (k.loadT || 0) && tick % 8 === 0 && cageFree(k, { u: k.loadBy })) sendCage(k, floor(e.y));
}
function tipOut(k, e) {
  const L = k.load,
    n = bagN(L),
    h = upTop(k);
  k.load = 0;
  G.stats.lifted = (G.stats.lifted || 0) + n;
  snd('clank', k.x, k.y, 0.6);
  if (h && D(h).base) {
    e.ropeTo = h.u;
    const v = { bag: L },
      ids = Object.keys(L),
      t = 14 + abs(h.x - e.x) / 3;
    for (let i = 0; i < min(6, ceil(n / 7)); i++)
      parts.push({ k: 8, id: ids[i % ids.length], x: e.x, y: e.y - 44, x1: h.x, y1: h.y - 40, vx: 0, vy: 0, l: t + i * 9, m: t });
    unloadAll(v, h, null);
    note(h.x, h.y - 56, n + ' pieces home', '#ffe9a0');
    G.stats.hauled = (G.stats.hauled || 0) + n;
    return;
  }
  if (h) {
    for (const id in L) put(h.bag, id, L[id]);
    note(h.x, h.y - 50, '+' + n, '#ffe9a0');
    snd('stow', h.x, h.y);
    return;
  }
  let s = 0;
  const near1 = depots(e.team)
      .filter((d) => abs(d.y - e.y) < 90)
      .sort((a, b) => abs(a.x - e.x) - abs(b.x - e.x))[0],
    want = near1 ? sign(near1.x - e.x) : 0; // nobody there: a heap beside the shaft, on the side it has to go
  for (const q of [want || 1, -(want || 1)]) if (!s && gnd(floor(e.x + q * 32), floor(e.y) + 1) && bodyFree(e.x + q * 32, e.y)) s = q;
  if (!s) s = want || 1;
  for (const id in L)
    for (let i = 0; i < L[id]; i++) spawn(id, e.x + s * rr(27, 42), e.y - rr(5, 17), { vx: s * rr(0, 0.5), vy: -0.4, fresh: 10 });
}
function depotInfo(o) {
  const k = shaftOf(o);
  if (!k) return 'No lift stops here. The shaft must come down to this floor.';
  const h = upTop(k),
    e = O(k.of);
  if (!h && heapAt(e) > HEAP) return 'The heap at the top of the shaft has to go first.';
  return (
    (e.pow || !e.busy ? '' : 'No power, the cage crawls. ') +
    'Ore goes up with the lift, ' +
    (h ? (D(h).base ? 'straight to the hut.' : 'to the depot up there.') : 'and waits in a heap at the top.')
  );
}
// Supplies come the other way. The hut packs them, the cages bring them.
function sendDown(d, id) {
  const n = hops(d);
  G.down.push({ id, to: d.u, at: tick + 150 + n * 170 });
  snd('bell', d.x, d.y, 0.5);
}
function stepDown() {
  if (!G.down.length) return;
  for (const q of G.down) {
    if (tick < q.at) continue;
    q.done = 1;
    const d = O(q.to),
      h = baseOf(0);
    if (d && ready(d)) {
      put(d.bag, q.id);
      note(d.x, d.y - 50, DEF[q.id].name, '#ffe9a0');
      snd('stow', d.x, d.y);
    } else if (h) put(h.bag, q.id);
  }
  if (G.down.some((q) => q.done)) {
    G.down = G.down.filter((q) => !q.done);
    for (const p of G.players) {
      const c = O(p.cur),
        b = c && c.inside && O(c.inside);
      if (b && b.id === 'DEPOT' && p.menu) UI.building(p, c, b);
    }
  }
}

// ---- what the crew makes of it
const farOff = (o, c) => abs(o.x - c.x) + abs(o.y - c.y) * 2.5;
function sinkFor(c) {
  // the depot, when it is closer than the hut
  const h = baseOf(c.team);
  let b = null,
    d0 = h ? farOff(h, c) : 1e9;
  for (const d of depots(c.team))
    if (!(d.skip > tick) && shaftOf(d)) {
      const q = farOff(d, c);
      if (q < d0) {
        d0 = q;
        b = d;
      }
    }
  return b;
}
const depotFor = (v, team) =>
  depots(team)
    .filter((d) => abs(d.y - v.y) < 60 && abs(d.x - v.x) < 1000 && shaftOf(d))
    .sort((a, b) => abs(a.x - v.x) - abs(b.x - v.x))[0];
const trainsTake = (o) =>
  G.rails.length > 0 &&
  HAULS().includes(o.id) &&
  onTrack(o) &&
  objs.some((v) => v.id === 'TRAIN' && v.run && !v.gone && abs(v.y - o.y) < 70 && abs(v.x - o.x) < 900);
function depotTrip(c, v, d) {
  // the lorry on its own level: push it to the depot, empty it, bring it back
  const T = v.trip,
    quit = (n) => {
      v.trip = 0;
      v.skip = tick + n;
      if (c.act === 'push') c.in.useP = 1;
    };
  if (!ready(d) || d.gone || pushed(v, c)) return quit(600);
  T.by = c.u;
  T.t = tick;
  const p = T.p;
  if (hypot(v.x - p[0], v.y - p[1]) > 5 || hypot(c.x - p[2], c.y - p[3]) > 5) {
    T.p = [v.x, v.y, c.x, c.y];
    T.pT = tick;
  } else if (tick - T.pT > 500) return quit(3000);
  if (c.act !== 'push' || c.tgt !== v.u) {
    const r = goTo(c, v.x, v.y, 15);
    if (r === 'fail') quit(2400);
    else if (r === 'there' && c.act === 'walk') grab(c, v);
    return;
  }
  if (T.go === 'dep') {
    if (dockAt(v, c.team) === d) {
      const n = unloadAll(v, d, RAWS);
      if (n) note(v.x, v.y - 26, n + ' pieces', '#ffe9a0');
      T.go = 'back';
      c.wait = 14;
    } else c.in.x = sign(d.x - v.x);
    return;
  }
  if (abs(v.x - T.x) < 6 || v.jam) return quit(0);
  c.in.x = sign(T.x - v.x);
}

// ---- what there is to do
const bigFinds = () => (G.lodes || []).filter((l) => l.found).length;
const mineGoals = () => [
  BROUGHT('ORE', 10, 'Bring home 10 copper ore'),
  ...(G.hide ? [{ k: 'lode', n: 1, t: 'Find a big vein: knock and listen', f: bigFinds }] : []), // a claim from before has all its ore in plain sight
  ...(G.mix ? [{ k: 'crush', n: 20, t: 'Break 20 lumps of rubble in a crusher', f: () => G.stats.crushed || 0 }] : []),
  {
    k: 'gap',
    n: 1,
    f: () => (gapsAt(300).some((q) => q.found) ? 1 : 0),
    get t() {
      return gapsAt(300).some((q) => q.seen) ? 'Tunnel to a gap in the granite' : 'Go down until granite stops you';
    },
  },
  { k: 'lifts', n: 2, t: 'Build a second lift, down through a gap', f: () => lifts().length },
  { k: 'depot', n: 1, t: 'Build a depot beside a shaft', f: () => depots().length },
  BROUGHT('IRON', 40, 'Bring home 40 iron ore'),
  BROUGHT('CRYS', 25, 'Bring home 25 crystals'),
  BROUGHT('SUNG', 40, 'Bring home 40 sun gold'),
  { k: 'town', n: 10, t: 'Fill 10 orders at the hut', f: () => G.deals },
];
