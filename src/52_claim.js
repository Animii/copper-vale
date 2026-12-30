// ------------------------------------------------------------ building a mine
// The blasting box and the ore chute belong to every Plus game. Layers, falling
// roofs, rails, the ore train, orders and the growing town belong to Deep Claim.
const deepMode = () => !!(G && G.S.layers && !G.S.colony);
const layerAt = (y) => {
  const L = G.S.layers;
  let k = 0;
  while (k + 1 < L.length && y >= L[k + 1].y) k++;
  return k;
};
const metres = (y) => max(0, round((y - G.S.level) / 10));
let gear = [],
  slides = [];
const sortGear = () => {
  gear = objs.filter((o) => !o.gone && D(o).kind === 'gear');
  slides = gear.filter((o) => o.id === 'SLIDE');
};
function setGear(id, x, y, o) {
  const q = spawn(id, x, y, o);
  sortGear();
  return q;
}

// ---- the blasting box: every charge drilled in near it is wired up and waits
const boxFor = (c) => {
  let b = null,
    d0 = 360;
  for (const o of gear)
    if (o.id === 'BOX' && !o.gone && abs(o.y - c.y) < 70) {
      const d = hypot(o.x - c.x, o.y - c.y);
      if (d < d0) {
        d0 = d;
        b = o;
      }
    }
  return b;
};
const wired = (b) => objs.filter((o) => o.wire === b.u && !o.gone && !o.cont && !o.fuse);
const boxNear = (c) => gear.find((o) => o.id === 'BOX' && !o.gone && abs(o.x - c.x) < 12 && abs(o.y - c.y) < 9);
function fireBox(b, c) {
  const L = wired(b).sort((p, q) => hypot(p.x - b.x, p.y - b.y) - hypot(q.x - b.x, q.y - b.y)),
    n = L.length;
  if (!n) return;
  L.forEach((o, i) => {
    o.fuse = 46 + i * 7;
    o.big = min(8, (n - 1) * 2);
    o.team = c.team;
    o.by = c.u;
  });
  G.wave = { n, got: 0, x: L.reduce((s, o) => s + o.x, 0) / n, y: L.reduce((s, o) => s + o.y, 0) / n, end: tick + 46 + n * 7 + 24 };
  b.down = tick;
  snd('fuse', b.x, b.y);
  snd('bell', b.x, b.y);
  sayC(c, 'Fire in the hole!');
}
function waveOver() {
  const w = G.wave;
  if (!w || tick < w.end) return;
  G.wave = null;
  if (w.n < 2) return;
  parts.push({
    k: 4,
    x: w.x,
    y: w.y - 22,
    vx: 0,
    vy: -0.25,
    t: w.n + ' charges: ' + w.got + ' pieces',
    c: '#ffe14a',
    l: 110,
    m: 110,
    z: 1.7,
  });
  snd('crumble', w.x, w.y, 1.4);
  G.stats.wave = max(G.stats.wave || 0, w.n);
  for (let k = 0; k < 14 + w.n * 4; k++) smoke(w.x + rr(-60, 60), w.y + rr(-24, 14), 2 + ri(4), 0, rr(-0.9, 0.9), 0.2);
}

// ---- a cage that cannot get any lower lets a rope down into the pit under it. It bends over edges to reach the miner.
const ROPE_MAX = 130,
  ROPE_LEN = 270,
  ROPE_SIDE = 110,
  ropeFor = (c) => plats.find((k) => k.tail && ropeReach(c, k));
function ropeAt(t, x, y) {
  // nearest spot on the rope: where it is and how far down the rope
  let b = null,
    bd0 = 1e9,
    s = 0;
  const p = t.p;
  if (p.length < 2) return { x: p[0][0], y: p[0][1], d: hypot(x - p[0][0], y - p[0][1]), s: 0 };
  for (let i = 1; i < p.length; i++) {
    const [ax, ay] = p[i - 1],
      ux = p[i][0] - ax,
      uy = p[i][1] - ay,
      l = hypot(ux, uy) || 1,
      m = clamp(((x - ax) * ux + (y - ay) * uy) / (l * l), 0, 1),
      qx = ax + ux * m,
      qy = ay + uy * m,
      d = hypot(x - qx, y - qy);
    if (d < bd0 - 0.01) {
      bd0 = d;
      b = { x: qx, y: qy, d, s: s + l * m };
    }
    s += l;
  }
  return b;
}
function ropePos(t, s) {
  const p = t.p;
  for (let i = 1; i < p.length; i++) {
    const l = hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
    if (s <= l || i === p.length - 1) {
      const m = clamp(s / (l || 1), 0, 1);
      return [p[i - 1][0] + (p[i][0] - p[i - 1][0]) * m, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * m];
    }
    s -= l;
  }
  return p[0];
}
const ropeLen = (p) => {
  let l = 0;
  for (let i = 1; i < p.length; i++) l += hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
  return l;
};
function wayFree(x0, y0, x1, y1, f) {
  const n = ceil(max(abs(x1 - x0), abs(y1 - y0)) / 2);
  for (let i = 1; i <= n; i++) if (!f(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n)) return false;
  return true;
}
const airy = (x, y) => !solid(x, y);
function ropeReach(c, k) {
  // right at it, or a little further off with nothing in between
  if (c.y <= k.y + 7) return false;
  const q = ropeAt(k.tail, c.x, c.y),
    dx = abs(q.x - c.x),
    dy = abs(q.y - c.y);
  return (dx < 13 && dy < 15) || (dx < 27 && dy < 41 && wayFree(c.x, c.y - 14, q.x, min(q.y - 10, max(c.y - 14, q.y - 16)), airy));
}
const armFree = (k, d) => {
  for (let q = 15; q <= abs(d); q += 2) if (solid(k.x + sign(d) * q, k.y - 2)) return false;
  return abs(d) < 15 || !solid(k.x + d, k.y - 2);
};
function ropePath(k, c) {
  // the shortest way a miner fits through, from the cage to him
  const y0 = floor(k.y) + 21,
    R = ceil(ROPE_SIDE / 3),
    w = R * 2 + 1,
    h = ceil(ROPE_LEN / 3),
    from = new Int32Array(w * h).fill(-2),
    Q = [];
  const X = (i) => floor(k.x) + ((i % w) - R) * 3,
    Y = (i) => y0 + floor(i / w) * 3;
  for (let d = 0; d < 34; d += 3)
    for (const s of d ? [d, -d] : [0]) {
      if (!armFree(k, s) || !bodyFree(k.x + s, y0)) continue;
      let open = true;
      for (let q = 1; q < 21 && open; q += 2) open = !solid(k.x + s, floor(k.y) + q);
      if (open) {
        const i = R + s / 3;
        from[i] = -1;
        Q.push(i);
      }
    }
  let end = -1;
  for (let n = 0; n < Q.length && end < 0; n++) {
    const i = Q[n],
      x = X(i),
      y = Y(i);
    if (abs(x - c.x) < 12 && y > c.y - 16 && y < c.y + 6 && wayFree(c.x, c.y - 12, x, y - 12, airy)) {
      end = i;
      break;
    }
    const cx = i % w,
      cy = floor(i / w);
    for (const [a, b] of [
      [0, 1],
      [1, 1],
      [-1, 1],
      [1, 0],
      [-1, 0],
      [1, -1],
      [-1, -1],
      [0, -1],
    ]) {
      const u = cx + a,
        v = cy + b,
        j = u + v * w;
      if (u < 0 || v < 0 || u >= w || v >= h || from[j] !== -2) continue;
      if (!bodyFree(X(j), Y(j))) {
        from[j] = -3;
        continue;
      }
      from[j] = i;
      Q.push(j);
    }
  }
  if (end < 0) return null;
  const L = [];
  for (let i = end; i >= 0; i = from[i]) L.unshift([X(i), Y(i)]);
  const p = [L[0]];
  for (let i = 0; i < L.length - 1;) {
    let j = L.length - 1;
    while (j > i + 1 && !wayFree(L[i][0], L[i][1], L[j][0], L[j][1], bodyFree)) j--;
    p.push(L[j]);
    i = j;
  } // pulled tight
  let up = 0;
  for (let i = 1; i < p.length; i++) up += max(0, p[i - 1][1] - p[i][1]);
  return up > 24 || ropeLen(p) > ROPE_LEN ? null : p;
}
const ropeLow = (k) => {
  let y = floor(k.y);
  const e = cableEnd();
  while (y < e && !solid(k.x, y + 1)) y++;
  return y;
}; // as far down as the cage gets
const ropeCall = (c) =>
  G.plus
    ? plats.find((k) => {
        const e = O(k.of),
          dx = abs(k.x - c.x);
        if (!e || k.goal || dx >= ROPE_SIDE || c.y < k.y + 22 || c.y < e.y + 60) return false;
        const y = ropeLow(k);
        return y - k.y > 6 && c.y > y + 15 && c.y < y + ROPE_LEN;
      })
    : null;
