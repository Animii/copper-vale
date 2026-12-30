// A tiny software rasteriser. Shapes are lit from the upper left, which gives the
// soft pre-rendered look of late-nineties sprites instead of flat outlines.
class Pix {
  constructor(w, h) {
    this.w = w = ceil(w);
    this.h = h = ceil(h);
    this.d = new Uint8ClampedArray(w * h * 4);
  }
  px(x, y, c, a = 255) {
    x = floor(x);
    y = floor(y);
    if (x < 0 || y < 0 || x >= this.w || y >= this.h || a <= 0) return;
    const i = (x + y * this.w) * 4,
      d = this.d;
    if (a >= 255 || d[i + 3] === 0) {
      d[i] = c >> 16;
      d[i + 1] = (c >> 8) & 255;
      d[i + 2] = c & 255;
      d[i + 3] = max(a, d[i + 3]);
      return;
    }
    const t = a / 255;
    d[i] = lerp(d[i], c >> 16, t);
    d[i + 1] = lerp(d[i + 1], (c >> 8) & 255, t);
    d[i + 2] = lerp(d[i + 2], c & 255, t);
  }
  ball(cx, cy, rx, ry, c, o = {}) {
    const amb = o.amb ?? 0.45,
      dif = o.dif ?? 0.75,
      gr = o.grain ?? 0.06;
    for (let y = floor(cy - ry); y <= cy + ry; y++)
      for (let x = floor(cx - rx); x <= cx + rx; x++) {
        const u = (x + 0.5 - cx) / rx,
          v = (y + 0.5 - cy) / ry,
          d = u * u + v * v;
        if (d > 1) continue;
        const n = -u * 0.5 - v * 0.62 + sqrt(1 - d) * 0.6;
        let l = amb + dif * max(0, n) + (hash(x, y, 3) - 0.5) * gr;
        if (o.spec && n > 0.93) l += o.spec;
        this.px(x, y, shade(typeof c === 'function' ? c(x, y) : c, l), o.a ?? 255);
      }
  }
  cap(x0, y0, x1, y1, r0, r1, c, o = {}) {
    const dx = x1 - x0,
      dy = y1 - y0,
      L = dx * dx + dy * dy || 1e-6,
      R = max(r0, r1);
    for (let y = floor(min(y0, y1) - R); y <= max(y0, y1) + R; y++)
      for (let x = floor(min(x0, x1) - R); x <= max(x0, x1) + R; x++) {
        const t = clamp(((x + 0.5 - x0) * dx + (y + 0.5 - y0) * dy) / L, 0, 1),
          r = lerp(r0, r1, t);
        const u = (x + 0.5 - x0 - dx * t) / r,
          v = (y + 0.5 - y0 - dy * t) / r,
          d = u * u + v * v;
        if (d > 1) continue;
        this.px(x, y, shade(c, (o.amb ?? 0.5) + (o.dif ?? 0.65) * max(0, -u * 0.5 - v * 0.62 + sqrt(1 - d) * 0.6)), o.a ?? 255);
      }
  }
  poly(p, fn) {
    let y0 = 1e9,
      y1 = -1e9;
    for (const q of p) {
      y0 = min(y0, q[1]);
      y1 = max(y1, q[1]);
    }
    for (let y = floor(y0); y < y1; y++) {
      const xs = [];
      for (let i = 0; i < p.length; i++) {
        const a = p[i],
          b = p[(i + 1) % p.length],
          yy = y + 0.5;
        if (a[1] <= yy !== b[1] <= yy) xs.push(a[0] + ((yy - a[1]) / (b[1] - a[1])) * (b[0] - a[0]));
      }
      xs.sort((a, b) => a - b);
      for (let k = 0; k + 1 < xs.length; k += 2)
        for (let x = round(xs[k]); x < round(xs[k + 1]); x++) this.px(x, y, typeof fn === 'function' ? fn(x, y) : fn);
    }
  }
  rect(x, y, w, h, fn) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.px(x + i, y + j, typeof fn === 'function' ? fn(x + i, y + j) : fn);
  }
  line(x0, y0, x1, y1, c, w = 1) {
    const n = max(1, ceil(max(abs(x1 - x0), abs(y1 - y0))));
    for (let i = 0; i <= n; i++)
      for (let k = 0; k < w; k++) {
        const x = lerp(x0, x1, i / n),
          y = lerp(y0, y1, i / n);
        if (abs(x1 - x0) > abs(y1 - y0)) this.px(x, y + k, shade(c, 1.15 - k * 0.22));
        else this.px(x + k, y, shade(c, 1.15 - k * 0.22));
      }
  }
  // Darken the rim so sprites separate from busy ground.
  rim(k = 0.62) {
    const s = new Uint8ClampedArray(this.d),
      W = this.w,
      a = (x, y) => (x < 0 || y < 0 || x >= W || y >= this.h ? 0 : s[(x + y * W) * 4 + 3]);
    for (let y = 0; y < this.h; y++)
      for (let x = 0; x < W; x++)
        if (a(x, y) && (!a(x + 1, y) || !a(x, y + 1) || !a(x - 1, y) || !a(x, y - 1))) {
          const i = (x + y * W) * 4,
            q = !a(x + 1, y) || !a(x, y + 1) ? k : (k + 1) / 2;
          this.d[i] *= q;
          this.d[i + 1] *= q;
          this.d[i + 2] *= q;
        }
    return this;
  }
  canvas() {
    const c = mkCanvas(this.w, this.h);
    c.getContext('2d').putImageData(new ImageData(this.d, this.w, this.h), 0, 0);
    return c;
  }
}
const mkCanvas = (w, h) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
};

