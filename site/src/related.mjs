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
  'heart-attack': ['cpr', 'stroke', 'co-poison', 'sit:hurt'],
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
  'no-cards': ['grid:what-to-do-if-banks-and-atms-go-down', 'ration', 'cyberattack', 'store-water', 'fuel', 'bike-care'],
  'gas-smell': ['co-poison', 'cook', 'warm', 'haz:earthquake'],
  'tree-line': ['elec-safe', 'chainsaw', 'cpr', 'topic:storm-cleanup'],
  'well-flood': ['water', 'well', 'mold', 'haz:flood', 'tool:water'],
  bleeding: ['app:tourniquet', 'wound', 'cpr', 'broken-bone', 'sit:hurt', 'skill:medicine'],
  cpr: ['choking', 'drowning', 'bleeding', 'sit:hurt', 'skill:medicine', 'topic:first-aid', 'stroke'],
  choking: ['cpr', 'allergy', 'baby-care', 'sit:hurt'],
  drowning: ['cpr', 'cold', 'camp-stream', 'haz:flood'],
  burn: ['wound', 'fire', 'cook', 'sit:hurt'],
  'broken-bone': ['bleeding', 'wound', 'snake-bite', 'sit:hurt', 'app:tourniquet'],
  heat: ['cool', 'dehydration', 'haz:heat', 'sit:temp'],
  cold: ['warm', 'camp-sleep', 'fire', 'haz:winter', 'sit:temp'],
  'snake-bite': ['cpr', 'broken-bone', 'wound', 'allergy', 'camp-ticks', 'topic:camping'],
  seizure: ['cpr', 'heat', 'sit:hurt'],
  dehydration: ['water', 'sick', 'heat', 'germs', 'tool:water'],
  wound: ['bleeding', 'burn', 'germs', 'sick', 'skill:medicine', 'app:tourniquet'],
  allergy: ['cpr', 'choking', 'snake-bite', 'camp-ticks', 'asthma'],
  sick: ['dehydration', 'germs', 'remedies', 'pandemic'],
  // water
  water: ['find-water', 'store-water', 'dehydration', 'tool:water', 'skill:water', 'sit:water'],
  'find-water': ['water', 'store-water', 'well', 'tool:water', 'sit:water'],
  'store-water': ['water', 'find-water', 'toilet', 'list:3-days', 'haz:hurricane', 'sit:water', 'sit:storm'],
  toilet: ['store-water', 'latrine', 'germs', 'sit:water', 'grid:what-to-do-if-the-power-grid-goes-down', 'camp-toilet'],
  // power outage
  power: ['food-cold', 'light', 'phone', 'generator', 'grid:what-to-do-if-the-power-grid-goes-down', 'sit:power', 'grid:what-to-do-when-cell-service-is-down', 'tree-line'],
  'food-cold': ['power', 'cook', 'keep-food', 'ration', 'haz:hurricane', 'insulin'],
  light: ['power', 'flashlight', 'phone', 'elec-safe', 'battery-test', 'wire-join'],
  warm: ['cold', 'fire', 'firewood', 'haz:winter', 'sit:temp', 'camp-sleep'],
  cool: ['heat', 'dehydration', 'haz:heat', 'sit:temp'],
  cook: ['food-cold', 'fire', 'burn', 'generator'],
  phone: ['app:storm', 'car-charge', 'solar-phone', 'radio-listen', 'grid:what-to-do-when-cell-service-is-down', 'inverter', 'battery-test'],
  generator: ['prep:what-size-generator-do-i-need', 'prep:generator-for-power-outage', 'elec-safe', 'power', 'fuel', 'food-cold', 'topic:storm-cleanup'],
  'elec-safe': ['generator', 'power', 'chainsaw', 'topic:storm-cleanup'],
  'radio-listen': ['walkie', 'phone', 'grid:what-to-do-if-the-internet-goes-down', 'grid:what-to-do-when-cell-service-is-down'],
  // food
  ration: ['prep:mre-guide', 'keep-food', 'food-cold', 'forage', 'list:3-months', 'list:1-year', 'skill:food'],
  'keep-food': ['prep:mre-shelf-life', 'ration', 'meat', 'food-cold', 'tool:food', 'list:1-year'],
  forage: ['trap', 'ration', 'water', 'skill:food', 'camp-animals'],
  trap: ['forage', 'meat', 'fire', 'skill:food', 'camp-animals'],
  // outdoors
  fire: ['cook', 'warm', 'burn', 'firewood', 'skill:fire'],
  shelter: ['fire', 'cold', 'lost', 'camp-site', 'skill:shelter', 'camp-long'],
  lost: ['app:maps', 'signal', 'find-way', 'shelter', 'camp-plan', 'cold', 'camp-start'],
  signal: ['lost', 'find-way', 'walkie', 'camp-plan'],
  'find-way': ['app:maps', 'lost', 'signal', 'camp-plan', 'skill:shelter', 'camp-start'],
  // vehicles: only the jump-start guide and the hub were in Google in December 2026, so the rest get links from there and from
  // the pages a driver would come from.
  'jump-start': ['car-battery', 'car-no-start', 'battery-test', 'car-layup', 'inverter', 'overheat', 'car-stuck'],
  'car-no-start': ['jump-start', 'car-battery', 'battery-test', 'car-check'],
  'car-battery': ['jump-start', 'battery-test', 'car-layup', 'car-charge'],
  'car-check': ['flat-tire', 'overheat', 'car-battery', 'sit:leave'],
  'flat-tire': ['car-check', 'car-stuck', 'bike-flat', 'sit:leave'],
  fuel: ['siphon', 'generator', 'car-layup', 'grid:what-to-do-if-banks-and-atms-go-down'],
  // power and batteries
  'solar-phone': ['solar-12v', 'car-charge', 'battery-test', 'phone'],
  'car-charge': ['inverter', 'solar-phone', 'car-battery', 'phone'],
  // rebuild and long-term
  mend: ['bike-flat', 'bike-care', 'wire-join', 'cloth'],
  latrine: ['camp-toilet', 'toilet', 'germs', 'well'],
  meeting: ['morale', 'watch', 'camp-long'],
  // big emergencies
  nuclear: ['fallout-clean', 'radio-listen', 'store-water', 'grid:what-to-do-when-cell-service-is-down'],
  // camping
  'camp-food': ['camp-animals', 'camp-site', 'camp-start', 'trap'],
  'camp-plan': ['camp-start', 'camp-pack', 'camp-site', 'lost'],
  'camp-pack': ['camp-start', 'camp-feet', 'camp-sleep', 'camp-site'],
  'camp-lightning': ['camp-site', 'camp-sleep', 'camp-start', 'elec-safe'],
  // storm cleanup
  chainsaw: ['bleeding', 'elec-safe', 'roof-tarp', 'haz:hurricane', 'haz:tornado', 'app:tourniquet', 'fuel', 'siphon', 'sit:storm'],
  'roof-tarp': ['mold', 'chainsaw', 'broken-bone', 'haz:hurricane', 'haz:tornado', 'sit:storm'],
  mold: ['roof-tarp', 'generator', 'water', 'wound', 'haz:flood', 'haz:hurricane', 'well-flood'],
};

