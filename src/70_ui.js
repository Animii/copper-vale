// ---------------------------------------------------------------- storage
const KEY = 'coppervale3:';
const store = (k, v) => {
  try {
    if (v === undefined) return JSON.parse(localStorage.getItem(KEY + k));
    if (v === null) localStorage.removeItem(KEY + k);
    else localStorage.setItem(KEY + k, JSON.stringify(v));
    return true;
  } catch (e) {
    return v === undefined ? null : false;
  }
};
const SET = Object.assign({ vol: 0.7, zoom: 0, plus: true, players: 1, dark: true }, store('set') || {});

// ------------------------------------------------------------------ input
const MAPS = [
  {
    KeyA: 'left',
    KeyD: 'right',
    KeyW: 'up',
    KeyS: 'down',
    Space: 'jump',
    KeyE: 'dig',
    KeyJ: 'dig',
    KeyQ: 'throw',
    KeyK: 'throw',
    KeyF: 'use',
    KeyC: 'use',
    KeyX: 'item',
    KeyL: 'item',
    KeyR: 'next',
    KeyV: 'next',
    Tab: 'crew',
  },
  {
    ArrowLeft: 'left',
    ArrowRight: 'right',
    ArrowUp: 'up',
    ArrowDown: 'down',
    Enter: 'jump',
    Numpad0: 'jump',
    Comma: 'dig',
    Numpad1: 'dig',
    Period: 'throw',
    Numpad2: 'throw',
    Slash: 'use',
    Minus: 'use',
    Numpad3: 'use',
    ShiftRight: 'item',
    Numpad5: 'item',
    KeyM: 'next',
    Numpad4: 'next',
    KeyN: 'crew',
    Numpad6: 'crew',
  },
];
const SOLO_EXTRA = {
  ArrowLeft: 'left',
  ArrowRight: 'right',
  ArrowUp: 'up',
  ArrowDown: 'down',
  Comma: 'dig',
  Period: 'throw',
  Slash: 'use',
  Minus: 'use',
};
const LABEL = [
  { dig: 'E', throw: 'Q', use: 'F', item: 'X', jump: 'Space', next: 'R', crew: 'Tab' },
  { dig: ',', throw: '.', use: '/', item: 'R-Shift', jump: 'Enter', next: 'M', crew: 'N' },
];
const mkRaw = () => ({ down: {}, hit: {}, tx: 0, ty: 0, touch: {}, pad: {} });
const RAW = [mkRaw(), mkRaw()];
let TOUCH = matchMedia('(pointer:coarse)').matches || navigator.maxTouchPoints > 0;
const press = (i, b) => {
  const r = RAW[i];
  r.hit[b] = 1;
  if (b === 'next' || b === 'crew') UI.quick(i, b);
};
addEventListener('keydown', (e) => {
  if (e.ctrlKey) return;
  if (UI.modal) {
    if (e.code === 'Escape') UI.escape();
    return;
  }
  if (!G || demo) return;
  if (e.code === 'Escape' || e.code === 'KeyP') {
    e.preventDefault();
    UI.escape();
    return;
  }
  if (e.repeat) {
    if (e.code !== 'F5') e.preventDefault();
    return;
  }
  if (G.players.length < 2 && (e.code === 'KeyM' || e.code === 'KeyB')) {
    UI.toggleMap();
    return;
  }
  if (e.code === 'Equal' || e.code === 'NumpadAdd') {
    UI.zoom(1);
    return;
  }
  if (e.code === 'NumpadSubtract' || (e.code === 'Minus' && G.players.length < 2)) {
    UI.zoom(-1);
    return;
  }
  if (/^Digit[1-9]$/.test(e.code)) {
    UI.digit(+e.code[5] - 1);
    return;
  }
  for (let i = 0; i < 2; i++) {
    const b = MAPS[i][e.code];
    if (b && i < G.players.length) {
      e.preventDefault();
      RAW[i].down[b] = 1;
      press(i, b);
      audioOn();
      return;
    }
  }
  if (G.players.length < 2 && SOLO_EXTRA[e.code]) {
    e.preventDefault();
    RAW[0].down[SOLO_EXTRA[e.code]] = 1;
    press(0, SOLO_EXTRA[e.code]);
    audioOn();
  }
});
addEventListener('keyup', (e) => {
  for (let i = 0; i < 2; i++) {
    const b = MAPS[i][e.code];
    if (b) RAW[i].down[b] = 0;
  }
  if (SOLO_EXTRA[e.code] && (!G || G.players.length < 2)) RAW[0].down[SOLO_EXTRA[e.code]] = 0;
});
const releaseAll = () => {
  for (const r of RAW) {
    r.down = {};
    r.hit = {};
    r.tx = r.ty = 0;
    r.touch = {};
    r.pad = {};
  }
};
addEventListener('blur', releaseAll);
addEventListener('visibilitychange', () => {
  if (document.hidden) {
    releaseAll();
    if (G && !demo && !UI.modal) UI.pause();
    if (G && !demo) saveGame();
  }
});
function readPads() {
  const P = navigator.getGamepads ? [...navigator.getGamepads()].filter(Boolean) : [];
  if (!G) return;
  const n = G.players.length;
  P.slice(0, 2).forEach((g, k) => {
    const i = n > 1 ? (P.length > 1 ? k : 1) : 0,
      r = RAW[i],
      b = (j) => g.buttons[j] && g.buttons[j].pressed,
      ax = g.axes[0] || 0,
      ay = g.axes[1] || 0;
    const now = {
      left: b(14) || ax < -0.4,
      right: b(15) || ax > 0.4,
      up: b(12) || ay < -0.5,
      down: b(13) || ay > 0.5,
      jump: b(0),
      dig: b(2) || b(7),
      throw: b(1) || b(6),
      use: b(3),
      item: b(5),
      next: b(4),
      crew: b(8),
      menu: b(9),
    };
    for (const q in now) {
      if (now[q] && !r.pad[q]) {
        if (q === 'menu') UI.escape();
        else press(i, q);
      }
    }
    r.pad = now;
  });
}
function feed(p) {
  const r = RAW[p.i],
    c = O(p.cur),
    on = (b) => r.down[b] || r.touch[b] || r.pad[b],
    h = r.hit;
  r.hit = {};
  if (!c) return;
  const x = clamp((on('right') ? 1 : 0) - (on('left') ? 1 : 0) + r.tx, -1, 1),
    y = clamp((on('down') ? 1 : 0) - (on('up') ? 1 : 0) + r.ty, -1, 1);
  if (p.menu) {
    const nx = x !== (p.mx || 0) || h.left || h.right ? x : 0,
      ny = y !== (p.my || 0) || h.up || h.down ? y : 0;
    p.mx = x;
    p.my = y;
    if (nx || ny) UI.nav(p, nx, ny);
    if (h.throw || h.item || h.jump) UI.pickSel(p);
    else if (h.use || h.dig) UI.closeMenu(p, true);
    c.in = blankIn();
    return;
  }
  p.mx = x;
  p.my = y;
  if (!alive(c)) {
    c.in = blankIn();
    return;
  }
  const I = blankIn();
  I.x = x;
  I.y = y;
  for (const b of ['jump', 'dig', 'throw', 'use', 'item']) {
    I[b] = on(b) ? 1 : 0;
    I[b + 'P'] = h[b] ? 1 : 0;
  }
  if (h.up && c.act === 'walk' && !p.place && !p.span) I.jumpP = 1;
  if (p.place) {
    const ok = I.itemP || I.useP || I.throwP;
    if (ok) UI.place(p, c);
    else if (I.digP) {
      p.place = null;
      UI.refresh();
    }
    I.itemP = I.useP = I.throwP = I.digP = I.throw = I.dig = 0;
    if (!alive(c) || c.act !== 'walk') p.place = null;
  }
  if (p.span) {
    // walk about with the preview, up and down tilt it
    const k = held(c),
      Z = k && SPANS[k.id];
    if (c.act !== 'walk' || !Z || c.inside) {
      p.span = null;
      UI.refresh();
    } else {
      if (y && y !== p.sy) p.span.t = clamp((p.span.t ?? 0) + y, -1, 1);
      p.sy = y;
      if (I.itemP || I.useP || I.throwP) {
        const q = Z.plan(c, p.span.t),
          bad = Z.bad(q);
        if (bad) {
          sayC(c, bad);
          snd('nope');
        } else {
          p.span = null;
          Z.lay(c, q);
          UI.refresh();
        }
      } else if (I.digP) {
        p.span = null;
        UI.refresh();
      }
      I.y = I.jump = I.jumpP = I.dig = I.digP = I.throw = I.throwP = I.use = I.useP = I.item = I.itemP = 0;
      if (I.x) {
        const a = c.x + I.x * (3 + c.vx * c.vx);
        let firm = false;
        for (let q = -4; q < 9 && !firm; q++) firm = gnd(floor(a), floor(c.y) + q);
        if (!firm || wallAt(c.x, c.y, I.x)) {
          c.dir = I.x;
          I.x = 0;
        }
      } // never over the edge, never up the wall
    }
  }
  c.in = I;
}