// --------------------------------------------------------- surface patterns
const PT = {
  planks:
    (c, s = 0, k = 4) =>
    (x, y) => {
      const r = floor(y / k),
        j = ((y % k) + k) % k;
      let l = 0.8 + hash(r, s) * 0.26 + noise(x / 7, y * 0.9, 1e6, s + 3) * 0.2;
      if (j === 0) l *= 1.12;
      if (j === k - 1) l *= 0.58;
      return shade(c, l);
    },
  boards:
    (c, s = 0, k = 4) =>
    (x, y) => {
      const r = floor(x / k),
        j = ((x % k) + k) % k;
      let l = 0.8 + hash(r, s) * 0.26 + noise(x * 0.9, y / 7, 1e6, s + 3) * 0.2;
      if (j === 0) l *= 1.12;
      if (j === k - 1) l *= 0.6;
      return shade(c, l);
    },
  stone:
    (c, s = 0, k = 6) =>
    (x, y) => {
      const [a, b, id] = worley(x / k, y / (k * 0.72), 1e6, s + 60);
      let l = 0.76 + id * 0.34 + (0.5 - a) * 0.35 + (hash(x, y, s) - 0.5) * 0.12;
      if (b - a < 0.17) l *= 0.52;
      return shade(c, l);
    },
  shingle:
    (c, s = 0) =>
    (x, y) => {
      const r = floor(y / 4),
        j = ((y % 4) + 4) % 4,
        xx = x + (r & 1) * 3,
        i = floor(xx / 6),
        e = ((xx % 6) + 6) % 6;
      let l = 0.8 + hash(i, r, s) * 0.36 + (hash(x, y, s) - 0.5) * 0.08;
      if (j === 3) l *= 0.55;
      if (e === 0) l *= 0.72;
      return shade(c, l);
    },
  brick:
    (c, s = 0) =>
    (x, y) => {
      const r = floor(y / 3),
        xx = x + (r & 1) * 3,
        i = floor(xx / 6);
      let l = 0.82 + hash(i, r, s) * 0.32;
      if (((y % 3) + 3) % 3 === 2 || ((xx % 6) + 6) % 6 === 5) l *= 0.6;
      return shade(c, l);
    },
  metal:
    (c, s = 0) =>
    (x, y) =>
      shade(c, 0.82 + noise(x / 9, y / 5, 1e6, s) * 0.3 + (hash(x, y, s) - 0.5) * 0.08),
};
const lit =
  (fn, x0, w, lo = 0.72, hi = 1.12) =>
  (x, y) =>
    shade(fn(x, y), lerp(hi, lo, clamp((x - x0) / w, 0, 1)));

// ----------------------------------------------------------------- sprites
const SPR = {}; // id -> {c, ox, oy, w, h}
const putSpr = (id, p, ox, oy) => {
  SPR[id] = { c: p instanceof Pix ? p.canvas() : p, ox, oy, w: p.w ?? p.width, h: p.h ?? p.height };
};

