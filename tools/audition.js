// The page for choosing sounds. It is the real game: every sound has a small scene that plays it the
// way the game does, over and over, with take A to E (or the old sound) put in its place.
const HALF = 420,
  GY = 268,
  KEEP = 'coppervale3-sounds';
const A = {
  i: 0,
  take: 'A',
  auto: true,
  full: false,
  t: 0,
  mute: false,
  plays: 0,
  keep: {},
  live: false,
  cue() {
    return LIST[this.i];
  },
  takes(id = this.cue().id) {
    return Object.keys(TAKES[id] || {});
  },
};
try {
  A.keep = JSON.parse(localStorage.getItem(KEEP)) || JSON.parse(JSON.stringify(PICKED));
} catch (_) {
  A.keep = JSON.parse(JSON.stringify(PICKED));
}
// A choice of [] means "none of these". Sounds already settled in picks.json are left out of the list until "Show finished" is on.
A.all = location.hash === '#all';
const inGame = (q) => !!PICKED[q.id],
  shown = (q) => A.all || !inGame(q);
const step1 = (d) => {
  let i = A.i;
  for (let n = 0; n < LIST.length; n++) {
    i = (i + d + LIST.length) % LIST.length;
    if (shown(LIST[i])) break;
  }
  open1(i);
};
const firstOpen = () => {
  const i = LIST.findIndex((q) => shown(q) && !A.keep[q.id]);
  return A.all ? 0 : max(0, i < 0 ? LIST.findIndex(shown) : i);
};
const keepSave = () => {
  try {
    localStorage.setItem(KEEP, JSON.stringify(A.keep));
  } catch (_) {}
};
// The scenes must never touch a saved game or a finished-scenario star on the same web address.
{
  const set = Storage.prototype.setItem,
    del = Storage.prototype.removeItem;
  Storage.prototype.setItem = function (k, v) {
    if (!k.startsWith(KEY)) set.call(this, k, v);
  };
  Storage.prototype.removeItem = function (k) {
    if (!k.startsWith(KEY)) del.call(this, k);
  };
}

// -------------------------------------------------------- a stage to play on
let X = 0,
  C = null,
  S1 = null,
  S2 = null;
const key = (b, on = 1) => {
    RAW[0].down[b] = on;
  },
  tap = (b) => press(0, b);
const box = (x0, x1, y0, y1, m, back = 0) => {
  for (let x = x0; x < x1; x++) for (let y = y0; y < y1; y++) setM(X + x, GY + y, m, back);
};
const put1 = (id, dx, dy = 0, o = {}) => spawn(id, X + dx, GY + dy, o);
const mk = (id, dx, o = {}) => {
  const s = put1(id, dx, 0, { con: 1, team: 0, got: { ...DEF[id].comp }, ...o });
  s.con = 100;
  const L = G.lines;
  G.lines = [];
  finishBuilding(s);
  G.lines = L;
  return s;
};
const power = (s, dx) => {
  const e = mk('STEAM', dx);
  e.bag = { COAL: 20 };
  e.burn = 3000;
  G.lines.push([e.u, s.u]);
  return e;
};
const cave = (m, gap) => {
  box(-300, 300, -110, 90, EARTH, 1);
  box(gap, 300, -110, 90, m, 1);
  box(-130, gap, -28, 0, AIR, 1);
};
function stage(hud) {
  UI.close();
  if (!A.live) {
    A.live = true;
    Object.assign(SCEN.vale, { rain: 0, storm: 0, meteors: 0, quake: 0 });
    newGame('vale', { players: 1, plus: true, seed: 5 });
    resize();
    X = floor(W / 2);
  }
  for (const o of objs) o.gone = true;
  objs = [];
  byId = new Map();
  plats = [];
  parts = [];
  drops = [];
  burning = [];
  burnT.clear();
  decos = [];
  Object.assign(G, {
    lines: [],
    respawn: [],
    goals: [],
    log: [],
    over: 0,
    rain: 0,
    rainT: 0,
    quake: 0,
    erupt: null,
    bolt: 0,
    time: 0.3,
    maxTrees: 0,
    fixWind: 8,
    fixRain: 0,
  });
  G.wealth[0] = 40;
  for (let x = X - HALF; x < X + HALF; x++)
    for (let y = 0; y < 430; y++) setM(x, y, y < GY ? AIR : y < GY + 4 ? TURF : EARTH, y < GY ? 0 : 1);
  const p = G.players[0];
  p.menu = null;
  p.place = null;
  p.win = null;
  p.shake = 0;
  p.red = 0;
  C = newCrew(0, X, GY);
  p.cur = C.u;
  releaseAll();
  UI.root.innerHTML = '';
  p.ui = p.el = undefined;
  if (hud) UI.build();
}
const every = (t, n, at = 0) => t % n === at;

