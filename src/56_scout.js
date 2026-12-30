// ------------------------------------------------------------ looking for ore
// Deep Claim does not show what lies in the ground. Everybody sees a few metres into it, a blast
// shows a little more, and whoever knocks and listens hears where the big veins are.

const EYE = 48, // how far into the ground somebody sees
  SHAFT = 66, // and what a cage shows on its way down
  EAR = 120, // how much of it a knock shows
  HEAR = 800, // how far off a big vein still answers
  HOLLOW = 420; // and a gap in the granite
let waves = [], // echoes on their way
  told = {}; // where a kind of ore was called out last
function setVeil(S, on) {
  const memo = on && S.looks ? new Uint8Array(S.w * S.h) : null; // the painter asks for the same cell again and again
  veil = memo && ((x, y) => memo[x + y * S.w] || (memo[x + y * S.w] = S.looks(x, y)));
  waves = [];
  told = {};
}

// ---- what gets known
function reveal(cx, cy, r) {
  // returns the ore that came to light: how many cells, and the sum of where they are
  const got = {},
    x0 = max(0, floor(cx - r)),
    x1 = min(W - 1, ceil(cx + r)),
    y0 = max(0, floor(cy - r)),
    y1 = min(H - 1, ceil(cy + r)),
    inner = (r - 7) ** 2;
  let n = 0;
  for (let y = y0; y <= y1; y++)
    for (let x = x0; x <= x1; x++) {
      const i = x + y * W;
      if (bg[i] !== 1) continue; // sky, or known already
      const d2 = (x - cx) ** 2 + (y - cy) ** 2;
      if (d2 > inner && d2 > (r - 7 * hash(x >> 1, y >> 1)) ** 2) continue; // no hard edge
      bg[i] |= KNOWN;
      n++;
      const m = mat[i];
      if (!TREASURE[m]) continue;
      const q = (got[m] = got[m] || { n: 0, x: 0, y: 0 });
      q.n++;
      q.x += x;
      q.y += y;
    }
  if (n) {
    landVer++;
    dirtyRect(x0, y0, x1, y1);
  }
  return got;
}
function tell(got) {
  // call out what came to light, but not every few steps along the same vein
  for (const m in got) {
    const q = got[m],
      x = q.x / q.n,
      y = q.y / q.n,
      l = G.lodes.find((v) => v.m === pureOf(+m) && !v.found && abs(x - v.x) < v.rx * 1.3 && abs(y - v.y) < v.ry * 1.5);
    if (l) {
      l.hit += q.n;
      if (l.hit > 160) foundLode(l);
    }
    if (got[PURE[m]]) continue; // the ore itself is the better news
    if (q.n < 6 || (told[m] && hypot(told[m][0] - x, told[m][1] - y) < 300)) continue;
    told[m] = [x, y];
    note(x, y, MATNAME[m]);
    snd('gem', x, y, 0.6);
  }
}
function worthOf(l) {
  if (colony()) return 'Mark it in the plan and they will dig it out.';
  return `${l.mix ? 'Most of it is in the rock around it: worth a crusher, ' : 'That is worth '}rails and a train. It is on the map now.`;
}
function foundLode(l) {
  l.found = 1;
  G.banner = {
    t: `<b>A big vein: ${MATNAME[l.m].toLowerCase()}!</b> About ${round(l.n / 10) * 10} pieces. ${worthOf(l)}`,
    until: tick + 520,
    keep: tick + 200,
  };
  snd('goal');
}
const newsWaits = () => !!G.banner && G.banner.keep > tick; // a find stays up for a moment before the next message

