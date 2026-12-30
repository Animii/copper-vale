// ------------------------------------------------------------------ crew
// Speeds are pixels per 28 ms tick. Jumps are long and slow, walls are climbed
// by simply walking into them, and digging moves the miner through the ground.
const PHY = { walk: 1.96, acc: 0.5, jump: 4, scale: 0.75, hangle: 0.62, dig: 0.55, swim: 1.0, pick: 10.5 };
const NAMES = [
  'Rook',
  'Pip',
  'Moss',
  'Ivy',
  'Flint',
  'Fern',
  'Ash',
  'Hazel',
  'Bram',
  'Juno',
  'Tuck',
  'Wren',
  'Otto',
  'Nell',
  'Gus',
  'Mabel',
];
const RANKS = ['Digger', 'Miner', 'Blaster', 'Foreman', 'Shift boss', 'Captain', 'Legend'];
const blankIn = () => ({
  x: 0,
  y: 0,
  jump: 0,
  dig: 0,
  throw: 0,
  use: 0,
  item: 0,
  jumpP: 0,
  digP: 0,
  throwP: 0,
  useP: 0,
  itemP: 0,
  throwR: 0,
});
const rank = (c) => min(RANKS.length - 1, floor(sqrt(c.xp / 22)));
const slots = (c) => (G.plus ? min(5, 3 + floor(rank(c) / 2)) : 2);
function gainXp(c, n) {
  const r = rank(c);
  c.xp += n;
  if (rank(c) > r) {
    note(c.x, c.y - 26, RANKS[rank(c)] + '!', '#9ff0b0');
    snd('rank', c.x, c.y);
  }
}
function newCrew(team, x, y, o = {}) {
  const used = objs.filter((c) => c.id === 'CREW').map((c) => c.name);
  return spawn('CREW', x, y, {
    name: NAMES.find((n) => !used.includes(n)) || 'Miner',
    team,
    col: team,
    hp: 100,
    air: 100,
    act: 'walk',
    at: 0,
    dir: 1,
    ph: 0,
    inv: [],
    sel: 0,
    xp: 0,
    in: blankIn(),
    cool: 0,
    job: '',
    ...o,
  });
}
const setAct = (c, a) => {
  if (c.act !== a) {
    c.act = a;
    c.at = 0;
  }
};
const alive = (c) => c && !c.gone && c.act !== 'dead';
const sayC = (c, t) => {
  if (c && (c.msg !== t || tick - (c.msgT || 0) > 90)) {
    c.msg = t;
    c.msgT = tick;
  }
};

function bodyFree(x, y) {
  x = floor(x);
  y = floor(y);
  if (x < 5 || x > W - 6) return false;
  for (let k = 1; k < 20; k += 2) if (solid(x, y - k)) return false;
  for (const k of [6, 9, 12, 15, 17]) if (solid(x - 3, y - k) || solid(x + 3, y - k)) return false;
  return true;
}
const wallAt = (x, y, d) => {
  x = floor(x) + 4 * d;
  if (x < 2 || x > W - 3) return false;
  for (const k of [5, 8, 11, 14]) if (solid(x, floor(y) - k)) return true;
  return false;
};
const holdAt = (x, y, d) => {
  x = floor(x) + 4 * d;
  if (x < 2 || x > W - 3) return false;
  y = floor(y);
  for (let k = 5; k < 15; k++) if (solid(x, y - k)) return true;
  return false;
};
const ceilAt = (x, y) => {
  x = floor(x);
  y = floor(y);
  for (const k of [0, -2, 2]) if (solid(x + k, y - 21) || solid(x + k, y - 20)) return true;
  return false;
};
function stepSide(c, dx, up) {
  // One horizontal pixel at a time, climbing small steps.
  const n = ceil(abs(dx)) || 1;
  for (let i = 0; i < n; i++) {
    const nx = c.x + dx / n;
    if (floor(nx) === floor(c.x)) {
      c.x = nx;
      continue;
    }
    let s = 0;
    while (s <= up && !bodyFree(nx, c.y - s)) s++;
    if (s > up) return false;
    if (s && !bodyFree(c.x, c.y - s)) return false;
    c.x = nx;
    c.y -= s;
  }
  return true;
}
function snapDown(c, r) {
  for (const p of plats)
    if (abs(c.x - p.x) <= 15 && c.y > p.y + 0.5 && c.y - p.y <= 7 && bodyFree(c.x, p.y)) {
      c.y = floor(p.y);
      return true;
    } // onto the cage, not into the gap beside it
  const y = floor(c.y);
  for (let k = 0; k <= r; k++) {
    if (gnd(floor(c.x), y + k) || (k < 2 && solid(floor(c.x) - 2, y + k) && solid(floor(c.x) + 2, y + k))) {
      c.y = y + k;
      return true;
    }
    if (k && (solid(floor(c.x) - 1, y + k) || solid(floor(c.x) + 1, y + k)) && k < 2) {
      c.y = y + k;
      return true;
    }
  }
  return false;
}

// ------------------------------------------------------------ inventory
const canTake = (c) => alive(c) && c.inv.length < slots(c) && !c.inside && c.act !== 'tumble';
const isHose = (o) => o.id === 'INTAKE' || o.id === 'OUTLET'; // the pump ends stay where a player put them
function take(c, o) {
  if (!canTake(c) || o.cont || o.gone || (isHose(o) && !G.isPlayer(c))) return false;
  o.cont = c.u;
  o.vx = o.vy = 0;
  o.fresh = 0;
  o.stuck = 0;
  o.rest = false;
  o.fire = 0;
  if (o.id === 'MOP') o.held = 1;
  c.inv.push(o);
  if (o.id === 'GOLD' || o.id === 'CRYS') {
    gainXp(c, 1);
    snd('gem', c.x, c.y);
  } else snd('take', c.x, c.y);
  G.stats.got[o.id] = (G.stats.got[o.id] || 0) + 1;
  return true;
}
function give(c, id) {
  const o = spawn(id, c.x, c.y - 8);
  o.cont = c.u;
  c.inv.push(o);
  return o;
}
function release(o, x, y, vx, vy, c) {
  o.cont = 0;
  o.x = o.px = x;
  o.y = o.py = y;
  o.vx = vx;
  o.vy = vy;
  o.rest = false;
  o.held = 0;
  o.fresh = 16;
  o.by = c ? c.u : 0;
  o.team = c ? c.team : o.team;
  o.safe = 0;
  o.wet = 0;
}
const invCount = (c, id) => c.inv.filter((o) => o.id === id).length;
function invUse(c, id) {
  const i = c.inv.findIndex((o) => o.id === id);
  if (i < 0) return null;
  const o = c.inv.splice(i, 1)[0];
  c.sel = clamp(c.sel, 0, max(0, c.inv.length - 1));
  o.cont = 0;
  kill(o);
  return o;
}
const held = (c) => c.inv[c.sel] || null;
function dropAll(c) {
  for (const o of c.inv.splice(0)) release(o, c.x, c.y - 8, rr(-1.4, 1.4), -rr(0.8, 2), c);
  c.sel = 0;
}
function collect(c) {
  // Walking over something picks it up. Rubble waits until you crouch for it, a pump end until you mean it.
  c.low = c.in.y > 0 && !c.in.dig && (c.act === 'walk' || c.act === 'swim') ? (c.low || 0) + 1 : 0;
  if (!canTake(c) || c.act === 'push' || c.act === 'ride') return;
  for (const o of objs) {
    if (o.gone || o.cont || o.stuck || D(o).kind !== 'item' || abs(o.x - c.x) > 9 || o.y < c.y - 22 || o.y > c.y + 5) continue;
    if (o.fuse || o.wire || o.fire || (o.fresh && (o.by === c.u || !o.by)) || (o.noTake || 0) > tick) continue;
    if (D(o).auto === 0 && !(c.in.y > 0 && c.act === 'walk')) continue;
    if (isHose(o) && c.low < 12) continue;
    if (D(o).boom && hypot(o.vx, o.vy) > 3 && G.hostile(o.team, c.team)) continue;
    if (c.only && !G.isPlayer(c) && !c.only.includes(o.id)) continue;
    take(c, o);
    if (!canTake(c)) return;
  }
}

// ------------------------------------------------------------- damage
function hurt(c, n, by = -1, why = '') {
  if (!alive(c) || c.shield > tick) return;
  c.hp -= n;
  c.hitT = tick;
  if (by && by > 0) c.last = by;
  if (n > 4) {
    snd('ouch', c.x, c.y);
    if (G.controlled(c)) for (const p of G.players) if (O(p.cur) === c) p.red = 8;
  }
  if (c.hp <= 0) die(c, why);
}
function die(c, why) {
  if (c.act === 'dead') return;
  c.hp = 0;
  if (c.inside) c.inside = 0;
  dropAll(c);
  c.tgt = 0;
  setAct(c, 'dead');
  c.why = why;
  c.deadT = 0;
  c.fire = 0;
  c.vy = min(c.vy, -1.4);
  snd('death', c.x, c.y);
  say(
    c.team,
    c.name +
      ({
        blast: ' was blown up',
        drown: ' drowned',
        fire: ' burned',
        lava: ' fell into lava',
        crush: ' was buried',
        fall: ' fell',
        bat: ' was bitten',
      }[why] || ' is down'),
  );
  const k = O(c.last);
  if (k && k.id === 'CREW' && k !== c) {
    k.kills = (k.kills || 0) + 1;
    gainXp(k, 12);
  }
  G.onDeath(c);
}
function fling(c, vx, vy) {
  if (!alive(c) || c.inside) return;
  if (c.act === 'ride' && D(O(c.tgt) || c).kind === 'digger') return;
  c.tgt = 0;
  c.rope = null;
  c.vx = clamp(vx, -7, 7);
  c.vy = clamp(vy, -7, 7);
  setAct(c, 'tumble');
  c.at = 0;
  c.y -= 1;
}

