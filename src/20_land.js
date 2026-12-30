// ------------------------------------------------------------- landscape
// Every pixel of ground is one cell. `mat` is the material, `bg` marks cells
// that were underground at the start and show a tunnel wall when emptied.
let W = 0,
  H = 0,
  N = 0,
  mat,
  bg,
  act,
  qa,
  qb,
  qn = 0,
  stampA,
  stampN = 1;
const CS = 128;
let chunks = [],
  cw = 0,
  ch = 0,
  landVer = 0;
function allocLand(w, h) {
  W = w;
  H = h;
  N = w * h;
  qn = 0;
  stampN = 1;
  mat = new Uint8Array(N);
  bg = new Uint8Array(N);
  act = new Uint8Array(N);
  qa = new Int32Array(N);
  qb = new Int32Array(N);
  stampA = new Int32Array(N);
  cw = ceil(w / CS);
  ch = ceil(h / CS);
  chunks = [];
  for (let i = 0; i < cw * ch; i++) chunks.push({ c: null, x0: 0, y0: 0, x1: CS, y1: CS, d: true });
}
const matAt = (x, y) => (y < 0 ? AIR : x < 0 || x >= W || y >= H ? GRANITE : mat[floor(x) + floor(y) * W]);
const solid = (x, y) => SOLID[matAt(x, y)] === 1;
const liquid = (x, y) => LIQ[matAt(x, y)] === 1;
const under = (x, y) => x >= 0 && y >= 0 && x < W && y < H && bg[floor(x) + floor(y) * W] > 0;

function dirty(x, y) {
  // Shading reads neighbours, so the repaint rectangle is one cell wider.
  for (const [a, b] of [
    [x - 2, y - 2],
    [x + 2, y - 2],
    [x - 2, y + 2],
    [x + 2, y + 2],
  ]) {
    const cx = a >> 7,
      cy = b >> 7;
    if (a < 0 || b < 0 || cx >= cw || cy >= ch) continue;
    const k = chunks[cx + cy * cw],
      u = a - cx * CS,
      v = b - cy * CS;
    if (!k.d) {
      k.d = true;
      k.x0 = k.x1 = u;
      k.y0 = k.y1 = v;
    }
    if (cx === x >> 7 && cy === y >> 7) {
      const p = x - cx * CS,
        q = y - cy * CS;
      if (p < k.x0) k.x0 = p;
      if (p >= k.x1) k.x1 = p + 1;
      if (q < k.y0) k.y0 = q;
      if (q >= k.y1) k.y1 = q + 1;
    }
    if (u < k.x0) k.x0 = u;
    if (u >= k.x1) k.x1 = u + 1;
    if (v < k.y0) k.y0 = v;
    if (v >= k.y1) k.y1 = v + 1;
  }
}
// The same for a whole patch at once.
function dirtyRect(x0, y0, x1, y1) {
  for (let cy = max(0, (y0 - 2) >> 7); cy <= min(ch - 1, (y1 + 2) >> 7); cy++)
    for (let cx = max(0, (x0 - 2) >> 7); cx <= min(cw - 1, (x1 + 2) >> 7); cx++) {
      const k = chunks[cx + cy * cw],
        a = clamp(x0 - 2 - cx * CS, 0, CS),
        b = clamp(y0 - 2 - cy * CS, 0, CS),
        c = clamp(x1 + 3 - cx * CS, 0, CS),
        d = clamp(y1 + 3 - cy * CS, 0, CS);
      if (k.d) {
        k.x0 = min(k.x0, a);
        k.y0 = min(k.y0, b);
        k.x1 = max(k.x1, c);
        k.y1 = max(k.y1, d);
      } else Object.assign(k, { d: true, x0: a, y0: b, x1: c, y1: d });
    }
}
function wake(x, y) {
  for (let b = max(0, y - 1); b <= min(H - 1, y + 1); b++)
    for (let a = max(0, x - 1); a <= min(W - 1, x + 1); a++) {
      const j = a + b * W;
      if (!act[j] && MOVER[mat[j]]) {
        act[j] = 1;
        qa[qn++] = j;
      }
    }
  for (const a of [x - 2, x + 2]) if (matAt(a, y) === GRAVEL || matAt(a, y - 1) === GRAVEL) wakeGravel(a, y);
}
function wakeGravel(x, y) {
  // it rolls two cells to the side, so it has to know what happens there
  for (const j of [x + y * W, x + (y - 1) * W])
    if (mat[j] === GRAVEL && !act[j]) {
      act[j] = 1;
      qa[qn++] = j;
    }
}
function setM(x, y, m) {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = x + y * W;
  if (mat[i] === m) return;
  mat[i] = m;
  landVer++;
  dirty(x, y);
  wake(x, y);
}

