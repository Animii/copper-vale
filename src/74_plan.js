// ---------------------------------------------------------------- the plan
// Time stands still, the view moves back, and the player says what is to become of the ground. Every mark starts as
// a ghost of the right size: a finger on it moves it, the four knobs pull it larger, anywhere else moves the view.

const PLAN = { on: false, z: 2, x: 0, y: 0, ghost: null, way: null, pick: null, list: false, reach: null, el: null };
const SPAN0 = {
  hall: { w: 260, h: 60, w0: 120, w1: 480, h0: 50, h1: 120 },
  dig: { w: 120, h: 30, w0: 30, w1: 480, h0: 30, h1: 480 },
};
const PLANNED = ['BED', 'LANTERN', 'FARM', 'KITCHEN', 'SHELF', 'FOUNDRY'];
const TEN = (v) => round(v / 10) * 10;

function openPlan() {
  const p = G.players[0],
    b = baseOf(0) || O(p.cur) || { x: W / 2, y: 200 },
    r = p.rect;
  UI.closeMenu(p);
  UI.mapOn = false;
  p.place = p.span = null;
  releaseAll();
  UI.modal = 'plan';
  Object.assign(PLAN, { on: true, ghost: null, way: null, pick: null, list: false });
  PLAN.z = max(1, round(min(r.w / 400, r.h / 640)));
  if (PLAN.game !== G) Object.assign(PLAN, { x: b.x, y: b.y + 130, game: G });
  PLAN.reach = reachable();
  document.body.classList.add('planning');
  resize();
  buildPlan();
}
function closePlan() {
  PLAN.on = false;
  if (PLAN.el) PLAN.el.remove();
  PLAN.el = null;
  UI.modal = null;
  document.body.classList.remove('planning');
  resize();
  UI.build();
}
function planCam() {
  const p = G.players[0];
  PLAN.x = clamp(PLAN.x, 0, W);
  PLAN.y = clamp(PLAN.y, 60, H);
  p.cam.x = PLAN.x - p.vw / 2;
  p.cam.y = PLAN.y - p.vh / 2;
}

// ---- where people get to on their own feet. Nothing moves while the plan is open, so once is enough.
function reachable() {
  const b = baseOf(0),
    R = new Uint8Array(PF.w * PF.h);
  if (!b) return R;
  findPath(b.x, b.y, 12, H - 4, { nodig: 1, lim: 1e9, lift: folk()[0] || b });
  for (let i = 0; i < R.length; i++) R[i] = PF.cl[i] === PF.run ? 1 : 0;
  return R;
}
const canStand = (x, y) => PLAN.reach[cellOf(x, y)] === 1;
const nearArea = (a, x, y, r = 9) =>
  [
    [0, 0],
    [r, 0],
    [-r, 0],
    [0, r],
    [0, -r],
  ].some(([u, v]) => inArea(a, x + u, y + v));