// len: ticks before it starts again with the next take (36 a second)
const SCENES = {
  dig: {
    len: 110,
    set() {
      box(12, 300, -90, 0, EARTH, 1);
    },
    run() {
      key('right');
      key('dig');
    },
  },
  clink: {
    len: 100,
    set() {
      box(12, 300, -90, 0, GRANITE, 1);
    },
    run() {
      key('right');
      key('dig');
    },
  },
  drill: {
    len: 80,
    set() {
      cave(GOLD, 8);
      give(C, 'TFLINT');
    },
    run(t) {
      if (t === 12) tap('item');
    },
  },
  fuse: {
    len: 118,
    set() {
      give(C, 'DYNA');
    },
    run(t) {
      if (t === 8) tap('item');
      if (t > 14 && t < 60) key('left');
      if (t === 60) key('left', 0);
    },
  },
  boom: {
    len: 130,
    set() {
      box(90, 300, -70, 0, ROCK, 1);
      give(C, 'SFLINT');
    },
    run(t) {
      if (t === 12) {
        tap('throw');
      }
      const f = objs.find((o) => o.id === 'SFLINT' && !o.cont && !o.gone);
      if (f && !f.sent) {
        f.sent = 1;
        f.vx = 4;
        f.vy = -2.4;
      }
    },
  },
  crumble: {
    len: 110,
    set() {
      box(40, 130, -96, -68, EARTH);
      box(82, 88, -130, -96, EARTH);
      C.x = X - 10;
    },
    run(t) {
      if (t === 12) {
        box(82, 88, -130, -96, AIR);
        looseGround(X + 85, GY - 99, 6);
      }
    },
  },
  slam: {
    len: 100,
    set() {
      box(40, 130, -96, -68, EARTH);
      box(82, 88, -130, -96, EARTH);
      C.x = X - 10;
    },
    run(t) {
      if (t === 8) {
        box(82, 88, -130, -96, AIR);
        looseGround(X + 85, GY - 99, 6);
      }
    },
  },
  step: {
    len: 110,
    set() {
      C.x = X - 90;
    },
    run() {
      key('right');
    },
  },
  jump: {
    len: 100,
    set() {},
    run(t) {
      if (every(t, 48, 10)) tap('jump');
    },
  },
  thud: {
    len: 80,
    set() {
      C.y = GY - 122;
      setAct(C, 'jump');
      box(-60, -8, -122, -112, EARTH);
    },
    run() {},
  },
  throw: {
    len: 100,
    set() {
      give(C, 'ROCK');
      give(C, 'ROCK');
    },
    run(t) {
      if (every(t, 46, 12)) tap('throw');
    },
  },
  hit: {
    len: 90,
    set() {
      S1 = put1('BAT', 15, -14, { hp: 999 });
    },
    run(t) {
      S1.x = X + 14;
      S1.y = GY - 15;
      S1.vx = S1.vy = 0;
      S1.cool = 50;
      if (every(t, 28, 12)) tap('throw');
    },
  },
  ouch: {
    len: 80,
    set() {
      C.y = GY - 166;
      setAct(C, 'jump');
      box(-60, -8, -166, -156, EARTH);
    },
    run() {},
  },
  death: {
    len: 110,
    set() {
      C.y = GY - 180;
      C.hp = 8;
      setAct(C, 'jump');
      box(-60, -8, -180, -170, EARTH);
    },
    run() {
      G.respawn.length = 0;
    },
  },
  eat: {
    len: 80,
    set() {
      C.hp = 35;
      give(C, 'BREAD');
    },
    run(t) {
      if (t === 14) tap('item');
    },
  },
  rank: {
    len: 90,
    set() {
      box(12, 300, -90, 0, EARTH, 1);
    },
    run(t) {
      key('right');
      key('dig');
      if (t === 25) gainXp(C, 25);
    },
  },
  take: {
    len: 100,
    set() {
      C.x = X - 60;
      for (const d of [-20, 20, 60]) put1('COAL', d, 0, { rest: true });
    },
    run() {
      key('right');
    },
  },
  gem: {
    len: 100,
    set() {
      C.x = X - 60;
      put1('GOLD', -20, 0, { rest: true });
      put1('CRYS', 40, 0, { rest: true });
    },
    run() {
      key('right');
    },
  },
  knock: {
    len: 90,
    set() {},
    run(t) {
      if (every(t, 26, 6)) put1(t < 40 ? 'ROCK' : 'ORE', 25 + t * 0.4, -90, { vx: 0.6 });
    },
  },
  wood: {
    len: 90,
    set() {},
    run(t) {
      if (every(t, 26, 6)) put1('WOOD', 25 + t * 0.4, -90, { vx: 0.6 });
    },
  },
  stow: {
    len: 100,
    set() {
      S1 = put1('LORRY', 45, -1);
    },
    run(t) {
      if (every(t, 28, 12)) put1('ORE', 44 + (t % 7), -90);
    },
  },
  lever: {
    len: 90,
    set() {
      S1 = put1('LORRY', 14, -1);
    },
    run(t) {
      if (every(t, 36, 12)) tap('use');
    },
  },
  coin: {
    len: 100,
    set() {
      S1 = mk('HUT', 45);
    },
    run(t) {
      if (every(t, 48, 14)) {
        put(S1.bag, 'GOLD');
        sell(S1, 'GOLD', 1);
      }
    },
  },
  mop: {
    len: 90,
    set() {
      S1 = put1('MOP', 26, 0, { rest: true });
    },
    run(t) {
      if (every(t, 42, 12)) {
        S1.vx = t < 40 ? 0.7 : -0.7;
        S1.vy = -2;
        S1.dir = sign(S1.vx);
        S1.rest = false;
        snd('mop', S1.x, S1.y, 0.6);
      }
    },
  },
  chop: {
    len: 95,
    set() {
      put1('TREE', 10, 0, { con: 1, k: 0 });
    },
    run() {
      key('dig');
    },
  },
  creak: {
    len: 100,
    set() {
      put1('TREE', 10, 0, { con: 1, k: 1, cut: 6 });
    },
    run(t) {
      key('dig', t > 6 && t < 50 ? 1 : 0);
    },
  },
  timber: {
    len: 120,
    set() {
      S1 = put1('TREE', 10, 0, { con: 1, k: 1 });
    },
    run(t) {
      if (t === 6) fellTree(S1, 1);
    },
  },
  hammer: {
    len: 100,
    set() {
      put1('WINDMILL', 19, 0, { con: 6, team: 0, got: { ...DEF.WINDMILL.comp } });
    },
    run() {
      key('dig');
    },
  },
  done: {
    len: 100,
    set() {
      put1('WINDMILL', 19, 0, { con: 82, team: 0, got: { ...DEF.WINDMILL.comp } });
    },
    run() {
      key('dig');
    },
  },
  door: {
    len: 100,
    set() {
      mk('HUT', 0);
    },
    run(t) {
      if (t === 12 || t === 56) tap('use');
    },
  },
  clank: {
    len: 80,
    set() {
      put1('LORRY', 45, -84);
      box(-60, -10, 0, 1, TURF);
    },
    run() {},
  },
  saw: {
    len: 120,
    set() {
      S1 = mk('SAWMILL', 60);
      power(S1, 150);
      put1('TRUNK', 52, -2, { con: 1 });
    },
    run() {},
  },
  furnace: {
    len: 170,
    set() {
      S1 = mk('FOUNDRY', 60);
      S1.bag = { ORE: 8, COAL: 8 };
    },
    run() {},
  },
  forge: {
    len: 130,
    set() {
      S1 = mk('WORKSHOP', 62);
      power(S1, 150);
      S1.bag = { WOOD: 9, METAL: 9 };
      S1.queue = [0, 0];
    },
    run() {},
  },
  bubble: {
    len: 130,
    set() {
      S1 = mk('LAB', 50);
      power(S1, 130);
      S1.bag = { SULF: 9, ROCK: 9 };
      S1.queue = [0, 0];
    },
    run() {},
  },
  steam: {
    len: 130,
    set() {
      S1 = mk('SAWMILL', 130);
      power(S1, 50);
    },
    run() {},
  },
  pump: {
    len: 130,
    set() {
      box(70, 150, 0, 40, WATER, 1);
      S1 = mk('PUMP', 30);
      power(S1, -70);
      const a = O(S1.in),
        b = O(S1.out);
      Object.assign(a, { x: X + 100, y: GY + 30, vx: 0, vy: 0 });
      Object.assign(b, { x: X + 5, y: GY - 2, vx: 0, vy: 0 });
      C.x = X - 24;
    },
    run() {},
  },
  grind: {
    len: 130,
    set() {
      box(30, 320, -100, 0, EARTH, 1);
      S1 = put1('MOLE', 4, 0, { fuel: 900, dir: 1 });
      C.tgt = S1.u;
      C.seat = 0;
      setAct(C, 'ride');
    },
    run() {
      key('right');
    },
  },
  hum: {
    len: 140,
    set() {
      S1 = mk('ELEVATOR', 0);
      power(S1, 90);
      box(-15, 16, 0, 150, AIR, 1);
      const k = plats[0];
      k.y = GY + 10;
      C.y = k.y;
      C.tgt = k.u;
      setAct(C, 'push');
    },
    run(t) {
      key('down', t < 60 ? 1 : 0);
      key('up', t > 75 ? 1 : 0);
    },
  },
  bell: {
    len: 90,
    set() {
      S1 = mk('ELEVATOR', 0);
      power(S1, 90);
      box(-15, 16, 0, 150, AIR, 1);
      plats[0].y = GY + 110;
      C.x = X - 21;
    },
    run(t) {
      if (t === 12) tap('use');
    },
  },
  launch: {
    len: 100,
    set() {
      S1 = put1('CATAPULT', 4, -1, { dir: 1, bag: { ROCK: 9 } });
      C.tgt = S1.u;
      setAct(C, 'push');
    },
    run(t) {
      if (every(t, 48, 12)) tap('throw');
    },
  },
  rope: {
    len: 90,
    set() {
      box(-100, 160, -100, -88, EARTH);
      give(C, 'ROPE');
    },
    run(t) {
      if (t === 12) tap('item');
      if (t > 24) key('up');
    },
  },
  hook: {
    len: 90,
    set() {
      box(-100, 160, -100, -88, EARTH);
      give(C, 'ROPE');
    },
    run(t) {
      if (t === 12) tap('item');
      if (t > 24) key('up');
    },
  },
  ignite: {
    len: 90,
    set() {
      S1 = put1('TREE', 45, 0, { con: 1, k: 0 });
    },
    run(t) {
      if (t === 12) ignite(S1);
    },
  },
  fire: {
    len: 130,
    set() {
      S1 = put1('TREE', 45, 0, { con: 1, k: 0, fire: 1 });
    },
    run() {},
  },
  hiss: {
    len: 90,
    set() {
      box(20, 110, 0, 30, WATER, 1);
    },
    run(t) {
      if (every(t, 42, 5)) put1('WOOD', 55, -70, { fire: 1 });
    },
  },
  splash: {
    len: 90,
    set() {
      box(-30, 100, 0, 60, WATER, 1);
      C.x = X + 20;
      C.y = GY - 80;
      setAct(C, 'jump');
      box(-90, -30, -80, -70, EARTH);
    },
    run() {},
  },
  thunder: {
    len: 160,
    set() {
      put1('TREE', 70, 0, { con: 1, k: 1 });
      G.fixRain = 0.5;
    },
    run(t) {
      if (t === 14) lightning(X + 70);
    },
  },
  quake: {
    len: 170,
    set() {
      put1('TREE', 60, 0, { con: 1, k: 0 });
      mk('HUT', -60);
    },
    run(t) {
      if (t === 12) {
        G.quake = 110;
        snd('quake', W / 2, H / 2, 3);
      }
    },
  },
  squeak: {
    len: 100,
    set() {
      cave(ROCK, 130);
      S1 = put1('BAT', 60, -14, { hp: 999, t: 50 });
    },
    run(t) {
      C.hp = 100;
      if (t > 30 && every(t, 34)) S1.t = 69;
    },
  },
  wind: {
    len: 300,
    set() {
      for (const d of [-90, 50, 110]) put1('TREE', d, 0, { con: 1, k: d & 1 });
      mk('WINDMILL', -30);
      G.fixWind = 48;
    },
    run() {},
  },
  rain: {
    len: 300,
    set() {
      for (const d of [-80, 60, 120]) put1('TREE', d, 0, { con: 1, k: 0 });
      G.fixRain = 0.9;
      G.fixWind = 14;
    },
    run() {},
  },
  ui: {
    len: 80,
    hud: 1,
    set() {
      for (const k of ['FLINT', 'ROPE', 'BREAD']) give(C, k);
      UI.refresh();
    },
    run(t) {
      if (every(t, 20, 10)) tap('next');
    },
  },
  nope: {
    len: 80,
    hud: 1,
    set() {
      G.wealth[0] = 0;
      mk('HUT', 0);
      enter(
        C,
        objs.find((o) => o.id === 'HUT'),
      );
    },
    run(t) {
      if (every(t, 34, 14)) tap('item');
    },
  },
  goal: {
    len: 110,
    hud: 1,
    set() {
      const h = mk('HUT', 45);
      G.goals = [
        { t: 'Earn coins', n: 60, f: () => G.wealth[0] },
        { t: 'Build a windmill', n: 1, f: () => 0 },
      ];
      S1 = h;
    },
    run(t) {
      if (t === 16) {
        put(S1.bag, 'GOLD', 4);
        sell(S1, 'GOLD', 4);
      }
    },
  },
  win: {
    len: 170,
    hud: 1,
    set() {
      mk('HUT', 45);
      mk('WINDMILL', -40);
    },
    run(t) {
      if (t === 12) endGame(true, 'All goals reached.');
    },
  },
  lose: {
    len: 170,
    hud: 1,
    set() {
      C.hp = 0;
      setAct(C, 'dead');
      C.ang = 1.5;
    },
    run(t) {
      G.respawn.length = 0;
      if (t === 12) endGame(false, 'No crew and no hut left.');
    },
  },
};

