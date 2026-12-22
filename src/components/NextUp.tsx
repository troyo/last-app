// The next things to get, from the list that fits how long they're prepping for. A row opens
// a sheet with why it matters and one button, so ticking one off never needs the whole list.
import { router } from 'expo-router';
import { useState } from 'react';
import { Button, Text } from './ui';
import { guidePicture, Picture, Sheet } from './blocks';
import { say } from './Floats';
import { Checklist, goalChecklist, isDone, Item, itemKey, toggle } from '../lib/checklists';
import { useTheme } from '../lib/theme';

export type Need = { list: Checklist; item: Item };

// The guide that shows how, for the lines that have one.
const HOW: Record<string, string> = {
  water: 'store-water',
  bleach: 'water',
  filter: 'water',
  buckets: 'find-water',
  'hu-tarp': 'roof-tarp',
  staples: 'ration',
  cans: 'ration',
  basics: 'ration',
  food: 'ration',
  stove: 'cook',
  pots: 'cook',
  light: 'light',
  lanterns: 'light',
  radio: 'radio-listen',
  bedding: 'warm',
  ors: 'dehydration',
  toilet: 'toilet',
  'he-shade2': 'cool',
  water30: 'store-water',
  barrels: 'store-water',
  source: 'find-water',
  rain: 'find-water',
  gravity: 'water',
  shock: 'water',
  boil: 'water',
  grains: 'ration',
  beans: 'ration',
  list: 'ration',
  fuel3: 'cook',
  lamps: 'light',
  powerbank: 'phone',
  whistle: 'signal',
  map: 'find-way',
  pets: 'pets',
  firstaid: 'wound',
  kit: 'wound',
  bigkit: 'wound',
  soap: 'germs',
  dental: 'tooth',
  blanket: 'warm',
  lighter: 'fire',
  fire: 'fire',
  co: 'generator',
  personal: 'baby-feed',
  games: 'morale',
  neighbors: 'watch',
  community: 'meeting',
  seeds: 'garden',
  garden: 'garden',
  drying: 'keep-food',
  hunting: 'trap',
  animals: 'chickens',
  woodstove: 'firewood',
  axe: 'mend',
  sewing: 'mend',
  solar: 'solar-phone',
  'stored-fuel': 'fuel',
  compost: 'latrine',
  shortwave: 'radio-listen',
  twoway: 'walkie',
  'hu-tub': 'store-water',
  'hu-mold': 'mold',
  'hu-gas': 'fuel',
  'fl-bleach': 'water',
  'wi-layers': 'warm',
  'wi-car': 'car-stuck',
  'wi-wood': 'firewood',
  'wi-cellar': 'keep-food',
  'wi-room': 'warm',
  'wi-bags': 'warm',
  'he-fan': 'cool',
  'he-salts': 'dehydration',
  'he-shade': 'cool',
  'he-cooler': 'food-cold',
};
export const howFor = (id: string): string | undefined => HOW[id];
/** A picture for a line, or the packed bag when it has no guide of its own. */
export const needPicture = (id: string) => guidePicture(HOW[id] ?? 'camp-pack', STEP[id]);
// Where another step of that guide shows the thing itself: the bleach, not the cloth filter.
const STEP: Record<string, number> = { bleach: 2, 'fl-bleach': 2, boil: 1 };

/** The first `n` lines they don't have yet. */
export function nextNeeds(n: number, list: Checklist = goalChecklist()): Need[] {
  const out: Need[] = [];
  for (const g of list.groups)
    for (const item of g.items)
      if (out.length < n && !isDone(itemKey(list.id, item.id))) out.push({ list, item });
  return out;
}

/** "42 gallons of stored water", without "for your 3 people": it is their list already. */
export const needTitle = (item: Item) => item.text.replace(/ for your .*(people|person)$/, '');

/** Ticks a line, and says so with a way to take it back. */
export function tickNeed(need: Need, redraw: () => void) {
  const key = itemKey(need.list.id, need.item.id);
  toggle(key);
  redraw();
  say('Got it. One more thing ready.', () => {
    toggle(key);
    redraw();
  });
}

export function useNeedSheet(redraw: () => void) {
  const t = useTheme();
  const [need, setNeed] = useState<Need | null>(null);
  const [open, setOpen] = useState(false);
  const how = need ? HOW[need.item.id] : undefined;
  const sheet = (
    <Sheet open={open} onClose={() => setOpen(false)}>
      {need && (
        <>
          <Picture source={needPicture(need.item.id)} style={{ borderRadius: 20 }} />
          <Text style={{ color: t.text, fontSize: 25, fontWeight: '800', lineHeight: 31 }}>
            {need.item.text}
          </Text>
          {!!need.item.why && (
            <Text style={{ color: t.text, fontSize: 18, lineHeight: 26 }}>{need.item.why}</Text>
          )}
          <Button
            label="I have it"
            style={{ marginTop: 6 }}
            onPress={() => {
              setOpen(false);
              tickNeed(need, redraw);
            }}
          />
          {how && (
            <Button
              label="Show me how"
              kind="quiet"
              onPress={() => {
                setOpen(false);
                router.push(`/help/${how}`);
              }}
            />
          )}
        </>
      )}
    </Sheet>
  );
  const show = (n: Need) => {
    setNeed(n);
    setOpen(true);
  };
  return { sheet, show };
}
