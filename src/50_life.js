// ------------------------------------------- creatures, weather, disasters
function stepAnimal(o) {
  if (o.hp <= 0) { if (o.id === 'FISH') spawn('BREAD', o.x, o.y); for (let k = 0; k < 6; k++) dust(o.x, o.y, abgr(0x7a4a4a)); kill(o); return; }
  o.t = (o.t || ri(100)) + 1;
  if (o.id === 'BIRD') {
    if (!o.dir) o.dir = rnd() < 0.5 ? 1 : -1;
    o.vx = o.dir * 1.2 + G.wind * 0.006; o.vy = sin(o.t / 17) * 0.5; if (o.x < 20) o.dir = 1; if (o.x > W - 20) o.dir = -1;
    const g0 = topY(clamp(o.x + o.dir * 30, 1, W - 2)); if (o.y > g0 - 46) o.vy = -0.9; if (o.y < 26) o.vy = 0.5; if (o.y < g0 - 190) o.vy = 0.5;
    o.x += o.vx; o.y += o.vy;
  } else if (o.id === 'FISH') {
    if (!liquid(o.x, o.y)) { o.vy = min(4, (o.vy || 0) + 0.2); if (!solid(o.x, o.y + 3 + o.vy)) o.y += o.vy; else { o.vy = -1.4; o.hp -= 0.6; } return; }
    if (!o.dir) o.dir = 1; if (o.t % 90 === 0 && rnd() < 0.5) o.dir *= -1; if (o.t % 40 === 0) o.dy = rr(-0.3, 0.3);
    const nx = o.x + o.dir * 0.6, ny = o.y + (o.dy || 0);
    if (liquid(nx + o.dir * 6, o.y) && !solid(nx + o.dir * 6, o.y)) o.x = nx; else o.dir *= -1;
    if (liquid(o.x, ny - 5) && liquid(o.x, ny + 4)) o.y = ny; else o.dy = -(o.dy || 0);
  } else if (o.id === 'BAT') {
    let t = null, bd0 = 130; for (const c of objs) if (c.id === 'CREW' && alive(c) && !c.inside && c.act !== 'ride') { const d = hypot(c.x - o.x, c.y - 12 - o.y); if (d < bd0) { bd0 = d; t = c; } }
    if (o.cool) o.cool--;
    if (!t && o.hang) { if (!solid(o.x, o.y - 7)) o.hang = 0; return; }
    o.hang = 0; const ax = t ? sign(t.x - o.x) * (o.cool > 20 ? -1 : 1) : sin(o.t / 31 + o.u) , ay = t ? sign(t.y - 12 - o.y) : cos(o.t / 23) - 0.3;
    o.vx = clamp(o.vx + ax * 0.12 + rr(-0.12, 0.12), -1.7, 1.7); o.vy = clamp(o.vy + ay * 0.1 + rr(-0.16, 0.16), -1.4, 1.4);
    if (!solid(o.x + o.vx * 3, o.y) && o.x + o.vx > 4 && o.x + o.vx < W - 4) o.x += o.vx; else o.vx *= -0.8;
    if (!solid(o.x, o.y + o.vy * 3)) o.y += o.vy; else { if (o.vy < 0 && !t && under(o.x, o.y)) { for (let q = 0; q < 24; q++) if (solid(o.x, o.y - 7 - q)) { o.hang = 1; o.y -= q; break; } } o.vy *= -0.8; }
    if (!under(o.x, o.y) && !t) o.vy += 0.1;
    if (t && bd0 < 10 && !o.cool) { hurt(t, 4, -1, 'bat'); o.cool = 50; o.vy = -1.4; snd('squeak', o.x, o.y); }
    if (o.t % 70 === 0 && t) snd('squeak', o.x, o.y, 0.4);
  }
}
function stepMop(o) {
  o.t = (o.t || ri(60)) + 1;
  if (matAt(o.x, o.y - 3) === LAVA) { flame(o.x, o.y); G.stats.mopLost = (G.stats.mopLost || 0) + 1; say(0, 'A mopkin fell into the lava'); kill(o); return; }
  if (o.rest && !o.stuck && o.t > 40 && rnd() < 0.02) {
    o.dir = rnd() < 0.7 ? o.dir || 1 : -(o.dir || 1); const far = matAt(o.x + o.dir * 16, o.y + 14);
    if (LIQ[far] || (!solid(o.x + o.dir * 12, o.y + 6) && !solid(o.x + o.dir * 12, o.y + 26))) o.dir *= -1;
    o.vx = o.dir * rr(0.5, 1.2); o.vy = -rr(1.2, 2.3); o.rest = false; o.t = 0; if (rnd() < 0.3) snd('mop', o.x, o.y, 0.6);
  }
}
function stepChunk(o) {
  if (o.wait) { o.wait--; o.jig = (o.wait & 1) * 2 - 1; return; }
  o.jig = 0; o.vy = min(9, o.vy + GRAV); const n = ceil(o.vy);
  for (let k = 0; k < n; k++) {
    const ny = o.y + o.vy / n;
    if (floor(ny) !== floor(o.y)) {
      let hits = 0, X = round(o.x), Y = floor(ny);
      for (const [a, b] of o.foot) if (solid(X + a, Y + b) || Y + b >= H - 1) hits++;
      if (hits > max(1, o.foot.length * 0.06) || Y > H) {
        for (let y = o.chh - 1; y >= 0; y--) for (let x = 0; x < o.cw; x++) { const m = o.m[x + y * o.cw]; if (m) { const a = X + x, b = floor(o.y) + y; if (!SOLID[matAt(a, b)] && b >= 0 && b < H) { const w = matAt(a, b); setM(a, b, m); if (LIQ[w] && rnd() < 0.4) pxs(a, floor(o.y) - 1, rr(-1, 1), -rr(1, 3), w); } } }
        kill(o); snd('boom', o.x + o.cw / 2, o.y + o.chh, 0.4); shake(o.x, o.y, min(8, 2 + o.vy)); for (let q = 0; q < o.cw; q += 3) { smoke(o.x + q, o.y + o.chh, 1 + ri(3), 0, rr(-0.5, 0.5)); dust(o.x + q, o.y + o.chh - 2, abgr(0x8d6a43), rr(-2, 2), -rr(0.5, 2)); }
        return;
      }
    }
    o.y = ny;
  }
  for (const c of objs) if (c.id === 'CREW' && alive(c) && !c.inside && c.x > o.x - 3 && c.x < o.x + o.cw + 3 && c.y > o.y && c.y - 20 < o.y + o.chh && o.vy > 1.4 && c.crushT !== o.u) { c.crushT = o.u; hurt(c, min(70, o.vy * 5 + sqrt(o.foot.length * o.chh) * 0.7), -1, 'crush'); fling(c, c.x < o.x + o.cw / 2 ? -2.4 : 2.4, 0.5); }
}
function stepMeteor(o) {
  o.vy = min(5, o.vy + 0.02); o.r = (o.r || 0) + 0.1;
  for (let k = 0; k < 2; k++) flame(o.x - o.vx * k, o.y - 6 - o.vy * k); if (tick % 2) smoke(o.x, o.y - 8, 2 + ri(3));
  for (let k = 0; k < 5; k++) { o.x += o.vx / 5; o.y += o.vy / 5; let hit = solid(o.x, o.y) || LIQ[matAt(o.x, o.y)]; if (!hit) hit = objs.some((b) => (D(b).kind === 'building' || D(b).kind === 'flyer') && abs(b.x - o.x) < D(b).w / 2 && o.y > b.y - D(b).h && o.y < b.y); if (hit) { kill(o); explode(o.x, o.y, 15); if (rnd() < 0.35) spawn(pick(['ORE', 'ROCK', 'ROCK', 'CRYS']), o.x, o.y - 6, { vy: -2, fresh: 20 }); return; } }
  if (o.x < -40 || o.x > W + 40 || o.y > H) kill(o);
}
function lightning(x) {
  const y = topY(x), pts = [[x + rr(-30, 30), 0]]; let hit = [x, y];
  for (const o of objs) if ((o.id === 'TREE' || D(o).kind === 'building' || o.id === 'BLIMP') && abs(o.x - x) < 40 && !o.gone && !under(o.x, o.y - 20)) { hit = [o.x, o.y - (o.id === 'TREE' ? 44 * o.con : D(o).h * 0.9)]; if (rnd() < 0.7) ignite(o); break; }
  for (let k = 1; k < 9; k++) pts.push([lerp(pts[0][0], hit[0], k / 9) + rr(-16, 16), (hit[1] * k) / 9]); pts.push(hit);
  parts.push({ k: 7, x: hit[0], y: hit[1], vx: 0, vy: 0, pts, l: 9, m: 9 }); G.bolt = 5; heat(hit[0], hit[1], 12, 0.7);
  for (const c of objs) if (c.id === 'CREW' && alive(c) && !c.inside && hypot(c.x - hit[0], c.y - hit[1]) < 20) { hurt(c, 26, -1, 'fire'); fling(c, rr(-2, 2), -3); }
  snd('thunder', x, y);
}
function stepWeather() {
  const S = G.S;
  G.wind = clamp((noise(tick / 1100, 3, 1 << 20, G.seed) - 0.5) * 190 * (S.wind ?? 1), -60, 60);
  if (tick % 90 === 0) { const q = noise(tick / 5200, 8, 1 << 20, G.seed + 5); G.rainT = S.rain ? clamp((q - (1 - S.rain)) * 4, 0, 1) : 0; }
  G.rain += clamp(G.rainT - G.rain, -0.003, 0.003);
  if (G.bolt) G.bolt--;
  const water = S.cold ? SNOW : WATER;
  if (G.rain > 0.2) { const n = G.rain * W * 0.00035; for (let k = 0; k < 3; k++) if (rnd() < n / 3) pxs(rr(3, W - 3), 1, G.wind * 0.02, S.cold ? 1 : 5, water); if (S.storm && G.rain > 0.5 && rnd() < 0.0022 * S.storm) lightning(rr(30, W - 30)); }
  if (S.meteors && tick > 1500 && rnd() < S.meteors * (0.0006 + min(0.0024, tick * 6e-8))) spawn('METEOR', rr(60, W - 60), -20, { vx: rr(-1.6, 1.6), vy: 2.4 });
  if (S.quake && tick > 2500 && rnd() < S.quake * 0.0003) { G.quake = 110; snd('rumble', W / 2, H / 2, 3); say(0, 'Earthquake!'); }
  if (G.quake) { G.quake--; for (const p of G.players) p.shake = max(p.shake || 0, 3); if (G.quake % 6 === 0) { const x = rr(30, W - 30), y = rr(topY(x) + 30, H - 40); if (matAt(x, y) === EARTH) { const r = rr(3, 7); digCircle(x, y, r, null); looseGround(x, y, r); } } }
  if (S.volcano && !G.erupt && tick > (S.volcano.from || 3000) && rnd() < 0.0006) { G.erupt = { x: S.volcano.x + rr(-20, 20), t: 260 + ri(240) }; say(0, 'The mountain is erupting!'); snd('rumble', G.erupt.x, topY(G.erupt.x), 3); }
  if (G.erupt) {
    const e = G.erupt, y = topY(e.x) - 2; e.t--;
    for (let k = 0; k < 2; k++) if (rnd() < 0.8) pxs(e.x + rr(-5, 5), y - 3, rr(-2.6, 2.6), -rr(3, 6.6), LAVA);
    if (tick % 3 === 0) smoke(e.x + rr(-8, 8), y - 8, 5, 0x66, G.wind * 0.01, -1.4); if (tick % 40 === 0) { snd('rumble', e.x, y); shake(e.x, y, 3); }
    if (rnd() < 0.012) { const m = spawn('METEOR', e.x, y - 14, { vx: rr(-3, 3), vy: -5 }); m.up = 1; }
    if (e.t <= 0) G.erupt = null;
  }
  if (S.rise && tick > S.rise.from && tick % S.rise.every === 0) { G.lavaY = (G.lavaY || H - 12) - 1; const y = floor(G.lavaY); if (y > (S.rise.top || 100)) for (let x = 1; x < W - 1; x++) for (let k = 0; k < 2; k++) { const i = x + (y + k) * W, m = mat[i]; if (m === AIR || (m === WATER && k)) setM(x, y + k, LAVA); } }
}