// ------------------------------------------------------------ playing them
function begin1() {
  // from the top, and cut off whatever still sounds
  if (AC && Sound.out) {
    master.disconnect();
    master = AC.createGain();
    master.gain.value = SET.vol;
    master.connect(Sound.out);
    Sound.beds = {};
    Sound.last = {};
  }
  const s = SCENES[A.cue().id];
  A.mute = true;
  stage(s.hud);
  s.set();
  parts = [];
  SL = null;
  A.mute = false;
  A.t = 0;
  A.plays = 0;
  snapCam(G.players[0]);
  draw();
}
function nextTake() {
  const L = A.takes();
  if (A.auto && L.length) A.take = L[(L.indexOf(A.take) + 1) % L.length];
}
function open1(i) {
  A.i = (i + LIST.length) % LIST.length;
  A.take = A.takes()[0] || 'old';
  A.auto = true;
  if (el.out) el.out.hidden = true;
  begin1();
  list();
}
const step0 = stepGame;
stepGame = () => {
  if (!A.go) {
    G.wind = G.fixWind;
    G.rain = G.fixRain;
    return;
  }
  const s = SCENES[A.cue().id];
  if (A.t >= s.len) {
    nextTake();
    begin1();
  }
  s.run(A.t++);
  feed(G.players[0]);
  step0();
  G.wind = G.fixWind;
  G.rain = G.fixRain;
};
// The end screen stops the game, so its scenes are timed here.
let endT = 0;
setInterval(() => {
  if (UI.modal !== 'end') {
    endT = 0;
    return;
  }
  if (++endT > 26) {
    endT = 0;
    nextTake();
    begin1();
  }
}, 100);
UI.end = (win, text) => {
  const s = UI.sheet('end'),
    w = $('div', 'card');
  w.append($('h2', '', win ? 'Shift complete' : 'Shift over'), $('p', '', text));
  s.append(w);
};
saveGame = () => false;
UI.pause = () => {};
UI.title = () => start();
const heard = (id) => id === A.cue().id || A.full,
  play0 = Sound.play,
  bed0 = Sound.bed,
  pick0 = Sound.pick;