function hangRope(k) {
  const y0 = floor(k.y),
    e = O(k.of),
    old = k.tail;
  if (old && objs.some((c) => c.act === 'winch' && c.winch === k.u)) {
    k.hold = tick + 70;
    return;
  }
  k.tail = 0;
  if (!G.plus || !e || k.y < e.y + 40 || k.goal) return;
  let end = cableEnd() - k.y < 2;
  for (let x = -15; x < 16 && !end; x++)
    for (let q = 1; q < 7; q += 2) if (solid(k.x + x, y0 + q) || solid(k.x + x, y0 + q + 1)) end = true;
  if (!end) return;
  const pl = G.players
      .map((p) => O(p.cur))
      .find((c) => c && !c.inside && abs(c.x - k.x) < ROPE_SIDE && c.y > k.y + 15 && c.y < k.y + ROPE_LEN + 20),
    keep = () => {
      k.hold = max(k.hold || 0, tick + 40);
    }; // it waits for the player down there
  if (old && old.p && pl && old.p.length > 2) {
    k.tail = old;
    let ok = ropeReach(pl, k);
    for (let i = 1; i < old.p.length && ok; i++) ok = wayFree(old.p[i - 1][0], old.p[i - 1][1], old.p[i][0], old.p[i][1], bodyFree);
    if (ok) return keep();
    k.tail = 0;
  }
  let best = 0;
  for (const d of [0, 6, -6, 11, -11, 14, -14, 18, -18, 21, -21, 24, -24, 28, -28, 32, -32]) {
    const x = floor(k.x + d);
    if (!armFree(k, d)) continue;
    let y = y0 + 1;
    while (y < y0 + ROPE_MAX && y < H - 2 && !solid(x, y)) y++;
    if (y - y0 < 8) continue;
    let ok = true;
    for (let q = y; q > y0 + 21 && ok; q -= 5) if (!bodyFree(x, q)) ok = false;
    if (ok && y > best + 3 + max(0, abs(d) - 24)) {
      best = y;
      k.tail = {
        x,
        y,
        p:
          y > y0 + 21
            ? [
                [x, y0 + 21],
                [x, y],
              ]
            : [[x, y]],
      };
    }
  }
  if (!pl) return;
  if (k.tail && ropeReach(pl, k)) return keep();
  const p = ropePath(k, pl);
  if (p) {
    const q = p[p.length - 1];
    k.tail = { x: q[0], y: q[1], p };
    keep();
  }
}
function climbRope(c) {
  const k = ropeFor(c);
  if (!k) return;
  c.vx = c.vy = 0;
  c.tgt = 0;
  c.winch = k.u;
  c.snag = 0;
  setAct(c, 'winch');
  snd('lever', c.x, c.y);
}
function stepWinch(c) {
  const k = O(c.winch),
    t = k && k.tail,
    off = (a) => {
      c.winch = 0;
      setAct(c, a);
    };
  if (!t || k.goal || abs(k.vy) > 0.05 || c.in.jumpP) return off('jump');
  k.hold = tick + 70;
  c.ph += 0.2;
  const q = ropeAt(t, c.x, c.y),
    len = ropeLen(t.p);
  let to,
    v = 1.6;
  if (q.d > 2.5) to = [q.x, q.y];
  else if (c.in.y > 0) {
    if (q.s > len - 0.6) {
      if (gnd(floor(c.x), floor(c.y))) return c.at > 4 ? off('walk') : 0;
      if (!bodyFree(c.x, c.y + 1.2)) return off('jump');
      c.y += 1.2;
      return;
    }
    to = ropePos(t, q.s + 1.2);
  } else {
    if (q.s < 0.6) {
      c.x = clamp(c.x, k.x - 9, k.x + 9);
      c.y = floor(k.y);
      return off('walk');
    }
    to = ropePos(t, q.s - 1.15);
    v = 1.3;
  }
  const dx = to[0] - c.x,
    dy = to[1] - c.y,
    d = hypot(dx, dy) || 1,
    m = min(1, v / d),
    x = c.x + dx * m,
    y = c.y + dy * m;
  if (abs(dx) > 0.3) c.dir = sign(dx);
  if (c.at < 60 || bodyFree(x, y) || bodyFree(x + 1, y) || bodyFree(x - 1, y)) {
    c.x = x;
    c.y = y;
    c.snag = 0;
  } else if (++c.snag > 30) off('jump');
}
function drawRope(g, o) {
  const t = o.tail,
    top = round(o.dy) + 3,
    L = [],
    p = t.p,
    x0 = p[0][0],
    e = x0 - round(o.dx);
  if (t.y - 3 - top < 4 && p.length < 3) return;
  if (abs(e) > 14) {
    g.fillStyle = '#4a3418';
    g.fillRect(min(x0, round(o.dx) + sign(e) * 14) - 1, top - 2, abs(e) - 11, 3);
    g.fillStyle = '#d2a860';
    g.fillRect(min(x0, round(o.dx) + sign(e) * 14), top - 1, abs(e) - 13, 1);
  }
  const P = [[x0, top], ...p.map(([x, y], i) => [x, i === p.length - 1 ? y - 3 : y - 8])];
  for (let i = 1; i < P.length; i++) {
    const [ax, ay] = P[i - 1],
      n = max(1, ceil(max(abs(P[i][0] - ax), abs(P[i][1] - ay))));
    for (let q = 0; q < n; q++) L.push([round(ax + ((P[i][0] - ax) * q) / n), round(ay + ((P[i][1] - ay) * q) / n)]);
  }
  g.fillStyle = '#4a3418';
  for (const [x, y] of L) g.fillRect(x - 1, y - (p.length > 2 ? 1 : 0), 3, p.length > 2 ? 3 : 1);
  g.fillStyle = '#d2a860';
  for (const [x, y] of L) g.fillRect(x, y, 1, 1);
  for (let q = 6; q < L.length; q += 9) {
    const [x, y] = L[q];
    g.fillStyle = '#4a3418';
    g.fillRect(x - 2, y - 1, 5, 4);
    g.fillStyle = '#e8c480';
    g.fillRect(x - 1, y, 3, 2);
  }
}