// ---------------------------------------------------------------- the DOM
const $ = (t, cl, h, on) => {
  const e = document.createElement(t);
  if (cl) e.className = cl;
  if (h !== undefined) e.innerHTML = h;
  if (on)
    e.addEventListener('click', (ev) => {
      ev.preventDefault();
      audioOn();
      snd('ui');
      on(ev);
    });
  return e;
};
function icon(id, s = 0) {
  // small canvas copy of a sprite
  const c = $('canvas', 'ico'),
    n = id === 'MOP' ? 'MOP0' : id,
    p = SPR[n];
  if (!p) return c;
  c.width = p.w;
  c.height = p.h;
  const g = c.getContext('2d');
  g.drawImage(p.c, 0, 0);
  if (id === 'WINDMILL') {
    c.width = 60;
    c.height = 66;
    const q = c.getContext('2d');
    q.drawImage(p.c, 11, 4);
    q.drawImage(SPR.SAILS.c, 0, 0, 71, 71, 5, -4, 50, 50);
  }
  c.style.aspectRatio = c.width + '/' + c.height;
  if (s) {
    c.style.width = c.width * s + 'px';
    c.style.height = c.height * s + 'px';
  }
  return c;
}
/* exported demo -- 80_main.js assigns it */
let PORT = [],
  demo = false;
