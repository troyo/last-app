// Extra "Get ready" checklist pages: bug out bag, emergency preparedness, power outage and prepper checklists.
//
// Why: the December 2026 SEO audit found these searches are common and easy to rank for (bug out bag list,
// emergency preparedness checklist, power outage checklist, prepper checklist), and the site had no page for them.
//
// Rules for this writing:
// - Every fact comes from the app's own guides and prep lists, or from a source listed in `src` below.
//   No new medical advice. No prices. No personal names.
// - Plain words for beginners. No "just call 911": these pages assume the power or the phones may be down.
// - Last App is named only where it truly helps (saved maps, offline guides, prep lists), never as a sales block.
// - `{id}` in a step is swapped for that guide's address by the build; `{app}` is the App Store link.
//   Links to other site pages are written as plain paths and checked by the build.
// - Never type a count of guides or list items. The prepper checklist reads its items from the app's own lists.
//
// Block kinds: steps (numbered, HTML allowed), plain (dots, HTML allowed), dont (red, HTML allowed),
// check (tick boxes: plain text, or [text, why] for a line with a reason under it).

export const PREP_SRC = {
  readyKit: { by: 'Ready.gov (FEMA)', title: 'Build a kit', url: 'https://www.ready.gov/kit' },
  readyPlan: { by: 'Ready.gov (FEMA)', title: 'Make a plan', url: 'https://www.ready.gov/plan' },
  readyWater: { by: 'Ready.gov (FEMA)', title: 'Water', url: 'https://www.ready.gov/water' },
  readyPower: { by: 'Ready.gov (FEMA)', title: 'Power outages', url: 'https://www.ready.gov/power-outages' },
  readyMoney: { by: 'Ready.gov (FEMA)', title: 'Financial preparedness', url: 'https://www.ready.gov/financial-preparedness' },
  readyEvac: { by: 'Ready.gov (FEMA)', title: 'Evacuation', url: 'https://www.ready.gov/evacuation' },
  readyFires: { by: 'Ready.gov (FEMA)', title: 'Home fires', url: 'https://www.ready.gov/home-fires' },
  readyAlerts: { by: 'Ready.gov (FEMA)', title: 'Emergency alerts', url: 'https://www.ready.gov/alerts' },
  redCrossKit: { by: 'American Red Cross', title: 'Survival kit supplies', url: 'https://www.redcross.org/get-help/how-to-prepare-for-emergencies/survival-kit-supplies.html' },
  cdcPower: { by: 'Centers for Disease Control and Prevention (CDC)', title: 'What to do to protect yourself during a power outage', url: 'https://www.cdc.gov/natural-disasters/response/what-to-do-protect-yourself-during-a-power-outage.html' },
  foodSafety: { by: 'FoodSafety.gov', title: 'Food safety during a power outage', url: 'https://www.foodsafety.gov/food-safety-charts/food-safety-during-power-outage' },
};

const CO_DONT = 'Never run a generator, grill or camp stove indoors or in a garage. The fumes can kill.';