// ---------------------------------------------------------- path finding
// Coarse search on 8 px cells. Miners can climb walls and ceilings, so most
// open space next to a surface is reachable. Soft ground can be dug at a cost.
const PG = 8;
let PF = null;
function pathInit() { const w = ceil(W / PG), h = ceil(H / PG), n = w * h; PF = { w, h, g: new Float32Array(n), from: new Int32Array(n), st: new Int32Array(n), cl: new Int32Array(n), air: new Uint8Array(n), kind: new Uint8Array(n), kst: new Int32Array(n), wx: new Int16Array(n), wy: new Int16Array(n), run: 0 }; }
function cellKind(i) { // 0 blocked, 1 supported, 2 open air, 3 diggable, 4 water
  const P = PF; if (P.kst[i] === P.run) return P.kind[i];
  P.kst[i] = P.run; const gx = i % P.w, gy = (i / P.w) | 0, y = gy * PG + PG; let x = gx * PG + 4, yy = y, k = 0;
  if (x > 8 && x < W - 8 && y > 22 && y < H - 2) {
    let free = false; find: for (const a of [0, 3, -3]) for (const s of [0, -3, 3, -6]) if (bodyFree(x + a, y + s)) { free = true; x += a; yy = y + s; break find; }
    if (free) {
      const m = matAt(x, yy - 8), low = matAt(x, yy - 1), under1 = matAt(x, yy + 3); k = m === LAVA || low === LAVA || under1 === LAVA ? 0 : LIQ[m] ? 4 : 2;
      if (k === 2) { // remember exactly where feet or hands touch something
        for (let q = 0; q < 8; q++) if (gnd(x, yy + q)) { if (bodyFree(x, yy + q)) yy += q; k = 1; break; }
        if (k === 2) for (const a of [0, 1, -1, 2, -2, 3, -3, 4, -4]) if ((wallAt(x + a, yy, 1) || wallAt(x + a, yy, -1)) && bodyFree(x + a, yy)) { x += a; k = 1; break; }
        if (k === 2) for (let q = 0; q < 7; q++) if (ceilAt(x, yy - q) && bodyFree(x, yy - q)) { yy -= q; k = 1; break; }
      }
    } else { let ok = true; for (let q = 1; q < 21 && ok; q += 3) for (const a of [-6, -2, 2, 6]) { const m = matAt(x + a, y - q); if (m === LAVA || (SOLID[m] && !DIGF[m])) { ok = false; break; } } k = ok && !P.sites.some((b) => abs(x - b.x) < D(b).w / 2 + 10 && y > b.y - 6 && y < b.y + 54) ? 3 : 0; }
  }
  P.kind[i] = k; P.wx[i] = x; P.wy[i] = yy; return k;
}
function findPath(x0, y0, x1, y1, o = {}) {
  const P = PF; P.run++; P.sites = objs.filter((q) => D(q).kind === 'building' && !q.gone); const w = P.w, start = clamp(floor(x0 / PG), 0, w - 1) + clamp(floor((y0 - 1) / PG), 0, P.h - 1) * w, goal = clamp(floor(x1 / PG), 0, w - 1) + clamp(floor((y1 - 1) / PG), 0, P.h - 1) * w;
  const gx = goal % w, gy = (goal / w) | 0, hx = (i) => { const a = abs((i % w) - gx), b = abs(((i / w) | 0) - gy); return max(a, b) + min(a, b) * 0.4; };
  const heap = [], hv = []; const push = (i, f) => { let k = heap.length; heap.push(i); hv.push(f); while (k) { const p = (k - 1) >> 1; if (hv[p] <= f) break; heap[k] = heap[p]; hv[k] = hv[p]; k = p; } heap[k] = i; hv[k] = f; };
  const pop = () => { const r = heap[0], i = heap.pop(), f = hv.pop(), n = heap.length; if (n) { let k = 0; for (;;) { let c = k * 2 + 1; if (c >= n) break; if (c + 1 < n && hv[c + 1] < hv[c]) c++; if (hv[c] >= f) break; heap[k] = heap[c]; hv[k] = hv[c]; k = c; } heap[k] = i; hv[k] = f; } return r; };
  P.g[start] = 0; P.st[start] = P.run; P.from[start] = -1; P.air[start] = 0; push(start, hx(start));
  let best = start, bh = hx(start), n = 0; const lim = o.lim || 7000, rad = o.r || 1;
  while (heap.length && n++ < lim) {
    const i = pop(); if (P.cl[i] === P.run) continue; P.cl[i] = P.run;
    const h = hx(i); if (h < bh) { bh = h; best = i; if (h <= rad) break; }
    const x = i % w, y = (i / w) | 0, ki = cellKind(i);
    for (let dy = -1; dy < 2; dy++) for (let dx = -1; dx < 2; dx++) {
      if (!dx && !dy) continue; const a = x + dx, b = y + dy; if (a < 1 || b < 1 || a >= w - 1 || b >= P.h) continue;
      const j = a + b * w; if (P.cl[j] === P.run) continue;
      let k = cellKind(j); if (!k && j !== goal) continue;
      let c = dx && dy ? 1.4 : 1, air = 0;
      if (dx && dy) { const k1 = cellKind(x + b * w), k2 = cellKind(a + y * w); if (!k1 && !k2) continue; if (k !== 3 && (k1 === 3 || !k1) && (k2 === 3 || !k2)) continue; }
      if (k === 3) { if (o.nodig) continue; if (dy < 0 && !dx) continue; c *= o.dear ? 40 : 5; if (dy < 0) c *= 1.6; }
      else if (k === 2) { air = P.air[i] + 1; if (dy < 0) { if (air > 4) continue; } else if (dy === 0) { if (air > 8) continue; } else if (air > 7) { if (air > 13) continue; c += 3; } if (dy > 0 && !dx) air = min(air, 18); c += 0.3; }
      else if (k === 4) c *= LIQ[matAt(P.wx[j], P.wy[j] - 18)] ? 9 : 2.4;
      else if (dy < 0) c *= 1.7;
      if (ki === 2 && k === 1 && dy < 0 && P.air[i] > 4) continue;
      const g0 = P.g[i] + c; if (P.st[j] === P.run && P.g[j] <= g0) continue;
      P.st[j] = P.run; P.g[j] = g0; P.from[j] = i; P.air[j] = air; push(j, g0 + hx(j) * 1.05);
    }
  }
  const out = []; for (let i = best; i >= 0; i = P.from[i]) { const k = cellKind(i); out.push([P.wx[i], P.wy[i], k]); }
  out.reverse(); out.full = bh <= rad + 1; return out;
}
let pathBudget = 0;
// Crew without a player follow the route hand over hand: whatever surface is there
// decides how they move, at the same speeds a player gets.
const surface = (x, y) => (liquid(x, y - 9) ? 'swim' : gnd(floor(x), floor(y)) || gnd(floor(x), floor(y) + 1) ? 'walk' : wallAt(x, y, 1) || wallAt(x, y, -1) ? 'scale' : ceilAt(x, y) || ceilAt(x, y - 1) ? 'hangle' : 'jump');
// Only miners on the Mine order dig their own way. Everybody else keeps to the tunnels
// that are there, unless they are walled in and cannot get home.
const digs = (c) => G.melee || c.job === 'mine', diggingOut = (c) => (c.digOut || 0) > tick;
function goTo(c, x, y, r = 8, o = {}) {
  if (!digs(c)) o = diggingOut(c) ? { ...o, dear: 1 } : { lim: 16000, ...o, nodig: 1 }; c.nodig = o.nodig || 0;
  if (abs(c.x - x) <= r && abs(c.y - y) <= max(12, r)) { c.path = null; c.fails = 0; return 'there'; }
  if (c.act === 'push' || c.act === 'ride' || c.act === 'rope') { c.in.useP = 1; return 'going'; }
  if (c.act === 'tumble' || c.act === 'kneel' || c.act === 'throw' || c.act === 'punch' || c.act === 'bridge') return 'going';
  if (hypot(c.x - (c.sx || 0), c.y - (c.sy || 0)) > 7) { c.sx = c.x; c.sy = c.y; c.sT = tick; }
  if (c.fails > 3 || tick - c.sT > 260) { c.fails = 0; c.sT = tick; c.path = null; return 'fail'; }
  if (!c.path || hypot(c.px2 - x, c.py2 - y) > 24) {
    if (pathBudget <= 0) return 'going'; pathBudget--;
    c.path = findPath(c.x, c.y, x, y, o); c.pi = 1; c.px2 = x; c.py2 = y; c.lost = 0;
    if (!c.path.full && (c.path.length < 4 || (o.nodig && !o.near))) { c.path = null; c.fails = 0; return 'fail'; }
  }
  if (c.pi >= c.path.length) { const full = c.path.full; c.path = null; if (full) { if (abs(c.x - x) < 24 && abs(c.y - y) < 24) { const w = [x, floor(y)]; if (!bodyFree(w[0], w[1])) return 'there'; c.path = [w, w]; c.path.full = 1; c.pi = 1; c.pi2 = (c.pi2 || 0) + 1; if (c.pi2 > 3) { c.pi2 = 0; return 'there'; } c.guide = 1; return 'going'; } return 'going'; } c.fails = (c.fails || 0) + 1; if (c.fails > 2) { c.fails = 0; return 'fail'; } return 'going'; }
  c.guide = 1; return 'going';
}
function stepGuide(c) { // one tick along the route
  const P = c.path; if (!P || c.pi >= P.length) return;
  const boost = (1 + rank(c) * 0.06) * (G.plus ? 1.15 : 1); let left = 1, moved = 0, act = '', n = 0; c.vx = c.vy = 0; c.ang = 0;
  while (left > 0.02 && c.pi < P.length && n++ < 6) {
    const [wx, wy, kind] = P[c.pi], dx = wx - c.x, dy = wy - c.y, d = hypot(dx, dy); if (d < 0.7) { c.pi++; continue; }
    const ux = dx / d, uy = dy / d; if (abs(dx) > 1.5) c.dir = sign(dx);
    let s = surface(c.x, c.y), sp = s === 'walk' ? PHY.walk : s === 'scale' ? PHY.scale * boost * (uy > 0.5 ? 1.5 : 1) : s === 'hangle' ? PHY.hangle * 1.3 * boost : s === 'swim' ? PHY.swim : 2.1;
    if (s === 'walk' && uy < -0.9 && kind === 1) { s = 'scale'; sp = PHY.scale * boost; } if (s === 'scale' && !wallAt(c.x, c.y, c.dir) && wallAt(c.x, c.y, -c.dir)) c.dir = -c.dir;
    if (s === 'jump' && uy > 0.3) { c.gv = min(4.4, (c.gv || 1) + GRAV); sp = c.gv; } else c.gv = 1;
    const nx = c.x + ux * min(d, 3), ny = c.y + uy * min(d, 3), hard = (a, b) => { const m = matAt(a, b); return SOLID[m] && (c.nodig || !DIGF[m]); };
    if (kind === 3 || !bodyFree(nx, ny)) {
      let soft = 0, stone = 0; for (let q = 2; q < 20; q += 3) for (const a of [-3, 0, 3]) { const m = matAt(nx + a, ny - q); if (SOLID[m]) { if (DIGF[m]) soft++; else stone++; } }
      if (c.nodig) stone += soft; else if (soft > 1 || (kind === 3 && !bodyFree(wx, wy))) { s = 'dig'; sp = PHY.dig * boost * 1.2; const r = digCircle(c.x + ux * 5, c.y - PHY.pick + uy * 4 + (uy > 0.3 ? 1.5 : 0), PHY.pick + 0.5, c); if (r.n) { G.stats.dug += r.n; gainXp(c, r.n * 0.0012); if (tick % 9 === 0) snd('dig', c.x, c.y, 0.7); } }
      if (stone && hard(nx, ny - 9)) { c.lost = (c.lost || 0) + 1; if (c.lost > 20) { c.path = null; c.lost = 0; c.fails = (c.fails || 0) + 1; } break; } // rubble moved in, look again
    }
    const m = min(d, sp * left); c.x += ux * m; c.y += uy * m; left -= m / sp; moved += m; act = act || s; if (m >= d - 0.01) c.pi++;
  }
  setAct(c, act || 'walk'); c.ph += act === 'walk' ? moved * 0.115 : act === 'dig' ? 0.26 : act === 'swim' ? 0.12 : moved * 0.19; c.vx = act === 'walk' ? c.dir * moved : 0; if (act === 'jump') c.vy = c.pi < P.length && P[c.pi][1] < c.y ? -1 : 1;
  if (act === 'walk' && floor(c.ph * 2) % 8 === 0 && c.stepS !== floor(c.ph)) { c.stepS = floor(c.ph); snd('step', c.x, c.y, 0.2); }
}

