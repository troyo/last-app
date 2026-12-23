// Groups of built-in guides that aren't one library topic: disasters, cars, and babies and
// pets. Built from the same list the guide counts use, so a new card lands here by itself.
import { cardsIn, CardSection } from './card-tiers';
import { findQuickHelp, QuickHelp } from './quick-help';

export type Collection = {
  id: string;
  title: string;
  sections: CardSection[];
  /** Cards that belong here but sit in no section. */
  also?: string[];
  /** Shows the disaster pages first. */
  hazards?: boolean;
};

export const COLLECTIONS: Collection[] = [
  {
    id: 'disasters',
    title: 'Disasters',
    sections: ['crisis', 'cleanup'],
    hazards: true,
  },
  { id: 'cars', title: 'Cars and bikes', sections: ['vehicle'], also: ['car-water'] },
  { id: 'family', title: 'Babies and pets', sections: ['family'], also: ['birth', 'elders'] },
];

export const findCollection = (id: string) => COLLECTIONS.find((c) => c.id === id);

export function cardsOf(c: Collection): QuickHelp[] {
  const ids = [...c.sections.flatMap(cardsIn), ...(c.also ?? [])];
  // Drowning is first aid, and lives there.
  return ids
    .filter((id) => id !== 'drowning')
    .map(findQuickHelp)
    .filter((h): h is QuickHelp => !!h);
}
