// Links between pages that belong together, and the questions shown on first-aid guides.
//
// Why: in December 2026 Search Console showed guides sitting near page one with few links pointing
// at them from other topics. Google ranks a group of pages higher when they link to each other, and
// readers need the next guide anyway (a snake bite reader may need the CPR guide next).
//
// How to write a link:
//   'bleeding'      a guide, by its card id
//   'haz:winter'    a disaster page, by hazard id
//   'list:3-days'   a prep list
//   'sit:hurt'      a "what's happening" page
//   'skill:water'   a skill path
//   'topic:camping' a guide topic page
//   'grid:checklist' a grid-down page, by its slug ('grid:' alone is the grid-down hub)
//   'tool:water'    a calculator: water, food or fridge
//   'app:maps'      a page about choosing an app: storm, maps, ai or manual
// The build stops if a link points at something that does not exist.

/** Guides: what to read alongside each one. Shown as "Related guides" on the guide page. */
export const RELATED = {
  // first aid
  'head-injury': ['seizure', 'bleeding', 'cpr', 'broken-bone', 'sit:hurt'],
  stroke: ['cpr', 'low-sugar', 'elders', 'sit:hurt'],
  poison: ['cpr', 'eye-injury', 'co-poison', 'sit:hurt'],
  'eye-injury': ['wound', 'poison', 'tear-gas', 'sit:hurt'],
  asthma: ['allergy', 'cpr', 'co-poison', 'sit:hurt'],
  'low-sugar': ['insulin', 'seizure', 'stroke', 'cpr'],
  'co-poison': ['generator', 'cpr', 'warm', 'topic:power-outage'],
  insulin: ['low-sugar', 'food-cold', 'power', 'tool:fridge'],
  'house-fire': ['burn', 'co-poison', 'gas-smell', 'haz:wildfire'],
  'car-water': ['drowning', 'cold', 'cpr', 'haz:flood'],
  cyberattack: ['grid:how-to-prepare-for-a-cyberattack', 'no-phones', 'no-cards', 'power', 'radio-listen'],
  'cyber-ready': ['grid:how-to-prepare-for-a-cyberattack', 'cyberattack', 'store-water', 'grid:checklist'],
  'no-phones': ['grid:what-to-do-when-cell-service-is-down', 'grid:what-to-do-if-the-internet-goes-down', 'walkie', 'radio-listen'],
  'money-gone': ['lock-accounts', 'grid:how-to-prepare-for-a-cyberattack', 'no-cards'],
  'lock-accounts': ['grid:how-to-prepare-for-a-cyberattack', 'paper-backup', 'money-gone'],
  'paper-backup': ['cyber-ready', 'grid:checklist', 'lock-accounts'],
  'no-cards': ['grid:what-to-do-if-banks-and-atms-go-down', 'ration', 'cyberattack', 'store-water'],
  'gas-smell': ['co-poison', 'cook', 'warm', 'haz:earthquake'],
  'tree-line': ['elec-safe', 'chainsaw', 'cpr', 'topic:storm-cleanup'],
  'well-flood': ['water', 'well', 'mold', 'haz:flood', 'tool:water'],
  bleeding: ['wound', 'cpr', 'broken-bone', 'sit:hurt', 'skill:medicine'],
  cpr: ['choking', 'drowning', 'bleeding', 'sit:hurt', 'skill:medicine'],
  choking: ['cpr', 'allergy', 'baby-care', 'sit:hurt'],
  drowning: ['cpr', 'cold', 'camp-stream', 'haz:flood'],
  burn: ['wound', 'fire', 'cook', 'sit:hurt'],
  'broken-bone': ['bleeding', 'wound', 'snake-bite', 'sit:hurt'],
  heat: ['cool', 'dehydration', 'haz:heat', 'sit:temp'],
  cold: ['warm', 'camp-sleep', 'fire', 'haz:winter', 'sit:temp'],
  'snake-bite': ['cpr', 'broken-bone', 'wound', 'allergy', 'camp-ticks', 'topic:camping'],
  seizure: ['cpr', 'heat', 'sit:hurt'],
  dehydration: ['water', 'sick', 'heat', 'germs', 'tool:water'],
  wound: ['bleeding', 'burn', 'germs', 'sick', 'skill:medicine'],
  allergy: ['cpr', 'choking', 'snake-bite', 'camp-ticks'],
  sick: ['dehydration', 'germs', 'remedies', 'pandemic'],
  // water
  water: ['find-water', 'store-water', 'dehydration', 'tool:water', 'skill:water', 'sit:water'],
  'find-water': ['water', 'store-water', 'well', 'tool:water', 'sit:water'],
  'store-water': ['water', 'find-water', 'toilet', 'list:3-days', 'haz:hurricane', 'sit:water'],
  toilet: ['store-water', 'latrine', 'germs', 'sit:water', 'grid:what-to-do-if-the-power-grid-goes-down'],
  // power outage
  power: ['food-cold', 'light', 'phone', 'generator', 'grid:what-to-do-if-the-power-grid-goes-down', 'sit:power'],
  'food-cold': ['power', 'cook', 'keep-food', 'ration', 'haz:hurricane'],
  light: ['power', 'flashlight', 'phone', 'elec-safe'],
  warm: ['cold', 'fire', 'firewood', 'haz:winter', 'sit:temp'],
  cool: ['heat', 'dehydration', 'haz:heat', 'sit:temp'],
  cook: ['food-cold', 'fire', 'burn', 'generator'],
  phone: ['app:storm', 'car-charge', 'solar-phone', 'radio-listen', 'grid:what-to-do-when-cell-service-is-down'],
  generator: ['elec-safe', 'power', 'fuel', 'food-cold', 'topic:storm-cleanup'],
  'elec-safe': ['generator', 'power', 'chainsaw', 'topic:storm-cleanup'],
  'radio-listen': ['walkie', 'phone', 'grid:what-to-do-if-the-internet-goes-down', 'grid:what-to-do-when-cell-service-is-down'],
  // food
  ration: ['keep-food', 'food-cold', 'forage', 'list:3-months', 'list:1-year', 'skill:food'],
  'keep-food': ['ration', 'meat', 'food-cold', 'tool:food', 'list:1-year'],
  forage: ['trap', 'ration', 'water', 'skill:food'],
  trap: ['forage', 'meat', 'fire', 'skill:food'],
  // outdoors
  fire: ['cook', 'warm', 'burn', 'firewood', 'skill:fire'],
  shelter: ['fire', 'cold', 'lost', 'camp-site', 'skill:shelter'],
  lost: ['app:maps', 'signal', 'find-way', 'shelter', 'camp-plan', 'cold'],
  signal: ['lost', 'find-way', 'walkie', 'camp-plan'],
  'find-way': ['app:maps', 'lost', 'signal', 'camp-plan', 'skill:shelter'],
  // storm cleanup
  chainsaw: ['bleeding', 'elec-safe', 'roof-tarp', 'haz:hurricane', 'haz:tornado'],
  'roof-tarp': ['mold', 'chainsaw', 'broken-bone', 'haz:hurricane', 'haz:tornado'],
  mold: ['roof-tarp', 'generator', 'water', 'wound', 'haz:flood', 'haz:hurricane'],
};

