// Builds src/lib/symbol-paths.ts: the outline of every icon in symbols-map.mjs,
// taken from Google's Material Symbols (Rounded, filled; Apache 2.0).
// Run: node tools/icons/build-symbols.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { SYMBOLS } from './symbols-map.mjs';

const dir = 'node_modules/@material-symbols/svg-600/rounded';
const paths = {};
for (const ms of new Set(Object.values(SYMBOLS))) {
  const svg = readFileSync(`${dir}/${ms}-fill.svg`, 'utf8');
  paths[ms] = [...svg.matchAll(/ d="([^"]+)"/g)].map((m) => m[1]).join(' ');
}
const out = `// Made by tools/icons/build-symbols.mjs from Material Symbols (Apache 2.0). Don't edit by hand.
// Each drawing is in a 960 x 960 box whose top edge is at y = -960.
export const SYMBOL_NAME: Record<string, string> = ${JSON.stringify(SYMBOLS, null, 2)};

export const SYMBOL_PATH: Record<string, string> = ${JSON.stringify(paths, null, 2)};
`;
writeFileSync('src/lib/symbol-paths.ts', out);
console.log(Object.keys(paths).length, 'symbols');
