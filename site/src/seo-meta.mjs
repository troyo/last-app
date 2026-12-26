// Hand-written search titles and descriptions for the pages people already find in Google.
//
// Why: in December 2026 Search Console showed many pages near page one (average position 12 or
// better) but almost no clicks, and most guide descriptions were one template that Google cut off.
// These lines lead with the answer and the words people search for, and fit Google's limits:
// title up to 60 characters (" | Last App" is added only when it still fits), description up to 155.
//
// Rules:
// - Every fact here must come from the page's own guide card or page content. No new advice.
// - Never type a count. Use {steps} (steps in this guide), {guides} (guides on the site),
//   {lib} (guides in the app's full library) or {year}. The build fills them from the catalog.
// - Keyed by page URL. Pages not listed here get a generated title and description (see build.mjs).
// - The build fails if a line here is too long, so check it with `npm run build`.

export const SEO = {
  // ---------- home and big pages ----------
  '/': {
    title: 'Last App: Offline Survival & Prepper App for iPhone',
    desc: 'First aid, disaster plans, offline maps and {lib} how-to guides that work with no power and no signal. Read {guides} guides free on this site.',
  },
  '/best-offline-survival-app/': {
    title: 'Best Survival Apps That Work Offline, Compared',
    desc: 'Survival apps that still work in Airplane Mode: first aid, disaster plans and offline maps compared, plus a 2-minute test to run before you need one.',
  },
  '/offline-ai-survival-app/': {
    title: 'Offline AI Survival Apps: What Works With No Signal',
  },
  '/apps-to-download-before-a-hurricane/': {
    desc: 'The apps to download before a hurricane or blackout, while you still have signal, and how to set up your phone so they work when power and towers go down.',
  },
  '/disasters/': {
    desc: 'Plain plans for hurricanes, tornadoes, earthquakes, wildfires, floods, winter storms and extreme heat: what to do before, during and after.',
  },
  '/best-offline-map-app-for-emergencies/': {
    title: 'Offline Maps for iPhone: Best Apps for Emergencies',
    desc: 'Offline maps for iPhone that work with no cell service: which apps mark hospitals and shelters, and how to set one up before a storm.',
  },

  '/iphone-duo-survival-app/': {
    title: 'Survival App for iPhone Duo: Opens Like a Book',
  },

  // ---------- calculators ----------
  '/tools/water-storage-calculator/': {
    title: 'Emergency Water Calculator: How Much Water to Store',
    desc: 'Free calculator: gallons of emergency water for your household, or how long your water will last. A family of 4 needs 56 gallons for 2 weeks.',
  },
  '/tools/food-storage-calculator/': {
    title: 'Food Storage Calculator: How Much Food to Store',
    desc: 'Free: enter adults, children and how long. Get the pounds of rice, beans, sugar, salt and powdered milk to store, from 2 weeks to a full year.',
  },
  '/tools/power-outage-food-safety/': {
    title: 'Power Outage Food Safety: Is My Fridge Food Still Good?',
    desc: 'Power out? Check if fridge and freezer food is still safe by how long the power has been off: about 4 hours for a fridge, up to 2 days for a full freezer.',
  },

  '/guides/camping-with-no-cell-service-what-to-do-before-and-during-your-trip/': {
    title: 'Camping With No Cell Service: What to Do',
  },

  // ---------- prep lists ----------
  '/prep/3-day-emergency-kit/': {
    title: '3-Day Survival Kit Checklist (72-Hour Kit List)',
    desc: 'A 3-day survival kit checklist (72-hour kit) for a storm or blackout. 1 gallon of water per person per day, no-cook food, a can opener and more.',
  },
  '/prep/2-week-emergency-supply-list/': {
    title: '2-Week Emergency Supply List for a Long Outage',
  },
  '/prep/3-month-food-and-water-supply/': {
    title: '3-Month Food and Water Supply List for Your Family',
    desc: 'Per adult: 100 lb of grains and 15 lb of beans, a month of stored water, and a water source you can walk to, plus a gravity filter. What to have and why.',
  },
  '/prep/1-year-prepper-supply-list/': {
    title: '1-Year Prepper Supply List: Food, Water and Gear',
    desc: 'Living without shops, taps or the grid: 400 lb of grains and 60 lb of beans per adult, water you can renew, and the gear to last a year.',
  },

  // ---------- disasters ----------
  '/guides/the-10-essentials-what-to-pack-for-camping-with-no-signal/': {
    title: '10 Essentials Packing List for Hiking and Camping',
  },
  '/guides/someone-is-drowning-how-to-help-without-going-under/': {
    title: 'How to Save Someone From Drowning Without Jumping In',
  },
  '/disasters/winter-storm/': {
    title: 'Winter Storm Survival: Stay Warm With No Power',
    desc: 'Days with no heat or power? Live in one small room, sleep together under blankets, stop pipes freezing, and never heat with a grill or generator inside.',
  },
  '/disasters/extreme-heat/': {
    title: 'Extreme Heat: How to Get Through a Heat Wave With No AC',
    desc: 'Heat kills more people than storms. Store 1.5 gallons of water per person a day, find your coolest room, and drink before you are thirsty.',
  },

  // ---------- grid down (titles were too long for Google) ----------
  '/grid-down/': { title: 'Grid Down, Cyberattack, No Internet: What to Do' },
  '/grid-down/checklist/': { title: 'Grid-Down Checklist: First Hour, First Day, First Week' },
  '/grid-down/how-to-prepare-for-a-cyberattack/': { title: 'Cyberattack Survival Guide: What to Do, How to Prepare' },
  '/grid-down/what-to-do-if-the-internet-goes-down/': {
    title: 'What to Do If the Internet Goes Down, and How to Prepare',
    desc: 'Internet down for hours or days? How to get news, reach family, pay for things and find your way, plus what to save on your phone now.',
  },
  '/grid-down/what-to-do-if-the-power-grid-goes-down/': { title: 'What to Do If the Power Grid Goes Down: Hour 1 to Week 2' },
  '/grid-down/what-to-do-when-cell-service-is-down/': { title: 'What to Do When Cell Service Is Down: Reach Family' },

  // ---------- guide topics ----------
  // The one first aid page. /skills/first-aid/ was merged into it in December 2026 (they competed in Google).
  '/guides/first-aid/': {
    title: 'First Aid Guide: What to Do First, With Pictures',
    desc: 'A plain first aid guide for when help can’t come: bleeding, CPR, choking, cuts, burns and broken bones, one action per step, in the order to learn them.',
  },
  '/guides/big-emergencies/': {
    title: 'Fire, Cyberattack, Fallout or Riot: What to Do',
  },
  '/guides/get-your-home-ready-for-a-cyberattack-8-steps/': {
    title: 'Get Your Home Ready for a Cyberattack: {steps} Steps',
  },
  '/guides/storm-cleanup/': {
    title: 'Storm Damage Cleanup: Safety Checklist, Step by Step',
    desc: 'Storm damage cleanup in a safe order: check for live wires and gas, take photos for insurance, tarp the roof, then dry the house in 1 to 2 days.',
  },
  '/guides/camping/': {
    desc: 'Camping where your phone can’t call anyone: a trip plan, the 10 essentials, a safe campsite, bears, lightning, ticks and staying warm at night.',
  },

  // ---------- skill paths ----------
  '/skills/shelter/': {
    title: 'Shelter Survival Skills to Learn, in Order',
    desc: 'Build a shelter, find your way without GPS, signal for help and keep your group safe: the shelter guides to learn, in order, with pictures.',
  },

  // ---------- guides: first aid ----------
  '/guides/how-to-stop-bad-bleeding/': {
    title: 'How to Stop Bad Bleeding: Pressure and Tourniquet',
    desc: 'Press hard on the wound with a cloth for 10 minutes without peeking. Arm or leg still pouring? Tie a tourniquet 2 to 3 inches above it. Keep them warm.',
  },
  '/guides/how-to-do-cpr-when-someone-is-not-breathing/': {
    title: 'How to Do CPR: Step-by-Step With Pictures',
    desc: 'Won’t wake and not breathing normally? Push hard and fast in the center of the chest, about 2 inches deep, 2 pushes a second. Give 2 breaths every 30.',
  },
  '/guides/how-to-treat-a-burn/': {
    title: 'How to Treat a Burn at Home: First Aid Steps',
    desc: 'Cool it with clean water for 20 minutes, take off rings, then cover it loosely with plastic wrap. No ice, butter or toothpaste. When a burn is serious.',
  },
  '/guides/too-cold-how-to-warm-someone-up-safely/': {
    title: 'How to Warm Someone Up Safely: Hypothermia First Aid',
    desc: '{steps} fast steps: get them out of the wind, swap wet clothes for dry, wrap them up head included and warm the chest first. Plus what never to do.',
  },
  '/guides/overheating-how-to-cool-someone-down-fast/': {
    title: 'Heat Stroke First Aid: How to Cool Someone Down Fast',
    desc: 'Very hot, confused, dizzy or stopped sweating? Get them into shade, pour cool water on their skin and fan them. Wet cloths on the neck, armpits and groin.',
  },
  '/guides/snake-bite-what-to-do/': {
    title: 'How to Treat a Snake Bite: First Aid, Step by Step',
    desc: 'Keep them calm and still, take off rings before it swells, hold the limb at heart level and mark the swelling. Never cut, suck or ice the bite.',
  },
  '/guides/what-to-do-when-someone-has-a-seizure/': {
    title: 'Seizure First Aid: What to Do, and What Never to Do',
    desc: 'Don’t hold them down or put anything in their mouth. Move hard things away, turn them on their side and time it. Over 5 minutes is an emergency.',
  },
  '/guides/diarrhea-and-vomiting-how-to-stop-dehydration/': {
    title: 'Homemade Rehydration Drink for Diarrhea and Vomiting',
    desc: 'Stir 6 level teaspoons of sugar and half a teaspoon of salt into 1 liter of safe water. Give small sips often. Amounts for children and the danger signs.',
  },
  '/guides/how-to-clean-and-cover-a-cut/': {
    title: 'How to Clean a Cut and Keep Infection Out',
    desc: 'Rinse it with lots of clean drinking water, not alcohol or peroxide. Wash around it, cover it and change the cover every day. Signs of infection to watch.',
  },

  // ---------- guides: power outage and home ----------
  '/guides/power-is-out-what-to-do-first/': {
    title: 'Power Outage? The {steps} Things to Do First',
    desc: 'Use flashlights, not candles. Keep the fridge shut: food stays safe about 4 hours, a full freezer about 2 days. Unplug electronics and save your phone.',
  },
  '/guides/how-to-make-light-in-a-blackout/': {
    title: 'How to Make Light in a Blackout, Even With No Batteries',
    desc: 'Point a flashlight at the ceiling or into a water jug to light a room, bring in solar garden lights, or make a safe oil lamp from a jar and cooking oil.',
  },
  '/guides/how-to-cook-with-no-power/': {
    title: 'How to Cook With No Power: Safe Ways in an Outage',
    desc: 'A gas stovetop may still light with a match. If not, cook outside on a grill, camp stove or brick fire, and use lids and soaking to save fuel.',
  },
  '/guides/how-to-stay-warm-with-no-heat/': {
    title: 'How to Stay Warm With No Heat or Power at Home',
    desc: 'Layer up early, live in one small room with blankets on the windows, get off the floor and share warmth. Never heat with a grill or generator inside.',
  },
  '/guides/how-to-use-a-toilet-with-no-running-water/': {
    title: 'No Running Water? How to Flush or Use Your Toilet',
    desc: 'Pour a bucket of spare water into the bowl to flush it. No spare water? Line the bowl with two trash bags and cover each use with sawdust or cat litter.',
  },
  '/guides/how-to-save-water-before-the-taps-stop/': {
    title: 'Storm Coming? How to Store Water Before the Taps Stop',
    desc: 'Fill every pot, jug and the bathtub now, plan 1 gallon per person per day, and know your water heater already holds 30 to 80 gallons of clean water.',
  },

  // ---------- guides: water, fire, shelter, outdoors ----------
  '/guides/how-to-make-water-safe-to-drink/': {
    title: 'How to Make Water Safe to Drink: Boil or Bleach',
    desc: 'Boil it for 1 minute (3 high in the mountains), or add 8 drops of plain 6% bleach per gallon and wait 30 minutes. Filter cloudy water first.',
  },
  '/guides/how-to-find-water/': {
    title: 'How to Find Water in an Emergency, at Home or Outdoors',
    desc: 'Your water heater and toilet tank hold usable water. Outdoors, walk downhill, catch rain or dig in a damp low spot. Then make it safe to drink.',
  },
  '/guides/how-to-start-a-fire/': {
    title: 'How to Start a Fire: Tinder, Kindling and Fuel',
    desc: 'Gather three piles first: tinder, pencil-thin kindling and wrist-thick dead wood. Build a small tent, light it low on the windy side and feed it slowly.',
  },
  '/guides/how-to-build-a-shelter/': {
    title: 'How to Build a Survival Shelter: Simple Lean-To',
    desc: 'Start 2 hours before dark. Pick a dry spot out of the wind, build a small lean-to and put a thick bed of leaves under you. {steps} steps with pictures.',
  },
  '/guides/lost-outdoors-what-to-do/': {
    title: 'Lost in the Woods? What to Do to Get Found',
    desc: 'Stop and stay put: people who stay where they are get found faster. Keep warm and dry, get into the open and signal in threes. {steps} steps with pictures.',
  },
  '/guides/how-to-find-your-way-without-gps/': {
    title: 'How to Find Your Way Without GPS or a Compass',
    desc: 'Find north with the sun, a stick and two stones, or with the Big Dipper at night. Plus how to mark your trail so you can find the way back.',
  },
  '/guides/how-to-catch-fish-and-small-animals/': {
    title: 'How to Catch Fish and Small Animals: Simple Survival Traps',
    desc: 'Make a bottle fish trap, set lines with homemade hooks, build a fish fence and set a rabbit snare. {steps} steps with pictures, plus what never to eat.',
  },
  '/guides/how-to-ration-your-food/': {
    title: 'How to Ration Food in an Emergency So It Lasts',
    desc: '{steps} steps: count all your food, work out the days, then split it into fair daily shares. About 2,000 calories, or 1 lb of dry rice or beans, per adult.',
  },

  // ---------- guides: rebuild skills ----------
  '/guides/how-to-build-with-mud-bricks/': {
    title: 'How to Make Mud Bricks and Build With Them',
    desc: 'Test your dirt in a jar, mix in straw, tread it, mold bricks and dry them 3 to 4 weeks. Then build on a stone base. {steps} steps with pictures.',
  },
  '/guides/how-to-make-rope-and-string/': {
    title: 'How to Make Rope and String From Plants or Cloth',
    desc: 'Twist bark, nettle, yucca, grass or even plastic bags into strong cord: test the fiber, twist and cross, add more as you go. {steps} steps with pictures.',
  },
  '/guides/how-to-turn-grain-into-bread/': {
    title: 'How to Grow Wheat and Turn It Into Bread by Hand',
    desc: 'Sow, harvest, thresh, winnow and grind your own grain between two stones, then cook flat bread on a hot pan. Plus how to store grain safely for years.',
  },
};