Sound.play = function (id, x, y, v) {
  if (A.mute || !heard(id)) return;
  if (id === A.cue().id) {
    A.plays++;
    pulse();
  }
  play0.call(this, id, x, y, v);
};
Sound.bed = function (id, v) {
  if (heard(id) && id === A.cue().id && v > 0.05) A.plays++;
  bed0.call(this, id, A.go && heard(id) ? v : 0);
};
Sound.has = function (id) {
  return id === A.cue().id && A.take === 'old' ? false : !!this.bufs[id];
};
Sound.pick = function (id) {
  const b = this.bufs[id];
  if (id === A.cue().id) return A.take === 'old' ? null : (b && b[A.take]) || null;
  const k = A.keep[id];
  return b ? b[k && k.length ? k[floor(Math.random() * k.length)] : 'A'] || null : pick0.call(this, id);
};

// ---------------------------------------------------------------- the panel
const el = {};
const btn = (cl, h, f) => {
    const b = document.createElement('button');
    b.className = cl;
    b.innerHTML = h;
    b.onclick = f;
    return b;
  },
  div = (cl, h = '') => {
    const d = document.createElement('div');
    d.className = cl;
    d.innerHTML = h;
    return d;
  };
// Only what differs from the game, so a finished round is not copied again.
const word = (k) => (k ? [...k].sort().join('') || '-' : ''),
  code = () =>
    LIST.map((q) => {
      const k = word(A.keep[q.id]);
      return k === word(PICKED[q.id]) ? '' : q.code + (k || '-');
    })
      .filter(Boolean)
      .join(' ');
