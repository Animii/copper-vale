// Sound pipeline: ElevenLabs -> sounds/raw -> sounds/takes -> audition.html -> sounds/picks.json -> index.html
//   node tools/sounds.mjs gen [dig boom 05C ...]   make what is missing. Name sounds or takes to make them again
//   node tools/sounds.mjs master                   trim and level sounds/raw again, costs nothing
//   node tools/sounds.mjs pick "01A 01C 05B"       use these takes in the game, then rebuild. "05-" turns all five down and keeps the old sound
//   node tools/sounds.mjs list                     what exists and what is picked
// The key comes from ELEVENLABS_API_KEY, or from the env file named in ELEVENLABS_ENV_FILE. Needs ffmpeg.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CUES, LETTERS, takeName } from '../sounds/catalog.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..'),
  RAW = join(root, 'sounds', 'raw'),
  OUT = join(root, 'sounds', 'takes'),
  PICKS = join(root, 'sounds', 'picks.json');
const RATE = 48000,
  MODEL = 'eleven_text_to_sound_v3';
for (const d of [RAW, OUT]) mkdirSync(d, { recursive: true });
const rawName = (q, l) => join(RAW, `${q.code}${l}-${q.id}.pcm`),
  readPicks = () => (existsSync(PICKS) ? JSON.parse(readFileSync(PICKS, 'utf8')) : {});

