// ----------------------------------------------------------- the screen
const canvas = document.getElementById('view'),
  ctx = canvas.getContext('2d', { alpha: false });
let last = 0,
  acc = 0,
  frame = 0,
  fps = 60;
function resize() {
  const k = devicePixelRatio || 1,
    w = max(200, round((canvas.clientWidth || innerWidth) * k)),
    h = max(200, round((canvas.clientHeight || innerHeight) * k));
  canvas.width = w;
  canvas.height = h;
  if (!G) return;
  const n = demo ? 1 : G.players.length,
    side = w >= h;
  G.players.forEach((p, i) => {
    const r =
      n < 2
        ? { x: 0, y: 0, w, h }
        : side
          ? { x: i ? ceil(w / 2) + 1 : 0, y: 0, w: floor(w / 2) - 1, h }
          : { x: 0, y: i ? ceil(h / 2) + 1 : 0, w, h: floor(h / 2) - 1 };
    const t = TOUCH ? [205, 235] : [250, 300];
    r.z = PLAN.on ? PLAN.z : max(1, round(min(r.h / t[0], r.w / t[1])) + (demo ? 0 : SET.zoom));
    p.rect = r;
    const c = O(p.cur);
    p.vw = ceil(r.w / r.z) + 1;
    p.vh = ceil(r.h / r.z) + 1;
    if (!p.cv || p.cv.width !== p.vw || p.cv.height !== p.vh) {
      p.cv = mkCanvas(p.vw, p.vh);
      p.g = p.cv.getContext('2d', { alpha: false });
      p.lc = mkCanvas(ceil(p.vw / 4) + 1, ceil(p.vh / 4) + 1);
      p.lg = p.lc.getContext('2d');
    }
    if (c) snapCam(p);
  });
  if (PLAN.on) planCam();
}

// ------------------------------------------------------------------ sky
let skyC = null,
  skyKey = '',
  cloudC = null,
  hills = null,
  hillKey = '',
  glow = null;
function buildSkyArt() {
  const w = 512,
    h = 170,
    p = new Pix(w, h);
  const f = (x, y, s) => noise(x / s, y / (s * 0.55), w / s, 90);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const v = f(x, y, 128) * 0.45 + f(x, y, 64) * 0.27 + f(x, y, 32) * 0.16 + f(x, y, 16) * 0.12;
      const u = f(x + 3, y + 4, 64) * 0.5 + f(x + 3, y + 4, 32) * 0.5,
        e = smooth(clamp(y / 30, 0, 1)) * smooth(clamp((h - y) / 60, 0, 1));
      const a = clamp((v - 0.47) * 6, 0, 1) * e;
      if (a > 0.02) p.px(x, y, shade(0xffffff, clamp(0.82 + (v - u) * 0.9, 0.62, 1)), a * 215);
    }
  cloudC = p.canvas();
  glow = mkCanvas(64, 64);
  const g = glow.getContext('2d'),
    r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, 'rgba(255,255,255,1)');
  r.addColorStop(0.45, 'rgba(255,255,255,.72)');
  r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r;
  g.fillRect(0, 0, 64, 64);
}
const nightness = () => {
  if (!G.plus && !G.S.dim) return 0;
  const t = G.time;
  const d = cos((t - 0.35) * TAU);
  return smooth(clamp(0.5 - d * 1.15 - 0.1, 0, 1));
};
function drawSky(g, p, night) {
  const S = G.S,
    k = G.id + '|' + p.vh + '|' + round(night * 24) + '|' + round(G.rain * 8);
  if (skyKey !== k || !skyC) {
    skyKey = k;
    skyC = mkCanvas(1, p.vh);
    const q = skyC.getContext('2d'),
      r = q.createLinearGradient(0, 0, 0, p.vh),
      dusk = clamp(1 - abs(night - 0.5) * 2.4, 0, 1);
    const N = [0x0a1022, 0x141c38, 0x2a3054],
      T = [0x4a4a78, 0xc27a68, 0xf4b878];
    S.sky.forEach((c, i) => {
      let v = mix(c, T[i], dusk * 0.6);
      v = mix(v, N[i], smooth(night));
      v = mix(v, 0x6a7078, G.rain * 0.5 * (1 - night));
      r.addColorStop([0, 0.55, 1][i], css(v));
    });
    q.fillStyle = r;
    q.fillRect(0, 0, 1, p.vh);
  }
  g.drawImage(skyC, 0, 0, 1, p.vh, 0, 0, p.vw, p.vh);
  if (night > 0.35) {
    g.fillStyle = `rgba(235,240,255,${(night - 0.35) * 1.1})`;
    for (let i = 0; i < 70; i++) {
      const x = (hash(i, 1) * 900 - p.cam.x * 0.04 + 9000) % 900,
        y = hash(i, 2) * 240 - p.cam.y * 0.05;
      if (x < p.vw && y > 0 && (i + frame / 40) % 19 > 1) g.fillRect(floor(x), floor(y), 1, 1);
    }
  }
  if (hillKey !== G.id) {
    hillKey = G.id;
    hills = [0, 1, 2].map((l) => {
      const c = mkCanvas(900, 210),
        q = c.getContext('2d'),
        col = mix(S.sky[2], [0x6d86a0, 0x4f6b78, 0x3c5a54][l], 0.35 + l * 0.2);
      for (let x = 0; x < 900; x++) {
        const u = (x / 900) * TAU,
          y =
            74 +
            l * 32 -
            (sin(u * (3 + l)) * 18 +
              sin(u * (7 + l * 2) + l) * 11 +
              sin(u * (17 + l)) * 4 +
              (noise(x / 6, l, 150, 6 + l) - 0.5) * (l === 0 ? 16 : 7));
        for (let b = 0; b < 3; b++) {
          q.fillStyle = css(shade(col, 1.12 - b * 0.1));
          q.fillRect(x, y + b * b * 5, 1, 210);
        }
        if (l === 0 && y < 70) {
          q.fillStyle = '#e8eef4b0';
          q.fillRect(x, y, 1, (70 - y) * 0.7);
        }
        if (l === 2 && hash(x, 4) > 0.5) {
          const t = 4 + hash(x, 5) * 9;
          q.fillStyle = css(shade(col, 0.92));
          q.fillRect(x, y - t, 1, t);
          q.fillRect(x - 1, y - t * 0.5, 3, t * 0.6);
        }
      }
      return c;
    });
  }
  g.globalAlpha = 1 - night * 0.75;
  for (const [s, y, a, z] of [
    [0.05, 4, 0.75, 1],
    [0.1, 40, 0.95, 1],
  ]) {
    const w = 512 * z,
      o = -(((p.cam.x * s - frame * 0.02 * (0.4 + G.wind / 40) * (1 + s * 5)) % w) + w) % w;
    g.globalAlpha = a * (1 - night * 0.8);
    for (let x = o; x < p.vw; x += w) g.drawImage(cloudC, floor(x), floor(y - p.cam.y * s * 0.8));
  }
  g.globalAlpha = 1;
  if (!S.isles && G.id !== 'crag2')
    hills.forEach((c, l) => {
      const s = 0.12 + l * 0.09,
        o = -(((p.cam.x * s) % 900) + 900) % 900,
        y = p.vh * 0.42 - (p.cam.y - 90) * (0.1 + l * 0.08) - 60;
      for (let x = o; x < p.vw; x += 900) g.drawImage(c, floor(x), floor(y));
    });
  if (night > 0.05) {
    g.fillStyle = `rgba(8,12,30,${night * 0.55})`;
    g.fillRect(0, 0, p.vw, p.vh);
  }
  if (G.bolt) {
    g.fillStyle = `rgba(240,245,255,${G.bolt * 0.12})`;
    g.fillRect(0, 0, p.vw, p.vh);
  }
}

