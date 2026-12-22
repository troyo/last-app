// The next things to get, from the list that fits how long they're prepping for. A row opens
// a sheet with why it matters and one button, so ticking one off never needs the whole list.
import { router } from 'expo-router';
import { useState } from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { Button, ColorIcon, Text } from './ui';
import { guidePicture, Picture, Sheet } from './blocks';
import { say } from './Floats';
import { Checklist, isDone, Item, itemKey, toggle } from '../lib/checklists';
import { ITEM_ART } from '../lib/art';
import { areasOf, currentStep } from '../lib/plan';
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
  co: 'co-poison',
  wrench: 'gas-smell',
  'eq-gas': 'gas-smell',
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
// Lines that are something to do or know, not a thing to own: their button says "Done".
const TO_DO = new Set([
  'fuel',
  'neighbors',
  'training',
  'community',
  'hu-plan',
  'hu-tub',
  'to-spot',
  'eq-strap',
  'eq-shoes',
  'eq-outside',
  'wf-bag',
  'wf-routes',
  'wf-clear',
  'fl-high',
  'fl-up',
  'wi-drip',
  'ap-stairs',
  'ap-water',
  'ap-where',
  'ap-store',
]);
const doneLabel = (id: string, done: boolean) =>
  TO_DO.has(id) ? (done ? 'Not done yet' : 'Done') : done ? 'I don’t have it' : 'I have it';
export const howFor = (id: string): string | undefined => HOW[id];
// Lines whose picture is not the first one of their guide: [guide, step]. The picture has to show
// the thing on the line. A first aid kit is a first aid kit, not hands being washed.
const SHOWN: Record<string, [guide: string, step: number]> = {
  bleach: ['water', 2],
  'fl-bleach': ['water', 2],
  shock: ['water', 2],
  boil: ['water', 1],
  source: ['find-water', 3],
  rain: ['find-water', 1],
  firstaid: ['camp-pack', 4],
  kit: ['camp-pack', 4],
  bigkit: ['camp-pack', 4],
  otc: ['camp-pack', 4],
  lighter: ['camp-pack', 5],
  fire: ['camp-pack', 5],
  map: ['camp-pack', 0],
  radio: ['radio-listen', 4],
  shortwave: ['radio-listen', 3],
  clothes: ['camp-pack', 3],
  boots: ['camp-pack', 3],
  'wi-layers': ['camp-pack', 3],
  'he-hats': ['camp-pack', 2],
  'eq-tent': ['camp-pack', 9],
  'hu-mold': ['mold', 4],
  woodstove: ['firewood', 7],
  'wi-wood': ['firewood', 4],
  axe: ['firewood', 3],
  'he-shade': ['cool', 5],
};
/** The picture that shows what a line is about, if there is one. */
const pictureFor = (id: string) => {
  const [guide, step] = SHOWN[id] ?? [HOW[id]];
  return guide ? guidePicture(guide, step) : undefined;
};
/** The same, or the packed bag, for rows that need a picture. */
export const needPicture = (id: string) => pictureFor(id) ?? guidePicture('camp-pack');

/** What a line looks like: the thing itself, or a picture from its guide. */
export function ItemPicture(props: { id: string; style?: StyleProp<ViewStyle>; size: number }) {
  const art = ITEM_ART[props.id];
  if (!art) return <Picture source={needPicture(props.id)} style={props.style} />;
  return (
    <Picture style={props.style}>
      <View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }]}>
        <ColorIcon name={art} size={props.size} />
      </View>
    </Picture>
  );
}

/** The first `n` lines they don't have yet. */
export function nextNeeds(n: number, list: Checklist = currentStep()): Need[] {
  const out: Need[] = [];
  for (const a of areasOf(list))
    for (const item of a.items)
      if (out.length < n && !isDone(itemKey(list.id, item.id))) out.push({ list, item });
  return out;
}

// Lines too long for a row even with the examples taken off. The panel shows the full line.
const SHORT: Record<string, string> = {
  bleach: 'Plain bleach and a dropper',
  papers: 'Copies of ID and insurance papers',
  otc: 'Pain, stomach and allergy medicine',
  basics: 'Peanut butter, oil, salt and sugar',
  bedding: 'Sleeping bags or warm blankets',
  ors: 'Oral rehydration salts',
  neighbors: 'A plan to check on neighbors',
  numbers: 'A list of phone numbers on paper',
};
/** A line short enough for a row: "42 gallons of stored water", without who it's for or examples. */
export const needTitle = (item: Item) =>
  SHORT[item.id] ??
  item.text
    .replace(/ for your .*(people|person)$/, '')
    .replace(/ \(.*\)/, '')
    .replace(/: .*/, '');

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
          {(ITEM_ART[need.item.id] || pictureFor(need.item.id)) && (
            <ItemPicture
              id={need.item.id}
              size={170}
              style={{ borderRadius: 20, aspectRatio: undefined, height: 210 }}
            />
          )}
          <Text
            style={{
              color: t.text,
              fontSize: 25,
              fontWeight: '800',
              lineHeight: 31,
            }}
          >
            {need.item.text}
          </Text>
          {!!need.item.why && (
            <Text style={{ color: t.text, fontSize: 18, lineHeight: 26 }}>{need.item.why}</Text>
          )}
          <Button
            label={doneLabel(need.item.id, isDone(itemKey(need.list.id, need.item.id)))}
            style={{ marginTop: 6 }}
            onPress={() => {
              setOpen(false);
              const key = itemKey(need.list.id, need.item.id);
              if (isDone(key)) {
                toggle(key);
                redraw();
              } else tickNeed(need, redraw);
            }}
          />
          {how && (
            <Button
              label="See the guide"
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