function spriteItems() {
  const item = (id, w, h, fn, rim = 0.6) => {
    const p = new Pix(w, h);
    fn(p);
    if (rim) p.rim(rim);
    putSpr(id, p, w / 2, h);
  };
  item('ROCK', 8, 7, (p) => {
    p.ball(3.6, 3.8, 3.6, 3.2, 0x9a9ba2, { grain: 0.3 });
    p.ball(5, 4.4, 2.6, 2.4, 0x85868e, { grain: 0.3 });
  });
  item('GOLD', 8, 7, (p) => {
    p.ball(3.5, 4, 3.4, 3, 0xf2b81f, { grain: 0.35, spec: 0.5 });
    p.ball(5.4, 4.6, 2.3, 2.2, 0xffd23f, { grain: 0.2, spec: 0.5 });
  });
  item('ORE', 9, 8, (p) => {
    p.ball(4.2, 4.4, 4, 3.5, 0x8d6250, { grain: 0.3 });
    for (const [x, y] of [
      [2, 3],
      [4, 2],
      [5, 5],
      [6, 3],
      [3, 5],
    ])
      p.px(x, y, 0xe8813f);
  });
  const rubble = (id, dark, light) =>
    item(id, 10, 9, (p) => {
      p.ball(4.6, 4.8, 4.6, 4, 0x8c8d93, { grain: 0.3 });
      p.ball(6.6, 5.4, 3, 2.8, 0x787980, { grain: 0.3 });
      for (const [x, y] of [
        [2, 3],
        [4, 6],
        [6, 6],
      ])
        p.px(x, y, dark);
      for (const [x, y] of [
        [3, 3],
        [5, 2],
        [7, 5],
        [2, 5],
      ])
        p.px(x, y, light);
    });
  rubble('RUBC', 0xa9563a, 0xe8813f);
  rubble('RUBI', 0xa9563a, 0xb8c6da);
  rubble('RUBG', 0xd99c14, 0xffd23f);
  item('GRAVEL', 9, 6, (p) => {
    p.ball(2.4, 4, 2.2, 1.8, 0x85868e, { grain: 0.3 });
    p.ball(6.2, 4.2, 2.4, 1.7, 0x9b958c, { grain: 0.3 });
    p.ball(4.4, 2.2, 2.1, 1.7, 0xa3a09a, { grain: 0.3 });
  });
  item('COAL', 9, 8, (p) => {
    p.ball(4, 4.6, 4, 3.3, 0x47434c, { grain: 0.3, spec: 0.9 });
    p.ball(6, 4.2, 2.6, 2.6, 0x3c3941, { spec: 0.9 });
  });
  item('SULF', 8, 7, (p) => {
    p.ball(3.8, 4, 3.6, 3, 0xc6cc48, { grain: 0.3 });
    p.ball(5.4, 4.5, 2.2, 2, 0xdfe46c, { grain: 0.2 });
  });
  item(
    'CRYS',
    9,
    10,
    (p) => {
      const f = (x, h, c) =>
        p.poly(
          [
            [x, 9.6],
            [x - 1.7, 9.6 - h * 0.7],
            [x, 9.6 - h],
            [x + 1.7, 9.6 - h * 0.7],
          ],
          (a) => shade(c, a < x ? 1.25 : 0.72),
        );
      f(2.4, 5, 0x57b4dc);
      f(6.8, 6, 0x57b4dc);
      f(4.6, 9, 0x8fdcf5);
    },
    0.8,
  );
  item('WOOD', 11, 7, (p) => {
    for (const y of [5.2, 2.4]) {
      p.cap(1.8, y, 9.2, y, 1.7, 1.7, 0xa86f3a);
      p.ball(9.4, y, 1.3, 1.6, 0xe2b979);
    }
  });
  item('METAL', 11, 6, (p) => {
    p.poly(
      [
        [2, 0.5],
        [9, 0.5],
        [11, 5.6],
        [0, 5.6],
      ],
      (x, y) => shade(0xe08a4a, y < 1.6 ? 1.4 : 1 - y * 0.05 + (x < 4 ? 0.12 : 0)),
    );
  });
  item('LOAM', 8, 6, (p) => {
    p.ball(4, 3.8, 3.8, 2.6, 0xa5713c, { grain: 0.2 });
  });
  item('FLINT', 8, 8, (p) => {
    p.ball(4, 4.2, 3.3, 3.2, 0xc8321f, { grain: 0.16, spec: 0.7 });
    p.px(4, 0, 0xf6e3a0);
    p.px(4, 1, 0x7a5a3a);
    p.px(5, 0, 0xffd257);
  });
  item('TFLINT', 8, 9, (p) => {
    p.ball(4, 5, 3.4, 3.4, 0x4f7a35, { grain: 0.16, spec: 0.6 });
    p.line(4, 1, 5, 0, 0xd9c491);
    p.rect(2, 4, 4, 1, 0xd6d08a);
  });
  item('SFLINT', 9, 9, (p) => {
    p.ball(4.5, 5, 4, 3.8, 0xe58a17, { grain: 0.16, spec: 0.7 });
    p.rect(1, 4, 7, 2, (x) => shade(0x9b2413, x < 4 ? 1.15 : 0.8));
    p.px(4, 0, 0xfff0a8);
    p.px(4, 1, 0x7a5a3a);
  });
  item('DYNA', 7, 11, (p) => {
    for (const x of [1.6, 3.6, 5.4]) p.cap(x, 3.6, x, 9, 1.4, 1.4, 0xc23a24);
    p.rect(0, 5, 7, 2, 0x3a2b22);
    p.line(3, 1, 5, 0, 0xe8d9a8);
  });
  item('KIT', 11, 8, (p) => {
    p.rect(0, 2, 11, 6, PT.planks(0xb07a3e, 4, 3));
    p.rect(4, 0, 3, 1, 0x6b4a2a);
    p.px(3, 1, 0x6b4a2a);
    p.px(7, 1, 0x6b4a2a);
    p.rect(4, 3, 3, 2, 0xd8d8dc);
    p.rect(5, 5, 1, 2, 0x7a4c22);
  });
  item('LINE', 10, 9, (p) => {
    p.ball(5, 4.6, 4.2, 4, 0x9c6a38);
    p.ball(5, 4.6, 2.9, 2.7, 0x33313a);
    p.ball(5, 4.6, 1.2, 1.1, 0xc79a5a);
  });
  item('BREAD', 10, 6, (p) => {
    p.ball(5, 3.4, 4.8, 2.7, 0xcf9246, { grain: 0.1 });
    for (const x of [3, 5, 7]) p.line(x, 1, x + 1, 2, 0xf0cc8a);
  });
  item('MUSH', 8, 8, (p) => {
    p.rect(3, 4, 2, 4, 0xefe3c8);
    p.ball(4, 3.4, 3.8, 3, 0xd24a38, { grain: 0.1 });
    p.rect(1, 5, 6, 1, 0xb98a6a);
    p.px(2, 2, 0xfff2e0);
    p.px(5, 1, 0xfff2e0);
    p.px(5, 3, 0xfff2e0);
  });
  item('STEW', 9, 7, (p) => {
    p.ball(4.5, 3.4, 4.3, 3.4, 0x9a6a38, { grain: 0.1 });
    p.rect(0, 0, 9, 2, 0x7a4c28);
    p.rect(1, 1, 7, 1, 0xd98a3c);
    p.px(3, 1, 0xf4d08a);
    p.px(6, 1, 0xd24a38);
  });
  item('INTAKE', 9, 10, (p) => {
    p.cap(4.5, 1, 4.5, 5, 1.6, 1.6, 0x8f9bb0);
    p.rect(1, 5, 7, 5, PT.metal(0x7f93c9, 5));
    p.rect(1, 7, 7, 1, 0x2a3350);
    p.rect(1, 9, 7, 1, 0x2a3350);
  });
  item('OUTLET', 9, 10, (p) => {
    p.cap(4.5, 1, 4.5, 5, 1.6, 1.6, 0x8f9bb0);
    p.rect(1, 5, 7, 4, PT.metal(0xd09a3e, 5));
    p.rect(2, 9, 5, 1, 0x3a2a16);
  });
  item('ROPE', 9, 9, (p) => {
    p.ball(4.5, 5, 3.8, 3.6, 0xc9a468);
    p.ball(4.5, 5, 1.8, 1.7, 0x5c4527);
    p.line(7, 2, 8, 0, 0xb9bcc6, 1);
    p.px(6, 0, 0xb9bcc6);
  });
  item('LAMP', 7, 10, (p) => {
    p.rect(1, 1, 5, 1, 0x3b3338);
    p.rect(1, 8, 5, 2, 0x3b3338);
    p.rect(2, 2, 3, 6, (x, y) => (y > 3 && y < 7 ? 0xffe89a : 0xd9a94e));
    p.px(3, 0, 0x8a7a6a);
  });
  item('IRON', 9, 8, (p) => {
    p.ball(4.2, 4.4, 4, 3.5, 0x66738a, { grain: 0.3 });
    for (const [x, y] of [
      [2, 3],
      [5, 2],
      [5, 5],
      [6, 4],
    ])
      p.px(x, y, 0xb8c6da);
    for (const [x, y] of [
      [3, 5],
      [3, 2],
    ])
      p.px(x, y, 0x9a5238);
  });
  item(
    'SUNG',
    10,
    9,
    (p) => {
      p.ball(4.6, 5, 4.4, 3.8, 0xffc02e, { grain: 0.25, spec: 0.7, amb: 0.7 });
      p.ball(6.6, 4.4, 2.7, 2.6, 0xfff09a, { spec: 0.8, amb: 0.75 });
      p.px(2, 1, 0xffffff);
      p.px(8, 1, 0xfff6c0);
    },
    0.75,
  );
  item('STEEL', 11, 6, (p) => {
    p.poly(
      [
        [2, 0.5],
        [9, 0.5],
        [11, 5.6],
        [0, 5.6],
      ],
      (x, y) => shade(0x93a3ba, y < 1.6 ? 1.45 : 1 - y * 0.05 + (x < 4 ? 0.12 : 0)),
    );
  });
  item('PLUNGER', 11, 11, (p) => {
    p.rect(1, 5, 9, 6, PT.planks(0xb0402a, 4, 3));
    p.rect(5, 1, 1, 5, 0xb9bec9);
    p.rect(2, 0, 7, 2, 0x4a3626);
    p.px(2, 8, 0xffd257);
    p.px(8, 8, 0xffd257);
  });
  item('PROP', 11, 9, (p) => {
    p.cap(1.5, 7, 9.5, 2, 1.5, 1.5, 0xb07a3e);
    p.ball(9.6, 2.2, 1.4, 1.5, 0xe2b979);
    p.line(0, 3, 4, 8, 0x7a4c28, 1);
  });
  item('CHUTE', 12, 8, (p) => {
    p.line(0, 1, 11, 5, 0xb98448, 2);
    p.line(0, 0, 11, 4, 0x8a5a30, 1);
    p.rect(2, 3, 1, 5, 0x6a4426);
    p.rect(9, 6, 1, 2, 0x6a4426);
  });
  item('RAIL', 12, 7, (p) => {
    for (const x of [1, 5, 9]) p.rect(x, 3, 2, 4, 0x7a4c28);
    p.rect(0, 2, 12, 1, 0xc4ccd8);
    p.rect(0, 3, 12, 1, 0x6a7280);
  });
  item('METEOR', 14, 13, (p) => {
    p.ball(7, 6.5, 6.6, 6.1, 0x7d4a36, { grain: 0.5 });
    for (const [x, y] of [
      [4, 4],
      [8, 5],
      [6, 8],
      [10, 8],
    ])
      p.ball(x, y, 1.6, 1.4, 0xff9a2e, { amb: 1 });
  });
  for (let t = 0; t < 2; t++) {
    const p = new Pix(16, 28),
      col = [0xd8392a, 0x2f74d6][t];
    p.rect(1, 0, 2, 28, (x) => (x === 1 ? 0xd9b477 : 0x7a5a34));
    for (let x = 3; x < 15; x++) for (let y = 0; y < 9; y++) p.px(x, 1 + y + round(sin(x * 0.6)), shade(col, 0.85 + sin(x * 0.6) * 0.25));
    putSpr('FLAG' + t, p, 1, 28);
  }
}

