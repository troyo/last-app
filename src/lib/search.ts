// Search that understands everyday words. Typing "cut" finds bleeding,
// "thirsty" finds water, and several words narrow the results down.
// It looks through every guide in the catalog (title, summary and topic),
// plus the built-in emergency cards, and puts the best matches first.

import { isEasy, slugOf } from './guide-rows';
import { Catalog, getCatalog, Item, PackId } from './catalog';
import { File, Paths } from './fs';
import { Hazard, HAZARDS } from './hazards';
import { isDownloaded } from './library';
import { findQuickHelp, helpText, QUICK_HELP, QuickHelp } from './quick-help';
import { cardsFor } from './card-match';
import { everydayCards, needsCare } from './everyday';
import { broadQuestion, FollowUp, symptomsOf } from './symptoms';

// Everyday word -> the words guides actually use.
export const SYNONYMS: Record<string, string[]> = {
  cut: ['bleeding', 'wound', 'laceration'],
  blood: ['bleeding', 'wound'],
  bleed: ['bleeding', 'tourniquet'],
  stitch: ['suture', 'wound'],
  burn: ['burn', 'scald'],
  burnt: ['burn'],
  choke: ['choking'],
  cpr: ['cardiopulmonary', 'resuscitation', 'breathing'],
  heart: ['cardiac', 'cardiopulmonary', 'chest'],
  broke: ['fracture', 'broken', 'splint'],
  broken: ['fracture', 'splint'],
  sprain: ['sprain', 'splint'],
  cold: ['hypothermia', 'frostbite', 'cold'],
  freezing: ['hypothermia', 'frostbite'],
  hot: ['heat', 'hyperthermia'],
  heatstroke: ['heat', 'hyperthermia'],
  thirsty: ['water', 'dehydration'],
  drink: ['water', 'drinking'],
  dirty: ['purification', 'sanitation', 'filter'],
  purify: ['purification', 'filter', 'boil', 'water'],
  filter: ['filtration', 'purification'],
  hungry: ['food', 'foraging', 'ration'],
  eat: ['food', 'edible', 'cooking'],
  cook: ['cooking', 'stove', 'cookbook'],
  can: ['canning', 'preserving'],
  store: ['storage', 'preservation'],
  grow: ['garden', 'gardening', 'seed', 'agriculture'],
  garden: ['gardening', 'vegetable', 'seed'],
  hunt: ['hunting', 'trapping', 'snare'],
  fish: ['fishing'],
  lost: ['navigation', 'compass', 'map', 'signal'],
  map: ['navigation', 'map', 'compass'],
  dark: ['flashlight', 'lantern', 'candle', 'lighting'],
  power: ['electricity', 'generator', 'battery', 'solar'],
  blackout: ['power', 'outage', 'electricity'],
  electricity: ['electricity', 'generator', 'solar', 'battery'],
  radio: ['radio', 'amateur', 'communication'],
  phone: ['radio', 'communication', 'signal'],
  sick: ['fever', 'infection', 'diarrhea', 'illness'],
  poop: ['sanitation', 'toilet', 'latrine', 'diarrhea'],
  toilet: ['sanitation', 'latrine', 'toilet'],
  bite: ['snakebite', 'bite', 'sting', 'rabies'],
  snake: ['snakebite', 'snake'],
  poison: ['poisoning', 'toxic', 'venom'],
  storm: ['hurricane', 'tornado', 'flood', 'storm'],
  quake: ['earthquake'],
  nuke: ['nuclear', 'fallout', 'radiation'],
  bomb: ['nuclear', 'fallout', 'shelter'],
  tent: ['shelter', 'tent', 'tarp'],
  camp: ['shelter', 'camping', 'bivouac'],
  camping: ['camping', 'backpacking', 'shelter'],
  hiking: ['hiking', 'backpacking', 'navigation'],
  bear: ['bear', 'wildlife'],
  tick: ['tick', 'lyme'],
  rope: ['knot', 'rope', 'cordage'],
  tie: ['knot'],
  gun: ['firearm', 'marksmanship'],
  safe: ['safety', 'security'],
  baby: ['infant', 'childbirth', 'pediatric'],
  birth: ['childbirth', 'labor'],
  teeth: ['dental', 'tooth'],
  tooth: ['dental', 'toothache'],
  bugout: ['bug-out', 'evacuation', 'kit'],
  kit: ['kit', 'bag', 'supplies'],
  prep: ['preparedness', 'survival', 'kit'],
};