// ---------------------------------------------------- what a button does
function siteNear(c) {
  return objs.find(
    (o) =>
      D(o).kind === 'building' && o.con < 100 && !o.gone && o.team === c.team && abs(o.x - c.x) < D(o).w / 2 + 8 && abs(o.y - c.y) < 16,
  );
}
const treeNear = (c) =>
  objs.find(
    (o) => o.id === 'TREE' && !o.fall && !o.gone && o.con > 0.35 && (o.x - c.x) * c.dir > -4 && abs(o.x - c.x) < 14 && abs(o.y - c.y) < 14,
  );
const trunkNear = (c) => objs.find((o) => o.id === 'TRUNK' && !o.gone && abs(o.x - c.x) < 20 && abs(o.y - c.y) < 12);
function doorNear(c, r = 11) {
  return objs.find((o) => D(o).door !== undefined && ready(o) && !o.gone && abs(o.x + D(o).door - c.x) < r && abs(o.y - c.y) < 10);
}
function ctxDig(c) {
  if (c.act === 'push' && O(c.tgt) && O(c.tgt).id === 'TRAIN') return { t: 'Send off' };
  if (c.act === 'push' || c.act === 'ride' || c.inside) return null;
  if (c.act === 'walk' || c.act === 'build' || c.act === 'chop') {
    const s = siteNear(c);
    if (s) return { t: 'Build', s };
    if (c.in.y <= 0) {
      const t = treeNear(c);
      if (t) return { t: 'Chop', tree: t };
      const k = trunkNear(c);
      if (k) return { t: 'Chop', tree: k };
    }
  }
  return { t: 'Dig' };
}
function ctxThrow(c, act = 0) {
  const h = held(c),
    v = O(c.tgt);
  if (c.act === 'push' && v) {
    if (v.id === 'CATAPULT') return { t: 'Fire', a: 'fire' };
    if (v.bag && h) return { t: 'Load', a: 'load' };
    if (!h || v.id === 'CASE' || v.id === 'TRUNK') return h ? { t: 'Throw', a: 'throw' } : null;
  }
  if (c.act === 'ride' && v && v.bag) {
    if (h) return { t: v.id === 'BLIMP' ? 'Drop' : 'Load', a: v.id === 'BLIMP' ? 'throw' : 'load' };
    return null;
  }
  if (h) {
    const b = c.act === 'walk' && doorNear(c, 8);
    if (
      b &&
      (D(b).base ||
        D(b).dock ||
        (D(b).make && D(b).make.some((m) => m.need[h.id])) ||
        (b.id === 'CRUSHER' && RUBBLE[h.id]) ||
        (b.id === 'STEAM' && (h.id === 'COAL' || h.id === 'WOOD'))) &&
      h.id !== 'INTAKE' &&
      h.id !== 'OUTLET'
    )
      return { t: h.id === 'MOP' ? 'Bring home' : D(b).base || D(b).dock ? 'Store' : 'Put in', a: 'store', b };
    return batClose(c, act) ? { t: 'Punch', a: 'punch' } : { t: 'Throw', a: 'throw' };
  }
  if (batClose(c, act)) return { t: 'Punch', a: 'punch' };
  const o = looseNear(c);
  if (o) return { t: isHose(o) ? 'Pick up ' + (o.id === 'INTAKE' ? 'intake' : 'outlet') : 'Pick up', a: 'pick', o };
  return G.melee ? { t: 'Punch', a: 'punch' } : null;
}
// A bat in reach comes before anything lying around, and one hand is free even with a full pack. The button
// stays on Punch for a moment after the bat has gone, and a press that comes a little late still only punches,
// or it would throw the flint at your own feet.
function batClose(c, act) {
  if (!G.isPlayer(c) || c.charge || !['walk', 'dig', 'punch'].includes(c.act)) return false;
  const r = held(c) ? 22 : 30;
  if (objs.some((q) => q.id === 'BAT' && !q.gone && abs(q.x - c.x) < r && abs(q.y - c.y + 10) < r)) c.batT = tick;
  return tick - (c.batT ?? -99) < (act ? 26 : 12);
}
const looseNear = (c) => {
  let b = null,
    h = null,
    bd0 = 15;
  for (const o of objs)
    if (!o.gone && !o.cont && !o.stuck && !o.fuse && !o.wire && D(o).kind === 'item' && abs(o.y - c.y) < 14) {
      const d = abs(o.x - c.x);
      if (isHose(o)) {
        if (d < 13) h = o;
      } else if (d < bd0) {
        bd0 = d;
        b = o;
      }
    }
  return b || h;
};
const hoseTip = (c) => {
  if (!held(c) || !canTake(c) || abs(c.vx) > 0.2 || !['walk', 'swim'].includes(c.act)) return '';
  const o = objs.find((q) => isHose(q) && !q.cont && !q.gone && abs(q.x - c.x) < 9 && q.y > c.y - 22 && q.y < c.y + 5);
  return o ? 'Hold down to pick up the ' + D(o).name.toLowerCase() + '.' : '';
};
function ctxUse(c) {
  if (c.inside) return { t: 'Leave', a: 'leave' };
  if (c.act === 'push') return { t: 'Let go', a: 'off' };
  if (c.act === 'ride') return { t: 'Get out', a: 'off' };
  if (c.act === 'bridge' || c.act === 'rope') return { t: 'Stop', a: 'off' };
  if (c.act === 'winch') return { t: 'Let go', a: 'off' };
  if (['walk', 'swim', 'jump', 'scale', 'hangle'].includes(c.act) && plats.length && ropeFor(c)) return { t: 'Climb rope', a: 'winch' };
  if (c.act !== 'walk') return ['scale', 'hangle', 'swim'].includes(c.act) && ropeCall(c) ? { t: 'Call lift', a: 'call' } : null; // hanging on a wall down in the pit
  for (const k of plats) if (abs(k.x - c.x) < 14 && abs(k.y - c.y) < 4) return { t: 'Drive lift', a: 'grab', v: k };
  const bx = gear.length && boxNear(c);
  if (bx) {
    const n = c.in.y > 0 ? 0 : wired(bx).length;
    return { t: n ? 'Blast ' + n : 'Pick up box', a: 'box', x: bx, n };
  }
  let v = null,
    vd = 1e9;
  for (const o of objs) {
    if (o.gone || (o.id === 'TRUNK' && c.job && !G.isPlayer(c))) continue;
    const d = D(o),
      dx = abs(o.x - c.x),
      dy = abs(o.y - c.y);
    if (
      d.kind === 'vehicle'
        ? dx < d.w / 2 + 7 && dy < 12
        : d.kind === 'flyer'
          ? dx < 28 && dy < 20
          : d.kind === 'digger'
            ? dx < 24 && dy < 14
            : false
    )
      if (dx < vd) {
        vd = dx;
        v = o;
      }
  }
  const b = doorNear(c);
  if (b && (!v || abs(b.x + D(b).door - c.x) <= vd)) return { t: 'Enter', a: 'enter', b };
  if (v && v.run) return { t: 'Stop train', a: 'halt', v };
  if (v) {
    const k = D(v).kind;
    return { t: k === 'vehicle' ? 'Grab' : 'Board', a: k === 'vehicle' ? 'grab' : 'board', v };
  }
  const p = objs.find((o) => o.id === 'PUMP' && ready(o) && abs(o.x - c.x) < 16 && abs(o.y - c.y) < 10);
  if (p) return { t: p.on ? 'Pump off' : 'Pump on', a: 'pump', p };
  if (plats.some((k) => abs(k.x - c.x) < 26 && abs(k.y - c.y) > 6 && O(k.of) && c.y >= O(k.of).y - 14) || ropeCall(c))
    return { t: 'Call lift', a: 'call' };
  return canKnock(c) ? { t: 'Knock', a: 'knock' } : null;
}
const cargoOf = (c) => {
  const v = (c.act === 'push' || c.act === 'ride') && O(c.tgt);
  return v && v.bag ? v : null;
};
// Miner and lorry share a cage: the use button drives the lift, this one takes the lorry.
const cageLoad = (c) => {
  const k = (c.act === 'walk' || c.act === 'push') && plats.find((p) => abs(p.x - c.x) < 14 && abs(p.y - c.y) < 4);
  return k && (c.act === 'walk' || c.tgt === k.u)
    ? objs.find((o) => !o.gone && D(o).kind === 'vehicle' && o.id !== 'TRUNK' && abs(o.x - k.x) < 16 && abs(o.y - k.y) < 6)
    : null;
};
function ctxItem(c) {
  if (cargoOf(c)) return { t: 'Cargo', a: 'cargo' };
  const h = held(c),
    v = (c.act === 'push' || !h || !D(h).use) && cageLoad(c),
    at = oreAt(c);
  if (v && (c.act === 'push' || !at)) return { t: 'Grab', a: 'grab', v };
  if (at) return { t: 'Drill in', a: 'drill', at };
  if (!h || !D(h).use || c.inside || c.act === 'ride') return null;
  if (h.id === 'BREAD' && c.hp >= 100) return null;
  if (h.id === 'LINE') return netNear(c) ? { t: h.a ? 'Connect' : 'Attach' } : h.a ? { t: 'Carry to machine', off: 1 } : null;
  if (['KIT', 'LOAM', 'GRAVEL', 'PLUNGER', 'PROP', 'CHUTE', 'RAIL'].includes(h.id) && c.act !== 'walk') return null;
  if (h.id === 'PROP' && !propSpot(c)) return { t: 'No roof here', off: 1 };
  return { t: D(h).use };
}
// Plus: a charge can go into the ore instead of in front of it, and then breaks out far more.
const CHARGES = ['FLINT', 'TFLINT', 'SFLINT', 'DYNA'],
  HOLE = 12,
  DRILLT = 34;