/** Topic pages: where else to go. Shown as "Related pages" on /guides/<topic>/. */
export const TOPIC_SEE = {
  rebuild: ['bike-care', 'solar-12v', 'wire-join', 'topic:long-term-survival'],
  vehicles: ['sit:leave', 'prep:bug-out-bag-list', 'topic:power-radio', 'haz:winter'],
  'first-aid': ['app:tourniquet', 'sit:hurt', 'list:3-days', 'prep:emergency-preparedness-checklist', 'topic:camping'],
  'outdoor-survival': ['app:manual', 'topic:camping', 'skill:water', 'skill:fire', 'skill:shelter', 'tool:water'],
  camping: ['app:maps', 'topic:outdoor-survival', 'topic:first-aid', 'skill:shelter'],
  'power-outage': ['prep:power-outage-checklist', 'prep:generator-for-power-outage', 'prep:what-size-generator-do-i-need', 'grid:', 'grid:checklist', 'grid:what-to-do-if-the-internet-goes-down', 'sit:power', 'tool:fridge', 'tool:water', 'haz:winter', 'grid:what-to-do-when-cell-service-is-down'],
  'storm-cleanup': ['haz:hurricane', 'haz:tornado', 'haz:flood', 'generator', 'elec-safe', 'food-cold', 'water', 'wound', 'sit:storm'],
  'power-radio': ['app:ai', 'topic:power-outage', 'grid:', 'grid:what-to-do-when-cell-service-is-down'],
  'long-term-survival': ['app:manual', 'list:1-year', 'tool:food', 'skill:food', 'topic:rebuild', 'birth', 'morale', 'solar-12v', 'bike-care'],
};