const PACK_ORDER: PackId[] = ['small', 'medium', 'large'];

export type GuideHit = { item: Item; score: number; easy?: Item };
export type SearchResults = {
  help: QuickHelp[];
  hazards: Hazard[];
  guides: GuideHit[];
  total: number;
  /** A question or related searches to show above the results (symptoms.ts). */
  more?: FollowUp;
};

// One lowercase "haystack" per guide, built once per catalog.
let indexedFor: Catalog | null = null;
let easyBySlug = new Map<string, Item>();
let index: { item: Item; title: string; rest: string; manual: boolean }[] = [];

/** Get the search index ready ahead of the first search, so typing never waits on it. */
export const warmSearch = () => ensureIndex();

function ensureIndex() {
  const cat = getCatalog();
  if (indexedFor === cat) return;
  const topicTitle = new Map(cat.topics.map((t) => [t.id, t.title.toLowerCase()]));
  easyBySlug = new Map(cat.items.filter(isEasy).map((i) => [slugOf(i), i]));
  index = cat.items.map((item) => ({
    item,
    title: item.title.toLowerCase(),
    rest: `${item.summary?.toLowerCase() ?? ''} ${topicTitle.get(item.topic) ?? ''}`,
    manual: item.type === 'pdf' || !/wikipedia/i.test(item.source),
  }));
  indexedFor = cat;
}

// Filler words that say nothing about the topic.
const STOP = new Set(
  'a an the to of in on for my me our your his her their friend someone somebody person bad really very please help should would could is are am was were be been i im ive we he she him they them and or with without how do does can what when if it its that this there just so think got no not need get make have has out'.split(
    ' ',
  ),
);

/** Split what was typed into words, with plurals trimmed ("burns" -> "burn"). */
export function wordsOf(query: string): string[] {
  return query
    .toLowerCase()
    .split(/[^a-z0-9-]+/)
    .filter((w) => w.length > 1 && !STOP.has(w))
    .map((w) => (w.length > 4 && w.endsWith('s') && !w.endsWith('ss') ? w.slice(0, -1) : w));
}

// Short words hide inside longer ones ("ink" in "drinking", "tea" in "teach"),
// so a word of 4 letters or fewer has to be a whole word in the text, give or
// take an ending ("cut" finds "cuts", "burn" finds "burned").
export const found = (text: string, word: string): boolean => {
  if (word.length > 4) return text.includes(word);
  let at = text.indexOf(word);
  while (at !== -1) {
    const before = at === 0 || !/[a-z0-9]/.test(text[at - 1]);
    const rest = text.slice(at + word.length, at + word.length + 4);
    if (before && /^(s|es|ed|ing)?([^a-z0-9]|$)/.test(rest)) return true;
    at = text.indexOf(word, at + 1);
  }
  return false;
};

/** How well one typed word matches one guide (0 = not at all). */
export function wordScore(word: string, title: string, rest: string): number {
  if (title.startsWith(word) && found(title, word)) return 12;
  if (found(title, word)) return 8;
  if (found(rest, word)) return 3;
  let best = 0;
  // "burned" and "burning" should still find "Burn".
  const stem = word.length > 5 ? word.replace(/(ed|ing)$/, '') : word;
  if (stem !== word && stem.length > 2) {
    // found(), not includes(): "hurting" -> "hurt" must not match "yoghurt".
    if (found(title, stem)) best = 6;
    else if (found(rest, stem)) best = 2;
  }
  for (const alt of SYNONYMS[word] ?? []) {
    if (found(title, alt)) best = Math.max(best, 5);
    else if (found(rest, alt)) best = Math.max(best, 2);
  }
  return best;
}

