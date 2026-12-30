// "Read next": what to open after a card. Nobody should finish one card and
// be left wondering what comes after it.
//
// Each card names the cards that naturally follow it, plus a few plain words
// used to find matching guides among the ones saved on this phone.
//
// Every card needs a line here. Someone in an emergency gets free cards first: a card that
// is part of Unlimited goes last on those.

import { Item } from './catalog';
import { isDownloaded } from './library';
import { findQuickHelp, QUICK_HELP, QuickHelp } from './quick-help';
import { search } from './search';

type Next = { cards: string[]; find: string };

const NEXT: Record<string, Next> = {
  'head-injury': { cards: ['bleeding', 'seizure', 'cpr'], find: 'concussion head injury' },
  'heart-attack': { cards: ['cpr', 'stroke', 'co-poison'], find: 'heart attack chest pain' },
  stroke: { cards: ['low-sugar', 'cpr', 'elders'], find: 'stroke' },
  poison: { cards: ['cpr', 'eye-injury', 'co-poison'], find: 'poisoning' },
  'eye-injury': { cards: ['wound', 'poison', 'head-injury'], find: 'eye injury' },
  asthma: { cards: ['allergy', 'cpr', 'co-poison'], find: 'asthma' },
  'low-sugar': { cards: ['insulin', 'seizure', 'stroke'], find: 'hypoglycemia diabetes' },
  'co-poison': { cards: ['generator', 'cpr', 'warm'], find: 'carbon monoxide' },
  insulin: { cards: ['low-sugar', 'food-cold', 'power'], find: 'insulin diabetes' },
  'house-fire': { cards: ['burn', 'co-poison', 'asthma', 'gas-smell'], find: 'fire escape smoke' },
  'car-water': { cards: ['drowning', 'cold', 'cpr'], find: 'flood' },
  cyberattack: { cards: ['no-phones', 'no-cards', 'money-gone', 'power', 'cyber-ready'], find: 'emergency preparedness' },
  'cyber-ready': { cards: ['lock-accounts', 'paper-backup', 'store-water', 'cyberattack'], find: 'emergency preparedness' },
  'money-gone': { cards: ['lock-accounts', 'no-cards', 'paper-backup'], find: 'computer security' },
  'lock-accounts': { cards: ['paper-backup', 'cyber-ready', 'money-gone'], find: 'computer security' },
  'paper-backup': { cards: ['cyber-ready', 'lock-accounts', 'store-water'], find: 'emergency preparedness' },
  'no-phones': { cards: ['radio-listen', 'walkie', 'signal', 'phone'], find: 'two way radio' },
  'no-cards': { cards: ['money-gone', 'ration', 'cyberattack', 'store-water'], find: 'barter' },
  'gas-smell': { cards: ['house-fire', 'co-poison', 'cook', 'warm'], find: 'natural gas propane' },
  'tree-line': { cards: ['elec-safe', 'cpr', 'power', 'chainsaw'], find: 'electrical injury' },
  'well-flood': { cards: ['water', 'store-water', 'dehydration', 'mold'], find: 'water well disinfection' },
  'camp-start': { cards: ['camp-plan', 'camp-pack', 'camp-site', 'lost'], find: 'camping backpacking wilderness' },
  'camp-plan': { cards: ['camp-pack', 'camp-start', 'signal'], find: 'hiking trip planning' },
  'camp-pack': { cards: ['camp-site', 'water', 'fire'], find: 'camping equipment backpacking' },
  'camp-site': { cards: ['camp-animals', 'fire', 'shelter'], find: 'campsite tent' },
  'camp-animals': { cards: ['bleeding', 'wound', 'camp-food'], find: 'animal bite' },
  'camp-food': { cards: ['camp-animals', 'cook', 'camp-site'], find: 'food safety' },
  'camp-lightning': { cards: ['cpr', 'camp-site', 'shelter'], find: 'lightning thunderstorm' },
  'camp-stream': { cards: ['cold', 'drowning', 'camp-lightning'], find: 'river ford' },
  'camp-sleep': { cards: ['warm', 'cold', 'shelter'], find: 'sleeping bag hypothermia' },
  'camp-ticks': { cards: ['wound', 'allergy', 'sick'], find: 'tick lyme disease poison ivy' },
  'camp-feet': { cards: ['wound', 'camp-ticks'], find: 'blister' },
  'camp-toilet': { cards: ['latrine', 'soap', 'water'], find: 'sanitation latrine' },
  'camp-long': { cards: ['camp-site', 'firewood', 'latrine'], find: 'wilderness survival camp' },
  bleeding: { cards: ['wound', 'sick', 'cpr'], find: 'bleeding wound first aid' },
  cpr: { cards: ['drowning', 'choking', 'heart-attack', 'bleeding'], find: 'cardiopulmonary resuscitation' },
  choking: { cards: ['cpr', 'allergy', 'seizure'], find: 'choking' },
  burn: { cards: ['wound', 'sick', 'house-fire'], find: 'burn' },
  'broken-bone': { cards: ['warm', 'wound', 'sick'], find: 'splint bone fracture' },
  heat: { cards: ['cool', 'dehydration', 'find-water'], find: 'heat stroke' },
  cold: { cards: ['warm', 'fire', 'shelter'], find: 'hypothermia frostbite' },
  water: { cards: ['find-water', 'store-water', 'dehydration'], find: 'water purification' },
  lost: { cards: ['signal', 'shelter', 'find-water', 'find-way'], find: 'getting lost' },
  power: { cards: ['light', 'food-cold', 'phone', 'no-phones', 'generator'], find: 'power outage' },
  fire: { cards: ['cook', 'warm', 'firewood'], find: 'fire making' },
  shelter: { cards: ['fire', 'warm', 'signal'], find: 'emergency shelter' },
  'find-water': { cards: ['water', 'store-water', 'dehydration'], find: 'rainwater well spring' },
  signal: { cards: ['lost', 'shelter', 'radio-listen', 'no-phones'], find: 'distress signal' },
  warm: { cards: ['cold', 'fire', 'firewood'], find: 'insulation clothing warm' },
  'snake-bite': { cards: ['broken-bone', 'allergy', 'cpr'], find: 'snakebite' },
  seizure: { cards: ['cpr', 'low-sugar', 'head-injury'], find: 'seizure epilepsy' },
  dehydration: { cards: ['water', 'germs', 'sick'], find: 'oral rehydration diarrhea' },
  wound: { cards: ['bleeding', 'soap', 'sick'], find: 'wound infection' },
  allergy: { cards: ['asthma', 'cpr', 'snake-bite'], find: 'anaphylaxis allergy' },
  light: { cards: ['power', 'phone', 'fire'], find: 'candle lamp' },
  cook: { cards: ['fire', 'food-cold', 'keep-food'], find: 'outdoor cooking stove' },
  toilet: { cards: ['latrine', 'soap', 'germs'], find: 'sanitation toilet' },
  'food-cold': { cards: ['insulin', 'cook', 'keep-food'], find: 'food spoilage safety' },
  cool: { cards: ['heat', 'store-water', 'food-cold'], find: 'cooling heat' },
  phone: { cards: ['car-charge', 'no-phones', 'power', 'signal'], find: 'battery' },
  'store-water': { cards: ['water', 'find-water', 'toilet'], find: 'water storage' },
  latrine: { cards: ['soap', 'germs', 'dehydration'], find: 'latrine sanitation' },
  ration: { cards: ['keep-food', 'forage', 'garden'], find: 'food storage nutrition' },
  sick: { cards: ['dehydration', 'germs', 'pandemic', 'remedies'], find: 'fever infection nursing' },
  garden: { cards: ['staples', 'soil', 'save-seed'], find: 'gardening' },
  birth: { cards: ['baby-care', 'baby-feed', 'bleeding'], find: 'childbirth newborn' },
  tooth: { cards: ['sick', 'wound'], find: 'toothache dental' },
  soap: { cards: ['germs', 'latrine', 'wound'], find: 'soap hygiene' },
  'keep-food': { cards: ['meat', 'ration', 'garden'], find: 'food preservation drying' },
  firewood: { cards: ['fire', 'warm', 'charcoal'], find: 'firewood' },
  watch: { cards: ['meeting', 'morale', 'radio-listen'], find: 'neighborhood watch' },
  forage: { cards: ['trap', 'garden', 'keep-food'], find: 'edible wild plants' },
  trap: { cards: ['meat', 'forage', 'cook'], find: 'fishing trapping' },
  chickens: { cards: ['garden', 'goats', 'staples'], find: 'raising chickens' },
  mend: { cards: ['rope', 'cloth', 'firewood'], find: 'sewing sharpening' },
  'find-way': { cards: ['signal', 'lost', 'shelter'], find: 'compass navigation' },
  germs: { cards: ['soap', 'water', 'latrine'], find: 'hygiene hand washing germ' },
  'save-seed': { cards: ['garden', 'grain', 'calendar'], find: 'seed saving' },
  grain: { cards: ['save-seed', 'keep-food', 'mud-brick'], find: 'threshing' },
  goats: { cards: ['chickens', 'keep-food', 'tan'], find: 'goat' },
  charcoal: { cards: ['forge', 'clay-pots', 'lime'], find: 'charcoal' },
  'clay-pots': { cards: ['charcoal', 'mud-brick', 'keep-food'], find: 'pottery kiln' },
  rope: { cards: ['mend', 'trap', 'shelter'], find: 'rope knot' },
  cloth: { cards: ['mend', 'tan', 'rope'], find: 'spinning weaving wool' },
  tan: { cards: ['trap', 'cloth', 'mend'], find: 'tanning leather' },
  'mud-brick': { cards: ['shelter', 'clay-pots', 'firewood'], find: 'adobe mudbrick' },
  forge: { cards: ['charcoal', 'mend', 'burn'], find: 'blacksmith forge' },
  teach: { cards: ['calendar', 'meeting', 'morale'], find: 'education literacy' },
  calendar: { cards: ['garden', 'save-seed', 'teach'], find: 'sundial' },
  meeting: { cards: ['watch', 'morale', 'calendar'], find: 'conflict resolution community' },
  staples: { cards: ['garden', 'soil', 'save-seed'], find: 'potato' },
  soil: { cards: ['garden', 'staples', 'latrine'], find: 'compost crop rotation' },
  meat: { cards: ['keep-food', 'trap', 'tan'], find: 'smoking drying meat' },
  well: { cards: ['find-water', 'water', 'germs'], find: 'well hand pump' },
  lime: { cards: ['mud-brick', 'charcoal', 'latrine'], find: 'lime mortar' },
  remedies: { cards: ['sick', 'wound', 'dehydration'], find: 'herbal medicine' },
  elders: { cards: ['sick', 'morale', 'death'], find: 'palliative care' },
  morale: { cards: ['meeting', 'teach', 'death'], find: 'grief mental health' },
  death: { cards: ['morale', 'germs', 'elders'], find: 'grief' },
  drowning: { cards: ['cpr', 'cold', 'car-water'], find: 'drowning' },
  nuclear: { cards: ['fallout-clean', 'radio-listen', 'store-water'], find: 'nuclear fallout' },
  'fallout-clean': { cards: ['nuclear', 'radio-listen', 'water'], find: 'decontamination fallout' },
  pandemic: { cards: ['sick', 'germs', 'soap'], find: 'pandemic influenza' },
  unrest: { cards: ['tear-gas', 'watch', 'radio-listen', 'no-cards'], find: 'civil disorder' },
  'tear-gas': { cards: ['unrest', 'burn', 'wound'], find: 'tear gas' },
  'baby-feed': { cards: ['baby-care', 'water', 'dehydration'], find: 'infant feeding' },
  'baby-care': { cards: ['baby-feed', 'warm', 'cool'], find: 'newborn care' },
  pets: { cards: ['store-water', 'baby-care', 'pet-hurt'], find: 'pet first aid' },
  'pet-hurt': { cards: ['pets'], find: 'pet first aid' },
  chainsaw: { cards: ['bleeding', 'elec-safe', 'roof-tarp', 'firewood'], find: 'tree felling axe' },
  'roof-tarp': { cards: ['mold', 'broken-bone', 'chainsaw'], find: 'tarpaulin' },
  mold: { cards: ['elec-safe', 'germs', 'roof-tarp', 'water'], find: 'mold' },
  'car-no-start': { cards: ['jump-start', 'car-battery', 'car-stuck'], find: 'jump start' },
  'jump-start': { cards: ['car-no-start', 'car-battery', 'battery-test'], find: 'jump start' },
  'flat-tire': { cards: ['car-check', 'car-stuck'], find: 'flat tire' },
  overheat: { cards: ['car-check', 'car-no-start'], find: 'automobile repair' },
  'car-stuck': { cards: ['flat-tire', 'warm', 'signal'], find: 'winter storm' },
  'car-check': { cards: ['car-battery', 'flat-tire', 'overheat'], find: 'engine oil' },
  'car-battery': { cards: ['battery-test', 'jump-start', 'car-layup'], find: 'lead acid battery' },
  fuel: { cards: ['generator', 'siphon', 'car-layup'], find: 'gasoline' },
  siphon: { cards: ['fuel'], find: 'siphon' },
  'car-layup': { cards: ['car-battery', 'fuel', 'car-no-start'], find: 'lead acid battery' },
  'bike-flat': { cards: ['bike-care'], find: 'bicycles tire' },
  'bike-care': { cards: ['bike-flat'], find: 'bicycle maintenance' },
  'elec-safe': { cards: ['tree-line', 'cpr', 'burn', 'generator'], find: 'electrical injury' },
  generator: { cards: ['co-poison', 'elec-safe', 'food-cold', 'fuel'], find: 'engine generator carbon monoxide' },
  'battery-test': { cards: ['car-battery', 'flashlight', 'solar-12v'], find: 'rechargeable battery' },
  'car-charge': { cards: ['phone', 'solar-phone', 'inverter'], find: 'rechargeable battery' },
  'solar-phone': { cards: ['phone', 'car-charge', 'solar-12v'], find: 'solar panel' },
  'solar-12v': { cards: ['battery-test', 'inverter', 'wire-join', 'elec-safe'], find: 'solar power' },
  inverter: { cards: ['elec-safe', 'solar-12v', 'car-charge'], find: 'power inverter' },
  flashlight: { cards: ['light', 'battery-test'], find: 'flashlight battery' },
  'wire-join': { cards: ['elec-safe', 'solar-12v', 'battery-test'], find: 'soldering' },
  lithium: { cards: ['burn', 'phone', 'elec-safe'], find: 'fire extinguisher' },
  'radio-listen': { cards: ['phone', 'no-phones', 'signal', 'walkie'], find: 'radio receiver' },
  walkie: { cards: ['radio-listen', 'no-phones', 'signal', 'watch'], find: 'two way radio' },
};

/** The cards and saved guides worth opening after this card. */
export function readNext(id: string): { cards: QuickHelp[]; guides: Item[] } {
  const next = NEXT[id];
  if (!next) return { cards: [], guides: [] };
  const cards = next.cards.map(findQuickHelp).filter((h): h is QuickHelp => !!h);
  const seen = new Set<string>();
  const guides: Item[] = [];
  for (const hit of search(next.find, 30).guides) {
    // A guide and its plain-language twin say the same thing: show one.
    const base = hit.item.title.replace(' (in simple words)', '');
    if (seen.has(base) || !isDownloaded(hit.item)) continue;
    seen.add(base);
    guides.push(hit.item);
    if (guides.length === 3) break;
  }
  return { cards, guides };
}

/** The cards a piece of text sends you to by name, such as: Open the “Too cold” card. */
export function cardsNamed(text: string): QuickHelp[] {
  const names = [...text.matchAll(/“([^”]+)”/g)].map((m) => m[1]);
  return QUICK_HELP.filter((h) => names.includes(h.title));
}