const tough = (m) => SOLID[m] && BLASTF[m] && !DIGF[m];
function oreAt(c) {
  // the way the stick points, or else whatever ore is in reach
  const h = held(c),
    I = c.in;
  if (
    !G.plus ||
    !h ||
    !CHARGES.includes(h.id) ||
    !(['walk', 'scale', 'hangle'].includes(c.act) || (c.act === 'push' && O(c.tgt) && O(c.tgt).id === 'CASE'))
  )
    return null;
  let rock = null;
  for (const [a, b] of [...(I.x || I.y ? [[I.x, I.y]] : []), [c.dir, 0], [0, 1], [c.dir, 1], [c.dir, -1], [-c.dir, 0], [0, -1]]) {
    const L = hypot(a, b),
      u = a / L,
      v = b / L;
    for (let q = 3; q < 12 + abs(v) * 3; q++) {
      const x = c.x + u * q,
        y = c.y - 9 + v * q,
        m = matAt(x, y);
      if (!SOLID[m] || DIGF[m]) continue;
      if (tough(m)) {
        const at = { x, y, u, v, m };
        if (m !== ROCK || ((I.x || I.y) && a === I.x && b === I.y)) return at;
        rock = rock || at;
      }
      break;
    }
  }
  if (I.y > 0)
    for (const k of plats)
      if (abs(k.x - c.x) < 14 && abs(k.y - c.y) < 4)
        for (const d of [4, -4, 8, -8, 12, -12, 14, -14])
          for (let q = 1; q < 6; q++) {
            const x = k.x + d,
              y = k.y + q,
              m = matAt(x, y);
            if (tough(m)) return { x, y, u: 0, v: 1, m };
          } // whatever stops the cage, wherever under it
  return rock;
}
function bore(x0, y0, x1, y1) {
  const L = [];
  for (let q = 0; q < 12; q++)
    for (let y = -4; y < 4; y++)
      for (let x = -3; x < 4; x++) {
        const X = floor(lerp(x0, x1, q / 11) + x),
          Y = floor(lerp(y0, y1, q / 11) + y);
        if (SOLID[matAt(X, Y)] && matAt(X, Y) !== GRANITE) {
          L.push([X, Y, matAt(X, Y)]);
          setM(X, Y, AIR);
        }
      }
  return L;
}
function setCharge(c, o, x, y, fuse) {
  // o goes off at x, y
  c.inv = c.inv.filter((q) => q !== o);
  c.sel = clamp(c.sel, 0, max(0, c.inv.length - 1));
  release(o, x, y + 3, 0, 0, c);
  o.safe = 1;
  o.plug = 1;
  o.fuse = fuse;
  o.noTake = tick + 200;
  o.fresh = 0;
  if (fuse) {
    snd('fuse', c.x, c.y);
    sayC(c, 'Fire in the hole!');
  }
}
function drillDone(c) {
  const r = c.dr,
    v = O(c.tgt);
  c.dr = 0;
  setAct(c, r && r.back === 'push' && v && v.id === 'CASE' && abs(v.y - c.y) < 5 ? 'push' : r && r.back !== 'push' ? r.back : 'walk');
}
// ---- loam: one step of laying it, shared by the preview and the work itself
const SPAN = () => (G.plus ? 56 : 44),
  earthy = (x, y) => SOLID[matAt(x, y)] && matAt(x, y) !== LOAM;
function spanStep(b) {
  // '' goes on, 'land' has reached firm ground, 'wall' runs into something
  b.x += b.dx * 0.9;
  b.y += b.dy * 0.9;
  b.n += 0.9;
  const X = floor(b.x),
    Y = floor(b.y);
  if (b.n > 7 && earthy(X, Y - 3)) return b.dy > 0 && b.air > 3 ? 'land' : 'wall';
  if (earthy(X, Y)) b.gnd = (b.gnd || 0) + 1;
  else {
    b.gnd = 0;
    if (!SOLID[matAt(X, Y)]) b.air = (b.air || 0) + 1;
  }
  if (b.dy < 0) {
    const low = earthy(X, Y + 5);
    if (!low) b.up = 1;
    return b.up && low ? 'land' : '';
  } // off the ground first, then onto the upper edge
  return b.air > 3 && b.gnd > (b.dy ? 1 : 7) ? 'land' : '';
}
const spanStart = (c, dx, dy) => ({ x: c.x + dx * 2, y: floor(c.y), dx, dy, n: 0 });
function spanTry(c, dy, have) {
  const b = spanStart(c, c.dir, dy),
    P = [];
  let end = '';
  while (!end && b.n < SPAN() * have) {
    end = spanStep(b);
    if (end !== 'wall') P.push([floor(b.x), floor(b.y), b.n]);
  }
  if (end === 'land') return { dy, P, end, need: ceil(b.n / SPAN()), lay: b.air || 0 };
  const L = P.filter((q) => q[2] <= SPAN());
  return {
    dy,
    P: L,
    end: end === 'wall' && b.n <= SPAN() ? 'wall' : 'air',
    need: 1,
    lay: L.some((q) => !SOLID[matAt(q[0], q[1])]) ? 4 : 0,
  };
}
// tilt -1 up, 0 level, 1 down, null: whatever reaches firm ground from here. The angle that needs the least loam wins, then the gentlest.
const SLOPES = [];
for (let a = 0.15; a < 1.01; a += 0.05) SLOPES.push(a);
function spanPlan(c, tilt) {
  const have = max(1, invCount(c, 'LOAM')),
    best = (s) =>
      SLOPES.map((a) => spanTry(c, a * s, have))
        .filter((q) => q.end === 'land' && q.lay > 3)
        .sort((a, b) => a.need - b.need || abs(a.dy) - abs(b.dy))[0];
  if (tilt) return best(tilt) || spanTry(c, tilt * 0.62, have);
  const flat = spanTry(c, 0, have);
  if (tilt === 0 || (flat.end === 'land' && flat.lay > 3)) return flat;
  return best(-1) || best(1) || flat;
}
const spanBad = (q) => (q.lay > 3 ? '' : q.end === 'wall' ? 'No ramp fits this close to the wall' : 'Nothing to bridge here');
function laySpan(c, q) {
  if (!invUse(c, 'LOAM')) return;
  c.br = { ...spanStart(c, c.dir, q.dy), want: q.need, used: 1 };
  setAct(c, 'bridge');
}
const netNear = (c) => objs.find((o) => D(o).net && ready(o) && abs(o.x - c.x) < D(o).w / 2 + 6 && abs(o.y - c.y) < 18);