function key() {
  if (process.env.ELEVENLABS_API_KEY) return process.env.ELEVENLABS_API_KEY;
  const f = process.env.ELEVENLABS_ENV_FILE,
    m = f && readFileSync(f, 'utf8').match(/^ELEVENLABS_API_KEY=\s*["']?([^"'\r\n]+)/m);
  if (!m) throw new Error('Set ELEVENLABS_API_KEY, or ELEVENLABS_ENV_FILE to a file that has it.');
  return m[1].trim();
}

// ---------------------------------------------------------------- generate
async function fetchTake(q, l, k) {
  const text = Array.isArray(q.text) ? q.text[LETTERS.indexOf(l)] : q.text;
  for (let t = 0; ; t++) {
    let r, why;
    try {
      r = await fetch('https://api.elevenlabs.io/v1/sound-generation?output_format=pcm_48000', {
        method: 'POST',
        headers: { 'xi-api-key': k, 'content-type': 'application/json' },
        body: JSON.stringify({ text, model_id: MODEL, duration_seconds: q.sec, prompt_influence: 0.5 }),
        signal: AbortSignal.timeout(120000),
      });
      if (r.ok) {
        writeFileSync(rawName(q, l), Buffer.from(await r.arrayBuffer()));
        return +r.headers.get('character-cost') || 0;
      }
      why = `${r.status} ${(await r.text()).slice(0, 300)}`;
    } catch (e) {
      why = e.message;
    }
    if (t > 4 || (r && r.status < 500 && r.status !== 429)) throw new Error(`${q.code}${l} ${q.id}: ${why}`);
    await new Promise((f) => setTimeout(f, 1500 * 2 ** t));
  }
}

// ------------------------------------------------------------------ master
// Raw takes are stereo, quiet and start whenever they like. Finished ones are mono, start on the
// sound itself, end in a fade and are equally loud, so the mix is set by "vol" in the catalogue alone.
function master(q, l) {
  const b = readFileSync(rawName(q, l)),
    n = b.length >> 2;
  let x = new Float32Array(n),
    top = 0;
  for (let i = 0; i < n; i++) x[i] = (b.readInt16LE(i * 4) + b.readInt16LE(i * 4 + 2)) / 65536;
  let lx = 0,
    ly = 0;
  const hp = Math.exp((-2 * Math.PI * 28) / RATE); // takes out rumble you cannot hear, and any offset
  for (let i = 0; i < n; i++) {
    const y = hp * (ly + x[i] - lx);
    lx = x[i];
    ly = y;
    x[i] = y;
    top = Math.max(top, Math.abs(y));
  }
  const info = { rawPeak: +(20 * Math.log10(top || 1e-9)).toFixed(1) };
  if (top < 1e-4) return { ...info, bad: 'silent' };
  if (!q.loop) {
    const w = RATE * 0.004,
      on = top * 0.09;
    let s = 0;
    while (s < n && Math.abs(x[s]) < on) s++;
    s = Math.max(0, Math.floor(s - w));
    let e = n - 1;
    while (e > s && Math.abs(x[e]) < top * 0.012) e--;
    x = x.slice(s, Math.min(e + w * 4, s + Math.floor(q.cut * RATE), n));
    info.lead = +(s / RATE).toFixed(2);
  }
  const N = x.length,
    fi = Math.floor(RATE * (q.loop ? 0 : 0.002)),
    fo = q.loop ? 0 : Math.floor(Math.min(N * 0.4, RATE * 0.6));
  for (let i = 0; i < fi && i < N; i++) x[i] *= i / fi;
  for (let i = 0; i < fo; i++) x[N - 1 - i] *= (i / fo) ** 1.5;
  // loudest 120 ms, without the deep end that small speakers do not play
  const win = Math.min(N, Math.floor(RATE * (q.loop ? 2 : 0.12))),
    a = Math.exp((-2 * Math.PI * 150) / RATE);
  let px = 0,
    py = 0,
    sum = 0,
    best = 0;
  const e2 = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const y = a * (py + x[i] - px);
    px = x[i];
    py = y;
    e2[i] = y * y;
    sum += e2[i];
    if (i >= win) sum -= e2[i - win];
    best = Math.max(best, sum);
  }
  const rms = Math.sqrt(best / win) || 1e-6,
    gain = Math.min((q.loop ? 0.1 : 0.2) / rms, 2.2 / top);
  let peak = 0;
  for (let i = 0; i < N; i++) {
    const v = x[i] * gain,
      m = Math.abs(v);
    x[i] = m > 0.7 ? Math.sign(v) * (0.7 + 0.27 * Math.tanh((m - 0.7) / 0.27)) : v;
    peak = Math.max(peak, Math.abs(x[i]));
  }
  const r = spawnSync(
    'ffmpeg',
    [
      '-v',
      'error',
      '-y',
      '-f',
      'f32le',
      '-ar',
      RATE,
      '-ac',
      '1',
      '-i',
      '-',
      '-ar',
      '44100',
      '-b:a',
      q.loop ? '48k' : '64k',
      '-map_metadata',
      '-1',
      join(OUT, takeName(q, l)),
    ],
    { input: Buffer.from(x.buffer, x.byteOffset, x.byteLength) },
  );
  if (r.error || r.status) throw new Error('ffmpeg: ' + (r.error?.message || r.stderr));
  return { ...info, sec: +(N / RATE).toFixed(2), gain: +(20 * Math.log10(gain)).toFixed(1), peak: +peak.toFixed(2) };
}

// ---------------------------------------------------------------- commands
const [cmd, ...args] = process.argv.slice(2),
  all = CUES.flatMap((q) => LETTERS.map((l) => [q, l]));
const rebuild = () => {
  const r = spawnSync(process.execPath, [join(root, 'build.mjs')], { stdio: 'inherit' });
  if (r.status) process.exit(r.status);
};
if (cmd === 'gen') {
  const known = new Set(CUES.flatMap((q) => [q.id, q.code, ...LETTERS.map((l) => q.code + l)])),
    odd = args.filter((a) => !known.has(a));
  if (odd.length) throw new Error('Unknown: ' + odd.join(' '));
  const todo = all.filter(([q, l]) =>
    args.length
      ? args.some((a) => a === q.id || a === q.code || a === q.code + l)
      : !existsSync(rawName(q, l)) && !existsSync(join(OUT, takeName(q, l))),
  );
  const k = todo.length ? key() : '',
    failed = [];
  let cost = 0,
    n = 0;
  console.log(todo.length, 'takes to make');
  await Promise.all(
    [0, 1, 2, 3].map(async () => {
      while (todo.length) {
        const [q, l] = todo.shift();
        try {
          cost += await fetchTake(q, l, k);
          const m = master(q, l);
          console.log(`${++n} ${q.code}${l} ${q.id}`, JSON.stringify(m));
          if (m.bad) failed.push(`${q.code}${l} ${m.bad}`);
        } catch (e) {
          failed.push(e.message);
          console.log('FAIL', e.message);
          if (/ 40[123] /.test(e.message)) todo.length = 0;
        }
      }
    }),
  );
  console.log('credits used', cost, failed.length ? '\nfailed:\n' + failed.join('\n') : '');
  const p = readPicks();
  let back = 0;
  for (const q of CUES)
    if (p[q.id] && !p[q.id].length && args.some((a) => a.startsWith(q.code) || a === q.id)) {
      delete p[q.id];
      back = 1;
    }
  if (back) writeFileSync(PICKS, JSON.stringify(p, null, 1) + '\n'); // new takes open a turned down sound again
  rebuild();
  if (failed.length) process.exitCode = 1;
} else if (cmd === 'master') {
  for (const [q, l] of all) if (existsSync(rawName(q, l))) console.log(q.code + l, q.id, JSON.stringify(master(q, l)));
  rebuild();
} else if (cmd === 'pick') {
  const picks = readPicks(),
    fresh = {};
  for (const w of args
    .join(' ')
    .toUpperCase()
    .split(/[\s,]+/)
    .filter(Boolean)) {
    const m = w.match(/^(\d\d)([A-E]+|-)$/),
      q = m && CUES.find((e) => e.code === m[1]);
    if (!q) throw new Error('Not a take: ' + w);
    fresh[q.id] = fresh[q.id] || [];
    if (m[2] !== '-')
      for (const l of m[2]) {
        if (!existsSync(join(OUT, takeName(q, l)))) throw new Error('No such take: ' + q.code + l);
        if (!fresh[q.id].includes(l)) fresh[q.id].push(l);
      }
  }
  Object.assign(picks, fresh);
  for (const k in picks) picks[k].sort();
  writeFileSync(PICKS, JSON.stringify(picks, null, 1) + '\n');
  console.log(Object.values(picks).filter((p) => p.length).length, 'of', CUES.length, 'sounds use a new take');
  rebuild();
} else if (cmd === 'list') {
  const p = readPicks();
  for (const q of CUES)
    console.log(
      q.code,
      q.id.padEnd(9),
      LETTERS.map((l) => (existsSync(join(OUT, takeName(q, l))) ? l : '.')).join(''),
      (p[q.id] ? p[q.id].join(' ') || 'none' : 'open').padEnd(10),
      q.where,
    );
} else {
  console.log(
    readFileSync(fileURLToPath(import.meta.url), 'utf8')
      .split('\n')
      .slice(0, 7)
      .join('\n')
      .replace(/^\/\/ ?/gm, ''),
  );
  process.exitCode = 1;
}