// Does somebody get from the open into this area once everything marked is dug out? Tried with a body of the right
// size on a grid of 4 px, so that a hole too small for a person does not count as a way.
const BODY = [];
for (const u of [-4, 0, 4]) for (const v of [0, 5, 10, 15, 20]) BODY.push([u, v]);
function connected(a, way = null) {
  const w = W >> 2,
    L = digging()
      .filter((b) => b.u !== a.u)
      .concat(a, way || []),
    fits = new Int8Array(w * (H >> 2)),
    open = (x, y) => !solid(x, y) || L.some((b) => inArea(b, x, y)),
    fit = (i) => {
      const x = (i % w) * 4 + 2,
        y = ((i / w) | 0) * 4 + 2;
      if (!fits[i]) fits[i] = BODY.every(([u, v]) => open(x + u, y - v)) ? 1 : -1;
      return fits[i] === 1;
    },
    seen = new Uint8Array(fits.length),
    todo = [];
  const add = (i) => {
    if (i < 0 || i >= seen.length || seen[i] || !fit(i)) return;
    seen[i] = 1;
    todo.push(i);
  };
  for (let y = a.y0 + 12; y <= a.y1; y += 4) for (let x = a.x0; x < a.x1; x += 4) if (inArea(a, x, y - 1)) add((x >> 2) + (y >> 2) * w);
  while (todo.length) {
    const i = todo.pop(),
      x = (i % w) * 4 + 2,
      y = ((i / w) | 0) * 4 + 2;
    if (bodyFree(x, y) && (canStand(x, y) || canStand(x, y + 8))) return true;
    for (const d of [1, -1, w, -w]) add(i + d);
  }
  return false;
}
// A mark in the middle of the ground gets a ladder shaft up, or a tunnel to the side: whichever is shorter.
// null when it needs none, false when there is no way.
function wayIn(a) {
  if (connected(a)) return null;
  const in1 = a.hall ? 6 : 14,
    L = [shaftUp(a, a.x1 - in1, 1), shaftUp(a, a.x0 + in1, -1), tunnelOut(a, -1), tunnelOut(a, 1)];
  return best(L.filter((r) => r && connected(a, r))) || false;
}
const clearWay = (r) => {
  for (let y = r.y0; y < r.y1; y += 4) for (let x = r.x0; x <= r.x1; x += 4) if (matAt(x, y) === GRANITE) return false;
  return !objs.some(
    (o) =>
      D(o).kind === 'building' && !o.gone && o.x + D(o).w / 2 + 6 > r.x0 && o.x - D(o).w / 2 - 6 < r.x1 && o.y + 8 > r.y0 && o.y - 4 < r.y1,
  );
};
const marked = (a, x, y) => digging().some((b) => b.u !== a.u && inArea(b, x, y));
function shaftUp(a, x, side) {
  for (let y = a.y1 - 30; y > 60; y -= 4) {
    if (matAt(x, y) === GRANITE) return null;
    if (!(canStand(x, y) && !solid(x, y - 8)) && !marked(a, x, y)) continue;
    const r = { x0: x - 14, x1: x + 14, y0: y - 4, y1: a.y1, side };
    if (!under(x, y - 12)) for (let q = r.x0; q <= r.x1; q += 4) r.y0 = clamp(topY(q) - 4, y - 60, r.y0); // the whole mouth is open, on a slope too
    return clearWay(r) ? { ...r, d: a.y1 - y + 40 } : null;
  }
  return null;
}
function tunnelOut(a, d) {
  const y = a.y1;
  for (let x = d > 0 ? a.x1 : a.x0, n = 0; n < 500 && x > 20 && x < W - 20; x += 4 * d, n += 4) {
    if (matAt(x, y - 8) === GRANITE) return null;
    if (!canStand(x, y) && !marked(a, x, y - 8)) continue;
    const r = { x0: min(x, d > 0 ? a.x1 - 24 : x), x1: max(x, d > 0 ? x : a.x0 + 24), y0: y - 28, y1: y };
    return clearWay(r) ? { ...r, d: n } : null;
  }
  return null;
}

