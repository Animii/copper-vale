// ------------------------------------------------------------------ sound
// CUES (how loud, how far, how often) and TAKES (the picked recordings) come from sounds/ and are
// put in by build.mjs. A cue without a picked take plays its old synthesized sound from SYNTH.
let AC = null,
  master = null,
  noiseBuf = null;
const Sound = {
  bufs: {},
  last: {},
  prev: {},
  beds: {},
  on() {
    // browsers only allow this from a click or a key
    if (AC) {
      if (AC.state === 'suspended') AC.resume();
      return;
    }
    const A = window.AudioContext || window.webkitAudioContext;
    if (!A) return;
    AC = new A();
    master = AC.createGain();
    master.gain.value = SET.vol;
    const cp = AC.createDynamicsCompressor();
    master.connect(cp);
    cp.connect(AC.destination);
    this.out = cp;
    noiseBuf = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    for (const id in TAKES) for (const l in TAKES[id]) this.load(id, l);
  },
  load(id, l) {
    // some browsers leave a little silence in front of an mp3, start after it
    const s = atob(TAKES[id][l]),
      a = new Uint8Array(s.length);
    for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i);
    const ok = (buf) => {
      const d = buf.getChannelData(0),
        n = min(d.length, buf.sampleRate * 0.12);
      let i = 0;
      while (i < n && abs(d[i]) < 0.004) i++;
      (this.bufs[id] = this.bufs[id] || {})[l] = { buf, at: i < n ? max(0, i / buf.sampleRate - 0.002) : 0 };
    };
    AC.decodeAudioData(a.buffer, ok, () => console.warn('sound', id, l));
  },
  has(id) {
    return !!this.bufs[id];
  },
  pick(id) {
    // any take but the one before
    const b = this.bufs[id];
    if (!b) return null;
    let k = Object.keys(b);
    if (k.length > 1) k = k.filter((l) => l !== this.prev[id]);
    return b[(this.prev[id] = k[floor(Math.random() * k.length)])];
  },
  play(id, x, y, v = 1) {
    const q = CUES[id];
    if (!AC || !SET.vol || !q || demo) return;
    const t = AC.currentTime;
    if (t - (this.last[id] ?? -9) < q.gap) return;
    let pan = 0;
    if (x !== undefined && G) {
      let b = 1e9;
      for (const p of G.players) {
        const dx = x - p.cam.x - p.vw / 2,
          dy = y - p.cam.y - p.vh / 2,
          d = max(0, abs(dx) - p.vw * 0.35) + max(0, abs(dy) - p.vh * 0.35);
        if (d < b) {
          b = d;
          pan = G.players.length > 1 ? (p.i ? 0.4 : -0.4) : dx / p.vw;
        }
      }
      v *= 1 - b / q.far;
    }
    if (v < 0.04) return;
    this.last[id] = t;
    const g = AC.createGain(),
      take = this.pick(id);
    g.gain.value = min(1.4, v) * (take ? q.vol : 1);
    if (AC.createStereoPanner) {
      const p = AC.createStereoPanner();
      p.pan.value = clamp(pan * 0.8, -0.8, 0.8);
      g.connect(p);
      p.connect(master);
    } else g.connect(master);
    if (!take) return SYNTH[id] && SYNTH[id](g);
    const s = AC.createBufferSource();
    s.buffer = take.buf;
    s.playbackRate.value = 1 + (Math.random() * 2 - 1) * q.vary;
    s.connect(g);
    s.start(t, take.at);
  },
  // Wind and rain. A recording fades over into its own next pass, so there is no seam to hear.
  bed(id, v) {
    let b = this.beds[id];
    if (!b) {
      b = this.beds[id] = { g: AC.createGain(), next: 0, old: null };
      b.g.gain.value = 0;
      b.g.connect(master);
    }
    const t = AC.currentTime,
      has = this.has(id);
    b.g.gain.setTargetAtTime(v * (has ? CUES[id].vol : 1), t, 0.6);
    if (!has) {
      if (!b.old) b.old = SYNTH[id](b.g);
      return;
    }
    if (b.old) {
      b.old.stop();
      b.old = null;
    }
    if (v < 0.004 || t < b.next) return;
    const k = this.pick(id),
      len = k.buf.duration - k.at,
      f = min(2, len / 3),
      s = AC.createBufferSource(),
      e = AC.createGain();
    s.buffer = k.buf;
    s.connect(e);
    e.connect(b.g);
    e.gain.setValueAtTime(0, t);
    e.gain.linearRampToValueAtTime(1, t + f);
    e.gain.setValueAtTime(1, t + len - f);
    e.gain.linearRampToValueAtTime(0, t + len);
    s.start(t, k.at);
    b.next = t + len - f;
    b.src = s;
  },
  ambience() {
    if (!AC) return;
    const c = O(G.players[0].cur),
      u = c && under(c.x, c.y - 10) ? 0.25 : 1,
      off = demo || UI.modal;
    this.bed('wind', off ? 0 : (abs(G.wind) / 60) * u);
    this.bed('rain', off ? 0 : G.rain * u);
  },
};
const audioOn = () => Sound.on();
const snd = (id, x, y, v) => Sound.play(id, x, y, v);