// ---- pit props and roofs. Only rooms that were blasted open come down, and never without a warning.
const ROOM_H = 34,
  ROOM_W = 66,
  POST_MAX = 120;
function openAt(x, y) {
  // first open row under the roof and first solid row of the floor
  x = floor(x);
  y = floor(y);
  if (x < 2 || x > W - 3 || solid(x, y)) return null;
  let a = y,
    b = y;
  while (a > y - POST_MAX && !solid(x, a - 1)) a--;
  while (b < y + POST_MAX && !solid(x, b)) b++;
  return solid(x, a - 1) && solid(x, b) ? [a, b] : null;
}
function roofSpan(x, y) {
  // how far the roof over x, y reaches without anything under it
  const c = openAt(x, y);
  if (!c || c[1] - c[0] < ROOM_H) return null;
  const E = [0, 0];
  for (const s of [-1, 1]) {
    let [a, b] = c,
      d = 2;
    for (; d < 150; d += 2) {
      const X = x + s * d,
        q = openAt(X, (a + b) / 2);
      if (
        !q ||
        q[1] - q[0] < 28 ||
        q[0] - a > 9 ||
        gear.some((o) => o.id === 'POST' && !o.gone && abs(o.x - X) < 2 && o.top < b && o.y > a)
      )
        break;
      [a, b] = q;
    }
    E[s < 0 ? 0 : 1] = d;
  }
  return { x0: x - E[0], x1: x + E[1], w: E[0] + E[1], y: (c[0] + c[1]) / 2 };
}
function roomBlasted(x, y) {
  if (!deepMode() || y < G.S.roofs) return;
  const r = G.roofs.find((q) => hypot(q.x - x, q.y - y) < 50);
  if (r) {
    r.x = x;
    r.y = y;
    r.at = max(r.at, tick + 900);
  } else if (G.roofs.length < 40) G.roofs.push({ x, y, at: tick + 1250 });
}
const worst = (r) => {
  let s = null;
  for (const d of [0, -40, 40]) {
    const q = roofSpan(r.x + d, r.y);
    if (q && (!s || q.w > s.w)) s = q;
  }
  return s;
};
function stepRoofs() {
  if (tick % 8 || !G.roofs.length) return;
  for (const r of G.roofs) {
    const s = worst(r);
    r.w = s ? s.w : 0;
    if (s) {
      r.m = (s.x0 + s.x1) / 2;
      r.my = s.y;
    }
    if (r.w < ROOM_W) {
      if (r.warn && s) note(r.m, r.my, 'The roof holds', '#9ff0b0');
      if (r.warn || tick > r.at - 1100) r.done = 1;
      continue;
    }
    if (tick > r.at) {
      dropRoof(s);
      r.done = 1;
      continue;
    }
    if (tick < r.at - 620) continue;
    if (!r.warn) {
      r.warn = 1;
      for (const c of objs)
        if (c.id === 'CREW' && G.isPlayer(c) && hypot(c.x - r.m, c.y - r.my) < 260) {
          sayC(c, 'The roof is cracking!');
          G.stats.cracks = (G.stats.cracks || 0) + 1;
        }
    }
    const x = rr(s.x0 + 6, s.x1 - 6),
      q = openAt(x, s.y);
    if (q)
      for (let k = 0; k < 3; k++)
        dust(
          x + rr(-3, 3),
          q[0] + 1,
          TEX[matAt(x, q[0] - 1)] ? TEX[matAt(x, q[0] - 1)][(floor(x) & 127) | ((q[0] & 127) << 7)] : abgr(0x8d6a43),
          rr(-0.2, 0.2),
          0.4,
        );
    if (tick % 96 === 0) {
      snd('creak', r.m, r.my);
      shake(r.m, r.my, 1.4);
    }
  }
  G.roofs = G.roofs.filter((r) => !r.done);
}
function dropRoof(s) {
  const mid = (s.x0 + s.x1) / 2,
    hw = min(38, s.w * 0.38),
    L = [];
  for (let X = ceil(mid - hw); X <= mid + hw; X++) {
    const q = openAt(X, s.y);
    if (!q) continue;
    const th = 5 + 13 * (1 - ((X - mid) / hw) ** 2) + noise(X / 6, s.y, 1 << 20, 8) * 4;
    for (let k = 1; k <= th; k++) {
      const y = q[0] - k,
        i = X + y * W;
      if (y < 3 || !SOLID[mat[i]] || mat[i] === GRANITE) break;
      L.push(i);
    }
  }
  if (L.length > 40) dropChunk(L);
}
function propSpot(c) {
  for (const d of [c.dir * 8, c.dir * 12, c.dir * 4]) {
    const x = floor(c.x + d),
      q = openAt(x, c.y - 8);
    if (q && q[1] - q[0] >= 20 && abs(q[1] - c.y) < 12 && !gear.some((o) => o.id === 'POST' && abs(o.x - x) < 9 && abs(o.y - q[1]) < 12))
      return { x, a: q[0], b: q[1] };
  }
  return null;
}