// ---- is it any good there?
function groundAt(x, y) {
  // the floor below a point, or the surface when the point lies in the ground
  y = floor(y);
  if (solid(x, y)) {
    let k = 0;
    while (k < 70 && solid(x, y - k)) k++;
    return k < 70 ? y - k + 1 : topY(x);
  }
  while (y < H - 2 && !solid(x, y)) y++;
  return y;
}
function groundProblem(a) {
  // what the area itself is made of
  let ground = 0,
    n = 0;
  for (let y = a.y0; y < a.y1; y += 5)
    for (let x = a.x0 + 2; x < a.x1; x += 6) {
      if (!inArea(a, x, y)) continue;
      const m = matAt(x, y);
      if (m === GRANITE) return 'Granite is in the way';
      if (LIQ[m]) return 'There is water in the way';
      n++;
      if (SOLID[m]) ground++;
    }
  return ground < n * 0.08 ? 'There is nothing to dig here' : '';
}
function areaProblem(a) {
  if (a.x0 < 10 || a.x1 > W - 10 || a.y1 > H - 34) return 'Too close to the edge';
  if (a.hall)
    for (let x = a.x0 + 20; x < a.x1; x += 12) if (!under(x, a.y0 - 24)) return 'Too close to the surface, the roof needs 2 m of ground';
  const o = objs.find(
    (q) =>
      D(q).kind === 'building' &&
      !q.gone &&
      q.x + D(q).w / 2 + 4 > a.x0 &&
      q.x - D(q).w / 2 - 4 < a.x1 &&
      q.y + 10 > a.y0 &&
      q.y - (a.hall ? D(q).h : 0) < a.y1,
  );
  if (o) return 'Too close to the ' + D(o).name.toLowerCase();
  if (a.hall && G.halls.some((h) => h.x1 + 12 > a.x0 && h.x0 - 12 < a.x1 && h.y1 + 16 > a.y0 && h.y0 - 16 < a.y1))
    return 'Too close to another hall';
  return groundProblem(a);
}
function putProblem(q) {
  const d = DEF[q.id];
  if (!d.room) return placeProblem(q.id, q.x, q.y);
  const h = hallAt(q.x, q.y - 4, true);
  if (!h) return 'It belongs in a hall';
  if (h.st === 'done') {
    const e = placeProblem(q.id, q.x, q.y);
    if (e) return e;
  }
  if ([-1, 1].some((s) => h.y1 - roofAt(h, q.x + (s * d.w) / 2) < d.h + 1)) return 'The hall is too low here';
  const o = G.puts.find((r) => abs(r.x - q.x) < (DEF[r.id].w + d.w) / 2 - 3 && abs(r.y - q.y) < 40);
  return o ? 'Too close to the ' + DEF[o.id].name.toLowerCase() : '';
}
const ghostProblem = () => {
  const a = PLAN.ghost;
  return a.id ? putProblem(a) : areaProblem(a) || (PLAN.way === false ? 'Nobody gets there. Start at a tunnel, a hall or the surface' : '');
};
const sizeText = (a) => `${round(wide(a) / 10)} × ${round(tall(a) / 10)} m`;
function ghostText() {
  const a = PLAN.ghost,
    bad = ghostProblem();
  if (a.id) return `<b>${DEF[a.id].name}.</b> ${bad || 'Takes ' + costText(DEF[a.id].comp)}`;
  const name = a.hall ? 'Hall' : tall(a) > wide(a) ? 'Shaft' : 'Tunnel',
    good = a.hall
      ? `Its arches take ${barsFor(a)} copper bars, you have ${have('METAL')}.`
      : 'They dig out everything in it, rock and ore too.';
  return `<b>${name}, ${sizeText(a)}.</b> ${bad || good}${!bad && PLAN.way ? ' A way in comes with it.' : ''}`;
}

