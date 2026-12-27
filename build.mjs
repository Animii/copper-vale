// Joins src/ into one self-contained index.html. Run: node build.mjs
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = dirname(fileURLToPath(import.meta.url)), src = join(root, 'src');
const js = readdirSync(src).filter((f) => f.endsWith('.js')).sort().map((f) => `// ==== ${f}\n` + readFileSync(join(src, f), 'utf8')).join('\n');
const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover, user-scalable=no">
<meta name="description" content="Dig, blast, build. A side-on mining settlement game with fully destructible ground.">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="theme-color" content="#1a1216">
<title>Copper Vale</title>
<style>
${readFileSync(join(src, 'style.css'), 'utf8')}</style>
</head>
<body>
<div id="app"><canvas id="view" aria-label="Copper Vale"></canvas><div id="ui"></div><div id="load">Digging the valley…</div></div>
<script>
${js}</script>
</body>
</html>
`;
writeFileSync(join(root, 'index.html'), html);
console.log('index.html', Math.round(html.length / 1024) + ' KB');
