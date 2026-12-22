// "Get ready" pages about two things people buy for emergencies: MREs and generators.
//
// Why: Troy (December 2026) wants the site to be found in Google and AI search for MRE and generator questions.
//
// Rules for this writing (the rules at the top of prep-pages.mjs apply here too):
// - These pages teach. They never say or hint that Last App sells MREs or generators, or show a price.
//   Brands are named only on the two comparison pages at the end, under the rules written there.
// - Every number comes from a source in GEAR_SRC. The popular "130 months at 60 degrees" MRE chart is left out on
//   purpose: the agencies that buy and check MREs publish shorter, more careful numbers.
// - Generator safety wording matches the app's own guide, "Run a generator safely".
// - Watts live in WATTS only. The chart, the examples and the calculator all read them from there.
//
// Extra block kinds here: table ({ head, rows }), calc ('mre' or 'gen'), picks ([what for, name, why]).

export const GEAR_SRC = {
  dlaMre: { by: 'Defense Logistics Agency (DLA)', title: 'Meal, Ready-to-Eat (MRE)', url: 'https://www.dla.mil/Troop-Support/Subsistence/Operational-rations/MRE/' },
  dlaCheck: { by: 'Defense Logistics Agency (DLA)', title: 'MRE inspection procedure and heat indicator chart (PDF)', url: 'https://www.dla.mil/Portals/104/Documents/TroopSupport/Subsistence/Rations/qapubs/opratsip/OPRATS_IP05.pdf' },
  navyMre: { by: 'US Navy Medicine', title: 'The MRE: a lesson in performance nutrition', url: 'https://www.med.navy.mil/Media/News/Article/2609092/the-mre-a-lesson-in-performance-nutrition' },
  usdaShelf: { by: 'US Department of Agriculture (USDA)', title: 'Shelf-stable food safety', url: 'https://www.fsis.usda.gov/food-safety/safe-food-handling-and-preparation/food-safety-basics/shelf-stable-food' },
  dhsMeals: { by: 'US Department of Homeland Security (DHS)', title: 'Shelf-stable ready-to-eat meals guide (PDF)', url: 'https://dhs.gov/sites/default/files/NUSTL-SAVER_Shelf-Stable-RtE-TG_1012-508.pdf' },
  hprc: { by: 'Human Performance Resources by CHAMP (Uniformed Services University)', title: 'Combat rations', url: 'https://www.hprc-online.org/nutrition/warfighter-nutrition-guide/13-combat-rations' },
  nwcg: { by: 'National Wildfire Coordinating Group (NWCG)', title: 'MRE storage and heat indicators', url: 'https://nwcg.gov/publications/pms448/miscellaneous/001842' },
  heater: { by: 'US Marine Corps', title: 'MRE heater handling (PDF)', url: 'https://www.29palms.marines.mil/Portals/56/Docs/Environmental-Affairs/ESOPs/MRE-FY26-Meals-Ready-to-Eat-(MRE)-Heater.pdf' },
  mreInfoHeater: { by: 'MREInfo', title: 'How the flameless ration heater works', url: 'https://www.mreinfo.com/?p=23' },
  mreInfoDays: { by: 'MREInfo', title: 'How many MREs per day', url: 'https://www.mreinfo.com/?p=2883' },
  dateCode: { by: 'RECOIL OFFGRID', title: 'How to read MRE date codes', url: 'https://offgridweb.com/preparation/mre-date-codes' },
  freezeDried: { by: 'Mountain House (a freeze-dried food maker)', title: 'MREs and freeze-dried food compared', url: 'https://mountainhouse.com/blogs/general/mre-vs-freeze-dried-food' },
  readyWater: { by: 'Ready.gov (FEMA)', title: 'Water', url: 'https://www.ready.gov/water' },
  cpsc: { by: 'US Consumer Product Safety Commission (CPSC)', title: 'Generators and carbon monoxide during power outages', url: 'https://cpsc.gov/Newsroom/News-Releases/2026/Winter-Storms-Arent-Over-CPSC-Warns-of-Deadly-Carbon-Monoxide-Risks-and-Fires-During-Power-Outages' },
  esfi: { by: 'Electrical Safety Foundation International (ESFI)', title: 'Generator safety', url: 'https://esfi.org/generator-safety' },
  illinois: { by: 'University of Illinois Extension', title: 'Generator safety', url: 'https://extension.illinois.edu/energy/generator-safety' },
  eweb: { by: 'Eugene Water & Electric Board (EWEB)', title: 'Generator sizing (PDF)', url: 'https://www.eweb.org/documents/emergency-preparedness/generator-sizing-considerations.pdf' },
  hondaWatts: { by: 'Honda', title: 'Generator wattage guide', url: 'https://powerequipment.honda.com/generators/generator-wattage-estimation-guide' },
  oldHouse: { by: 'This Old House', title: 'Generator buying guide', url: 'https://www.thisoldhouse.com/electrical/23493931/generator-buying-guide' },
  hondaSmall: { by: 'Honda', title: 'Run times for a 2,200-watt inverter generator', url: 'https://direct.powerequipment.honda.com/generators/models/eu2200i' },
  hondaLarge: { by: 'Honda', title: 'Run times for a 7,000-watt inverter generator', url: 'https://direct.powerequipment.honda.com/generators/models/eu7000is' },
  mksFaq: { by: 'Meal Kit Supply', title: 'Questions and answers', url: 'https://us.mealkitsupply.com/pages/faqs' },
  mreCompare: { by: 'MREInfo', title: 'Civilian MRE comparison', url: 'https://www.mreinfo.com/?p=148' },
  xmreSheet: { by: 'XMRE', title: '1300XT product sheet (PDF)', url: 'https://www.campsaver.com/i/pdf/opplanet-xmre-1300xt-pdf.pdf' },
  xmreStore: { by: 'CampSaver', title: 'XMRE 1300XT case details', url: 'https://www.campsaver.com/xmre-1300xt.html' },
  mps: { by: 'My Patriot Supply', title: 'MRE case pack with heaters', url: 'https://www.mypatriotsupply.com/products/12-mre-case-pack-with-heaters' },
  mreStar: { by: 'The Epicenter', title: 'MRE STAR meal spec sheet', url: 'https://theepicenter.com/mrestar-specs' },
  surePak: { by: 'MREInfo', title: 'Sopakco Sure-Pak MREs', url: 'https://www.mreinfo.com/civilian-mres/sopakco-sure-pak-mres/' },
  wIgen: { by: 'Westinghouse', title: 'iGen5000DFcv specs', url: 'https://westinghouse.com/products/igen5000dfcv-inverter-generator-dual-fuel-with-co-sensor' },
  wGen: { by: 'Westinghouse', title: 'WGen9500DFc specs', url: 'https://westinghouse.com/products/wgen9500dfc-dual-fuel-with-co-sensor' },
  championGen: { by: 'Champion', title: '4500-watt dual fuel inverter (201531) specs', url: 'https://www.championpowerequipment.com/product/201531-4500w-dual-fuel-inverter/' },
  generac: { by: 'Generac', title: '24 kW standby generator specs', url: 'https://www.generac.com/residential-products/standby-generators/gaseous/standby-generator-24kw-7326/' },
  ecoflow: { by: 'NoOutage', title: 'EcoFlow DELTA Pro 3 specs', url: 'https://nooutage.com/delta_pro3.htm' },
  ecoflowRei: { by: 'REI', title: 'EcoFlow DELTA Pro 3 specs', url: 'https://www.rei.com/product/247337' },
  cpscGenerac: { by: 'US Consumer Product Safety Commission (CPSC)', title: 'Generac portable generator recall, 2026', url: 'https://www.cpsc.gov/Recalls/2026/Generac-Power-Systems-Recalls-Portable-Generators-Due-to-Risk-of-Serious-Injury-or-Death-from-Burn-and-Fire-Hazards' },
  cpscEcoflow: { by: 'US Consumer Product Safety Commission (CPSC)', title: 'EcoFlow Delta Max 2000 recall', url: 'https://cpsc.gov/Recalls/2026/EcoFlow-Technology-Recalls-Delta-Max-2000-Power-Stations-Due-to-Risk-of-Serious-Burn-Injury-and-Fire-Hazard' },
  cpscHonda: { by: 'US Consumer Product Safety Commission (CPSC)', title: 'Honda portable generator recall, 2020', url: 'https://www.cpsc.gov/Recalls/2020/american-honda-recall-of-portable-generators-due-to-fire-and-burn-hazards' },
  station: { by: 'PowerOutage.us', title: 'Power stations and generators compared', url: 'https://poweroutage.us/generators/portable-power-station-vs-generator' },
};