function doUse(c) {
  const k = ctxUse(c);
  if (!k) return;
  if (k.a === 'enter') enter(c, k.b);
  else if (k.a === 'leave') leave(c);
  else if (k.a === 'off') {
    const v = O(c.tgt);
    if (c.act === 'ride' && v && v.id === 'MOLE') {
      c.x = v.x;
      c.y = v.y;
    }
    c.tgt = 0;
    c.rope = null;
    setAct(c, c.act === 'push' || c.act === 'bridge' ? 'walk' : 'jump');
  } else if (k.a === 'grab') grab(c, k.v);
  else if (k.a === 'board') {
    const n = objs.filter((o) => o.tgt === k.v.u && o.act === 'ride').length;
    if (n >= D(k.v).seats) return sayC(c, 'Full');
    c.tgt = k.v.u;
    c.seat = n;
    setAct(c, 'ride');
  } else if (k.a === 'pump') {
    k.p.on = k.p.on ? 0 : 1;
    snd('lever', c.x, c.y);
  } else if (k.a === 'call') callLift(c);
  else if (k.a === 'winch') climbRope(c);
  else if (k.a === 'knock') knock(c);
  else if (k.a === 'halt') {
    k.v.run = 0;
    snd('clank', c.x, c.y);
    sayC(c, 'Whoa!');
  } else if (k.a === 'box') {
    if (k.n) fireBox(k.x, c);
    else if (!canTake(c)) sayC(c, 'Hands full');
    else {
      kill(k.x);
      sortGear();
      give(c, 'PLUNGER');
      snd('take', c.x, c.y);
    }
  }
}
function grab(c, v) {
  c.tgt = v.u;
  setAct(c, 'push');
  snd('lever', c.x, c.y, 0.5);
}
function enter(c, b) {
  c.inside = b.u;
  c.vx = c.vy = 0;
  setAct(c, 'walk');
  snd('door', c.x, c.y);
  if (D(b).base) {
    for (const o of c.inv.filter((q) => q.id === 'GOLD' || q.id === 'MOP')) deposit(c, b, o);
  } else
    for (const o of c.inv.slice())
      if (
        (D(b).dock && HAULS().includes(o.id)) ||
        (D(b).make && D(b).make.some((m) => m.need[o.id])) ||
        (b.id === 'CRUSHER' && RUBBLE[o.id]) ||
        (b.id === 'STEAM' && (o.id === 'COAL' || o.id === 'WOOD'))
      )
        deposit(c, b, o);
  G.onEnter(c, b);
}
function leave(c) {
  const b = O(c.inside);
  c.inside = 0;
  if (b) {
    c.x = b.x + (D(b).door || 0);
    c.y = b.y;
  }
  setAct(c, 'walk');
  snd('door', c.x, c.y);
}
function deposit(c, b, o) {
  c.inv = c.inv.filter((q) => q !== o);
  c.sel = clamp(c.sel, 0, max(0, c.inv.length - 1));
  o.cont = 0;
  if (o.id === 'MOP') {
    G.stats.mops = (G.stats.mops || 0) + 1;
    note(b.x, b.y - 50, 'Mopkin safe!', '#ffd9a0');
    snd('gem', b.x, b.y);
    kill(o);
    return;
  }
  kill(o);
  if (!o.old && !D(b).dock && b.id !== 'CRUSHER') homeGot(b, o.id);
  if (D(b).base && o.id === 'GOLD' && !colony()) {
    b.bag.GOLD = (b.bag.GOLD || 0) + 1;
    sell(b, 'GOLD', 1);
  } else put(b.bag, o.id);
  snd('stow', b.x, b.y, 0.6);
}
function doThrow(c, power = 1) {
  const k = ctxThrow(c, 1);
  if (!k) return;
  const v = O(c.tgt),
    h = held(c);
  if (k.a === 'pick') {
    take(c, k.o);
    if (c.act === 'walk') {
      setAct(c, 'kneel');
      c.at = 4;
    }
    return;
  }
  if (k.a === 'punch') return punch(c);
  if (k.a === 'fire') {
    v.dir = c.dir;
    return fireCatapult(v, c);
  }
  if (k.a === 'store') return deposit(c, k.b, h);
  c.inv.splice(c.sel, 1);
  c.sel = clamp(c.sel, 0, max(0, c.inv.length - 1));
  if (k.a === 'load') {
    if (bagN(v.bag) < D(v).cap && h.id !== 'INTAKE' && h.id !== 'OUTLET' && h.id !== 'MOP') {
      put(v.bag, h.id);
      kill(h);
      snd('stow', c.x, c.y);
    } else {
      c.inv.push(h);
      sayC(c, 'Will not fit');
    }
    return;
  }
  const d = c.act === 'scale' ? -c.dir : c.dir,
    dn = c.in.y > 0;
  let [vx, vy] = throwVel(c, power);
  if (dn) {
    vx = d * 0.5;
    vy = 0.3;
  }
  if (c.act === 'hangle' || c.act === 'swim' || (c.act === 'ride' && !c.in.throwAim)) {
    vx = c.vx * 0.5;
    vy = 0.6;
  }
  if (h.id === 'TFLINT') {
    h.fuse = 105;
    snd('fuse', c.x, c.y);
  }
  const w = (c.act === 'walk' || c.act === 'jump' || c.act === 'rope') && !dn;
  release(h, c.x + (dn ? d * 2 : d * 5), c.y - (dn ? 4 : c.act === 'ride' ? -4 : 13), vx, vy, c);
  if (dn) h.safe = 1;
  if (solid(h.x, h.y - 3)) {
    h.x = c.x;
    h.y = c.y - 9;
  }
  if (w && c.act === 'walk') {
    setAct(c, 'throw');
    c.vx *= 0.7;
  }
  snd('throw', c.x, c.y);
}
// Of a lob, a level throw and a flat one the miner picks whichever flies farthest
// before it hits something: a lob outside, a flat throw inside a tunnel.
function throwVel(c, power) {
  const d = c.act === 'scale' ? -c.dir : c.dir,
    P = 2.15 * power;
  let best = null,
    far = -1;
  if (c.in.y < 0) return [d * P * 0.75 + c.vx * 0.7, -P * 1.62];
  for (const [a, b] of [
    [1, 1],
    [1.3, 0.6],
    [1.6, 0.2],
  ]) {
    const vx = d * P * a + c.vx * 0.9;
    let vy = -P * b,
      x = c.x + d * 5,
      y = c.y - 13,
      k = 0;
    for (; k < 70; k++) {
      vy += GRAV;
      x += vx;
      y += vy;
      if (solid(x + d * 2, y - 3) || solid(x, y - 1) || solid(x, y - 7)) break;
    }
    const L = abs(x - c.x) * (b === 1 ? 1.2 : 1);
    if (L > far) {
      far = L;
      best = [vx, -P * b];
    }
  }
  return best;
}
function throwArc(c, power) {
  const d = c.act === 'scale' ? -c.dir : c.dir;
  let [vx, vy] = throwVel(c, power),
    x = c.x + d * 5,
    y = c.y - 13;
  const out = [];
  for (let k = 0; k < 90; k++) {
    vy += GRAV;
    x += vx;
    y += vy;
    if (solid(x, y)) break;
    if (k % 3 === 0) out.push([x, y]);
  }
  return out;
}
function doItem(c, arg) {
  const h = held(c),
    k = ctxItem(c);
  if (!k || k.off || k.a) return;
  if (h.id === 'BREAD') {
    invUse(c, 'BREAD');
    c.hp = min(100, c.hp + 50);
    note(c.x, c.y - 24, '+50', '#9ff0b0');
    snd('eat', c.x, c.y);
  } else if (h.id === 'DYNA') {
    c.inv.splice(c.sel, 1);
    c.sel = 0;
    release(h, c.x + c.dir * 5, c.y - 3, 0, 0, c);
    h.fuse = 120;
    if (c.act === 'scale') {
      h.x = c.x + c.dir * 3;
      h.y = c.y - 6;
      h.stuck = 0;
    }
    snd('fuse', c.x, c.y);
    sayC(c, 'Run!');
  } else if (h.id === 'LOAM') {
    const dy = c.in.y < 0 ? -1 : c.in.y > 0 ? 1 : 0;
    invUse(c, 'LOAM');
    c.br = { ...spanStart(c, c.dir, dy * 0.62), want: 1, used: 1 };
    setAct(c, 'bridge');
  } else if (h.id === 'GRAVEL') pourByHand(c);
  else if (h.id === 'PLUNGER' || h.id === 'PROP') setUp(c, h);
  else if (h.id === 'LINE') {
    const b = netNear(c);
    if (!b) return;
    if (!h.a) {
      h.a = b.u;
      snd('lever', c.x, c.y);
      sayC(c, 'Now walk to the next machine');
    } else if (h.a === b.u) {
      h.a = 0;
      sayC(c, 'Cable rolled up');
    } else if (connect(h.a, b.u)) {
      invUse(c, 'LINE');
      note(b.x, b.y - D(b).h - 8, 'Cable connected', '#a8d8ff');
      snd('done', c.x, c.y);
    } else sayC(c, 'Already connected');
  } else if (h.id === 'ROPE') {
    if (c.rope) {
      c.rope = null;
      setAct(c, 'jump');
      return;
    }
    const ux = c.in.x ? c.dir : c.in.y < 0 ? 0 : c.dir * 0.8,
      uy = -1,
      L = hypot(ux, uy);
    let x = c.x,
      y = c.y - 14,
      hit = null;
    for (let i = 0; i < 125; i++) {
      x += ux / L;
      y += uy / L;
      if (solid(x, y)) {
        hit = i;
        break;
      }
    }
    snd('rope', c.x, c.y);
    if (hit === null || hit < 8) return sayC(c, 'Nothing to hook');
    c.rope = { x, y, l: hypot(x - c.x, y - (c.y - 14)) };
    setAct(c, 'rope');
    c.y -= 1;
    snd('hook', x, y);
  }
}
function startSite(c, id, x, y) {
  if (!invUse(c, 'KIT') && !G.freeKit) return null;
  const d = DEF[id];
  if (deepSite(x, y)) carveRoom(x, y, d);
  levelGround(x, y, d.w / 2);
  const s = spawn(id, x, y, { con: 1, team: c.team, got: {} });
  s.con = 2;
  layBed(s);
  decos = decos.filter((q) => abs(q[0] - x) > d.w / 2 + 4 || abs(q[1] - y) > 20);
  snd('hammer', x, y);
  return s;
}
function punch(c) {
  setAct(c, 'punch');
  c.cool = 18;
  snd('throw', c.x, c.y, 0.5);
  const e =
    objs.find(
      (o) =>
        o.id === 'CREW' &&
        alive(o) &&
        !o.inside &&
        G.hostile(o.team, c.team) &&
        (o.x - c.x) * c.dir > -3 &&
        abs(o.x - c.x) < 14 &&
        abs(o.y - c.y) < 12,
    ) || objs.find((o) => o.id === 'BAT' && abs(o.x - c.x) < 20 && abs(o.y - c.y + 10) < 20);
  if (!e) return;
  snd('hit', c.x, c.y);
  if (e.id === 'BAT') {
    e.hp -= 8;
    c.dir = sign(e.x - c.x) || c.dir;
    return;
  }
  hurt(e, 5 + rnd() * 5, c.u, 'hit');
  if (rnd() < 0.4) fling(e, c.dir * 1.8, -2);
  else e.vx = c.dir;
}