// ------------------------------------------------------------- unknown ground
// On maps that hide their ore, a vein looks like the ground around it until somebody has been close
// enough. `veil` tells what it looks like, a bit in `bg` marks the cells that are known.
/* exported veil -- 56_scout sets it */
let veil = null;
const KNOWN = 2,
  TREASURE = new Uint8Array(256);
for (const m of [GOLD, ORE, COAL, SULF, CRYS, IRON, LODE, ...MIXED]) TREASURE[m] = 1;
const knownAt = (x, y) => {
  if (!veil || x < 0 || y < 0 || x >= W || y >= H) return true;
  const b = bg[floor(x) + floor(y) * W];
  return !b || (b & KNOWN) > 0;
};
const looksLike = (i, x, y) => (veil && TREASURE[mat[i]] && !(bg[i] & KNOWN) ? veil(x, y) : mat[i]);

// ------------------------------------------------------------- painting
// A deep map changes colour from layer to layer: tinted copies of earth, rock and tunnel wall.
let ROWT = null,
  TSET = null,
  WOB = null;
function layerPaint(S) {
  ROWT = TSET = WOB = null;
  if (!S.layers) return;
  const tint = (t, [r, g, b]) => {
    const u = new Uint32Array(t.length);
    for (let i = 0; i < t.length; i++) {
      const c = t[i];
      u[i] = (0xff000000 | (min(255, ((c >> 16) & 255) * b) << 16) | (min(255, ((c >> 8) & 255) * g) << 8) | min(255, (c & 255) * r)) >>> 0;
    }
    return u;
  };
  TSET = S.layers.map((q) => {
    if (!q.tint) return TEX;
    const T = TEX.slice();
    for (const m of [TUNNEL, EARTH]) T[m] = tint(TEX[m], q.tint);
    T[ROCK] = tint(
      TEX[ROCK],
      q.tint.map((v) => 1 + (v - 1) * 0.7),
    );
    return T;
  });
  ROWT = new Uint8Array(H);
  for (let y = 0; y < H; y++) {
    let k = 0;
    while (k + 1 < S.layers.length && y >= S.layers[k + 1].y) k++;
    ROWT[y] = k;
  }
  WOB = new Int8Array(W);
  for (let x = 0; x < W; x++) WOB[x] = (noise(x / 40, 9, 1 << 20, 5) - 0.5) * 36 + (noise(x / 9, 9, 1 << 20, 6) - 0.5) * 10;
}
const UNKNOWN_LIGHT = 0.8; // ground nobody has searched is a little darker
const mul = (c, l) =>
  (0xff000000 | (min(255, ((c >> 16) & 255) * l) << 16) | (min(255, ((c >> 8) & 255) * l) << 8) | min(255, (c & 255) * l)) >>> 0;
const mixA = (a, b, t) =>
  (0xff000000 |
    (lerp((a >> 16) & 255, (b >> 16) & 255, t) << 16) |
    (lerp((a >> 8) & 255, (b >> 8) & 255, t) << 8) |
    lerp(a & 255, b & 255, t)) >>>
  0;