function roomFor(a, b) {
  // moves a box down when the one above it has grown into it
  a.style.marginTop = '';
  const p = a.getBoundingClientRect(),
    q = b.getBoundingClientRect(),
    k = a.offsetHeight ? p.height / a.offsetHeight : 1,
    d = q.bottom + 4 - p.top;
  if (q.height && p.left < q.right && q.left < p.right && d > 0 && p.top >= q.top) a.style.marginTop = ceil(d / (k || 1)) + 'px';
}
const UI = {
  modal: null,
  mapOn: false,
  init() {
    this.root = document.getElementById('ui');
    PORT = SHIRT.map((_, i) => portrait(i));
    document.addEventListener('contextmenu', (e) => {
      if (e.target.closest('#app')) e.preventDefault();
    });
    addEventListener(
      'touchstart',
      () => {
        if (!TOUCH) {
          TOUCH = true;
          if (G && !demo) this.build();
        }
      },
      { passive: true },
    );
    canvas.addEventListener('pointerdown', (e) => {
      audioOn();
      if (!G || demo || this.modal) return;
      this.tapWorld(e);
    });
    addEventListener('resize', () => {
      resize();
      if (G && !demo) this.build();
    });
  },
  tapWorld(e) {
    // tap a crew mate to take over; never digs
    const k = devicePixelRatio || 1;
    for (const p of G.players) {
      const q = p.rect;
      if (!q) continue;
      const x = e.clientX * k,
        y = e.clientY * k;
      if (x < q.x || y < q.y || x > q.x + q.w || y > q.y + q.h) continue;
      const wx = p.cam.x + (x - q.x) / q.z,
        wy = p.cam.y + (y - q.y) / q.z;
      const c = objs.find(
        (o) => o.id === 'CREW' && alive(o) && o.team === p.team && !G.isPlayer(o) && abs(o.x - wx) < 12 && wy > o.y - 26 && wy < o.y + 6,
      );
      if (c && !G.melee) {
        selectCrew(p, c);
        snd('ui');
      }
    }
  },
  build() {
    // HUD for each player
    const R = this.root;
    R.innerHTML = '';
    releaseAll();
    document.body.classList.toggle('touch', TOUCH);
    document.body.classList.toggle('two', G.players.length > 1);
    for (const p of G.players) {
      const e = $('div', 'pane p' + p.i);
      p.el = e;
      R.append(e);
      const q = p.rect,
        k = devicePixelRatio || 1;
      e.style.cssText = `left:${q.x / k}px;top:${q.y / k}px;width:${q.w / k}px;height:${q.h / k}px`;
      const top = $('div', 'top'),
        who = $('button', 'who', '', () => (colony() ? this.people(p) : this.crew(p)));
      p.ui = { port: $('canvas'), nm: $('b'), hp: $('i'), air: $('i'), airB: $('span', 'bar air') };
      p.ui.port.width = p.ui.port.height = 22;
      const bars = $('span', 'bars'),
        hb = $('span', 'bar');
      hb.append(p.ui.hp);
      p.ui.airB.append(p.ui.air);
      bars.append(p.ui.nm, hb, p.ui.airB);
      who.append(p.ui.port, bars);
      top.append(who);
      p.ui.coin = colony() ? $('button', 'coin folk', '', () => this.people(p)) : $('span', 'coin');
      if (!G.melee) top.append(p.ui.coin);
      p.ui.goal = $('button', 'goal', '', () => {
        p.goalBig = !p.goalBig;
        this.hud(true);
      });
      top.append(p.ui.goal);
      if (!p.i) {
        const r = $('span', 'sys');
        if (colony()) top.append($('button', 'chip planb', 'Plan', openPlan));
        if (G.plus && G.players.length < 2) r.append($('button', 'chip', 'Map', () => this.toggleMap()));
        r.append($('button', 'chip', 'Menu', () => this.pause()));
        top.append(r);
      }
      e.append(top);
      p.ui.tip = $('div', 'tip');
      e.append(p.ui.tip);
      p.ui.log = $('div', 'log');
      e.append(p.ui.log);
      p.ui.slots = $('div', 'slots');
      if (TOUCH) this.stick(e, p.i, p.ui.slots);
      e.append(p.ui.slots);
      p.ui.sig = ''; /* the pack and the buttons lie on top of the stick's area */
      p.ui.acts = $('div', 'acts');
      e.append(p.ui.acts);
      p.ui.b = {};
      for (const [b, l] of [
        ['use', 'Use'],
        ['item', 'Item'],
        ['jump', 'Jump'],
        ['throw', 'Throw'],
        ['dig', 'Dig'],
      ]) {
        const t = $('button', 'act ' + b);
        t.append($('span', '', l));
        if (!TOUCH) t.append($('kbd', '', LABEL[p.i][b]));
        this.hold(t, p.i, b);
        p.ui.acts.append(t);
        p.ui.b[b] = t;
      }
    }
    this.hud(true);
    for (const p of G.players) if (p.menu) this.draw(p);
  },
  hold(t, i, b) {
    const on = (e) => {
        e.preventDefault();
        audioOn();
        try {
          t.setPointerCapture(e.pointerId);
        } catch (_) {}
        RAW[i].touch[b] = 1;
        press(i, b);
        t.classList.add('on');
      },
      off = () => {
        RAW[i].touch[b] = 0;
        t.classList.remove('on');
      };
    t.addEventListener('pointerdown', on);
    for (const q of ['pointerup', 'pointercancel', 'lostpointercapture']) t.addEventListener(q, off);
  },
  stick(e, i, sl) {
    const z = $('div', 'zone'),
      s = $('div', 'stick'),
      n = $('i');
    s.append(n);
    z.append(s);
    e.append(z);
    let id = null,
      ox = 0,
      oy = 0;
    const set = (x, y) => {
      const L = hypot(x, y),
        R = 38,
        r = RAW[i];
      const u = L > R ? (x / L) * R : x,
        v = L > R ? (y / L) * R : y;
      n.style.transform = `translate(${u}px,${v}px)`;
      if (L < 11) {
        r.tx = r.ty = 0;
        return;
      }
      const a = x / L,
        b = y / L;
      r.tx = abs(a) > 0.38 ? sign(a) : 0;
      r.ty = abs(b) > 0.42 ? sign(b) : 0;
    };
    const start = (ev, x, y) => {
      audioOn();
      id = ev.pointerId;
      try {
        z.setPointerCapture(id);
      } catch (_) {}
      const q = z.getBoundingClientRect();
      ox = clamp(x - q.left, 54, q.width - 40);
      oy = clamp(y - q.top, 40, q.height - 54);
      s.style.left = ox + 'px';
      s.style.top = oy + 'px';
      s.style.bottom = 'auto';
      s.classList.add('on');
      set(ev.clientX - q.left - ox, ev.clientY - q.top - oy);
    };
    z.addEventListener('pointerdown', (ev) => {
      ev.preventDefault();
      start(ev, ev.clientX, ev.clientY);
    });
    z.addEventListener('pointermove', (ev) => {
      if (ev.pointerId !== id) return;
      const q = z.getBoundingClientRect();
      set(ev.clientX - q.left - ox, ev.clientY - q.top - oy);
    });
    const end = (ev) => {
      if (ev.pointerId !== id) return;
      id = null;
      s.classList.remove('on');
      s.style.cssText = '';
      set(0, 0); /* back to its corner, off the pack */
    };
    z.addEventListener('pointerup', end);
    z.addEventListener('pointercancel', end);
    // The pack: a tap picks the item, also while the other thumb steers. A thumb that slides off a slot steers.
    let tap = null;
    sl.addEventListener('pointerdown', (ev) => {
      const b = ev.target.closest('.slot');
      if (b) tap = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, k: [...sl.children].indexOf(b) };
    });
    sl.addEventListener('pointermove', (ev) => {
      if (!tap || ev.pointerId !== tap.id || hypot(ev.clientX - tap.x, ev.clientY - tap.y) < 12) return;
      const q = z.getBoundingClientRect(),
        t = tap;
      tap = null;
      if (id === null && t.x < q.right) start(ev, t.x, t.y);
    });
    sl.addEventListener('pointerup', (ev) => {
      if (!tap || ev.pointerId !== tap.id) return;
      const c = O(G.players[i].cur),
        k = tap.k;
      tap = null;
      if (c && c.inv[k]) {
        c.sel = k;
        this.refresh();
      }
    });
    sl.addEventListener('pointercancel', () => {
      tap = null;
    });
  },
  refresh() {
    for (const p of G ? G.players : []) if (p.ui) p.ui.sig = '';
    if (G && !demo) this.hud(true);
  },
  hud(force) {
    if (!G || demo) return;
    for (const p of G.players) {
      const u = p.ui,
        c = O(p.cur);
      if (!u) continue;
      if (p.menu && p.menu.cargo && (!c || c.tgt !== p.menu.cargo)) this.closeMenu(p);
      const set = (e, t) => {
        if (e._t !== t) {
          e._t = t;
          e.innerHTML = t;
        }
      };
      if (c) {
        if (u.pc !== c.col || force) {
          u.pc = c.col;
          const g = u.port.getContext('2d');
          g.clearRect(0, 0, 22, 22);
          g.drawImage(PORT[c.col], 0, 0);
        }
        set(
          u.nm,
          c.name +
            (G.melee
              ? ' ' + '♥'.repeat(max(0, G.lives[c.team]))
              : ' <small>' +
                (deepMode() && under(c.x, c.y - 8) && metres(c.y) > 3 ? metres(c.y) + ' m deep' : RANKS[rank(c)]) +
                '</small>'),
        );
        u.hp.style.width = max(0, c.hp) + '%';
        u.hp.className = c.hp < 35 ? 'low' : '';
        u.air.style.width = c.air + '%';
        u.airB.style.visibility = c.air < 99 ? 'visible' : 'hidden';
        const sig = c.u + '|' + c.sel + '|' + slots(c) + '|' + c.inv.map((o) => o.u).join() + '|' + !!c.inside;
        if (sig !== u.sig) {
          u.sig = sig;
          u.slots.innerHTML = '';
          for (let k = 0; k < max(slots(c), c.inv.length); k++) {
            const o = c.inv[k],
              b = $('button', 'slot' + (k === c.sel && o ? ' sel' : ''), '', () => {
                if (c.inv[k]) {
                  c.sel = k;
                  this.refresh();
                }
              });
            if (o) {
              b.append(icon(o.id));
              b.title = D(o).name;
              b.setAttribute('aria-label', D(o).name);
            }
            u.slots.append(b);
          }
          const h = held(c);
          if (h) u.slots.append($('span', 'hn', D(h).name));
        }
        const lab = (b, k) => {
          const t = u.b[b],
            s = t.firstChild;
          if (!k) {
            t.classList.add('off');
            return;
          }
          t.classList.remove('off');
          if (s.textContent !== k) s.textContent = k;
        };
        if (p.menu) {
          for (const b in u.b) lab(b, null);
        } else if (p.place) {
          const pr = placeProblem(p.place, round(c.x), floor(c.y));
          lab('item', pr ? null : 'Build here');
          lab('dig', 'Cancel');
          lab('throw', null);
          lab('use', null);
          lab('jump', null);
        } else if (p.span) {
          const Z = held(c) && SPANS[held(c).id];
          lab('item', !Z || Z.bad(Z.plan(c, p.span.t)) ? null : 'Build');
          lab('dig', 'Cancel');
          lab('throw', null);
          lab('use', null);
          lab('jump', null);
        } else {
          const d = ctxDig(c),
            t = ctxThrow(c),
            s = ctxUse(c),
            i = ctxItem(c);
          lab('dig', d && d.t);
          lab('throw', t && t.t);
          lab('use', s && s.t);
          lab('item', i && i.t);
          lab('jump', c.inside ? null : 'Jump');
          u.b.item.classList.toggle('dim', !!(i && i.off));
        }
      }
      if (!G.melee) set(u.coin, colony() ? `${folk().length} <small>${moodWord(avgMood())}</small>` : G.wealth[p.team] + '');
      let gt = '';
      if (p.i === 0 && G.id === 'first' && G.tut < TUTOR.length) gt = '';
      else if (G.goals.length && p.i === 0) {
        const L = G.goals.filter((g) => !g.hide);
        const cur = L.find((g) => !g.done),
          hint = colony() ? colonyHint() : gapHint(c);
        const row = (g) => `<span class="${g.done ? 'dn' : ''}">${g.t} <em>${min(g.n, g.f())}/${g.n}</em></span>`;
        gt = L.length
          ? (p.goalBig ? L.map(row).join('') : cur ? row(cur) : '<span>All goals reached</span>') +
            (hint ? `<span class="gap">${hint}</span>` : '')
          : '';
      }
      set(u.goal, gt);
      u.goal.style.display = gt ? '' : 'none';
      let tip = '';
      if (G.id === 'first' && G.tut < TUTOR.length && !p.menu)
        tip = TUTOR[G.tut].t.replace(
          /\{(\w+)\}/g,
          (_, k) =>
            '<kbd>' +
            (TOUCH ? { dig: 'Dig', throw: 'Throw', use: TUTOR[G.tut].btn || 'Enter', item: 'Build' }[k] || k : LABEL[p.i][k]) +
            '</kbd>',
        );
      else if (p.place && c) {
        const pr = placeProblem(p.place, round(c.x), floor(c.y));
        tip =
          DEF[p.place].name +
          ': ' +
          (pr ||
            'good spot' + (p.place === 'ELEVATOR' && G.plus ? shaftNote(round(c.x), floor(c.y)) + noCable(round(c.x), floor(c.y)) : '')) +
          '. Needs ' +
          costText(DEF[p.place].comp) +
          '.';
      } else if (p.span && c && held(c) && SPANS[held(c).id]) {
        const Z = SPANS[held(c).id];
        tip = Z.tip(Z.plan(c, p.span.t));
      } else if (c && !p.menu && gear.length && boxTip(c)) tip = boxTip(c);
      else if (c && !p.menu && hoseTip(c)) tip = hoseTip(c);
      else if (G.banner && G.banner.until > tick && !p.menu) tip = G.banner.t;
      set(u.tip, tip);
      u.tip.style.display = tip ? '' : 'none';
      if (tip && (u.tipT !== tip + gt || tick % 20 === 0)) {
        u.tipT = tip + gt;
        roomFor(u.tip, u.goal);
        roomFor(u.log, u.tip);
      } else if (!tip && u.tipT) {
        u.tipT = '';
        u.log.style.marginTop = '';
      }
      set(
        u.log,
        G.log
          .filter((l) => tick - l.at < 170 && (l.team === p.team || G.melee))
          .slice(-3)
          .map((l) => `<span>${l.t}</span>`)
          .join(''),
      );
    }
  },
  quick(i, b) {
    const p = G.players[i];
    if (!p) return;
    const c = O(p.cur);
    if (b === 'next' && c && c.inv.length) {
      c.sel = (c.sel + 1) % c.inv.length;
      this.refresh();
      snd('ui');
    }
    if (b === 'crew' && !G.melee) {
      const n = nextCrew(p);
      if (n) {
        selectCrew(p, n);
        snd('ui');
      }
    }
  },
  digit(k) {
    const p = G.players[0],
      c = O(p.cur);
    if (p.menu) return;
    if (c && c.inv[k]) {
      c.sel = k;
      this.refresh();
    }
  },
  zoom(d) {
    SET.zoom = clamp(SET.zoom + d, -2, 3);
    store('set', SET);
    resize();
    this.build();
  },
  toggleMap() {
    if (!G.plus || G.players.length > 1) return;
    this.mapOn = !this.mapOn;
  },
  escape() {
    const p = G && G.players.find((q) => q.menu || q.place || q.span);
    if (this.modal === 'pause') return this.resume();
    if (this.modal === 'plan') return closePlan();
    if (this.modal) return;
    if (this.mapOn) {
      this.mapOn = false;
      return;
    }
    if (p) {
      if (p.place || p.span) {
        p.place = p.span = null;
        this.refresh();
      } else this.closeMenu(p, true);
      return;
    }
    this.pause();
  },

  // --- in-world windows. The valley keeps running behind them.
  open(p, m) {
    p.menu = m;
    m.sel = clamp(m.sel ?? 0, 0, max(0, m.items.length - 1));
    this.draw(p);
    this.hud(true);
  },
  closeMenu(p, back) {
    const m = p.menu;
    if (!m) return;
    const c = O(p.cur);
    p.menu = null;
    if (p.win) {
      p.win.remove();
      p.win = null;
    }
    if (back && c && c.inside) leave(c);
    this.refresh();
  },
  draw(p) {
    const was = p.win && p.win.querySelector('.grid'),
      keep = was && p.winKey === this.winKey(p.menu) ? was.scrollTop : 0;
    if (p.win) p.win.remove();
    const m = p.menu;
    if (!m || !p.el) return;
    const w = (p.win = $('div', 'win' + (m.list ? ' list' : ''))),
      hd = $('div', 'hd' + (m.tabs && m.tabs.length > 4 ? ' many' : ''));
    hd.append($('b', '', m.title));
    if (m.tabs) {
      const t = $('span', 'tabs');
      for (const [n, f, on] of m.tabs) t.append($('button', on ? 'on' : '', n, f));
      hd.append(t);
    }
    hd.append($('button', 'x', O(p.cur) && O(p.cur).inside ? 'Leave' : 'Close', () => this.closeMenu(p, true)));
    w.append(hd);
    const g = $('div', 'grid');
    m.items.forEach((it, k) => {
      const b = $('button', 'cell' + (k === m.sel ? ' sel' : '') + (it.off ? ' off' : ''), '', () => {
        m.sel = k;
        this.pickSel(p);
      });
      b.addEventListener('pointerenter', (e) => {
        if (e.pointerType === 'mouse') {
          m.sel = k;
          this.mark(p);
        }
      });
      if (it.ic) b.append(typeof it.ic === 'string' ? icon(it.ic) : it.ic);
      if (m.list) {
        const t = $('span', 'tx', `<b>${it.n}</b><small>${it.d || ''}</small>`);
        b.append(t);
      }
      if (it.r) b.append($('span', 'r', it.r));
      g.append(b);
    });
    if (!m.items.length) g.append($('p', 'none', m.none || 'Nothing here'));
    w.append(g);
    m.inf = $('div', 'inf');
    w.append(m.inf);
    p.el.append(w);
    this.mark(p, true);
    p.winKey = this.winKey(m);
    m.keep = keep;
    g.scrollTop = keep;
    const more = $('div', 'more');
    g.after(more);
    m.more = () => {
      more.style.bottom = m.inf.offsetHeight + 'px';
      more.classList.toggle('on', g.scrollTop + g.clientHeight < g.scrollHeight - 6);
    };
    g.addEventListener('scroll', m.more, { passive: true });
    m.more();
  },
  winKey(m) {
    return m ? m.title + '|' + ((m.tabs || []).find((t) => t[2]) || [''])[0] : '';
  },
  mark(p, first) {
    const m = p.menu;
    if (!m || !p.win) return;
    const L = p.win.querySelectorAll('.cell');
    L.forEach((e, k) => e.classList.toggle('sel', k === m.sel));
    const it = m.items[m.sel];
    m.inf.innerHTML = m.list
      ? m.foot
        ? m.foot()
        : ''
      : it
        ? `<b>${it.n}</b> ${it.d || ''}` + (m.foot ? `<em>${m.foot()}</em>` : '')
        : m.foot
          ? `<em>${m.foot()}</em>`
          : '';
    if (!first && L[m.sel]) L[m.sel].scrollIntoView({ block: 'nearest' });
  },
  nav(p, x, y) {
    const m = p.menu;
    if (m.tabs && ((y < 0 && m.sel < (m.list ? 1 : 1)) || (m.list && x))) {
      const i = m.tabs.findIndex((t) => t[2]),
        n = m.tabs[(i + (x || 1) + m.tabs.length) % m.tabs.length];
      if (x || !m.items.length) {
        n[1]();
        snd('ui');
        return;
      }
    }
    if (!m.items.length) {
      if (x && m.tabs) {
        const i = m.tabs.findIndex((t) => t[2]);
        m.tabs[(i + x + m.tabs.length) % m.tabs.length][1]();
      }
      return;
    }
    const el = p.win.querySelector('.cell'),
      cols = m.list ? 1 : max(1, floor(p.win.querySelector('.grid').clientWidth / (el.offsetWidth + 4)));
    if (y < 0 && m.sel - cols < 0 && m.tabs) {
      const i = m.tabs.findIndex((t) => t[2]);
      m.tabs[(i + 1) % m.tabs.length][1]();
      snd('ui');
      return;
    }
    m.sel = clamp(m.sel + (m.list ? y : x + y * cols), 0, m.items.length - 1);
    this.mark(p);
    snd('ui');
  },
  pickSel(p) {
    const m = p.menu,
      it = m && m.items[m.sel];
    if (!it) return;
    if (it.off) {
      snd('nope');
      m.inf.innerHTML = `<b>${it.off}</b>`;
      return;
    }
    it.f();
    snd('ui');
  },
  building(p, c, b) {
    const d = D(b);
    if (d.base && colony()) return this.stockroom(p, c, b, p.baseTab === 'Trader' ? 'Trader' : 'Stock');
    if (d.base) return this.base(p, c, b, p.baseTab || (deepMode() ? 'Orders' : 'Buy'));
    if (d.dock) return this.depot(p, c, b, p.menu ? p.depotTab || 'Stock' : 'Stock');
    if (b.id === 'CRUSHER') return this.crusher(p, c, b);
    const bagRow = () =>
      Object.keys(b.bag)
        .map((k) => b.bag[k] + ' ' + DEF[k].name.toLowerCase())
        .join(', ') || 'empty';
    const items = [];
    (d.make || []).forEach((r, i) => {
      if (!offered(r.out)) return;
      const n = (b.queue || []).filter((q) => q === i).length;
      items.push({
        ic: r.out,
        n: (r.n > 1 ? r.n + ' ' : '') + DEF[r.out].name,
        d: costText(r.need) + (r.auto ? ', starts by itself' : ''),
        r: b.job && b.job.i === i ? round((b.job.t / r.t) * 100) + '%' : n ? '+' + n : '',
        off: locked(r.out),
        f: () => {
          (b.queue = b.queue || []).length < 6 && b.queue.push(i);
          this.pull(c, b, r);
          this.building(p, c, b);
        },
      });
    });
    for (const k in b.bag)
      items.push({
        ic: k,
        n: 'Take ' + DEF[k].name.toLowerCase(),
        d: b.bag[k] + ' inside',
        r: b.bag[k],
        f: () => {
          if (c.inv.length >= slots(c)) return sayC(c, 'Hands full');
          put(b.bag, k, -1);
          give(c, k);
          this.building(p, c, b);
        },
      });
    if (b.id === 'WINDMILL' || b.id === 'STEAM')
      items.unshift({
        ic: b.id,
        n: d.gen ? 'Output ' + (b.netGen || 0) : '',
        d: 'Wind ' + round(abs(G.wind)) + ', stored ' + round(b.store || 0),
        f: () => {},
      });
    this.open(p, {
      title: d.name,
      list: 1,
      items,
      sel: p.menu ? p.menu.sel : 0,
      none: 'Bring raw material to the door.',
      foot: () => (d.use ? (b.pow ? 'Power on. ' : 'No power. ') : '') + 'Inside: ' + bagRow(),
      key: 'b',
    });
  },
  crusher(p, c, b) {
    // rubble goes in by itself, what is left to do is to fetch the gravel
    const items = [],
      n = b.bag.GRAVEL || 0,
      again = () => {
        this.crusher(p, c, b);
        this.refresh();
      },
      v = objs.find((q) => q.id === 'LORRY' && !q.gone && parkedAt(q, b));
    if (n && v)
      items.push({
        ic: 'LORRY',
        n: 'Fill the lorry with gravel',
        d: 'Push it to a hole, then tip it out under Cargo',
        r: n,
        off: bagN(v.bag) >= D(v).cap ? 'The lorry is full' : '',
        f: () => {
          loadGravel(v, b);
          again();
        },
      });
    if (n)
      items.push({
        ic: 'GRAVEL',
        n: 'Take gravel',
        d: 'One load, to pour out by hand',
        r: n,
        off: c.inv.length >= slots(c) ? 'Your pack is full' : '',
        f: () => {
          if (!b.bag.GRAVEL) return again();
          put(b.bag, 'GRAVEL', -1);
          give(c, 'GRAVEL');
          again();
        },
      });
    this.open(p, {
      title: 'Crusher',
      list: 1,
      items,
      sel: p.menu ? p.menu.sel : 0,
      foot: () => crusherInfo(b),
      none: 'Throw rubble in, let a chute drop it in from above, or leave a lorry full of it here.',
      key: 'b',
    });
  },
  depot(p, c, b, tab) {
    // ore goes up by itself, everything else can wait here. Supplies come down from the hut.
    p.depotTab = tab;
    const go = (t) => () => {
        p.menu = null;
        this.depot(p, c, b, t);
      },
      again = () => {
        this.depot(p, c, b, tab);
        this.refresh();
      },
      sel = p.menu ? p.menu.sel : 0,
      items = [],
      h = baseOf(c.team),
      way = hops(b),
      coming = {};
    for (const q of G.down) if (q.to === b.u) coming[q.id] = (coming[q.id] || 0) + 1;
    const soon = Object.keys(coming)
      .map((k) => coming[k] + ' ' + DEF[k].name.toLowerCase())
      .join(', ');
    if (tab === 'Stock') {
      for (const k in b.bag)
        items.push({
          ic: k,
          n: DEF[k].name,
          d: HAULS().includes(k) ? 'On its way up. Take one' : 'Take one',
          r: b.bag[k],
          off: c.inv.length >= slots(c) ? 'Your pack is full' : '',
          f: () => {
            if (!b.bag[k]) return again();
            put(b.bag, k, -1);
            give(c, k).old = 1;
            again();
          },
        });
      for (const o of c.inv)
        if (!isHose(o) && o.id !== 'MOP')
          items.push({
            ic: o.id,
            n: 'Put away ' + D(o).name.toLowerCase(),
            d: 'Leave it here',
            r: '↓',
            f: () => {
              deposit(c, b, o);
              again();
            },
          });
    } else if (way && h) {
      for (const k in h.bag)
        if (DEF[k].kind === 'item' && !HAULS().includes(k))
          items.push({
            ic: k,
            n: DEF[k].name,
            d: 'From the hut, one comes down',
            r: h.bag[k],
            f: () => {
              if (!h.bag[k]) return again();
              put(h.bag, k, -1);
              sendDown(b, k);
              again();
            },
          });
      for (const k of BUY) {
        const e = DEF[k];
        if (h.bag[k] || e.kind !== 'item' || HAULS().includes(k) || !offered(k) || locked(k)) continue;
        const cost = ceil(e.value);
        items.push({
          ic: k,
          n: 'Buy ' + e.name.toLowerCase(),
          d: e.desc,
          r: cost + 'c',
          off: G.wealth[p.team] < cost ? 'Not enough coins' : '',
          f: () => {
            G.wealth[p.team] -= cost;
            noteBought(k);
            snd('coin');
            sendDown(b, k);
            again();
          },
        });
      }
    }
    this.open(p, {
      title: 'Depot',
      tabs: [
        ['Stock', go('Stock'), tab === 'Stock'],
        ['From the hut', go('Hut'), tab === 'Hut'],
      ],
      items,
      sel,
      foot: () => (soon ? 'Coming down: ' + soon + '. ' : '') + (tab === 'Hut' ? G.wealth[p.team] + ' coins' : depotInfo(b)),
      none:
        tab === 'Hut' ? 'Nothing can come down: the way to the hut is not finished.' : 'Empty. Bring ore here and the lift takes it up.',
    });
  },
  pull(c, b, r) {
    // take what is missing from your hands, Plus also from a nearby hut
    for (const o of c.inv.slice()) if (r.need[o.id] && (b.bag[o.id] || 0) < r.need[o.id]) deposit(c, b, o);
    if (!G.plus) return;
    const h = baseOf(c.team);
    if (h && abs(h.x - b.x) < 420)
      for (const k in r.need)
        while ((b.bag[k] || 0) < r.need[k] && h.bag[k]) {
          put(h.bag, k, -1);
          put(b.bag, k);
        }
  },
  base(p, c, b, tab) {
    p.baseTab = tab;
    const go = (t) => () => {
        p.menu = null;
        this.base(p, c, b, t);
      },
      w = () => G.wealth[p.team] + ' coins. Pack ' + c.inv.length + '/' + slots(c),
      again = () => {
        this.base(p, c, b, tab);
      };
    const tabs = [
      ['Buy', go('Buy'), tab === 'Buy'],
      ['Stock', go('Stock'), tab === 'Stock'],
      ['Sell', go('Sell'), tab === 'Sell'],
    ];
    if (deepMode()) tabs.unshift(['Orders', go('Orders'), tab === 'Orders']);
    if (!G.S.solo) tabs.push(['Crew', go('Crew'), tab === 'Crew']);
    const items = [],
      sel = p.menu ? p.menu.sel : 0;
    if (tab === 'Orders')
      for (const o of G.orders) {
        const mine = c.inv.filter((q) => q.id === o.id),
          n = min(o.n - o.got, (b.bag[o.id] || 0) + mine.length),
          name = DEF[o.id].name.toLowerCase();
        items.push({
          ic: o.id,
          n: o.n + ' ' + name,
          d: o.got + ' of ' + o.n + ' handed over',
          r: '+' + o.pay,
          off: n ? '' : 'Bring home ' + name + (o.far ? '. Look deeper down' : ''),
          f: () => {
            for (const q of mine) deposit(c, b, q);
            deliver(b, o);
            again();
            this.refresh();
          },
        });
      }
    else if (tab === 'Buy')
      for (const k of BUY) {
        const d = DEF[k];
        if (!offered(k) || (deepMode() && k === 'COAL' && !G.home.COAL)) continue;
        const cost = ceil(d.value * (k === 'LORRY' ? 1.25 : 1));
        items.push({
          ic: k,
          n: d.name,
          d: d.desc,
          r: cost,
          off: locked(k) || (G.wealth[p.team] < cost ? 'Not enough coins' : ''),
          f: () => {
            G.wealth[p.team] -= cost;
            if (d.kind === 'vehicle') {
              spawn(k, b.x + 40, topY(b.x + 40, max(0, b.y - 40)), {});
              say(p.team, d.name + ' delivered outside');
            } else {
              noteBought(k);
              if (c.inv.length < slots(c)) give(c, k).old = 1;
              else put(b.bag, k);
            }
            snd('coin');
            again();
            this.refresh();
          },
        });
      }
    else if (tab === 'Stock') items.push(...this.stockItems(c, b, again));
    else if (tab === 'Sell') {
      for (const o of c.inv)
        if (D(o).value && o.id !== 'KIT')
          items.push({
            ic: o.id,
            n: 'Sell ' + D(o).name.toLowerCase(),
            d: 'From your pack',
            r: '+' + saleOf(o.id, 1).coins,
            f: () => {
              deposit(c, b, o);
              sell(b, o.id, 1);
              again();
              this.refresh();
            },
          });
      for (const k in b.bag)
        if (DEF[k].value)
          items.push({
            ic: k,
            n: 'Sell ' + DEF[k].name.toLowerCase(),
            d: b.bag[k] + ' in the hut',
            r: '+' + saleOf(k, 1).coins,
            f: () => {
              sell(b, k, 1);
              again();
            },
          });
    } else {
      const n = objs.filter((q) => q.id === 'CREW' && alive(q) && q.team === p.team).length;
      items.push({
        ic: PORT[p.team],
        n: 'Hire a miner',
        d: n + ' of 8 in the crew',
        r: 25,
        off: n >= 8 ? 'The hut is full' : G.wealth[p.team] < 25 ? 'Not enough coins' : '',
        f: () => {
          G.wealth[p.team] -= 25;
          const q = newCrew(p.team, b.x + 24, topY(b.x + 24, max(0, b.y - 40)), { col: p.team });
          say(p.team, q.name + ' joins the crew');
          again();
        },
      });
    }
    const it = items.map((q) =>
      q.ic instanceof HTMLCanvasElement
        ? {
            ...q,
            ic: (() => {
              const e = $('canvas', 'ico');
              e.width = e.height = 22;
              e.getContext('2d').drawImage(q.ic, 0, 0);
              return e;
            })(),
          }
        : q,
    );
    this.open(p, {
      title: placeName(),
      tabs,
      items: it,
      sel,
      list: tab === 'Orders' ? 1 : 0,
      foot: tab === 'Orders' ? () => 'Orders filled: ' + G.deals + '.' + nextHouse() : w,
      none: tab === 'Stock' ? 'The hut is empty.' : 'Nothing to sell.',
    });
  },
  stockItems(c, b, again) {
    // everything in the hut, and everything in the pack
    const L = [];
    for (const k in b.bag)
      L.push({
        ic: k,
        n: DEF[k].name,
        d: 'Take one',
        r: b.bag[k],
        off: c.inv.length >= slots(c) ? 'Your pack is full' : '',
        f: () => {
          put(b.bag, k, -1);
          give(c, k).old = 1;
          again();
          this.refresh();
        },
      });
    for (const o of c.inv)
      L.push({
        ic: o.id,
        n: 'Put away ' + D(o).name.toLowerCase(),
        d: 'Leave it in the hut',
        r: '↓',
        f: () => {
          if (o.id === 'INTAKE' || o.id === 'OUTLET') return;
          deposit(c, b, o);
          again();
          this.refresh();
        },
      });
    return L;
  },
  stockroom(p, c, b, tab) {
    // the hut of a colony: one stock for everybody, and a trader who takes gold nuggets
    p.baseTab = tab;
    const go = (t) => () => {
        p.menu = null;
        this.stockroom(p, c, b, t);
      },
      again = () => {
        this.stockroom(p, c, b, tab);
        this.refresh();
      },
      gold = b.bag.GOLD || 0;
    const wares = TRADE.map(([id, n, cost]) => ({
      ic: id,
      n: (n > 1 ? n + ' ' : '') + DEF[id].name,
      d: DEF[id].desc,
      r: cost,
      off: gold < cost ? `That takes ${cost} gold nuggets, you have ${gold}` : '',
      f: () => {
        put(b.bag, 'GOLD', -cost);
        put(b.bag, id, n);
        snd('coin');
        again();
      },
    }));
    this.open(p, {
      title: 'Hut',
      tabs: [
        ['Stock', go('Stock'), tab === 'Stock'],
        ['Trader', go('Trader'), tab === 'Trader'],
      ],
      items: tab === 'Stock' ? this.stockItems(c, b, again) : wares,
      sel: p.menu ? p.menu.sel : 0,
      foot: () =>
        tab === 'Stock'
          ? 'Everybody takes from here. Pack ' + c.inv.length + '/' + slots(c)
          : `The trader takes gold nuggets. You have ${gold}.`,
      none: 'The hut is empty.',
    });
  },
  people(p, tab = 'People') {
    // who lives here, how they are, and what matters most
    if (!G || p.menu) return;
    const go = (t) => () => {
      p.menu = null;
      this.people(p, t);
    };
    this.open(p, {
      title: 'Colony',
      tabs: [
        ['People', go('People'), tab === 'People'],
        ['Work', go('Work'), tab === 'Work'],
      ],
      list: 1,
      items: tab === 'People' ? folk().map((c) => this.person(p, c)) : Object.keys(WORKS).map((k) => this.duty(p, k)),
      foot: () =>
        tab === 'People'
          ? `Beds: ${bedsN()} for ${folk().length} people. Food: ${foodText()}.`
          : 'Tap to change how often. "First" goes before everything else.',
    });
  },
  person(p, c) {
    const e = $('canvas', 'ico');
    e.width = e.height = 22;
    e.getContext('2d').drawImage(PORT[c.col], 0, 0);
    settle(c);
    return {
      ic: e,
      n: `${c.name} <i>${moodWord(c.mood)}</i>`,
      d: `${doing(c)}. ${mainFeeling(c)}.<br>Fed ${round(c.fed)} %, rested ${round(c.rested)} %`,
      r: c.u === p.cur ? 'You' : 'Take over',
      f: () => {
        if (c.u === p.cur) return;
        this.closeMenu(p);
        selectCrew(p, c);
      },
    };
  },
  duty(p, k) {
    return {
      n: WORKS[k].n,
      d: WORKS[k].d,
      r: OFTEN[G.prio[k]],
      f: () => {
        const sel = p.menu.sel;
        G.prio[k] = (G.prio[k] + 1) % OFTEN.length;
        if (!G.prio[k]) for (const c of folk()) if (c.task && c.task.w === k) c.task = null;
        p.menu = null;
        this.people(p, 'Work');
        p.menu.sel = sel;
        this.mark(p);
      },
    };
  },
  gravelJobs(p, c, v, here, again) {
    // tip it out here, or load it at a crusher
    if (v.id !== 'LORRY') return [];
    const items = [],
      o = gravelBy(v),
      room = D(v).cap - bagN(v.bag);
    const tip = (n, d, f) => ({
        ic: 'LORRY',
        n,
        d,
        r: v.bag.GRAVEL,
        f: () => {
          if (!here()) return;
          f();
          this.closeMenu(p);
        },
      }),
      side = c.dir < 0 ? 'to the left' : 'to the right';
    if (v.bag.GRAVEL && v.tip) items.push(tip('Stop tipping', 'Keep the rest', () => (v.tip = 0)));
    else if (v.bag.GRAVEL) {
      if (holeAhead(v, c.dir)) items.push(tip('Fill the hole ' + side, 'Gravel, until it is level', () => startTip(v, c.dir, 1)));
      items.push(tip('Tip out the gravel', 'All of it on one heap ' + side, () => startTip(v, c.dir, 0)));
    }
    if (o)
      items.push({
        ic: 'CRUSHER',
        n: 'Load gravel',
        d: 'From the heap beside the crusher',
        r: o.bag.GRAVEL,
        off: room < 1 ? 'It is full' : '',
        f: () => {
          if (!here()) return;
          say(p.team, loadGravel(v, o) + ' gravel loaded');
          again();
        },
      });
    return items;
  },
  cargo(p, c, v) {
    // what a lorry, blimp, mole or catapult carries
    const items = [],
      h = dockAt(v, c.team),
      n = bagN(v.bag),
      cap = D(v).cap,
      sel = p.menu ? p.menu.sel : 0,
      here = () => c.tgt === v.u && !v.gone,
      again = () => {
        this.cargo(p, c, v);
        this.refresh();
      };
    if (h && n)
      items.push({
        ic: 'HUT',
        n: 'Unload everything',
        d: D(h).base ? 'Into the hut. Gold is sold right away.' : 'Into the depot. The lift takes it up.',
        r: n,
        f: () => {
          if (!here()) return;
          say(p.team, unloadAll(v, h) + ' items unloaded');
          again();
        },
      });
    items.push(...this.gravelJobs(p, c, v, here, again));
    for (const k in v.bag)
      items.push({
        ic: k,
        n: 'Take ' + DEF[k].name.toLowerCase(),
        d: 'Into your pack',
        r: v.bag[k],
        off: c.inv.length >= slots(c) ? 'Your pack is full' : '',
        f: () => {
          if (!here() || !v.bag[k]) return again();
          put(v.bag, k, -1);
          give(c, k);
          again();
        },
      });
    for (const o of c.inv)
      if (o.id !== 'INTAKE' && o.id !== 'OUTLET' && o.id !== 'MOP')
        items.push({
          ic: o.id,
          n: 'Load ' + D(o).name.toLowerCase(),
          d: 'From your pack',
          r: '↓',
          off: n >= cap ? 'It is full' : '',
          f: () => {
            if (!here() || !c.inv.includes(o)) return again();
            c.inv = c.inv.filter((q) => q !== o);
            c.sel = clamp(c.sel, 0, max(0, c.inv.length - 1));
            o.cont = 0;
            put(v.bag, o.id);
            kill(o);
            snd('stow', c.x, c.y);
            again();
          },
        });
    this.open(p, {
      title: D(v).name,
      items,
      sel,
      cargo: v.u,
      foot: () =>
        n +
        ' of ' +
        cap +
        ' loaded. Pack ' +
        c.inv.length +
        '/' +
        slots(c) +
        (h ? '' : deepMode() ? '. A hut or a depot takes it all.' : '. Bring it to a hut to unload it all.'),
      none: 'Nothing in it yet.',
    });
  },
  buildMenu(p, c) {
    const L = BUILDS.filter(offered).map((k) => ({
      ic: k,
      n: DEF[k].name,
      d: locked(k) || DEF[k].desc,
      r: costText(DEF[k].comp).replace(/copper bar/g, 'bar'),
      off: locked(k),
      f: () => {
        p.menu = null;
        if (p.win) {
          p.win.remove();
          p.win = null;
        }
        p.place = k;
        this.refresh();
      },
    }));
    this.open(p, { title: 'Build', list: 1, items: L, foot: () => 'The kit marks the site. Materials follow.' });
  },
  place(p, c) {
    const id = p.place,
      x = round(c.x),
      y = floor(c.y),
      pr = placeProblem(id, x, y);
    if (pr) {
      sayC(c, pr);
      snd('nope');
      return;
    }
    if (startSite(c, id, x, y)) {
      p.place = null;
      say(p.team, DEF[id].name + ' marked out');
      this.refresh();
    }
  },
  crew(p) {
    if (G.melee || !G) return;
    const L = objs.filter((c) => c.id === 'CREW' && alive(c) && c.team === p.team),
      items = [];
    const jobs = jobList();
    for (const c of L) {
      const cur = c.u === p.cur,
        other = G.players.some((q) => q !== p && q.cur === c.u),
        e = $('canvas', 'ico');
      e.width = e.height = 22;
      e.getContext('2d').drawImage(PORT[c.col], 0, 0);
      items.push({
        ic: e,
        n: c.name + ' <i>' + RANKS[rank(c)] + '</i>',
        d: round(c.hp) + '% health' + (c.inv.length ? ', carries ' + c.inv.map((o) => D(o).name.toLowerCase()).join(', ') : ''),
        r: cur ? 'You' : other ? 'Player ' + (2 - p.i) : 'Take over',
        f: () => {
          if (!other && !cur) {
            this.closeMenu(p);
            selectCrew(p, c);
          }
        },
      });
      if (!other)
        for (const j of jobs)
          items.push({
            job: 1,
            n: JOBS[j],
            on: (c.job || 'stay') === j,
            f: () => {
              c.job = j;
              c.path = null;
              c.want = 0;
              c.wait = 0;
              c.only = null;
              this.crew(p);
            },
            r: '',
          });
    }
    const m = {
      title: 'Crew',
      list: 1,
      items,
      sel: p.menu && p.menu.crew ? p.menu.sel : 0,
      crew: 1,
      foot: () =>
        G.plus
          ? 'Orders run until you change them.' + (L.length > 1 ? ' Your own miner starts when you take over another.' : '')
          : 'Classic crews follow or wait. The work is yours.',
    };
    this.open(p, m);
    const cells = p.win.querySelectorAll('.cell');
    let row = null;
    items.forEach((it, k) => {
      const e = cells[k];
      if (it.job) {
        e.classList.add('job');
        if (it.on) e.classList.add('act1');
        if (!row) {
          row = $('div', 'jobs');
          e.before(row);
        }
        row.append(e);
      } else row = null;
    });
    p.win.querySelector('.grid').scrollTop = m.keep;
    m.more();
  },

  // --- full-screen sheets
  sheet(kind, cl = '') {
    this.close();
    this.modal = kind;
    const s = (this.sh = $('div', 'sheet ' + cl));
    document.getElementById('app').append(s);
    return s;
  },
  close() {
    if (this.sh) this.sh.remove();
    this.sh = null;
    this.modal = null;
  },
  title() {
    if (!demo) startDemo();
    this.root.innerHTML = '';
    const s = this.sheet('title', 'title'),
      done = store('done') || {};
    if (!this.logo) this.logo = makeLogo();
    s.append(this.logo);
    const L = $('div', 'scens');
    let cur = this.cur || (done.first ? 'vale' : 'first');
    const info = $('div', 'info'),
      rows = {};
    const show = (id) => {
      cur = this.cur = id;
      for (const k in rows) rows[k].classList.toggle('on', k === id);
      const S = SCEN[id],
        sv = store('has:' + id);
      info.innerHTML = '';
      info.append($('h2', '', S.name), $('p', '', S.desc));
      const op = $('div', 'ops'),
        seg = (n, vals, get, set) => {
          const w = $('div', 'seg');
          w.append($('span', '', n));
          for (const [t, v] of vals)
            w.append(
              $('button', get() === v ? 'on' : '', t, () => {
                set(v);
                store('set', SET);
                show(id);
              }),
            );
          op.append(w);
        };
      if (!S.plusOnly)
        seg(
          'Rules',
          [
            ['Classic', false],
            ['Plus', true],
          ],
          () => SET.plus,
          (v) => (SET.plus = v),
        );
      if (!S.solo)
        seg(
          'Players',
          [
            ['One', 1],
            ['Two', 2],
          ],
          () => SET.players,
          (v) => (SET.players = v),
        );
      info.append(op);
      info.append(
        $(
          'p',
          'fine',
          S.plusOnly
            ? ''
            : SET.plus
              ? 'Plus: crews take orders, dark tunnels, cave-ins, firedamp, grapples, moles, aimed throws and a map.'
              : 'Classic: two items per miner, everything by hand, original pace.',
        ),
      );
      const go = $('div', 'go');
      if (sv)
        go.append(
          $('button', 'big', 'Continue', () =>
            this.launch(id, () => {
              if (loadGame(id)) this.close();
              else {
                this.close();
                this.title();
              }
            }),
          ),
        );
      go.append(
        sv
          ? this.sure('Start over', () =>
              this.launch(id, () => {
                this.close();
                begin(id);
              }),
            )
          : $('button', 'big', 'Start', () =>
              this.launch(id, () => {
                this.close();
                begin(id);
              }),
            ),
      );
      info.append(go);
    };
    for (const id of SHOWN) {
      const S = SCEN[id],
        r = $('button', 'row', `<b>${S.name}</b><small>${S.tag}</small>${done[id] ? '<i title="Finished">★</i>' : ''}`, () => show(id));
      rows[id] = r;
      L.append(r);
    }
    const box = $('div', 'pick');
    box.append(L, info);
    s.append(box);
    const ft = $('div', 'ft');
    ft.append(
      $('button', 'chip', 'Controls', () => this.help(() => this.title())),
      this.volBtn(),
    );
    s.append(ft);
    show(cur);
    rows[cur].scrollIntoView({ block: 'nearest' });
  },
  launch(id, f) {
    if (SCEN[id].h < 1500) return f();
    const s = this.sheet('wait', 'wait');
    s.append($('p', '', 'Digging five layers…'));
    setTimeout(f, 60);
  }, // a big map takes a moment: say so first
  sure(t, f) {
    const b = $('button', 'mid', t, () => {
      if (b.ask) return f();
      b.ask = 1;
      b.innerHTML = 'Really? Progress is lost';
      setTimeout(() => {
        b.ask = 0;
        b.innerHTML = t;
      }, 2600);
    });
    return b;
  },
  volBtn() {
    const t = () => 'Sound ' + ['off', 'low', 'on'][SET.vol === 0 ? 0 : SET.vol < 0.5 ? 1 : 2];
    const b = $('button', 'chip', t(), () => {
      SET.vol = SET.vol === 0 ? 0.7 : SET.vol > 0.5 ? 0.3 : 0;
      if (master) master.gain.value = SET.vol;
      store('set', SET);
      b.innerHTML = t();
    });
    return b;
  },
  pause() {
    if (!G || demo || this.modal) return;
    releaseAll();
    const s = this.sheet('pause'),
      w = $('div', 'card');
    w.append($('h2', '', SCEN[G.id].name));
    if (G.goals.some((g) => !g.hide)) {
      const l = $('ul', 'goals');
      for (const g of G.goals) l.append($('li', g.done ? 'dn' : '', `${g.t} <em>${min(g.n, g.f())}/${g.n}</em>`));
      w.append(l);
    }
    w.append($('button', 'big', 'Resume', () => this.resume()));
    const r = $('div', 'btns');
    if (!G.melee) {
      const sv = $('button', 'mid', 'Save', () => {
        sv.innerHTML = saveGame() ? 'Saved' : 'Could not save';
      });
      r.append(sv);
    }
    r.append(
      $('button', 'mid', 'Controls', () =>
        this.help(() => {
          this.close();
          this.pause();
        }),
      ),
      $('button', 'mid', 'Zoom in', () => this.zoom(1)),
      $('button', 'mid', 'Zoom out', () => this.zoom(-1)),
      !G.plus
        ? ''
        : $('button', 'mid', SET.dark ? 'Dark tunnels: on' : 'Dark tunnels: off', (e) => {
            SET.dark = !SET.dark;
            store('set', SET);
            e.target.innerHTML = SET.dark ? 'Dark tunnels: on' : 'Dark tunnels: off';
          }),
      this.sure('Start over', () => {
        const id = G.id;
        this.launch(id, () => {
          this.close();
          begin(id);
        });
      }),
      $('button', 'mid', 'Leave', () => {
        saveGame();
        this.title();
      }),
    );
    w.append(r, this.volBtn());
    s.append(w);
  },
  resume() {
    this.close();
    last = 0;
  },
  end(win, text) {
    setTimeout(() => {
      if (!G || demo) return;
      for (const p of G.players) this.closeMenu(p);
      const s = this.sheet('end'),
        w = $('div', 'card');
      const st = G.stats;
      w.append($('h2', '', win ? (G.melee ? 'Victory' : 'Shift complete') : 'Shift over'), $('p', '', text));
      if (!G.melee)
        w.append(
          $(
            'p',
            'fine',
            [
              [max(1, round(tick / TPS / 60)), 'minute'],
              [st.blasts, 'blast'],
              [st.earned, 'coin earned', 'coins earned'],
              [st.trees, 'tree felled', 'trees felled'],
            ]
              .map(([n, a, b]) => n + ' ' + (n === 1 ? a : b || a + 's'))
              .join(', '),
          ),
        );
      const id = G.id,
        r = $('div', 'btns');
      if (!G.melee && win)
        r.append(
          $('button', 'big', id === 'first' ? 'On to Copper Vale' : 'Keep playing', () => {
            if (id === 'first') {
              this.close();
              this.cur = 'vale';
              begin('vale');
            } else this.resume();
          }),
        );
      r.append(
        $('button', win && !G.melee ? 'mid' : 'big', G.melee ? 'Rematch' : 'Start over', () => {
          this.close();
          begin(id);
        }),
        $('button', 'mid', 'Title screen', () => {
          this.title();
        }),
      );
      w.append(r);
      s.append(w);
      releaseAll();
    }, 900);
  },
  help(back) {
    const s = this.sheet('help'),
      w = $('div', 'card wide');
    w.append($('h2', '', 'Controls'));
    const k = (x) =>
      x
        .split(' ')
        .map((q) => `<kbd>${q}</kbd>`)
        .join(' ');
    const T = [
      ['Move, climb, aim', 'A D W S', '← → ↑ ↓', 'Stick'],
      ['Jump', 'Space W', 'Enter ↑', 'A'],
      ['Dig, chop, build (hold)', 'E J', ', 1', 'X'],
      ['Throw, store, pick up', 'Q K', '. 2', 'B'],
      ['Enter, grab, board', 'F C', '/ 3', 'Y'],
      ['Use held item', 'X L', 'R-Shift 5', 'RB'],
      ['Next item', 'R 1-5', 'M 4', 'LB'],
      ['Next miner', 'Tab', 'N 6', 'Back'],
    ];
    let h = '<table><tr><th></th><th>Player 1</th><th>Player 2</th><th>Gamepad</th></tr>';
    for (const r of T) h += `<tr><td>${r[0]}</td><td>${k(r[1])}</td><td>${k(r[2])}</td><td>${k(r[3])}</td></tr>`;
    w.append(
      $(
        'div',
        'scroll',
        h +
          '</table><p>Alone you can use the arrow keys too. On a phone, buttons on the right change with what is in front of you. Tapping the landscape never digs.</p><p><b>Good to know.</b> A pick goes through earth, sand and coal. Rock, copper and gold need a flint. Hold down on the stick to climb down, let go of a ceiling, or pick up rubble. Push against a wall to climb it. In Plus, hold Throw to aim farther. Grab a lorry and press Cargo to see what is inside; next to a hut it unloads in one go.</p>',
      ),
    );
    w.append($('button', 'big', 'Back', back));
    s.append(w);
  },
};
function makeLogo() {
  const w = 300,
    h = 58,
    c = mkCanvas(w, h),
    g = c.getContext('2d');
  g.font = '900 46px "Trebuchet MS", "Arial Black", sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.lineWidth = 3;
  g.lineJoin = 'round';
  g.fillText('Copper', 88, 30);
  g.fillText('Vale', 236, 30);
  const m = g.getImageData(0, 0, w, h).data,
    p = new Pix(w, h),
    a = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : m[(x + y * w) * 4 + 3] > 110);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      if (a(x - 2, y - 2) || a(x - 1, y - 2) || a(x - 2, y - 1)) p.px(x, y, 0x24160f);
      if (a(x + 1, y) || a(x - 1, y) || a(x, y + 1) || a(x, y - 1)) p.px(x, y, 0x3a2216);
    }
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      if (a(x, y)) {
        const cu = x < 176;
        const [f1, f2, id] = worley(x / 7, y / 7, 1e6, 3);
        let l = 0.78 + (1 - f1) * 0.28 + (hash(x, y) - 0.5) * 0.16 - (y - 12) * 0.006;
        if (f2 - f1 < 0.12) l *= 0.72;
        if (!a(x, y - 1) || !a(x - 1, y)) l *= 1.5;
        else if (!a(x, y + 1) || !a(x + 1, y)) l *= 0.55;
        else if (!a(x, y - 2)) l *= 1.18;
        p.px(x, y, shade(cu ? (id > 0.5 ? 0xd9793c : 0xb85f34) : id > 0.5 ? 0x9da0a8 : 0x868992, l));
      }
  const o = p.canvas();
  o.className = 'logo';
  o.setAttribute('role', 'img');
  o.setAttribute('aria-label', 'Copper Vale');
  return o;
}