// --------------------------------------------------------- one crew tick
function jump(c, vx, vy) {
  c.vx = vx;
  c.vy = vy;
  setAct(c, 'jump');
  c.onG = 0;
  snd('jump', c.x, c.y, 0.5);
}
function fall(c) {
  setAct(c, 'jump');
  c.at = 30;
}
function land(c, v) {
  c.y = floor(c.y);
  if (v > 7.7) {
    hurt(c, (v - 7.4) * 16, -1, 'fall');
    if (alive(c)) {
      setAct(c, 'kneel');
      c.at = -10;
      c.vx = 0;
    }
    snd('thud', c.x, c.y);
    for (let k = 0; k < 8; k++) dust(c.x + rr(-6, 6), c.y - 1, abgr(0xa08060));
  } else if (v > 5.6) {
    setAct(c, 'kneel');
    c.at = 0;
    snd('thud', c.x, c.y, 0.5);
  } else setAct(c, 'walk');
}
function grabWall(c, d) {
  c.dir = d;
  c.vx = 0;
  c.vy = min(0, max(c.vy * 0.3, -PHY.scale));
  setAct(c, 'scale');
}
function mount(c, d, hi = 9) {
  // over the top of a wall
  for (const k of [5, 4, 6])
    for (let s = -1; s <= hi; s++) {
      const x = c.x + d * k,
        y = floor(c.y) - s;
      if (gnd(floor(x), y) && bodyFree(x, y) && bodyFree(c.x, min(c.y, y))) {
        c.x = x;
        c.y = y;
        c.vx = d * 0.8;
        c.vy = 0;
        setAct(c, 'walk');
        return true;
      }
    }
  return false;
}
// Pushing against a ledge under a low roof and getting nowhere: look for a way the body
// fits through, a pixel at a time, and clamber along it.
function findLedge(c, d) {
  const X = floor(c.x),
    Y = floor(c.y),
    key = (a, b) => (a + 8) * 32 + b + 24,
    from = new Map([[key(0, 0), null]]),
    Q = [[0, 0]];
  for (let i = 0; i < Q.length; i++) {
    const q = Q[i],
      [a, b] = q;
    if (a >= 3 && b < 0 && gnd(X + a * d, Y + b) && (a > 11 || bodyFree(X + (a + 2) * d, Y + b - 2) || bodyFree(X + (a + 2) * d, Y + b))) {
      const P = [];
      for (let k = q; k; k = from.get(key(k[0], k[1]))) P.unshift([X + k[0] * d + 0.5, Y + k[1]]);
      return P;
    }
    for (const [u, v] of [
      [1, 0],
      [1, -1],
      [0, -1],
      [-1, -1],
      [-1, 0],
      [1, 1],
    ]) {
      const m = a + u,
        n = b + v;
      if (m < -7 || m > 14 || n < -22 || n > 2 || from.has(key(m, n)) || !bodyFree(X + m * d, Y + n)) continue;
      from.set(key(m, n), q);
      Q.push([m, n]);
    }
  }
  return null;
}
function clamber(c) {
  // true while it moves the miner
  const I = c.in,
    d = I.x;
  if (c.ledge) {
    if (d !== c.dir || I.jumpP || c.act !== 'scale') {
      c.ledge = null;
      if (c.act === 'scale') fall(c);
      return false;
    }
    c.ledgeI += PHY.scale * (1 + rank(c) * 0.06) * (G.plus ? 1.15 : 1);
    const n = min(c.ledge.length - 1, floor(c.ledgeI)),
      [x, y] = c.ledge[n];
    if (!bodyFree(x, y)) {
      c.ledge = null;
      fall(c);
      return false;
    }
    c.x = x;
    c.y = y;
    c.vx = c.vy = 0;
    c.ph += 0.13;
    if (n === c.ledge.length - 1) {
      c.ledge = null;
      c.stall = 0;
      c.vx = d * 0.8;
      setAct(c, 'walk');
    }
    return true;
  }
  if (!d || I.y > 0 || (c.act !== 'walk' && c.act !== 'scale' && c.act !== 'jump' && c.act !== 'hangle')) {
    c.stall = 0;
    c.best = null;
    return false;
  }
  const b = c.best;
  if (!b || b[2] !== d) {
    c.best = [c.x * d, -c.y, d];
    c.stall = 0;
    return false;
  }
  if (c.x * d > b[0] + 0.5 || -c.y > b[1] + 0.5) {
    b[0] = max(b[0], c.x * d);
    b[1] = max(b[1], -c.y);
    c.stall = 0;
    return false;
  }
  c.stall = (c.stall || 0) + 1;
  if (c.stall < 14 || c.act === 'jump' || (c.tried || 0) > tick) return false;
  c.tried = tick + 9 + (c.u % 3);
  const P = findLedge(c, d);
  if (!P) return false;
  c.ledge = P;
  c.ledgeI = 0;
  c.dir = d;
  c.vx = c.vy = 0;
  setAct(c, 'scale');
  return true;
}
function stepCrew(c) {
  const I = c.in,
    plus = G.plus;
  c.at++;
  if (c.cool > 0) c.cool--;
  if (c.act === 'dead') {
    c.deadT++;
    c.vy = min(8, c.vy + GRAV);
    c.ang = clamp((c.ang || 0) + 0.12, 0, PI / 2);
    for (let k = 0; k < ceil(abs(c.vy)); k++) {
      const s = sign(c.vy);
      if (s > 0 && gnd(c.x, floor(c.y))) {
        c.vy = 0;
        break;
      }
      c.y += s;
    }
    if (c.deadT > 150) {
      if (c.deadT % 4 === 0) smoke(c.x, c.y - 4, 1);
      if (c.deadT > 190) kill(c);
    }
    return;
  }
  if (c.inside) {
    const b = O(c.inside);
    if (!b) {
      c.inside = 0;
      return;
    }
    c.x = b.x + (D(b).door || 0);
    c.y = b.y;
    c.air = 100;
    c.fire = 0;
    c.hp = min(100, c.hp + (D(b).base ? 0.3 : 0.08));
    if (b.hp < D(b).hp) b.hp += 0.06;
    if (I.useP || (I.jumpP && !G.menuOpen(c))) leave(c);
    return;
  }
  if (c.fire) {
    stepFire(c, DEF.CREW);
    if (!alive(c)) return;
  }
  const mid = matAt(c.x, c.y - 9),
    wet = LIQ[mid] === 1,
    head = LIQ[matAt(c.x, c.y - 17)] === 1;
  if (mid === LAVA || matAt(c.x, c.y - 2) === LAVA) {
    hurt(c, 3, -1, 'lava');
    if (!alive(c)) return;
    if (!c.fire) ignite(c);
    if (tick % 5 === 0) flame(c.x, c.y - 8);
  }
  if (mid === GAS && c.fire) heat(c.x, c.y - 9, 6);
  if (c.act === 'ride') c.air = 100;
  else if (head) {
    c.air = max(0, c.air - 0.15);
    if (tick % 34 === 0) parts.push({ k: 6, x: c.x, y: c.y - 18, vx: 0, vy: -0.6, l: 40, m: 40 });
    if (!c.air) hurt(c, 0.35, -1, 'drown');
  } else c.air = min(100, c.air + 1.5);
  if (!alive(c)) return;
  collect(c);
  // Buttons that work in most states
  if (I.useP) doUse(c);
  if (I.digP && c.act === 'push' && O(c.tgt) && O(c.tgt).id === 'TRAIN') {
    startTrain(O(c.tgt), c);
    c.digWait = 1;
    I.dig = I.digP = 0;
  }
  if (I.itemP) {
    const q = ctxItem(c);
    if (cargoOf(c)) G.openCargo(c, cargoOf(c));
    else if (q && q.a === 'grab') grab(c, q.v);
    else if (q && q.a === 'drill') {
      c.dr = { ...q.at, back: c.act };
      if (q.at.u) c.dir = sign(q.at.u);
      setAct(c, 'drill');
      I.itemP = 0;
    } else if (G.isPlayer(c) && held(c) && held(c).id === 'KIT' && ctxItem(c)) G.openBuild(c);
    else if (G.isPlayer(c) && held(c) && SPANS[held(c).id] && ctxItem(c)) G.openSpan(c);
    else doItem(c);
  }
  const canThrow = c.act !== 'drill' && c.act !== 'tumble' && c.act !== 'kneel' && c.act !== 'throw' && c.act !== 'bridge';
  if (plus && G.isPlayer(c)) {
    if (I.throwP && canThrow) {
      const k = ctxThrow(c, 1);
      if (k && k.a === 'throw') c.charge = 1;
      else if (k && !c.cool) doThrow(c);
    }
    if (c.charge) {
      if (I.throw) c.charge = min(40, c.charge + 1);
      else {
        const q = c.charge;
        if (canThrow) doThrow(c, q < 9 ? 1 : 1 + ((q - 8) / 32) * 0.9);
        c.charge = 0;
      }
    }
  } else if (I.throwP && canThrow && !c.cool) doThrow(c);

  if (c.guide && !G.isPlayer(c) && ['walk', 'jump', 'scale', 'hangle', 'swim', 'dig', 'chop', 'build', 'hew'].includes(c.act)) {
    stepGuide(c);
    return;
  }
  if (c.guide) c.guide = 0;
  if (clamber(c)) return;
  const v = O(c.tgt);
  switch (c.act) {
    case 'walk':
    case 'throw':
    case 'punch':
    case 'kneel': {
      c.ang = 0;
      if (c.act === 'throw' && c.at > 8) setAct(c, 'walk');
      if (c.act === 'punch' && c.at > 10) setAct(c, 'walk');
      if (c.act === 'kneel' && c.at > 8) setAct(c, 'walk');
      if (wet && head) {
        setAct(c, 'swim');
        break;
      }
      const go = c.act === 'walk' || c.act === 'throw' ? I.x : 0;
      if (go) {
        c.vx = clamp(c.vx + go * PHY.acc, -PHY.walk, PHY.walk);
        c.dir = go;
      } else c.vx = abs(c.vx) < PHY.acc ? 0 : c.vx - sign(c.vx) * PHY.acc;
      if (c.act === 'walk') {
        if (I.jumpP || (I.jump && c.jq > 0)) {
          c.jq = 0;
          if (bodyFree(c.x, c.y - 2)) {
            jump(c, go ? go * max(abs(c.vx), PHY.walk) : c.vx, -PHY.jump);
            break;
          }
        }
        if ((I.dig && !c.digWait) || (I.dig && c.at % 4 === 0 && (ctxDig(c).s || ctxDig(c).tree))) {
          const k = ctxDig(c);
          if (k.s) {
            setAct(c, 'build');
            c.vx = 0;
            break;
          }
          if (k.tree) {
            c.tree = k.tree.u;
            setAct(c, 'chop');
            c.vx = 0;
            break;
          }
          setAct(c, 'dig');
          c.vx = 0;
          break;
        }
        if (go && G.hostileNear && !c.cool && !held(c)) {
          const e = objs.find(
            (o) =>
              o.id === 'CREW' &&
              alive(o) &&
              !o.inside &&
              G.hostile(o.team, c.team) &&
              (o.x - c.x) * go > 0 &&
              abs(o.x - c.x) < 11 &&
              abs(o.y - c.y) < 9,
          );
          if (e) {
            punch(c);
            break;
          }
        }
      }
      if (c.jq > 0) c.jq--;
      const slow = wet ? 0.6 : 1,
        edge = I.y <= 0 && abs(c.vx) > 0.05 && plats.length ? shaftAhead(c, c.vx) : null;
      if (edge) waitAtShaft(c, edge);
      if (abs(c.vx) > 0.05 && !stepSide(c, c.vx * slow, 4)) {
        const d = sign(c.vx);
        c.vx = 0;
        if (go === d && wallAt(c.x, c.y, d) && bodyFree(c.x, c.y - 1)) {
          grabWall(c, d);
          break;
        }
      }
      if (!snapDown(c, abs(c.vx) > 0.05 ? 4 : 1)) {
        fall(c);
        c.vy = 0;
        break;
      }
      c.vy = 0;
      c.ph += abs(c.vx) * 0.115;
      c.roomy = 1;
      if (abs(c.vx) > 1 && floor(c.ph * 2) % 8 === 0 && c.stepS !== floor(c.ph)) {
        c.stepS = floor(c.ph);
        snd('step', c.x, c.y, 0.25);
      }
      break;
    }
    case 'jump':
    case 'tumble': {
      const tum = c.act === 'tumble';
      if (wet && (c.vy > -1 || head)) {
        if (c.vy > 1.6) splash(c.x, c.y - 9, c.vy);
        setAct(c, 'swim');
        c.vy *= 0.4;
        c.ang = 0;
        break;
      }
      c.vy = min(11, c.vy + GRAV);
      if (I.jumpP) c.jq = 7;
      else if (c.jq > 0) c.jq--;
      if (tum) c.ang = (c.ang || 0) + (c.vx >= 0 ? 0.2 : -0.2);
      else {
        c.ang = 0;
        if (I.x) {
          c.vx = clamp(c.vx + I.x * (plus ? 0.055 : 0.02), -max(PHY.walk, abs(c.vx)), max(PHY.walk, abs(c.vx)));
          c.dir = I.x;
        }
      }
      const n = ceil(max(abs(c.vx), abs(c.vy), 1)),
        sp = hypot(c.vx, c.vy);
      for (let i = 0; i < n; i++) {
        const nx = c.x + c.vx / n;
        if (floor(nx) !== floor(c.x)) {
          if (bodyFree(nx, c.y)) c.x = nx;
          else {
            const d = sign(c.vx);
            if (tum) {
              if (sp > 5) hurt(c, sp, -1, 'fall');
              c.vx *= -0.4;
              break;
            }
            if (c.at > 1 && I.y <= 0 && I.x !== -d && wallAt(c.x, c.y, d) && !c.noGrip) {
              if (c.vy > -2.4 && mount(c, d, 7)) return;
              if (c.vy > -1.6 || !bodyFree(c.x, c.y - 2)) {
                grabWall(c, d);
                return;
              }
              c.vx = 0.01 * d;
            } else if (c.vy > 0 && bodyFree(nx, c.y - 1) && !solid(nx, c.y - 2)) {
              c.x = nx;
              c.y -= 1;
            } else c.vx = 0; // sideways is blocked, falling goes on
          }
        } else c.x = nx;
        const ny = c.y + c.vy / n;
        if (floor(ny) > floor(c.y)) {
          if (gnd(floor(c.x), floor(c.y)) || (solid(floor(c.x) - 2, floor(c.y)) && solid(floor(c.x) + 2, floor(c.y)))) {
            const q = c.vy;
            c.vy = 0;
            if (tum) {
              if (q > 6) hurt(c, (q - 5) * 9, -1, 'fall');
              if (alive(c)) {
                if (q > 2.6) {
                  c.vy = -q * 0.3;
                  c.vx *= 0.6;
                  c.y = floor(c.y);
                  return;
                }
                c.ang = 0;
                c.y = floor(c.y);
                setAct(c, 'kneel');
                c.at = -4;
                c.vx = 0;
              }
              return;
            }
            land(c, q);
            return;
          }
        } else if (floor(ny) < floor(c.y) && !bodyFree(c.x, ny)) {
          // bump the ceiling and hang on
          c.vy = 0;
          if (!tum && ceilAt(c.x, c.y) && I.y <= 0) {
            setAct(c, 'hangle');
            c.vx = 0;
            c.y = floor(c.y);
            return;
          }
          c.vy = 0.4;
          break;
        }
        c.y = ny;
      }
      if (!tum && c.vy > -1.8 && c.at > 1 && I.x && I.y <= 0 && wallAt(c.x, c.y, I.x) && !bodyFree(c.x + I.x, c.y)) {
        if (!mount(c, I.x, 7)) grabWall(c, I.x);
        return;
      }
      if (I.dig && !tum && c.at > 3 && plus && I.x && wallAt(c.x, c.y, I.x)) {
        c.dir = I.x;
        c.digAir = 24;
        setAct(c, 'dig');
      }
      if (c.y > H + 20) hurt(c, 999, -1, 'fall');
      break;
    }
    case 'scale': {
      const d = c.dir,
        sp = PHY.scale * (1 + rank(c) * 0.06) * (plus ? 1.15 : 1) * (onLadder(c.x, c.y) ? 1.8 : 1);
      if (wet && head) {
        setAct(c, 'swim');
        break;
      }
      if (I.jumpP) {
        c.dir = -d;
        jump(c, -d * PHY.walk, -3.3);
        c.noGrip = 0;
        break;
      }
      if (I.dig && plus && DIGF[matAt(floor(c.x) + 5 * d, floor(c.y) - 9)]) {
        c.digAir = 24;
        setAct(c, 'dig');
        break;
      }
      if (I.x === -d) {
        c.away = (c.away || 0) + 1;
        if (c.away > 2) {
          c.away = 0;
          c.dir = -d;
          c.vx = -d * 1.1;
          c.vy = 0;
          setAct(c, 'jump');
          break;
        }
      } else c.away = 0;
      const want = I.y > 0 ? 1 : I.y < 0 || I.x === d ? -1 : 0;
      c.vy = want ? clamp(c.vy + want * PHY.acc, -sp, sp * 1.5) : 0;
      c.vx = 0;
      let ny = c.y + c.vy;
      if (c.vy < 0) {
        if (!bodyFree(c.x, ny)) {
          if (bodyFree(c.x - d, ny)) c.x -= d;
          else if (bodyFree(c.x - 2 * d, ny)) c.x -= 2 * d;
          else {
            ny = c.y;
            if (mount(c, d)) break;
            if (ceilAt(c.x, c.y) && I.y < 0) {
              setAct(c, 'hangle');
              c.dir = -d;
              c.vy = 0;
              break;
            }
          }
        }
      } else if (c.vy > 0 && gnd(floor(c.x), floor(c.y))) {
        setAct(c, 'walk');
        break;
      } else if (c.vy > 0 && onPlat(floor(c.x), floor(c.y) + 1)) {
        c.y = floor(c.y) + 1;
        setAct(c, 'walk');
        break;
      }
      if (bodyFree(c.x, ny)) c.y = ny;
      if (!holdAt(c.x, c.y, d)) {
        let ok = false; // a blasted wall is rough: feel for the next hold before letting go
        for (let q = 1; q < 8 && !ok; q++)
          for (let s = want < 0 ? min(3, q) : 0; s >= 0; s--) {
            const k = q - s;
            if (k < 6 && bodyFree(c.x + d * k, c.y - s) && holdAt(c.x + d * k, c.y - s, d)) {
              c.x += d * k;
              c.y -= s;
              ok = true;
              break;
            }
          }
        if (!ok) {
          if (want <= 0 && mount(c, d)) break;
          if (want > 0 || !gnd(c.x, c.y)) {
            fall(c);
            c.vy = 0;
          } else setAct(c, 'walk');
          break;
        }
      }
      c.ph += abs(c.vy) * 0.17;
      if (!plus && c.vy === 0) c.ph = floor(c.ph);
      break;
    }
    case 'hangle': {
      const sp = PHY.hangle * (1 + rank(c) * 0.06) * (plus ? 1.2 : 1);
      if (I.y > 0 || I.jumpP) {
        c.vx = I.x * 1.2;
        fall(c);
        c.vy = 0.5;
        break;
      }
      if (!ceilAt(c.x, c.y)) {
        let ok = false;
        for (const s of [-1, -2, 1])
          if (bodyFree(c.x, c.y + s) && ceilAt(c.x, c.y + s)) {
            c.y += s;
            ok = true;
            break;
          }
        if (!ok) {
          fall(c);
          c.vy = 0;
          break;
        }
      }
      if (I.dig && plus && I.y <= 0) {
        const r = digCircle(c.x + c.dir * 2, c.y - 20, 9, c);
        if (r.stop && tick % 14 === 0) clink(c, r.stop);
      }
      if (I.x) {
        c.dir = I.x;
        c.vx = I.x * sp;
        const nx = c.x + c.vx;
        let ok = false;
        for (const s of [0, -1, 1, -2, 2, -3, 3])
          if (bodyFree(nx, c.y + s) && ceilAt(nx, c.y + s)) {
            c.x = nx;
            c.y += s;
            ok = true;
            break;
          }
        if (!ok) {
          if (wallAt(c.x, c.y, I.x)) grabWall(c, I.x);
          else {
            // swing around the lip of an overhang
            for (const k of [4, 6, 8])
              for (const s of [6, 10, 14, 18])
                if (bodyFree(c.x + I.x * k, c.y - s) && wallAt(c.x + I.x * k, c.y - s, -I.x)) {
                  c.x += I.x * k;
                  c.y -= s;
                  grabWall(c, -I.x);
                  return;
                }
            if (bodyFree(nx, c.y)) {
              c.x = nx;
              if (!ceilAt(nx, c.y)) {
                fall(c);
                c.vx = I.x * 0.8;
                c.vy = 0;
              }
            }
          }
        }
        c.ph += sp * 0.2;
      } else c.vx = 0;
      break;
    }
    case 'dig': {
      if (!I.dig) {
        setAct(c, 'walk');
        if (!snapDown(c, 3)) fall(c);
        c.vy = 0;
        break;
      }
      if (I.jumpP) {
        setAct(c, 'walk');
        c.jq = 3;
        break;
      }
      const sp = PHY.dig * (1 + rank(c) * 0.07) * (plus ? 1.35 : 1);
      const iy = I.y;
      let ix = I.x;
      if (ix) c.dir = ix;
      if (!ix && iy <= 0) ix = c.dir;
      const vx = ix * sp,
        vy = iy > 0 ? sp : iy < 0 ? -sp * 0.55 : 0;
      const r = digCircle(c.x + vx, c.y - PHY.pick + (iy > 0 ? vy + 1.4 : iy < 0 ? -2.6 : 0), PHY.pick, c); // going up leaves a lip to step on
      let moved = false;
      const edge = iy <= 0 && vx && plats.length ? shaftAhead(c, vx) : null;
      if (edge) waitAtShaft(c, edge);
      else if (iy < 0) moved = stepSide(c, vx, 5);
      else if (bodyFree(c.x + vx, c.y + vy) && !(vy > 0 && gnd(floor(c.x + vx), floor(c.y)))) {
        c.x += vx;
        c.y += vy;
        moved = true;
      } else if (vx && bodyFree(c.x + vx, c.y) && iy <= 0) {
        c.x += vx;
        moved = true;
      } else if (vx && bodyFree(c.x + vx, c.y - 1)) {
        c.x += vx;
        c.y -= 1;
        moved = true;
      } else if (vy > 0 && !gnd(floor(c.x), floor(c.y)) && bodyFree(c.x, c.y + vy)) {
        c.y += vy;
        moved = true;
      }
      if (r.n) {
        gainXp(c, r.n * 0.0016);
        G.stats.dug += r.n;
      }
      if (r.stop && (!moved || !r.n) && c.at % 14 === 0) clink(c, r.stop);
      if (c.at % 9 === 0 && r.n) snd('dig', c.x, c.y, 0.7);
      if (c.digAir) c.digAir--;
      if (!(vy > 0) && !snapDown(c, vy < 0 ? 5 : 3) && !c.digAir) {
        fall(c);
        c.vx = 0;
        c.vy = 0.3;
      } else if (vy > 0) {
        let g0 = false;
        for (let k = 0; k < 6; k++) if (gnd(floor(c.x), floor(c.y) + k)) g0 = true;
        if (!g0 && !c.digAir) {
          fall(c);
          c.vx = 0;
          c.vy = 0.3;
        }
      }
      if (wet && head && !gnd(c.x, floor(c.y) + 1)) setAct(c, 'swim');
      c.ph += 0.26;
      c.vx = c.vy = 0;
      break;
    }
    case 'swim': {
      c.ang = 0;
      if (!wet) {
        if (snapDown(c, 2)) {
          setAct(c, 'walk');
          break;
        }
        if (c.vy < -1.5 || !liquid(c.x, c.y - 3)) {
          setAct(c, 'jump');
          break;
        }
      }
      const top = !liquid(c.x, c.y - 14),
        sw = PHY.swim * (matAt(c.x, c.y - 4) === LAVA ? 0.5 : 1);
      c.vx += clamp(I.x * sw - c.vx, -0.1, 0.1);
      if (I.x) c.dir = I.x;
      const wy = I.y > 0 ? sw : I.y < 0 || I.jump ? (top ? 0 : -sw) : top ? 0.12 : -0.4;
      c.vy += clamp(wy - c.vy, -0.14, 0.14);
      if (I.jumpP && top) {
        jump(c, I.x * 1.5, -3.5);
        break;
      }
      if (I.dig && (gnd(c.x, floor(c.y) + 1) || (I.x && wallAt(c.x, c.y, I.x)))) {
        c.digAir = 30;
        setAct(c, 'dig');
        break;
      }
      if (!stepSide(c, c.vx, 1)) {
        const d = sign(c.vx);
        c.vx = 0;
        if (I.x === d && top) {
          if (mount(c, d, 14)) break;
          if (wallAt(c.x, c.y, d)) {
            grabWall(c, d);
            break;
          }
        }
      }
      if (c.vy > 0 ? !gnd(floor(c.x), floor(c.y)) : bodyFree(c.x, c.y + c.vy)) c.y += c.vy;
      else c.vy = 0;
      c.ph += 0.05 + abs(c.vx) * 0.13;
      break;
    }
    case 'push': {
      if (!v || v.gone) {
        c.tgt = 0;
        setAct(c, 'walk');
        break;
      }
      if (v.id === 'CASE') {
        if (abs(v.y - c.y) > 5 || abs(v.x - c.x) > 16) {
          c.tgt = 0;
          setAct(c, 'walk');
          break;
        }
        c.y = floor(v.y) === floor(c.y) ? c.y : v.y;
        c.vx = 0;
        c.vy = 0;
        if ((I.x && !I.y) || I.jumpP) {
          c.tgt = 0;
          setAct(c, 'walk');
          if (I.x) c.dir = I.x;
        } // a crooked thumb still drives
        break;
      }
      if (I.jumpP) {
        c.tgt = 0;
        setAct(c, 'walk');
        c.jq = 4;
        break;
      }
      const d = D(v),
        off = d.w * 0.32;
      if (G.isPlayer(c)) {
        v.usedT = tick;
        v.trip = 0;
        v.lowY = undefined;
      }
      if (v.id === 'CATAPULT' && I.y) {
        v.aim = clamp((v.aim ?? 0.9) - I.y * 0.03, 0.25, 1.4);
      }
      if (I.x) {
        c.dir = I.x;
        v.dir = I.x;
      }
      const gap =
          I.x && G.isPlayer(c) && v.id !== 'TRUNK'
            ? plats.find((k) => {
                const e = O(k.of),
                  q = (k.x - v.x) * I.x;
                return e && q > 14 && q < 36 && abs(k.y - v.y) > 5 && v.y >= e.y - 14;
              })
            : null,
        open = gap && ![3, 6, 10, 14].some((y) => solid(gap.x - I.x * 12, v.y + y));
      if (gap && (open || G.plus)) {
        // the cage is away: ring for it, and hold the load at the edge of an open shaft
        if (open) {
          pushVehicle(v, 0, 1);
          v.vx *= 0.3;
        } else pushVehicle(v, I.x, 1 + rank(c) * 0.08);
        if (!G.plus) sayC(c, 'The cage is away. Call it.');
        else if ((!gap.goal || gap.crew) && O(gap.of).netGen !== undefined && !objs.some((q) => q.tgt === gap.u && q.act === 'push')) {
          gap.goal = max(floor(v.y), O(gap.of).y);
          gap.crew = 0;
          snd('bell', c.x, c.y);
          sayC(c, 'Calling the cage');
        }
      } else pushVehicle(v, I.x, 1 + rank(c) * 0.08);
      const tx = v.x - c.dir * off,
        dx = clamp(tx - c.x, -2.6, 2.6);
      if (abs(dx) > 0.3 && !(plats.length && shaftAhead(c, dx))) stepSide(c, dx, 6);
      if (!snapDown(c, 7)) {
        c.y += 2;
      }
      if (abs(v.x - c.x) > d.w / 2 + 14 || abs(v.y - c.y) > 22 || (wet && head)) {
        c.tgt = 0;
        setAct(c, 'walk');
        break;
      }
      c.vx = 0;
      c.ph += abs(v.vx) * 0.12;
      if (I.dig && c.at > 6 && v.id === 'TRUNK') {
        c.tree = v.u;
        c.tgt = 0;
        setAct(c, 'chop');
      }
      break;
    }
    case 'ride': {
      if (!v || v.gone) {
        c.tgt = 0;
        setAct(c, 'jump');
        break;
      }
      if (v.id === 'BLIMP') {
        const first = objs.filter((o) => o.tgt === v.u && o.act === 'ride').sort((a, b) => a.seat - b.seat);
        c.seat = first.indexOf(c);
        c.x = v.x + [0, -11, 11][c.seat] || v.x;
        c.y = v.y - 5;
        if (c.seat === 0 && I.x) c.dir = I.x;
        if (I.jumpP) {
          c.tgt = 0;
          jump(c, v.vx + c.dir * 1.2, -2.4);
        }
      } else {
        c.x = v.x;
        c.y = v.y - 1;
        c.seat = 0;
        if (I.jumpP) {
          c.tgt = 0;
          setAct(c, 'walk');
        }
      }
      c.vx = v.vx;
      c.vy = v.vy;
      break;
    }
    case 'drill': {
      const r = c.dr,
        h = held(c);
      c.vx = c.vy = 0;
      c.ph += 0.26;
      if (!r || !h || !CHARGES.includes(h.id) || I.jumpP || I.digP || I.itemP) {
        drillDone(c);
        break;
      }
      if (c.at % 9 === 5) {
        sparks(r.x, r.y, 4);
        snd('drill', c.x, c.y, 0.7);
        dust(r.x, r.y, TEX[r.m][(floor(r.x) & 127) | ((floor(r.y) & 127) << 7)], -r.u, -1);
      }
      if (c.at < DRILLT) break;
      let q = 0;
      for (; q < HOLE; q++) {
        const m = matAt(r.x + r.u * (q + 5), r.y + r.v * (q + 5));
        if (!SOLID[m] || m === GRANITE) break;
      } // not out through the far side
      const x = r.x + r.u * q,
        y = r.y + r.v * q;
      const box = r.v > 0.5 && plats.some((k) => abs(k.x - c.x) < 15 && abs(k.y - c.y) < 5) ? null : boxFor(c),
        hole = bore(r.x - r.u * 5, r.y - r.v * 5, x, y);
      if (r.v > 0.5) for (const [X, Y, m] of hole) if (Y >= floor(c.y) && Y < y - 5) setM(X, Y, m); // closed above the charge, or you sink into your own drill hole
      setCharge(c, h, x, y, box ? 0 : h.id === 'DYNA' ? 120 : 105);
      if (box) {
        h.wire = box.u;
        snd('lever', c.x, c.y);
        const n = wired(box).length;
        sayC(c, n + (n > 1 ? ' charges' : ' charge') + ' wired');
      }
      drillDone(c);
      break;
    }
    case 'chop': {
      const t = O(c.tree);
      c.ph += 0.3;
      c.vx = 0;
      if (!I.dig || !t || t.gone || t.fall || abs(t.x - c.x) > 24) {
        if (I.dig) c.digWait = 1;
        setAct(c, 'walk');
        break;
      }
      if (t.id === 'TREE') c.dir = sign(t.x - c.x) || c.dir;
      if (c.at % 13 === 7) {
        t.cut = (t.cut || 0) + 1;
        snd('chop', c.x, c.y);
        for (let k = 0; k < 4; k++) dust(t.x - c.dir * 2, c.y - 8, abgr(0xe2b979), -c.dir * rr(0.3, 1.4), -rr(0.3, 1.5));
        t.shake = 5;
        gainXp(c, 0.3);
        if (t.id === 'TREE') {
          if (t.cut >= 4 + t.con * 4) fellTree(t, c.dir);
        } else if (t.cut >= 5) {
          const n = G.plus ? 3 : 2;
          for (let k = 0; k < n; k++) spawn('WOOD', t.x + (k - (n - 1) / 2) * 10, t.y - 4, { vx: rr(-0.7, 0.7), vy: -rr(0.8, 1.8) });
          kill(t);
        }
      }
      break;
    }
    case 'build': {
      const s = siteNear(c);
      c.ph += 0.3;
      c.vx = 0;
      if (!I.dig || !s) {
        if (I.dig) c.digWait = 1;
        setAct(c, 'walk');
        break;
      }
      c.dir = sign(s.x - c.x) || c.dir;
      if (c.at % 8 === 1) supply(c, s);
      const lim = siteProgressCap(s);
      if (s.con < lim) {
        s.con = min(lim, s.con + 0.4 * (1 + rank(c) * 0.12) * (plus ? 1.4 : 1));
        if (c.at % 16 === 0) {
          snd('hammer', c.x, c.y);
          dust(c.x + c.dir * 7, c.y - 9, abgr(0xe2b979));
        }
        gainXp(c, 0.012);
        if (s.con >= 99.9) {
          finishBuilding(s);
          c.digWait = 12;
          setAct(c, 'walk');
        }
      } else {
        const n = siteLeft(s);
        sayC(c, 'Needs ' + costText(n));
      }
      break;
    }
    case 'bridge': {
      const b = c.br;
      c.ph += 0.3;
      if (!b || I.jumpP) {
        setAct(c, 'walk');
        break;
      }
      const end = spanStep(b),
        X = floor(b.x),
        Y = floor(b.y);
      if (end === 'wall') {
        setAct(c, 'walk');
        break;
      }
      for (let k = 0; k < 5; k++) for (let q = 0; q < 2; q++) if (!SOLID[matAt(X + q, Y + k)]) setM(X + q, Y + k, LOAM);
      const bx = b.x - b.dx * 5;
      if (bodyFree(bx, floor(b.y - b.dy * 5))) {
        c.x = bx;
        c.y = floor(b.y - b.dy * 5);
      }
      snapDown(c, 5);
      if (c.at % 10 === 0) snd('dig', c.x, c.y, 0.5);
      if (end || (b.n >= SPAN() * (b.used || 1) && !((b.used || 1) < b.want && invUse(c, 'LOAM') && (b.used = (b.used || 1) + 1))))
        setAct(c, 'walk');
      break;
    }
    case 'hew': // the people of a colony at a marked spot, see hew()
      c.ph += 0.2;
      c.vx = 0;
      if (tick - (c.hewT || 0) <= 1 && holding(c)) break;
      if (c.scaf && c.y < c.scaf && bodyFree(c.x, c.y + 1) && !gnd(floor(c.x), floor(c.y) + 1)) {
        c.y = min(c.scaf, c.y + 1.6); // down the scaffold
        break;
      }
      c.scaf = 0;
      setAct(c, stands(c) ? 'walk' : 'jump');
      break;
    case 'winch':
      stepWinch(c);
      break;
    case 'rope': {
      const r = c.rope;
      if (!r || !solid(r.x, r.y)) {
        c.rope = null;
        setAct(c, 'jump');
        break;
      }
      if (I.jumpP) {
        c.rope = null;
        jump(c, c.vx * 1.15, c.vy - 2);
        break;
      }
      if (I.y < 0) r.l = max(14, r.l - 1.1);
      if (I.y > 0) r.l = min(130, r.l + 1.2);
      c.vy += GRAV;
      c.vx += I.x * 0.07;
      if (I.x) c.dir = I.x;
      c.vx *= 0.995;
      let nx = c.x + c.vx,
        ny = c.y + c.vy;
      const dx = nx - r.x,
        dy = ny - 14 - r.y,
        L = hypot(dx, dy) || 1;
      if (L > r.l) {
        nx = r.x + (dx / L) * r.l;
        ny = r.y + (dy / L) * r.l + 14;
        const u = dx / L,
          w = dy / L,
          rad = c.vx * u + c.vy * w;
        if (rad > 0) {
          c.vx -= rad * u;
          c.vy -= rad * w;
        }
      }
      if (bodyFree(nx, ny)) {
        c.x = nx;
        c.y = ny;
      } else if (bodyFree(c.x, ny)) {
        c.y = ny;
        c.vx *= -0.4;
      } else if (bodyFree(nx, c.y)) {
        c.x = nx;
        c.vy *= -0.2;
      } else {
        c.vx *= -0.4;
        c.vy *= -0.2;
      }
      if (gnd(floor(c.x), floor(c.y)) && c.vy >= 0 && r.l > L - 1 && I.y >= 0 && c.at > 8) {
        c.rope = null;
        setAct(c, 'walk');
      }
      break;
    }
  }
  if (c.digWait && !I.dig) c.digWait = 0;
  if (!alive(c)) return;
  // Freed from fresh rubble, or pushed out of it.
  if (c.act !== 'ride' && c.act !== 'push' && !(c.act === 'winch' && c.at < 90) && !bodyFree(c.x, c.y)) {
    let ok = false;
    for (let s = 1; s < 12 && !ok; s++)
      for (const [a, b] of [
        [0, -s],
        [s, 0],
        [-s, 0],
        [s, -s],
        [-s, -s],
      ])
        if (bodyFree(c.x + a, c.y + b)) {
          c.x += a;
          c.y += b;
          ok = true;
          break;
        }
    if (!ok) {
      digCircle(c.x, c.y - 10, 8, null);
      hurt(c, 0.25, -1, 'crush');
      c.bur = (c.bur || 0) + 1;
      if (c.bur > 100 && plus && alive(c)) {
        c.bur = 0;
        for (let y = floor(c.y) - 20; y < floor(c.y); y++)
          for (let x = floor(c.x) - 4; x < floor(c.x) + 5; x++)
            if (ROCKY[matAt(x, y)]) {
              setM(x, y, AIR);
              if (rnd() < 0.2) dust(x, y, abgr(0x8a8078));
            }
        snd('thud', c.x, c.y);
        sayC(c, 'Phew!');
      }
    } else c.bur = 0;
  }
}
function clink(c, m) {
  if (m === GRANITE && G.gaps && G.isPlayer(c)) draught(c.x, c.y);
  const a = c.in.y > 0 ? 1 : c.in.y < 0 ? -1 : 0;
  sparks(c.x + c.dir * 8, c.y - 9 + a * 8, 5);
  snd('clink', c.x, c.y);
  sayC(
    c,
    m === GRANITE
      ? 'Granite. No way through.'
      : MATNAME[m] + (G.plus && held(c) && CHARGES.includes(held(c).id) ? '! Drill a charge in.' : '! Needs a flint.'),
  );
}
const costText = (n) =>
  Object.keys(n)
    .map((k) => n[k] + ' ' + DEF[k].name.toLowerCase())
    .join(', ');
// Hand materials to a site: from the pack, the ground, a lorry, or the hut next door.
function supply(c, s) {
  const left = siteLeft(s),
    k = Object.keys(left);
  if (!k.length) return;
  for (const o of c.inv)
    if (left[o.id]) {
      invUse(c, o.id);
      put(s.got, o.id);
      snd('stow', c.x, c.y);
      return;
    }
  for (const o of objs) {
    if (o.gone || o.cont) continue;
    if (D(o).kind === 'item' && !o.stuck && left[o.id] && near(o, s.x, s.y - 4, D(s).w / 2 + 16)) {
      put(s.got, o.id);
      kill(o);
      snd('stow', c.x, c.y);
      return;
    }
    if (
      (o.id === 'LORRY' && near(o, s.x, s.y, D(s).w / 2 + 30)) ||
      (o.id === 'HUT' && ready(o) && o.team === c.team && near(o, s.x, s.y, D(s).w / 2 + (G.plus ? 90 : 50)))
    )
      for (const q of k)
        if (o.bag[q]) {
          put(o.bag, q, -1);
          put(s.got, q);
          snd('stow', c.x, c.y);
          return;
        }
  }
}
