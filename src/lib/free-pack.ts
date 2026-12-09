// The free Small pack ships inside the app, so new users have their first guides the moment
// the app opens: no separate download, no waiting for a signal. On first launch (and after an
// app update that carries newer free guides) the files are unpacked into the library, exactly
// as if they had been downloaded. The files come from tools/bundle-free-pack.mjs.

import { Asset } from 'expo-asset';
import { Catalog, downloadsForPack } from './catalog';
import { FREE_PACK_CATALOG, FREE_PACK_FILES, FREE_PACK_STAMP } from './free-pack-files';
import { File, Paths } from './fs';
import {
  adoptCatalog,
  breathe,
  isSaved,
  readState,
  remainingBytes,
  unpackFromApp,
  writeState,
} from './library';

/** Phones get the free guides inside the app. (The web preview doesn't.) */
export const FREE_PACK_BUILT_IN = true;

// Remembers which bundled copy was unpacked, so it happens once per app version and
// someone who removed their guides on purpose doesn't get them back on every launch.
const DONE = new File(Paths.document, 'free-pack.json');

async function fileOf(mod: number): Promise<File> {
  const asset = await Asset.fromModule(mod).downloadAsync();
  if (!asset.localUri) throw new Error('missing');
  return new File(asset.localUri);
}

/** Unpack the free guides if this copy of the app hasn't yet. True if anything changed. */
export async function unpackFreePack(): Promise<boolean> {
  try {
    if (DONE.exists && JSON.parse(DONE.textSync()).stamp === FREE_PACK_STAMP) return false;
  } catch {
    // unreadable: unpack again, it's safe
  }
  try {
    const text = await (await fileOf(FREE_PACK_CATALOG)).text();
    await breathe();
    const bundled = JSON.parse(text) as Catalog;
    await breathe();
    adoptCatalog(bundled);
    await breathe();
    const shipped = new Map(bundled.downloads.map((d) => [d.id, d.sha256]));

    let ok = true;
    for (const d of downloadsForPack('small')) {
      if (isSaved(d)) continue;
      const mod = FREE_PACK_FILES[d.id];
      // Only use the bundled file when it's the same one the current catalog asks for.
      if (mod === undefined || shipped.get(d.id) !== d.sha256) continue;
      try {
        await unpackFromApp(d, await fileOf(mod));
      } catch {
        ok = false;
      }
      await breathe(); // between files, let the screen catch up
    }

    const state = readState();
    if (!state.pack) {
      if (downloadsForPack('small').every(isSaved)) writeState({ pack: 'small', complete: true });
    } else {
      writeState({ pack: state.pack, complete: remainingBytes(state.pack) === 0 });
    }
    if (ok) DONE.writeSync(JSON.stringify({ stamp: FREE_PACK_STAMP }));
    return true;
  } catch {
    return false;
  }
}
