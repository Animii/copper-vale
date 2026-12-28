import js from '@eslint/js';
import globals from 'globals';
import { projectGlobals } from './tools/globals.mjs';

// The files in src/ are joined into one script, so each one sees the top-level names of all the others.
// projectGlobals() reads those names from the files; nothing has to be listed by hand.
const shared = projectGlobals();

const rules = {
  ...js.configs.recommended.rules,
  eqeqeq: ['error', 'smart'],
  'no-var': 'error',
  'prefer-const': ['error', { destructuring: 'all' }],
  'no-unused-vars': ['error', { vars: 'local', args: 'none', caughtErrors: 'none' }],
  'no-empty': ['error', { allowEmptyCatch: true }],
};

export default [
  { ignores: ['skybound/', 'index.html', 'audition.html', 'node_modules/'] },
  {
    files: ['src/*.js'],
    languageOptions: { sourceType: 'script', ecmaVersion: 2024, globals: { ...globals.browser, ...shared } },
    // A name declared in its own file is also in the shared list, so redeclaring is checked across files by tools/globals.mjs instead.
    rules: { ...rules, 'no-redeclare': 'off' },
  },
  {
    // The sound review page runs after the game's files and swaps some of its functions for its own.
    files: ['tools/audition.js'],
    languageOptions: {
      sourceType: 'script',
      ecmaVersion: 2024,
      globals: { ...globals.browser, ...shared, LIST: 'readonly', PICKED: 'readonly', stepGame: 'writable', saveGame: 'writable' },
    },
    rules: { ...rules, 'no-redeclare': 'off' },
  },
  {
    files: ['*.js', '*.mjs', 'tools/*.mjs', 'sounds/*.mjs'],
    languageOptions: { sourceType: 'module', ecmaVersion: 2024, globals: globals.node },
    rules: { ...rules, 'no-unused-vars': ['error', { args: 'none', caughtErrors: 'none' }] },
  },
];