// ------------------------------------------------------------- lighting
let SL = null,
  slVer = -1,
  slT = 0,
  slG = null;
function skyLight() {
  const w = PF.w,
    h = PF.h;
  const fresh = !SL || SL.length !== w * h || slG !== G;
  if (fresh) {
    SL = new Float32Array(w * h);
    slG = G;
  }
  if (!fresh && (slVer === landVer || frame - slT < 14)) return;
  slVer = landVer;
  slT = frame;
  const ab = new Float32Array(w * h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = min(W - 1, x * PG + 4) + min(H - 1, y * PG + 4) * W,
        m = mat[i],
        s = SOLID[m];
      ab[x + y * w] = s ? 0.2 : LIQ[m] ? 0.09 : 0.05;
      SL[x + y * w] = !s && !bg[i] ? 1 : 0;
    }
  for (let k = 0; k < 2; k++) {
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const i = x + y * w;
        let v = SL[i];
        if (x) v = max(v, SL[i - 1] - ab[i]);
        if (y) v = max(v, SL[i - w] - ab[i]);
        if (x && y) v = max(v, SL[i - w - 1] - ab[i] * 1.4);
        SL[i] = v;
      }
    for (let y = h - 1; y >= 0; y--)
      for (let x = w - 1; x >= 0; x--) {
        const i = x + y * w;
        let v = SL[i];
        if (x < w - 1) v = max(v, SL[i + 1] - ab[i]);
        if (y < h - 1) v = max(v, SL[i + w] - ab[i]);
        if (x < w - 1 && y < h - 1) v = max(v, SL[i + w + 1] - ab[i] * 1.4);
        SL[i] = v;
      }
  }
}
let lgC = null,
  lgI = null;
function drawDark(g, p, vx, vy, night) {
  if (!G.plus || !SET.dark || PLAN.on) return; // a plan is read in good light
  skyLight();
  const L = p.lg,
    cw2 = p.lc.width,
    ch2 = p.lc.height,
    gw = ceil(p.vw / PG) + 3,
    gh = ceil(p.vh / PG) + 3,
    x0 = floor(vx / PG) - 1,
    y0 = floor(vy / PG) - 1;
  if (!lgC || lgC.width !== gw || lgC.height !== gh) {
    lgC = mkCanvas(gw, gh);
    lgI = lgC.getContext('2d').createImageData(gw, gh);
  }
  const d = lgI.data,
    w = PF.w,
    h = PF.h,
    day = 1 - night * 0.52;
  const lamps = [];
  for (let y = 0; y < gh; y++)
    for (let x = 0; x < gw; x++) {
      const a = clamp(x0 + x, 0, w - 1),
        b = clamp(y0 + y, 0, h - 1),
        v = SL[a + b * w] * day,
        i = (x + y * gw) * 4;
      d[i] = 9;
      d[i + 1] = 7;
      d[i + 2] = 20;
      d[i + 3] = 168 * (1 - smooth(clamp(v * 1.15, 0, 1)));
      const X = a * PG + 4,
        Y = b * PG + 4;
      if (X < W && Y < H && mat[X + Y * W] === LAVA && (x + x0) % 3 === 0 && (y + y0) % 3 === 0) lamps.push([X, Y, 56, 0.9, 0xff7a20]);
    }
  lgC.getContext('2d').putImageData(lgI, 0, 0);
  L.globalCompositeOperation = 'source-over';
  L.clearRect(0, 0, cw2, ch2);
  L.imageSmoothingEnabled = true;
  L.drawImage(lgC, (x0 * PG - vx) / 4, (y0 * PG - vy) / 4, (gw * PG) / 4, (gh * PG) / 4);
  for (const o of objs) {
    if (o.gone || o.cont || abs(o.x - vx - p.vw / 2) > p.vw / 2 + 90 || abs(o.y - vy - p.vh / 2) > p.vh / 2 + 90) continue;
    if (o.fire) lamps.push([o.x, o.y - 8, D(o).kind === 'item' ? 40 : 74, 1, 0xff8a30]);
    if (o.id === 'CREW' && o.act !== 'dead' && !o.inside) lamps.push([o.x + o.dir * 16, o.y - 12, G.isPlayer(o) ? 84 : 58, 0.95, 0]);
    else if (o.id === 'LAMP') lamps.push([o.x, o.y - 6, 72, 1, 0xffc060]);
    else if (o.id === 'METEOR') lamps.push([o.x, o.y, 90, 1, 0xff7020]);
    else if (o.id === 'MOLE') lamps.push([o.x + (o.dir || 1) * 20, o.y - 12, 84, 1, 0]);
    else if (o.id === 'CASE') lamps.push([o.x, o.y - 18, 50, 0.8, 0xffc060]);
    else if (D(o).room) {
      if (o.con < 100) continue;
      if (o.id === 'LANTERN') lamps.push([o.x, o.y - 28, LANTERN_R, 1, 0xffc060]);
      else if (o.id === 'KITCHEN') lamps.push([o.x - 12, o.y - 8, 44, 0.9, 0xff8a30]);
    } else if (D(o).kind === 'building' && o.con >= 100) {
      if (night > 0.2 || under(o.x, o.y - 20)) lamps.push([o.x + (D(o).door || 0), o.y - 20, 60, 0.85, 0xffb050]);
      if (o.id === 'FOUNDRY' && o.job) lamps.push([o.x + 11, o.y - 14, 60, 1, 0xff7a20]);
    } else if (o.id === 'CRYS' && !o.stuck) lamps.push([o.x, o.y - 4, 16, 0.5, 0x60c0ff]);
    else if (o.fuse) lamps.push([o.x, o.y - 6, 26, 0.8, 0xffb040]);
  }
  for (const q of parts)
    if (q.k === 5) lamps.push([q.x, q.y, q.r * 5, 1, 0xffb060]);
    else if (q.k === 2 && q.l & 1) lamps.push([q.x, q.y, 22, 0.5, 0]);
  L.globalCompositeOperation = 'destination-out';
  for (const [x, y, r, a] of lamps) {
    L.globalAlpha = a;
    L.drawImage(glow, (x - r - vx) / 4, (y - r - vy) / 4, r / 2, r / 2);
  }
  L.globalAlpha = 1;
  g.imageSmoothingEnabled = true;
  g.drawImage(p.lc, 0, 0, cw2 * 4, ch2 * 4);
  g.globalCompositeOperation = 'lighter';
  let n = 0;
  for (const [x, y, r, a, c] of lamps)
    if (c && n++ < 26) {
      const R = r * 0.9;
      g.globalAlpha = 0.1 * a;
      g.drawImage(tinted(c), x - R - vx, y - R - vy, R * 2, R * 2);
    }
  g.globalAlpha = 1;
  g.globalCompositeOperation = 'source-over';
  g.imageSmoothingEnabled = false;
}
const tints = {};
const tinted = (c) => {
  if (tints[c]) return tints[c];
  const k = mkCanvas(64, 64),
    q = k.getContext('2d');
  q.drawImage(glow, 0, 0);
  q.globalCompositeOperation = 'source-in';
  q.fillStyle = css(c);
  q.fillRect(0, 0, 64, 64);
  return (tints[c] = k);
};