const n0 = (v) => v.toLocaleString('en-US');
const up100 = (v) => Math.ceil(v / 100) * 100;

// ---------- MRE amounts ----------
const MRE = { kcal: 1250, perCase: 12, caseLb: 22 };
const mres = (people, days, each) => people * days * each;
const cases = (n) => Math.ceil(n / MRE.perCase);
const caseWord = (n) => `${n} case${n === 1 ? '' : 's'}`;

// ---------- watts ----------
// From the EWEB sizing sheet, except the TV, microwave and window AC, which are Honda's figures.
// Honda lists total starting watts, so its running watts are taken off here. The app's src/lib/calc.ts uses the same numbers.
// id: [name, running watts, additional starting watts, ticked at first, wired into the house]
export const WATTS = {
  fridge: ['Fridge with freezer', 700, 2200, true],
  lights: ['5 LED lights', 75, 0, true],
  phones: ['4 phone chargers', 80, 0, true],
  laptop: ['Laptop', 60, 0],
  tv: ['Flat TV (46 inch)', 200, 0],
  furnace: ['Furnace fan (1/3 hp)', 700, 1400, false, true],
  sump3: ['Sump pump (1/3 hp)', 800, 1300],
  sump2: ['Sump pump (1/2 hp)', 1050, 2200],
  well: ['Well pump (1/3 hp)', 1000, 2000, false, true],
  microwave: ['Microwave (sold as 1,000 watts)', 1500, 0],
  coffee: ['Coffee maker', 1000, 0],
  heater: ['Space heater', 1500, 0],
  ac: ['Window AC (10,000 BTU)', 1500, 700],
  water: ['Electric water heater', 4500, 0, false, true],
};
const load = (ids) => {
  const run = ids.reduce((a, id) => a + WATTS[id][1], 0);
  return { run, start: run + Math.max(0, ...ids.map((id) => WATTS[id][2])) };
};
const FIRST = Object.keys(WATTS).filter((id) => WATTS[id][3]);
const EX = load(['fridge', 'lights', 'phones', 'furnace']);
const SETS = [
  ['Lights, phones and a laptop', ['lights', 'phones', 'laptop']],
  ['Those, plus a fridge', ['lights', 'phones', 'laptop', 'fridge']],
  ['Those, plus a furnace fan', ['lights', 'phones', 'laptop', 'fridge', 'furnace']],
  ['Those, plus a small sump pump', ['lights', 'phones', 'laptop', 'fridge', 'furnace', 'sump3']],
  ['Those, plus a TV and microwave', ['lights', 'phones', 'laptop', 'fridge', 'furnace', 'sump3', 'tv', 'microwave']],
];

// ---------- the calculators (site/src/tools.js runs them) ----------
const num = (id, label, val, min, max) => `<label class="fld"><span>${label}</span><input type="number" inputmode="numeric" id="${id}" value="${val}" min="${min}" max="${max}"></label>`;
const sel = (id, label, opts) => `<label class="fld"><span>${label}</span><select id="${id}">${opts.map(([v, t, on]) => `<option value="${v}"${on ? ' selected' : ''}>${t}</option>`).join('')}</select></label>`;
const START = load(FIRST);
export const GEAR_CALC = {
  mre: `<form class="calc" data-calc="mre" onsubmit="return false">
      <div class="flds">${num('m-people', 'People', 4, 1, 50)}${sel('m-days', 'How long', [[3, '3 days', 1], [7, '1 week'], [14, '2 weeks'], [30, '1 month']])}${sel('m-each', 'What the days are like', [[2, 'Mostly resting at home', 1], [3, 'Hard work or cold']])}</div>
      <div class="result" aria-live="polite"><p class="big"><b id="m-n">${mres(4, 3, 2)}</b> MREs</p><p id="m-detail">That is ${mres(4, 3, 2) / MRE.perCase} cases of ${MRE.perCase}, or 2 MREs per person per day.</p><ul class="plain" id="m-list"></ul></div>
    </form>`,
  gen: `<form class="calc" data-calc="gen" onsubmit="return false">
      <fieldset class="ticks"><legend>Tick what you would run at the same time</legend>${Object.entries(WATTS).map(([id, [t, run, start, on, wired]]) => `<label><input type="checkbox" id="g-${id}" data-run="${run}" data-start="${start}"${wired ? ' data-wired="1"' : ''}${on ? ' checked' : ''}><span>${t}</span></label>`).join('')}</fieldset>
      <div class="result" aria-live="polite"><p class="big"><b id="g-start">${n0(up100(START.start))}</b> starting watts</p><p id="g-detail">And at least ${n0(up100(START.run))} running watts.</p><ul class="plain" id="g-list"></ul></div>
    </form>`,
};

const MRE_LOCK = ['A prep list sized for your household', 'How to make water safe, store it and find more', 'Offline maps and a compass, with walking directions to shelters and hospitals', 'Tick supplies off as you go, saved on your phone'];
const GEN_LOCK = ['Generator safety, step by step, with pictures', 'How to store fuel and spot bad fuel', 'What to do the moment the power goes out', 'Offline maps and a compass, with walking directions to hospitals and shelters'];