/** Skill paths: guides in the same subject that are not steps on the path. */
export const PATH_MORE = {
  medicine: ['drowning', 'heat', 'cold', 'snake-bite', 'seizure', 'dehydration', 'allergy', 'topic:first-aid', 'sit:hurt'],
  water: ['tool:water', 'sit:water', 'list:3-days'],
  food: ['tool:food', 'tool:fridge', 'list:3-months'],
};

/** Disaster pages: the calculators and clean-up pages that go with each one. */
export const HAZ_MORE = {
  hurricane: ['prep:hurricane-kit-checklist', 'app:storm', 'prep:bug-out-bag-list', 'prep:generator-for-power-outage', 'tool:water', 'tool:fridge', 'topic:storm-cleanup', 'generator', 'grid:what-to-do-if-the-power-grid-goes-down', 'sit:storm', 'grid:what-to-do-when-cell-service-is-down', 'fuel'],
  tornado: ['app:storm', 'topic:storm-cleanup', 'chainsaw', 'roof-tarp', 'tool:water', 'sit:storm', 'tree-line'],
  earthquake: ['tool:water', 'broken-bone', 'find-water', 'gas-smell', 'grid:what-to-do-when-cell-service-is-down'],
  wildfire: ['app:maps', 'prep:bug-out-bag-list', 'burn', 'tool:water', 'pets', 'car-check', 'flat-tire', 'eye-injury'],
  flood: ['prep:bug-out-bag-list', 'topic:storm-cleanup', 'mold', 'tool:water', 'tool:fridge', 'sit:storm', 'car-water', 'well-flood'],
  winter: ['prep:winter-storm-checklist', 'app:storm', 'prep:generator-for-power-outage', 'cold', 'warm', 'tool:fridge', 'generator', 'grid:what-to-do-if-the-power-grid-goes-down', 'sit:storm', 'car-stuck', 'car-battery'],
  heat: ['heat', 'cool', 'dehydration', 'tool:water', 'overheat', 'insulin'],
};

/** Prep lists and "what's happening" pages: the calculator that sizes the job. */
export const LIST_TOOLS = { '3-days': ['tool:water', 'prep:bug-out-bag-list', 'prep:hurricane-kit-checklist', 'prep:winter-storm-checklist', 'prep:mre-guide'], '2-weeks': ['tool:water', 'tool:food', 'prep:mre-guide', 'prep:what-size-generator-do-i-need'], '3-months': ['tool:food', 'tool:water'], '1-year': ['tool:food', 'tool:water'] };
export const SIT_TOOLS = { hurt: ['app:tourniquet', 'topic:first-aid'], water: ['tool:water'], storm: ['prep:hurricane-kit-checklist', 'prep:winter-storm-checklist', 'app:storm', 'tool:water', 'tool:fridge', 'topic:storm-cleanup'], power: ['prep:power-outage-checklist', 'tool:fridge', 'grid:what-to-do-if-the-power-grid-goes-down', 'grid:what-to-do-when-cell-service-is-down', 'solar-12v'], leave: ['app:maps', 'prep:bug-out-bag-list', 'car-check', 'flat-tire', 'fuel', 'bike-care'] };

