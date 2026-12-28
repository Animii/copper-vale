// Top-level names of the game's files, for the linter. The files share one scope once build.mjs has joined them.
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'espree';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

function namesIn(pattern) {
  if (!pattern) return [];
  if (pattern.type === 'Identifier') return [pattern.name];
  if (pattern.type === 'ObjectPattern') return pattern.properties.flatMap((p) => namesIn(p.value || p.argument));
  if (pattern.type === 'ArrayPattern') return pattern.elements.flatMap(namesIn);
  if (pattern.type === 'AssignmentPattern') return namesIn(pattern.left);
  return namesIn(pattern.argument);
}

export function projectGlobals() {
  const found = { CUES: 'readonly', TAKES: 'readonly' }; // written into the page by build.mjs
  const from = {};
  for (const file of readdirSync(join(root, 'src'))
    .filter((f) => f.endsWith('.js'))
    .sort()) {
    for (const node of parse(readFileSync(join(root, 'src', file), 'utf8'), { ecmaVersion: 2024 }).body) {
      const isVar = node.type === 'VariableDeclaration';
      const names = isVar ? node.declarations.flatMap((d) => namesIn(d.id)) : node.id ? [node.id.name] : [];
      for (const name of names) {
        // Two functions with the same name would silently replace each other in the joined script.
        if (from[name]) throw new Error(`${name} is declared in both src/${from[name]} and src/${file}`);
        from[name] = file;
        found[name] = isVar && node.kind === 'let' ? 'writable' : 'readonly';
      }
    }
  }
  return found;
}