// ---- ore chutes: whatever lies near the mouth slides down
const CHUTES = [0.45, 0.6, 0.8, 1, 1.3, 1.6];
function chutePlan(c, tilt) {
  const have = max(1, invCount(c, 'CHUTE')),
    T = CHUTES.map((a) => spanTry(c, a, have)).filter((q) => q.lay > 3);
  let q;
  if (tilt === null) q = T.filter((t) => t.end === 'land').sort((a, b) => a.need - b.need || a.dy - b.dy)[0] || T[2] || T[0];
  else q = T[clamp(round(((tilt + 1) / 2) * (T.length - 1)), 0, max(0, T.length - 1))];
  if (!q) return { P: [], lay: 0, end: 'air', need: 1, dy: 1 };
  let n = q.P.length;
  const room = (p) => {
    for (let k = 1; k < 24; k++) if (gnd(p[0] + c.dir * 3, p[1] + k)) return false;
    return true;
  };
  while (n > 14 && !room(q.P[n - 1])) n--; // the end stays high enough for a lorry
  return { ...q, P: n > 14 ? q.P.slice(0, n) : q.P, low: n <= 14 };
}
function layChute(c, q) {
  for (let k = 0; k < q.need; k++) invUse(c, 'CHUTE');
  const a = q.P[0],
    b = q.P[q.P.length - 1];
  setGear('SLIDE', a[0], a[1], { x2: b[0], y2: b[1] });
  snd('hammer', c.x, c.y);
  setAct(c, 'kneel');
}
function onSlide(o) {
  for (const s of slides) {
    const u = (o.x - s.x) / (s.x2 - s.x || 1);
    if (u < 0 || u > 1 || s.gone) continue;
    const y = lerp(s.y, s.y2, u);
    if (o.y > y - 6 && o.y < y + 7 && o.vy > -0.6) return s;
  }
  return null;
}
function slideDown(o, s) {
  const d = sign(s.x2 - s.x) || 1,
    k = (s.y2 - s.y) / abs(s.x2 - s.x || 1),
    v = 2.3 / hypot(1, k);
  o.rest = false;
  o.wet = 0;
  o.x += d * v;
  o.y = lerp(s.y, s.y2, clamp((o.x - s.x) / (s.x2 - s.x || 1), 0, 1));
  o.vx = d * v * 0.45;
  o.vy = k * v * 0.4;
  if ((tick + o.u) % 11 === 0) snd('knock', o.x, o.y, 0.25);
}
function stepGear(o) {
  if (o.id === 'BOX') {
    for (let k = 0; k < 4 && !gnd(floor(o.x), floor(o.y)); k++) o.y++;
    if (o.y > H + 20) kill(o);
    return;
  }
  if (o.id === 'POST') {
    if ((tick + o.u) % 6) return;
    const x = floor(o.x),
      q = openAt(x, (o.top + o.y) / 2);
    if (!q || q[1] - q[0] > POST_MAX || abs(q[0] - o.top) > 9 || abs(q[1] - o.y) > 9) {
      kill(o);
      sortGear();
      snd('wood', o.x, o.y);
      spawn('PROP', o.x, (q ? q[1] : o.y) - 6, { vx: rr(-0.8, 0.8), vy: -1 });
      return;
    }
    o.top = q[0];
    o.y = q[1];
    return;
  }
  if (tick % 3) return;
  const d = sign(o.x2 - o.x) || 1; // the mouth of a chute
  for (const i of objs) {
    if (i.gone || i.cont || i.stuck || i.fuse || i.wire || i.vy < -0.1 || !RAWS.includes(i.id)) continue;
    const q = (o.x - i.x) * d;
    if (q > -3 && q < 52 && abs(i.y - o.y) < 12) {
      i.rest = false;
      i.vx = d * 1.3;
      i.vy = -0.7;
    }
  }
}
function blastGear(x, y, level) {
  for (const o of gear) {
    if (o.gone) continue;
    if (o.id === 'POST') {
      if (abs(o.x - x) < level * 0.85 && y > o.top - level * 0.5 && y < o.y + level * 0.5) {
        kill(o);
        spawn('WOOD', o.x, o.y - 8, { vx: rr(-2, 2), vy: -2, fresh: 20 });
      }
    } else if (o.id === 'BOX') {
      if (hypot(o.x - x, o.y - 6 - y) < level) {
        kill(o);
        spawn('PLUNGER', o.x, o.y - 6, { vx: sign(o.x - x) * 2, vy: -2.4, fresh: 20 });
      }
    } else
      for (let k = 0; k <= 8; k++)
        if (hypot(lerp(o.x, o.x2, k / 8) - x, lerp(o.y, o.y2, k / 8) - y) < level * 0.8) {
          kill(o);
          spawn('WOOD', lerp(o.x, o.x2, k / 8), lerp(o.y, o.y2, k / 8) - 4, { vy: -2, fresh: 20 });
          break;
        }
  }
  sortGear();
}

// ---- rails: one tie every six pixels, following the ground
const TIE = 6,
  PER_RAIL = 12;
let tieIx = null,
  tieFor = null;
const ties = () => {
  if (!tieIx || tieFor !== G) {
    tieIx = new Map();
    tieFor = G;
    for (const t of G.rails) {
      const k = round(t[0] / TIE);
      if (!tieIx.has(k)) tieIx.set(k, []);
      tieIx.get(k).push(t);
    }
  }
  return tieIx;
};
const tieAt = (k, y, r = 8) => {
  let b = null;
  for (const t of ties().get(k) || []) if (abs(t[1] - y) <= r && (!b || abs(t[1] - y) < abs(b[1] - y))) b = t;
  return b;
};
const shaftAt = (x, y, r = 18) =>
  plats.find((k) => {
    const e = O(k.of);
    return e && !k.gone && abs(x - k.x) < r && y >= e.y - 5;
  });
function railPlan(c) {
  // from here on, over track that is already there
  const have = max(1, invCount(c, 'RAIL')) * PER_RAIL,
    d = c.dir,
    L = [];
  let k = round(c.x / TIE),
    y = floor(c.y),
    end = '';
  for (let i = 0; i < 500 && !end; i++, k += d) {
    const x = k * TIE,
      t = tieAt(k, y);
    if (L.length > 2 && objs.some((h) => D(h).base && h.con >= 100 && abs(h.x - x) < TIE && abs(h.y - y) < 20)) {
      end = 'hut';
      break;
    }
    if (t) {
      y = t[1];
      continue;
    }
    if (shaftAt(x, y)) {
      end = 'lift';
      break;
    }
    const f = footing(x, y, 7);
    if (f === null) {
      end = solid(x, y - 8) ? 'wall' : 'edge';
      break;
    }
    if ([5, 10, 15].some((q) => solid(x, f - q))) {
      end = 'wall';
      break;
    }
    if (L.length >= have) {
      end = 'more';
      break;
    }
    L.push([x, f]);
    y = f;
  }
  return { L, need: ceil(L.length / PER_RAIL), end };
}
function layRails(c, q) {
  for (let k = 0; k < q.need; k++) invUse(c, 'RAIL');
  G.rails.push(...q.L);
  tieIx = null;
  snd('clank', c.x, c.y);
  snd('hammer', c.x, c.y);
  setAct(c, 'kneel');
}
function stepRails() {
  const R = G.rails;
  if (!R.length) return;
  let bad = 0;
  for (let i = tick % 24; i < R.length; i += 24) {
    const t = R[i],
      [x, y] = t;
    if (solid(x, y) || solid(x - 2, y) || solid(x + 2, y)) {
      if (solid(x, y - 4) && solid(x, y - 10)) {
        t.off = 1;
        bad = 1;
      }
      continue;
    }
    const f = footing(x, y, 6);
    if (f !== null) t[1] = f;
    else {
      t.off = 1;
      bad = 1;
      dust(x, y, abgr(0x8a5a30));
    }
  }
  if (bad) {
    G.rails = R.filter((t) => !t.off);
    tieIx = null;
  }
}
function track(x, y, d) {
  // follow the rails: how long, and do they reach a lift or a hut?
  let k = round(x / TIE),
    miss = 0,
    n = 0,
    px = x,
    py = y,
    dock = 0,
    dockY = 0;
  for (let i = 0; i < 700; i++, k += d) {
    const t = tieAt(k, py, 9);
    if (t) {
      [px, py] = t;
      miss = 0;
      n++;
      if (!dock && dockAt({ x: px, y: py }, 0)) {
        dock = px;
        dockY = py;
      }
      continue;
    }
    const s = shaftAt(k * TIE, py);
    if (s) return { n, x: px, y: py, k: s, dock, dockY };
    if (++miss > 3) break;
  }
  return { n, x: px, y: py, k: null, dock, dockY };
}

// ---- the ore train
const lowTrack = (k) =>
  liftStops(k)
    .filter((s) => s[1] > O(k.of).y + 40 && track(k.x + sign(s[0] - k.x) * 24, s[1], sign(s[0] - k.x)).n > 1)
    .sort((a, b) => b[1] - a[1])[0]; // the deepest floor with rails