export const GEAR_PAGES = [
  // ---------- MREs ----------
  {
    slug: 'mre-guide',
    name: 'MRE guide',
    sub: 'What MREs are and how many you need',
    icon: 'food-apple',
    hue: 'orange',
    h1: 'MREs (Meals Ready to Eat): what they are and how many you need',
    title: 'MRE Meals: What They Are and How Many You Need',
    desc: 'What an MRE is, what is inside, how many to store per person per day, how to heat one with no fire, and how MREs compare with canned and freeze-dried food.',
    when: 'A plain guide to MREs for your emergency kit: what you get, how many to store and when other food makes more sense.',
    intro: 'MRE stands for Meal, Ready to Eat. It is a full meal sealed in a tough bag, made for soldiers in the field. You can eat it cold, straight from the pouch, with no stove, no fridge and no cooking water. That is why people keep them for blackouts, storms and evacuations. They are also heavy, and they do not last as long as many people think.',
    answer: `One military MRE has about ${n0(MRE.kcal)} calories. Plan on 2 per person per day if you are mostly resting at home, and 3 for hard work or cold weather. For 3 days, that is 6 to 9 MREs each. A case holds ${MRE.perCase} and weighs about ${MRE.caseLb} pounds. Store 1 gallon of water per person per day as well.`,
    nums: [[n0(MRE.kcal), 'calories in one military MRE, on average'], ['2 to 3', 'MREs per person, per day'], [String(MRE.perCase), 'MREs in a case, about 22 pounds'], ['3 years', 'shelf life if kept at 80°F']],
    blocks: [
      { h: 'How many MREs do I need?', id: 'how-many', lead: 'Put in your household.', kind: 'calc', calc: 'mre' },
      { h: 'MREs to store, by household', lead: 'At 2 MREs per person per day. Add half again for hard work or cold weather. A case holds 12.', kind: 'table', head: ['Household', '3 days', '1 week', '2 weeks'], rows: [1, 2, 4, 6].map((p) => [p === 1 ? '1 person' : `${p} people`, ...[3, 7, 14].map((dd) => String(mres(p, dd, 2)))]) },
      { h: 'What is inside an MRE', lead: 'Menus differ, but a military MRE usually has:', kind: 'plain', items: [
        '<b>A main dish</b> in a sealed pouch, already cooked.',
        '<b>Sides and snacks,</b> which change with the menu.',
        '<b>An accessory packet</b> with small extras.',
        '<b>A flameless heater,</b> which warms the main dish with a little water and no fire.',
      ] },
      { h: 'How to heat an MRE with no fire', lead: 'Heating is optional. MREs are fully cooked and safe to eat cold.', kind: 'steps', items: [
        '<b>Go outside or open the windows.</b> The heater gives off hydrogen, a gas that can catch fire. Keep it away from flames, sparks and cigarettes.',
        '<b>Tear the top off the heater bag</b> and slide the sealed main dish pouch in next to the heater.',
        '<b>Add water up to the fill line.</b> It only takes a little. Too much water spills and burns.',
        '<b>Fold the top over</b> and lean the bag at a slight angle, with the heater underneath the food.',
        '<b>Wait 10 to 15 minutes.</b> The bag and the pouch get very hot, so hold them by the edges.',
        '<b>Throw the used heater away.</b> Never drink the leftover water or use it in food.',
      ] },
      { h: 'MREs, canned food or freeze-dried?', lead: 'Each one is good at something. Most homes do best with a mix.', kind: 'table', words: true, head: ['Food', 'Good for', 'Watch out for'], rows: [
        ['MREs', 'Leaving home, no water to spare, no way to cook', 'Heavy, and heat ruins them fast'],
        ['Canned food', 'Staying home. You already know you like it', 'Heavy, and you need a can opener'],
        ['Freeze-dried meals', 'Long storage, often 10 years or more, and a light bag', 'You need water to make them'],
        ['Rice, beans and oats', 'Weeks or months at home', 'You need water, heat and time'],
      ] },
      { h: 'What to look for when you choose MREs', kind: 'check', items: [
        ['The date it was packed', 'A best-by date alone does not tell you how old it is. Fresh is what you want.'],
        ['How it was stored', 'A few hot months in a garage or truck can use up years of shelf life.'],
        ['Calories on the label', 'MREs made for the public can be smaller than military ones. Compare calories, not the number of bags.'],
        ['Whether a heater is included', 'Some packs leave it out.'],
        ['Allergens and salt', 'Few ready-to-eat packs are made for low-sodium diets, so check the label if anyone needs one.'],
        ['One to try first', 'Taste one before you store a case. Food nobody will eat does not help.'],
      ] },
      { h: 'Mistakes to avoid', kind: 'dont', items: [
        'Don’t skip the water. MREs need little to prepare, but you still need 1 gallon per person per day.',
        'Don’t store them in a hot car, garage or attic. Heat is what ruins them.',
        'Don’t eat from a pouch that is swollen, leaking or torn.',
        'Don’t live on them for long. The military’s limit for eating nothing else is 21 days.',
        'Don’t count on them for a baby. Store formula or baby food instead.',
      ] },
    ],
    peeks: [['store-water', 'Food is half the job. This is the other half.'], ['cook', 'For warm meals when the stove is dead.'], ['ration', 'How to make the food you have last.']],
    rows: ['food-cold', 'keep-food', 'water'],
    refs: ['prep:best-mres', 'prep:mre-shelf-life', 'prep:bug-out-bag-list', 'list:3-days', 'list:2-weeks', 'tool:food', 'tool:water'],
    lock: MRE_LOCK,
    faq: [
      ['What does MRE stand for?', 'Meal, Ready to Eat. It is a full, already cooked meal in a sealed bag, made for the US military and also made in versions for the public.'],
      ['How many MREs do I need per day?', 'Plan on 2 per person per day if you are mostly resting at home, about 2,500 calories. Plan on 3 a day for hard work or cold weather.'],
      ['How many MREs do I need for 72 hours?', `6 to 9 per person. For a family of 4 at 2 a day, that is ${mres(4, 3, 2)} MREs, or ${caseWord(cases(mres(4, 3, 2)))} of ${MRE.perCase}.`],
      ['How many calories are in an MRE?', `A US military MRE averages about ${n0(MRE.kcal)} calories. Versions made for the public vary, so check the label.`],
      ['Do you need water to eat an MRE?', 'Not for the main dish. You can eat it straight from the pouch. The heater needs a little water, and so do any drink mixes. You still need drinking water, 1 gallon per person per day.'],
      ['Can you eat an MRE cold?', 'Yes. The food is fully cooked. Heating only makes it taste better.'],
      ['Can civilians buy MREs?', 'Several companies make MREs for the public. Military ones are different: the Defense Logistics Agency sells them only to the armed forces and other approved government agencies.'],
      ['Can you live on MREs?', 'Not for long. US military guidance allows them as the only food for up to 21 days. For a longer emergency, add canned food, staples and other food your family likes.'],
      ['Are MREs good for a bug out bag?', `Yes, for a few. They need no cooking, but each one weighs close to 2 pounds, so 6 of them weigh about ${Math.round((MRE.caseLb / MRE.perCase) * 6)} pounds.`],
    ],
    src: ['dlaMre', 'hprc', 'dhsMeals', 'usdaShelf', 'mreInfoDays', 'heater', 'mreInfoHeater', 'freezeDried', 'readyWater'],
    inline: ['Food is one part of being ready', 'Last App saves its prep lists, first aid steps and your maps on your iPhone, so they open with no power, no Wi-Fi and no cell service.'],
    side: 'Last App sizes your food and water list for your household and keeps it on your iPhone, with no signal needed.',
  },
  {
    slug: 'mre-shelf-life',
    name: 'MRE shelf life',
    sub: 'How long MREs last, and how to tell if one is still good',
    icon: 'calendar-today',
    hue: 'sun',
    h1: 'MRE shelf life: how long do MREs last?',
    title: 'MRE Shelf Life: How Long Do MREs Really Last?',
    desc: 'MREs last about 3 years at 80°F, 7 years or more at 60°F, and only about 6 months at 100°F. How to read the date code and spot a bad one.',
    when: 'How long MREs keep at different temperatures, how to read the date on the bag, and when to throw one out.',
    intro: 'MREs do not have one expiration date that fits everyone. How long they last depends on how hot they get. The same case can be good for 7 years in a cool closet or worn out after one summer in a garage. Here are the numbers from the agencies that buy and check them.',
    answer: 'Kept at 80°F, an MRE lasts about 3 years. At 60°F it can last 7 years or more. At 100°F it lasts about 6 months, and at 120°F about 1 month. Store MREs somewhere cool, dry and dark, and throw out any pouch that is swollen, leaking or torn, whatever the date says.',
    nums: [['7 years+', 'if kept at 60°F'], ['3 years', 'if kept at 80°F'], ['6 months', 'if kept at 100°F'], ['1 month', 'if kept at 120°F']],
    blocks: [
      { h: 'MRE shelf life by temperature', lead: 'How long an MRE keeps if it stays at that temperature.', kind: 'table', words: true, head: ['Kept at', 'Lasts about', 'What that is like'], rows: [
        ['60°F', '7 years or more', 'A cool basement'],
        ['80°F', '3 years', 'A warm room'],
        ['100°F', '6 months', 'A garage or attic in summer'],
        ['120°F', '1 month', 'A closed car in the sun'],
      ], after: 'You may see charts online that promise 10 years or more. We use the lower numbers from the USDA, the US Navy and the Defense Logistics Agency, because guessing low is safer.' },
      { h: 'How to check an MRE before you eat it', lead: 'Do these in order.', kind: 'steps', items: [
        '<b>Look at the pouch.</b> Swollen, leaking, torn or badly dented? Throw it out without tasting it. Swelling can be a sign of botulism, a rare poisoning that can kill.',
        '<b>Work out how old it is</b> from the date code on the bag.',
        '<b>Think about the heat.</b> If it spent summers in a car, garage or attic, treat it as much older than the date says.',
        '<b>Check the heat sticker</b> if the case has one.',
        '<b>Open it and look.</b> Liquid that spurts out, a bad smell or mold means throw it out.',
        '<b>Not sure? Throw it out.</b> Never taste food to find out if it is safe.',
      ] },
      { h: 'How to read the date code', lead: 'Many MREs carry a 4-digit code instead of a normal date.', kind: 'plain', items: [
        '<b>The first digit is the year.</b> A 6 means a year ending in 6, such as 2026 or 2016.',
        '<b>The next three digits are the day of that year,</b> counted from January 1.',
        '<b>So 6150 is the 150th day of 2026,</b> which is May 30.',
        '<b>It is the day it was packed,</b> not the day it goes bad. Count forward from it using the table above.',
        '<b>The small packets inside have their own codes.</b> They are usually a little older than the bag.',
      ] },
      { h: 'What the heat sticker means', lead: 'Some cases have a round sticker, called a time-temperature indicator, that darkens with heat and time.', kind: 'plain', items: [
        '<b>Center lighter than the ring:</b> there is shelf life left. The lighter it is, the more is left.',
        '<b>Center the same shade as the ring:</b> it has reached the end of its expected life.',
        '<b>Center darker than the ring:</b> it is past it.',
        '<b>The sticker is a guide, not proof.</b> Still check every pouch.',
      ] },
      { h: 'How to store MREs so they last', kind: 'check', items: [
        ['Keep them cool: a basement or an inside closet', 'Below 80°F is good. Cooler is better.'],
        ['Keep them off the floor and away from outside walls', 'About 6 inches up keeps them dry and away from pests.'],
        ['Write the packed date on the case in big numbers', 'The code is easy to misread in the dark.'],
        ['Put new ones at the back and eat the oldest first', 'Use the case that got the hottest first.'],
        ['Check them twice a year, with the rest of your kit', 'It takes 5 minutes and saves a bad surprise.'],
      ] },
      { h: 'Mistakes to avoid', kind: 'dont', items: [
        'Don’t leave MREs in the car all year. One hot summer can use up most of their life.',
        'Don’t trust the date alone. It means little if the case got hot.',
        'Don’t taste one to see if it is still good.',
        'Don’t save an opened pouch for tomorrow. Eat wet food within 4 hours of opening.',
      ] },
    ],
    peeks: [['ration', 'How to make the food you have last.'], ['keep-food', 'How to keep other food for months with no fridge.'], ['food-cold', 'What to eat first when the power goes out.']],
    rows: ['store-water', 'sick', 'cook'],
    refs: ['prep:best-mres', 'prep:mre-guide', 'list:3-days', 'list:2-weeks', 'list:3-months', 'tool:food', 'tool:fridge'],
    lock: MRE_LOCK,
    faq: [
      ['How long do MREs last?', 'About 3 years at 80°F. They can last 7 years or more at 60°F, but only about 6 months at 100°F and about 1 month at 120°F.'],
      ['Do MREs expire?', 'Yes, but heat matters more than the date. The date is about quality. A cool, sealed MRE can be fine after it, and a hot one can be bad before it.'],
      ['Can you eat an expired MRE?', 'It may be fine if it was kept cool and the pouch is flat, sealed and undamaged. Throw it out if it is swollen, leaking or torn, smells bad, or sat in the heat. If you are not sure, throw it out.'],
      ['Can I keep MREs in my car?', 'Not all year. A closed car in the sun can pass 100°F, and at that heat MREs last months, not years. If you keep some in the car, swap them before and after summer.'],
      ['How do I read the date on an MRE?', 'Look for 4 digits. The first is the last digit of the year and the other three are the day of the year. 6150 means the 150th day of 2026, May 30. That is the day it was packed.'],
      ['Do MREs last longer in the fridge?', 'Cooler storage does make them last longer. For most homes, a cool closet or basement is enough, and it leaves the fridge free.'],
      ['How long is an MRE good after you open it?', 'Eat wet food, like the main dish, within 4 hours. Dry items like crackers keep for about 24 hours if you cover them.'],
      ['Do civilian MREs last as long as military ones?', 'Go by the maker’s date and storage advice. Most ready-to-eat packs are rated for 1 to 3 years when kept at 80°F or below.'],
    ],
    src: ['usdaShelf', 'navyMre', 'dlaMre', 'dlaCheck', 'dhsMeals', 'nwcg', 'dateCode'],
    inline: ['Remember what you stored', 'Last App keeps your prep lists on your iPhone, with every item you have ticked off, and they open with no signal.'],
    side: 'Last App keeps your prep lists and food guides on your iPhone, where they open with no power and no signal.',
  },

  // ---------- generators ----------
  {
    slug: 'what-size-generator-do-i-need',
    name: 'What size generator do I need?',
    sub: 'Tick what you want to run and get the watts',
    icon: 'engine',
    hue: 'blue',
    h1: 'What size generator do I need?',
    title: 'What Size Generator Do I Need? Calculator and Chart',
    desc: 'Tick what you want to run in a blackout and see the generator size you need, with a wattage chart for fridges, furnace fans, sump pumps, AC and more.',
    when: 'Work out the watts you need before you choose a generator, so it can start your fridge and you don’t carry more than you need.',
    intro: 'Generator size is measured in watts. You need two numbers. Running watts is what your things use all the time. Starting watts is the short extra push that anything with a motor, like a fridge or a pump, needs to start. A generator that covers the first but not the second will stall the moment the fridge kicks in.',
    answer: `Add up the running watts of everything you want on at the same time. Then add the starting watts of the one item with the biggest starting push. A fridge, some lights, phones and a furnace fan need about ${n0(up100(EX.run))} running watts and ${n0(up100(EX.start))} starting watts. Go 10 to 20 percent bigger so it isn’t always working flat out.`,
    nums: [[n0(WATTS.fridge[1]), 'running watts for a typical fridge'], [n0(WATTS.fridge[2]), 'extra watts to start it'], ['10 to 20%', 'spare room to add on top'], ['20 feet', 'keep a generator this far from the house']],
    blocks: [
      { h: 'Generator size calculator', id: 'calculator', kind: 'calc', calc: 'gen' },
      { h: 'Generator wattage chart', lead: 'Typical numbers. Yours may differ, so go by the label on the item itself.', kind: 'table', head: ['Item', 'Running watts', 'Extra to start'], rows: Object.values(WATTS).map(([t, run, start]) => [t, n0(run), start ? n0(start) : 'None']) },
      { h: 'What common setups need', lead: 'Each line adds to the one above it.', kind: 'table', head: ['What you run', 'Running watts', 'Starting watts'], rows: SETS.map(([t, ids]) => { const l = load(ids); return [t, n0(l.run), n0(l.start)]; }) },
      { h: 'How to work it out by hand', kind: 'steps', items: [
        '<b>List only what you need in a blackout.</b> A fridge, lights, phones and heat beat a TV and a dryer.',
        '<b>Find the watts on each label.</b> No watts? Multiply the volts by the amps. 120 volts × 5 amps is 600 watts.',
        '<b>Add up the running watts</b> of everything that will be on at once.',
        '<b>Add one starting number: the biggest.</b> Motors rarely start at the same moment, so you only count one.',
        '<b>Add 10 to 20 percent</b> so there is room to spare.',
        '<b>Match both numbers</b> to the generator’s label. The big number on the box is often the starting watts, so look for the running watts too.',
      ] },
      { h: 'How to get by with a smaller generator', kind: 'plain', items: [
        '<b>Take turns.</b> Run the fridge for a while, then unplug it and run the microwave.',
        '<b>Skip anything that makes heat with electricity.</b> Space heaters, water heaters and dryers use the most power.',
        '<b>Don’t run it all day.</b> A fridge holds its cold with the door shut, so a few hours at a time is enough. <a href="{food-cold}">How to keep food from spoiling</a>.',
        '<b>Start big motors first,</b> one at a time. Then plug in the small things.',
      ] },
      { h: 'Never do these', kind: 'dont', items: [
        'Never run a generator inside a house, garage, basement, shed or porch, even with the doors open. The fumes can kill.',
        'Never plug a generator into a wall socket. It sends power back down the lines and can kill a neighbor or a repair worker.',
        'Don’t go over the running watts. It can damage the generator and what is plugged in.',
        'Don’t use thin indoor extension cords. They overheat.',
      ] },
    ],
    peeks: [['generator', 'How to set it up and run it safely.'], ['food-cold', 'How to save food between generator runs.'], ['fuel', 'How to store gasoline, and how to spot bad fuel.']],
    rows: ['elec-safe', 'power', 'car-charge'],
    refs: ['prep:best-home-generators', 'prep:generator-for-power-outage', 'prep:power-outage-checklist', 'tool:fridge', 'sit:power'],
    lock: GEN_LOCK,
    faq: [
      ['What size generator do I need to run a refrigerator?', `Plan on about ${n0(WATTS.fridge[1])} running watts, plus ${n0(WATTS.fridge[2])} more for the moment it starts, so about ${n0(load(['fridge']).start)} starting watts. Newer fridges can need much less. Check the label.`],
      ['What size generator do I need for a sump pump?', `A 1/3 horsepower pump needs about ${n0(WATTS.sump3[1])} running watts and ${n0(load(['sump3']).start)} to start. A 1/2 horsepower pump needs about ${n0(WATTS.sump2[1])} running and ${n0(load(['sump2']).start)} to start.`],
      ['What will a 2,000-watt generator run?', 'Lights, phones, a laptop, a TV and some newer fridges. It may not start an older fridge, a pump or an air conditioner.'],
      ['What is the difference between running watts and starting watts?', 'Running watts is what a thing uses while it is on. Starting watts is the short extra push a motor needs for the first few seconds. A generator has to cover both.'],
      ['Can a generator run a whole house?', 'A large standby generator can. It is wired in by an electrician and starts by itself. A portable one runs the few things you need most.'],
      ['Can I run my furnace on a generator?', `The fan in a gas or oil furnace needs only about ${n0(WATTS.furnace[1])} watts to run, but most are wired into the house. An electrician needs to fit a transfer switch first. An electric furnace uses far more power than most portable generators can give.`],
      ['Is it bad to buy a generator that is too big?', 'It will work, but it burns more fuel, weighs more and is louder. In a long blackout, fuel is often the thing you run out of.'],
    ],
    src: ['eweb', 'hondaWatts', 'oldHouse', 'illinois', 'cpsc', 'esfi'],
    inline: ['Keep the safety steps where you can reach them', 'Last App has the generator, fuel and power outage guides saved on your iPhone, so they open in the dark with no Wi-Fi.'],
    side: 'Keep generator safety and power outage steps on your iPhone, where they open with no power and no internet.',
  },
  {
    slug: 'generator-for-power-outage',
    name: 'Generators for a power outage',
    sub: 'Which type fits your home, how much fuel and how to set it up',
    icon: 'power-off',
    hue: 'violet',
    h1: 'Generators for a power outage: which type do you need?',
    title: 'Generator for a Power Outage: Which Type Do You Need?',
    desc: 'Portable, inverter, standby or battery power station? What each one runs in a power outage, how much fuel it burns, and how to set one up safely.',
    when: 'How to pick the right kind of backup power for your home, and what else you need before the lights go out.',
    intro: 'You may not need a generator at all. If you only want lights, phones and a radio, batteries will do. A generator earns its place when you have a fridge full of food, a sump pump, a well, or a medical device that needs power. Pick the type first, then the size, then plan for fuel.',
    answer: 'For most homes, a portable inverter generator runs a fridge, lights and phones and is quieter and easier on fuel. A battery power station is the only kind that is safe indoors, but it runs out and needs recharging. A standby generator can run a whole house, but it has to be installed by a professional.',
    nums: [['4 types', 'to choose from'], ['20 feet', 'keep it this far from the house'], ['15 minutes', 'let it cool before you add fuel'], ['Nearly 100', 'people a year die in the US from portable generator fumes']],
    blocks: [
      { h: 'The four types, side by side', kind: 'table', words: true, head: ['Type', 'Good for', 'Watch out for'], rows: [
        ['Portable generator', 'Bigger jobs: a fridge, pumps and tools', 'Loud and thirsty. Outside only'],
        ['Inverter generator', 'Fridge, lights, phones, laptops. Quieter and uses less fuel', 'Small ones may not start a pump or AC. Outside only'],
        ['Battery power station', 'Phones, lights, a laptop, small devices. No fumes, so it can be used indoors', 'It runs out. You need sun, a car or grid power to refill it'],
        ['Home standby generator', 'The whole house. Starts by itself when the power fails', 'Wired in by a professional, and it needs natural gas or propane'],
      ] },
      { h: 'Which one do I need?', kind: 'plain', items: [
        '<b>Only phones, lights and a radio?</b> Power banks and a small power station are enough. <a href="{phone}">How to make your phone battery last</a>.',
        '<b>Live in an apartment?</b> A battery power station. There is no safe place to run an engine on a balcony.',
        '<b>A fridge and the basics?</b> An inverter generator, sized with the <a href="/prep/what-size-generator-do-i-need/">generator size calculator</a>.',
        '<b>A well, a sump pump or a furnace?</b> A larger portable generator, and an electrician to fit a transfer switch for anything wired into the house.',
        '<b>Someone at home needs powered medical equipment?</b> Ask the equipment maker what it needs, have two ways to power it, and plan where you would go if both fail.',
      ] },
      { h: 'How much fuel will it use?', lead: 'Two real examples, a small and a large inverter generator. The harder one works, the faster it drinks.', kind: 'table', head: ['Generator', 'Light use, 8 hours', 'Full power, 8 hours'], rows: [
        ['2,200 watts', `${((0.95 / 8.1) * 8).toFixed(1)} gallons`, `${((0.95 / 3.2) * 8).toFixed(1)} gallons`],
        ['7,000 watts', `${((5.1 / 16) * 8).toFixed(1)} gallons`, `${((5.1 / 6.4) * 8).toFixed(1)} gallons`],
      ], after: 'Gas stations need power too, so store some fuel before the storm. Gasoline starts to go bad in 3 to 6 months. Fire rules limit how much you can keep at home, so check with your local fire department.' },
      { h: 'What to have before the power goes out', kind: 'check', items: [
        ['A heavy outdoor extension cord for each big item', 'It has to reach from 20 feet outside. Thin indoor cords overheat.'],
        ['A carbon monoxide alarm on every floor, with batteries', 'You can’t see or smell the gas. Put one near where people sleep.'],
        ['Fuel in proper cans, with the date written on', 'Red is for gasoline. Keep it in a shed or shade, never in the house.'],
        ['Fuel stabilizer', 'Added while the fuel is fresh, it can stretch gasoline to a year or more.'],
        ['The right engine oil', 'Check the oil every day the generator runs.'],
        ['An open-sided cover made for generators', 'It has to stay dry, but it also needs open air.'],
        ['A transfer switch, if you want to power things wired into the house', 'An electrician has to fit it. It is the only safe way to connect a generator to your home’s wiring.'],
        ['A practice run on a calm day', 'Start it, plug in the fridge, and shut it down. Learn it in daylight, not in a storm.'],
      ] },
      { h: 'How to set it up safely', lead: 'The full guide has a picture for each step.', kind: 'steps', items: [
        '<b>Put it outside, at least 20 feet from the house.</b> That is about seven big steps.',
        '<b>Point the exhaust away</b> from every house, window, door and vent, yours and the neighbors’.',
        '<b>Keep it dry.</b> Use a dry, flat surface under an open-sided cover. Never run it in rain or with wet hands.',
        '<b>Check the oil and fill the tank</b> while the engine is cold.',
        '<b>Start it with nothing plugged in.</b> Let it run for a minute.',
        '<b>Plug in the fridge first,</b> then small things, using thick outdoor cords.',
        '<b>To stop,</b> unplug everything, then switch it off. Let it cool for 15 minutes before you add fuel. <a href="{generator}">How to run a generator safely</a>.',
      ] },
      { h: 'Never do these', kind: 'dont', items: [
        'Never run a generator inside a house, garage, basement, shed or porch, even with the doors open.',
        'Never plug a generator into a wall socket. It sends power back down the lines and can kill a neighbor or a repair worker.',
        'Don’t pour fuel into a hot or running generator. Spilled fuel on a hot engine catches fire.',
        'Don’t ignore a headache, dizziness, weakness or feeling sick near a running engine. Get everyone into fresh air right now.',
      ] },
    ],
    peeks: [['generator', 'Every step, with pictures.'], ['fuel', 'How to store gasoline, and how to spot bad fuel.'], ['solar-phone', 'Power that never runs out of fuel.']],
    rows: ['elec-safe', 'food-cold', 'car-charge'],
    refs: ['prep:best-home-generators', 'prep:what-size-generator-do-i-need', 'prep:power-outage-checklist', 'haz:hurricane', 'haz:winter', 'grid:what-to-do-if-the-power-grid-goes-down'],
    lock: GEN_LOCK,
    faq: [
      ['Do I need a generator for a power outage?', 'Not for a short one. Flashlights, power banks and a cooler get most homes through a day. A generator helps when you need to keep a fridge, a sump pump, a well or a medical device running.'],
      ['What is the best type of generator for a power outage?', 'For a fridge and the basics, an inverter generator. For an apartment, a battery power station. For a whole house, a standby generator put in by a professional.'],
      ['Can you run a generator in the garage with the door open?', 'No. Open doors and windows do not clear the fumes, and they can kill. Keep it outside, at least 20 feet from the house.'],
      ['How far should a generator be from the house?', 'At least 20 feet, about seven big steps, with the exhaust pointed away from every door, window and vent.'],
      ['Can I use a generator in the rain?', 'Not in the open. Keep it dry, under an open-sided cover made for generators, and never touch it with wet hands.'],
      ['How long can a generator run?', 'As long as you have fuel and follow the manual. A small inverter generator runs about 8 hours on a gallon at light use, and about 3 hours at full power. You can also run it a few hours at a time and rest it in between.'],
      ['Is a power station better than a generator?', 'It is safer and quieter, and you can use it indoors. But it holds a set amount of power. When it is empty, you need sun, a car or the grid to refill it.'],
      ['Do I need a transfer switch?', 'Only to power things wired into the house, like a furnace or a well pump. For a fridge, lights and phones, heavy outdoor extension cords are enough.'],
    ],
    src: ['cpsc', 'esfi', 'oldHouse', 'illinois', 'hondaSmall', 'hondaLarge', 'station'],
    inline: ['Keep the safety steps where you can reach them', 'Last App has the generator, fuel and power outage guides saved on your iPhone, so they open in the dark with no Wi-Fi.'],
    side: 'Keep generator safety and power outage steps on your iPhone, where they open with no power and no internet.',
  },

  // ---------- comparison pages ----------
  // These two name brands. Rules: published specs only, say plainly that we have not tested them, no prices, no star scores.
  // THE DAY LAST APP SELLS OR EARNS FROM ANY OF THESE, change the "How we chose" block on both pages and label our own product as ours.
  {
    slug: 'best-mres',
    name: 'Best MREs compared',
    sub: 'Five brands by calories, weight, heater and shelf life',
    icon: 'food-apple',
    hue: 'orange',
    h1: 'Best MREs you can buy: 5 brands compared',
    title: 'Best MREs You Can Buy: 5 Brands Compared',
    desc: 'Five MRE brands civilians can buy, compared by calories per meal, case weight, heater and shelf life, with a pick for each kind of emergency kit.',
    when: 'Which MRE brand fits your kit, by the numbers the makers and sellers publish.',
    intro: 'Military MREs are not made for stores, but several companies make the same kind of meal for the public. They look alike and differ where it counts: calories, weight, how many menus are in a case and whether a heater comes with it. We compared five you can buy today.',
    answer: 'For most homes, Meal Kit Supply is the closest to a military MRE: about 1,250 calories, 12 different menus and a heater in every meal. XMRE 1300XT has the most calories, at 1,300 to 1,500. My Patriot Supply has one of the lightest cases. MRE STAR gives the clearest shelf life. Whichever you choose, check the packed date first.',
    nums: [['5 brands', 'compared'], ['1,060 to 1,500', 'calories in one meal'], ['12', 'meals in every case here'], ['15 to 22 lb', 'a case, where the seller lists it']],
    blocks: [
      { h: 'MRE brands side by side', lead: 'For one meal, from a 12-meal case.', kind: 'table', words: true, head: ['Brand', 'Calories', 'Heater', 'Shelf life'], rows: [
        ['Meal Kit Supply', 'About 1,250', 'Yes', '5 years at 70°F or cooler'],
        ['XMRE 1300XT', '1,300 to 1,500', 'Sold with or without', '3 years or more'],
        ['My Patriot Supply', 'About 1,200', 'Yes', 'Up to 3 years'],
        ['MRE STAR', '1,100 to 1,300', 'Yes', '3 years at 80°F'],
        ['Sopakco Sure-Pak', 'About 1,060', 'Sold with or without', 'Not listed. Ask for the packed date'],
        ['US military MRE', 'About 1,250', 'Yes', '3 years at 80°F'],
      ], after: 'The military MRE is there to compare against. The government sells it only to the armed forces and approved agencies.' },
      { h: 'Our picks', kind: 'picks', items: [
        ['Best for most homes', 'Meal Kit Supply', 'Closest to the real thing: about 1,250 calories, 12 different main dishes in a case and a heater in each meal. The case is the heaviest here, at about 22 pounds.'],
        ['Most calories', 'XMRE 1300XT', '1,300 to 1,500 calories a meal, in a case of about 17 pounds. Good for hard work or cold weather. A case has 6 menus, and some versions come without a heater.'],
        ['Best light case with heaters', 'My Patriot Supply MRE Case Pack', 'About 1,200 calories a meal and 15 pounds a case, with a heater in each meal. You get 6 kinds, and they pick which.'],
        ['Clearest shelf life', 'MRE STAR', 'The maker gives a plain best-by rule: 3 years from the day it was made, kept at 80°F. Each meal has a heater and 1,100 to 1,300 calories.'],
        ['From a military supplier', 'Sopakco Sure-Pak', 'Sopakco also makes MREs for the US military. These run a little smaller, at about 1,060 calories, so count calories and not bags.'],
      ] },
      { h: 'How we chose', kind: 'plain', items: [
        '<b>We compared published numbers.</b> Calories, weight, heaters and shelf life come from the makers, sellers and MREInfo, checked in December 2026.',
        '<b>We have not taste-tested them.</b> Buy one or two meals before you buy a case.',
        '<b>Nobody paid to be on this page,</b> and we earn nothing if you buy one.',
        '<b>Recipes and packs change.</b> Trust the label on the case over any list, including this one.',
      ] },
      { h: 'Which one fits your kit?', kind: 'plain', items: [
        '<b>Staying home for a few days:</b> pick more menus, so nobody gets sick of the same meal.',
        '<b>A bag you have to carry:</b> look at calories per pound, and take two or three meals, not a case.',
        '<b>Hard work or cold weather:</b> pick more calories, or plan on 3 meals a day.',
        '<b>Someone who needs less salt:</b> Sopakco also makes a reduced-sodium version. Check the label.',
        '<b>Long storage:</b> no MRE is good at this. Look at freeze-dried food. <a href="/prep/mre-shelf-life/">How long MREs last</a>.',
      ] },
      { h: 'Before you buy a case', kind: 'check', items: [
        ['Ask for the packed date', 'A new case matters more than the brand. Avoid sellers who won’t tell you.'],
        ['Check whether heaters are included', 'Some brands sell the same case both ways.'],
        ['Read the calories per meal', 'Lighter lines from the same brand can have hundreds fewer.'],
        ['Look for real menus and ingredients', 'You need them for allergies, and for picky eaters.'],
        ['Be careful with “military surplus”', 'You can’t tell how hot it got in storage.'],
      ] },
    ],
    peeks: [['ration', 'How to make the food you have last.'], ['store-water', 'Food is half the job. This is the other half.'], ['cook', 'For warm meals when the stove is dead.']],
    rows: ['keep-food', 'food-cold', 'water'],
    refs: ['prep:mre-guide', 'prep:mre-shelf-life', 'prep:bug-out-bag-list', 'list:3-days', 'tool:food'],
    lock: MRE_LOCK,
    faq: [
      ['What is the best MRE you can buy?', 'For most homes, Meal Kit Supply: about 1,250 calories, 12 different main dishes in a case and a heater in each meal. For the most calories, XMRE 1300XT.'],
      ['Which MRE has the most calories?', 'Of the five we compared, XMRE 1300XT, with 1,300 to 1,500 calories a meal. A US military MRE averages about 1,250.'],
      ['Which MREs come with a heater?', 'Meal Kit Supply, My Patriot Supply and MRE STAR include one with each meal. XMRE and Sopakco Sure-Pak are sold with or without, so check before you buy.'],
      ['Are civilian MREs the same as military MREs?', 'They are close. Some come from the same companies and use similar food. Calories, menus and extras differ from brand to brand.'],
      ['Which MRE brand lasts the longest?', 'Meal Kit Supply lists 5 years at 70°F or cooler, and most others list about 3 years. The storage temperature matters more than the brand.'],
      ['Are Eversafe and APack MREs still made?', 'MREInfo lists Wornick Eversafe as discontinued and Ameriqual APack as largely unavailable. If you see a case for sale, it may be old, so check the date.'],
    ],
    src: ['mksFaq', 'mreCompare', 'xmreSheet', 'xmreStore', 'mps', 'mreStar', 'surePak', 'dlaMre', 'navyMre'],
    inline: ['Food is one part of being ready', 'Last App saves its prep lists, first aid steps and your maps on your iPhone, so they open with no power, no Wi-Fi and no cell service.'],
    side: 'Last App sizes your food and water list for your household and keeps it on your iPhone, with no signal needed.',
  },
  {
    slug: 'best-home-generators',
    name: 'Best home generators compared',
    sub: 'Six picks for a power outage, from a quiet small one to the whole house',
    icon: 'engine',
    hue: 'blue',
    h1: 'Best home generators for a power outage: 6 compared',
    title: 'Best Home Generators for Power Outages: 6 Compared',
    desc: 'Six home generators compared by running watts, starting watts, run time and weight: small and quiet, dual fuel, whole house, and one safe to use indoors.',
    when: 'Which generator fits your home, by the watts, run time and weight the makers publish.',
    intro: 'The best generator is the smallest one that starts everything you need. Bigger ones burn more fuel and are harder to move. So work out your watts first, then find the match below. We picked one for each kind of home, not six that do the same job.',
    answer: 'For a fridge, lights and a furnace fan, the Westinghouse iGen5000DFcv fits most homes: 3,900 running watts, two kinds of fuel and a shutoff for deadly fumes. For pumps and big loads, the Westinghouse WGen9500DFc. For the whole house, a Generac 24 kW standby. For an apartment, a battery power station like the EcoFlow DELTA Pro 3.',
    nums: [['1,800 to 24,000', 'running watts, smallest to largest'], ['3,100', 'starting watts for a fridge, lights and phones'], ['20 feet', 'keep an engine this far from the house'], ['1 of 6', 'is safe to use indoors']],
    blocks: [
      { h: 'Generators side by side', lead: 'Watts on gasoline, unless it says otherwise.', kind: 'table', words: true, head: ['Model', 'Running / starting watts', 'Run time', 'Weight'], rows: [
        ['Westinghouse iGen5000DFcv', '3,900 / 5,000', '18 hours', '106 lb'],
        ['Champion 4500 dual fuel (201531)', '3,250 / 4,500', '10 hours', '52 lb'],
        ['Honda EU2200i', '1,800 / 2,200', '8 hours', '47 lb'],
        ['Westinghouse WGen9500DFc', '9,500 / 12,500', 'Up to 12 hours', '212 lb'],
        ['Generac 24 kW standby', '24,000 on propane, 22,500 on natural gas', 'As long as the gas flows', '461 lb'],
        ['EcoFlow DELTA Pro 3 (battery)', '4,000 / 8,000', 'Holds 4,096 watt-hours', '114 lb'],
      ], after: 'Run times are for one tank. For the first three, that is at a quarter of full power, and it drops fast as you plug in more.' },
      { h: 'Our picks', kind: 'picks', items: [
        ['Best for most homes', 'Westinghouse iGen5000DFcv', 'Enough to start a typical fridge and run lights, phones and a furnace fan. Runs on gasoline or propane, is quiet for its size, and shuts itself off if carbon monoxide builds up.'],
        ['Best to carry', 'Champion 4500-watt dual fuel inverter (201531)', 'The same starting push as much heavier models, at 52 pounds. Runs on gasoline or propane, with a carbon monoxide shutoff. It is louder than the closed-in ones.'],
        ['Best small and quiet', 'Honda EU2200i', 'Light, quiet and easy on fuel: about 8 hours on under a gallon at light use. Good for lights, phones, a laptop and some newer fridges. It may not start an older fridge or a pump.'],
        ['Best for pumps and big loads', 'Westinghouse WGen9500DFc', 'Has 240-volt outlets and one ready for a transfer switch, which well pumps and wired-in circuits need. It is loud, burns a lot of fuel and weighs 212 pounds.'],
        ['Best for the whole house', 'Generac 24 kW home standby', 'Sits outside like an AC unit, runs on natural gas or propane and starts by itself. A professional has to install it, so plan well before storm season.'],
        ['Best for indoors and apartments', 'EcoFlow DELTA Pro 3', 'A big battery, not an engine, so there are no fumes. It can start a fridge and keep a newer one cold for about a day. Then you have to recharge it from the wall, the sun or a generator.'],
      ] },
      { h: 'How we chose', kind: 'plain', items: [
        '<b>We compared published specs.</b> Watts, run time and weight come from the makers and stores, checked in December 2026.',
        '<b>We have not run these ourselves.</b> For hands-on tests, read a testing lab like Consumer Reports before you spend.',
        '<b>Nobody paid to be on this page,</b> and we earn nothing if you buy one.',
        '<b>We left out engines with no carbon monoxide shutoff</b> when the maker sells the same model with one.',
      ] },
      { h: 'Check for recalls first', lead: 'Some generators and power stations have been recalled for fire risk.', kind: 'plain', items: [
        '<b>Generac portable generators:</b> about 149,000 sold from May 2025 to February 2026 were recalled in April 2026 for leaking fuel. The home standby above is a different product.',
        '<b>EcoFlow Delta Max 2000:</b> an older power station, recalled for overheating. It is not the DELTA Pro 3.',
        '<b>Honda EU2200i:</b> some older units were recalled in 2019 and 2020. Check the serial number if you buy a used one.',
        '<b>Before you buy any model,</b> new or used, search its name at cpsc.gov/recalls.',
      ] },
      { h: 'Before you buy', kind: 'check', items: [
        ['Work out your watts', 'Use the generator size calculator, then add 10 to 20 percent.'],
        ['Look for a carbon monoxide shutoff', 'It turns the engine off when fumes build up. You still have to keep it 20 feet from the house.'],
        ['Choose your fuel', 'Propane keeps for years. Gasoline starts to go bad in 3 to 6 months. Dual fuel gives you both.'],
        ['Make sure you can move it', 'Over 100 pounds takes two people or good wheels.'],
        ['Plan for a transfer switch if anything is wired in', 'Furnaces and well pumps need one, fitted by an electrician.'],
        ['Buy before storm season', 'Stores sell out when a storm is on the way.'],
      ] },
      { h: 'Never do these', kind: 'dont', items: [
        'Never run a generator inside a house, garage, basement, shed or porch, even with the doors open. A shutoff does not make it safe.',
        'Never plug a generator into a wall socket. It sends power back down the lines and can kill a neighbor or a repair worker.',
      ] },
    ],
    peeks: [['generator', 'How to set it up and run it safely.'], ['fuel', 'How to store gasoline, and how to spot bad fuel.'], ['food-cold', 'How to save food between generator runs.']],
    rows: ['elec-safe', 'power', 'solar-phone'],
    refs: ['prep:what-size-generator-do-i-need', 'prep:generator-for-power-outage', 'prep:power-outage-checklist', 'haz:hurricane', 'haz:winter'],
    lock: GEN_LOCK,
    faq: [
      ['What is the best generator for home use?', 'For a fridge, lights and a furnace fan, a 4,000 to 5,000-watt inverter generator like the Westinghouse iGen5000DFcv. For a whole house, a standby generator like the Generac 24 kW, put in by a professional.'],
      ['What is the best generator for an apartment?', 'A battery power station, such as the EcoFlow DELTA Pro 3 or a smaller one. It has no fumes, so it can be used indoors. Never run an engine on a balcony.'],
      ['What is the best small generator for a power outage?', 'The Honda EU2200i is light and quiet. The Champion 4500-watt dual fuel weighs only a few pounds more and gives about twice the starting watts.'],
      ['Is dual fuel worth it?', 'For emergencies, yes. If gas stations have no power, you can run on propane, and propane keeps for years. You get a little less power on propane.'],
      ['Which generators shut off for carbon monoxide?', 'Of the engines here, both Westinghouse models, the Champion and the current Honda EU2200i have a sensor that stops the engine. It is a backup, not a reason to run one near the house.'],
      ['Do I need a 240-volt generator?', 'Only for things like a well pump, a large AC or an electric water heater. A fridge, lights, phones and most furnace fans use 120 volts.'],
    ],
    src: ['wIgen', 'championGen', 'hondaSmall', 'wGen', 'generac', 'ecoflow', 'ecoflowRei', 'cpscGenerac', 'cpscEcoflow', 'cpscHonda'],
    inline: ['Keep the safety steps where you can reach them', 'Last App has the generator, fuel and power outage guides saved on your iPhone, so they open in the dark with no Wi-Fi.'],
    side: 'Keep generator safety and power outage steps on your iPhone, where they open with no power and no internet.',
  },
];
