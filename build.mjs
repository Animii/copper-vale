// Joins src/ and the picked sounds into one self-contained index.html, and makes audition.html,
// the page for choosing sounds. Run: node build.mjs
// node build.mjs --check writes nothing and fails if index.html does not match src/ any more.
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CUES, LETTERS, takeName } from './sounds/catalog.mjs';
const root = dirname(fileURLToPath(import.meta.url)),
  src = join(root, 'src'),
  read = (...p) => readFileSync(join(root, ...p), 'utf8');
const js = readdirSync(src)
  .filter((f) => f.endsWith('.js'))
  .sort()
  .map((f) => `// ==== ${f}\n` + read('src', f))
  .join('\n');
const picks = existsSync(join(root, 'sounds', 'picks.json')) ? JSON.parse(read('sounds', 'picks.json')) : {};
const take = (q, l) => {
  const f = join(root, 'sounds', 'takes', takeName(q, l));
  return existsSync(f) ? readFileSync(f).toString('base64') : null;
};
const takes = (letters) =>
  Object.fromEntries(
    CUES.map((q) => [
      q.id,
      Object.fromEntries(
        letters(q)
          .map((l) => [l, take(q, l)])
          .filter((e) => e[1]),
      ),
    ]).filter((e) => Object.keys(e[1]).length),
  );
const cues = Object.fromEntries(CUES.map((q) => [q.id, { vol: q.vol, gap: q.gap, far: q.far, vary: q.vary }]));
const page = (title, bank, css = '', extra = '') => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover, user-scalable=no">
<meta name="description" content="Dig, blast, build. A side-on mining settlement game with fully destructible ground.">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="theme-color" content="#1a1216">
<title>${title}</title>
<style>
${read('src', 'style.css')}${css}</style>
</head>
<body>
<div id="app"><canvas id="view" aria-label="Copper Vale"></canvas><div id="ui"></div><div id="load">Digging the valley…</div></div>
<script>
${js}
// ==== sounds/
const CUES = ${JSON.stringify(cues)};
const TAKES = ${JSON.stringify(bank)};
${extra}</script>
</body>
</html>
`;
const save = (f, html) => {
  if (process.argv.includes('--check')) {
    if (f !== 'index.html') return; // the only built file in the repository
    if (existsSync(join(root, f)) && read(f) === html) return console.log(f, 'is up to date');
    console.error(f, 'does not match src/. Run: npm run build');
    process.exitCode = 1;
    return;
  }
  writeFileSync(join(root, f), html);
  console.log(f, Math.round(html.length / 1024) + ' KB');
};
save(
  'index.html',
  page(
    'Copper Vale',
    takes((q) => picks[q.id] || []),
  ),
);
const list = CUES.map(({ id, code, group, name, where, text, loop }) => ({ id, code, group, name, where, text, loop }));
save(
  'audition.html',
  page(
    'Copper Vale sounds',
    takes(() => LETTERS),
    read('tools', 'audition.css'),
    `const LIST = ${JSON.stringify(list)}, PICKED = ${JSON.stringify(picks)};\n` + read('tools', 'audition.js'),
  ),
);