function cellColor(x, y) {
  const i = x + y * W,
    dim = veil !== null && bg[i] === 1, // nobody has looked here yet
    m = dim ? looksLike(i, x, y) : mat[i],
    t = (x & 127) | ((y & 127) << 7);
  const T = ROWT ? TSET[ROWT[clamp(y + WOB[x] + (hash(x, y) < 0.5 ? 2 : 0), 0, H - 1)]] : TEX,
    up = y > 0 ? (dim ? looksLike(i - W, x, y - 1) : mat[i - W]) : AIR,
    dn = y < H - 1 ? (dim ? looksLike(i + W, x, y + 1) : mat[i + W]) : GRANITE,
    lf = x > 0 ? (dim ? looksLike(i - 1, x - 1, y) : mat[i - 1]) : m,
    rt = x < W - 1 ? (dim ? looksLike(i + 1, x + 1, y) : mat[i + 1]) : m;
  if (m === AIR || m === GAS) {
    if (!bg[i]) return m === GAS ? 0x5070c080 : 0;
    let l = 1;
    if (SOLID[up] || SOLID[lf]) l = 0.66;
    else if ((y > 2 && SOLID[mat[i - 2 * W]]) || (x > 1 && SOLID[mat[i - 2]])) l = 0.82;
    const c = mul(T[TUNNEL][t], l);
    return m === GAS ? mixA(c, TEX[GAS][t], 0.34) : c;
  }
  const c = T[m][t];
  if (LIQ[m]) {
    const top = !LIQ[up] && !SOLID[up];
    if (m === LAVA) return top ? 0xffa8f4ff : c;
    if (top) return m === OIL ? 0xff6a5a64 : 0xffe8c890;
    if (m === OIL) return c;
    return bg[i] ? mixA(T[TUNNEL][t], c, 0.82) : (c & 0xffffff) | (0xdc << 24);
  }
  let l = 1;
  if (!SOLID[up]) l = 1.2;
  else if (!SOLID[dn] || !SOLID[rt]) l = 0.6;
  else if (!SOLID[lf]) l = 1.1;
  else if (m !== EARTH && m !== TURF && (dn === EARTH || rt === EARTH)) l = 0.74;
  else if (m !== EARTH && m !== TURF && (up === EARTH || lf === EARTH)) l = 1.14;
  if (dim) l *= UNKNOWN_LIGHT;
  return l === 1 ? c : mul(c, l);
}
function flushChunk(k, cx, cy) {
  if (!k.c) {
    k.c = mkCanvas(CS, CS);
    k.g = k.c.getContext('2d');
    k.img = k.g.createImageData(CS, CS);
    k.u = new Uint32Array(k.img.data.buffer);
    k.x0 = k.y0 = 0;
    k.x1 = k.y1 = CS;
  }
  const ox = cx * CS,
    oy = cy * CS,
    x1 = min(k.x1, W - ox),
    y1 = min(k.y1, H - oy);
  for (let y = k.y0; y < y1; y++) for (let x = k.x0; x < x1; x++) k.u[x + y * CS] = cellColor(ox + x, oy + y);
  if (k.x1 > k.x0 && k.y1 > k.y0) k.g.putImageData(k.img, 0, 0, k.x0, k.y0, k.x1 - k.x0, k.y1 - k.y0);
  k.d = false;
}
function drawLand(g, vx, vy, vw, vh) {
  for (let cy = max(0, vy >> 7); cy <= min(ch - 1, (vy + vh) >> 7); cy++)
    for (let cx = max(0, vx >> 7); cx <= min(cw - 1, (vx + vw) >> 7); cx++) {
      const k = chunks[cx + cy * cw];
      if (k.d || !k.c) flushChunk(k, cx, cy);
      g.drawImage(k.c, cx * CS - vx, cy * CS - vy);
    }
}