// The way home, to the workshop or back to a post. No way at all: wait, then dig out.
function goHome(c, x, y, r) {
  const q = goTo(c, x, y, r); if (q === 'there') { c.trap = 0; c.digOut = 0; }
  if (q === 'fail') { c.wait = 60; c.trap = (c.trap || 0) + 1; if (!digs(c) && !diggingOut(c) && c.trap > 2) { c.trap = 0; c.digOut = tick + 2400; sayC(c, 'No way out. I have to dig.'); } }
  return q;
}
// ---------------------------------------------------------------- jobs
const JOBS = { stay: 'Stay', follow: 'Follow', haul: 'Haul', chop: 'Fell trees', build: 'Build', mine: 'Mine' };
const jobList = () => (G.plus ? Object.keys(JOBS) : ['stay', 'follow']);
const nearestOf = (c, fn, maxD = 1e9) => { let b = null; for (const o of objs) { if (o.gone || o.cont) continue; const d = hypot(o.x - c.x, (o.y - c.y) * 1.6); if (d < maxD && fn(o)) { maxD = d; b = o; } } return b; };
const reserve = (c, o) => { o.res = c.u; o.resT = tick + 260; };
const openFor = (c, o) => !o.res || o.res === c.u || o.resT < tick || !alive(O(o.res));
const homeItem = (o) => D(o).value >= 2 && o.id !== 'LOAM' && o.id !== 'LAMP' && !o.fuse && !o.fire && !D(o).animal;
function bringHome(c) {
  const b = baseOf(c.team); if (!b) { c.wait = 90; sayC(c, 'No hut to bring this to'); return; }
  const r = goHome(c, b.x, b.y, 8); if (r === 'there') { for (const o of c.inv.slice()) if (o.id !== 'INTAKE' && o.id !== 'OUTLET') deposit(c, b, o); snd('door', c.x, c.y, 0.5); c.wait = 12; }
}
function fetchLoose(c, fn, range) {
  let o = O(c.want); if (!o || o.cont || o.gone || o.stuck || !fn(o)) { o = nearestOf(c, (q) => D(q).kind === 'item' && !q.stuck && fn(q) && openFor(c, q) && !(q.skip > tick), range); c.want = o ? o.u : 0; if (o) reserve(c, o); }
  if (!o) return false; const r = goTo(c, o.x, o.y, 7); if (r === 'there') { if (!(o.fresh && o.by === c.u)) take(c, o); c.want = 0; } else if (r === 'fail') { o.skip = tick + 900; c.want = 0; } return true;
}
function supplyShops(c) {
  const b = baseOf(c.team); if (!b) return false;
  const shop = objs.find((s) => ready(s) && s.team === c.team && ((D(s).make && D(s).make.some((m) => m.auto)) || s.id === 'STEAM') && (s.id === 'STEAM' ? (s.bag.COAL || 0) < 2 : (s.bag.COAL || 0) < 2 || (s.bag.ORE || 0) < 4) && (c.inv.some((o) => o.id === 'COAL' || (o.id === 'ORE' && s.id === 'FOUNDRY')) || b.bag.COAL || (s.id === 'FOUNDRY' && b.bag.ORE))); if (!shop) return false;
  const need = (id) => (shop.bag[id] || 0) < (id === 'COAL' ? 2 : 4) && (id === 'COAL' || shop.id === 'FOUNDRY'), have = c.inv.find((o) => need(o.id));
  if (have) { if (goHome(c, shop.x + D(shop).door, shop.y, 8) === 'there') { deposit(c, shop, have); c.wait = 6; } return true; }
  const id = ['ORE', 'COAL'].find((k) => need(k) && b.bag[k]); if (!id || c.inv.length >= slots(c)) return false;
  if (goHome(c, b.x, b.y, 8) === 'there') { while (b.bag[id] && c.inv.length < slots(c) && need(id)) { put(b.bag, id, -1); give(c, id); } c.wait = 6; } return true;
}
function haul(c) {
  c.only = null; const home = baseOf(c.team) || c, full = c.inv.length >= slots(c);
  if (!full && G.plus && !c.inv.length && supplyShops(c)) return;
  if (c.inv.some((o) => o.id === 'ORE' || o.id === 'COAL') && G.plus && supplyShops(c)) return;
  if (!full && fetchLoose(c, (o) => homeItem(o) && abs(o.x - home.x) < 900, 700)) return;
  if (c.inv.length) return bringHome(c);
  idleAt(c, home);
}
function idleAt(c, b) { if (abs(c.x - b.x) > 90 || abs(c.y - b.y) > 60) goHome(c, b.x + (c.u % 5) * 14 - 28, b.y, 26); else if (rnd() < 0.01) c.dir = -c.dir; }
// Swing the tool only with the work in reach, or the same swing digs a hole instead.
function workAt(c, o, inReach) {
  const busy = c.act === 'chop' || c.act === 'build'; if (abs(o.x - c.x) > 1) c.dir = sign(o.x - c.x);
  if (busy || (c.act === 'walk' && inReach())) c.in.dig = 1; else if (c.act === 'walk' && abs(o.x - c.x) > 5) c.in.x = c.dir;
  c.idle = busy ? 0 : (c.idle || 0) + 1; if (c.idle > 70) { c.idle = 0; o.skip = tick + 1200; c.path = null; }
}
function chopJob(c) {
  const b = baseOf(c.team) || c; if (c.inv.length >= slots(c)) return bringHome(c);
  if (fetchLoose(c, (o) => o.id === 'WOOD' && !liquid(o.x, o.y - 3), 160)) return;
  const q = nearestOf(c, (o) => ((o.id === 'TRUNK' && !liquid(o.x, o.y - 2)) || (o.id === 'TREE' && o.con > 0.8 && !o.fall && !o.fire && !liquid(o.x, o.y - 6))) && openFor(c, o) && !(o.skip > tick), 1100);
  if (!q) { if (c.inv.length) return bringHome(c); return idleAt(c, b); }
  reserve(c, q); const r = goTo(c, q.x + (q.id === 'TREE' ? sign(c.x - q.x || 1) * 9 : 0), q.y, q.id === 'TREE' ? 4 : 9);
  if (r === 'there') workAt(c, q, () => treeNear(c) || trunkNear(c)); else if (r === 'fail') q.skip = tick + 900;
}
function buildJob(c) {
  const s = nearestOf(c, (o) => D(o).kind === 'building' && o.con < 100 && o.team === c.team && !(o.skip > tick)); if (!s) return haul(c);
  const left = siteLeft(s), k = Object.keys(left), b = baseOf(c.team), able = s.con < siteProgressCap(s) - 0.1, mine = c.inv.find((o) => left[o.id]);
  if (able || mine) { const r = goTo(c, s.x + ((c.u % 3) - 1) * 9, s.y, 10); if (r === 'there') workAt(c, s, () => siteNear(c)); else if (r === 'fail') s.skip = tick + 600; return; }
  if (c.inv.length >= slots(c)) return bringHome(c);
  if (b) for (const id of k) if (b.bag[id]) { if (goHome(c, b.x, b.y, 8) === 'there') { let n = left[id]; while (b.bag[id] && n-- > 0 && c.inv.length < slots(c)) { put(b.bag, id, -1); give(c, id); } c.wait = 8; } return; }
  if (fetchLoose(c, (o) => left[o.id] && !o.fuse, 900)) return;
  if (left.WOOD) return chopJob(c);
  s.wantT = tick; if ((tick + c.u) % 200 < 3) sayC(c, 'We need ' + costText(left)); idleAt(c, s);
}
// Try the basic throws and see which one lands on target.
function aimAt(c, x, y, boomR = 20) {
  let best = null; for (const [iy, pw] of [[0, 1], [-1, 1], [0, 1.45], [-1, 1.45], [0, 1.9], [-1, 1.9]]) { if (pw > 1 && !G.plus) continue; const d = sign(x - c.x) || c.dir, sv = [c.in.y, c.dir, c.vx]; c.in.y = iy; c.dir = d; c.vx = 0; const a = throwEnd(c, pw, x, y); [c.in.y, c.dir, c.vx] = sv; const m = a[2], self = hypot(a[0] - c.x, a[1] - c.y + 10); if (self > boomR + 8 && (!best || m < best.m)) best = { m, iy, pw, d, a }; } return best;
}
function throwEnd(c, power, tx, ty) { // where it lands, and how close it passes the target
  let [vx, vy] = throwVel(c, power), x = c.x + c.dir * 5, y = c.y - 13, m = 1e9; const s = sign(vx) * 2;
  for (let k = 0; k < 130; k++) { vy += GRAV; x += vx; y += vy; const q = hypot(x - tx, y - ty); if (q < m) m = q; if (q < 7 || solid(x + s, y - 3) || solid(x, y - 1) || solid(x, y - 7)) break; } return [x, y, m];
}
function lob(c, t) { c.in.y = t.iy; c.dir = t.d; c.vx = 0; doThrow(c, t.pw); c.cool = 30; }
const richness = (x, y) => { let n = 0; for (let b = -14; b <= 14; b += 4) for (let a = -14; a <= 14; a += 4) if (MINES.includes(matAt(x + a, y + b))) n++; return n / 64; };
const LOOT = (o) => o.id === 'GOLD' || o.id === 'ORE' || o.id === 'CRYS';
const MINES = [GOLD, ORE, CRYS], isMine = (x, y) => MINES.includes(matAt(floor(x), floor(y)));
// Miners tunnel to a seam, set a fused flint against it, run back the way they came
// and return for the pieces.
function mineJob(c) {
  const b = baseOf(c.team), fl = c.inv.find((o) => o.id === 'FLINT'), S = c.shot; if (!b) return; c.only = null;
  if (S) {
    if (tick < S.boom + 14) { if (goTo(c, S.rx, S.ry, 10) !== 'going') { c.path = null; c.dir = sign(S.x - c.x) || 1; } return; }
    if (tick < S.boom + 420 && c.inv.length < slots(c) && fetchLoose(c, (o) => LOOT(o) && hypot(o.x - S.x, o.y - S.y) < 80, 260)) return;
    c.shot = null; c.want = 0; return;
  }
  if (c.inv.length >= slots(c) && !fl) return bringHome(c);
  if (!fl) {
    if (fetchLoose(c, (o) => LOOT(o) && hypot(o.x - b.x, o.y - b.y) < 700, 420)) return;
    const r = goTo(c, b.x, b.y, 8); if (r === 'fail') c.wait = 120; if (r !== 'there') return;
    for (const o of c.inv.slice()) if (homeItem(o)) deposit(c, b, o);
    if (!b.bag.FLINT && G.wealth[c.team] < 10 && b.bag.ORE > 2) sell(b, 'ORE', min(6, b.bag.ORE)); // broke: sell some ore for powder
    for (let k = 0; k < max(1, slots(c) - 1) && c.inv.length < slots(c); k++) { if (b.bag.FLINT) put(b.bag, 'FLINT', -1); else if (G.wealth[c.team] >= 5) G.wealth[c.team] -= 5; else { if (!k) { sayC(c, 'No flints, no coins'); c.wait = 200; } break; } give(c, 'FLINT'); }
    c.wait = 10; return;
  }
  if (!c.seam || !isMine(c.seam[0], c.seam[1])) {
    c.bad = (c.bad || []).filter((q) => q[2] > tick); let bs = null, bd1 = 1e9;
    for (let k = 0; k < 1400; k++) { const x = floor(clamp(b.x + rr(-620, 620), 8, W - 9)), y = floor(rr(max(20, b.y - 160), H - 12)); if (!MINES.includes(mat[x + y * W])) continue; if (c.bad.some((q) => hypot(q[0] - x, q[1] - y) < 40)) continue; const d = hypot(x - b.x, (y - b.y) * 1.3) * 0.5 + hypot(x - c.x, (y - c.y) * 1.3) + (mat[x + y * W] === GOLD ? 0 : mat[x + y * W] === CRYS ? 20 : 70); if (d > bd1) continue; const rich = richness(x, y), e = d + max(0, 0.7 - rich) * 420; if (e < bd1 && rich > 0.2 && !objs.some((q) => D(q).kind === 'building' && abs(q.x - x) < D(q).w / 2 + 30 && y < q.y + 50)) { bd1 = e; bs = [x, y]; } }
    c.seam = bs; c.path = null; if (!bs) { sayC(c, 'No ore in reach'); c.wait = 200; return; }
  }
  let touch = null; for (let a = 0; a < 14 && !touch; a++) { const x = c.x + cos((a / 14) * TAU) * 11, y = c.y - 9 + sin((a / 14) * TAU) * 13; if (isMine(x, y) && richness(x, y) > 0.16) touch = [x, y]; }
  if (touch && gnd(floor(c.x), floor(c.y) + 1)) {
    const T = c.trail || []; let k = T.length - 1, back = null; for (; k >= 0; k--) if (hypot(T[k][0] - touch[0], T[k][1] - 9 - touch[1]) > 58) { back = T[k]; break; } if (!back) back = [b.x, b.y];
    if (objs.some((o) => o.id === 'CREW' && o !== c && alive(o) && !o.inside && hypot(o.x - touch[0], o.y - 9 - touch[1]) < 34)) { sayC(c, 'Stand back!'); if (tick % 200 < 120) return; }
    c.inv = c.inv.filter((o) => o !== fl); c.sel = 0; const ux = (touch[0] - c.x) / 14, uy = (touch[1] - c.y + 9) / 14, bx = touch[0] + ux * 6, by = touch[1] + uy * 6; for (let q = 0; q < 8; q++) for (let y = -4; y < 4; y++) for (let x = -3; x < 4; x++) { const X = floor(lerp(c.x, bx, q / 7) + x), Y = floor(lerp(c.y - 9, by, q / 7) + y); if (SOLID[matAt(X, Y)] && matAt(X, Y) !== GRANITE) setM(X, Y, AIR); } // a drill hole for the charge
    release(fl, bx, by + 3, 0, 0, c); fl.safe = 1; fl.fuse = 74; fl.noTake = tick + 200; fl.fresh = 0; snd('fuse', c.x, c.y); sayC(c, 'Fire in the hole!');
    c.shot = { x: touch[0], y: touch[1], rx: back[0], ry: back[1], boom: tick + 74 }; c.seam = null; c.path = null; return;
  }
  const r = goTo(c, c.seam[0], c.seam[1] + 6, 5, { r: 1 }); if (c.path && c.pi % 2 === 0) { const T = (c.trail = c.trail || []), q = T[T.length - 1]; if (!q || hypot(q[0] - c.x, q[1] - c.y) > 9) { T.push([round(c.x), floor(c.y)]); if (T.length > 24) T.shift(); } }
  if (r !== 'going') { (c.bad = c.bad || []).push([c.seam[0], c.seam[1], tick + 5000]); c.seam = null; }
}
function brain(c) {
  c.in = blankIn(); c.guide = 0; if (c.inside && !c.rest) { if (!c.wait) leave(c); }
  if (c.wait > 0) { c.wait--; return; }
  if (c.fire) { const w = nearestWater(c); if (w) { goTo(c, w[0], w[1], 4); return; } c.in.x = c.dir; return; }
  const home = baseOf(c.team);
  if (home && c.job !== 'stay' && !c.shot) { // hurt crews patch themselves up first
    if (c.rest) { c.guide = 0; if (c.hp >= 96) { c.rest = 0; if (c.inside) leave(c); } else if (!c.inside) { if (goHome(c, home.x + D(home).door, home.y, 7) === 'there') { enter(c, home); c.inside = home.u; } } return; }
    if (c.hp < 42) { c.rest = 1; sayC(c, 'I need a break'); return; }
  }
  if (!c.shot) for (const o of objs) if (o.fuse && !o.cont && hypot(o.x - c.x, o.y - c.y) < 38) { c.in.x = sign(c.x - o.x) || 1; return; }
  if (c.act !== 'ride' && !c.cool && tick % 3 === 0) { const q = objs.find((o) => o.id === 'BAT' && abs(o.x - c.x) < 14 && abs(o.y - c.y + 10) < 14); if (q) { c.dir = sign(q.x - c.x) || 1; if (c.act === 'walk') punch(c); else { q.hp -= 5; c.cool = 20; } } }
  const j = c.job || 'stay';
  if (j === 'follow') { const l = O(G.players[0].cur); if (l && l !== c && alive(l)) { if (c.act === 'ride' && l.act !== 'ride') { c.in.useP = 1; return; } if (l.act === 'ride' && l.tgt && D(O(l.tgt)).seats > 1) { if (c.act !== 'ride') { const v = O(l.tgt); if (goTo(c, v.x, v.y, 18) === 'there') c.in.useP = 1; } return; } if (c.act !== 'ride' && goTo(c, l.x - l.dir * 14 * (1 + (c.u % 3)), l.y, 30, { near: 1 }) === 'fail') c.wait = 40; } }
  else if (j === 'haul') haul(c); else if (j === 'chop') chopJob(c); else if (j === 'build') buildJob(c); else if (j === 'mine') mineJob(c);
  else if (c.act === 'swim') { const h = baseOf(c.team); if (h) goTo(c, h.x, h.y, 60); }
}
function nearestWater(c) { for (let r = 8; r < 160; r += 8) for (const s of [-1, 1]) { const x = c.x + r * s; for (let y = c.y - 20; y < c.y + 60; y += 6) if (matAt(x, y) === WATER) return [x, y + 8]; } return null; }