/** Topic pages: where else to go. Shown as "Related pages" on /guides/<topic>/. */
export const TOPIC_SEE = {
  'first-aid': ['sit:hurt', 'list:3-days', 'prep:emergency-preparedness-checklist', 'topic:camping'],
  'outdoor-survival': ['app:manual', 'topic:camping', 'skill:water', 'skill:fire', 'skill:shelter', 'tool:water'],
  camping: ['app:maps', 'topic:outdoor-survival', 'topic:first-aid', 'skill:shelter'],
  'power-outage': ['prep:power-outage-checklist', 'grid:', 'grid:checklist', 'grid:what-to-do-if-the-internet-goes-down', 'sit:power', 'tool:fridge', 'tool:water', 'haz:winter'],
  'storm-cleanup': ['haz:hurricane', 'haz:tornado', 'haz:flood', 'generator', 'elec-safe', 'food-cold', 'water', 'wound', 'sit:storm'],
  'power-radio': ['app:ai', 'topic:power-outage', 'grid:', 'grid:what-to-do-when-cell-service-is-down'],
  'long-term-survival': ['app:manual', 'list:1-year', 'tool:food', 'skill:food', 'topic:rebuild'],
};

/** Skill paths: guides in the same subject that are not steps on the path. */
export const PATH_MORE = {
  medicine: ['drowning', 'heat', 'cold', 'snake-bite', 'seizure', 'dehydration', 'allergy', 'topic:first-aid', 'sit:hurt'],
  water: ['tool:water', 'sit:water', 'list:3-days'],
  food: ['tool:food', 'tool:fridge', 'list:3-months'],
};

