// ------------------------------------------------------------ rubble, crusher and gravel
// Around a vein lies rock with a little metal in it. A blast makes rubble of it, a crusher makes ore and gravel
// of the rubble, and gravel fills holes and builds ramps.

const RUBBLE = { RUBC: 'ORE', RUBI: 'IRON', RUBG: 'GOLD' },
  HOPPER = 60, // how many lumps wait inside
  HEAPS = 40, // and how much gravel lies beside it before the rest is thrown away
  CRUSH_T = 36, // ticks for one lump
  LUCK = 0.03, // a nugget nobody expected
  STORE_R = 140, // this close, a hut or a depot is joined to it
  POUR = 150, // cells of ground in one load of gravel
  REACH = 64; // how far a lorry throws it
const rubbleIn = (bag) => Object.keys(RUBBLE).reduce((n, k) => n + (bag[k] || 0), 0);
const crushers = (team = 0) => objs.filter((o) => o.id === 'CRUSHER' && ready(o) && o.team === team);

// ---- the crusher
const besideCrusher = (v, o) => abs(v.x - o.x) < STORE_R && abs(v.y - o.y) < 40;
const parkedAt = (v, o) => abs(v.x - o.x) < D(o).w / 2 + 32 && abs(v.y - o.y) < 30;
const storeOf = (o) =>
  nearestTo(
    objs.filter((h) => (D(h).base || D(h).dock) && ready(h) && h.team === o.team && besideCrusher(h, o)),
    o.x,
    o.y,
    1e9,
  );
const crusherBy = (h) => crushers(h.team).find((o) => besideCrusher(h, o));
// The wind may drop for a while. Rubble waits in the hopper until it is back.
const atWork = (o) => tick - (o.powT ?? -1e9) < 1500 && rubbleIn(o.bag) < HOPPER;
// What a depot sends up. A crusher next to it gets the rubble first.
function sendsUp(d) {
  const o = crusherBy(d);
  return o && atWork(o) ? HAULS().filter((k) => !RUBBLE[k]) : HAULS();
}
function takeRubble(o, bag) {
  let n = 0;
  for (const k in RUBBLE)
    while (bag[k] && rubbleIn(o.bag) < HOPPER) {
      put(bag, k, -1);
      put(o.bag, k);
      n++;
    }
  if (n) snd('stow', o.x, o.y);
}
function fillHopper(o) {
  for (const v of objs) {
    if (rubbleIn(o.bag) >= HOPPER) return;
    if (v.gone || v.cont || v === o) continue;
    if (RUBBLE[v.id]) {
      if (v.stuck || abs(v.x - o.x) > 46 || v.y < o.y - D(o).h - 14 || v.y > o.y + 4) continue;
      put(o.bag, v.id);
      kill(v);
      snd('knock', o.x, o.y);
    } else if (v.bag && rubbleIn(v.bag)) {
      const store = (D(v).base || D(v).dock) && ready(v) && v.team === o.team && besideCrusher(v, o),
        cart = ['LORRY', 'TRAIN', 'MOLE'].includes(v.id) && abs(v.vx) < 0.3 && parkedAt(v, o);
      if (store || cart) takeRubble(o, v.bag);
    }
  }
}
function stepCrusher(o) {
  if (o.pow) o.powT = tick;
  if ((tick + o.u) % 6 === 0) fillHopper(o);
  const id = Object.keys(RUBBLE).find((k) => o.bag[k]);
  o.busy = id ? 1 : 0;
  if (!id || !o.pow) return;
  o.wheel = (o.wheel || 0) + 0.16;
  if (tick % 5 === 0) dust(o.x + rr(-12, 8), o.y - 38, abgr(0x9b958c));
  if (tick % 18 === 0) snd('grind', o.x, o.y, 0.5);
  o.t = (o.t || 0) + 1;
  if (o.t < CRUSH_T) return;
  o.t = 0;
  put(o.bag, id, -1);
  breakLump(o, id);
}
// Of two lumps one is metal and one is stone.
function breakLump(o, id) {
  G.stats.crushed = (G.stats.crushed || 0) + 1;
  o.odd = o.odd || {};
  o.odd[id] = o.odd[id] ? 0 : 1;
  if (o.odd[id]) handOut(o, RUBBLE[id]);
  else if ((o.bag.GRAVEL || 0) < HEAPS) put(o.bag, 'GRAVEL');
  if (rnd() >= LUCK) return;
  handOut(o, 'GOLD');
  note(o.x, o.y - D(o).h - 8, 'A nugget!', '#ffe14a');
  snd('gem', o.x, o.y);
}
function handOut(o, id) {
  const h = storeOf(o);
  o.to = h ? h.u : 0;
  if (!h) return spawn(id, o.x - 36, o.y - 16, { vx: -rr(0.3, 0.9), vy: -0.6, fresh: 10 });
  const t = 10 + abs(h.x - o.x) / 4;
  parts.push({ k: 8, id, x: o.x - 6, y: o.y - 62, x1: h.x, y1: h.y - 40, vx: 0, vy: 0, l: t, m: t });
  unloadAll({ bag: { [id]: 1 } }, h);
}
function crusherInfo(o) {
  const n = rubbleIn(o.bag),
    h = storeOf(o);
  return (
    (o.pow || !n ? '' : 'No power. ') +
    n +
    ' of ' +
    HOPPER +
    ' rubble inside, ' +
    (o.bag.GRAVEL || 0) +
    ' gravel beside it. ' +
    (h
      ? 'The ore goes to the ' + D(h).name.toLowerCase() + ' by itself.'
      : 'The ore drops out on the left. A hut or a depot close by takes it.')
  );
}