// Questions people type into Google about each first-aid guide. Only the question is written here.
// The answer is always the guide's own words: its first steps, its "what not to do" list and its
// danger signs, so a question can never say something the guide does not.
export const FAQ_ASK = {
  bleeding: { first: 'How do you stop bad bleeding fast?', dont: 'What should you not do for bad bleeding?', danger: 'What are the danger signs with bad bleeding?' },
  cpr: { first: 'How do you start CPR?', more: [
    ['How fast and how deep should I push?', 'About 2 inches deep on an adult, around 2 pushes every second. That is 100 to 120 a minute. Let the chest come all the way back up between pushes.'],
    ['Can I do CPR without mouth-to-mouth?', 'Yes. If you can’t or don’t want to give breaths, just keep pushing hard and fast in the center of the chest. Pushing alone is far better than doing nothing. Breaths matter most for children and anyone who nearly drowned.'],
    ['How is CPR different for a child or a baby?', 'For a child 1 to 8, use one hand and push about 2 inches deep. For a baby under 1, wrap both hands around the chest and push with both thumbs side by side on the center of the chest, about 1.5 inches deep. Cover the nose and mouth with your mouth for small puffs of breath.'],
    ['When should I use an AED?', 'As soon as one arrives. If there is a defibrillator (AED) in the building, send someone for it while you keep pushing. Turn it on and follow its voice.'],
  ] },
  'heart-attack': { first: 'What do you do first for a heart attack?', dont: 'What should you not do during a heart attack?', danger: 'What are the danger signs with chest pain?', more: [
    ['Can you have a heart attack without chest pain?', 'Yes. Women, older people and people with diabetes may just feel short of breath, sick to the stomach, dizzy, sweaty or very tired, or hurt in the jaw, neck, back or arm. Heartburn and panic can feel the same. If you can’t tell, treat it as a heart attack.'],
    ['Who should not take aspirin for a heart attack?', 'Anyone who is allergic to it, under 18, bleeding, on blood thinners, has ever had a bleeding ulcer or a stroke, or was told by a doctor not to take it. Skip it too if the pain is sudden and ripping, or if there are signs of a stroke. If you’re not sure, skip it.'],
  ] },
  choking: { first: 'What do you do first when someone is choking?', danger: 'When is choking still an emergency after it clears?' },
  drowning: { first: 'What do you do first when someone is drowning?', dont: 'What should you not do when someone is drowning?', danger: 'What are the danger signs after someone nearly drowns?' },
  burn: { first: 'What is the first thing to do for a burn?', dont: 'What should you not put on a burn?', danger: 'When is a burn serious?', more: [
    ['How do you treat a burn on a finger or hand?', 'Take off rings right away, because fingers swell. Cool the burn with cool running water for 20 minutes, then cover it loosely with a clean, non-fluffy cloth. If more than one finger is burned, put a dry, clean, non-stick dressing between them so they don’t stick together. Keep the hand raised. Get a burn on the hand looked at by a doctor if you can reach one.'],
  ], src: [{ by: 'MedlinePlus, US National Library of Medicine', title: 'Burns: first aid', url: 'https://medlineplus.gov/ency/article/000030.htm' }] },
  'broken-bone': { first: 'What do you do first for a broken bone or bad sprain?', dont: 'What should you not do with a broken bone?', danger: 'What are the danger signs with a broken bone?' },
  heat: { first: 'How do you cool someone down fast?', dont: 'What should you not do for someone who is overheating?', danger: 'When is overheating an emergency?', more: [
    ['What is the difference between heat exhaustion and heat stroke?', 'With heat exhaustion, people sweat heavily, feel weak, dizzy or sick, and have cool, clammy skin. Heat stroke is worse: a very high temperature, hot skin, confusion, slurred speech or passing out. Heat stroke can kill, so cool them right away, give nothing to drink, and do whatever it takes to reach help.'],
    ['How do you treat heat exhaustion?', 'Move them somewhere cool, loosen their clothes, put cool wet cloths on their skin and give sips of water. If they throw up, get worse, or are no better after 1 hour, they need medical help.'],
    ['How long does it take to recover from heat exhaustion?', 'Most people need a day or two. Rest and keep drinking for at least 48 hours before hard work or exercise. Heat stroke can take much longer, sometimes weeks or months.'],
    ['Do fever medicines help with heat stroke?', 'No. Medicine like acetaminophen does not help, because heat stroke is not a fever. Cooling the body is what works.'],
    ['How do you prevent heat stroke?', 'Drink water through the day, wear loose clothes, do hard jobs in the cooler hours, and take breaks in the shade. Give your body a couple of weeks to get used to the heat.'],
  ], src: [
    { by: 'US National Weather Service', title: 'Heat cramps, exhaustion, stroke', url: 'https://www.weather.gov/safety/heat-illness' },
    { by: 'Cleveland Clinic', title: 'Heat exhaustion', url: 'https://my.clevelandclinic.org/health/diseases/21480-heat-exhaustion' },
    { by: 'Cleveland Clinic', title: 'Heat stroke', url: 'https://my.clevelandclinic.org/health/diseases/21812-heatstroke' },
  ] },
  cold: { first: 'What is the first thing to do for hypothermia?', dont: 'What should you not do when warming someone up?', danger: 'When is someone who is too cold in danger?' },
  'snake-bite': { first: 'What should you do first for a snake bite?', dont: 'What should you not do for a snake bite?', danger: 'What are the danger signs after a snake bite?' },
  seizure: { first: 'What do you do when someone has a seizure?', dont: 'What should you not do during a seizure?', danger: 'When is a seizure an emergency?', more: [
    ['Can someone swallow their tongue during a seizure?', 'No. Never put anything in their mouth. It can hurt their teeth or jaw. Turn them on their side instead.'],
    ['How long does a seizure last?', 'Most stop on their own. Time it from the start. One that lasts longer than 5 minutes is an emergency.'],
    ['What should I do after a seizure stops?', 'Keep them on their side, stay with them and check their breathing often. They will be sleepy and confused for a while. No food or drink until they are fully awake.'],
  ] },
  dehydration: { first: 'How do you treat dehydration from diarrhea or vomiting at home?', dont: 'What should you not give someone with diarrhea and vomiting?', danger: 'When is dehydration dangerous?' },
  wound: { first: 'How do you clean a cut?', dont: 'What should you not put on a cut?', danger: 'What are the signs a cut is infected?', more: [
    ['How do you disinfect a wound at home?', 'Use lots of clean water, not a strong disinfectant. Pour or squirt it in until no dirt is left, then wash the skin around it with soap. Alcohol, peroxide and iodine damage the flesh inside an open wound.'],
    ['What should you do if a cut looks infected?', 'Get medical help as soon as you can, because washing alone may not stop an infection. Until then, keep it clean and covered, change the cover every day, and draw around the redness with a pen so you can see if it spreads.'],
    ['When does a cut need a doctor?', 'When it is deep, on the face, will not stop bleeding, came from a bite or a rusty object, has something stuck in it, or shows signs of infection. Go too if your last tetanus shot was more than 10 years ago.'],
  ], src: [{ by: 'MedlinePlus, US National Library of Medicine', title: 'Cuts and puncture wounds', url: 'https://medlineplus.gov/ency/article/000043.htm' }] },
  allergy: { first: 'What do you do first for a bad allergic reaction?', dont: 'What should you not do during a bad allergic reaction?', danger: 'What are the danger signs of a bad allergic reaction?' },
};