// Words that only say "something is wrong" ("my leg is HURTING"). The symptom
// reader (symptoms.ts) acts on them, so they shouldn't also be matched letter by letter.
const VAGUE = new Set(
  'hurt hurts hurting pain pains painful ache aches aching achy sore injured killing feel feeling feels really badly lot'.split(
    ' ',
  ),
);
// Where guides about the body live.
const HEALTH_TOPIC = 'first-aid';

export function search(query: string, limit = 60): SearchResults {
  // "My leg is hurting" is a person asking for first aid, not three words to look up.
  const sym = symptomsOf(query);
  let words = wordsOf(query);
  if (sym) {
    const plain = words.filter((w) => !VAGUE.has(w));
    words = plain.length ? plain : words;
  }
  // Never "nothing found" for someone who may be thinking of ending their life.
  const care = needsCare(query);
  if (words.length === 0 || care)
    return {
      help: [care && findQuickHelp('morale')].filter((h): h is QuickHelp => !!h),
      hazards: [],
      guides: [],
      total: 0,
      more: care ? undefined : broadQuestion(query),
    };
  ensureIndex();

  const inTitle = (h: QuickHelp) => (words.every((w) => found(h.title.toLowerCase(), w)) ? 1 : 0);
  const help = QUICK_HELP.filter((h) => {
    const hay = helpText(h).toLowerCase();
    return words.every((w) => wordScore(w, hay, '') > 0);
  })
    // Cards named for what was typed come first ("water" shows the water cards before Burns).
    .sort((a, b) => inTitle(b) - inTitle(a));
  if (sym) {
    // The cards that fit the symptom lead, in the order the symptom reader chose.
    const lead = sym.cards.map(findQuickHelp).filter((h): h is QuickHelp => !!h);
    // Other cards only matched a stray word ("back" in "my back is sore"), so they'd mislead.
    if (lead.length) help.splice(0, help.length, ...lead);
    else help.splice(0, help.length, ...help.filter((h) => inTitle(h)));
  }

  // Everyday phrases ("too hot no ac") have a known card. A longer sentence rarely has every
  // word on one card, so then it's matched the way Ask does.
  if (!sym?.cards.length) {
    const everyday = everydayCards(query).map(findQuickHelp);
    if (everyday.length)
      help.splice(0, help.length, ...everyday.filter((h): h is QuickHelp => !!h));
    else if (!help.length)
      for (const a of cardsFor(query, wordsOf(query), new Set()).fits.slice(0, 3)) {
        const h = a.key.startsWith('help-') ? findQuickHelp(a.key.slice(5)) : undefined;
        if (h) help.push(h);
      }
  }

  const hazards = (sym ? [] : HAZARDS).filter((h) => {
    const hay = `${h.title} ${h.blurb} ${h.search}`.toLowerCase();
    return words.every((w) => wordScore(w, hay, '') > 0);
  });

  // First try guides that match every word. If there are none, fall back to
  // guides that match at least one, so a search never comes back empty-handed
  // just because of one unusual word.
  const collect = (needAll: boolean) => {
    const out: GuideHit[] = [];
    for (const entry of index) {
      let score = 0;
      let matched = 0;
      for (const w of words) {
        const ws = wordScore(w, entry.title, entry.rest);
        if (ws > 0) matched++;
        score += ws;
      }
      if (matched === 0 || (needAll && matched < words.length)) continue;
      // Small boosts: short, to-the-point titles and plain-language versions first;
      // guides from smaller packs before deep-cut ones.
      if (entry.title.length < 30) score += 1;
      if (entry.title.includes('simple words')) score += 1;
      // Real how-to manuals (Army, Peace Corps, USDA...) beat an encyclopedia page on the same thing.
      if (entry.manual) score += 3;
      score += (2 - PACK_ORDER.indexOf(entry.item.tier)) * 0.5 + matched * 4;
      out.push({ item: entry.item, score });
    }
    return out;
  };
  // Someone hurt or sick: health guides only, the ones that fit the symptom first.
  const collectHealth = (s: NonNullable<typeof sym>) => {
    const out: GuideHit[] = [];
    for (const entry of index) {
      const name = entry.title.replace(' (in simple words)', '');
      let fit = 0;
      s.terms.forEach((term, rank) => {
        const worth = name === term ? 100 : name.startsWith(term) ? 80 : found(name, term) ? 60 : 0;
        if (worth) fit = Math.max(fit, worth - Math.min(rank, 12) * 3);
      });
      const health = entry.item.topic === HEALTH_TOPIC;
      // Outside the health shelf, only a guide named for the symptom belongs here.
      if (!health && fit < 80) continue;
      let score = fit;
      let matched = 0;
      for (const w of words) {
        const ws = wordScore(w, entry.title, entry.rest);
        if (ws > 0) matched++;
        score += ws;
      }
      // A guide about the very body part that hurts ("Ankle fracture" for a sore ankle).
      for (const part of s.parts) if (found(name, part)) score += fit ? 30 : 12;
      if (fit === 0 && (matched === 0 || score < 8)) continue;
      if (entry.title.length < 30) score += 1;
      if (entry.manual) score += 3;
      score += (2 - PACK_ORDER.indexOf(entry.item.tier)) * 0.5;
      out.push({ item: entry.item, score });
    }
    return out;
  };
  let hits = sym ? collectHealth(sym) : collect(true);
  if (hits.length === 0 && sym) hits = collect(true);
  if (hits.length === 0 && words.length > 1) hits = collect(false);
  // What is already on the phone comes first: that is what can help right now.
  const have = new Map(hits.map((h) => [h.item.id, isDownloaded(h.item) ? 1 : 0]));
  hits.sort(
    (a, b) =>
      have.get(b.item.id)! - have.get(a.item.id)! ||
      b.score - a.score ||
      a.item.title.localeCompare(b.item.title),
  );
  // A guide and its "in simple words" version share one row, in the better of their two places.
  const merged: GuideHit[] = [];
  const seen = new Map<string, GuideHit>();
  for (const hit of hits) {
    const key = `${have.get(hit.item.id)}/${slugOf(hit.item)}`;
    const first = hit.item.type === 'article' ? seen.get(key) : undefined;
    if (!first) {
      const row = { ...hit };
      merged.push(row);
      if (hit.item.type === 'article') seen.set(key, row);
    } else if (isEasy(hit.item)) first.easy = hit.item;
    else if (isEasy(first.item)) {
      first.easy = first.item;
      first.item = hit.item;
    }
  }
  const shown = merged.slice(0, limit);
  // The short version may not match the words typed ("Heat stroke" is "Hyperthermia"
  // in simple words), so look it up as well.
  for (const row of shown) {
    if (row.easy || isEasy(row.item) || row.item.type !== 'article') continue;
    const easy = easyBySlug.get(slugOf(row.item));
    if (easy && isDownloaded(easy) && !(typeof easy.words === 'number' && easy.words < 250))
      row.easy = easy;
  }
  return {
    help,
    hazards,
    guides: shown,
    total: merged.length,
    more: broadQuestion(query) ?? sym?.more,
  };
}

// ---------- Recent searches ----------

const RECENT = new File(Paths.document, 'recent-searches.json');
let recent: string[] | null = null;

export function recentSearches(): string[] {
  if (recent === null) {
    recent = [];
    try {
      if (RECENT.exists) recent = JSON.parse(RECENT.textSync());
    } catch {
      // start fresh
    }
  }
  return recent ?? [];
}

export function rememberSearch(query: string) {
  const q = query.trim();
  if (q.length < 2) return;
  recent = [q, ...recentSearches().filter((r) => r.toLowerCase() !== q.toLowerCase())].slice(0, 6);
  try {
    RECENT.writeSync(JSON.stringify(recent));
  } catch {
    // not worth interrupting anyone over
  }
}

export const SUGGESTED = [
  'clean water',
  'bleeding',
  'fire',
  'food storage',
  'power outage',
  'knots',
  'radio',
  'shelter',
];