export const PREP_PAGES = [
  // ---------- bug out bag ----------
  {
    slug: 'bug-out-bag-list',
    name: 'Bug out bag list',
    sub: 'What to pack in a go bag you can grab and carry',
    icon: 'bag-personal',
    hue: 'coral',
    h1: 'Bug out bag list: what to pack in a go bag',
    title: 'Bug Out Bag List: What to Pack in a Go Bag',
    desc: 'A bug out bag list for a fire, flood or evacuation order: 3 days of water and food, light, radio, first aid, medicine, papers, cash and warm clothes.',
    when: 'A bag packed and waiting by the door, so you can leave in minutes when a fire, flood or evacuation order comes.',
    intro: 'A bug out bag, also called a go bag or grab bag, is a 3-day emergency kit you can carry. It is not for living in the woods. It is for getting your family out fast and getting through the first days somewhere else: a shelter, a friend’s house or a motel. Pack one for each person, keep it light enough to carry, and put it where you can grab it on the way out.',
    answer: 'Pack enough for 3 days away from home: water and food that needs no cooking, a flashlight, a battery or hand-crank radio, a first aid kit, 7 days of any prescription medicine, copies of your papers, cash in small bills, a phone charger, warm clothes and sturdy shoes. One bag for each person, light enough to carry.',
    nums: [['3 days', 'what a go bag should cover'], ['1 gallon', 'of water per person, per day'], ['7 days', 'of prescription medicine'], ['1 bag', 'for each person, kept by the door']],
    blocks: [
      { h: 'Water and food', kind: 'check', items: [
        ['Water: 1 gallon per person per day, or as much as you can carry', '3 days of water for one person weighs about 25 pounds. If that is too heavy to carry, take some and pack a way to make more safe.'],
        ['A way to make water safe: a water filter, or plain unscented bleach', 'Streams and taps may not be safe after a disaster. See how to make water safe to drink.'],
        ['3 days of food that needs no cooking: bars, nuts, peanut butter, crackers, dried fruit', 'Pick food your family already eats, and swap it out once a year.'],
        ['A manual can opener, if you pack cans', 'The one thing people forget.'],
      ] },
      { h: 'Light, power and news', kind: 'check', items: [
        ['A flashlight or headlamp, with spare batteries', 'Headlamps leave both hands free.'],
        ['A battery or hand-crank radio', 'When phones are down, radio is how you hear where shelters, water and help are. In the US, get one with the NOAA weather band.'],
        ['Your phone, a charger and a charged power bank', 'With saved maps and guides, a phone still helps with no signal. Low Power Mode and Airplane Mode make a charge last.'],
        ['A whistle', 'It carries much farther than a shout. Three blasts means “I need help”.'],
      ] },
      { h: 'First aid and health', kind: 'check', items: [
        ['A first aid kit', 'At least bandages, gauze, tape, antiseptic wipes, tweezers and gloves.'],
        ['7 days of any prescription medicine, and a written list of it', 'Pharmacies may be closed or far away. The list helps a doctor replace it.'],
        'Glasses or contacts, hearing aid batteries and any medical supplies you use every day',
        'Pain reliever, anti-diarrhea medicine and any allergy medicine',
        ['Masks (N95 or dust masks)', 'For smoke, ash and dust.'],
        'Soap, hand sanitizer, wet wipes, toilet paper and trash bags',
      ] },
      { h: 'Clothes and shelter', kind: 'check', items: [
        ['A change of clothes, a warm layer and rain gear', 'Wet and cold is dangerous, even in warm places.'],
        ['Sturdy shoes', 'After a storm, fire or quake the ground can be covered in glass and nails.'],
        'An emergency blanket, or a blanket or sleeping bag',
        'Work gloves',
      ] },
      { h: 'Tools', kind: 'check', items: [
        'A multi-purpose tool or knife',
        'A lighter or waterproof matches',
        'Duct tape',
        'Spare car and house keys',
      ] },
      { h: 'Papers, money and plans', kind: 'check', items: [
        ['Copies of ID, insurance and medical information, in a waterproof bag', 'You will need them for aid, insurance claims and getting medicine replaced.'],
        ['Cash in small bills', 'Card machines and ATMs need power and internet, and nobody may be able to make change.'],
        ['Family and emergency phone numbers, written on paper', 'If your phone dies, you won’t remember them.'],
        ['A paper map of your area, with your routes and meeting place marked', 'For when your phone is dead or has no signal.'],
      ] },
      { h: 'For children, babies and pets', lead: 'Add these if they apply to your family.', kind: 'check', items: [
        'Baby formula or food, bottles, diapers and wipes',
        'A small toy, book or game for each child',
        'Pet food, water and a leash or carrier',
      ] },
      { h: 'How to pack and keep it', kind: 'steps', items: [
        '<b>Use a backpack for each person</b> who can carry one. Then nobody has to come back for the bag.',
        '<b>Keep it by the door,</b> in a hall closet or in the car, and make sure everyone knows where it is.',
        '<b>Keep a smaller kit in the car and at work,</b> because you may not be home when it happens.',
        '<b>Check it twice a year.</b> Swap out old food and water, test the flashlight, and update medicine and papers.',
        '<b>Save your maps and guides on your phone now,</b> while you have signal. An app like <a href="{app}" data-cta="text">Last App</a> keeps first aid steps, disaster plans and a map of your town on your iPhone, and they open with no signal.',
      ] },
      { h: 'When you have to leave', lead: 'Leave early, not late.', kind: 'steps', items: [
        '<b>Go now</b> if you are told to, or if you see flames, rising water or smell gas. Things can be replaced.',
        '<b>Grab the bags,</b> then water, medicine, phones and chargers.',
        '<b>Take pets,</b> with their food and a leash or carrier.',
        '<b>If there is time and you know how,</b> turn off the gas, water and power.',
        '<b>Leave a note on the door</b> saying where you went and when.',
        '<b>Take roads you know.</b> Never drive or walk through moving water.',
      ] },
      { h: 'Mistakes to avoid', kind: 'dont', items: [
        'Don’t pack so much that you can’t carry it. A bag left behind helps nobody.',
        'Don’t count on your phone alone. Write numbers down and carry a paper map.',
        'Never drive or walk through moving water.',
        'Don’t wait to see how bad it gets. Leaving late is how people get trapped.',
      ] },
    ],
    peeks: [['water', 'How to make water safe once your bottles run out.'], ['signal', 'How to get seen or heard with no phone.'], ['bleeding', 'The first aid to know before you need it.']],
    rows: ['lost', 'shelter', 'find-way', 'wound'],
    links: [['/help/need-to-leave/', 'exit-run', 'coral', 'Need to leave: how to evacuate fast', 'What to do in order when you have to go'], ['/prep/3-day-emergency-kit/', 'calendar-today', 'green', '72-hour kit checklist for home', 'The 3-day kit to keep at home']],
    lock: ['Every step and picture for these guides, saved offline', 'A prep list sized for your household', 'Offline maps and a compass, with walking directions to shelters and hospitals', 'Tick items off as you pack, saved on your phone'],
    faq: [
      ['What is a bug out bag?', 'A bag packed with what you need for about 3 days away from home, ready to grab when you have to leave fast. It is also called a go bag, grab bag or 72-hour bag.'],
      ['Is a bug out bag the same as a 72-hour kit?', 'Close. Both cover about 3 days. A 72-hour kit can be a box or bin kept at home. A bug out bag is the version you can carry out the door, so it needs to be lighter.'],
      ['How much water should I pack in a go bag?', 'The guideline is 1 gallon per person per day. For 3 days that is about 25 pounds, which is a lot to carry. Pack what you can carry, and add a water filter or plain unscented bleach so you can make more water safe.'],
      ['How much medicine should go in a bug out bag?', 'The American Red Cross suggests a 7-day supply of any prescription medicine, plus a written list of what you take and the doses.'],
      ['Where should I keep my bug out bag?', 'By the door, in a hall closet or in the car, where you can grab it on the way out. Make sure everyone in the house knows where it is.'],
      ['How often should I check my bug out bag?', 'About twice a year. Swap out food and water that is getting old, test the flashlight and batteries, and update medicine and papers.'],
    ],
    src: ['redCrossKit', 'readyKit', 'readyEvac', 'readyWater'],
    side: 'Keep the evacuation steps and a map of your town on your iPhone, where they open with no signal.',
  },

  // ---------- emergency preparedness ----------
  {
    slug: 'emergency-preparedness-checklist',
    name: 'Emergency preparedness checklist',
    sub: 'Plan, kit, home and skills, in one list',
    icon: 'clipboard-check',
    hue: 'green',
    h1: 'Emergency preparedness checklist for your family',
    title: 'Emergency Preparedness Checklist for Families',
    desc: 'An emergency preparedness checklist for your family: know your risks, make a plan, build a kit, make your home safer and learn the skills that save lives.',
    when: 'Everything a household needs to be ready for a storm, a blackout or an order to leave, in one list you can work through a little at a time.',
    intro: 'Being prepared is not about buying a lot of gear. It is a short list of jobs: know what can happen where you live, agree on a plan, gather supplies, make your home safer and learn a few skills. Most of it costs nothing. Do one section a week and in a month your family is ahead of most homes.',
    answer: 'Know which disasters can hit your area and how you will get alerts. Make a family plan with a meeting place and an out-of-town contact. Build a 3-day kit at home and a go bag you can carry. Learn where your gas, water and power shut-offs are. Learn to stop bleeding and do CPR.',
    nums: [['3 days', 'of supplies to start with'], ['2 weeks', 'of supplies to aim for at home'], ['2 places', 'to meet: near home and out of the area'], ['Twice a year', 'check your kit and practice the plan']],
    blocks: [
      { h: '1. Know your risks', kind: 'check', items: [
        ['Find out which disasters can happen where you live', 'Hurricanes, tornadoes, earthquakes, wildfires, floods, winter storms or heat waves. Each one needs a slightly different plan.'],
        ['Sign up for local emergency alerts, and turn on emergency alerts on your phone', 'Alerts give you the minutes that matter.'],
        ['Know your evacuation routes, and a second way out', 'Roads close. Know two ways out of your area.'],
      ] },
      { h: '2. Make a family plan', kind: 'check', items: [
        ['Agree on two meeting places: one near home and one outside the neighborhood', 'If phones are down you can’t call each other. It costs nothing and matters more than most gear.'],
        ['Pick one out-of-town contact everyone checks in with', 'After a disaster it is often easier to reach someone far away than someone across town.'],
        ['Write important phone numbers on paper for everyone', 'If a phone dies, nobody remembers the numbers.'],
        'Plan for pets, babies, older family members and anyone with medical needs',
        'Practice the plan, and talk it through with children',
      ] },
      { h: '3. Build your kits', kind: 'check', items: [
        ['A 3-day kit at home: water, food, light, radio, first aid, medicine', 'Start here. See the 72-hour kit checklist.'],
        ['A go bag for each person that you can carry', 'See the bug out bag list.'],
        'A small kit in the car',
        ['Then build toward 2 weeks of supplies at home', 'Enough to ride out a long outage without the shops.'],
      ] },
      { h: '4. Make your home safer', kind: 'check', items: [
        ['Find your gas, water and power shut-offs, and keep a wrench or pliers by them', 'A broken gas line can burn a house down and a broken pipe can flood it. Find them while it is calm.'],
        'Smoke alarms on every floor, with working batteries',
        ['A battery carbon monoxide alarm', 'People turn to stoves, fires and generators in an outage, and the fumes have no smell.'],
        'A fire extinguisher, and everyone knows where it is',
      ] },
      { h: '5. Papers and money', kind: 'check', items: [
        'Copies of ID, insurance, medical information and bank details in a waterproof bag',
        ['Some cash at home, mostly in small bills', 'Cards and ATMs need power and internet.'],
        'Photos of your home and belongings, for insurance',
      ] },
      { h: '6. Learn the skills that save lives', kind: 'plain', items: [
        '<b>Stop bad bleeding.</b> It can be over in minutes. <a href="{bleeding}">How to stop bad bleeding</a>.',
        '<b>CPR.</b> When someone is not breathing, you are their only chance. <a href="{cpr}">How to do CPR</a>.',
        '<b>Choking.</b> <a href="{choking}">What to do when someone is choking</a>.',
        '<b>Safe water.</b> <a href="{water}">How to make water safe to drink</a>.',
        '<b>Take a hands-on class</b> in first aid and CPR if you can. It is the best way to learn.',
      ] },
      { h: '7. Get your phone ready to work offline', kind: 'steps', items: [
        '<b>Save a map of your town</b> while you have signal, so you can find hospitals and shelters with no service.',
        '<b>Save the guides you may need.</b> <a href="{app}" data-cta="text">Last App</a> keeps first aid steps, disaster plans and prep lists on your iPhone, and they open in Airplane Mode.',
        '<b>Test it.</b> Turn on Airplane Mode and open the app. If it works now, it will work when the towers are down.',
      ] },
    ],
    peeks: [['bleeding', 'The first skill to learn. It can be over in minutes.'], ['store-water', 'The supply that matters most.'], ['power', 'What to do the moment the lights go out.']],
    rows: ['cpr', 'choking', 'water', 'food-cold'],
    links: [['/prep/bug-out-bag-list/', 'bag-personal', 'coral', 'Bug out bag list', 'What to pack in a go bag'], ['/prep/3-day-emergency-kit/', 'calendar-today', 'green', '72-hour kit checklist', 'The 3-day kit to keep at home'], ['/disasters/', 'weather-lightning-rainy', 'blue', 'Disaster guides', 'Before, during and after each disaster']],
    lock: ['A prep list sized for your household and your area', 'Disaster plans for where you live, saved offline', 'Offline maps and a compass, with walking directions to hospitals and shelters', 'Tick items off as you go, saved on your phone'],
    faq: [
      ['What are the basics of emergency preparedness?', 'Four things: know which disasters can hit your area, make a family plan, build a kit of supplies, and learn a few skills like stopping bleeding and CPR.'],
      ['What should be on an emergency preparedness checklist?', 'Alerts and evacuation routes, a family meeting place and out-of-town contact, a 3-day kit and a go bag, your gas, water and power shut-offs, smoke and carbon monoxide alarms, copies of papers, some cash and basic first aid skills.'],
      ['How much water should a family store?', '1 gallon per person per day. Start with 3 days, so 12 gallons for a family of four, and build toward 2 weeks.'],
      ['Where do I start if I have nothing?', 'With what costs nothing: pick a meeting place, write down phone numbers and find your shut-offs. Then fill clean bottles with tap water and gather the flashlights you already own.'],
      ['How often should I review my plan and kit?', 'About twice a year. Swap out old food and water, test flashlights and alarms, and update medicine and papers.'],
    ],
    src: ['readyPlan', 'readyKit', 'readyAlerts', 'redCrossKit', 'readyMoney', 'readyFires'],
    side: 'Keep your plans, prep lists and first aid steps on your iPhone, where they open with no signal.',
  },

  // ---------- power outage ----------
  {
    slug: 'power-outage-checklist',
    name: 'Power outage checklist',
    sub: 'Before, during and after a blackout',
    icon: 'power-off',
    hue: 'violet',
    h1: 'Power outage checklist: before, during and after',
    title: 'Power Outage Checklist: Before, During and After',
    desc: 'A power outage checklist: what to have ready, what to do in the first hour, how to keep food safe and what to check when the power comes back.',
    when: 'What to have ready before the lights go out, and what to do, in order, when they do.',
    intro: 'Most power outages end within a few hours, but storms and grid failures can last days. The first hour matters most: you protect your water, your food and your phone battery, and you keep your home safe from fire and fumes. This checklist covers what to get ready now and what to do when it happens.',
    answer: 'Have flashlights, a battery radio, charged power banks, water and no-cook food ready. When the power goes out, keep the fridge and freezer shut, fill containers with water, unplug electronics and use flashlights, not candles. Never run a generator, grill or camp stove indoors.',
    nums: [['4 hours', 'a closed fridge keeps food safe'], ['2 days', 'a full freezer stays frozen, door shut'], ['1 gallon', 'of water per person, per day'], ['20 feet', 'keep a generator this far from the house']],
    blocks: [
      { h: 'Get these ready now', kind: 'check', items: [
        ['A flashlight or headlamp for each person, with spare batteries', 'Flashlights are safer than candles, which start many house fires in blackouts.'],
        ['A battery or hand-crank radio', 'For news when phones and internet are down.'],
        'Charged power banks and phone cables',
        ['Water: 1 gallon per person per day, for at least 3 days', 'City water can lose pressure in a long outage.'],
        'Food for 3 days that needs no cooking, and a manual can opener',
        ['A cooler, and frozen water bottles or ice packs in the freezer', 'They keep the freezer cold longer and fill the cooler when you need it.'],
        ['A battery carbon monoxide alarm', 'Stoves, fires and generators make fumes with no smell.'],
        'Some cash in small bills',
        'Keep the car’s fuel tank at least half full',
        ['A plan for anyone who uses a powered medical device or medicine that must stay cold', 'Sort it out before the outage, not on day three.'],
      ] },
      { h: 'The first hour', lead: 'Do these in order.', kind: 'steps', items: [
        '<b>Use flashlights, not candles.</b>',
        '<b>Keep the fridge and freezer shut.</b> A closed fridge keeps food safe for about 4 hours. A full freezer lasts about 2 days, a half-full one about 1 day.',
        '<b>Fill pots, bottles and the bathtub with water</b> while the taps still run. <a href="{store-water}">How to save water before the taps stop</a>.',
        '<b>Unplug TVs and computers</b> so a surge does not damage them when the power comes back. Leave one lamp switched on so you know when it is back.',
        '<b>Save your phone:</b> Low Power Mode, screen dim, Airplane Mode when there is no signal anyway. <a href="{phone}">How to make your phone battery last</a>.',
        '<b>Get news</b> from a car radio or battery radio. <a href="{radio-listen}">How to find news on a radio</a>.',
      ] },
      { h: 'If it lasts', kind: 'steps', items: [
        '<b>Eat fridge food first,</b> then freezer food, then cans and dry food. Before 4 hours are up, move milk, meat, fish, eggs and leftovers into a cooler with ice. <a href="{food-cold}">How to keep food from spoiling</a>.',
        '<b>Stay warm or cool.</b> In the cold, pick one room, close the doors and layer up. In the heat, drink water and stay low and shaded. <a href="{warm}">How to stay warm with no heat</a>.',
        '<b>Cook outside,</b> on a grill or camp stove, well away from doors and windows. <a href="{cook}">How to cook with no power</a>.',
        '<b>Check on neighbors,</b> most of all anyone older or living alone.',
        '<b>Running a generator?</b> Keep it outside, at least 20 feet from the house, with the exhaust pointed away from doors and windows. <a href="{generator}">How to run a generator safely</a>, and <a href="/prep/what-size-generator-do-i-need/">what size generator you need</a>.',
      ] },
      { h: 'When the power comes back', kind: 'steps', items: [
        '<b>Check the food.</b> Throw out meat, milk, eggs and leftovers that were in a fridge without power for more than 4 hours and are no longer cold. Frozen food that still has ice crystals or feels fridge-cold can be cooked or frozen again. Check with the <a href="/tools/power-outage-food-safety/">power outage food checker</a>.',
        '<b>Restock</b> the flashlights, batteries, water and food you used, so you are ready for the next one.',
      ] },
      { h: 'Never do these', kind: 'dont', items: [
        CO_DONT,
        'Never heat the house with a gas oven or stove.',
        'Never plug a generator into a wall socket. It can send power back down the lines and kill a repair worker.',
        'Don’t taste food to check it. Food can make you sick and still smell and taste fine.',
        'Don’t touch or drive over a fallen power line.',
      ] },
    ],
    peeks: [['power', 'Start here the moment the lights go out.'], ['food-cold', 'How to save what is in the fridge and freezer.'], ['generator', 'Generator safety, step by step.']],
    rows: ['light', 'warm', 'cool', 'toilet', 'car-charge'],
    links: [['/help/power-is-out/', 'power-off', 'violet', 'Power’s out: what to do, in order', 'The steps for right now'], ['/grid-down/what-to-do-if-the-power-grid-goes-down/', 'power-off', 'green', 'If the power grid goes down', 'The first hour, the first day and the days after'], ['/tools/power-outage-food-safety/', 'fridge', 'blue', 'Power outage food checker', 'Is the food in your fridge still safe?']],
    lock: ['Every step and picture for these guides, saved offline', 'A prep list sized for your household', 'Offline maps and a compass, with walking directions to hospitals and shelters', 'Ask a question in your own words, with no signal'],
    faq: [
      ['What should I do first in a power outage?', 'Use flashlights, not candles. Keep the fridge and freezer shut. Fill containers with water while the taps still run, unplug TVs and computers, and put your phone in Low Power Mode.'],
      ['How long does food last in the fridge without power?', 'About 4 hours if the door stays shut. A full freezer holds for about 2 days and a half-full one for about 1 day.'],
      ['What should I have ready for a power outage?', 'A flashlight for each person, spare batteries, a battery or hand-crank radio, charged power banks, 3 days of water and no-cook food, a cooler, a battery carbon monoxide alarm and some cash.'],
      ['Is it safe to run a generator during a power outage?', 'Only outside, at least 20 feet from the house, with the exhaust pointed away from doors and windows. Never in a house or garage, and never plugged into a wall socket.'],
      ['What should I do when the power comes back on?', 'Check your food, throwing out fridge food that was warm for more than 4 hours. Then restock what you used.'],
    ],
    src: ['readyPower', 'cdcPower', 'foodSafety', 'readyWater'],
    side: 'Keep the power outage guides on your iPhone, where they open with no power and no internet.',
  },

  // ---------- prepper checklist (items come from the app's own lists) ----------
  {
    slug: 'prepper-checklist',
    name: 'Prepper checklist',
    sub: 'From a 3-day kit to a year of supplies, step by step',
    icon: 'format-list-checks',
    hue: 'sun',
    fromLists: true,
    h1: 'Prepper checklist: from 3 days to 1 year, step by step',
    title: 'Prepper Checklist: From 3 Days to 1 Year, Step by Step',
    desc: 'A prepper checklist for beginners, in four steps: a 3-day kit, 2 weeks, 3 months, then a year of supplies, plus the skills to learn along the way.',
    when: 'Where to start, and what to add next. Each step builds on the one before, so nothing you buy is wasted.',
    intro: 'Prepping does not start with a bunker. It starts with 3 days of water and food in a closet. From there you build in steps: 2 weeks to ride out a long outage, 3 months to live without shops for a season, and a year if you want to be ready for anything. Finish each step before the next, and learn a skill or two along the way.',
    answer: 'Start with a 3-day kit: 1 gallon of water per person per day, food that needs no cooking, light, a radio, first aid and medicine. Then build to 2 weeks at home, with a way to cook and treat water. Then 3 months of bulk staples, and a year if you want it. Learn first aid and safe water along the way.',
    nums: [['Step 1', '3 days of supplies'], ['Step 2', '2 weeks'], ['Step 3', '3 months'], ['Step 4', '1 year']],
    blocks: [
      { h: 'Skills to learn along the way', lead: 'Supplies run out. Skills don’t. Learn these in this order.', kind: 'plain', items: [
        '<b>First aid:</b> stop bad bleeding, CPR and choking. <a href="{bleeding}">How to stop bad bleeding</a>.',
        '<b>Safe water:</b> boiling, bleach and filters. <a href="{water}">How to make water safe to drink</a>.',
        '<b>Living without power:</b> light, heat, cooking and keeping food. <a href="{power}">Power is out: what to do first</a>.',
        '<b>Fire and shelter</b> for when you are outside. <a href="{shelter}">How to build a shelter</a>.',
        '<b>Growing and keeping food</b> for the long haul. <a href="{staples}">How to grow beans and potatoes</a>.',
      ] },
      { h: 'Prepper mistakes to avoid', kind: 'dont', items: [
        'Don’t buy gear before you have water and food. Water comes first.',
        'Don’t store food your family won’t eat. Store what you already eat, and eat from the front.',
        'Don’t skip the plan. A meeting place and written phone numbers cost nothing and matter more than most gear.',
        'Don’t keep everything in one place. Keep a go bag by the door and a kit in the car too.',
      ] },
    ],
    peeks: [['store-water', 'The first job on every list.'], ['ration', 'How to make your food last.'], ['bleeding', 'The first skill to learn.']],
    rows: ['water', 'food-cold', 'keep-food', 'cpr'],
    links: [['/prep/bug-out-bag-list/', 'bag-personal', 'coral', 'Bug out bag list', 'What to pack in a go bag'], ['/prep/first-year-plan/', 'calendar-month', 'green', 'First-year survival plan', 'What to do in the first hour, day, week and month'], ['/tools/food-storage-calculator/', 'calculator', 'green', 'Food storage calculator', 'How much food your household needs']],
    lock: ['Every list sized for your household and your area', 'Tick items off as you go, saved on your phone', 'Skill paths with a guide and pictures for each step', 'The whole thing offline, with no signal needed'],
    faq: [
      ['What should a beginner prepper buy first?', 'Water and food for 3 days: 1 gallon of water per person per day and food that needs no cooking. Then a flashlight for each person, a battery or hand-crank radio, a first aid kit and a week of any prescription medicine.'],
      ['What is the prepper checklist in order?', 'Step 1 is a 3-day kit. Step 2 is 2 weeks of supplies at home, with a way to cook and treat water. Step 3 is 3 months of bulk staples like rice, beans and oats. Step 4 is a year, with water you can renew and food you can grow.'],
      ['How much food does one adult need for a year?', 'About 400 lb of grains, 60 lb of dried beans and lentils, 60 lb of sugar or honey, 10 quarts of cooking oil, 8 lb of salt and 16 lb of powdered milk, plus canned or dried fruit, vegetables and meat. Children under 7 need about half.'],
      ['How do I prep on a budget?', 'Buy a little extra of what you already eat every time you shop. Rice, beans, oats and pasta are cheap and keep well. Put the newest at the back and eat from the front, so nothing goes to waste.'],
      ['What matters most after food and water?', 'Skills and people. Learn first aid, learn to make water safe, and get to know neighbors you trust.'],
    ],
    src: ['readyKit', 'readyWater', 'redCrossKit', 'readyPlan'],
    side: 'Last App sizes every prep list for your household and keeps your ticks saved on your iPhone.',
  },
];