function none() {
  // turn all five down and go to the next one still open; again to take it back
  const id = A.cue().id,
    off = word(A.keep[id]) === '-';
  if (off) delete A.keep[id];
  else A.keep[id] = [];
  keepSave();
  const L = off ? [] : LIST.map((q, i) => i).filter((i) => shown(LIST[i]) && !A.keep[LIST[i].id]);
  if (L.length) open1(L.find((i) => i > A.i) ?? L[0]);
  else {
    draw();
    list();
  }
}
function keepIt(l) {
  const id = A.cue().id,
    k = (A.keep[id] = A.keep[id] || []),
    i = k.indexOf(l);
  if (i < 0) k.push(l);
  else k.splice(i, 1);
  if (!k.length) delete A.keep[id];
  keepSave();
  draw();
  list();
}
function hear(l) {
  A.auto = false;
  A.take = l;
  begin1();
}
function pulse() {
  const b = el.takes && el.takes.querySelector('.now .wave');
  if (b && b.animate) b.animate([{ filter: 'brightness(2.4)' }, { filter: 'none' }], 260);
}
function start() {
  demo = false;
  SET.vol = 0.7;
  SET.plus = true;
  SET.zoom = innerWidth > 760 ? 1 : 0;
  const root = document.body,
    side = div('side'),
    foot = div('foot'),
    ops = div('opts');
  el.list = div('list');
  el.sum = div('sum');
  el.copy = btn('big', 'Copy choices', async () => {
    const t = code() || 'No new choices yet';
    el.out.value = t;
    el.out.hidden = false;
    el.out.select();
    try {
      await navigator.clipboard.writeText(t);
      el.copy.textContent = 'Copied';
    } catch (_) {
      el.copy.textContent = 'Copy the text below';
    }
    setTimeout(() => (el.copy.textContent = 'Copy choices'), 1800);
  });
  el.out = document.createElement('textarea');
  el.out.readOnly = true;
  el.out.hidden = true;
  el.out.setAttribute('aria-label', 'Your choices');
  const end = div('end');
  el.fin = btn('chip', '', () => {
    A.all = !A.all;
    if (!shown(A.cue())) open1(firstOpen());
    else list();
  });
  end.append(el.sum, el.copy, el.out);
  side.append(el.list, end);
  el.head = div('about');
  el.takes = div('takes');
  el.auto = btn('chip', 'Play all five in turn', () => {
    A.auto = !A.auto;
    if (A.auto && A.take === 'old') A.take = A.takes()[0];
    begin1();
  });
  el.old = btn('chip', 'Old sound', () => hear('old'));
  el.full = btn('chip', 'Other sounds too', () => {
    A.full = !A.full;
    draw();
  });
  el.none = btn('chip none', '', none);
  el.none.title = 'X';
  el.auto.title = 'P';
  el.old.title = 'O';
  el.full.title = 'M';
  ops.append(
    btn('chip', '‹ Back', () => step1(-1)),
    btn('chip', 'Next ›', () => step1(1)),
    el.none,
    el.auto,
    el.old,
    el.full,
    el.fin,
  );
  foot.append(el.head, el.takes, ops);
  root.append(side, foot);
  el.gate = div('gate');
  el.gate.append(
    btn('big', 'Start listening', () => {
      audioOn();
      A.go = true;
      el.gate.remove();
      open1(A.i);
    }),
  );
  document.getElementById('app').append(el.gate);
  resize();
  open1(firstOpen());
}
function list() {
  el.list.innerHTML = '';
  let g = '';
  LIST.forEach((q, i) => {
    if (!shown(q)) return;
    if (q.group !== g) el.list.append(div('grp', (g = q.group)));
    const k = A.keep[q.id] || [],
      b = btn(
        'item' + (i === A.i ? ' on' : ''),
        `<i>${q.code}</i><span>${q.name}</span><b>${A.keep[q.id] && !k.length ? '<em>None</em>' : [...k].sort().join(' ')}</b>`,
        () => open1(i),
      );
    el.list.append(b);
    if (i === A.i) requestAnimationFrame(() => b.scrollIntoView({ block: 'nearest', inline: 'nearest' }));
  });
  const L = LIST.filter(shown),
    n = L.filter((q) => A.keep[q.id]).length,
    f = LIST.filter(inGame).length;
  el.sum.textContent = L.length ? `${n} of ${L.length} decided` : 'Every sound is decided.';
  el.fin.hidden = !f;
  el.fin.textContent = A.all ? 'Hide finished' : 'Show finished';
}
function wave(c, id, l) {
  // needs the decoded take, which arrives a moment after the first click
  const b = Sound.bufs[id] && Sound.bufs[id][l],
    g = c.getContext('2d');
  g.clearRect(0, 0, c.width, c.height);
  g.fillStyle = '#ffcf4a';
  if (!b) {
    if (TAKES[id] && TAKES[id][l]) setTimeout(() => c.isConnected && wave(c, id, l), 400);
    g.fillRect(0, 19, c.width, 1);
    return;
  }
  const d = b.buf.getChannelData(0),
    n = c.width / 3;
  for (let i = 0; i < n; i++) {
    let m = 0;
    for (let k = floor((i / n) * d.length), e = floor(((i + 1) / n) * d.length); k < e; k += 4) m = max(m, abs(d[k]));
    const h = max(1, m * 38);
    g.fillRect(i * 3, 20 - h / 2, 2, h);
  }
}
function draw() {
  if (!el.takes) return;
  const q = A.cue(),
    k = A.keep[q.id] || [];
  el.head.innerHTML = `<h2>${q.code} ${q.name}</h2><p>${q.where}</p>`;
  const sig = q.id;
  if (el.takes.dataset.id !== sig) {
    el.takes.dataset.id = sig;
    el.takes.innerHTML = '';
    for (const l of A.takes()) {
      const t = div('take'),
        c = document.createElement('canvas'),
        h = btn('hear', '', () => hear(l));
      c.className = 'wave';
      c.width = 150;
      c.height = 40;
      h.append(div('ltr', l), c);
      h.setAttribute('aria-label', 'Hear take ' + l);
      const p = Array.isArray(q.text) ? q.text['ABCDE'.indexOf(l)] : q.text;
      h.title = p;
      t.append(
        h,
        btn('use', 'Use', () => keepIt(l)),
      );
      t.dataset.l = l;
      el.takes.append(t);
      wave(c, q.id, l);
    }
  }
  for (const t of el.takes.children) {
    const l = t.dataset.l,
      on = k.includes(l);
    t.classList.toggle('now', l === A.take);
    t.classList.toggle('kept', on);
    const u = t.lastChild;
    u.textContent = on ? 'Chosen' : 'Use';
    u.setAttribute('aria-pressed', on);
  }
  const no = word(A.keep[q.id]) === '-';
  el.none.textContent = no ? 'Dismissed, undo' : 'Dismiss all five';
  el.none.classList.toggle('on', no);
  el.none.setAttribute('aria-pressed', no);
  el.auto.classList.toggle('on', A.auto);
  el.old.classList.toggle('on', A.take === 'old');
  el.full.classList.toggle('on', A.full);
  for (const [b, v] of [
    [el.auto, A.auto],
    [el.old, A.take === 'old'],
    [el.full, A.full],
  ])
    b.setAttribute('aria-pressed', v);
}
// Capture, so the game underneath never sees these keys.
addEventListener(
  'keydown',
  (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.target === el.out) return;
    e.stopImmediatePropagation();
    if (!A.go) return;
    const l = e.key.toUpperCase();
    if ('ABCDE'.includes(l) && l.length === 1 && A.takes().includes(l)) {
      if (e.shiftKey) keepIt(l);
      else hear(l);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      step1(1);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      step1(-1);
    } else if (l === 'X') none();
    else if (l === 'O') hear('old');
    else if (l === 'P') el.auto.click();
    else if (l === 'M') el.full.click();
  },
  true,
);
