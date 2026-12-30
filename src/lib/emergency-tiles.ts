// What the Emergency page shows, and in what order: what could kill someone in the next few
// minutes first, then what is going wrong around them, then everything else. Only guides
// that are free belong here; nobody should meet an offer in an emergency.
import type { IconName } from '../components/ui';

export type EmergencyTile = { id: string; title: string; icon?: IconName };

export const URGENT: EmergencyTile[] = [
  { id: 'cpr', title: 'Not breathing' },
  { id: 'bleeding', title: 'Bleeding badly' },
  { id: 'choking', title: 'Choking' },
];

export const HURT: EmergencyTile[] = [
  { id: 'heart-attack', title: 'Chest pain' },
  { id: 'burn', title: 'Burn' },
  { id: 'broken-bone', title: 'Broken bone' },
  { id: 'wound', title: 'Cut or scrape' },
  { id: 'allergy', title: 'Bad allergy' },
  { id: 'seizure', title: 'Seizure' },
  { id: 'stroke', title: 'Stroke' },
  { id: 'asthma', title: 'Asthma attack' },
  { id: 'head-injury', title: 'Hit on the head' },
  { id: 'poison', title: 'Poison' },
  { id: 'low-sugar', title: 'Low sugar' },
  { id: 'eye-injury', title: 'Eye injury' },
  { id: 'co-poison', title: 'Fumes, CO alarm' },
  { id: 'drowning', title: 'Drowning' },
  { id: 'heat', title: 'Overheating' },
  { id: 'cold', title: 'Freezing cold' },
  { id: 'snake-bite', title: 'Snake bite' },
  { id: 'dehydration', title: 'Throwing up, diarrhea' },
  { id: 'tooth', title: 'Toothache' },
  { id: 'sick', title: 'Fever or bad cough' },
];

/** Disasters with a step card of their own; the rest come from lib/hazards. */
export const DISASTER_CARDS: EmergencyTile[] = [
  { id: 'house-fire', title: 'Fire or smoke' },
  { id: 'car-water', title: 'Car in water' },
  { id: 'cyberattack', title: 'Cyberattack' },
  { id: 'no-phones', title: 'Phones are down' },
  { id: 'gas-smell', title: 'Smell gas' },
  { id: 'tree-line', title: 'Power line down' },
  { id: 'nuclear', title: 'Nuclear blast' },
  { id: 'fallout-clean', title: 'Fallout on you' },
  { id: 'unrest', title: 'Riots nearby' },
  { id: 'tear-gas', title: 'Tear gas' },
  { id: 'pandemic', title: 'Disease spreading' },
];

export const FAMILY: EmergencyTile[] = [
  { id: 'birth', title: 'A baby is coming' },
  { id: 'baby-care', title: 'Keep a baby safe with no power' },
  { id: 'baby-feed', title: 'Feed a baby with no power' },
  { id: 'elders', title: 'Care for someone old or very weak' },
  { id: 'pets', title: 'Keep pets safe' },
];

export const ALONE: EmergencyTile[] = [
  { id: 'water', title: 'Make water safe to drink' },
  { id: 'shelter', title: 'Build a shelter' },
  { id: 'fire', title: 'Start a fire' },
  { id: 'ration', title: 'Make your food last' },
];