const HAULS = () => RAWS.filter((k) => k !== 'ROCK');
function trainPlan(v) {
  // where is home from here? A text says what is missing.
  const x = v.x,
    y = floor(v.y),
    L = track(x, y, -1),
    R = track(x, y, 1);
  if (L.n + R.n < 2) return 'It needs rails under its wheels';
  const here = dockAt(v, 0);
  const dep = here ? D(here).dock : [L, R].some((q) => q.dock && D(dockAt({ x: q.dock, y: q.dockY }, 0)).dock);
  if (dep) return { k: 0, home: here ? (abs(L.x - x) > abs(R.x - x) ? 1 : -1) : L.dock ? -1 : 1, go: 'out' }; // back and forth to the depot
  if (here || L.dock || R.dock) {
    const d = here && !L.dock && !R.dock ? 0 : L.dock ? -1 : 1,
      k = L.k || R.k;
    if (k) {
      const s = lowTrack(k);
      if (s) return { k: k.u, top: here && abs(k.x - x) < 24 ? 0 : -sign(k.x - x), away: sign(s[0] - k.x), low: s[1], go: 'out' };
    }
    return { k: 0, home: here ? (abs(L.x - x) > abs(R.x - x) ? 1 : -1) : d, go: 'out' };
  }
  const s = L.k ? -1 : R.k ? 1 : 0,
    k = L.k || R.k;
  if (!s) return 'The rails must lead to the lift or to the hut';
  const e = O(k.of);
  if (!ready(e)) return 'The lift is not finished';
  if (dockAt({ x: k.x, y: e.y }, 0)) return { k: k.u, top: 0, away: -s, low: y, go: 'out' };
  const t = [-1, 1].find((q) => track(k.x + q * 24, e.y, q).dock);
  return t ? { k: k.u, top: t, away: -s, low: y, go: 'out' } : 'Up there: lay rails from the lift to the hut';
}
function startTrain(v, c) {
  const r = trainPlan(v);
  if (typeof r === 'string') {
    sayC(c, r);
    snd('nope', c.x, c.y);
    return;
  }
  v.run = { ...r, px: v.x, py: v.y, pT: tick, wait: 20, trips: 0 };
  v.trip = 0;
  v.team = c.team;
  c.tgt = 0;
  setAct(c, 'walk');
  snd('bell', v.x, v.y);
  snd('steam', v.x, v.y);
  sayC(c, 'Off you go!');
  G.stats.trains = (G.stats.trains || 0) + 1;
}
function haltTrain(v, t) {
  v.run = 0;
  if (t) {
    note(v.x, v.y - 26, t, '#ffd0a0');
    say(v.team || 0, 'Ore train: ' + t);
  }
}
const onTrack = (o) => {
  const t = tieAt(round(o.x / TIE), o.y, 12);
  return !!t;
};
function stepTrain(v) {
  const r = v.run;
  if (!r) return;
  if (objs.some((c) => c.tgt === v.u && c.act === 'push')) {
    v.run = 0;
    return;
  }
  const cap = D(v).cap,
    H1 = HAULS();
  let n = bagN(v.bag);
  if (n < cap)
    for (const o of objs) {
      if (
        o.gone ||
        o.cont ||
        o.stuck ||
        o.fuse ||
        o.fire ||
        o.wire ||
        abs(o.x - v.x) > 20 ||
        o.y < v.y - 20 ||
        o.y > v.y + 7 ||
        !H1.includes(o.id)
      )
        continue;
      put(v.bag, o.id);
      kill(o);
      snd('stow', v.x, v.y, 0.5);
      if (++n >= cap) break;
    }
  if (n >= cap && r.go === 'out' && !(r.k && v.y < O(O(r.k)?.of)?.y + 40)) r.go = 'home';
  const k = r.k ? O(r.k) : null,
    e = k && O(k.of),
    team = v.team || 0;
  if (r.k && (!e || !ready(e))) return haltTrain(v, 'the lift is gone');
  if (hypot(v.x - r.px, v.y - r.py) > 4 || r.go === 'idle' || r.wait > 0) {
    r.px = v.x;
    r.py = v.y;
    r.pT = tick;
  } else if (tick - r.pT > 1500) return haltTrain(v, 'stuck, the way is blocked');
  const hold = () => {
    v.grab = 1;
    v.vx *= 0.5;
    if (abs(v.vx) < 0.05) v.vx = 0;
  };
  if (r.wait > 0) {
    r.wait--;
    return hold();
  }
  const up = !k || v.y < e.y + 40,
    gap = k ? abs(v.x - k.x) : 1e9,
    still = k && !k.goal && abs(k.vy) < 0.05,
    on = k && gap < 4 && abs(k.y - v.y) <= 4;
  const go = (d, top = 2.4) => {
    const X = v.x + d * 9,
      ahead = [0, 1, 2, 3].some((q) => tieAt(round(X / TIE) + q * d, v.y, 10 + q)) || (k && abs(X - k.x) < 26 && abs(k.y - v.y) <= 5);
    if (!ahead) {
      hold();
      return false;
    }
    v.dir = d;
    v.grab = 1;
    v.vx = clamp(v.vx + d * 0.13, -top, top);
    if (tick % 22 === 0) snd('steam', v.x, v.y, 0.6);
    if (tick % 7 === 0) smoke(v.x + d * 10, v.y - 20, 1 + ri(2));
    return true;
  };
  const dock = up && dockAt(v, team);
  if (r.go === 'home' && dock) {
    const m = unloadAll(v, dock, H1);
    if (m) {
      note(v.x, v.y - 26, m + (D(dock).base ? ' pieces home' : ' pieces'), '#ffe9a0');
      if (D(dock).base) G.stats.hauled = (G.stats.hauled || 0) + m;
      r.trips++;
    }
    r.go = 'out';
    r.wait = 36;
    return;
  }
  if (!k) {
    // rails all the way
    if (r.go === 'home') {
      if (!go(r.home)) haltTrain(v, 'the rails home are broken');
      return;
    }
    if (r.go === 'out') {
      if (v.jam || !go(-r.home)) {
        r.go = 'idle';
        r.idle = tick;
      }
      return;
    }
  } else {
    if (gap < 130 && r.go !== 'idle') keepCage(k, v);
    const want = r.go === 'home' ? e.y : r.low;
    if (on && !still) return hold();
    if (r.go !== 'idle' && (on ? abs(k.y - want) > 3 : (r.go === 'home') !== up)) {
      // needs the lift
      if (on) {
        hold();
        if (gap > 1.2) {
          v.vx = sign(k.x - v.x) * 0.5;
          return;
        }
        if (abs(v.vx) < 0.1 && cageFree(k, v)) sendCage(k, floor(want));
        else if (G.players.some((p) => O(p.cur) && onLift(O(p.cur), k))) r.pT = tick;
        return;
      }
      const here = still && abs(k.y - v.y) <= 4;
      if (r.go === 'home' && !n && gap < 60) {
        r.go = 'out';
        return;
      } // swept the track, nothing there
      if (!here && gap < 130 && still && cageFree(k, v)) sendCage(k, floor(v.y));
      if (gap < 50 && !here) return hold();
      if (!go(sign(k.x - v.x), gap < 60 ? 1.1 : 2.4)) haltTrain(v, 'the rails to the lift are broken');
      return;
    }
    if (r.go === 'home') {
      if (!r.top || !go(r.top)) haltTrain(v, 'the rails to the hut are broken');
      return;
    }
    if (r.go === 'out') {
      if (v.jam || !go(r.away)) {
        r.go = 'idle';
        r.idle = tick;
      }
      return;
    }
  }
  hold();
  if (tick % 40) return; // waiting at the far end for something to carry
  const loot = objs.some(
    (o) =>
      !o.gone &&
      !o.cont &&
      !o.stuck &&
      !o.fuse &&
      !o.wire &&
      H1.includes(o.id) &&
      abs(o.y - v.y) < 60 &&
      (!k || (o.x - k.x) * r.away > 10) &&
      onTrack(o),
  );
  if (n >= min(20, cap) || (n && tick - r.idle > 500) || (loot && tick - r.idle > 60)) r.go = 'home';
  else if (tick - r.idle > 200 && !loot) {
    const q = track(v.x, v.y, k ? r.away : -r.home);
    if (q.n > 3 && abs(q.x - v.x) > 14) r.go = 'out';
  } // the track has grown
}