// -------------------------------------------------------- moving material
const lighter = (a, m) => a === AIR || (a !== m && MOVER[a] && !SOLID[a] && DENS[a] < DENS[m]);
function swapC(i, j) {
  const a = mat[i],
    b = mat[j];
  mat[i] = b;
  mat[j] = a;
  const x = i % W,
    y = (i / W) | 0,
    u = j % W,
    v = (j / W) | 0;
  dirty(x, y);
  dirty(u, v);
  wake(x, y);
  wake(u, v);
}
function reach(i, dir, m, R) {
  // Look along the row for somewhere lower to run to.
  const x0 = i % W;
  let j = i;
  for (let k = 1; k <= R; k++) {
    if (x0 + dir * k < 0 || x0 + dir * k >= W) return -1;
    j += dir;
    if (!lighter(mat[j], m)) return -1;
    if (j + W < N && lighter(mat[j + W], m)) return j + W;
  }
  return -1;
}
// Gravel comes to rest on a slope a lorry can climb, half as steep as sand.
function slump(i, x, d) {
  if (x < 2 || x >= W - 2) return false;
  for (const s of [d, -d])
    if (lighter(mat[i + s], GRAVEL) && lighter(mat[i + 2 * s], GRAVEL) && lighter(mat[i + W + 2 * s], GRAVEL)) {
      swapC(i, i + W + 2 * s);
      return true;
    }
  return false;
}
let flowTick = 0;
const isVoid = () => !!G.S.solid; // floating islands: nothing below them to land on
function stepFlow(cap = 26000) {
  flowTick++;
  const src = qa,
    n = qn;
  qa = qb;
  qb = src;
  qn = 0;
  for (let k = 0; k < n; k++) {
    const i = src[k],
      m = mat[i];
    act[i] = 0;
    if (!MOVER[m]) continue;
    if (k > cap || (m === LAVA && flowTick & 1)) {
      act[i] = 1;
      qa[qn++] = i;
      continue;
    }
    const x = i % W,
      y = (i / W) | 0;
    if (m === LAVA) {
      if (lavaTouch(i, x, y)) continue;
    }
    if (m === GAS) {
      if (y < 1) {
        mat[i] = AIR;
        dirty(x, y);
        continue;
      }
      const d = (flowTick + i) & 1 ? 1 : -1;
      if (mat[i - W] === AIR || LIQ[mat[i - W]]) swapC(i, i - W);
      else if (x > 0 && x < W - 1 && mat[i - W + d] === AIR) swapC(i, i - W + d);
      else if (x > 0 && x < W - 1 && mat[i - W - d] === AIR) swapC(i, i - W - d);
      else
        for (const s of [d, -d]) {
          let j = i,
            f = -1;
          for (let q = 0; q < 14; q++) {
            j += s;
            const u = x + s * (q + 1);
            if (u < 1 || u >= W - 1 || mat[j] !== AIR) break;
            if (mat[j - W] === AIR) {
              f = j - W;
              break;
            }
          }
          if (f >= 0) {
            swapC(i, f);
            break;
          }
        }
      if (!bg[i] && y < H && hash(i, flowTick) < 0.02 && mat[i] === GAS) {
        mat[i] = AIR;
        dirty(x, y);
      }
      continue;
    }
    if (y >= H - 1) {
      if (isVoid()) setM(x, y, AIR);
      continue;
    }
    if (lighter(mat[i + W], m)) {
      let j = i + W,
        fall = m === SNOW ? 1 : 4;
      while (--fall > 0 && j + W < N && lighter(mat[j + W], m)) j += W;
      swapC(i, j);
      continue;
    }
    const d = (flowTick + i) & 1 ? 1 : -1;
    if (x > 0 && x < W - 1) {
      if (lighter(mat[i + d], m) && lighter(mat[i + W + d], m)) {
        swapC(i, i + W + d);
        continue;
      }
      if (lighter(mat[i - d], m) && lighter(mat[i + W - d], m)) {
        swapC(i, i + W - d);
        continue;
      }
    }
    if (m === GRAVEL && slump(i, x, d)) continue;
    if (SOLID[m]) continue;
    const R = m === LAVA ? 26 : 48;
    let j = reach(i, d, m, R);
    if (j < 0) j = reach(i, -d, m, R);
    if (j >= 0) swapC(i, j);
  }
}
function lavaTouch(i, x, y) {
  for (const j of [i - W, i + W, i - 1, i + 1]) {
    if (j < 0 || j >= N) continue;
    const m = mat[j];
    if (m === WATER) {
      setM(x, y, ROCK);
      setM(j % W, (j / W) | 0, AIR);
      if (rnd() < 0.2) smoke(x, y, 2, 0xffffff);
      if (rnd() < 0.05) snd('hiss', x, y);
      return true;
    }
    if (m === OIL || m === GAS) igniteCell(j);
    else if (m === SNOW || m === ICE) setM(j % W, (j / W) | 0, WATER);
  }
  return false;
}

