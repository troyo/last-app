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
  'army-fm-21-11-first-aid': 1988,
  'army-snakebite-treatment': 1990,
  'army-ranger-medic-handbook': 2007,
};

/** A plain warning for an older book, or undefined for everything else. */
export function oldBookNote(itemId: string): string | undefined {
  const year = OLD_BOOKS[itemId];
  if (!year) return undefined;
  return `This book is from ${year}. Some advice has changed since then, most of all for first aid, snake bites and canning or curing meat. Where it differs from the cards in this app, follow the cards.`;
}