// ------------------------------------------------- the old sounds, made by code
function tone(type, f0, f1, dur, vol, at = 0, out) {
  const t = AC.currentTime + at,
    o = AC.createOscillator(),
    g = AC.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f0, t);
  o.frequency.exponentialRampToValueAtTime(max(20, f1), t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.006);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g);
  g.connect(out);
  o.start(t);
  o.stop(t + dur + 0.02);
}
function hiss(type, f0, f1, dur, vol, q = 0.8, at = 0, out) {
  const t = AC.currentTime + at,
    s = AC.createBufferSource(),
    b = AC.createBiquadFilter(),
    g = AC.createGain();
  s.buffer = noiseBuf;
  b.type = type;
  b.Q.value = q;
  b.frequency.setValueAtTime(f0, t);
  b.frequency.exponentialRampToValueAtTime(max(30, f1), t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(b);
  b.connect(g);
  g.connect(out);
  s.start(t, Math.random());
  s.stop(t + dur + 0.02);
}
const SYNTH = {
  dig: (o) => {
    hiss('bandpass', 1000 + Math.random() * 500, 420, 0.1, 0.3, 1.2, 0, o);
  },
  step: (o) => hiss('lowpass', 700, 200, 0.05, 0.16, 0.8, 0, o),
  clink: (o) => {
    tone('triangle', 2100, 1700, 0.13, 0.2, 0, o);
    tone('sine', 3150, 2900, 0.1, 0.1, 0, o);
  },
  clack: (o) => {
    hiss('bandpass', 1500, 700, 0.05, 0.4, 2, 0, o);
  },
  wood: (o) => {
    tone('triangle', 330, 190, 0.07, 0.22, 0, o);
    hiss('bandpass', 900, 500, 0.04, 0.2, 2, 0, o);
  },
  boom: (o) => {
    hiss('lowpass', 1500, 50, 1.1, 1.1, 0.6, 0, o);
    tone('sine', 130, 28, 0.6, 0.9, 0, o);
    hiss('highpass', 2400, 900, 0.09, 0.35, 0.6, 0, o);
  },
  rumble: (o) => {
    hiss('lowpass', 260, 60, 1.5, 0.8, 0.7, 0, o);
  },
  thunder: (o) => {
    hiss('lowpass', 3000, 70, 1.8, 0.9, 0.5, 0, o);
  },
  chop: (o) => {
    tone('triangle', 420, 170, 0.07, 0.3, 0, o);
    hiss('bandpass', 1700, 700, 0.05, 0.4, 1.4, 0, o);
  },
  creak: (o) => {
    tone('sawtooth', 95, 60, 0.6, 0.08, 0, o);
    tone('sawtooth', 130, 78, 0.5, 0.05, 0.1, o);
  },
  timber: (o) => {
    hiss('lowpass', 900, 90, 0.5, 0.8, 0.7, 0, o);
    tone('triangle', 120, 50, 0.3, 0.4, 0, o);
  },
  hammer: (o) => {
    tone('square', 760, 520, 0.04, 0.08, 0, o);
    hiss('bandpass', 2400, 1200, 0.05, 0.3, 2, 0, o);
  },
  saw: (o) => {
    for (let k = 0; k < 4; k++) hiss('bandpass', 2600, 1700, 0.14, 0.22, 3, k * 0.15, o);
  },
  grind: (o) => {
    hiss('bandpass', 420, 260, 0.26, 0.3, 1.6, 0, o);
    tone('sawtooth', 70, 58, 0.24, 0.05, 0, o);
  },
  hum: (o) => tone('triangle', 84, 80, 0.6, 0.12, 0, o),
  chug: (o) => {
    hiss('lowpass', 500, 160, 0.16, 0.36, 0.8, 0, o);
    hiss('lowpass', 420, 140, 0.16, 0.25, 0.8, 0.22, o);
  },
  clank: (o) => {
    tone('square', 320, 210, 0.09, 0.09, 0, o);
    tone('triangle', 980, 700, 0.12, 0.12, 0, o);
  },
  jump: (o) => tone('triangle', 240, 420, 0.09, 0.12, 0, o),
  thud: (o) => {
    hiss('lowpass', 400, 80, 0.14, 0.5, 0.8, 0, o);
    tone('sine', 120, 60, 0.12, 0.3, 0, o);
  },
  throw: (o) => hiss('bandpass', 700, 1700, 0.11, 0.2, 1.4, 0, o),
  whoosh: (o) => hiss('bandpass', 400, 2200, 0.24, 0.36, 1, 0, o),
  ouch: (o) => {
    tone('sawtooth', 420, 230, 0.13, 0.12, 0, o);
  },
  death: (o) => {
    tone('sawtooth', 380, 90, 0.6, 0.14, 0, o);
  },
  hit: (o) => {
    hiss('lowpass', 1200, 200, 0.09, 0.6, 0.8, 0, o);
    tone('square', 150, 80, 0.07, 0.1, 0, o);
  },
  take: (o) => tone('triangle', 520, 700, 0.07, 0.14, 0, o),
  gem: (o) => {
    tone('triangle', 880, 900, 0.09, 0.16, 0, o);
    tone('triangle', 1320, 1330, 0.16, 0.14, 0.06, o);
  },
  coin: (o) => {
    tone('square', 990, 990, 0.05, 0.07, 0, o);
    tone('square', 1480, 1480, 0.2, 0.07, 0.05, o);
  },
  done: (o) => {
    [523, 659, 784].forEach((f, i) => tone('triangle', f, f, 0.16, 0.15, i * 0.07, o));
  },
  goal: (o) => {
    [523, 659, 784, 1047].forEach((f, i) => tone('triangle', f, f, 0.22, 0.16, i * 0.09, o));
  },
  rank: (o) => {
    [660, 880, 1100].forEach((f, i) => tone('triangle', f, f, 0.14, 0.14, i * 0.06, o));
  },
  win: (o) => {
    [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone('triangle', f, f, 0.3, 0.2, i * 0.13, o));
  },
  lose: (o) => {
    [392, 349, 311, 262].forEach((f, i) => tone('triangle', f, f, 0.34, 0.18, i * 0.2, o));
  },
  bell: (o) => {
    tone('sine', 1240, 1230, 0.5, 0.2, 0, o);
    tone('sine', 2480, 2460, 0.3, 0.07, 0, o);
  },
  door: (o) => {
    hiss('lowpass', 600, 200, 0.12, 0.3, 1, 0, o);
    tone('triangle', 170, 120, 0.1, 0.16, 0.05, o);
  },
  splash: (o) => {
    hiss('bandpass', 1400, 500, 0.32, 0.5, 0.7, 0, o);
  },
  hiss: (o) => hiss('highpass', 3200, 1800, 0.5, 0.16, 0.6, 0, o),
  fire: (o) => {
    hiss('bandpass', 900, 500, 0.5, 0.16, 0.6, 0, o);
  },
  ignite: (o) => hiss('bandpass', 500, 1600, 0.3, 0.3, 0.8, 0, o),
  fuse: (o) => hiss('highpass', 4200, 3600, 0.9, 0.12, 0.6, 0, o),
  bubble: (o) => {
    tone('sine', 300, 620, 0.09, 0.14, 0, o);
    tone('sine', 420, 760, 0.08, 0.1, 0.12, o);
  },
  squeak: (o) => tone('sine', 2600, 3300, 0.07, 0.09, 0, o),
  mop: (o) => {
    tone('sine', 620, 940, 0.09, 0.14, 0, o);
    tone('sine', 900, 700, 0.1, 0.12, 0.09, o);
  },
  eat: (o) => {
    hiss('bandpass', 1100, 600, 0.07, 0.3, 2, 0, o);
    hiss('bandpass', 1000, 500, 0.07, 0.3, 2, 0.12, o);
  },
  ui: (o) => tone('triangle', 660, 640, 0.04, 0.1, 0, o),
};
const noiseBed = (f, q, vol) => (o) => {
  const s = AC.createBufferSource(),
    b = AC.createBiquadFilter(),
    g = AC.createGain();
  s.buffer = noiseBuf;
  s.loop = true;
  b.type = 'bandpass';
  b.frequency.value = f;
  b.Q.value = q;
  g.gain.value = vol;
  s.connect(b);
  b.connect(g);
  g.connect(o);
  s.start();
  return s;
};
Object.assign(SYNTH, {
  wind: noiseBed(320, 0.7, 0.07),
  rain: noiseBed(3800, 0.4, 0.09),
  drill: SYNTH.clink,
  hook: SYNTH.clink,
  nope: SYNTH.clink,
  knock: SYNTH.clack,
  stow: SYNTH.clack,
  lever: SYNTH.clack,
  slam: SYNTH.boom,
  crumble: SYNTH.rumble,
  quake: SYNTH.rumble,
  launch: SYNTH.whoosh,
  rope: SYNTH.whoosh,
  forge: SYNTH.hammer,
  furnace: SYNTH.fire,
  steam: SYNTH.chug,
  pump: SYNTH.chug,
});