// ------------------------------------------------------------------- crew
// One pose function drives every animation, recoloured per team.
const SHIRT = [0xd23b28, 0x2f74d6, 0x3d9d46, 0xd9a01e, 0x8d4fc4, 0x4a4656];
const FR = {};
function drawMan(p, ox, oy, q, shirt) {
  // ox, oy = feet. Facing right.
  const [lx, ly] = q.lean || [0, 0],
    hip = [ox + lx * 0.3, oy - 6 + ly],
    chest = [ox + lx, oy - 10.5 + ly];
  const head = [ox + lx * 1.3 + (q.hx || 0), oy - 15 + ly + (q.hy || 0)];
  const leg = (f, c) => {
    const kx = (hip[0] + ox + f[0]) / 2 + (f[2] ?? 0.8),
      ky = (hip[1] + oy + f[1]) / 2;
    p.cap(hip[0], hip[1], kx, ky, 1.7, 1.5, c);
    p.cap(kx, ky, ox + f[0], oy + f[1] - 1.4, 1.5, 1.3, c);
    p.cap(ox + f[0] - 0.4, oy + f[1] - 1, ox + f[0] + 1.3, oy + f[1] - 0.9, 1.2, 1, 0x4b3021);
  };
  const arm = (h, c) => {
    const sx = chest[0],
      sy = chest[1] - 0.6,
      ex = (sx + ox + h[0]) / 2,
      ey = (sy + oy + h[1]) / 2 + 0.6;
    p.cap(sx, sy, ex, ey, 1.4, 1.2, c);
    p.cap(ex, ey, ox + h[0], oy + h[1], 1.2, 1.1, c);
    p.ball(ox + h[0], oy + h[1], 1.4, 1.4, 0xf0b98a);
  };
  const A = q.arms || [
      [-2, -7],
      [3, -7],
    ],
    L = q.legs || [
      [-1.6, 0],
      [1.8, 0],
    ];
  arm(A[0], shade(shirt, 0.62));
  leg(L[0], 0x3c4668);
  leg(L[1], 0x54628e);
  p.cap(hip[0], hip[1] - 0.6, chest[0], chest[1], 2.7, 3, shirt, { amb: 0.52, dif: 0.7 });
  p.rect(round(hip[0] - 2.4), round(hip[1] - 1), 5, 1, 0x3a2a20);
  // Big head, tin helmet with a lamp.
  p.ball(head[0], head[1], 4, 3.9, 0xf0b98a, { amb: 0.6, dif: 0.55 });
  p.px(head[0] + 1.4, head[1] + 0.2, 0x20161a);
  p.px(head[0] + 1.4, head[1] - 0.7, 0x20161a);
  p.px(head[0] + 3, head[1] + 0.2, 0x20161a);
  p.px(head[0] + 3.9, head[1] + 1.1, 0xe09a70);
  p.px(head[0] + 2, head[1] + 2.3, 0x9a5240);
  p.rect(round(head[0] - 4), round(head[1] - 0.4), 2, 3, 0x6a4226);
  const hat = (x, y) => shade(0xeba61f, 1.12 - (x - head[0] + 4) * 0.07 + (y < head[1] - 3.6 ? 0.18 : 0));
  p.poly(
    [
      [head[0] - 4.4, head[1] - 0.9],
      [head[0] - 3.8, head[1] - 3.6],
      [head[0] - 1.6, head[1] - 5.2],
      [head[0] + 1.8, head[1] - 5.2],
      [head[0] + 3.7, head[1] - 3.6],
      [head[0] + 4.4, head[1] - 0.9],
    ],
    hat,
  );
  p.rect(round(head[0] - 5), round(head[1] - 1.6), 11, 1, 0xa86d12);
  p.rect(round(head[0] + 2), round(head[1] - 4), 2, 2, 0xfff6c0);
  arm(A[1], shade(shirt, 1.04));
  if (q.tool) q.tool(p);
}
function buildCrewSprites() {
  const S = 32,
    FX = 16,
    FY = 27;
  const stick = (x, y, a, back, len) => (p) => {
    const u = cos(a),
      v = sin(a);
    p.line(FX + x - u * back, FY + y - v * back, FX + x + u * len, FY + y + v * len, 0x9a6a38, 1);
    return [u, v];
  };
  const pickaxe = (x, y, a) => (p) => {
    const [u, v] = stick(x, y, a, 2, 8)(p);
    for (let k = -4; k <= 4; k++)
      p.px(FX + x + u * (8 - abs(k) * 0.35) - v * k, FY + y + v * (8 - abs(k) * 0.35) + u * k, abs(k) > 2 ? 0xe8ebf2 : 0xa3a8b5);
  };
  const hammer = (x, y, a) => (p) => {
    const [u, v] = stick(x, y, a, 0, 5)(p);
    p.cap(FX + x + u * 5 - v * 1.6, FY + y + v * 5 + u * 1.6, FX + x + u * 5 + v * 1.6, FY + y + v * 5 - u * 1.6, 1.3, 1.3, 0xb9bec9);
  };
  const axe = (x, y, a) => (p) => {
    const [u, v] = stick(x, y, a, 2, 7)(p);
    p.cap(FX + x + u * 6 - v * 1.4, FY + y + v * 6 + u * 1.4, FX + x + u * 6 - v * 2.8, FY + y + v * 6 + u * 2.8, 1.8, 1.2, 0xcfd4de);
  };
  const acts = {
    stand: [
      {},
      {
        hy: 0.4,
        arms: [
          [-2.1, -6.7],
          [3, -6.7],
        ],
      },
    ],
    walk: [],
    push: [],
    carry: [],
    scale: [],
    hangle: [],
    swim: [],
    dig: [],
    chop: [],
    build: [],
    drill: [],
    drilld: [],
    drillu: [],
    bridge: [],
    throw: [],
    punch: [],
    jump: [
      {
        arms: [
          [-4, -12],
          [4.5, -13],
        ],
        legs: [
          [-3, -1.5],
          [2.6, -3],
        ],
        lean: [0.6, 0],
      },
    ],
    fall: [
      {
        arms: [
          [-4.5, -15],
          [5, -15],
        ],
        legs: [
          [-2.4, -1],
          [2.2, -1.6],
        ],
      },
    ],
    kneel: [
      {
        lean: [1, 3],
        arms: [
          [-2, -3],
          [3, -2],
        ],
        legs: [
          [-3, 0],
          [2.6, 0],
        ],
      },
    ],
    tumble: [
      {
        arms: [
          [-5, -13],
          [5.4, -10],
        ],
        legs: [
          [-4, -2],
          [4, -3],
        ],
      },
    ],
    dead: [
      {
        arms: [
          [-3, -13],
          [4, -13],
        ],
      },
    ],
  };
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * TAU,
      s = sin(a),
      c = cos(a);
    const legs = [
      [-3.4 * s, -max(0, c) * 1.8],
      [3.4 * s, -max(0, -c) * 1.8],
    ];
    acts.walk.push({
      legs,
      lean: [0.7, abs(s) * -0.5],
      arms: [
        [-0.5 + 3.2 * s, -6.6],
        [1 - 3.2 * s, -6.6],
      ],
    });
    acts.push.push({
      legs,
      lean: [2.2, 0.6],
      arms: [
        [5.4, -9],
        [5.8, -8],
      ],
    });
    acts.carry.push({
      legs,
      lean: [0.2, abs(s) * -0.5],
      arms: [
        [4, -9.4],
        [4.4, -8.8],
      ],
    });
    acts.scale.push({
      lean: [0.4, 0],
      legs: [
        [2.4, -1.6 - s * 1.8, -1.6],
        [2.4, -1.6 + s * 1.8, -1.6],
      ],
      arms: [
        [4.2, -12.5 + s * 3],
        [4.2, -12.5 - s * 3],
      ],
    });
    acts.hangle.push({
      legs: [
        [-1.6 - s * 1.2, 0.5],
        [1.6 + s * 1.2, 0],
      ],
      arms: [
        [-2.6 + s * 2.2, -20],
        [2.6 - s * 2.2, -20],
      ],
      hy: 0.6,
    });
    acts.swim.push({
      lean: [3, 2.4],
      legs: [
        [-6, -3.6 + s * 1.6],
        [-6, -3.6 - s * 1.6],
      ],
      arms: [
        [3 + c * 4, -8 + s * 3],
        [3 - c * 4, -8 - s * 3],
      ],
    });
    const d = -1.5 + smooth(k < 5 ? k / 4 : (8 - k) / 4) * 2.0;
    acts.dig.push({
      lean: [1.4, 0.8],
      legs: [
        [-2.6, 0],
        [2.8, 0],
      ],
      arms: [
        [2.6 + cos(d) * 1.5, -8.5 + sin(d) * 1.5],
        [3.4 + cos(d) * 2.4, -8.5 + sin(d) * 2.4],
      ],
      tool: pickaxe(3.4 + cos(d) * 2.4, -8.5 + sin(d) * 2.4, d),
    });
    acts.chop.push({
      lean: [0.8, 0],
      legs: [
        [-2.6, 0],
        [2.6, 0],
      ],
      arms: [
        [2.4, -9.5 + d],
        [3.6 + cos(d) * 2, -9.5 + sin(d) * 2],
      ],
      tool: axe(3.6 + cos(d) * 2, -9.5 + sin(d) * 2, d * 0.9 - 0.2),
    });
    acts.build.push({
      lean: [0.9, 0.4],
      legs: [
        [-2.4, 0],
        [2.4, 0],
      ],
      arms: [
        [3, -7],
        [3.6 + cos(d) * 2.4, -9.5 + sin(d) * 2.4],
      ],
      tool: hammer(3.6 + cos(d) * 2.4, -9.5 + sin(d) * 2.4, d - 0.2),
    });
    for (const [id, a, hx, hy] of [
      ['drill', 0, 3.4, -8.6],
      ['drilld', 1.35, 3, -6],
      ['drillu', -1.35, 3, -12.5],
    ]) {
      // one hand holds the steel, the other swings
      const u = cos(a),
        v = sin(a),
        b = hammer(hx - u * 3 - v * 3 - u * 1.5, hy - v * 3 + (u ? -5 : 0) - max(0, -d) * 2.4, d + 0.5),
        st = (p) => {
          p.cap(FX + hx - u * 2, FY + hy - v * 2, FX + hx + u * 8, FY + hy + v * 8, 0.9, 0.9, 0xc4cad6);
          b(p);
        };
      acts[id].push({
        lean: [0.9, 0.4],
        legs: [
          [-2.6, 0],
          [2.6, 0],
        ],
        arms: [
          [hx, hy],
          [hx - u * 3 - v * 3 - u * 1.5, hy - v * 3 - 5 - max(0, -d) * 2.4],
        ],
        tool: st,
      });
    }
    acts.bridge.push({
      lean: [1.6, 2],
      legs: [
        [-3, 0],
        [2.6, 0],
      ],
      arms: [
        [4.4, -2.6 - max(0, s) * 3],
        [5, -2.6 - max(0, -s) * 3],
      ],
    });
  }
  for (let k = 0; k < 6; k++) {
    const a = lerp(-2.6, 0.5, k / 5);
    acts.throw.push({
      lean: [-0.8 + k * 0.4, 0],
      legs: [
        [-2.6, 0],
        [2.6, 0],
      ],
      arms: [
        [-2.4, -7],
        [1 + cos(a) * 5, -10.6 + sin(a) * 5],
      ],
    });
    acts.punch.push({
      lean: [k < 3 ? 0.4 : 1.8, 0],
      legs: [
        [-2.8, 0],
        [2.8, 0],
      ],
      arms: [
        [3.4, -9.6],
        [k < 3 ? 2 : 7.2, -10.2],
      ],
    });
  }
  let n = 0;
  FR.n = {};
  FR.row = {};
  FR.S = S;
  FR.FX = FX;
  FR.FY = FY;
  FR.sheets = [];
  for (const k in acts) {
    FR.row[k] = n;
    FR.n[k] = acts[k].length;
    n += acts[k].length;
  }
  for (const col of SHIRT) {
    const p = new Pix(S * n, S);
    let i = 0;
    for (const k in acts)
      for (const q of acts[k]) {
        const s = new Pix(S, S);
        drawMan(s, FX, FY, q, col);
        s.rim(0.66);
        for (let y = 0; y < S; y++) p.d.set(s.d.subarray(y * S * 4, (y + 1) * S * 4), (i * S + y * p.w) * 4);
        i++;
      }
    // Second row is mirrored, so drawing never needs to flip the context.
    const c = p.canvas(),
      m = mkCanvas(p.w, S * 2),
      g = m.getContext('2d');
    g.drawImage(c, 0, 0);
    for (let j = 0; j < n; j++) {
      g.save();
      g.translate(j * S + S, S);
      g.scale(-1, 1);
      g.drawImage(c, j * S, 0, S, S, 0, 0, S, S);
      g.restore();
    }
    FR.sheets.push(m);
  }
}
function portrait(col) {
  const p = new Pix(22, 22),
    cx = 11,
    cy = 12;
  p.cap(5, 22, 17, 22, 4, 4, SHIRT[col]);
  p.ball(cx, cy, 7.6, 7.6, 0xf0b98a, { amb: 0.6, dif: 0.55 });
  p.rect(3, 11, 2, 5, 0x6a4226);
  p.rect(17, 11, 2, 5, 0x6a4226);
  for (const x of [8, 13]) {
    p.rect(x, 11, 2, 3, 0xffffff);
    p.rect(x + 1, 12, 1, 2, 0x20161a);
  }
  p.rect(9, 17, 5, 1, 0x9a5240);
  p.px(11, 15, 0xd48a5e);
  p.poly(
    [
      [2.6, 10],
      [3.6, 5],
      [7.5, 1.4],
      [14.5, 1.4],
      [18.4, 5],
      [19.4, 10],
    ],
    (x, y) => shade(0xeba61f, 1.2 - (x - 3) * 0.03 - (y - 1) * 0.02),
  );
  p.rect(1, 9, 20, 2, 0xa86d12);
  p.rect(9, 4, 4, 4, 0xfff6c0);
  return p.rim(0.6).canvas();
}