// Burning oil and firedamp
let burning = [],
  gasBurst = 0;
const burnT = new Map();
function igniteCell(i) {
  if ((mat[i] === OIL || mat[i] === GAS) && !burnT.has(i)) {
    burnT.set(i, mat[i] === GAS ? 2 + ri(3) : 40 + ri(60));
    burning.push(i);
  }
}
function stepBurn() {
  if (!burning.length) {
    gasBurst = 0;
    return;
  }
  const list = burning;
  burning = [];
  for (const i of list) {
    const x = i % W,
      y = (i / W) | 0,
      m = mat[i],
      t = burnT.get(i) - 1;
    if (m !== OIL && m !== GAS) {
      burnT.delete(i);
      continue;
    }
    if (t <= 0) {
      burnT.delete(i);
      setM(x, y, AIR);
      if (m === GAS) {
        gasBurst++;
        if (rnd() < 0.12) flame(x, y);
        for (const [a, b] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
          [2, 1],
          [-2, -1],
        ])
          if (x + a > 0 && x + a < W && y + b > 0 && y + b < H) igniteCell(i + a + b * W);
        if (gasBurst % 130 === 90) explode(x, y, 13, -1);
      }
      continue;
    }
    if (m === OIL) {
      const top = matAt(x, y - 1);
      if (LIQ[top] && t > 20) {
        burnT.delete(i);
        continue;
      }
      if (rnd() < 0.05) flame(x, y - 1);
      if (rnd() < 0.22) for (const d of [-1, 1, -2, 2]) if (matAt(x + d, y) === OIL && !LIQ[matAt(x + d, y - 1)]) igniteCell(i + d);
      if (rnd() < 0.01) heat(x, y - 4, 8);
    }
    burnT.set(i, t);
    burning.push(i);
  }
}