// ---------------------------------------------------------- drawing objects
const spr = (g, id, x, y) => {
  const s = SPR[id];
  g.drawImage(s.c, round(x - s.ox), round(y - s.oy));
};
function rot(g, id, x, y, a, sx = 1, sy = 1) {
  const s = SPR[id];
  g.save();
  g.translate(round(x), round(y));
  g.rotate(a);
  g.scale(sx, sy);
  g.drawImage(s.c, -s.ox, -s.oy);
  g.restore();
}
const ln = (g, x0, y0, x1, y1, c, w = 1) => {
  const n = max(1, ceil(max(abs(x1 - x0), abs(y1 - y0))));
  g.fillStyle = c;
  for (let i = 0; i <= n; i++) g.fillRect(round(lerp(x0, x1, i / n)), round(lerp(y0, y1, i / n)), w, w);
};
function cable(g, x0, y0, x1, y1, c, sag = 0.12) {
  const n = max(4, ceil(hypot(x1 - x0, y1 - y0) / 7)),
    s = min(30, hypot(x1 - x0, y1 - y0) * sag);
  let a = x0,
    b = y0;
  for (let i = 1; i <= n; i++) {
    const t = i / n,
      x = lerp(x0, x1, t),
      y = lerp(y0, y1, t) + s * 4 * t * (1 - t);
    ln(g, a, b, x, y, c);
    a = x;
    b = y;
  }
}
function drawMiner(g, c, x, y, ghost) {
  let n = c.act === 'hew' ? 'dig' : c.act,
    f = floor(c.ph);
  const h = held(c);
  if (n === 'walk') n = abs(c.vx) < 0.12 ? 'stand' : h ? 'carry' : 'walk';
  else if (n === 'jump') n = c.vy < 0.4 ? 'jump' : 'fall';
  else if (n === 'ride') n = 'stand';
  else if (n === 'throw' || n === 'punch') f = min(5, floor(c.at / 1.6));
  else if (n === 'rope') n = 'jump';
  else if (n === 'winch') n = 'scale';
  else if (n === 'drill') {
    const v = c.dr ? c.dr.v : 0;
    n = v > 0.5 ? 'drilld' : v < -0.5 ? 'drillu' : 'drill';
    f = floor(c.ph * 2);
  } else if (n === 'chop' || n === 'dig' || n === 'build') f = floor(c.ph * 2);
  if (n === 'stand' && tick - (c.toilT ?? -99) < 3 && FR.n[c.pose]) {
    n = c.pose; // busy with something that is not a building site
    f = floor(tick / 5);
  }
  if (n === 'stand') f = (tick + c.u * 13) % 60 < 30 ? 0 : 1;
  const q = FR.n[n] ? n : 'stand',
    i = FR.row[q] + (((f % FR.n[q]) + FR.n[q]) % FR.n[q]),
    S = FR.S,
    sh = FR.sheets[c.col % FR.sheets.length],
    right = c.dir > 0;
  if (c.shield > tick && frame % 6 < 3) return;
  if (c.act === 'tumble' || c.act === 'dead') {
    g.save();
    g.translate(round(x), round(y - (c.act === 'dead' ? 4 : 9)));
    g.rotate(c.act === 'dead' ? -(c.ang || 0) * c.dir : c.ang || 0);
    g.drawImage(sh, i * S, right ? 0 : S, S, S, -FR.FX, -FR.FY + 9, S, S);
    g.restore();
  } else g.drawImage(sh, i * S, right ? 0 : S, S, S, round(x) - (right ? FR.FX : S - FR.FX), round(y) - FR.FY, S, S);
  if (h && ['walk', 'jump', 'ride', 'rope', 'kneel'].includes(c.act))
    spr(g, h.id === 'MOP' ? 'MOP0' : h.id, x + c.dir * 6, y - 6 + (c.act === 'kneel' ? 3 : 0));
}
function charred(id, k) {
  // burnt copy of a tree, made once
  const q = id + '~' + ceil(k * 4);
  if (!SPR[q]) {
    const s = SPR[id],
      c = mkCanvas(s.w, s.h),
      g = c.getContext('2d');
    g.drawImage(s.c, 0, 0);
    g.globalCompositeOperation = 'source-atop';
    g.fillStyle = `rgba(24,20,22,${ceil(k * 4) * 0.21})`;
    g.fillRect(0, 0, s.w, s.h);
    SPR[q] = { ...s, c };
  }
  return q;
}
let P = null,
  VX = 0,
  VY = 0;