// ---- ghosts
function newGhost(k) {
  const s = SPAN0[k],
    x = TEN(PLAN.x),
    y = TEN(PLAN.y);
  PLAN.list = false;
  PLAN.pick = null;
  PLAN.ghost = { u: 0, x0: x - s.w / 2, x1: x + s.w / 2, y0: y - s.h / 2, y1: y + s.h / 2 };
  if (k === 'hall') {
    PLAN.ghost.hall = 1;
    freeSpot(PLAN.ghost);
  }
  settleGhost();
  keepInView();
}
function freeSpot(a) {
  // start at the nearest place where it would do
  for (let r = 0; r < 14; r++)
    for (const [u, v] of [
      [0, 2],
      [2, 0],
      [-2, 0],
      [0, -2],
      [2, 1],
      [-2, 1],
    ]) {
      const dx = u * r * 10,
        dy = v * r * 10,
        b = { ...a, x0: a.x0 + dx, x1: a.x1 + dx, y0: a.y0 + dy, y1: a.y1 + dy };
      if (!areaProblem(b)) return Object.assign(a, b);
    }
}
function newPut(id) {
  const d = DEF[id],
    L = d.room ? G.halls.slice().sort((a, b) => hallGap(a) - hallGap(b)) : [];
  PLAN.list = false;
  PLAN.pick = null;
  PLAN.ghost = { id, x: round(PLAN.x), y: round(PLAN.y) };
  const h = L.find((q) => nextSpot(PLAN.ghost, q)) || L[0];
  if (h) {
    PLAN.ghost.y = h.y1;
    PLAN.x = PLAN.ghost.x;
    PLAN.y = h.y1 - tall(h) / 2;
    planCam();
  }
  settleGhost();
}
const hallGap = (h) => hypot((h.x0 + h.x1) / 2 - PLAN.x, h.y1 - PLAN.y);
function nextSpot(q, h) {
  // the free place closest to the last one
  const m = round((h.x0 + h.x1) / 2),
    from = q.x > h.x0 && q.x < h.x1 ? q.x : m;
  for (let k = 0; k < wide(h); k += 4)
    for (const s of [1, -1]) {
      const x = from + s * k;
      if (x > h.x0 && x < h.x1 && !putProblem({ ...q, x, y: h.y1 })) {
        q.x = x;
        q.y = h.y1;
        return true;
      }
    }
  return false;
}
function settleGhost() {
  // after every change: down on the floor, and with a way in
  const a = PLAN.ghost;
  if (a && a.id) {
    const h = DEF[a.id].room && G.halls.find((q) => a.x > q.x0 && a.x < q.x1 && a.y > q.y0 - 30 && a.y < q.y1 + 40);
    a.x = round(a.x);
    a.y = h ? h.y1 : DEF[a.id].room ? round(a.y) : groundAt(a.x, a.y);
    PLAN.way = null;
  } else if (a) PLAN.way = areaProblem(a) ? null : wayIn(a);
  showPlan();
}
function confirmGhost() {
  const a = PLAN.ghost;
  if (!a) return;
  if (ghostProblem()) return snd('nope');
  PLAN.ghost = null;
  if (a.id) {
    const h = DEF[a.id].room && hallAt(a.x, a.y - 4, true);
    if (h && h.st !== 'done') G.puts.push({ u: uidN++, id: a.id, x: a.x, y: a.y });
    else siteAt(a.id, a.x, a.y);
    if (h && nextSpot(a, h)) PLAN.ghost = a; // ready for the next one
  } else mark1(a, PLAN.way);
  PLAN.way = null;
  snd('hammer');
  settleGhost();
}
function mark1({ hall, x0, x1, y0, y1 }, way) {
  const u = uidN++;
  if (hall) G.halls.push({ u, hall: 1, st: 'dig', got: 0, x0, x1, y0, y1 });
  else G.digs.push({ u, x0, x1, y0, y1 });
  if (way) G.digs.push({ u: uidN++, of: u, x0: way.x0, x1: way.x1, y0: way.y0, y1: way.y1, side: way.side || 0, first: 1 });
}