// ------------------------------------------------------------------ plants
function spriteTrees() {
  const bark = 0x74502e;
  const leafy = (id, seed, col, pine, h) => {
    const w = pine ? 36 : 46,
      p = new Pix(w, h),
      x = w / 2;
    srand(seed);
    const lean = rr(-2, 2);
    p.cap(x, h - 1, x + lean, h * 0.42, 2.6, 1.4, bark);
    p.cap(x - 1, h - 1, x - 4, h, 1.6, 0.8, bark);
    p.cap(x + 1, h - 1, x + 4, h, 1.6, 0.8, bark);
    if (pine) {
      p.cap(x + lean, h * 0.5, x + lean, 5, 1.4, 0.7, bark);
      for (let k = 0; k < 6; k++) {
        const y = h * 0.74 - k * h * 0.115,
          r = 15 - k * 2.2;
        for (let i = 0; i < 70; i++) {
          const a = rr(-1, 1),
            t = sqrt(rnd());
          p.ball(
            x + lean + a * r * t,
            y + abs(a) * t * 5 - (1 - t) * 8,
            rr(1.2, 2.1),
            rr(1, 1.7),
            shade(col, 0.55 + (1 - abs(a + 0.35)) * 0.45 + rnd() * 0.3),
            { grain: 0.2 },
          );
        }
      }
    } else {
      for (const s of [-1, 1]) p.cap(x + lean * 0.6, h * 0.55, x + s * 9, h * 0.34, 1.3, 0.8, bark);
      const blobs = [];
      for (let i = 0; i < 11; i++) blobs.push([x + lean + rr(-13, 13), h * 0.3 + rr(-9, 7), rr(5.5, 8.5)]);
      blobs.sort((a, b) => b[1] - a[1]);
      for (const [bx, by, r] of blobs)
        p.ball(bx, by, r, r * 0.8, (a, b) => shade(col, 0.72 + hash(a, b, seed) * 0.5), { amb: 0.4, dif: 0.8 });
      for (let i = 0; i < 90; i++) {
        const b = pick(blobs),
          a = rnd() * TAU,
          r = b[2] * sqrt(rnd());
        p.px(b[0] + cos(a) * r, b[1] + sin(a) * r * 0.8, shade(col, 0.55 + rnd()));
      }
    }
    putSpr(id, p.rim(0.7), w / 2, h);
  };
  leafy('TREE0', 11, 0x5d9a34, false, 60);
  leafy('TREE1', 12, 0x7aa83a, false, 54);
  leafy('TREE2', 13, 0x3f7a45, true, 66);
  leafy('TREE3', 14, 0x4d8a4e, true, 58);
  {
    const p = new Pix(12, 40);
    p.cap(6, 38, 6, 3, 2.7, 1.7, 0x7a5330);
    p.ball(6, 38.4, 2.5, 1.3, 0xe2b979);
    p.line(6, 20, 9, 16, 0x7a5330);
    p.line(6, 12, 3, 9, 0x7a5330);
    putSpr('TRUNK', p.rim(0.65), 6, 20);
  }
  {
    const p = new Pix(10, 6);
    p.cap(5, 5.5, 5, 2.4, 3, 2.7, bark);
    p.ball(5, 2, 2.7, 1.2, 0xe2b979);
    putSpr('STUMP', p.rim(0.65), 5, 6);
  }
  for (let k = 0; k < 5; k++) {
    const p = new Pix(12, 9);
    srand(40 + k);
    for (let i = 0; i < 9; i++) {
      const x = 1.5 + rnd() * 9,
        h = rr(3, 8);
      p.line(x, 9, x + rr(-2, 2), 9 - h, shade(0x6f9f35, rr(0.7, 1.3)));
    }
    if (k > 2) {
      const x = 5 + k - 3;
      p.line(x, 8, x, 2, 0x4f7a2a);
      p.ball(x + 0.5, 1.6, 1.6, 1.5, k === 3 ? 0xf0d23c : 0xe45a4a);
    }
    putSpr('GRASS' + k, p, 6, 9);
  }
  for (let k = 0; k < 2; k++) {
    const p = new Pix(22, 14);
    srand(60 + k);
    for (let i = 0; i < 9; i++)
      p.ball(rr(5, 17), rr(6, 10), rr(3, 5), rr(2.5, 4), (a, b) => shade(k ? 0x4f8a3a : 0x6b9a34, 0.7 + hash(a, b, k) * 0.5), {
        amb: 0.4,
        dif: 0.8,
      });
    if (k) for (let i = 0; i < 6; i++) p.ball(rr(4, 18), rr(5, 11), 1.2, 1.2, 0xd8423a, { amb: 0.8 });
    putSpr('BUSH' + k, p.rim(0.7), 11, 14);
  }
  {
    const m = new Pix(9, 8);
    m.cap(4.5, 7.6, 4.5, 4, 1.3, 1.1, 0xe6dcc4);
    m.ball(4.5, 3.4, 4.2, 2.8, 0xb0583c);
    m.px(3, 2, 0xf6e6cf);
    m.px(6, 3, 0xf6e6cf);
    putSpr('SHROOM', m.rim(0.7), 4.5, 8);
  }
}