// ---------------------------------------------------- flint fight rivals
const ARMS = ['FLINT', 'SFLINT', 'TFLINT', 'ROCK'];
function rival(c) {
  c.in = blankIn(); c.guide = 0; c.only = c.hp < 70 ? [...ARMS, 'BREAD'] : ARMS;
  if (c.act === 'walk') { const k = c.inv.findIndex((o) => o.id === 'BREAD'); if (k >= 0 && c.hp < 90) { c.sel = k; doItem(c); } } if (c.wait > 0) { c.wait--; return; }
  for (const o of objs) if (!o.cont && !o.gone && (o.fuse || (D(o).boom && hypot(o.vx, o.vy) > 1.5 && o.team !== c.team)) && hypot(o.x - c.x, o.y - c.y + 8) < 46) { c.in.x = sign(c.x - o.x) || 1; if (rnd() < 0.08 * G.skill) c.in.jumpP = 1; return; }
  if (c.fire) { const w = nearestWater(c); if (w) { goTo(c, w[0], w[1], 4); return; } }
  const foe = (o) => o.id === 'CREW' && alive(o) && !o.inside && G.hostile(o.team, c.team), bored = tick - (c.shotT || (c.shotT = tick)) > 260;
  if (bored && !(c.pickT > tick)) { c.pickT = tick + 400; const L = objs.filter(foe); c.foe = L.length ? pick(L).u : 0; }
  const e = (c.pickT > tick && foe(O(c.foe) || c) && O(c.foe)) || nearestOf(c, foe), ammo = c.inv.findIndex((o) => D(o).boom), rock = c.inv.findIndex((o) => o.id === 'ROCK' || o.id === 'TFLINT');
  if (!e) return; const de = hypot(e.x - c.x, e.y - c.y);
  if (de < 13 && abs(e.y - c.y) < 10 && !c.cool) { c.dir = sign(e.x - c.x) || 1; punch(c); return; }
  if ((ammo >= 0 || rock >= 0) && de < 190 && c.act === 'walk' && !c.cool) { const lead = 14, t = aimAt(c, e.x + e.vx * lead, e.y - 9, ammo >= 0 ? 18 : 4); if (t && t.m < (bored ? 40 : 24 - 6 * G.skill)) { t.pw *= 1 + rr(-0.12, 0.12) * (1.6 - G.skill); c.sel = ammo >= 0 ? ammo : rock; lob(c, t); c.shotT = tick; c.cool = round(70 - G.skill * 22); return; } }
  const armed = ammo >= 0 || (rock >= 0 && c.inv.length >= slots(c));
  if (armed && c.act === 'swim' && !(goTo(c, e.x, e.y, 12) === 'fail')) return;
  if (!armed) { let o = O(c.want); if (!o || o.cont || o.gone) { o = nearestOf(c, (q) => (D(q).boom || q.id === 'TFLINT') && !q.fuse && !(q.skip > tick) && openFor(c, q), 700); c.want = o ? o.u : 0; } if (o) { reserve(c, o); const r = goTo(c, o.x, o.y, 6); if (r === 'there') { take(c, o); c.want = 0; } else if (r === 'fail') { o.skip = tick + 600; c.want = 0; } return; } }
  if (de < 60 && ammo >= 0 && !c.cool && !bored) { c.in.x = sign(c.x - e.x) || 1; if (rnd() < 0.03) c.in.jumpP = 1; return; }
  if (de > (bored ? 14 : 50) || abs(e.y - c.y) > 30) { if (goTo(c, e.x, e.y, bored ? 10 : 30, { r: bored ? 1 : 4 }) === 'fail') c.wait = 20; } else if (rnd() < 0.05) c.in.jumpP = 1;
}
