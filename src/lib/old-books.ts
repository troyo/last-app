// Library books that are old enough for some of their advice to have changed
// (first aid, snake bites, canning and curing meat). The reader shows a short
// note on these so nobody follows a 1921 canning recipe over today's guidance.
// The year is the edition we ship, taken from the file in packs/sources.json.
const OLD_BOOKS: Record<string, number> = {
  'usda-fb-183-meat-on-the-farm': 1906,
  'usda-pork-on-the-farm-fb1186': 1921,
  'usda-fb-984-drying-fruits-vegetables': 1933,
  'usda-ace-36-soap-making': 1940,
  'usda-fb-1939-home-storage-vegetables-fruits': 1960,
  'usda-home-tanning-fb1334': 1962,
  'navy-hospital-corpsman-1c': 1981,
  'pc-preparation-childbirth': 1985,
  'army-tc-21-3-cold-weather-survival': 1986,
  'usmc-mwtc-cold-weather-medicine': 2001,
  'usmc-mwtc-wilderness-medicine': 2002,
  'army-ranger-medic-handbook': 2007,
};

// Older farming, pest and building books that name products nobody should use
// now: DDT, lindane, dieldrin and similar bug killers (on crops, stored grain,
// fence posts, clothes or skin), lead pipe for drinking water, and asbestos
// roofing or pipe. The rest of each book is still useful, so they stay, with
// a note that says which things to skip.
const OLD_CHEMICALS = new Set([
  'pc-small-farm-grain-storage',
  'pc-crop-production-handbook',
  'pc-orchard-management',
  'pc-reforestation-arid-lands',
  'pc-traditional-field-crops',
  'pc-mixed-gardening',
  'army-communicable-diseases-sanitation',
  'usda-fb-1448-farmstead-water-supply',
  'pc-self-help-construction',
  'pc-water-purification-sewage',
  'army-carpentry-1',
  'army-fm-5-426-carpentry',
  'navy-builder-3-2',
]);

// Books we no longer show at all. Each one teaches first aid that is now known
// to do harm, and a current book in the same pack covers the same ground:
//  - the 1990 snake bite sheet and the old Army first aid manual say to tie
//    bands around a bitten limb (First Aid, TC 4-02.1 from 2018 replaces both)
//  - the two older survival manuals say to cut a snake bite and suck it out
//    (Survival, ATP 3-50.21 from 2018 replaces both)
//  - a 1950s home and health handbook says to put DDT powder or kerosene in
//    hair for head lice and to store clothes with DDT
// Hidden here so it also works for packs already saved on a phone. Still to
// do: take them out of packs/sources.json at the next full pack build.
const RETIRED = new Set([
  'army-snakebite-treatment',
  'army-fm-21-11-first-aid',
  'army-fm-21-76-survival',
  'usmc-mcrp-3-02f-survival',
  'pc-aids-health-home',
]);

/** True for a book (or its file) that the app must not list, open or download. */
export const isRetired = (id: string): boolean => RETIRED.has(id);

// Good books with a few lines that could kill someone. The reader lists these before the book
// opens. Each line was checked against the page in the book it warns about.
const VOMIT =
  'Don’t make anyone vomit after they swallow poison or a bad plant, even if the book says to.';
const TOURNIQUET =
  'Don’t loosen a tourniquet once the bleeding has stopped. The book says to, but the person can bleed to death.';
const TASTE = 'Don’t taste wild plants to test them. One bite of some plants can kill.';
const SNAKE =
  'Don’t tie a band around a snake bite, cut it, suck it or ice it. Keep the arm or leg still, at about heart level.';

const SKIP: Record<string, string[]> = {
  'army-atp-3-50-21-survival': [
    TOURNIQUET,
    VOMIT,
    SNAKE,
    'Don’t swallow kerosene, cigarettes or strong salt water for worms.',
    TASTE,
    'Don’t put bleach on your skin.',
  ],
  'army-fm-3-50-3-sere': [TOURNIQUET, TASTE, VOMIT],
  'usmc-mwtc-summer-survival': [
    TOURNIQUET,
    VOMIT,
    TASTE,
    'Don’t eat moldy or spoiled meat, even if you cut off the bad part and cook it.',
  ],
  'usmc-mwtc-winter-survival': [
    TOURNIQUET,
    'Don’t eat moldy or spoiled meat, even if you cut off the bad part and cook it.',
  ],
  'army-survival-1-mind-medicine': [
    'Don’t save a tourniquet for last. If an arm or leg pours blood and pressing hard doesn’t stop it, use one right away.',
    TOURNIQUET,
    'Don’t put urine on a wound or use it to wash out the body.',
    'Don’t sew a dirty wound shut, and don’t cut into anyone’s neck, unless you are trained.',
  ],
  'army-survival-3-food-water': [TASTE],
  'usmc-mwtc-wilderness-medicine': [TOURNIQUET, SNAKE, VOMIT],
  'usmc-mwtc-cold-weather-medicine': [TOURNIQUET],
  'pc-small-farm-grain-storage': [VOMIT],
  'pc-traditional-field-crops': [VOMIT],
  'pc-reforestation-arid-lands': [VOMIT],
  'pc-homemaking-handbook': [
    SNAKE,
    'Don’t give aspirin to a child or teen.',
    'Don’t follow its vaccine advice. It is decades old.',
  ],
  'pc-oral-rehydration': [
    'Don’t use the recipe with a full teaspoon of salt. Use half a level teaspoon of salt and 6 level teaspoons of sugar in 1 liter of safe water. Too much salt can kill a small child.',
  ],
};

/** Lines to skip in this book, to show before it opens. Undefined when there are none. */
export const skipInBook = (itemId: string): string[] | undefined => SKIP[itemId];

/** A plain warning for an older book, or undefined for everything else. */
export function oldBookNote(itemId: string): string | undefined {
  if (OLD_CHEMICALS.has(itemId)) {
    return 'This is an older book. Skip any bug killers it names, such as DDT, lindane, dieldrin or chlordane. They are banned or harmful, so never put them on food, grain, skin or clothes. Do not use lead pipe for drinking water, and do not cut or sand old asbestos sheets or pipe.';
  }
  const year = OLD_BOOKS[itemId];
  if (!year) return undefined;
  return `This book is from ${year}. Some advice has changed since then, most of all for first aid, snake bites and canning or curing meat. Where it differs from the cards in this app, follow the cards.`;
}