// ------------------------------------------------------- effects, wildlife
function spriteFx() {
  for (let k = 0; k < 6; k++) {
    const r = 3 + k * 1.6,
      p = new Pix(r * 2 + 2, r * 2 + 2);
    p.ball(r + 1, r + 1, r, r * 0.95, 0xb9b9bd, { grain: 0.24, amb: 0.55, dif: 0.6 });
    putSpr('SMOKE' + k, p, r + 1, r + 1);
  }
  for (let k = 0; k < 4; k++) {
    const p = new Pix(9, 13);
    srand(80 + k);
    for (let i = 0; i < 26; i++) {
      const t = rnd(),
        w = (1 - t) * 3.6 * (t < 0.15 ? 0.6 : 1);
      p.ball(
        4.5 + rr(-1, 1) * w * 0.7 + sin(t * 5 + k * 1.6) * t * 1.6,
        12 - t * 11,
        rr(0.8, 2) * (1.1 - t * 0.6),
        rr(1, 2.2) * (1.1 - t * 0.6),
        t < 0.3 ? 0xffe98a : t < 0.65 ? 0xffa426 : 0xe2470f,
        { amb: 1, dif: 0.1 },
      );
    }
    putSpr('FLAME' + k, p, 4.5, 13);
  }
  // Birds, fish, cave bats and the mopkin, a round burrow critter that lives here.
  for (let k = 0; k < 3; k++) {
    const w = [-3, 0, 3][k],
      h = [0, 1, 0][k];
    const b = new Pix(13, 9);
    b.cap(4, 5, 8.5, 5, 1.5, 1.3, 0x4c4f63);
    b.line(5, 4, 3, 4 + w, 0x33364a, 1);
    b.line(6, 4, 8, 4 + w, 0x6b6f86, 1);
    b.px(10, 5, 0xe9a93a);
    putSpr('BIRD' + k, b, 6, 6);
    const f = new Pix(14, 8);
    f.ball(8, 4, 4.8, 2.6, 0x6f93a8, { spec: 0.3 });
    f.poly(
      [
        [4, 4],
        [0, 1 + k * 0.6],
        [0, 7 - k * 0.6],
      ],
      0x4f7186,
    );
    f.px(10, 3, 0x14181f);
    f.line(6, 6, 9, 6, 0xb9d3df);
    putSpr('FISH' + k, f, 7, 4);
    const v = new Pix(17, 11);
    v.ball(8.5, 5.5, 2.4, 2.8, 0x4a3a4c);
    for (const s of [-1, 1])
      v.poly(
        [
          [8.5 + s, 4],
          [8.5 + s * 8, 3 + w],
          [8.5 + s * 5.6, 6 + w * 0.6],
          [8.5 + s * 3.4, 5.4 + w * 0.3],
          [8.5 + s, 7],
        ],
        (x, y) => shade(0x5b4660, 0.8 + hash(x, y) * 0.3),
      );
    v.px(7, 4, 0xff6a3a);
    v.px(9, 4, 0xff6a3a);
    v.px(7, 2, 0x4a3a4c);
    v.px(10, 2, 0x4a3a4c);
    putSpr('BAT' + k, v, 8.5, 6);
    const m = new Pix(13, 12);
    m.cap(4, 10.6, 5 - k, 11.4, 1.2, 1, 0xb86a4a);
    m.cap(8.4, 10.6, 7.4 + k, 11.4, 1.2, 1, 0xb86a4a);
    m.ball(6.2, 6.8 - h, 5.2, 4.6, 0xd9a35c, { grain: 0.24 });
    m.ball(7.4, 8 - h, 3, 2.6, 0xf3dfb4, { grain: 0.1 });
    m.px(8, 5 - h, 0x1c1418);
    m.px(10, 5 - h, 0x1c1418);
    m.px(9, 6 - h, 0x8a4434);
    m.ball(3.2, 2.8 - h, 1.6, 1.7, 0xc48a4a);
    m.ball(8.2, 2.4 - h, 1.6, 1.7, 0xc48a4a);
    putSpr('MOP' + k, m.rim(0.7), 6.2, 12);
  }
}