// --------------------------------------------------------- dig and blast
// Returns which hard material stopped the pick, if any.
function digCircle(cx, cy, r, by) {
  let stop = 0,
    n = 0;
  const r2 = r * r;
  for (let y = floor(cy - r); y <= cy + r; y++)
    for (let x = floor(cx - r); x <= cx + r; x++) {
      if ((x + 0.5 - cx) ** 2 + (y + 0.5 - cy) ** 2 > r2) continue;
      const m = matAt(x, y);
      if (!SOLID[m]) continue;
      if (!DIGF[m]) {
        stop = m;
        continue;
      }
      if (y < 0) continue;
      setM(x, y, AIR);
      n++;
      if (by && YIELD_DIG[m]) {
        const k = (by.dug = by.dug || {});
        k[m] = (k[m] || 0) + 1;
        if (k[m] >= YIELD_DIG[m][1]) {
          k[m] = 0;
          spawn(YIELD_DIG[m][0], x, y, { vx: rr(-0.5, 0.5), vy: -1 });
        }
      }
      if (rnd() < 0.05) dust(x, y, TEX[m][(x & 127) | ((y & 127) << 7)]);
    }
  if (n) freeStuck(cx, cy, r + 1, 0);
  return { stop, n };
}
function blastLand(cx, cy, r) {
  const got = {},
    r2 = r * r;
  for (let y = floor(cy - r); y <= cy + r; y++)
    for (let x = floor(cx - r); x <= cx + r; x++) {
      const d2 = (x + 0.5 - cx) ** 2 + (y + 0.5 - cy) ** 2;
      if (d2 > r2 || x < 0 || y < 0 || x >= W || y >= H) continue;
      const m = mat[x + y * W];
      if (m === AIR) continue;
      if (m === OIL || m === GAS) {
        igniteCell(x + y * W);
        continue;
      }
      if (LIQ[m]) {
        if (rnd() < 0.16 && d2 < r2 * 0.7) {
          setM(x, y, AIR);
          pxs(x, y, (x - cx) * 0.12 + rr(-1, 1), (y - cy) * 0.1 - rr(1.5, 4), m);
        }
        continue;
      }
      if (!BLASTF[m] || (d2 > (r - 2) ** 2 && hash(x, y, tick) < 0.4)) continue;
      setM(x, y, AIR);
      got[m] = (got[m] || 0) + 1;
      if (rnd() < 0.05) dust(x, y, TEX[m][(x & 127) | ((y & 127) << 7)], (x - cx) * 0.16, (y - cy) * 0.16 - 1.4);
    }
  for (const m in got) {
    const q = YIELD_BLAST[m];
    if (!q) continue;
    const k = floor(got[m] / (q[1] * (+m === ROCK && G.S.layers ? 3 : 1)) + rnd());
    if (G.wave && +m !== ROCK) G.wave.got += k;
    for (let j = 0; j < k; j++) {
      const a = rnd() * TAU,
        d = rnd() * r * 0.6;
      spawn(q[0], cx + cos(a) * d, cy + sin(a) * d, { vx: cos(a) * rr(0.4, 1.8), vy: sin(a) * 1.2 - rr(0.6, 2.2), fresh: 24 });
    }
  }
  return got;
}
// Plus: ground cut loose from everything around it breaks away and falls.
function looseGround(cx, cy, r) {
  if (!G.plus) return;
  const LIM = 3400,
    seeds = [];
  for (let a = 0; a < TAU; a += 0.16) for (const k of [1, 3]) seeds.push([floor(cx + cos(a) * (r + k)), floor(cy + sin(a) * (r + k))]);
  const base = stampN + 1;
  stampN += seeds.length + 2;
  const firm = new Set(),
    beds = objs.filter((o) => !o.gone && D(o).kind === 'building' && abs(o.x - cx) < r + 120);
  let id = base;
  for (const [sx, sy] of seeds) {
    if (sx < 1 || sy < 1 || sx >= W - 1 || sy >= H - 1) continue;
    const s = sx + sy * W;
    if (!SOLID[mat[s]] || stampA[s] >= base) continue;
    id++;
    const list = [s];
    stampA[s] = id;
    let held = false;
    for (let q = 0; q < list.length && !held; q++) {
      const i = list[q],
        x = i % W;
      if (x < 1 || x >= W - 1 || i >= N - W || (mat[i] === GRANITE && beds.some((o) => inBed(o, x, (i / W) | 0)))) {
        held = true;
        break;
      } // a foundation carries what hangs on it
      for (const j of [i - 1, i + 1, i - W, i + W]) {
        if (j < 0 || !SOLID[mat[j]]) continue;
        if (stampA[j] >= base) {
          if (stampA[j] !== id && firm.has(stampA[j])) {
            held = true;
            break;
          }
          continue;
        }
        stampA[j] = id;
        list.push(j);
        if (list.length > LIM) {
          held = true;
          break;
        }
      }
    }
    if (held) {
      firm.add(id);
      continue;
    }
    if (list.length < 26) {
      for (const i of list) {
        const x = i % W,
          y = (i / W) | 0;
        dust(x, y, TEX[mat[i]][(x & 127) | ((y & 127) << 7)]);
        setM(x, y, AIR);
      }
      continue;
    }
    dropChunk(list);
  }
}
function dropChunk(list) {
  let x0 = W,
    y0 = H,
    x1 = 0,
    y1 = 0;
  for (const i of list) {
    const x = i % W,
      y = (i / W) | 0;
    x0 = min(x0, x);
    x1 = max(x1, x);
    y0 = min(y0, y);
    y1 = max(y1, y);
  }
  const w = x1 - x0 + 1,
    h = y1 - y0 + 1,
    m = new Uint8Array(w * h);
  for (const i of list) {
    const x = i % W,
      y = (i / W) | 0;
    m[x - x0 + (y - y0) * w] = mat[i];
  }
  const looks = chunkLooks(m, w, h, x0, y0);
  for (const i of list) setM(i % W, (i / W) | 0, AIR);
  spawn('CHUNK', x0, y0, { cw: w, chh: h, m, ...looks, y0, vy: 0, wait: 5 });
  freeStuck((x0 + x1) / 2, (y0 + y1) / 2, max(w, h) / 2, 0);
  snd('crumble', x0 + w / 2, y0 + h / 2);
}
// Picture and underside of a chunk, painted as the ground looked where it broke off. Not saved, made again after loading.
function chunkLooks(m, w, h, x0, y0) {
  const spr = mkCanvas(w, h),
    g = spr.getContext('2d'),
    im = g.createImageData(w, h),
    u = new Uint32Array(im.data.buffer),
    foot = [],
    was = new Uint8Array(w * h);
  const each = (f) => {
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (m[x + y * w]) f(x + y * w, x0 + x + (y0 + y) * W, x, y);
  };
  each((k, i) => {
    was[k] = mat[i];
    mat[i] = m[k];
  });
  each((k, i, x, y) => {
    u[k] = cellColor(x0 + x, y0 + y);
    if (!(y + 1 < h && m[k + w])) foot.push([x, y]);
  });
  each((k, i) => {
    mat[i] = was[k];
  });
  g.putImageData(im, 0, 0);
  return { spr, foot };
}

