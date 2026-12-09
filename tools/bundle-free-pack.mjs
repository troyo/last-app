// Puts the free Small pack inside the app download, so new users have their first guides
// the moment the app opens, with no separate download.
//
//   node tools/bundle-free-pack.mjs
//
// Fetches the newest published catalog and every Small-pack file, saves them under
// assets/free-pack/ (as .pack files, so Metro ships them as plain files instead of code),
// and writes src/lib/free-pack-files.ts, which tells the app what is inside.
// Run it again after the packs are rebuilt, then commit the result.

import { createHash } from 'node:crypto';
import { mkdir, readdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';

const CATALOG_URL = 'https://github.com/troyo/last-app/releases/latest/download/catalog.json';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const OUT = path.join(ROOT, 'assets/free-pack');
const MAP = path.join(ROOT, 'src/lib/free-pack-files.ts');

async function get(url) {
  const res = await fetch(url, { redirect: 'follow' });
  if (!res.ok) throw new Error(`${res.status} for ${url}`);
  return Buffer.from(await res.arrayBuffer());
}

const catalogBytes = await get(CATALOG_URL);
const catalog = JSON.parse(catalogBytes.toString('utf8'));
const small = catalog.downloads.filter((d) => d.tier === 'small');
if (small.length === 0) throw new Error('The catalog has no Small pack');

await mkdir(OUT, { recursive: true });
for (const name of await readdir(OUT)) await rm(path.join(OUT, name));

await writeFile(path.join(OUT, 'catalog.pack'), catalogBytes);
let total = 0;
for (const d of small) {
  const bytes = await get(d.url);
  if (d.sha256) {
    const hash = createHash('sha256').update(bytes).digest('hex');
    if (hash !== d.sha256.toLowerCase()) throw new Error(`${d.id}: file check failed`);
  }
  await writeFile(path.join(OUT, `${d.id}.pack`), bytes);
  total += bytes.length;
  console.log(`  ${d.id} (${(bytes.length / 1e6).toFixed(1)} MB)`);
}

const rows = small
  .map((d) => `  '${d.id}': require('../../assets/free-pack/${d.id}.pack'),`)
  .join('\n');
await writeFile(
  MAP,
  `// Written by tools/bundle-free-pack.mjs. Don't edit by hand: run the tool again instead.
// The free Small pack, shipped inside the app (see free-pack.ts).

/** When the bundled catalog was built. A new stamp means new guides to unpack. */
export const FREE_PACK_STAMP = '${catalog.generated}';
/** The catalog the bundled files belong to. */
export const FREE_PACK_CATALOG: number = require('../../assets/free-pack/catalog.pack');
/** Each Small-pack download, by its id in the catalog. */
export const FREE_PACK_FILES: Record<string, number> = {
${rows}
};
`,
);
console.log(
  `Bundled ${small.length} files, ${(total / 1e6).toFixed(1)} MB, catalog ${catalog.generated}`,
);