// ---- echoes: a ring that runs out through the ground
function echo(x, y, R, by = 0) {
  if (veil) waves.push({ x, y, r: 8, R, by, finds: bigFinds() });
}
const canKnock = (c) => !!veil && G.isPlayer(c) && c.act === 'walk' && tick - (c.knockT ?? -99) > 40;
function knock(c) {
  c.knockT = tick;
  setAct(c, 'punch');
  sparks(c.x + c.dir * 9, c.y - 8, 4);
  snd('knock', c.x, c.y);
  snd('clink', c.x, c.y, 0.6);
  echo(c.x, c.y - 8, EAR, c.u);
}
function stepWaves() {
  for (const w of waves) {
    if (w.a !== undefined) {
      w.r -= 1.6;
      w.gone = w.r < 16;
      continue;
    }
    w.r = min(w.R, w.r + 5);
    if (w.r < w.R && tick % 3) continue;
    tell(reveal(w.x, w.y, w.r));
    if (w.r < w.R) continue;
    w.gone = 1;
    const c = O(w.by);
    if (c && alive(c)) answer(c, w);
  }
  waves = waves.filter((w) => !w.gone);
}
const storey = (y) => new Set((G.gaps || []).filter((q) => q.y < y).map((q) => q.y)).size; // granite swallows every sound
const nearestTo = (L, x, y, r) => {
  let b = null;
  for (const o of L) {
    const d = hypot(o.x - x, o.y - y);
    if (d < r) {
      r = d;
      b = o;
    }
  }
  return b;
};
function whereTo(dx, dy) {
  const side = dx < 0 ? 'to the left' : 'to the right';
  if (abs(dy) < max(30, abs(dx) * 0.5)) return side;
  if (abs(dx) < max(30, abs(dy) * 0.5)) return dy < 0 ? 'above me' : 'below me';
  return (dy < 0 ? 'up ' : 'down ') + side;
}
function answer(c, w) {
  // what comes back: the nearest big vein nobody has seen yet, and a gap in the granite
  const mine = G.lodes.filter((l) => storey(l.y) === storey(w.y)),
    l = nearestTo(
      mine.filter((q) => !q.found),
      w.x,
      w.y,
      HEAR,
    ),
    gap = nearestTo(
      gapsAt(w.y).filter((q) => !q.seen),
      w.x,
      w.y,
      HOLLOW,
    );
  if (gap) {
    gap.seen = 1;
    say(
      c.team,
      `It sounds hollow: a gap in the granite, ${round(abs(gap.x - w.x) / 10)} m ${gap.x < w.x ? 'to the left' : 'to the right'}`,
    );
  }
  if (bigFinds() > w.finds) return sayC(c, 'There it is!');
  if (!l) return sayC(c, mine.length && mine.every((q) => q.found) ? 'No more big veins on this level.' : 'Nothing big in reach.');
  const m = max(0, hypot(l.x - w.x, l.y - w.y) - l.rx * 0.6) / 10;
  sayC(c, `Something big ${whereTo(l.x - w.x, l.y - w.y)}, ${m < 12 ? 'very close!' : m < 30 ? 'not far.' : 'far off.'}`);
  waves.push({ x: w.x, y: w.y, r: 78, a: atan2(l.y - w.y, l.x - w.x) });
  snd('knock', c.x, c.y, 0.4);
}

function stepScout() {
  if (!veil) return;
  stepWaves();
  for (const o of objs) {
    if ((tick + o.u) % 5 || o.gone) continue;
    if (o.id === 'CASE') lookRound(o.x, o.y - 9, SHAFT);
    else if (o.id === 'MOLE' || (o.id === 'CREW' && alive(o) && !o.inside)) lookRound(o.x, o.y - 9, EYE);
  }
}
const ROUND = [0, 1, 2, 3, 4, 5, 6, 7].map((k) => [cos((k * PI) / 4), sin((k * PI) / 4)]);
function lookRound(x, y, r) {
  if (ROUND.some(([a, b]) => !knownAt(x + a * (r - 9), y + b * (r - 9)))) tell(reveal(x, y, r));
}

// ---- drawing
function drawWaves(g) {
  const ring = (w, r, a, wide) => {
    const n = ceil(r * wide * 0.7);
    for (let k = 0; k <= n; k++) {
      const q = a + (k / n - 0.5) * wide,
        x = round(w.x + cos(q) * r),
        y = round(w.y + sin(q) * r);
      if (w.a !== undefined || solid(x, y)) g.fillRect(x, y, 2, 2);
    }
  };
  g.fillStyle = '#ffe9a0';
  for (const w of waves) {
    const back = w.a !== undefined; // the answer of a vein comes in from its side
    for (const [k, d] of [0, 8, 16].entries()) {
      if (w.r - d < 6) continue;
      g.globalAlpha = (back ? 0.9 : 0.75 - (w.r / w.R) * 0.4) * (1 - k * 0.3);
      if (back) ring(w, w.r + d, w.a, 0.9);
      else ring(w, w.r - d, 0, TAU);
    }
  }
  g.globalAlpha = 1;
}
// for the map: how many of the big veins of a layer are found
function veinCount(k) {
  const L = (G.lodes || []).filter((l) => layerAt(l.y) === k);
  return L.length ? `, big veins ${L.filter((l) => l.found).length} of ${L.length}` : '';
}
// The map stays dark where nobody has been. One dot of this picture is a square metre.
let fog = null,
  fogAt = -99;
function fogMap() {
  const w = ceil(W / 10),
    h = ceil(H / 10);
  if (!fog || fog.width !== w || fog.height !== h) {
    fog = mkCanvas(w, h);
    fogAt = -99;
  }
  if (abs(frame - fogAt) < 20) return fog;
  fogAt = frame;
  const g = fog.getContext('2d'),
    im = g.createImageData(w, h),
    u = new Uint32Array(im.data.buffer);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      let n = 0;
      for (const [a, b] of [
        [2, 2],
        [7, 2],
        [2, 7],
        [7, 7],
      ])
        if (!knownAt(x * 10 + a, y * 10 + b)) n++;
      u[x + y * w] = ((n * 62) << 24) | 0x1a1216;
    }
  g.putImageData(im, 0, 0);
  return fog;
}