// ---- the crew brings rubble to a crusher before anything goes home
function crusherFor(c) {
  if (!c.inv.some((o) => RUBBLE[o.id])) return null;
  return nearestTo(
    crushers(c.team).filter((o) => atWork(o) && !(o.skip > tick) && farOff(o, c) < 700),
    c.x,
    c.y,
    1e9,
  );
}
function toCrusher(c) {
  const o = crusherFor(c);
  if (!o) return false;
  const r = goHome(c, o.x + D(o).door, o.y, 8);
  if (r === 'there') {
    for (const i of c.inv.slice()) if (RUBBLE[i.id]) deposit(c, o, i);
    c.wait = 8;
  } else if (r === 'fail') o.skip = tick + 900;
  return true;
}

// ---- gravel
function grainFrom(x, y, wide) {
  // a little beside and above the place it is poured from, but never inside the roof of a low tunnel
  const a = x + rr(-wide, wide),
    b = y - rr(0, 9);
  return solid(a, b) ? { x, y } : { x: a, y: b };
}
function pour(x, y, vx) {
  for (let k = 0; k < POUR; k++) drops.push({ ...grainFrom(x, y, 4), vx: vx + rr(-0.5, 0.5), vy: rr(-0.8, 0.8), m: GRAVEL });
  snd('crumble', x, y, 0.4);
}
function pourByHand(c) {
  const x = c.x + c.dir * 10;
  if (solid(x, c.y - 12)) return sayC(c, 'No room for it here');
  invUse(c, 'GRAVEL');
  pour(x, c.y - 12, c.dir * 0.5);
}
function spill(o) {
  // a lump of gravel on the ground is a heap
  kill(o);
  pour(o.x, o.y - 2, 0);
}
const flying = () => drops.reduce((n, q) => n + (q.m === GRAVEL ? 1 : 0), 0);
// The hole in front of a lorry: where a grain has to land to fill it up to the wheels, one entry for every missing cell.
function holeAhead(v, dir, y = v.y) {
  const L = [];
  for (let k = ceil(D(v).w / 2) + 2; k < REACH; k++) {
    const x = floor(v.x + dir * k);
    if (shaftAt(x, y)) break; // nobody wants gravel on the lift
    for (let n = 0; n < 60 && !solid(x, y + n); n++) L.push([x, y + n]);
  }
  return L.length > POUR / 2 ? L : null;
}
function startTip(v, dir, level) {
  v.tip = dir;
  v.tipT = 0;
  v.fill = level ? v.y : 0; // the height to fill up to, or everything on one heap
}
function endTip(v, why) {
  v.tip = v.tipT = 0;
  if (v.bag.GRAVEL) note(v.x, v.y - 26, why, '#ffe9a0');
}
function stepTip(v) {
  // the lorry empties itself over its front end
  if (tick % 9) return;
  if (!v.bag.GRAVEL) return endTip(v);
  if (v.fill) return fillHole(v);
  const x = v.x + v.tip * (D(v).w / 2 + 6);
  if (solid(x, v.y - 16)) {
    v.tipT++; // it needs a moment to slide away
    if (v.tipT > 9) endTip(v, 'The heap is high enough');
    return;
  }
  v.tipT = 0;
  put(v.bag, 'GRAVEL', -1);
  pour(x, v.y - 16, v.tip * 1.2);
}
function fillHole(v) {
  const hole = holeAhead(v, v.tip, v.fill),
    air = flying();
  if (hole) v.tipT = 0;
  else if (!air) v.tipT++; // the heap may still be sliding
  if (v.tipT > 6) return endTip(v, 'Level');
  if (!hole || hole.length - air < POUR / 2) return; // enough is on its way
  put(v.bag, 'GRAVEL', -1);
  snd('crumble', v.x, v.y, 0.4);
  for (let k = 0; k < POUR; k++) {
    const [X, Y] = pick(hole),
      { x, y } = grainFrom(v.x + v.tip * (D(v).w / 2 + 6), v.y - 16, 3);
    drops.push({ x, y, vx: (X - x) / sqrt((Y - y) / 0.09), vy: 0, m: GRAVEL });
  }
}
function loadGravel(v, o) {
  const n = min(o.bag.GRAVEL || 0, D(v).cap - bagN(v.bag));
  if (n < 1) return 0;
  put(o.bag, 'GRAVEL', -n);
  put(v.bag, 'GRAVEL', n);
  snd('stow', v.x, v.y);
  return n;
}
const gravelBy = (v) => objs.find((o) => o.id === 'CRUSHER' && ready(o) && o.bag.GRAVEL && parkedAt(v, o));

// ---- drawing
function drawCrusher(g, o, x, y) {
  rot(g, 'CRUSHWHEEL', x + 18, y - 30, o.wheel || 0);
  drawPile(g, { ...o.bag, GRAVEL: 0 }, x - 22, y - 60, 6, 6);
  drawPile(g, { GRAVEL: ceil((o.bag.GRAVEL || 0) / 2) }, x + 14, y, 7, 21);
  const h = o.to && O(o.to);
  if (h) ln(g, x - 6, y - 58, h.x, h.y - 38, '#3a3036');
}