// ------------------------------------------------------------- generation
const MZ = 10;
// Draw deposits on a coarse grid, then enlarge it through a noisy lookup.
// The result is the angular, frayed seams the old map zoom produced.
function genLand(S) {
  allocLand(S.w, S.h);
  layerPaint(S);
  srand(S.seed);
  const mw = ceil(W / MZ) + 2,
    mh = ceil(H / MZ) + 2,
    map = new Uint8Array(mw * mh).fill(EARTH),
    sd = S.seed;
  const inside = S.solid ? (x, y) => S.solid(x, y) : (x, y) => y >= S.ground(x);
  const gy = (x) => (S.ground ? S.ground(x) : 0);
  const blob = (m, cx, cy, n, sx = 1, sy = 1) => {
    const L = [[cx, cy]];
    for (let k = 0; k < n; k++) {
      const [a, b] = L[max(0, L.length - 1 - ri(min(L.length, 7)))];
      const u = a + (rnd() < sx / (sx + sy) ? pick([-1, 1]) : 0),
        v = b + (rnd() < sy / (sx + sy) ? pick([-1, 1]) : 0);
      if (u < 0 || v < 0 || u >= mw || v >= mh) continue;
      map[u + v * mw] = m;
      L.push([u, v]);
      if (rnd() < 0.7 && u + 1 < mw) map[u + 1 + v * mw] = m;
      if (rnd() < 0.7 && v + 1 < mh) map[u + (v + 1) * mw] = m;
    }
    return L;
  };
  const pools = [];
  for (const d of S.deposits) {
    // [material, count, cells, yFrom, yTo, stretchX, stretchY, pool]
    const [m, count, size, f0, f1, sx = 2, sy = 1, pool] = d;
    for (let k = 0; k < count; k++) {
      let x,
        y,
        t = 0;
      do {
        x = rr(30, W - 30);
        const g = gy(x);
        y = S.solid ? rr(f0, f1) * H : g + rr(f0, f1) * (H - g);
      } while (++t < 60 && S.solid && !inside(x, y));
      const L = blob(m, floor(x / MZ), floor(y / MZ), round(size * rr(0.6, 1.4)), sx, sy);
      if (pool) pools.push([L, pool]);
    }
  }
  const floorY = H - 26;
  for (let x = 0; x < W; x++) {
    let depth = 0;
    for (let y = 0; y < H; y++) {
      const i = x + y * W;
      if (!inside(x, y)) {
        depth = 0;
        continue;
      }
      depth++;
      const wx = (noise(x / 13, y / 13, 1 << 20, sd) - 0.5) * 15 + (noise(x / 4, y / 4, 1 << 20, sd + 1) - 0.5) * 6;
      const wy = (noise(x / 13, y / 13, 1 << 20, sd + 2) - 0.5) * 15 + (noise(x / 4, y / 4, 1 << 20, sd + 3) - 0.5) * 6;
      let m = map[clamp(floor((x + wx) / MZ), 0, mw - 1) + clamp(floor((y + wy) / MZ), 0, mh - 1) * mw];
      if (y + wy * 0.7 > floorY && !S.solid) m = GRANITE;
      if (depth < 12 && m !== EARTH && !(S.bare && depth > 3)) m = S.cap || EARTH;
      if (S.top && depth < 4 + hash(x >> 1, 5) * 3) m = S.top;
      mat[i] = m;
      bg[i] = 1;
    }
  }
  for (const f of S.fills || []) f();
  for (const [L, m] of pools) {
    const ys = L.map((q) => q[1]).sort((a, b) => a - b),
      mid = ys[floor(ys.length * 0.45)] * MZ;
    for (const [a, b] of L)
      for (let y = b * MZ - 6; y < b * MZ + 26; y++)
        for (let x = a * MZ - 6; x < a * MZ + 26; x++)
          if (x > 0 && x < W && y > 0 && y < H && mat[x + y * W] === AIR && bg[x + y * W] && (m === GAS ? y < mid + 6 : y > mid))
            mat[x + y * W] = m;
  }
  if (S.carve) S.carve();
  for (let i = 0; i < N; i++)
    if (MOVER[mat[i]] && !SOLID[mat[i]]) {
      act[i] = 1;
      qa[qn++] = i;
    }
  for (let k = 0; k < 240 && qn; k++) stepFlow(1e9);
}
// A vein: winds along from x, y, r0 thick where it starts and r1 where it ends.
// With a ring, mixed rock lies around it, that many times as wide as the vein.
function seam(m, x, y, len, r0, r1, dir = 1, a = 0, keep = 0.5, ring = 0) {
  const a0 = a,
    s = ri(1e6);
  for (let d = 0; d < len; d += 4) {
    a = clamp(a + rr(-0.12, 0.12) + (a0 - a) * 0.05, a0 - keep, a0 + keep);
    x += cos(a) * 4 * dir;
    y += sin(a) * 4;
    const r = lerp(r0, r1, d / len) * (0.7 + noise(d / 34, 3, 1 << 20, s) * 0.6) * smooth(clamp(min(d, len - d) / 26 + 0.25, 0, 1));
    const far = r * max(1, ring) + 3;
    for (let Y = floor(y - far); Y <= y + far; Y++)
      for (let X = floor(x - far); X <= x + far; X++) {
        if (X < 1 || Y < 1 || X >= W - 1 || Y >= H - 1) continue;
        const i = X + Y * W,
          q = mat[i];
        if (!SOLID[q] || q === GRANITE || q === TURF || !bg[i]) continue;
        const d = hypot(X - x, Y - y) - (noise(X / 5, Y / 5, 1 << 20, s) - 0.5) * 6;
        if (d < r) mat[i] = m;
        else if (d < r * ring && !TREASURE[q]) mat[i] = MIXOF[m];
      }
  }
}
function fillLake(x0, x1, level, m = WATER) {
  for (let x = max(0, x0); x < min(W, x1); x++) for (let y = level; y < H && !SOLID[mat[x + y * W]]; y++) mat[x + y * W] = m;
}
const topY = (x, from = 0) => {
  x = clamp(floor(x), 0, W - 1);
  let y = from;
  while (y < H && !SOLID[mat[x + y * W]]) y++;
  return y;
};
