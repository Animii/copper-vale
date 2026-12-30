// ------------------------------------------------- buildings and vehicles
const OAK = 0x8a5a30,
  DARKOAK = 0x5f3c22,
  STONE = 0x92939a,
  ROOF = 0x6a4630,
  SLATE = 0x59606e,
  REDROOF = 0xa33b26;
function crusherArt(p) {
  // a hopper on top, jaws behind an iron plate, ore out on the left and gravel on the right
  const IRONWORK = 0x5d6472,
    DARK = 0x343a46;
  p.poly(
    [
      [4, 2],
      [52, 2],
      [40, 22],
      [16, 22],
    ],
    (x, y) => shade(PT.boards(0x7c4c28, 8, 4)(x, y), x < 28 ? 1.1 : 0.85),
  );
  p.rect(2, 1, 52, 3, DARK);
  p.line(6, 4, 17, 21, DARK, 2);
  p.line(48, 4, 39, 21, DARK, 2);
  p.rect(12, 50, 5, 14, DARK);
  p.rect(40, 50, 5, 14, DARK);
  p.rect(18, 50, 21, 12, 0x241c22);
  p.rect(10, 22, 36, 28, (x, y) => shade(IRONWORK, 0.8 + 0.3 * (1 - abs(x - 24) / 24) + hash(x, y) * 0.1));
  p.rect(10, 22, 36, 2, DARK);
  p.rect(10, 34, 36, 1, DARK);
  for (const x of [12, 20, 28, 36, 43]) for (const y of [26, 38, 46]) p.px(x, y, 0xb9c2d2);
  p.rect(17, 24, 22, 9, 0x1c1a22);
  for (let k = 0; k < 6; k++) {
    p.poly(
      [
        [18 + k * 4, 24],
        [22 + k * 4, 24],
        [20 + k * 4, 29],
      ],
      0xaab4c6,
    );
    p.poly(
      [
        [17 + k * 4, 33],
        [21 + k * 4, 33],
        [19 + k * 4, 28],
      ],
      0x8792a6,
    );
  }
  p.poly(
    [
      [34, 46],
      [46, 46],
      [66, 54],
      [66, 57],
      [54, 57],
    ],
    IRONWORK,
  );
  p.line(40, 46, 66, 55, 0x9aa4b6, 1);
  p.poly(
    [
      [10, 40],
      [16, 40],
      [16, 46],
      [3, 50],
      [0, 50],
      [0, 46],
    ],
    shade(IRONWORK, 0.85),
  );
  p.rect(8, 61, 42, 3, PT.stone(0x7f8088, 10, 5));
}
function spriteBuildings() {
  const B = (id, w, h, fn, rim = 0.62) => {
    const p = new Pix(w, h);
    fn(p, w, h);
    putSpr(id, p.rim(rim), w / 2, h);
  };
  const beam = (p, x0, y0, x1, y1, c = DARKOAK) => p.line(x0, y0, x1, y1, c, 2);
  const door = (p, x, y, w = 11, h = 17) => {
    p.rect(x - 1, y - h - 1, w + 2, h + 1, 0x3a2618);
    p.rect(x, y - h, w, h, PT.boards(0x7c4c28, 8, 3));
    p.rect(x + 1, y - h + 4, w - 2, 1, 0x4a4650);
    p.rect(x + 1, y - 5, w - 2, 1, 0x4a4650);
    p.px(x + w - 2, y - 8, 0xe2b64e);
  };
  const win = (p, x, y, w = 7, h = 7) => {
    p.rect(x - 1, y - 1, w + 2, h + 2, 0x4a3020);
    p.rect(x, y, w, h, (a, b) => shade(0xffcf66, 1.1 - (b - y) * 0.06));
    p.rect(x + (w >> 1), y, 1, h, 0x5a3a24);
    p.rect(x, y + (h >> 1), w, 1, 0x5a3a24);
  };
  const gable = (p, xl, xr, yb, xt, yt, over, col, s) => {
    p.poly(
      [
        [xl - over, yb + 3],
        [xt, yt],
        [xr + over, yb + 3],
        [xr + over - 2, yb + 5],
        [xt, yt + 5],
        [xl - over + 2, yb + 5],
      ],
      shade(col, 0.55),
    );
    p.poly(
      [
        [xl - over, yb + 2],
        [xt - 3, yt],
        [xt + 3, yt],
        [xr + over, yb + 2],
      ],
      (x, y) => shade(PT.shingle(col, s)(x, y), x < xt ? 1.12 : 0.8),
    );
  };
  const chimney = (p, x, y, w, h, c = 0x9a5a44) => {
    p.rect(x, y, w, h, lit(PT.brick(c, 5), x, w));
    p.rect(x - 1, y, w + 2, 2, shade(c, 0.7));
  };

  B('HUT', 58, 48, (p, w, h) => {
    chimney(p, 41, 6, 7, 18);
    p.rect(6, 22, 46, 21, lit(PT.planks(OAK, 2, 4), 6, 46));
    gable(p, 6, 52, 22, 29, 4, 5, ROOF, 1);
    p.rect(4, 42, 50, 6, PT.stone(STONE, 2, 5));
    beam(p, 6, 23, 6, 42);
    beam(p, 50, 23, 50, 42);
    door(p, 23, 48, 12, 18);
    win(p, 11, 29);
    win(p, 40, 29);
    p.ball(29, 15, 3, 3, 0x4a3020);
    p.ball(29, 15, 2, 2, 0xffcf66, { amb: 1 });
  });
  B('WINDMILL', 38, 62, (p, w, h) => {
    p.poly(
      [
        [11, 20],
        [27, 20],
        [32, 57],
        [6, 57],
      ],
      (x, y) => shade(PT.boards(0xa9743f, 3, 5)(x, y), 1.15 - (x - 6) * 0.018),
    );
    p.poly(
      [
        [7, 21],
        [19, 5],
        [31, 21],
      ],
      (x, y) => shade(PT.shingle(REDROOF, 4)(x, y), x < 19 ? 1.15 : 0.8),
    );
    beam(p, 11, 21, 6, 57);
    beam(p, 26, 21, 31, 57);
    p.line(8, 40, 30, 40, DARKOAK, 2);
    p.rect(3, 55, 32, 7, PT.stone(STONE, 4, 5));
    door(p, 14, 62, 10, 16);
    win(p, 16, 28, 5, 6);
    p.ball(19, 19, 3.4, 3.4, 0x6a4630);
  });
  {
    // sails, turned while drawing
    const p = new Pix(71, 71),
      c = 35.5;
    for (let k = 0; k < 4; k++) {
      const a = (k * PI) / 2 + 0.25,
        u = cos(a),
        v = sin(a);
      p.poly(
        [
          [c + u * 8, c + v * 8],
          [c + u * 34, c + v * 34],
          [c + u * 34 - v * 8, c + v * 34 + u * 8],
          [c + u * 8 - v * 6, c + v * 8 + u * 6],
        ],
        (x, y) => {
          const s = (x - c) * u + (y - c) * v,
            t = -(x - c) * v + (y - c) * u;
          return floor(s) % 6 === 0 || floor(t) % 4 === 0 ? 0x9a7a52 : shade(0xf0e6cc, 0.86 + hash(x, y) * 0.18);
        },
      );
      p.line(c, c, c + u * 34, c + v * 34, 0x6a4426, 2);
    }
    p.ball(c, c, 3.4, 3.4, 0xb98a50);
    putSpr('SAILS', p.rim(0.75), c, c);
  }
  B('SAWMILL', 78, 52, (p, w, h) => {
    p.rect(8, 22, 40, 24, lit(PT.planks(0x9a6a3a, 6, 4), 8, 40));
    gable(p, 8, 48, 22, 28, 5, 4, ROOF, 6);
    for (const x of [51, 72]) beam(p, x, 26, x, 47);
    p.poly(
      [
        [46, 26],
        [76, 21],
        [77, 25],
        [46, 30],
      ],
      PT.shingle(ROOF, 8),
    );
    p.rect(3, 45, 73, 7, PT.stone(STONE, 6, 5));
    p.rect(50, 38, 25, 3, PT.planks(0xb98448, 9, 3));
    p.rect(53, 41, 2, 5, DARKOAK);
    p.rect(70, 41, 2, 5, DARKOAK);
    for (const [x, y] of [
      [13, 43],
      [18, 43],
      [15.5, 39],
    ]) {
      p.ball(x, y, 2.6, 2.6, 0xe2b979);
      p.ball(x, y, 1.2, 1.2, 0xb98448);
    }
    door(p, 30, 52, 12, 18);
    win(p, 13, 27);
  });
  {
    const p = new Pix(17, 17);
    for (let y = 0; y < 17; y++)
      for (let x = 0; x < 17; x++) {
        const u = x - 8,
          v = y - 8,
          r = hypot(u, v),
          a = atan2(v, u);
        if (r < 6.8 + (((a / TAU) * 12 + 12) % 1) * 1.7) p.px(x, y, shade(0xc4c9d4, 0.8 + 0.25 * cos(a * 2 + 1) + (r < 2 ? -0.4 : 0)));
      }
    putSpr('SAW', p, 8.5, 8.5);
  }
  B('FOUNDRY', 74, 60, (p, w, h) => {
    chimney(p, 54, 0, 11, 30, 0x8a5548);
    p.rect(8, 24, 58, 30, lit(PT.stone(STONE, 9, 7), 8, 58));
    p.poly(
      [
        [4, 26],
        [12, 15],
        [62, 15],
        [70, 26],
      ],
      (x, y) => shade(PT.shingle(SLATE, 9)(x, y), 1.15 - x * 0.006),
    );
    p.rect(4, 26, 66, 2, 0x3f3a40);
    p.ball(48, 45, 10, 10, 0x4a4248);
    p.ball(48, 45, 7.4, 7.4, (x, y) => mix(0xffe27a, 0xd23a10, clamp((abs(x - 48) + abs(y - 48)) / 10, 0, 1)), { amb: 1, dif: 0.1 });
    p.rect(38, 53, 21, 2, 0x4a4248);
    for (const x of [43, 48, 53]) p.rect(x, 41, 1, 11, 0x3a3238);
    p.rect(4, 53, 66, 7, PT.stone(0x7f8088, 10, 5));
    door(p, 15, 60, 13, 19);
    win(p, 32, 30, 6, 6);
  });
  B('CRUSHER', 76, 64, crusherArt);
  {
    const p = new Pix(25, 25);
    p.ball(12.5, 12.5, 12, 12, 0x6a4630);
    p.ball(12.5, 12.5, 9.5, 9.5, 0x2a2430, { amb: 1, dif: 0 });
    for (let a = 0; a < TAU; a += PI / 3) p.line(12, 12, 12 + cos(a) * 10, 12 + sin(a) * 10, 0x9a6a38, 2);
    p.ball(12.5, 12.5, 3, 3, 0xaab4c6);
    putSpr('CRUSHWHEEL', p.rim(0.7), 12.5, 12.5);
  }
  B('WORKSHOP', 80, 56, (p, w, h) => {
    chimney(p, 62, 6, 7, 18);
    p.rect(6, 24, 68, 26, lit(PT.boards(0x9c6c3c, 11, 5), 6, 68));
    gable(p, 6, 74, 24, 40, 3, 5, 0x4f6b46, 11);
    for (const x of [6, 38, 73]) beam(p, x, 25, x, 50);
    p.line(6, 37, 74, 37, DARKOAK, 2);
    p.rect(3, 49, 74, 7, PT.stone(STONE, 11, 5));
    p.rect(9, 28, 26, 22, 0x2e2430);
    p.rect(10, 29, 24, 21, (x, y) => shade(0x4a3a34, 0.8 + (y - 29) * 0.02));
    p.line(12, 41, 32, 41, 0xb98448, 2);
    p.rect(14, 36, 5, 5, 0x9aa0ae);
    p.rect(23, 38, 7, 3, 0xe08a4a);
    p.line(26, 30, 26, 36, 0xaab0bc, 1);
    door(p, 52, 56, 13, 19);
    win(p, 42, 28);
    win(p, 65, 28, 6, 7);
    for (let a = 0; a < TAU; a += 0.05)
      for (let r = 2; r < 6.4 + (((a / TAU) * 8) % 1 > 0.5 ? 1.8 : 0); r += 0.5)
        p.px(40 + cos(a) * r, 15 + sin(a) * r, shade(0xd9a441, 0.8 - sin(a + 0.7) * 0.3));
  });
  B('LAB', 56, 62, (p, w, h) => {
    chimney(p, 39, 8, 7, 22, 0x6f7886);
    p.rect(7, 26, 42, 30, lit(PT.stone(0x9a9488, 13, 6), 7, 42));
    gable(p, 7, 49, 26, 28, 7, 4, 0x4f5f86, 13);
    p.rect(4, 55, 48, 7, PT.stone(0x7f8088, 13, 5));
    door(p, 11, 62, 12, 19);
    p.rect(28, 34, 18, 14, 0x3a3238);
    p.rect(29, 35, 16, 12, 0x26313a);
    p.ball(34, 43, 3.6, 3.4, 0x7ee05a, { amb: 0.8, spec: 0.5 });
    p.rect(33, 36, 2, 4, 0xbfe8d0);
    p.ball(41, 44, 2.6, 2.6, 0xe0663a, { amb: 0.8, spec: 0.5 });
    p.rect(40, 39, 1, 3, 0xe8d0c0);
  });
  B('STEAM', 66, 54, (p, w, h) => {
    p.cap(54, 30, 54, 4, 4.6, 3.8, 0x5a5660);
    p.rect(49, 3, 11, 3, 0x3f3b44);
    p.rect(4, 18, 24, 30, lit(PT.brick(0x9a5a44, 14), 4, 24));
    p.poly(
      [
        [1, 20],
        [16, 8],
        [31, 20],
      ],
      (x, y) => shade(PT.shingle(SLATE, 14)(x, y), x < 16 ? 1.15 : 0.85),
    );
    p.cap(32, 36, 56, 36, 10.5, 10.5, 0xb0673c, { amb: 0.4, dif: 0.8 });
    for (const x of [34, 44, 54]) p.rect(x, 26, 2, 21, (a, b) => shade(0x6a4030, 1.3 - (b - 26) * 0.03));
    p.ball(45, 24, 3, 2.6, 0xd9a441);
    p.rect(3, 47, 60, 7, PT.stone(0x7f8088, 14, 5));
    door(p, 10, 54, 12, 19);
    p.rect(38, 40, 9, 7, 0x3a2a28);
    p.rect(39, 41, 7, 5, 0xff9a2e);
  });
  B('PUMP', 32, 34, (p, w, h) => {
    p.rect(3, 28, 26, 6, PT.stone(STONE, 15, 5));
    p.cap(11, 26, 11, 15, 6, 6, 0x7f93a9);
    p.ball(11, 12, 6, 3, 0xa9bccf);
    p.rect(6, 19, 11, 1, 0x3f4a5a);
    p.line(22, 28, 22, 8, DARKOAK, 2);
    p.line(6, 8, 28, 5, 0x8a5a30, 2);
    p.line(11, 6, 11, 11, 0xb9bec9, 1);
    p.ball(22, 7, 2, 2, 0xd9a441);
    p.cap(17, 24, 27, 24, 2, 2, 0x8f9bb0);
    p.rect(26, 21, 3, 7, 0xd9a441);
  });
  B('ELEVATOR', 40, 62, (p, w, h) => {
    for (const x of [3, 34]) {
      p.rect(x, 14, 3, 44, lit(PT.boards(OAK, 16, 3), x, 3));
      p.rect(x - 2, 57, 7, 5, PT.stone(STONE, 16, 5));
    }
    for (let y = 16; y < 40; y += 13) {
      p.line(5, y, 34, y + 12, DARKOAK, 1);
      p.line(34, y, 5, y + 12, DARKOAK, 1);
      p.line(4, y, 35, y, OAK, 2);
    }
    p.poly(
      [
        [0, 15],
        [20, 2],
        [40, 15],
      ],
      (x, y) => shade(PT.shingle(ROOF, 16)(x, y), x < 20 ? 1.15 : 0.82),
    );
    p.line(4, 15, 36, 15, DARKOAK, 2);
  });
  {
    const p = new Pix(15, 15);
    for (let a = 0; a < TAU; a += 0.04)
      for (let r = 4.6; r < 7; r += 0.4) p.px(7.5 + cos(a) * r, 7.5 + sin(a) * r, shade(0x8f95a3, 0.85 - sin(a + 0.8) * 0.3));
    for (let k = 0; k < 3; k++) {
      const a = (k * PI) / 3;
      p.line(7 - cos(a) * 5, 7 - sin(a) * 5, 7 + cos(a) * 5, 7 + sin(a) * 5, 0x6a6f7c);
    }
    p.ball(7.5, 7.5, 1.8, 1.8, 0xd9a441);
    putSpr('WHEEL', p, 7.5, 7.5);
  }
  B('CASE', 30, 30, (p) => {
    p.rect(1, 27, 28, 3, PT.planks(0xa9743f, 17, 3));
    for (const x of [1, 27]) p.rect(x, 3, 2, 25, 0x7a5a38);
    p.rect(0, 1, 30, 3, PT.metal(0x8a8f9c, 17));
    p.line(3, 4, 15, 1, 0x5a5e6a);
    p.rect(13, 0, 4, 2, 0x5a5e6a);
    p.line(2, 17, 27, 17, 0x7a5a38, 1);
    for (let x = 2; x < 29; x += 4)
      p.poly(
        [
          [x, 28],
          [x + 3, 28],
          [x + 1.5, 30],
        ],
        0xb9bec9,
      );
  });
  B('DEPOT', 66, 46, (p) => {
    // an open shed with a hoist beam, room for ore on the right
    p.rect(7, 15, 52, 26, lit(PT.boards(0x5a4030, 31, 5), 7, 52));
    p.rect(10, 19, 15, 22, 0x2a1c16);
    p.rect(28, 30, 30, 1, 0x3a2618);
    p.rect(28, 21, 30, 1, 0x3a2618);
    p.poly(
      [
        [1, 13],
        [63, 9],
        [65, 15],
        [3, 19],
      ],
      (x, y) => shade(PT.planks(ROOF, 31, 4)(x, y), 1.15 - (y - 9) * 0.03),
    );
    for (const x of [5, 25, 58]) p.rect(x, 16, 3, 26, lit(PT.boards(OAK, 32, 3), x, 3));
    p.line(25, 25, 34, 17, DARKOAK, 2);
    p.line(58, 25, 50, 16, DARKOAK, 2);
    p.rect(3, 40, 60, 6, PT.stone(STONE, 31, 5));
    p.line(17, 14, 17, 21, 0x5a5e6a, 1);
    p.ball(17, 24, 3, 3.4, 0x4a3020);
    p.ball(17, 24, 2, 2.4, 0xffcf66, { amb: 1 });
  });
  B('LORRY', 28, 17, (p) => {
    p.poly(
      [
        [0, 1],
        [28, 1],
        [25, 13],
        [3, 13],
      ],
      (x, y) => shade(PT.metal(0x8b8f9b, 18)(x, y), 1.14 - x * 0.012 - (y > 11 ? 0.2 : 0)),
    );
    p.rect(0, 0, 28, 2, 0x5f636f);
    for (const x of [6, 13, 20]) p.rect(x, 3, 1, 9, 0x5f636f);
  });
  B('TRAIN', 30, 21, (p) => {
    // a small engine with its tub in one piece, short enough for the cage
    p.poly(
      [
        [0, 8],
        [14, 8],
        [13, 17],
        [2, 17],
      ],
      (x, y) => shade(PT.metal(0x7d8494, 22)(x, y), 1.14 - x * 0.02 - (y > 15 ? 0.2 : 0)),
    );
    p.rect(0, 7, 14, 2, 0x565b68);
    p.rect(13, 14, 4, 2, 0x4a4650);
    p.cap(19, 12.5, 26, 12.5, 4, 4, 0x3f7a4c, { amb: 0.45, dif: 0.8 });
    p.rect(22, 9, 1, 8, 0xd9a441);
    p.rect(15, 5, 5, 12, lit(PT.metal(0xa33b26, 23), 15, 5));
    p.rect(14, 4, 7, 2, 0x4a3026);
    p.rect(16, 8, 3, 3, 0xbfe3f0);
    p.rect(25, 3, 3, 7, 0x3a3640);
    p.rect(24, 2, 5, 2, 0x55505c);
    p.ball(29, 13, 1.2, 1.4, 0xffe08a, { amb: 1 });
    p.rect(1, 17, 28, 1, 0x3a3640);
  });
  B('BOX', 14, 15, (p) => {
    p.rect(1, 8, 12, 7, PT.planks(0xb0402a, 24, 3));
    p.rect(1, 8, 12, 1, 0xd9674e);
    p.rect(6, 1, 2, 8, (x) => (x === 6 ? 0xc4ccd8 : 0x7f8794));
    p.rect(2, 0, 10, 2, 0x4a3626);
    p.px(3, 12, 0xffd257);
    p.px(10, 12, 0xffd257);
  });
  B('BOXD', 14, 15, (p) => {
    p.rect(1, 8, 12, 7, PT.planks(0xb0402a, 24, 3));
    p.rect(1, 8, 12, 1, 0xd9674e);
    p.rect(6, 6, 2, 3, 0xc4ccd8);
    p.rect(2, 5, 10, 2, 0x4a3626);
    p.px(3, 12, 0xffd257);
    p.px(10, 12, 0xffd257);
  });
  B('COTTAGE', 50, 42, (p) => {
    chimney(p, 34, 5, 6, 14);
    p.rect(6, 20, 38, 17, lit(PT.boards(0xc9b48c, 25, 5), 6, 38));
    for (const x of [6, 24, 42]) beam(p, x, 20, x, 37);
    p.line(6, 28, 43, 28, DARKOAK, 1);
    gable(p, 6, 44, 20, 25, 4, 4, REDROOF, 25);
    p.rect(4, 36, 42, 6, PT.stone(STONE, 25, 5));
    door(p, 28, 42, 10, 16);
    win(p, 12, 25);
  });
  B('STORE', 66, 48, (p) => {
    p.rect(6, 20, 54, 23, lit(PT.planks(0xa9743f, 26, 4), 6, 54));
    gable(p, 6, 60, 20, 33, 3, 5, 0x4f6b46, 26);
    for (const x of [6, 58]) beam(p, x, 20, x, 43);
    p.rect(4, 42, 58, 6, PT.stone(STONE, 26, 5));
    door(p, 10, 48, 11, 17);
    p.rect(27, 30, 28, 11, 0x2e2430);
    p.rect(28, 37, 26, 3, PT.planks(0xb98448, 27, 3));
    for (const [x, c2] of [
      [31, 0xe08a4a],
      [37, 0xc8321f],
      [43, 0x93a3ba],
      [49, 0xf2b81f],
    ])
      p.ball(x, 35, 2.4, 2.2, c2);
    for (let x = 25; x < 58; x++) p.rect(x, 26, 1, 4 + (floor(x / 4) % 2), floor(x / 4) % 2 ? 0xe6d6b0 : 0xb0402a);
  });
  B('TAVERN', 70, 58, (p) => {
    chimney(p, 52, 4, 8, 18);
    p.rect(7, 22, 56, 31, lit(PT.boards(0xb99a6a, 28, 5), 7, 56));
    for (const x of [7, 25, 43, 61]) beam(p, x, 22, x, 53);
    p.line(7, 37, 62, 37, DARKOAK, 2);
    gable(p, 7, 63, 22, 35, 3, 5, SLATE, 28);
    p.rect(5, 52, 60, 6, PT.stone(STONE, 28, 5));
    door(p, 29, 58, 13, 19);
    win(p, 12, 27);
    win(p, 48, 27);
    win(p, 30, 26, 8, 7);
    win(p, 12, 42);
    win(p, 50, 42);
    p.line(1, 34, 7, 34, DARKOAK, 1);
    p.rect(0, 36, 6, 6, 0xd9a441);
    p.rect(1, 38, 3, 3, 0xfff2c8);
  });
  B('HALL', 78, 86, (p) => {
    p.rect(8, 40, 62, 40, lit(PT.stone(0xb0a894, 29, 7), 8, 62));
    p.poly(
      [
        [3, 42],
        [12, 30],
        [66, 30],
        [75, 42],
      ],
      (x, y) => shade(PT.shingle(REDROOF, 29)(x, y), 1.15 - x * 0.006),
    );
    p.rect(28, 16, 22, 26, lit(PT.stone(0xb0a894, 30, 6), 28, 22));
    p.poly(
      [
        [24, 18],
        [39, 0],
        [54, 18],
      ],
      (x, y) => shade(PT.shingle(0x3f7a68, 30)(x, y), x < 39 ? 1.15 : 0.8),
    );
    p.ball(39, 26, 6.4, 6.4, 0x4a3020);
    p.ball(39, 26, 5.2, 5.2, 0xf6ecd0, { amb: 0.95, dif: 0.1 });
    p.line(39, 26, 39, 22, 0x2a1c14, 1);
    p.line(39, 26, 42, 27, 0x2a1c14, 1);
    p.rect(4, 79, 70, 7, PT.stone(STONE, 29, 5));
    door(p, 32, 86, 14, 22);
    win(p, 14, 48, 7, 10);
    win(p, 57, 48, 7, 10);
    win(p, 14, 66, 7, 7);
    win(p, 57, 66, 7, 7);
  });
  B('BED', 30, 14, (p) => {
    p.rect(1, 1, 2, 13, DARKOAK);
    p.rect(27, 4, 2, 10, DARKOAK);
    p.rect(3, 8, 24, 3, PT.planks(OAK, 31, 3));
    p.rect(3, 5, 24, 3, (x, y) => shade(0xe6dcc6, 1.05 - (y - 5) * 0.12));
    p.rect(4, 3, 6, 3, 0xf4ead6);
    p.rect(11, 4, 16, 5, (x, y) => shade(x % 6 < 3 ? 0x8a3a2c : 0xa84a36, 1.15 - (y - 4) * 0.1));
    p.rect(1, 1, 2, 1, 0xb98448);
  });
  B('LANTERN', 14, 36, (p) => {
    p.rect(6, 8, 2, 27, (x) => shade(0xb06a3c, x < 7 ? 1.2 : 0.7));
    p.rect(3, 34, 8, 2, 0x4c2614);
    p.rect(4, 0, 6, 1, 0x4c2614);
    p.rect(3, 1, 8, 2, 0x8a4a28);
    p.rect(3, 3, 8, 7, (x, y) => shade(0xffd977, 1.15 - abs(y - 6) * 0.07));
    for (const x of [3, 6, 10]) p.rect(x, 3, 1, 7, 0x6e3b22);
    p.rect(3, 10, 8, 1, 0x8a4a28);
  });
  B('FARM', 42, 12, (p) => {
    p.rect(1, 4, 40, 8, lit(PT.planks(0x8a5a30, 32, 4), 1, 40));
    p.rect(2, 2, 38, 3, (x, y) => shade(0x4a3222, 0.8 + hash(x, y, 7) * 0.5));
    for (const x of [1, 20, 39]) p.rect(x, 3, 2, 9, DARKOAK);
  });
  B('KITCHEN', 48, 42, (p) => {
    p.rect(8, 0, 6, 26, lit(PT.brick(0x9a5a44, 33), 8, 6));
    p.rect(7, 0, 8, 2, 0x6a3a2c);
    p.rect(2, 22, 20, 20, lit(PT.stone(STONE, 33, 5), 2, 20));
    p.rect(7, 31, 10, 9, 0x2a1a14);
    p.rect(9, 36, 6, 3, 0xe2622a);
    p.rect(10, 35, 3, 2, 0xffc24a);
    p.ball(12, 21, 7, 4.5, 0x3f3c46, { spec: 0.4 });
    p.rect(5, 17, 15, 1, 0x6a6672);
    p.rect(26, 26, 21, 3, PT.planks(0xb98448, 34, 3));
    p.rect(28, 29, 2, 13, DARKOAK);
    p.rect(43, 29, 2, 13, DARKOAK);
    p.rect(27, 14, 19, 2, PT.planks(0xa9743f, 35, 3));
    for (const [x, c] of [
      [30, 0xc47a48],
      [35, 0x8a9ab0],
      [40, 0xd9a441],
    ])
      p.ball(x, 12, 2, 2.4, c);
  });
  B('SHELF', 44, 34, (p) => {
    p.rect(1, 2, 42, 32, 0x2e2420);
    p.rect(0, 0, 44, 3, PT.planks(0xb98448, 36, 3));
    for (const y of [12, 22, 32]) p.rect(1, y, 42, 2, PT.planks(0xa9743f, y, 3));
    for (const x of [0, 21, 42]) p.rect(x, 2, 2, 32, DARKOAK);
    for (const [x, y, c] of [
      [6, 9, 0x9a9ba2],
      [12, 9, 0x9a9ba2],
      [27, 9, 0xe08a4a],
      [33, 9, 0xe08a4a],
      [6, 19, 0xcf9246],
      [13, 19, 0xd24a38],
      [28, 19, 0x47434c],
      [35, 19, 0x8d6250],
      [8, 29, 0xa86f3a],
      [14, 29, 0xa86f3a],
      [31, 29, 0xf2b81f],
    ])
      p.ball(x + 1, y, 3, 2.8, c, { grain: 0.2 });
  });
  {
    const p = new Pix(9, 9);
    p.ball(4.5, 4.5, 4.3, 4.3, 0x4a4650);
    p.ball(4.5, 4.5, 2.7, 2.7, 0x8a8f9c);
    p.px(4, 4, 0x33303a);
    p.px(4, 2, 0x33303a);
    p.px(4, 6, 0x33303a);
    p.px(2, 4, 0x33303a);
    p.px(6, 4, 0x33303a);
    putSpr('ROLLER', p, 4.5, 4.5);
  }
  B('CATAPULT', 32, 16, (p) => {
    p.rect(1, 8, 30, 4, PT.planks(OAK, 19, 4));
    beam(p, 8, 9, 14, 0);
    beam(p, 21, 9, 15, 0);
    p.line(4, 7, 27, 7, DARKOAK, 1);
  });
  {
    const p = new Pix(30, 9);
    p.cap(3, 5, 23, 5, 1.6, 1.4, 0x9a6a38);
    p.ball(25, 5, 4, 3, 0x6a4a2c);
    p.ball(25, 4, 2.7, 1.6, 0x3a2a1c);
    putSpr('ARM', p.rim(0.7), 4, 5);
  }
  B('BLIMP', 84, 66, (p) => {
    p.poly(
      [
        [2, 12],
        [14, 20],
        [14, 28],
        [2, 36],
      ],
      (x, y) => shade(0xb0402a, 0.9 + hash(0, y) * 0.2),
    );
    p.ball(44, 23, 38, 21, (x) => (floor((x - 44) / 9) % 2 ? 0xe6d6b0 : 0xcfae74), { amb: 0.42, dif: 0.75, grain: 0.05 });
    for (let x = -30; x <= 30; x += 10)
      for (let y = -20; y <= 20; y++) {
        const s = sqrt(max(0, 1 - (y / 21) ** 2));
        p.px(44 + x * s, 23 + y, 0x8a6a40);
      }
    for (const x of [26, 36, 52, 62]) p.line(x, 41, 44 + (x - 44) * 0.8, 56, 0x6a4a2c, 1);
    p.rect(25, 55, 38, 9, lit(PT.planks(OAK, 20, 3), 25, 38));
    p.rect(23, 54, 42, 2, 0xb98448);
    p.rect(27, 64, 34, 2, DARKOAK);
    p.rect(17, 56, 8, 6, PT.metal(0x7f838f, 20));
  });
  B('MOLE', 40, 24, (p) => {
    p.poly(
      [
        [4, 6],
        [10, 2],
        [24, 2],
        [28, 6],
        [28, 18],
        [4, 18],
      ],
      (x, y) => shade(PT.metal(0xc77a2c, 21)(x, y), 1.2 - y * 0.025),
    );
    p.rect(4, 11, 24, 1, 0x7a4416);
    p.rect(13, 4, 9, 6, 0x33303a);
    p.rect(14, 5, 7, 4, 0xbfe3f0);
    p.poly(
      [
        [28, 3],
        [40, 11],
        [28, 19],
      ],
      (x, y) => shade(0xb9bec9, 0.7 + (((x + y * 0.8) % 5) / 5) * 0.55),
    );
    p.rect(2, 7, 3, 6, 0x4a4650);
    p.cap(7, 20, 26, 20, 3.6, 3.6, 0x3f3c46);
    for (const x of [8, 14, 20, 26]) p.ball(x, 20, 2, 2, 0x8a8f9c);
  });
}
