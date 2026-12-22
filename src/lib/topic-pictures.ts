// The picture on each topic's tile: a guide and the step of it that says the topic best.
// Check any change by eye next to the topic's name. A house is not a "disaster".
import { SHOW_ME } from './show-me';

const PICK: Record<string, [string, number]> = {
  'first-aid': ['bleeding', 0],
  water: ['water', 1],
  food: ['ration', 0],
  shelter: ['fire', 0],
  power: ['radio-listen', 1],
  cars: ['car-no-start', 2],
  family: ['pets', 0],
  prep: ['signal', 1],
  grow: ['garden', 2],
  diy: ['mend', 0],
  security: ['meeting', 0],
  // Learn step by step
  'path-water': ['store-water', 1],
  'path-fire': ['cook', 0],
  'path-food': ['keep-food', 0],
  'path-shelter': ['shelter', 0],
  'path-medicine': ['cpr', 1],
  'path-make': ['rope', 0],
  'path-community': ['meeting', 0],
};
const OWN: Record<string, number> = {
  disasters: require('../../assets/show/ai/topic-disasters.webp'),
  sanitation: require('../../assets/show/ai/topic-wash.webp'),
};

export function topicPicture(id: string): number | undefined {
  if (OWN[id]) return OWN[id];
  const pick = PICK[id];
  const pics = pick && SHOW_ME[pick[0]]?.[pick[1]]?.pics;
  return pics?.[pics.length - 1];
}

// The order of the boxes under Browse: what people need most first. Short names, so each one
// fits its box. A library topic that isn't listed here still shows, at the end.
export const BROWSE: { id: string; title: string; href?: string }[] = [
  { id: 'first-aid', title: 'First aid' },
  { id: 'water', title: 'Water' },
  { id: 'food', title: 'Food' },
  { id: 'shelter', title: 'Fire and shelter' },
  { id: 'power', title: 'Power and radio' },
  { id: 'disasters', title: 'Disasters', href: '/cards/disasters' },
  { id: 'cars', title: 'Cars and bikes', href: '/cards/cars' },
  { id: 'family', title: 'Babies and pets', href: '/cards/family' },
  { id: 'sanitation', title: 'Staying clean' },
  { id: 'prep', title: 'Camping and finding your way' },
  { id: 'grow', title: 'Growing food' },
  { id: 'diy', title: 'Make and mend' },
  { id: 'security', title: 'Living as a group' },
  { id: 'manuals', title: 'Field manuals' },
  { id: 'books', title: 'Handbooks' },
];
/** What a topic is called everywhere in the app. */
export const topicName = (id: string) => BROWSE.find((b) => b.id === id)?.title;