// ---- tapping something that is there
function pickAt(x, y) {
  const hit = (q, d) => abs(q.x - x) < d.w / 2 + 6 && y > q.y - d.h - 6 && y < q.y + 8,
    put1 = G.puts.find((q) => hit(q, DEF[q.id])),
    o = objs.find((q) => D(q).kind === 'building' && !q.gone && q.team === 0 && hit(q, D(q))),
    a = digging().find((q) => nearArea(q, x, y)) || G.halls.find((q) => nearArea(q, x, y));
  PLAN.pick = put1 ? { put: put1.u } : o ? { o: o.u } : a ? { a: a.u } : null;
  PLAN.list = false;
  showPlan();
}
const pickedArea = () => {
  const u = PLAN.pick && PLAN.pick.a;
  return u ? areaBy(u) || G.halls.find((h) => h.u === u) : null;
};
function picked() {
  // what the tapped thing is, and what can be done with it
  const k = PLAN.pick;
  if (!k) return null;
  if (k.put) {
    const q = G.puts.find((r) => r.u === k.put);
    return q && { t: `<b>${DEF[q.id].name}.</b> Planned, the hall comes first.`, drop: () => (G.puts = G.puts.filter((r) => r !== q)) };
  }
  if (k.o) return O(k.o) && pickedBuilding(O(k.o));
  const a = pickedArea();
  if (!a) return null;
  if (a.st === 'done') return { t: `<b>Hall, ${sizeText(a)}.</b> Room for beds, lanterns and mushroom beds.` };
  if (a.st === 'arch')
    return {
      t: `<b>Hall, ${sizeText(a)}.</b> ${a.got} of ${barsFor(a)} copper bars are up, ${have('METAL')} in stock.`,
      drop: () => dropArea(a),
    };
  return {
    t: `<b>${a.hall ? 'Hall' : 'Tunnel'}, ${sizeText(a)}.</b> ${floor(dugShare(a) * 100)} % dug.`,
    drop: () => dropArea(a),
    first: a.first ? null : () => digging().forEach((q) => (q.first = q === a ? 1 : 0)),
  };
}
function pickedBuilding(o) {
  const site = o.con < 100;
  return {
    t: `<b>${D(o).name}.</b> ` + (site ? 'Being built, still takes ' + (costText(siteLeft(o)) || 'some work') + '.' : D(o).desc),
    drop: site || D(o).room ? () => takeDown(o) : null,
  };
}
function takeDown(o) {
  // everything it was made of goes back
  const c = folk().find((q) => q.inside === o.u),
    L = o.con < 100 ? o.got : D(o).comp;
  if (c) getUp(c);
  for (const id in L) put(stock(), id, L[id]);
  for (const id in o.bag) put(stock(), id, o.bag[id]);
  kill(o);
}
function dropArea(a) {
  if (a.got) put(stock(), 'METAL', a.got);
  if (a.hall) G.puts = G.puts.filter((q) => !(q.x > a.x0 && q.x < a.x1 && q.y === a.y1));
  G.halls = G.halls.filter((h) => h !== a);
  G.digs = G.digs.filter((h) => h !== a && h.of !== a.u); // its way in goes with it
}

// ---- the screen
function buildPlan() {
  if (PLAN.el) PLAN.el.remove();
  const e = (PLAN.el = $('div', 'plan')),
    pad = $('div', 'pad'),
    z = $('div', 'pzoom'),
    foot = $('div', 'pfoot');
  planPad(pad);
  z.append(
    $('button', 'chip', '+', () => planZoom(1)),
    $('button', 'chip', '−', () => planZoom(-1)),
  );
  PLAN.say = $('div', 'psay');
  PLAN.pal = $('div', 'ppal');
  PLAN.bar = $('div', 'pbar');
  foot.append(PLAN.pal, PLAN.say, PLAN.bar);
  e.append(pad, z, foot);
  quickTaps(e);
  document.getElementById('app').append(e);
  settleGhost();
}
function quickTaps(e) {
  // Pull a corner, then "Mark it" at once: browsers drop the click of a tap that closely follows a drag.
  // So a button here listens to the finger itself.
  let from = null;
  e.addEventListener('touchstart', (v) => (from = v.changedTouches[0]), { passive: true });
  e.addEventListener('touchend', (v) => {
    const b = v.target.closest('button'),
      t = v.changedTouches[0];
    if (!b || !from || !v.cancelable || hypot(t.clientX - from.clientX, t.clientY - from.clientY) > 12) return;
    v.preventDefault(); // no second click from the browser
    b.click();
  });
}
const planButton = (cl, t, f) => PLAN.bar.append($('button', cl, t, f));
function showPlan() {
  if (!PLAN.el) return;
  const q = PLAN.ghost ? null : picked(),
    bad = PLAN.ghost ? ghostProblem() : '';
  PLAN.bar.innerHTML = '';
  PLAN.pal.innerHTML = '';
  PLAN.pal.style.display = PLAN.list ? '' : 'none';
  PLAN.say.classList.toggle('bad', !!bad);
  if (PLAN.ghost) return showGhost(bad);
  if (q) return showPicked(q);
  PLAN.pick = null;
  PLAN.say.innerHTML = PLAN.list
    ? 'What should they build?'
    : G.halls.length
      ? 'Time stands still. Tap something to change it.'
      : 'Time stands still. Start with a <b>hall</b>, that is where people live.';
  planButton('tool', 'Hall', () => newGhost('hall'));
  planButton('tool', 'Tunnel', () => newGhost('dig'));
  planButton('tool' + (PLAN.list ? ' on' : ''), 'Build', () => {
    PLAN.list = !PLAN.list;
    showPlan();
  });
  planButton('big', 'Done', closePlan);
  if (PLAN.list) PLAN.pal.append(...PLANNED.map(planItem));
}
function showGhost(bad) {
  PLAN.say.innerHTML = ghostText();
  planButton('mid', 'Cancel', () => {
    PLAN.ghost = null;
    settleGhost();
  });
  planButton('big' + (bad ? ' dimmed' : ''), PLAN.ghost.id ? 'Build here' : 'Mark it', confirmGhost);
}
function showPicked(q) {
  const then = (f) => () => {
    if (f) f();
    PLAN.pick = null;
    settleGhost();
  };
  PLAN.say.innerHTML = q.t;
  if (q.drop) planButton('mid', 'Remove', then(q.drop));
  if (q.first) planButton('mid', 'Do this first', then(q.first));
  planButton('big', 'Close', then(null));
}
function planItem(id) {
  const b = $('button', 'pitem', '', () => newPut(id)),
    cost = costText(DEF[id].comp).replace(/copper bar/g, 'bar');
  b.append(icon(id), $('span', '', `<b>${DEF[id].name}</b><small>${cost}</small>`));
  return b;
}
function planZoom(d) {
  PLAN.z = clamp(PLAN.z + d, 1, 6);
  resize();
}