// ---- the lift only goes as deep as its cable, and what you find down there makes a longer one
const CABLES = [
  { y: 1010, k: 'IRON', n: 10 },
  { y: 1350, k: 'CRYS', n: 8 },
];
const cable0 = () => (deepMode() && !G.gaps ? CABLES.find((q) => (G.home[q.k] || 0) < q.n) : null),
  cableEnd = () => {
    const q = cable0();
    return q ? q.y : H - 8;
  };
const cableText = () => {
  const q = cable0();
  return q
    ? 'The cable ends here. ' + q.n + ' ' + DEF[q.k].name.toLowerCase() + ' at home make a longer one (' + (G.home[q.k] || 0) + ')'
    : '';
};

// ---- what gets unlocked by the first piece that comes home
const LOCKS = {
  STEAM: 'COAL',
  FOUNDRY: 'ORE',
  WORKSHOP: 'ORE',
  PUMP: 'ORE',
  CRUSHER: 'ORE',
  LAB: 'SULF',
  STEEL: 'IRON',
  RAIL: 'IRON',
  TRAIN: 'IRON',
  MOLE: 'CRYS',
  BLIMP: 'CRYS',
};
const locked = (id) => (deepMode() && LOCKS[id] && !G.home[LOCKS[id]] ? 'Bring home ' + DEF[LOCKS[id]].name.toLowerCase() + ' first' : '');
const offered = (id) => {
  const d = DEF[id];
  if (d.colony && !colony()) return false;
  if (d.mix && !G.mix) return false; // a claim from before there was mixed rock
  return (!d.plus || G.plus) && (!d.claim || deepMode()) && (deepMode() || (id !== 'STEEL' && id !== 'IRON'));
};
function homeGot(h, id, n = 1) {
  if (!G.home) return;
  const first = !G.home[id],
    reach0 = cableEnd();
  G.home[id] = (G.home[id] || 0) + n;
  if (!deepMode()) return;
  if (cableEnd() > reach0) {
    G.banner = {
      t: '<b>A longer cable!</b> Lifts now reach ' + (cable0() ? metres(cableEnd()) + ' m.' : 'the very bottom.'),
      until: tick + 520,
    };
    snd('goal');
    return;
  }
  if (!first) return;
  if (RUBBLE[id] && !crushers(h.team).length && Object.keys(RUBBLE).every((k) => k === id || !G.home[k])) {
    G.banner = {
      t: '<b>Rubble.</b> Half of it is stone. A crusher makes clean ore and gravel of it: build one here, or down beside the vein, and send up only the ore.',
      until: tick + 620,
    };
    snd('goal');
    return;
  }
  const L = Object.keys(LOCKS).filter((k) => LOCKS[k] === id && offered(k));
  if (L.length) {
    G.banner = { t: DEF[id].name + '! New: ' + L.map((k) => DEF[k].name.toLowerCase()).join(', ') + '.', until: tick + 420 };
    snd('goal');
  }
}