/** Disaster pages: the calculators and clean-up pages that go with each one. */
export const HAZ_MORE = {
  hurricane: ['app:storm', 'prep:bug-out-bag-list', 'tool:water', 'tool:fridge', 'topic:storm-cleanup', 'generator', 'grid:what-to-do-if-the-power-grid-goes-down'],
  tornado: ['app:storm', 'topic:storm-cleanup', 'chainsaw', 'roof-tarp', 'tool:water'],
  earthquake: ['tool:water', 'broken-bone', 'find-water'],
  wildfire: ['app:maps', 'prep:bug-out-bag-list', 'burn', 'tool:water', 'pets'],
  flood: ['prep:bug-out-bag-list', 'topic:storm-cleanup', 'mold', 'tool:water', 'tool:fridge'],
  winter: ['app:storm', 'cold', 'warm', 'tool:fridge', 'generator', 'grid:what-to-do-if-the-power-grid-goes-down'],
  heat: ['heat', 'cool', 'dehydration', 'tool:water'],
};

/** Prep lists and "what's happening" pages: the calculator that sizes the job. */
export const LIST_TOOLS = { '3-days': ['tool:water', 'prep:bug-out-bag-list'], '2-weeks': ['tool:water', 'tool:food'], '3-months': ['tool:food', 'tool:water'], '1-year': ['tool:food', 'tool:water'] };
export const SIT_TOOLS = { water: ['tool:water'], storm: ['app:storm', 'tool:water', 'tool:fridge', 'topic:storm-cleanup'], power: ['prep:power-outage-checklist', 'tool:fridge', 'grid:what-to-do-if-the-power-grid-goes-down'], leave: ['app:maps', 'prep:bug-out-bag-list'] };

// Questions people type into Google about each first-aid guide. Only the question is written here.
// The answer is always the guide's own words: its first steps, its "what not to do" list and its
// danger signs, so a question can never say something the guide does not.
export const FAQ_ASK = {
  bleeding: { first: 'How do you stop bad bleeding fast?', dont: 'What should you not do for bad bleeding?', danger: 'What are the danger signs with bad bleeding?' },
  cpr: { first: 'How do you start CPR?' },
  choking: { first: 'What do you do first when someone is choking?', danger: 'When is choking still an emergency after it clears?' },
  drowning: { first: 'What do you do first when someone is drowning?', dont: 'What should you not do when someone is drowning?', danger: 'What are the danger signs after someone nearly drowns?' },
  burn: { first: 'What is the first thing to do for a burn?', dont: 'What should you not put on a burn?', danger: 'When is a burn serious?' },
  'broken-bone': { first: 'What do you do first for a broken bone or bad sprain?', dont: 'What should you not do with a broken bone?', danger: 'What are the danger signs with a broken bone?' },
  heat: { first: 'How do you cool someone down fast?', dont: 'What should you not do for someone who is overheating?', danger: 'When is overheating an emergency?' },
  cold: { first: 'What is the first thing to do for hypothermia?', dont: 'What should you not do when warming someone up?', danger: 'When is someone who is too cold in danger?' },
  'snake-bite': { first: 'What should you do first for a snake bite?', dont: 'What should you not do for a snake bite?', danger: 'What are the danger signs after a snake bite?' },
  seizure: { first: 'What do you do when someone has a seizure?', dont: 'What should you not do during a seizure?', danger: 'When is a seizure an emergency?' },
  dehydration: { first: 'How do you treat dehydration from diarrhea or vomiting at home?', dont: 'What should you not give someone with diarrhea and vomiting?', danger: 'When is dehydration dangerous?' },
  wound: { first: 'How do you clean a cut?', dont: 'What should you not put on a cut?', danger: 'What are the signs a cut is infected?' },
  allergy: { first: 'What do you do first for a bad allergic reaction?', dont: 'What should you not do during a bad allergic reaction?', danger: 'What are the danger signs of a bad allergic reaction?' },
};