// ---- fingers. Everything here is in css pixels, like the pointer.
const toWorld = (X, Y) => {
  const p = G.players[0],
    k = devicePixelRatio || 1;
  return [p.cam.x + (X * k - p.rect.x) / PLAN.z, p.cam.y + (Y * k - p.rect.y) / PLAN.z];
};
const toScreen = (x, y) => {
  const p = G.players[0],
    k = devicePixelRatio || 1;
  return [((x - p.cam.x) * PLAN.z + p.rect.x) / k, ((y - p.cam.y) * PLAN.z + p.rect.y) / k];
};
const KNOB = 20; // how far the knobs stand off the corners, so that they do not lie on top of a flat tunnel
const knobs = (a) =>
  [
    ['x0', 'y0', -1, -1],
    ['x1', 'y0', 1, -1],
    ['x0', 'y1', -1, 1],
    ['x1', 'y1', 1, 1],
  ].map(([i, j, u, v]) => {
    const [X, Y] = toScreen(a[i], a[j]);
    return { i, j, X: X + u * KNOB, Y: Y + v * KNOB };
  });
function planPad(pad) {
  const F = new Map();
  let grip = null,
    moved = 0,
    pinch = 0;
  const spread = () => {
    const [a, b] = [...F.values()];
    return hypot(a.x - b.x, a.y - b.y);
  };
  pad.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    audioOn();
    try {
      pad.setPointerCapture(e.pointerId);
    } catch (_) {}
    F.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (F.size === 2) {
      grip = null;
      pinch = spread();
      moved = 99;
      return;
    }
    moved = 0;
    grip = gripAt(e.clientX, e.clientY);
  });
  pad.addEventListener('pointermove', (e) => {
    const f = F.get(e.pointerId);
    if (!f) return;
    const dx = e.clientX - f.x,
      dy = e.clientY - f.y;
    f.x = e.clientX;
    f.y = e.clientY;
    moved += abs(dx) + abs(dy);
    if (F.size > 1) {
      const d = spread();
      if (d > pinch * 1.35 || d < pinch / 1.35) {
        planZoom(d > pinch ? 1 : -1);
        pinch = d;
      }
      return pan(dx / F.size, dy / F.size);
    }
    if (moved < 7) return;
    if (!grip) return pan(dx, dy);
    pull(grip, ...toWorld(e.clientX, e.clientY));
  });
  const up = (e) => {
    if (!F.delete(e.pointerId) || F.size) return;
    if (e.type === 'pointerup' && moved < 7 && !PLAN.ghost) pickAt(...toWorld(e.clientX, e.clientY));
    if (grip) {
      settleGhost();
      keepInView();
    }
    grip = null;
  };
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) pad.addEventListener(t, up);
  pad.addEventListener('wheel', (e) => planZoom(e.deltaY < 0 ? 1 : -1), { passive: true });
}
function pan(dx, dy) {
  const k = (devicePixelRatio || 1) / PLAN.z;
  PLAN.x -= dx * k;
  PLAN.y -= dy * k;
  planCam();
}
function keepInView() {
  // the knobs must not end up beyond the edge of the screen, or under the buttons
  const a = PLAN.ghost,
    r = PLAN.el.getBoundingClientRect(),
    m = KNOB + 16;
  if (!a || a.id) return;
  const low = PLAN.bar.parentElement.getBoundingClientRect().top - r.top,
    size = () => {
      const [x0, y0] = toScreen(a.x0, a.y0),
        [x1, y1] = toScreen(a.x1, a.y1);
      return { x0: x0 - m, x1: x1 + m, y0: y0 - m, y1: y1 + m };
    };
  while (PLAN.z > 1 && size().x1 - size().x0 > r.width) planZoom(-1);
  const q = size(),
    dx = q.x0 < 0 ? -q.x0 : min(0, r.width - q.x1),
    dy = q.y0 < 0 ? -q.y0 : min(0, low - q.y1);
  if (dx || dy) pan(dx, dy);
}
function gripAt(X, Y) {
  // what a finger takes hold of: a knob, the ghost itself, or nothing
  const a = PLAN.ghost;
  if (!a) return null;
  const [x, y] = toWorld(X, Y);
  if (a.id) {
    const [u, v] = toScreen(a.x, a.y - DEF[a.id].h / 2);
    return hypot(u - X, v - Y) < 46 ? { dx: a.x - x, dy: a.y - y } : null;
  }
  const n = knobs(a)
    .map((q) => ({ ...q, d: hypot(q.X - X, q.Y - Y) }))
    .sort((q, r) => q.d - r.d)[0];
  if (n.d < 26) return { i: n.i, j: n.j, dx: a[n.i] - x, dy: a[n.j] - y };
  const m = 60 / PLAN.z;
  return x > a.x0 - m && x < a.x1 + m && y > a.y0 - m && y < a.y1 + m ? { all: 1, dx: a.x0 - x, dy: a.y0 - y } : null;
}
function pull(g, x, y) {
  const a = PLAN.ghost,
    X = x + g.dx,
    Y = y + g.dy;
  if (a.id) {
    a.x = clamp(round(X), 20, W - 20);
    a.y = clamp(round(Y), 20, H - 30);
    return settleGhost();
  }
  if (g.all) {
    const w = wide(a),
      h = tall(a);
    a.x0 = TEN(clamp(X, 10, W - w - 10));
    a.x1 = a.x0 + w;
    a.y0 = TEN(clamp(Y, 10, H - h - 30));
    a.y1 = a.y0 + h;
  } else stretch(a, g, TEN(X), TEN(Y));
  PLAN.way = null; // looked for again when the finger is off
  showPlan();
}
function stretch(a, g, X, Y) {
  const s = SPAN0[a.hall ? 'hall' : 'dig'];
  if (g.i === 'x0') a.x0 = clamp(X, a.x1 - s.w1, a.x1 - s.w0);
  else a.x1 = clamp(X, a.x0 + s.w0, a.x0 + s.w1);
  if (g.j === 'y0') a.y0 = clamp(Y, a.y1 - s.h1, a.y1 - s.h0);
  else a.y1 = clamp(Y, a.y0 + s.h0, a.y0 + s.h1);
}