const DROPC = { [WATER]: '#8fc4f0', [LAVA]: '#ffb03a', [SNOW]: '#fff', [GRAVEL]: '#8f8d8a' };
function drawPile(g, bag, x, y, row, max) {
  let k = 0;
  for (const q in bag) {
    const s = SPR[q];
    if (s)
      for (let j = 0; j < bag[q] && k < max; j++, k++) {
        const r = floor(k / row);
        g.drawImage(s.c, round(x + (k % row) * 4 + r * 2 - s.ox), round(y - r * 4 - s.oy));
      }
  }
}
function drawBuilding(g, o, d, x, y) {
  const s = SPR[o.id];
  if (o.con < 100) {
    const hh = ceil((s.h * o.con) / 100);
    g.globalAlpha = 0.2;
    g.drawImage(s.c, round(x - s.ox), round(y - s.oy));
    g.globalAlpha = 1;
    g.drawImage(s.c, 0, s.h - hh, s.w, hh, round(x - s.ox), round(y - hh), s.w, hh);
    const L = round(x - d.w / 2),
      R = round(x + d.w / 2) - 2,
      T = round(y - max(16, hh + 6));
    for (const a of [L, R, round(x) - 1]) {
      g.fillStyle = '#6a4626';
      g.fillRect(a, T, 2, y - T);
      g.fillStyle = '#b98448';
      g.fillRect(a, T, 1, y - T);
    }
    for (let b = T + 3; b < y; b += 14) {
      g.fillStyle = '#8a5a30';
      g.fillRect(L - 2, b, R - L + 6, 2);
      g.fillStyle = '#c99a5c';
      g.fillRect(L - 2, b, R - L + 6, 1);
    }
    let k = 0;
    const left = siteLeft(o),
      n = Object.keys(left).length;
    for (const q in left) {
      spr(g, q, x - (n - 1) * 11 + k * 22 - 4, y - s.h * 0.4 - 16);
      P.labels.push([left[q], x - (n - 1) * 11 + k * 22 + 7 - VX, y - s.h * 0.4 - 17 - VY, '#fff', 1.1, 1]);
      k++;
    }
    return;
  }
  g.drawImage(s.c, round(x - s.ox), round(y - s.oy));
  if (d.room) drawRoomExtras(g, o, x, y);
  if (o.id === 'WINDMILL') {
    rot(g, 'SAILS', x, y - 43, o.spin || 0);
  } else if (o.id === 'SAWMILL') rot(g, 'SAW', x + 23, y - 14, o.sawA || 0);
  else if (o.id === 'HUT') {
    spr(g, 'FLAG' + (o.team ? 1 : 0), x - 22, y - 26);
  } else if (o.id === 'DEPOT') {
    const n = bagN(o.bag);
    drawPile(g, o.bag, x - 4, y - 5, 7, 21);
    if (n) P.labels.push([n, x + 11 - VX, y - d.h - 7 - VY, '#ffe9a0', 0.9, 1]);
  } else if (o.id === 'ELEVATOR') {
    const c = O(o.case);
    if (o.ropeTo && O(o.ropeTo)) {
      const h = O(o.ropeTo);
      ln(g, x, y - 46, h.x, h.y - 42, '#3a3036');
    }
    rot(g, 'WHEEL', x, y - 40, c ? c.y * 0.12 : 0);
    if (c) {
      const cy = lerp(c.py, c.y, alpha);
      g.fillStyle = '#3a3036';
      g.fillRect(round(x) - 4, round(y - 38), 1, max(0, cy - 28 - y + 38));
      g.fillRect(round(x) + 3, round(y - 38), 1, max(0, cy - 28 - y + 38));
      if (cy > y + 4) {
        for (const q of [-15, 14]) {
          g.fillStyle = '#4a3826';
          g.fillRect(round(x) + q, y, 1, cy - y);
        }
        for (let b = y + 20; b < cy - 32; b += 40) {
          g.fillStyle = '#6a4a2c';
          g.fillRect(round(x) - 15, b, 30, 2);
        }
      }
    }
  } else if (o.id === 'CRUSHER') drawCrusher(g, o, x, y);
  else if (o.id === 'PUMP' && o.busy && o.pow) {
    g.fillStyle = '#e8eef8';
    g.fillRect(round(x) - 6, round(y - 27 + sin(o.stroke) * 3), 3, 5);
  }
  if (d.use && o.con >= 100 && o.busy && !o.pow && tick % 40 < 26) {
    g.fillStyle = '#ffdf4a';
    const X = round(x),
      Y = round(y - d.h - 9);
    g.fillRect(X, Y, 2, 4);
    g.fillRect(X - 1, Y + 3, 3, 1);
    g.fillRect(X - 1, Y + 4, 2, 4);
  }
}
let alpha = 1;
function drawView(p) {
  const g = p.g,
    night = nightness(),
    sh = p.shake ? p.shake : 0,
    vx = floor(p.cam.x + (sh ? rr2(sh) : 0)),
    vy = floor(p.cam.y + (sh ? rr2(sh) : 0)),
    vw = p.vw,
    vh = p.vh;
  g.imageSmoothingEnabled = false;
  p.labels = [];
  P = p;
  VX = vx;
  VY = vy;
  drawSky(g, p, night);
  g.save();
  g.translate(-vx, -vy);
  const vis = (x, y, r) => x > vx - r && x < vx + vw + r && y > vy - r && y < vy + vh + r;
  g.restore();
  drawLand(g, vx, vy, vw, vh);
  if (vy + vh > H) {
    g.fillStyle = '#15111a';
    g.fillRect(0, H - vy, vw, vy + vh - H);
  }
  g.save();
  g.translate(-vx, -vy);
  for (const d of decos) if (vis(d[0], d[1], 20)) spr(g, d[2], d[0], d[1]);
  const L = [[], [], [], [], []];
  for (const o of objs) {
    if (o.gone || o.cont || (o.stuck && !knownAt(o.x, o.y - 3))) continue;
    const d = DEF[o.id];
    const X = lerp(o.px ?? o.x, o.x, alpha),
      Y = lerp(o.py ?? o.y, o.y, alpha),
      far = abs(o.x - (o.px ?? o.x)) > 40 || abs(o.y - (o.py ?? o.y)) > 40;
    o.dx = far ? o.x : X;
    o.dy = far ? o.y : Y;
    if (d.kind !== 'chunk' && o.id !== 'SLIDE' && !vis(o.x, o.y - 20, 80)) continue;
    L[
      { gear: 2, tree: 0, building: 1, case: 2, vehicle: 2, flyer: 2, digger: 2, item: 3, animal: 3, crew: 4, chunk: 3, meteor: 4 }[d.kind]
    ].push(o);
  }
  if (G.rails.length) drawRails(g, vx, vy, vw, vh);
  if (colony()) drawHalls(g, vis);
  for (const o of L[0]) {
    const n = 'TREE' + (o.k || 0),
      j = o.shake ? (o.shake-- & 1 ? 1 : -1) : 0;
    const n2 = o.char ? charred(n, o.char) : n;
    if (o.fall || o.con < 1) rot(g, n2, o.dx + j, o.dy, o.ang || 0, o.con, o.con);
    else spr(g, n2, o.dx + j, o.dy);
  }
  for (const o of L[1]) drawBuilding(g, o, D(o), o.dx, o.dy);
  for (const [a, b] of G.lines) {
    const u = O(a),
      v = O(b);
    if (u && v) {
      const live = u.pow && v.pow;
      if (cableWay(g, u, v, live ? '#2c2a36' : '#5a5560')) continue;
      cable(g, u.x, u.y - D(u).h * 0.82, v.x, v.y - D(v).h * 0.82, live ? '#2c2a36' : '#5a5560');
      if (live && (u.busy || v.busy)) {
        const t = (frame % 60) / 60;
        g.fillStyle = '#ffe98a';
        const s = min(30, hypot(v.x - u.x, v.y - u.y) * 0.12);
        g.fillRect(round(lerp(u.x, v.x, t)), round(lerp(u.y - D(u).h * 0.82, v.y - D(v).h * 0.82, t) + s * 4 * t * (1 - t)), 2, 2);
      }
    }
  }
  for (const o of objs)
    if (o.id === 'PUMP' && ready(o))
      for (const e of [O(o.in), O(o.out)])
        if (e) {
          const c = e.cont ? O(e.cont) : e;
          if (c)
            cable(
              g,
              o.x + (e.id === 'INTAKE' ? -9 : 11),
              o.y - 8,
              c.x,
              c.y - (e.cont ? 10 : 8),
              e.id === 'INTAKE' ? '#4a5f8c' : '#9a6a2a',
              0.2,
            );
        }
  for (const o of L[2]) {
    if (D(o).kind === 'gear') drawGear(g, o);
    else if (o.id === 'CASE') {
      if (o.tail) drawRope(g, o);
      spr(g, 'CASE', o.dx, o.dy + 3);
      if (o.load) drawPile(g, o.load, o.dx - 10, o.dy, 6, 17);
    } else if (o.id === 'TRAIN') drawTrain(g, o);
    else if (o.id === 'TRUNK') rot(g, 'TRUNK', o.dx, o.dy - 3, (o.ang || 0) + PI / 2, 0.9, 0.9);
    else if (o.id === 'LORRY') {
      g.save();
      g.translate(round(o.dx), round(o.dy));
      g.rotate(o.ang || 0);
      const n = bagN(o.bag);
      let k = 0;
      for (const q in o.bag)
        for (let j = 0; j < o.bag[q] && k < 14; j++, k++) {
          const s = SPR[q];
          if (s) g.drawImage(s.c, -12 + (k % 7) * 3 - s.ox + 3, -15 - floor(k / 7) * 3 - s.oy + 4 - (n > 20 ? 2 : 0));
        }
      const s = SPR.LORRY;
      g.drawImage(s.c, -s.ox, -s.oy - 3);
      g.restore();
      for (const a of [-8, 8]) rot(g, 'ROLLER', o.dx + a * cos(o.ang || 0), o.dy - 4 + a * sin(o.ang || 0), o.roll || 0);
    } else if (o.id === 'CATAPULT') {
      const dir = o.dir || 1,
        a = o.cool ? lerp(-1.9, -0.1, clamp((26 - o.cool) / 26, 0, 1)) : -0.1;
      g.save();
      g.translate(round(o.dx), round(o.dy));
      g.rotate(o.ang || 0);
      g.scale(dir, 1);
      const s = SPR.CATAPULT,
        m = SPR.ARM;
      g.save();
      g.translate(8, -13);
      g.rotate(PI - a * -1);
      g.drawImage(m.c, -m.ox, -m.oy);
      g.restore();
      g.drawImage(s.c, -s.ox, -s.oy - 3);
      g.restore();
      for (const q of [-9, 9]) rot(g, 'ROLLER', o.dx + q, o.dy - 4, o.roll || 0);
    } else if (o.id === 'BLIMP') {
      g.save();
      g.translate(round(o.dx), round(o.dy - 30));
      g.rotate((o.ang || 0) * 0.4);
      g.scale(o.dir < 0 ? -1 : 1, 1);
      const s = SPR.BLIMP;
      g.drawImage(s.c, -s.ox, -s.oy + 30);
      g.fillStyle = '#c9ccd6';
      const r = abs(sin(frame * 0.5)) * 9;
      g.fillRect(-26, 26 - r, 2, r * 2);
      g.restore();
    } else if (o.id === 'MOLE') {
      g.save();
      g.translate(round(o.dx), round(o.dy - 10));
      g.scale((o.dir || 1) < 0 ? -1 : 1, 1);
      g.rotate((o.ang || 0) * (o.dir || 1));
      const s = SPR.MOLE;
      g.drawImage(s.c, -s.ox, -s.oy + 10);
      g.restore();
    }
  }
  if (gear.length) drawWires(g);
  if (colony()) drawMarks(g);
  for (const o of L[3]) {
    const d = D(o);
    if (o.id === 'CHUNK') {
      g.drawImage(o.spr, round(o.dx) + (o.jig || 0), round(o.dy));
      continue;
    }
    if (d.kind === 'animal') {
      const f = o.id === 'BAT' ? (o.hang ? 0 : floor(frame / 4) % 3) : floor(frame / 8) % 3,
        l = o.id === 'BAT' ? false : (o.dir || 1) < 0;
      if (l) rot(g, o.id + f, o.dx, o.dy, 0, -1, 1);
      else if (o.id === 'BAT' && o.hang) rot(g, 'BAT0', o.dx, o.dy, PI);
      else spr(g, o.id + f, o.dx, o.dy);
      continue;
    }
    if (o.id === 'MOP') {
      const f = o.rest || o.stuck ? 0 : 1;
      if ((o.dir || 1) < 0) rot(g, 'MOP' + f, o.dx, o.dy, 0, -1, 1);
      else spr(g, 'MOP' + f, o.dx, o.dy);
      continue;
    }
    if (!o.rest && !o.stuck && abs(o.vx) > 0.6 && d.mass < 20) {
      const s = SPR[o.id];
      g.save();
      g.translate(round(o.dx), round(o.dy - s.h / 2));
      g.rotate(((o.x + o.y) * 0.12) % TAU);
      g.drawImage(s.c, -s.w / 2, -s.h / 2);
      g.restore();
    } else if (SPR[o.id]) spr(g, o.id, o.dx, o.dy);
  }
  for (const o of L[4]) {
    if (o.id === 'METEOR') {
      rot(g, 'METEOR', o.dx, o.dy, o.r || 0);
      continue;
    }
    if (o.inside || (o.act === 'ride' && O(o.tgt) && O(o.tgt).id === 'MOLE')) continue;
    if (o.rope) ln(g, o.dx, o.dy - 13, o.rope.x, o.rope.y, '#c9a468');
    const h = held(o);
    if (h && h.id === 'LINE' && h.a && O(h.a)) cable(g, O(h.a).x, O(h.a).y - D(O(h.a)).h * 0.82, o.dx, o.dy - 9, '#3a3644');
    drawMiner(g, o, o.dx, o.dy);
  }
  for (const q of drops) {
    g.fillStyle = DROPC[q.m] || '#d9bf83';
    if (vis(q.x, q.y, 4)) g.fillRect(round(q.x), round(q.y), q.m === LAVA ? 2 : 1, q.m === SNOW ? 1 : 2);
  }
  for (const q of parts) {
    if (!vis(q.x, q.y, 60)) continue;
    const x = round(q.x),
      y = round(q.y);
    if (q.k === 0 || q.k === 3) {
      const c = q.c;
      g.fillStyle = `rgb(${c & 255},${(c >> 8) & 255},${(c >> 16) & 255})`;
      g.fillRect(x, y, 1 + (q.l > 26 ? 1 : 0), 1);
    } else if (q.k === 1) {
      const s = SPR['SMOKE' + clamp(q.s + (q.l < 50 ? 1 : 0), 0, 5)];
      g.globalAlpha = min(0.75, q.l / 70);
      g.drawImage(s.c, x - s.ox, y - s.oy);
      g.globalAlpha = 1;
    } else if (q.k === 2) {
      g.globalAlpha = min(1, q.l / 7);
      spr(g, 'FLAME' + ((q.f + floor(q.l / 4)) & 3), x, y);
      g.globalAlpha = 1;
    } else if (q.k === 5) {
      g.globalAlpha = q.l / q.m;
      g.drawImage(tinted(0xffe9a0), x - q.r, y - q.r, q.r * 2, q.r * 2);
      g.drawImage(glow, x - q.r * 0.6, y - q.r * 0.6, q.r * 1.2, q.r * 1.2);
      g.globalAlpha = 1;
    } else if (q.k === 8) {
      if (q.l <= q.m) {
        const t = 1 - q.l / q.m,
          X = round(lerp(q.x, q.x1, t)),
          Y = round(lerp(q.y, q.y1, t));
        g.fillStyle = '#3a3036';
        g.fillRect(X, Y - 2, 1, 6);
        g.fillStyle = '#5f3c22';
        g.fillRect(X - 6, Y + 4, 13, 7);
        g.fillStyle = '#a9743f';
        g.fillRect(X - 5, Y + 5, 11, 5);
        if (SPR[q.id]) {
          spr(g, q.id, X - 2, Y + 6);
          spr(g, q.id, X + 3, Y + 6);
        }
      }
    } else if (q.k === 6) {
      g.fillStyle = '#bfe4ff';
      g.fillRect(x, y, 2, 2);
    } else if (q.k === 7) {
      for (let i = 1; i < q.pts.length; i++) {
        ln(g, q.pts[i - 1][0], q.pts[i - 1][1], q.pts[i][0], q.pts[i][1], '#ffffff', q.l > 5 ? 2 : 1);
      }
    }
  }
  if (G.rain > 0.05) {
    const n = G.rain * 70 * (vw / 400);
    g.fillStyle = G.S.cold ? '#ffffffc0' : '#b9d6f080';
    for (let i = 0; i < n; i++) {
      const x = vx + ((hash(i, frame >> 1, 3) * vw) | 0),
        y = vy + ((hash(i, frame >> 1, 4) * vh) | 0);
      if (!under(x, y) && matAt(x, y) === AIR) g.fillRect(x, y, 1, G.S.cold ? 1 : 5);
    }
  }
  g.restore();
  drawDark(g, p, vx, vy, night);
  g.save();
  g.translate(-vx, -vy);
  if (waves.length) drawWaves(g);
  // Labels stay readable in the dark.
  const me0 = O(p.cur);
  const text = (t, x, y, c, s = 1, a = 1) => p.labels.push([t, x - vx, y - vy, c, s, a]);
  for (const o of objs)
    if (o.id === 'CREW' && !o.gone && !o.inside && vis(o.x, o.y, 30)) {
      if (o.act !== 'dead' && (G.melee ? o.team !== p.team : o === me0 ? o.mark > tick : false))
        text(o.name, o.dx, o.dy - 26, G.melee ? css(SHIRT[o.col]) : '#fff');
      if (o !== me0 && o.hp < 95 && o.act !== 'dead') {
        g.fillStyle = '#1a1014';
        g.fillRect(round(o.dx) - 8, round(o.dy) - 25, 16, 3);
        g.fillStyle = '#e2453a';
        g.fillRect(round(o.dx) - 7, round(o.dy) - 24, (14 * o.hp) / 100, 1);
      }
      if (o.fed !== undefined && o !== me0) drawThought(g, o, o.dx, o.dy);
      if (o.msg && tick - o.msgT < 80 && o.team === p.team) text(o.msg, o.dx, o.dy - 30, '#fff2c8');
    }
  if (
    me0 &&
    alive(me0) &&
    !me0.inside &&
    !demo &&
    tick % 44 < 34 &&
    objs.some((o) => o.id === 'CREW' && o !== me0 && alive(o) && !o.inside && hypot(o.x - me0.x, o.y - me0.y) < 60)
  ) {
    const x = round(me0.dx),
      y = round(me0.dy) - 25 - (me0.mark > tick ? 10 : 0);
    g.fillStyle = '#ffdf4a';
    g.fillRect(x - 2, y - 3, 5, 1);
    g.fillRect(x - 1, y - 2, 3, 1);
    g.fillRect(x, y - 1, 1, 1);
  }
  for (const q of parts) if (q.k === 4 && vis(q.x, q.y, 40)) text(q.t, q.x, q.y, q.c, 1.1, min(1, q.l / 16));
  if (me0 && me0.charge > 8) {
    const pw = 1 + ((me0.charge - 8) / 32) * 0.9;
    for (const [x, y] of throwArc(me0, pw)) dot2(g, x, y);
  }
  if (me0 && alive(me0) && !me0.inside && !demo) {
    const k = ctxItem(me0);
    if (k && k.a === 'drill') for (let q = 1; q < 4; q++) dot2(g, k.at.x + k.at.u * q * 4, k.at.y + k.at.v * q * 4);
  }
  if (me0 && O(me0.tgt) && O(me0.tgt).id === 'CATAPULT') {
    const v = O(me0.tgt),
      a = v.aim ?? 0.9,
      d = v.dir || 1;
    const ax = d * cos(a) * 6.4;
    let x = v.x + d * 6,
      y = v.y - 22,
      ay = -sin(a) * 6.4;
    g.fillStyle = '#fff6c8';
    for (let k = 0; k < 100; k++) {
      ay += GRAV;
      x += ax;
      y += ay;
      if (solid(x, y)) break;
      if (k % 3 === 0) dot2(g, x, y);
    }
  }
  if (p.span && me0 && me0.act === 'walk' && held(me0) && held(me0).id !== 'LOAM') drawPlan(g, me0, p);
  if (me0 && me0.act === 'walk' && !me0.inside && !demo && held(me0) && held(me0).id === 'PROP') {
    const s = propSpot(me0);
    if (s) {
      g.globalAlpha = 0.6;
      drawPost(g, s.x, s.a, s.b);
      g.globalAlpha = 1;
    }
  }
  if (p.span && me0 && me0.act === 'walk' && held(me0) && held(me0).id === 'LOAM') {
    const q = spanPlan(me0, p.span.t);
    if (!spanBad(q)) {
      g.globalAlpha = 0.75;
      for (const [x, y] of q.P)
        for (let k = 0; k < 5; k++)
          if (!SOLID[matAt(x, y + k)]) {
            g.fillStyle = k ? '#b98448' : q.end === 'land' ? '#8dff7a' : '#ffcf4a';
            g.fillRect(x, y + k, 2, 1);
          }
      g.globalAlpha = 1;
      const e = q.P[q.P.length - 1];
      if (e) dot2(g, e[0], e[1] - 3);
    }
  }
  if (p.place && me0) {
    const s = SPR[p.place],
      x = round(me0.x),
      y = floor(me0.y),
      bad = placeProblem(p.place, x, y);
    g.globalAlpha = 0.62;
    g.drawImage(s.c, x - s.ox, y - s.oy);
    if (p.place === 'WINDMILL') rot(g, 'SAILS', x, y - 43, 0.3);
    g.globalAlpha = 0.35;
    g.fillStyle = bad ? '#ff3a2a' : '#5aff7a';
    g.fillRect(x - DEF[p.place].w / 2, y - DEF[p.place].h, DEF[p.place].w, DEF[p.place].h);
    g.globalAlpha = 1;
  }
  if (G.id === 'first' && G.tut < TUTOR.length && !demo && me0) {
    const a = TUTOR[G.tut].at,
      x = a[0],
      y = (a[1] || topY(x)) - 34 + sin(frame * 0.12) * 3,
      X = clamp(x, vx + 14, vx + vw - 14),
      Y = clamp(y, vy + 60, vy + vh - 30);
    g.fillStyle = '#120c10';
    if (X === x && Y === y) {
      for (let k = 0; k < 7; k++) g.fillRect(round(X) - 6 + k, round(Y) + k - 1, 13 - k * 2, 2);
      g.fillRect(round(X) - 3, round(Y) - 8, 7, 8);
      g.fillStyle = '#ffdf4a';
      for (let k = 0; k < 5; k++) g.fillRect(round(X) - 4 + k, round(Y) + k, 9 - k * 2, 1);
      g.fillRect(round(X) - 2, round(Y) - 7, 5, 7);
    } else {
      const an = atan2(y - Y, x - X);
      g.save();
      g.translate(round(X), round(Y));
      g.rotate(X === x ? (y > Y ? PI / 2 : -PI / 2) : an);
      g.fillRect(-9, -3, 9, 7);
      for (let k = 0; k < 7; k++) g.fillRect(k - 1, -6 + k, 2, 13 - k * 2);
      g.fillStyle = '#ffdf4a';
      g.fillRect(-8, -2, 8, 5);
      for (let k = 0; k < 5; k++) g.fillRect(k, -4 + k, 1, 9 - k * 2);
      g.restore();
    }
  }
  g.restore();
  if (p.red) {
    g.fillStyle = `rgba(200,20,10,${p.red * 0.045})`;
    g.fillRect(0, 0, vw, vh);
  }
}
const dot2 = (g, x, y) => {
  g.fillStyle = '#2a1a10';
  g.fillRect(round(x) - 1, round(y) - 1, 4, 4);
  g.fillStyle = '#ffdf4a';
  g.fillRect(round(x), round(y), 2, 2);
};
const rr2 = (n) => (Math.random() - 0.5) * n;
function drawMap(p) {
  const r = p.rect,
    k = min((r.w * 0.86) / W, (r.h * 0.74) / H),
    w = W * k,
    h = H * k,
    x = r.x + (r.w - w) / 2,
    y = r.y + (r.h - h) / 2 + r.h * 0.03;
  ctx.fillStyle = '#1a1216f0';
  ctx.fillRect(x - 8, y - 8, w + 16, h + 16);
  ctx.fillStyle = '#7fa4c4';
  ctx.fillRect(x, y, w, h);
  ctx.imageSmoothingEnabled = true;
  for (let cy = 0; cy < ch; cy++)
    for (let cx = 0; cx < cw; cx++) {
      const q = chunks[cx + cy * cw];
      if (q.d || !q.c) flushChunk(q, cx, cy);
      const sw = min(CS, W - cx * CS),
        sh = min(CS, H - cy * CS);
      ctx.drawImage(q.c, 0, 0, sw, sh, x + cx * CS * k, y + cy * CS * k, sw * k + 0.6, sh * k + 0.6);
    }
  if (veil) ctx.drawImage(fogMap(), x, y, fog.width * 10 * k, fog.height * 10 * k);
  if (deepMode()) {
    const f = max(10, r.z * 5);
    ctx.font = `700 ${round(f)}px "Trebuchet MS", Verdana, sans-serif`;
    ctx.textAlign = 'left';
    ctx.lineJoin = 'round';
    ctx.lineWidth = f * 0.3;
    ctx.strokeStyle = '#120c10';
    G.S.layers.forEach((q, i) => {
      const Y = y + (i ? q.y : G.S.level) * k;
      if (i) {
        ctx.fillStyle = '#fff6c850';
        ctx.fillRect(x, Y, w, max(1, r.z * 0.4));
      }
      const t = i > G.deepest ? '?' : q.name + veinCount(i);
      ctx.strokeText(t, x + 6, Y + f * 1.25);
      ctx.fillStyle = i > G.deepest ? '#b9b0a4' : '#fff2c8';
      ctx.fillText(t, x + 6, Y + f * 1.25);
    });
    ctx.textAlign = 'center';
    const mark = (t, q, c) => {
      const X = x + q.x * k,
        Y = y + q.y * k + f * 0.35;
      ctx.fillStyle = c;
      ctx.strokeText(t, X, Y);
      ctx.fillText(t, X, Y);
    };
    for (const q of G.gaps || []) if (q.seen) mark('gap', q, '#8dff7a');
    for (const q of G.lodes || []) if (q.found) mark(MATNAME[q.m], q, '#ffdf4a');
  }
  const dot = (o, c, s) => {
      ctx.fillStyle = '#120c10';
      ctx.fillRect(x + o.x * k - s - 1, y + (o.y - 6) * k - s - 1, s * 2 + 2, s * 2 + 2);
      ctx.fillStyle = c;
      ctx.fillRect(x + o.x * k - s, y + (o.y - 6) * k - s, s * 2, s * 2);
    },
    u = max(2, r.z * 0.8);
  for (const o of objs) {
    if (o.cont) continue;
    const d = D(o);
    if (d.room) continue;
    if (d.kind === 'building') dot(o, '#ffb03a', u * 1.2);
    else if (d.kind === 'vehicle' && o.id !== 'TRUNK') dot(o, '#c9ccd6', u);
    else if (d.kind === 'flyer' || d.kind === 'digger') dot(o, '#e6d6b0', u);
    else if (o.id === 'MOP') dot(o, '#ffd9a0', u * 0.8);
    else if (o.id === 'CREW' && alive(o)) dot(o, o.u === p.cur ? '#ffff6a' : css(SHIRT[o.col]), u * 1.1);
  }
}

