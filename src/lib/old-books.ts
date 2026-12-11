// Library books that are old enough for some of their advice to have changed
// (first aid, snake bites, canning and curing meat). The reader shows a short
// note on these so nobody follows a 1921 canning recipe over today's guidance.
// The year is the edition we ship, taken from the file in packs/sources.json.
const OLD_BOOKS: Record<string, number> = {
  'usda-fb-183-meat-on-the-farm': 1906,
  'usda-pork-on-the-farm-fb1186': 1921,
  'usda-ace-36-soap-making': 1940,
  'usda-fb-1939-home-storage-vegetables-fruits': 1960,
  'usda-home-tanning-fb1334': 1962,
  'usda-fb-984-drying-fruits-vegetables': 1933,
  'usda-fb-1448-farmstead-water-supply': 1933,
  'navy-hospital-corpsman-1c': 1981,
  'pc-preparation-childbirth': 1985,
  'army-tc-21-3-cold-weather-survival': 1986,
  'usmc-mwtc-cold-weather-medicine': 2001,
  'usmc-mwtc-wilderness-medicine': 2002,
  'army-ranger-medic-handbook': 2007,
};

// Books we no longer show at all. Each one teaches first aid that is now known
// to do harm, and a current book in the same pack covers the same ground:
//  - the 1990 snake bite sheet and the old Army first aid manual say to tie
//    bands around a bitten limb (First Aid, TC 4-02.1 from 2018 replaces both)
//  - the two older survival manuals say to cut a snake bite and suck it out
//    (Survival, ATP 3-50.21 from 2018 replaces both)
// Hidden here so it also works for packs already saved on a phone. Still to
// do: take them out of packs/sources.json at the next full pack build.
const RETIRED = new Set([
  'army-snakebite-treatment',
  'army-fm-21-11-first-aid',
  'army-fm-21-76-survival',
  'usmc-mcrp-3-02f-survival',
]);

/** True for a book (or its file) that the app must not list, open or download. */
export const isRetired = (id: string): boolean => RETIRED.has(id);

/** A plain warning for an older book, or undefined for everything else. */
export function oldBookNote(itemId: string): string | undefined {
  const year = OLD_BOOKS[itemId];
  if (!year) return undefined;
  return `This book is from ${year}. Some advice has changed since then, most of all for first aid, snake bites and canning or curing meat. Where it differs from the cards in this app, follow the cards.`;
}
