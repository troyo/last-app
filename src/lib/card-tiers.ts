// Which plan opens each built-in card that is counted in the guide totals.
//
// Troy's split (2026-12-11): safety cards and the most-wanted fixes are free, everyday
// fixes are in Medium, long-haul setups are in Large. Medium and Large need Unlimited.
// A card that isn't listed here is free, like every other built-in card.
//
// Every card listed here is counted in guideCount(), so a new card shows up in every
// number the app and the website show. List new cards here.
import { itemsForPack, PackId } from './catalog';
import { canOpen } from './purchases';
import { findQuickHelp } from './quick-help';

export type CardSection = 'vehicle' | 'electric' | 'crisis' | 'family' | 'cleanup' | 'camp' | 'health';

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
  // Big emergencies, babies and pets, storm cleanup (2026-12-14). Same rule: anything that
  // keeps someone alive right now is free; the clean-up jobs and pet first aid are in Medium.
  drowning: { tier: 'small', section: 'crisis' },
  nuclear: { tier: 'small', section: 'crisis' },
  'fallout-clean': { tier: 'small', section: 'crisis' },
  pandemic: { tier: 'small', section: 'crisis' },
  unrest: { tier: 'small', section: 'crisis' },
  'tear-gas': { tier: 'small', section: 'crisis' },
  'baby-feed': { tier: 'small', section: 'family' },
  'baby-care': { tier: 'small', section: 'family' },
  pets: { tier: 'small', section: 'family' },
  'pet-hurt': { tier: 'medium', section: 'family' },
  chainsaw: { tier: 'medium', section: 'cleanup' },
  'roof-tarp': { tier: 'medium', section: 'cleanup' },
  mold: { tier: 'medium', section: 'cleanup' },
  // Camping with no signal (2026-12-14, split suggested for Troy's OK). Same rule: what keeps you
  // safe or gets you found is free; comfort and care are Medium; living outside for weeks is Large.
  'camp-start': { tier: 'small', section: 'camp' },
  'camp-plan': { tier: 'small', section: 'camp' },
  'camp-pack': { tier: 'small', section: 'camp' },
  'camp-site': { tier: 'small', section: 'camp' },
  'camp-animals': { tier: 'small', section: 'camp' },
  'camp-lightning': { tier: 'small', section: 'camp' },
  'camp-stream': { tier: 'small', section: 'camp' },
  'camp-food': { tier: 'medium', section: 'camp' },
  'camp-sleep': { tier: 'medium', section: 'camp' },
  'camp-ticks': { tier: 'medium', section: 'camp' },
  'camp-feet': { tier: 'medium', section: 'camp' },
  'camp-toilet': { tier: 'medium', section: 'camp' },
  'camp-long': { tier: 'large', section: 'camp' },
  // The gaps the December 2026 audit found. All free: every one is about staying alive.
  'head-injury': { tier: 'small', section: 'health' },
  'heart-attack': { tier: 'small', section: 'health' },
  stroke: { tier: 'small', section: 'health' },
  poison: { tier: 'small', section: 'health' },
  'eye-injury': { tier: 'small', section: 'health' },
  asthma: { tier: 'small', section: 'health' },
  'low-sugar': { tier: 'small', section: 'health' },
  'co-poison': { tier: 'small', section: 'health' },
  insulin: { tier: 'small', section: 'health' },
  'house-fire': { tier: 'small', section: 'crisis' },
  'car-water': { tier: 'small', section: 'crisis' },
  cyberattack: { tier: 'small', section: 'crisis' },
  'cyber-ready': { tier: 'small', section: 'crisis' },
  'no-phones': { tier: 'small', section: 'crisis' },
  'no-cards': { tier: 'small', section: 'crisis' },
  'money-gone': { tier: 'small', section: 'crisis' },
  'lock-accounts': { tier: 'small', section: 'crisis' },
  'paper-backup': { tier: 'small', section: 'crisis' },
  'gas-smell': { tier: 'small', section: 'cleanup' },
  'tree-line': { tier: 'small', section: 'cleanup' },
  'well-flood': { tier: 'small', section: 'cleanup' },
};

/** The cards in one section, in the order above. */
export const cardsIn = (section: CardSection): string[] =>
  Object.keys(TIERS).filter((id) => TIERS[id].section === section);

const RANK: Record<PackId, number> = { small: 0, medium: 1, large: 2 };

/** The smallest size that includes this built-in card. */
export const cardTier = (id: string): PackId => TIERS[id]?.tier ?? 'small';

/** True when this card needs Unlimited and this person can't open it. Call useTier() in the
 *  component so it redraws after a purchase. */
export const cardLocked = (id: string): boolean => !canOpen(cardTier(id));

/** How many counted built-in cards a size includes, per section (bigger sizes include
 *  smaller ones). Only counts cards that are really in the app. */
export function cardCounts(pack: PackId): Record<CardSection, number> {
  const out: Record<CardSection, number> = { vehicle: 0, electric: 0, crisis: 0, family: 0, cleanup: 0, camp: 0, health: 0 };
  for (const [id, c] of Object.entries(TIERS)) {
    if (RANK[c.tier] <= RANK[pack] && findQuickHelp(id)) out[c.section] += 1;
  }
  return out;
}

export const CARD_SECTION_LOOK: Record<
  CardSection,
  { title: string; icon: string; hue: 'blue' | 'sun' | 'coral' | 'brown' | 'teal' | 'green' | 'red' }
> = {
  vehicle: { title: 'Cars & fuel', icon: 'car', hue: 'blue' },
  electric: { title: 'Power & radio', icon: 'lightning-bolt', hue: 'sun' },
  crisis: { title: 'Disasters & cyberattacks', icon: 'radioactive', hue: 'coral' },
  family: { title: 'Babies & pets', icon: 'paw', hue: 'brown' },
  cleanup: { title: 'Storm cleanup', icon: 'home-roof', hue: 'teal' },
  health: { title: 'Heart attack, stroke & poison', icon: 'medical-bag', hue: 'red' },
  camp: { title: 'Camping with no signal', icon: 'tent', hue: 'green' },
};

/** How many of those cards a size includes, all sections together. */
export const cardTotal = (pack: PackId): number =>
  Object.values(cardCounts(pack)).reduce((a, b) => a + b, 0);

/**
 * The guide count to show for a size: the library guides in it plus the counted built-in cards
 * it opens. Always worked out from what is really in the app, so it stays right as guides
 * are added. Use this anywhere a number of guides is shown.
 */
export const guideCount = (pack: PackId): number => itemsForPack(pack).length + cardTotal(pack);