// ------------------------------------------------------------- main loop
function stepCam(p) {
  const c = O(p.cur);
  if (!c) return;
  const b = c.inside && O(c.inside),
    port = p.vh > p.vw,
    off = TOUCH && !demo ? (port ? p.vh * 0.1 : p.vh * 0.05) : 0,
    look = (c.in.y || 0) * (c.act === 'walk' && !c.in.x ? 26 : 8);
  const tx = (b ? b.x : c.x) - p.vw / 2 + c.dir * 14,
    ty = (b ? b.y : c.y) - 14 - p.vh / 2 + off + look;
  p.cam.x += (tx - p.cam.x) * 0.11;
  p.cam.y += (ty - p.cam.y) * 0.13;
  p.cam.x = W < p.vw ? (W - p.vw) / 2 : clamp(p.cam.x, 0, W - p.vw);
  p.cam.y = clamp(p.cam.y, -90, max(-90, H - p.vh + (TOUCH && !demo ? p.vh * 0.22 : 12)));
  if (p.shake) {
    p.shake *= 0.88;
    if (p.shake < 0.4) p.shake = 0;
  }
  if (p.red) p.red--;
}
function loop(t) {
  requestAnimationFrame(loop);
  if (!last) last = t;
  const dt = min(200, t - last);
  last = t;
  if (!G) return;
  frame++;
  fps = lerp(fps, 1000 / max(1, dt), 0.05);
  readPads();
  const run = !UI.modal || demo;
  if (run) {
    acc += dt;
    let n = 0;
    while (acc >= 28 && n++ < 6) {
      acc -= 28;
      if (demo) demoStep();
      else for (const p of G.players) feed(p);
      stepGame();
      for (const p of G.players) {
        p.ox = p.cam.x;
        p.oy = p.cam.y;
        stepCam(p);
      }
      if (!demo && tick % 2000 === 0) saveGame();
      if (UI.modal && !demo) break;
    }
    if (n > 6) acc = 0;
  }
  alpha = run ? acc / 28 : 1;
  render();
  if (frame % 5 === 0) UI.hud();
  if (frame % 20 === 0) Sound.ambience();
}
function render() {
  if (G.players.length > 1) {
    ctx.fillStyle = '#120c10';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  for (const p of G.players) {
    const r = p.rect;
    if (!r) continue;
    drawView(p);
    ctx.save();
    ctx.beginPath();
    ctx.rect(r.x, r.y, r.w, r.h);
    ctx.clip();
    ctx.imageSmoothingEnabled = false;
    const fx = p.cam.x - floor(p.cam.x),
      fy = p.cam.y - floor(p.cam.y);
    ctx.drawImage(p.cv, r.x - round(fx * r.z), r.y - round(fy * r.z), p.vw * r.z, p.vh * r.z);
    const u = max(12 * (devicePixelRatio || 1), r.z * 4.7);
    ctx.textAlign = 'center';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#120c10';
    ctx.lineWidth = max(3, u * 0.28);
    for (const [t, x, y, c, s, a] of p.labels) {
      ctx.font = `700 ${round(u * s)}px "Trebuchet MS", Verdana, sans-serif`;
      const w = ctx.measureText(t).width / 2 + 6,
        X = clamp((x - fx) * r.z, w, max(w, r.w - w)) + r.x,
        Y = (y - fy) * r.z + r.y;
      ctx.globalAlpha = a;
      ctx.strokeText(t, X, Y);
      ctx.fillStyle = c;
      ctx.fillText(t, X, Y);
    }
    ctx.globalAlpha = 1;
    ctx.restore();
    if (UI.mapOn && !demo) drawMap(p);
    if (PLAN.on) drawPlanner(p);
    if (demo) break;
  }
}
function startDemo() {
  demo = true;
  newGame('vale', { players: 1, plus: true, seed: 0 });
  G.time = 0.3;
  const L = objs.filter((c) => c.id === 'CREW');
  L.forEach((c, i) => (c.job = ['mine', 'chop', 'haul'][i % 3]));
  resize();
  G.players[0].cam.x = 420;
}
function demoStep() {
  const p = G.players[0],
    L = objs.filter((c) => c.id === 'CREW' && alive(c));
  if (!L.length) return;
  if (!p.dt || tick > p.dt) {
    p.dt = tick + 520;
    p.watch = pick(L).u;
  }
  const c = O(p.watch) || L[0];
  p.cur = 0;
  const tx = c.x - p.vw / 2,
    ty = c.y - 20 - p.vh * 0.62;
  p.cam.x += clamp((tx - p.cam.x) * 0.02, -1.4, 1.4);
  p.cam.y += clamp((ty - p.cam.y) * 0.02, -1.2, 1.2);
  p.cam.x = clamp(p.cam.x, 0, max(0, W - p.vw));
  p.cam.y = clamp(p.cam.y, -90, H - p.vh);
  if (tick > 16000) startDemo();
}
function begin(id) {
  demo = false;
  UI.mapOn = false;
  newGame(id, { players: SCEN[id].solo ? 1 : SET.players, plus: SET.plus });
  resize();
  UI.build();
  acc = 0;
  last = 0;
}

// ------------------------------------------------------------ save, load
function pack(a) {
  const out = [];
  let i = 0;
  while (i < a.length) {
    const v = a[i];
    let n = 1;
    while (i + n < a.length && a[i + n] === v) n++;
    i += n;
    out.push(v);
    while (n > 127) {
      out.push((n & 127) | 128);
      n >>= 7;
    }
    out.push(n);
  }
  let s = '';
  for (let k = 0; k < out.length; k += 8192) s += String.fromCharCode.apply(null, out.slice(k, k + 8192));
  return btoa(s);
}
function unpack(s, a) {
  const b = atob(s);
  let i = 0,
    k = 0;
  while (k < b.length) {
    const v = b.charCodeAt(k++);
    let n = 0,
      q = 0,
      c;
    do {
      c = b.charCodeAt(k++);
      n |= (c & 127) << q;
      q += 7;
    } while (c & 128);
    a.fill(v, i, i + n);
    i += n;
  }
  return i === a.length;
}
function saveGame() {
  if (!G || demo || G.melee || (G.over && G.over !== 1)) return false;
  const skip = new Set(['px', 'py', 'dx', 'dy', 'path', 'in', 'spr', 'foot', 'task']),
    L = objs
      .filter((o) => !o.gone && o.id !== 'METEOR')
      .map((o) => {
        const c = {};
        for (const k in o) if (!skip.has(k)) c[k] = k === 'inv' ? o.inv.map((i) => i.u) : k === 'm' && o.id === 'CHUNK' ? pack(o.m) : o[k];
        return c;
      });
  const g = {};
  for (const k of Object.keys(G)) if (!['players', 'goals', 'log', 'S'].includes(k)) g[k] = G[k];
  g.done = G.goals.map((q) => q.done || 0);
  g.cur = G.players.map((p) => p.cur);
  const ok = store('save:' + G.id, { g, L, tick, uidN, decos, w: W, h: H, mat: pack(mat), bg: pack(bg) });
  if (ok) store('has:' + G.id, 1);
  return ok;
}
function loadGame(id) {
  const s = store('save:' + id);
  if (!s || !s.mat) return false;
  try {
    demo = false;
    const S = SCEN[id];
    S.seed = s.g.seed;
    allocLand(s.w, s.h);
    layerPaint(S);
    setVeil(S, s.g.hide);
    if (!unpack(s.mat, mat) || !unpack(s.bg, bg)) throw 0;
    objs = [];
    byId = new Map();
    plats = [];
    parts = [];
    drops = [];
    burning = [];
    burnT.clear();
    decos = s.decos;
    tick = s.tick;
    uidN = s.uidN;
    for (const o of s.L) {
      o.px = o.x;
      o.py = o.y;
      if (o.id === 'CREW') o.in = blankIn();
      if (o.id === 'CHUNK') {
        const m = new Uint8Array(o.cw * o.chh);
        if (!unpack(o.m, m)) throw 0;
        Object.assign(o, { m }, chunkLooks(m, o.cw, o.chh, o.x, o.y0));
      }
      objs.push(o);
      byId.set(o.u, o);
      if (o.id === 'CASE') plats.push(o);
    }
    for (const o of objs) if (o.inv) o.inv = o.inv.map(O).filter(Boolean);
    const { done, cur, ...g } = s.g;
    G = Object.assign(Object.create(GAME), newState(), g, {
      log: [],
      players: cur.map((u, i) => ({ i, team: 0, cur: u, cam: { x: 0, y: 0 }, vw: 400, vh: 240, menu: null, place: null })),
    });
    Object.defineProperty(G, 'S', { value: S, enumerable: false });
    G.goals = S.goals();
    G.goals.forEach((q, i) => (q.done = done[i]));
    pathInit();
    SL = null;
    slVer = -1;
    for (const o of objs) if (D(o).kind === 'building' && !o.gone) layBed(o);
    sortGear(); // saves from before there were foundations
    for (let i = 0; i < N; i++)
      if (MOVER[mat[i]] && !SOLID[mat[i]]) {
        act[i] = 1;
        qa[qn++] = i;
      }
    UI.mapOn = false;
    resize();
    UI.build();
    for (const p of G.players) {
      const c = O(p.cur);
      if (c && c.inside) UI.building(p, c, O(c.inside));
    }
    acc = 0;
    last = 0;
    return true;
  } catch (e) {
    console.error(e);
    store('has:' + id, null);
    UI.title();
    return false;
  }
}
function boot() {
  buildTextures();
  spriteItems();
  buildCrewSprites();
  spriteTrees();
  spriteFx();
  spriteBuildings();
  buildSkyArt();
  UI.init();
  UI.title();
  requestAnimationFrame(loop);
  const l = document.getElementById('load');
  if (l) l.remove();
}
setTimeout(boot, 30);