// ---- orders, and the town that grows from them
const WANTS = [
  ['WOOD', 8, 14, 0],
  ['COAL', 6, 12, 'COAL'],
  ['ORE', 8, 15, 'ORE'],
  ['METAL', 6, 12, 'ORE'],
  ['SULF', 5, 9, 'SULF'],
  ['IRON', 8, 14, 'IRON'],
  ['STEEL', 5, 10, 'IRON'],
  ['CRYS', 4, 8, 'CRYS'],
  ['SUNG', 4, 8, 'SUNG'],
];
const TOWN = [
  {
    n: 1,
    id: 'COTTAGE',
    k: '',
    t: 'A cottage! A new miner moves in.',
    f: (h) => {
      if (objs.filter((c) => c.id === 'CREW' && alive(c) && c.team === h.team).length < 8)
        newCrew(h.team, h.x + 24, topY(h.x + 24, max(0, h.y - 40)), { col: h.team });
    },
  },
  { n: 3, id: 'STORE', k: 'ORE', t: 'A trading post! Everything sells for a fifth more.', f: () => {} },
  {
    n: 6,
    id: 'TAVERN',
    k: 'IRON',
    t: 'A tavern! The whole crew goes up one rank.',
    f: (h) => {
      for (const c of objs)
        if (c.id === 'CREW' && alive(c) && c.team === h.team) {
          c.hp = 100;
          gainXp(c, (rank(c) + 1) ** 2 * 22 - c.xp + 0.1);
        }
    },
  },
  {
    n: 10,
    id: 'HALL',
    k: 'CRYS',
    t: 'A town hall! The camp is a town now. Here are 250 coins.',
    f: (h) => {
      G.wealth[h.team] += 250;
    },
  },
];
const PLACES = ['Camp', 'Hamlet', 'Village', 'Market town', 'Town'];
const placeName = () => (deepMode() ? PLACES[min(4, G.town)] : 'Hut');
const priceOf = (id) => (deepMode() && G.town >= 2 ? round(DEF[id].value * 1.2) : DEF[id].value);
function newOrder(was = '') {
  // never the same thing twice running, or you would chop wood all day
  const has = new Set(G.orders.map((o) => o.id)),
    able = WANTS.filter((w) => !has.has(w[0]) && (w[0] !== was || G.deals < 1) && (!w[3] || G.home[w[3]])),
    next = WANTS.find((w) => w[3] && !has.has(w[0]) && !G.home[w[3]]),
    tease = next && !G.orders.some((o) => o.far); // one of the three always asks for something from farther down
  const w = tease ? next : able.length ? pick(able) : next || WANTS.find((q) => !has.has(q[0]));
  if (!w) return;
  const n = round(lerp(w[1], w[2], rnd()) * (1 + min(1, G.deals * 0.06)) * (G.gaps && w[3] && !tease ? 1.5 : 1)); // a mine with levels can bring more
  G.orders.push({
    id: w[0],
    n,
    pay: round((DEF[w[0]].value * n * (tease ? 2 : 1.7) + (tease ? 50 : 20)) / 5) * 5,
    far: tease ? 1 : 0,
    got: 0,
  });
}
function deliver(h, o) {
  const k = min(o.n - o.got, h.bag[o.id] || 0);
  if (!k) return false;
  put(h.bag, o.id, -k);
  o.got += k;
  snd('stow', h.x, h.y);
  if (o.got < o.n) return true;
  G.wealth[h.team] += o.pay;
  G.stats.earned += o.pay;
  G.deals++;
  G.orders = G.orders.filter((q) => q !== o);
  newOrder(o.id);
  note(h.x, h.y - 54, '+' + o.pay, '#ffe14a');
  snd('coin', h.x, h.y);
  snd('goal');
  grow(h);
  return true;
}
function grow(h) {
  // a house needs orders filled, and something from farther down
  const t = TOWN[G.town];
  if (!h || !t || G.deals < t.n || (t.k && !G.home[t.k])) return;
  G.town++;
  raise(h, t.id);
  t.f(h);
  G.banner = { t: t.t, until: tick + 520 };
  snd('goal');
  grow(h);
}
const nextHouse = () => {
  const t = TOWN[G.town];
  if (!t) return '';
  const a = t.n - G.deals,
    b = t.k && !G.home[t.k];
  return (
    ' Next house: ' +
    (a > 0 ? a + ' more ' + (a > 1 ? 'orders' : 'order') : '') +
    (a > 0 && b ? ' and ' : '') +
    (b ? 'the first ' + DEF[t.k].name.toLowerCase() : '') +
    '.'
  );
};
const shaftNote = (x, y) => {
  // how far down a lift gets before something stops it
  const X = floor(x);
  for (let v = floor(y) + 1; v < H - 8; v++)
    for (let k = -15; k < 16; k += 2) {
      const m = matAt(X + k, v);
      if (SOLID[m] && !DIGF[m] && !ROCKY[m]) return '. Free for ' + round((v - y) / 10) + ' m, then ' + MATNAME[m].toLowerCase();
      if (v > cableEnd()) return '. Free for all of its cable';
    }
  return '. Free all the way down';
};
function raise(h, id) {
  // the next house goes up where there is room
  const d = DEF[id];
  let at = null;
  const free = (x) => {
    if (x < d.w || x > W - d.w || abs(topY(x) - h.y) > 70) return false;
    const y = topY(x);
    return (
      !placeProblem(id, x, y) &&
      !LIQ[matAt(x, y - 2)] &&
      !plats.some((k) => abs(k.x - x) < d.w / 2 + 26) &&
      !objs.some((o) => D(o).kind === 'building' && abs(o.x - x) < (D(o).w + d.w) / 2 + 6 && abs(o.y - y) < 80)
    );
  };
  for (let q = 60; q < 900 && !at; q += 6)
    for (const s of [-1, 1])
      if (free(h.x + s * q)) {
        at = h.x + s * q;
        break;
      }
  if (!at) return;
  const y = topY(at);
  levelGround(at, y, d.w / 2);
  for (const o of objs) if (o.id === 'TREE' && abs(o.x - at) < d.w / 2 + 6) fellTree(o, sign(o.x - at) || 1);
  decos = decos.filter((q) => abs(q[0] - at) > d.w / 2 + 4 || abs(q[1] - y) > 20);
  const b = spawn(id, at, y, { con: 100, team: h.team, got: {} });
  layBed(b);
  for (let k = 0; k < 24; k++) smoke(at + rr(-d.w, d.w) / 2, y - rnd() * d.h, 2 + ri(4));
  G.stats.built[id] = 1;
}
const fleeFrom = (c) => {
  // what the crew runs from: a wave of blasts, or a roof that is about to come down
  const w = G.wave;
  if (w && tick < w.end && hypot(c.x - w.x, c.y - w.y) < 190) return w.x;
  for (const r of G.roofs) if (r.warn && tick > r.at - 330 && abs(c.x - r.m) < r.w / 2 + 14 && abs(c.y - r.my) < 70) return r.m;
  return null;
};
const BROUGHT = (id, n, t) => ({ k: id, n, t, f: () => (G.home && G.home[id]) || 0 });

function claimStart() {
  // called by the scenario once the land is there
  G.orders = [];
  for (let k = 0; k < 3; k++) newOrder();
  G.banner = {
    t: 'Five layers down to the sun gold, and nobody knows where the ore lies. <b>Knock</b> on the ground and listen. Orders are waiting in the hut.',
    until: tick + 620,
  };
}
const SPANS = {
  LOAM: {
    plan: spanPlan,
    bad: spanBad,
    lay: laySpan,
    tip: (q) =>
      spanBad(q)
        ? q.end === 'wall'
          ? 'Loam: too close to the wall. Step back a little.'
          : 'Loam: walk to an edge, or push up for a ramp.'
        : `Loam ${q.dy ? 'ramp' : 'bridge'}: ${q.end === 'land' ? (q.dy < 0 ? 'reaches the top' : q.dy ? 'reaches the ground' : 'reaches the other side') : q.end === 'wall' ? 'ends at the wall' : 'ends in the air'}. Uses ${q.need}. Up and down tilt it.`,
  },
  CHUTE: {
    plan: chutePlan,
    bad: (q) => (!q.lay ? 'A chute starts at an edge' : q.low ? 'Too low for a chute' : ''),
    lay: layChute,
    tip: (q) =>
      !q.lay
        ? 'Chute: walk to an edge. The ore has to fall from there.'
        : q.low
          ? 'Chute: too low here. A lorry must fit under the end.'
          : `Chute: ${q.end === 'land' ? 'ends above the ground, a lorry fits under it' : 'ends in the air'}. Uses ${q.need}. Up and down tilt it.`,
  },
  RAIL: {
    plan: railPlan,
    bad: (q) =>
      q.L.length < 3
        ? {
            lift: 'The rails already reach the lift',
            wall: 'A wall is in the way',
            edge: 'The ground ends here',
            hut: 'The rails already reach the hut',
          }[q.end] || 'No room for rails'
        : '',
    lay: layRails,
    tip: (q) =>
      'Rails: ' +
      (q.L.length < 3
        ? {
            lift: 'they already reach the lift. Turn around.',
            wall: 'a wall is in the way. Turn around.',
            edge: 'the ground ends here.',
            hut: 'they already reach the hut. Turn around.',
          }[q.end] || 'no room here.'
        : { lift: 'up to the lift', wall: 'up to the wall', edge: 'up to the edge', hut: 'up to the hut', more: 'as far as your rails go' }[
            q.end
          ] + `. Uses ${q.need}.`),
  },
};
function boxTip(c) {
  // what the box is waiting for
  const at = boxNear(c);
  if (at && wired(at).some((o) => hypot(o.x - c.x, o.y - c.y) < 70))
    return '<b>A charge is very close.</b> Hold down to pick up the box and set it up further away. The charges stay in.';
  const h = held(c);
  if (!h || !CHARGES.includes(h.id)) return '';
  const b = boxFor(c);
  if (!b) return '';
  const n = wired(b).length;
  return n
    ? `<b>${n}</b> ${n > 1 ? 'charges' : 'charge'} wired. Drill in more, or go back to the box and blast.`
    : 'Drill charges into the ore. They wait for the blasting box.';
}
function setUp(c, h) {
  // the box, or a prop
  if (h.id === 'PLUNGER') {
    const x = c.x + c.dir * 9,
      ok = gnd(floor(x), floor(c.y)) && !solid(x, c.y - 4);
    invUse(c, 'PLUNGER');
    const b = setGear('BOX', ok ? x : c.x, floor(c.y), { team: c.team });
    let old = 0;
    for (const o of objs)
      if (o.wire && !o.gone && !o.cont && !O(o.wire) && abs(o.y - b.y) < 110 && abs(o.x - b.x) < 360) {
        o.wire = b.u;
        old++;
      }
    snd('clank', c.x, c.y);
    setAct(c, 'kneel');
    sayC(c, old ? old + (old > 1 ? ' charges' : ' charge') + ' wired again' : 'Now drill in the charges');
    return;
  }
  const s = propSpot(c);
  if (!s) return;
  invUse(c, 'PROP');
  setGear('POST', s.x, s.b, { top: s.a });
  snd('hammer', c.x, c.y);
  snd('wood', c.x, c.y);
  setAct(c, 'kneel');
  const r = G.roofs.find((q) => hypot(q.x - s.x, q.y - s.b) < 110);
  if (r) {
    const w = worst(r);
    if (w && w.w >= ROOM_W) note(s.x, s.a - 4, 'Needs one more', '#ffd0a0');
    else {
      note(s.x, s.a - 4, 'The roof holds', '#9ff0b0');
      if (r.warn) r.done = 1;
    }
  }
}