// ---- drawing, on top of the finished picture and as sharp as the screen allows
function drawPlanner(p) {
  const k = devicePixelRatio || 1,
    z = PLAN.z,
    r = p.rect,
    X = (x) => r.x + (x - p.cam.x) * z,
    Y = (y) => r.y + (y - p.cam.y) * z,
    sel = pickedArea(),
    box = PLAN.pick && (O(PLAN.pick.o) || G.puts.find((q) => q.u === PLAN.pick.put));
  ctx.save();
  ctx.lineJoin = 'round';
  depthLines(r, X, Y, k);
  for (const a of digging()) shape(a, X, Y, k, '#ffdf4a', 0.1, [6 * k, 4 * k]);
  if (sel) shape(sel, X, Y, k, '#ffffff', 0.12);
  if (box) frameOf(box, X, Y, k, '#ffffff');
  if (PLAN.ghost) drawGhost(PLAN.ghost, X, Y, k);
  ctx.restore();
}
function depthLines(r, X, Y, k) {
  ctx.font = `700 ${11 * k}px "Trebuchet MS", Verdana, sans-serif`;
  ctx.textAlign = 'left';
  for (let m = 10; G.S.level + m * 10 < H; m += 10) {
    const y = round(Y(G.S.level + m * 10));
    ctx.fillStyle = '#fff6c826';
    ctx.fillRect(X(0), y, X(W) - X(0), max(1, k * 0.6));
    ctx.fillStyle = '#fff6c890';
    ctx.fillText(m + ' m', max(X(0), r.x) + 5 * k, y - 3 * k);
  }
}
function trace(a, X, Y) {
  ctx.beginPath();
  if (!a.hall) return ctx.rect(X(a.x0), Y(a.y0), X(a.x1) - X(a.x0), Y(a.y1) - Y(a.y0));
  ctx.moveTo(X(a.x0), Y(a.y1));
  for (let x = a.x0; x < a.x1; x += 2) ctx.lineTo(X(x), Y(roofAt(a, x)));
  ctx.lineTo(X(a.x1), Y(a.y1));
  ctx.closePath();
}
function shape(a, X, Y, k, col, fill, dash = []) {
  trace(a, X, Y);
  ctx.globalAlpha = fill;
  ctx.fillStyle = col;
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.setLineDash(dash);
  ctx.lineWidth = 2 * k;
  ctx.strokeStyle = col;
  ctx.stroke();
  ctx.setLineDash([]);
}
function frameOf(o, X, Y, k, col) {
  const d = DEF[o.id],
    x = X(o.x - d.w / 2 - 2),
    y = Y(o.y - d.h - 2);
  ctx.strokeStyle = col;
  ctx.lineWidth = 2 * k;
  ctx.strokeRect(x, y, X(o.x + d.w / 2 + 2) - x, Y(o.y + 2) - y);
}
function drawGhost(a, X, Y, k) {
  const bad = ghostProblem(),
    col = bad ? '#ff6a4a' : '#8dff7a';
  if (a.id) {
    const s = SPR[a.id];
    ctx.imageSmoothingEnabled = false;
    ctx.globalAlpha = 0.85;
    ctx.drawImage(s.c, X(a.x - s.ox), Y(a.y - s.oy), s.w * PLAN.z, s.h * PLAN.z);
    ctx.globalAlpha = 1;
    return frameOf(a, X, Y, k, col);
  }
  if (PLAN.way) shape(PLAN.way, X, Y, k, '#8dd8ff', 0.22, [5 * k, 4 * k]);
  shape(a, X, Y, k, col, 0.26);
  if (a.hall && !bad) {
    ctx.fillStyle = '#e8b07a';
    for (const x of ribsOf(a)) ctx.fillRect(X(x), Y(roofAt(a, x)), 3 * PLAN.z, (a.y1 - roofAt(a, x)) * PLAN.z);
  }
  for (const q of knobs(a)) drawKnob(X(a[q.i]), Y(a[q.j]), q.X * k, q.Y * k, k, col);
}
function drawKnob(x, y, u, v, k, col) {
  const disc = (r, c) => {
    ctx.beginPath();
    ctx.arc(u, v, r * k, 0, TAU);
    ctx.fillStyle = c;
    ctx.fill();
  };
  for (const [w, c] of [
    [4, '#120c10'],
    [2, col],
  ]) {
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(u, v);
    ctx.lineWidth = w * k;
    ctx.strokeStyle = c;
    ctx.stroke();
  }
  disc(10, '#120c10');
  disc(7, col);
}
