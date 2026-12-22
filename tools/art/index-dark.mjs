// Writes src/lib/dark-pictures.ts: which dark copy goes with each guide picture.
// Run after adding pictures: python3 tools/art/dark.py && node tools/art/index-dark.mjs
import { existsSync, readdirSync, writeFileSync } from 'node:fs';

const root = new URL('../../', import.meta.url);
const names = readdirSync(new URL('assets/show/ai/', root))
  .filter((f) => f.endsWith('.webp'))
  .sort();
const missing = names.filter((f) => !existsSync(new URL(`assets/show/dark/${f}`, root)));
if (missing.length) {
  console.error(`No dark copy yet for: ${missing.join(', ')}. Run tools/art/dark.py first.`);
  process.exit(1);
}
const rows = names
  .map((f) => `  [require('../../assets/show/ai/${f}'), require('../../assets/show/dark/${f}')],`)
  .join('\n');
writeFileSync(
  new URL('src/lib/dark-pictures.ts', root),
  `// Made by tools/art/index-dark.mjs. Don't edit by hand.
// Every guide picture and its copy for dark mode. Only read once dark mode is on.
export const DARK_PICTURES = new Map<number, number>([
${rows}
]);
`,
);
console.log(`${names.length} pictures`);