// ---- drawing
function drawPost(g, x, a, b) {
  x = round(x);
  g.fillStyle = '#5a3a20';
  g.fillRect(x - 2, a, 5, b - a);
  g.fillStyle = '#a87440';
  g.fillRect(x - 1, a, 2, b - a);
  g.fillStyle = '#8a5a30';
  g.fillRect(x + 1, a, 1, b - a);
  g.fillStyle = '#5a3a20';
  g.fillRect(x - 8, a, 17, 4);
  g.fillStyle = '#b98448';
  g.fillRect(x - 7, a, 15, 2);
  g.fillStyle = '#5a3a20';
  g.fillRect(x - 4, b - 2, 9, 2);
}
function drawGear(g, o) {
  if (o.id === 'POST') return drawPost(g, o.x, o.top, o.y);
  if (o.id === 'BOX') return spr(g, tick - (o.down || -99) < 60 ? 'BOXD' : 'BOX', o.x, o.y);
  drawSlide(g, o.x, o.y, o.x2, o.y2);
}
function drawSlide(g, x0, y0, x1, y1) {
  const n = max(1, floor(abs(x1 - x0) / 26));
  for (let k = 0; k <= n; k++) {
    const x = round(lerp(x0, x1, k / n)),
      y = round(lerp(y0, y1, k / n));
    let b = y + 2;
    while (b < y + 120 && !solid(x, b)) b++;
    if (b < y + 120) {
      g.fillStyle = '#6a4626';
      g.fillRect(x, y, 2, b - y);
    }
  }
  ln(g, x0, y0 + 2, x1, y1 + 2, '#5a3a20', 2);
  ln(g, x0, y0, x1, y1, '#c99a5c', 2);
  ln(g, x0, y0 - 3, x1, y1 - 3, '#8a5a30', 1);
}
function drawRails(g, vx, vy, vw, vh) {
  const T = ties(),
    a = floor(vx / TIE) - 1,
    b = ceil((vx + vw) / TIE) + 1;
  for (let k = a; k <= b; k++)
    for (const t of T.get(k) || []) {
      if (t[1] < vy - 10 || t[1] > vy + vh + 10) continue;
      g.fillStyle = '#5a3a20';
      g.fillRect(t[0] - 1, t[1] - 1, 3, 3);
      g.fillStyle = '#8a5a30';
      g.fillRect(t[0] - 1, t[1] - 1, 3, 1);
      const q = tieAt(k + 1, t[1]);
      if (q) {
        ln(g, t[0], t[1] - 2, q[0], q[1] - 2, '#9aa0ae');
        ln(g, t[0], t[1] - 1, q[0], q[1] - 1, '#4a4e5a');
      }
    }
}
function drawTrain(g, o) {
  g.save();
  g.translate(round(o.dx), round(o.dy));
  g.rotate(o.ang || 0);
  if ((o.dir || 1) < 0) g.scale(-1, 1);
  let k = 0;
  for (const q in o.bag)
    for (let j = 0; j < o.bag[q] && k < 10; j++, k++) {
      const s = SPR[q];
      if (s) g.drawImage(s.c, -12 + (k % 5) * 3 - s.ox + 2, -14 - floor(k / 5) * 3 - s.oy + 4);
    }
  const s = SPR.TRAIN;
  g.drawImage(s.c, -s.ox, -s.oy - 3);
  g.restore();
  for (const a of [-8, 0, 8]) rot(g, 'ROLLER', o.dx + a * cos(o.ang || 0), o.dy - 4 + a * sin(o.ang || 0), o.roll || 0);
}
function drawWires(g) {
  for (const o of objs)
    if (o.wire && !o.gone && !o.cont) {
      const b = O(o.wire);
      if (b) cable(g, b.x, b.y - 6, o.x, o.y - 4, tick - (b.down || -99) < 60 && frame & 2 ? '#ffd24a' : '#a8392c', 0.08);
    }
}
function drawPlan(g, c, p) {
  // where the chute or the rails would go
  const h = held(c);
  if (!h || h.id === 'LOAM' || !SPANS[h.id]) return;
  const q = SPANS[h.id].plan(c, p.span.t);
  if (SPANS[h.id].bad(q)) return;
  g.globalAlpha = 0.75;
  if (h.id === 'RAIL')
    for (const [x, y] of q.L) {
      g.fillStyle = '#8dff7a';
      g.fillRect(x - 3, y - 2, 6, 2);
      g.fillStyle = '#b98448';
      g.fillRect(x - 1, y - 1, 3, 3);
    }
  else {
    const a = q.P[0],
      b = q.P[q.P.length - 1];
    drawSlide(g, a[0], a[1], b[0], b[1]);
    ln(g, a[0], a[1] - 5, b[0], b[1] - 5, q.end === 'land' ? '#8dff7a' : '#ffcf4a', 1);
  }
  g.globalAlpha = 1;
  const e = h.id === 'RAIL' ? q.L[q.L.length - 1] : q.P[q.P.length - 1];
  if (e) dot2(g, e[0], e[1] - 5);
}

function stepClaim() {
  if (tick % 16 === 0) sortGear();
  waveOver();
  if (colony()) stepColony();
  if (!deepMode()) return;
  stepRoofs();
  stepRails();
  stepDown();
  if (tick % 45 === 0) stepCables();
  if (G.gaps && tick % 15 === 0) stepGaps();
  stepScout();
  if (tick % 50 === 0) grow(baseOf(0));
  if (tick % 20 === 0)
    for (const p of G.players) {
      const c = O(p.cur);
      if (!c || !alive(c)) continue;
      const k = under(c.x, c.y - 8) ? layerAt(c.y) : 0;
      if (k > G.deepest && !newsWaits()) {
        G.deepest = k;
        G.banner = { t: '<b>' + G.S.layers[k].name + '</b>, ' + metres(c.y) + ' m down. ' + G.S.layers[k].t, until: tick + 520 };
        snd('goal');
      }
    }
}
