// Written by tools/bundle-free-pack.mjs. Don't edit by hand: run the tool again instead.
// The free Small pack, shipped inside the app (see free-pack.ts).

/** When the bundled catalog was built. A new stamp means new guides to unpack. */
export const FREE_PACK_STAMP = '2026-11-19T07:00:47.155Z';
/** The catalog the bundled files belong to. */
export const FREE_PACK_CATALOG: number = require('../../assets/free-pack/catalog.pack');
/** Each Small-pack download, by its id in the catalog. */
export const FREE_PACK_FILES: Record<string, number> = {
  'articles-small-1': require('../../assets/free-pack/articles-small-1.pack'),
  'fema-are-you-ready': require('../../assets/free-pack/fema-are-you-ready.pack'),
  'cdc-make-water-safe': require('../../assets/free-pack/cdc-make-water-safe.pack'),
  'army-tc-4-02-1-first-aid': require('../../assets/free-pack/army-tc-4-02-1-first-aid.pack'),
  'army-wound-care': require('../../assets/free-pack/army-wound-care.pack'),
  'army-snakebite-treatment': require('../../assets/free-pack/army-snakebite-treatment.pack'),
  'epa-emergency-disinfection-water': require('../../assets/free-pack/epa-emergency-disinfection-water.pack'),
};
