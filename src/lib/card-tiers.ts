// Which plan opens each built-in car and electronics card.
//
// Troy's split (2026-12-11): safety cards and the most-wanted fixes are free, everyday
// fixes are in Medium, long-haul setups are in Large. Medium and Large need Unlimited.
// A card that isn't listed here is free, like every other built-in card.
import { itemsForPack, PackId } from './catalog';
import { canOpen } from './purchases';
import { findQuickHelp } from './quick-help';

export type CardSection = 'vehicle' | 'electric';

const TIERS: Record<string, { tier: PackId; section: CardSection }> = {
  // Free: could hurt you, or the thing people look for first.
  'elec-safe': { tier: 'small', section: 'electric' },
  generator: { tier: 'small', section: 'electric' },
  lithium: { tier: 'small', section: 'electric' },
  'car-charge': { tier: 'small', section: 'electric' },
  'radio-listen': { tier: 'small', section: 'electric' },
  'car-no-start': { tier: 'small', section: 'vehicle' },
  'jump-start': { tier: 'small', section: 'vehicle' },
  // Medium: everyday fixes.
  'flat-tire': { tier: 'medium', section: 'vehicle' },
  overheat: { tier: 'medium', section: 'vehicle' },
  'car-stuck': { tier: 'medium', section: 'vehicle' },
  'car-check': { tier: 'medium', section: 'vehicle' },
  'car-battery': { tier: 'medium', section: 'vehicle' },
  'bike-flat': { tier: 'medium', section: 'vehicle' },
  flashlight: { tier: 'medium', section: 'electric' },
  'battery-test': { tier: 'medium', section: 'electric' },
  'solar-phone': { tier: 'medium', section: 'electric' },
  walkie: { tier: 'medium', section: 'electric' },
  // Large: set-ups for the long haul.
  fuel: { tier: 'large', section: 'vehicle' },
  siphon: { tier: 'large', section: 'vehicle' },
  'car-layup': { tier: 'large', section: 'vehicle' },
  'bike-care': { tier: 'large', section: 'vehicle' },
  'solar-12v': { tier: 'large', section: 'electric' },
  inverter: { tier: 'large', section: 'electric' },
  'wire-join': { tier: 'large', section: 'electric' },
};

const RANK: Record<PackId, number> = { small: 0, medium: 1, large: 2 };

/** The smallest size that includes this built-in card. */
export const cardTier = (id: string): PackId => TIERS[id]?.tier ?? 'small';

/** True when this card needs Unlimited and this person can't open it. Call useTier() in the
 *  component so it redraws after a purchase. */
export const cardLocked = (id: string): boolean => !canOpen(cardTier(id));

/** How many car and electronics cards a size includes (bigger sizes include smaller ones).
 *  Only counts cards that are really in the app. */
export function cardCounts(pack: PackId): Record<CardSection, number> {
  const out = { vehicle: 0, electric: 0 };
  for (const [id, c] of Object.entries(TIERS)) {
    if (RANK[c.tier] <= RANK[pack] && findQuickHelp(id)) out[c.section] += 1;
  }
  return out;
}

export const CARD_SECTION_LOOK: Record<
  CardSection,
  { title: string; icon: string; hue: 'blue' | 'sun' }
> = {
  vehicle: { title: 'Cars & fuel', icon: 'car', hue: 'blue' },
  electric: { title: 'Power & radio', icon: 'lightning-bolt', hue: 'sun' },
};

/** How many of those cards a size includes, both sections together. */
export const cardTotal = (pack: PackId): number => {
  const c = cardCounts(pack);
  return c.vehicle + c.electric;
};

/**
 * The guide count to show for a size: the library guides in it plus the car and power cards
 * it opens. Always worked out from what is really in the app, so it stays right as guides
 * are added. Use this anywhere a number of guides is shown.
 */
export const guideCount = (pack: PackId): number => itemsForPack(pack).length + cardTotal(pack);
