// Extra writing for the website's strongest pages: a plain intro, what to have on hand,
// and the questions people ask most. The steps themselves still come from the app.
// Keep every fact here in line with the app's own cards and with the sources listed on the page.

const S = {
  readyKit: { by: 'Ready.gov (FEMA)', title: 'Build a kit', url: 'https://www.ready.gov/kit' },
  readyWater: { by: 'Ready.gov (FEMA)', title: 'Water', url: 'https://www.ready.gov/water' },
  readyFood: { by: 'Ready.gov (FEMA)', title: 'Food', url: 'https://www.ready.gov/food' },
  readyPlan: { by: 'Ready.gov (FEMA)', title: 'Make a plan', url: 'https://www.ready.gov/plan' },
  readyPower: { by: 'Ready.gov (FEMA)', title: 'Power outages', url: 'https://www.ready.gov/power-outages' },
  redCrossKit: { by: 'American Red Cross', title: 'Survival kit supplies', url: 'https://www.redcross.org/get-help/how-to-prepare-for-emergencies/survival-kit-supplies.html' },
  cdcWater: { by: 'Centers for Disease Control and Prevention (CDC)', title: 'Making water safe in an emergency', url: 'https://www.cdc.gov/water-emergency/' },
  epaWater: { by: 'US Environmental Protection Agency (EPA)', title: 'Emergency disinfection of drinking water', url: 'https://www.epa.gov/ground-water-and-drinking-water/emergency-disinfection-drinking-water' },
  foodSafety: { by: 'FoodSafety.gov', title: 'Food safety during a power outage', url: 'https://www.foodsafety.gov/food-safety-charts/food-safety-during-power-outage' },
};

/** Official pages for each disaster, shown as "official guidance" on the disaster pages. */
export const HAZARD_SOURCES = {
  hurricane: [
    { by: 'Ready.gov (FEMA)', title: 'Hurricanes', url: 'https://www.ready.gov/hurricanes' },
    { by: 'National Weather Service', title: 'Hurricane safety', url: 'https://www.weather.gov/safety/hurricane' },
  ],
  tornado: [
    { by: 'Ready.gov (FEMA)', title: 'Tornadoes', url: 'https://www.ready.gov/tornadoes' },
    { by: 'National Weather Service', title: 'Tornado safety', url: 'https://www.weather.gov/safety/tornado' },
  ],
  earthquake: [
    { by: 'Ready.gov (FEMA)', title: 'Earthquakes', url: 'https://www.ready.gov/earthquakes' },
    { by: 'Great ShakeOut', title: 'Drop, Cover and Hold On', url: 'https://www.shakeout.org/dropcoverholdon/' },
  ],
  wildfire: [{ by: 'Ready.gov (FEMA)', title: 'Wildfires', url: 'https://www.ready.gov/wildfires' }],
  flood: [
    { by: 'Ready.gov (FEMA)', title: 'Floods', url: 'https://www.ready.gov/floods' },
    { by: 'National Weather Service', title: 'Flood safety', url: 'https://www.weather.gov/safety/flood' },
  ],
  winter: [
    { by: 'Ready.gov (FEMA)', title: 'Winter weather', url: 'https://www.ready.gov/winter-weather' },
    { by: 'National Weather Service', title: 'Winter safety', url: 'https://www.weather.gov/safety/winter' },
  ],
  heat: [
    { by: 'Ready.gov (FEMA)', title: 'Extreme heat', url: 'https://www.ready.gov/heat' },
    { by: 'National Weather Service', title: 'Heat safety', url: 'https://www.weather.gov/safety/heat' },
  ],
};

const LIST_SOURCES = [S.readyKit, S.readyWater, S.readyFood, S.redCrossKit];

export const EXTRAS = {
  // ---------- power outage ----------
  power: {
    intro: 'Most power outages end within a few hours, but storms and grid failures can last days. The first hour matters most: you protect your food, your phone battery and your home from fire, then settle in. These steps work whether the outage lasts one evening or two weeks.',
    have: ['A flashlight or headlamp for each person', 'Spare batteries and a charged power bank', 'A battery or hand-crank radio for news', 'Stored water: 1 gallon per person per day', 'Food that needs no cooking', 'A cooler and ice, or frozen water bottles'],
    faq: [
      ['How long is food safe in the fridge without power?', 'About 4 hours if the door stays shut. A full freezer holds for about 2 days and a half-full one for about 1 day. After that, throw out meat, milk, eggs and leftovers that are no longer cold.'],
      ['Should I unplug things when the power goes out?', 'Yes. Unplug TVs, computers and other electronics so a surge does not damage them when the power returns. Leave one lamp switched on so you can see when it is back.'],
      ['Is it safe to run a generator in the garage?', 'No. Never run a generator, grill or camp stove indoors or in a garage, even with the door open. The fumes hold carbon monoxide, which has no smell and can kill. Run a generator outside, far from doors and windows.'],
      ['Are candles OK in a blackout?', 'Flashlights are safer. Candles start many house fires during outages. If a candle is all you have, stand it on a plate away from curtains and never leave it burning when you sleep or leave the room.'],
      ['How do I keep my phone alive in a long outage?', 'Turn on Low Power Mode, dim the screen and use Airplane Mode when there is no signal. Check for signal at set times instead of leaving the phone searching all day.'],
    ],
    src: [S.readyPower, S.foodSafety],
  },
  light: {
    intro: 'When the lights go out, a flashlight is the safest light you have. With a couple of tricks, one small light can fill a whole room. If the batteries run out, you can make a simple lamp from cooking oil and a strip of cotton.',
    have: ['A flashlight or headlamp, with spare batteries', 'A clear water jug, to turn a headlamp into a lantern', 'Solar garden lights', 'Cooking oil, a glass jar, cotton string and foil', 'Matches or a lighter', 'A plate to stand any flame on'],
    faq: [
      ['How do I light a whole room with one flashlight?', 'Stand the flashlight on its end so it points at a white ceiling. The light bounces and fills the room. You can also strap a headlamp to a full, clear water jug with the light facing in. The jug glows like a lantern.'],
      ['Can I really make a lamp from cooking oil?', 'Yes. Half fill a glass jar with cooking oil, push a strip of cotton cloth or string through a small piece of foil, and rest the foil on the oil with half an inch of wick showing. Let it soak for 5 minutes, then light it.'],
      ['What oil is safe in a homemade lamp?', 'Cooking oil only, such as olive or vegetable oil. Never use gasoline, lighter fluid or alcohol. They can flare up or explode.'],
      ['Do solar garden lights work indoors?', 'Yes. Leave them in the sun during the day and bring them inside at night. They give a soft light for hours with no batteries to buy.'],
      ['Is it safe to leave a candle burning overnight?', 'No. Put out every candle and oil lamp before you sleep or leave the room. Do not use any flame if you smell gas.'],
    ],
    src: [S.readyPower],
  },
  warm: {
    intro: 'A house with no heat cools down slowly, so you have time to set up. The plan is simple: dress in layers, stay dry, and shrink the space you need to keep warm down to one small room. Body heat, blankets and warm food do the rest.',
    have: ['Warm layers, hats, gloves and dry socks for each person', 'Blankets or sleeping bags', 'Towels and spare blankets to cover windows and gaps', 'Cushions or cardboard to get off the floor', 'Bottles you can fill with warm water', 'A battery carbon monoxide alarm'],
    faq: [
      ['How do I heat a room without electricity?', 'Shrink the space first. Pick the smallest room on the sunny side, close the doors, hang blankets over windows and doorways, and bring everyone, pets included, into that room. Body heat in a small sealed space makes a real difference.'],
      ['Can I use my gas oven or a camp stove to heat the house?', 'No. A gas oven, grill, camp stove or generator used indoors for heat can fill the house with carbon monoxide. It has no smell and it kills. Use layers, blankets and one small room instead.'],
      ['What should I wear to stay warm indoors?', 'Three layers: a snug layer next to the skin, a thick loose layer over it, and something that blocks wind on top. Cover your head, neck, hands and feet. Dry socks matter most.'],
      ['Does alcohol warm you up?', 'No. It feels warm, but it makes your body lose heat faster. Warm, sweet drinks and fatty food help your body make heat.'],
      ['How do I stop pipes freezing with no heat?', 'Let taps drip a little and open the cabinet doors under sinks so room air reaches the pipes.'],
    ],
    src: [{ by: 'Ready.gov (FEMA)', title: 'Winter weather', url: 'https://www.ready.gov/winter-weather' }],
  },
  cool: {
    intro: 'Heat is one of the deadliest kinds of weather, and a house with no AC can get dangerous fast. You cool a body with water, shade and moving air. Babies, older people and pets overheat first, so watch them closely.',
    have: ['Plenty of drinking water', 'Cloths or towels to wet', 'A spray bottle', 'Sheets to shade windows from outside', 'A battery or hand fan', 'A cooler with ice, if you can get it'],
    faq: [
      ['How do I cool down a house without AC?', 'Keep the sun out during the day by closing curtains and blinds, or by hanging a sheet outside the window. At night, open windows on both sides of the house so air moves through, then close them again in the morning.'],
      ['Where is the coolest place in the house?', 'The lowest floor on the shady side. A basement is best. Heat rises, so upstairs rooms get hottest.'],
      ['How much water should I drink in the heat?', 'Sip all day, before you feel thirsty. Dark yellow pee means you need more. Skip alcohol, which dries you out.'],
      ['Does a wet cloth really help?', 'Yes. Wet your neck, wrists and head, and wet your shirt. As the water dries it carries heat away from your body. Wet it again when it dries.'],
      ['When is heat an emergency?', 'When someone is hot and confused, stops sweating, or passes out. That person needs cooling right now. See our guide to cooling someone down fast.'],
    ],
    src: [{ by: 'Ready.gov (FEMA)', title: 'Extreme heat', url: 'https://www.ready.gov/heat' }],
  },
  cook: {
    intro: 'With no power you can still make hot food and boil water. The one rule that matters most is to cook outside, because grills and camp stoves give off fumes that kill indoors. A lid, small pieces and a little soaking make your fuel last much longer.',
    have: ['A grill, camp stove or a safe spot for a small fire', 'Fuel: propane, charcoal or dry wood', 'Matches or a lighter', 'A pot with a lid', 'A manual can opener', 'A bucket of water or sand beside the fire'],
    faq: [
      ['Will my gas stove work in a power outage?', 'Often the stovetop will. Turn the knob and light the burner with a match. The oven usually will not work, because it needs electricity.'],
      ['Can I use a camp stove or grill indoors?', 'No. Never use a grill, camp stove or charcoal indoors, in a garage or in a tent. The fumes kill with no smell. Take it outside, well away from doors and windows.'],
      ['How do I cook over a fire with no grill?', 'Build a small fire between two rows of bricks or stones and rest a pot or an oven rack across the top. A small fire is easier to cook on than a big one.'],
      ['How can I use less fuel?', 'Put a lid on every pot, cut food small, and soak rice, beans and pasta in water first. They cook in about half the time. Cook once a day and eat the rest cold.'],
      ['Can I eat canned food cold?', 'Yes. Canned food is already cooked and is safe to eat cold. If you heat a can, open it first.'],
    ],
    src: [S.readyPower, S.readyFood],
  },
  'food-cold': {
    intro: 'When the power fails, the clock starts on everything in your fridge. The door is your best tool: kept shut, a fridge stays safe for about 4 hours and a full freezer for about 2 days. This guide shows what to save, what to eat first and what to throw out.',
    have: ['A cooler', 'Ice, ice packs or frozen water bottles', 'A fridge thermometer, if you have one', 'A way to cook meat that is thawing', 'Shelf food for the days after'],
    faq: [
      ['How long does food last in the fridge with no power?', 'About 4 hours with the door shut. After that, meat, fish, milk, soft cheese, eggs and leftovers are not safe unless you moved them onto ice.'],
      ['How long does a freezer stay frozen?', 'A full freezer stays frozen for about 2 days and a half-full one for about 1 day, as long as you keep the door shut. Pushing the food close together helps it last.'],
      ['Can I refreeze food that has thawed?', 'If it still has ice crystals or feels as cold as a fridge, it can be cooked or frozen again. If it has been warm for more than 2 hours, throw it out.'],
      ['Can I tell if food is bad by smell or taste?', 'No. Food can make you sick and still smell and taste fine. Never taste food to check it. When in doubt, throw it out.'],
      ['What food is fine without a fridge?', 'Hard cheese, butter, whole fruit and vegetables, bread, peanut butter, jam, ketchup and mustard are all fine at room temperature.'],
    ],
    src: [S.foodSafety],
  },
  toilet: {
    intro: 'When the water stops, the toilet becomes a health problem within a day. Most sickness after a disaster comes from dirty hands and dirty water, so this matters more than it looks. You can keep using your own bathroom with a bucket of water, or with two trash bags and something dry to cover the waste.',
    have: ['Heavy trash bags and ties', 'A sturdy bucket with a lid', 'Sawdust, cat litter, ash or dry dirt', 'Soap and water, or hand sanitizer', 'Toilet paper', 'A lidded bin outside for full bags'],
    faq: [
      ['Can I flush a toilet with a bucket of water?', 'Yes. Pour a bucket of water straight into the bowl and it will flush. Use water that is not for drinking, such as water from the bathtub. Do not flush if sewage is backing up or you were told the sewer is broken.'],
      ['How do I make an emergency toilet?', 'Lift the seat, line the dry bowl or a sturdy bucket with two trash bags, and put the seat back down. After every use, cover the waste with a cup of sawdust, dry dirt, ash, shredded paper or cat litter.'],
      ['How do I stop a bucket toilet from smelling?', 'Cover the waste after every use and keep a lid on. If you can, use one bucket for pee and one for poo. Keeping them apart cuts the smell a lot.'],
      ['Where does the waste go?', 'Tie the bag when it is half full and put it in a bin with a tight lid, outside and away from water. In a long outage, bury the contents in a hole 2 feet deep, at least 200 feet from any well, stream or lake.'],
    ],
  },
  phone: {
    intro: 'In an outage your phone is your light, your map and your guide, so every percent of battery counts. A few settings can make one charge last for days instead of hours. Keeping the phone at a comfortable temperature matters almost as much.',
    have: ['A charged power bank', 'Your charging cable', 'A car charger', 'A small solar panel, if you have one', 'Pen and paper for key steps and phone numbers'],
    faq: [
      ['What drains a phone battery fastest?', 'The screen, and searching for signal. Turn the brightness all the way down, and use Airplane Mode when there is no signal anyway.'],
      ['Does Airplane Mode save battery?', 'Yes, a lot. With no signal, a phone burns battery hunting for one. Switch Airplane Mode on and check for signal for a few minutes at set times instead.'],
      ['Can I charge my phone from my car?', 'Yes. Run the engine outside, never in a garage, and plug into the car’s USB port or lighter socket.'],
      ['Does cold weather kill phone batteries?', 'Cold drains them fast, and a phone at zero in freezing weather may not turn back on until it is warm. Keep it in an inside pocket. In hot weather keep it in the shade, because heat damages batteries.'],
      ['Does Last App work in Airplane Mode?', 'Yes. Once the guides and maps are saved on your iPhone, they work with no signal at all.'],
    ],
  },
  'store-water': {
    intro: 'If a storm is on the way or the power has just gone out, the taps may stop next. Water you save in the next ten minutes is the easiest water you will get all week. Fill everything now, then sort out what is for drinking and what is for washing.',
    have: ['Every clean pot, bottle, jug and bowl in the house', 'Lids or plates to cover them', 'A clean bathtub', 'Buckets, bins or tarps to catch rain', 'Plain unscented bleach, to treat water later'],
    faq: [
      ['How much water do I need per person?', 'Plan on 1 gallon for each person each day, for drinking and cooking. Add more for pets, hot weather and washing. For a family of four, 3 days is 12 gallons.'],
      ['Can I drink the water in my water heater?', 'Yes. A water heater holds 30 to 80 gallons of clean water. Turn off its power or gas and let it cool, shut the cold water valve on top, then open the tap at the bottom into a bucket. Do not turn the power or gas back on until the tank is full again.'],
      ['Can I drink water from the bathtub?', 'Use tub water for washing and flushing. If you need to drink it, treat it first by boiling or with plain bleach.'],
      ['What should I not store water in?', 'Anything that held chemicals, fuel or bleach. Use clean food and drink containers, and cover them.'],
      ['What water in the house is not safe to drink?', 'Water from a waterbed, a radiator, a pool or a toilet bowl. Melted ice from the freezer and the liquid in canned fruit and vegetables are safe.'],
    ],
    src: [S.readyWater, S.cdcWater],
  },

  // ---------- water, fire, shelter, rescue ----------
  water: {
    intro: 'After a storm, flood or long outage, tap water can carry germs that cause bad diarrhea, and so can any water from a stream or rain barrel. Boiling is the surest way to make it safe. When you cannot boil, a few drops of plain household bleach will do the job.',
    have: ['A pot and a way to boil water', 'Plain, unscented household bleach', 'A clean dropper', 'A clean cloth or coffee filter', 'Clean containers with lids'],
    faq: [
      ['How long do I boil water to make it safe?', 'Bring it to a full rolling boil for 1 minute. High in the mountains, boil it for 3 minutes. Let it cool before you drink it.'],
      ['How much bleach makes a gallon of water safe?', 'Check the label. With 6% bleach, use 8 drops per gallon. With 8.25% bleach, use 6 drops. Double it if the water is cloudy. Stir and wait 30 minutes before drinking.'],
      ['Can I use any bleach?', 'No. Use plain, unscented household bleach. Do not use scented, “splashless” or color-safe bleach.'],
      ['Does boiling remove chemicals?', 'No. Boiling and bleach kill germs. They do not remove chemicals or fuel. Do not drink flood water or water that smells of fuel.'],
      ['What if the water is cloudy?', 'Let it settle, then pour it through a clean cloth or coffee filter before you boil or treat it.'],
      ['Is rainwater safe to drink?', 'Rain you catch yourself in clean pots is the safest wild water, but treat it the same way before drinking.'],
    ],
  },
  'find-water': {
    intro: 'A person can only go about three days without water, less in the heat, so finding it comes before finding food. Start with the water already hidden in your home. Outdoors, water runs downhill and leaves signs you can learn to read.',
    have: ['Clean pots, bottles and buckets', 'A tarp, sheet or trash bags to catch rain', 'A cloth for collecting dew and straining', 'A way to make water safe: a pot to boil it, or plain bleach', 'Something to dig with'],
    faq: [
      ['Where can I find water in my house when the taps are dry?', 'The water heater tank (let it cool first), the toilet tank (not the bowl, and only if there is no blue cleaner or tablet in it), melted ice cubes, and the liquid from canned food.'],
      ['How do I find water outdoors?', 'Walk downhill. Water collects in valleys. Look for green plants, animal trails and swarms of insects. Flowing water is better than still water, and clear is better than cloudy.'],
      ['Is it safe to drink from a stream?', 'Not without treating it. Even clear water can carry germs. Take it upstream of camps, roads and animals, then boil or treat it.'],
      ['Can I drink sea water or urine?', 'No. Never drink sea water, urine, pool water or water from a car radiator. They make you worse.'],
      ['Can I eat snow for water?', 'Melt it first. Eating snow as it is chills your body.'],
    ],
    src: [S.cdcWater],
  },
  fire: {
    intro: 'A fire gives you heat, light, a signal and a way to make water safe. Most fires fail before the match is struck, because the wood is damp or there is not enough small stuff ready. Gather three piles first and the lighting is the easy part.',
    have: ['A lighter or matches, kept dry', 'Tinder: dry grass, bark shavings, paper or lint', 'Kindling: twigs thinner than a pencil', 'Fuel: dead, dry wood as thick as your wrist', 'Water or sand to put it out'],
    faq: [
      ['What is the easiest way to start a fire?', 'Make a loose ball of tinder the size of your fist, lean thin twigs over it like a small tent with gaps for air, and light the tinder low on the side the wind comes from. Add bigger sticks slowly as each size catches.'],
      ['How do I start a fire with wet wood?', 'Look for dead branches still on the tree, not on the ground, and split them to reach the dry middle. Good sticks snap cleanly. If a stick bends, leave it.'],
      ['How do I start a fire without matches?', 'Touch both ends of a battery with steel wool or a foil gum wrapper, focus sunlight through glasses or a clear water bottle, or strike sparks from a fire steel into very fine tinder.'],
      ['Where is it safe to build a fire?', 'Out of the wind, on bare dirt or rock, at least 10 feet from tents, trees and dry grass. Never light one inside a tent, car or closed room, and not in dry, windy weather near brush.'],
      ['How do I put a campfire out completely?', 'Spread the coals, pour on water, stir, and repeat until you can hold your hand on the ashes.'],
    ],
  },
  shelter: {
    intro: 'Cold, wind and wet can kill in hours, long before hunger or thirst, so shelter comes first. A good emergency shelter is small, dry and keeps you off the ground. You can often improve something that is already there faster than you can build from nothing.',
    have: ['A tarp, poncho or large trash bags', 'Cord or rope', 'A knife or small saw', 'Warm, dry layers', 'A whistle and a light'],
    faq: [
      ['What is the easiest survival shelter to build?', 'A lean-to. Rest a long pole on a low branch or between two trees, lean sticks close together against one side, then pile on leaves, grass or branches as thick as your arm is long.'],
      ['How big should a survival shelter be?', 'Just big enough to lie in. Your body heat warms a small space. A big shelter stays cold.'],
      ['Why should I not sleep on the ground?', 'The cold ground pulls heat out of you faster than the air does. Make a bed of dry leaves, grass or branches at least a hand’s length thick before anything else.'],
      ['Where should I not build a shelter?', 'Under dead trees, below cliffs, on river banks that can flood, in a dry riverbed, or at the very bottom of a valley where water and cold air collect.'],
      ['Can I have a fire inside my shelter?', 'No. Do not burn anything inside a small shelter. Put the fire outside the opening.'],
    ],
  },
  signal: {
    intro: 'When phones do not work, you need to be seen or heard from far away. Searchers look for things that do not belong in nature: straight lines, bright colors, flashes and anything in threes. A few simple signals can be kept going for days with very little effort.',
    have: ['A whistle', 'A mirror, or anything shiny', 'A flashlight', 'Bright cloth or clothing', 'A way to make a fire'],
    faq: [
      ['What is the universal signal for help?', 'Three of anything: 3 whistle blasts, 3 shouts, 3 flashes or 3 fires. Pause, then repeat.'],
      ['How do I signal SOS with a light?', '3 short flashes, 3 long flashes, 3 short flashes. Pause, then repeat.'],
      ['How do I signal a plane or helicopter?', 'Get into the open. By day, flash sunlight with a mirror, phone screen or shiny metal, and make smoke by adding green leaves or damp grass to a hot fire. Write SOS or a large X on the ground, with each letter longer than a car.'],
      ['Is a whistle better than shouting?', 'Yes. A whistle carries much farther than your voice and saves your strength. Blow it every few minutes.'],
      ['Which radio channels should I try?', 'Family radios: channel 1. CB: channel 9. Marine: channel 16. Listen on the hour to save the battery.'],
    ],
  },
  lost: {
    intro: 'Getting lost happens to careful people too, usually close to a trail. What you do in the first ten minutes decides most of what follows. People who stop and stay put are found much faster than people who keep walking.',
    have: ['A whistle', 'Water', 'A warm layer and something waterproof', 'A flashlight', 'A lighter or matches', 'Bright clothing or cloth'],
    faq: [
      ['What is the first thing to do when you are lost?', 'Stop. Sit down, breathe, and stay where you are. People who stay put get found faster.'],
      ['Should I stay put or try to walk out?', 'Stay put in almost every case, and make yourself easy to spot. If you must move, follow a stream or trail downhill and leave markers behind you.'],
      ['How do I get found faster?', 'Move to open ground, wear or hang bright colors, light a fire if it is safe, and signal in threes: 3 whistle blasts, 3 shouts or 3 flashes.'],
      ['How long can I go without food?', 'Many days. Water and warmth matter much more. Do not risk eating plants you do not know.'],
      ['What should I do before dark?', 'Build a simple shelter and a thick bed of leaves or branches to keep you off the cold ground.'],
    ],
  },

  // ---------- prep lists ----------
  'list:3-days': {
    intro: 'Three days is the place to start. It covers the most common emergencies: a storm, a blackout or a boil-water notice. Most of this is already in your home. The job is to gather it in one place and fill the gaps.',
    faq: [
      ['How much water do I need for 3 days?', '3 gallons for each person: 1 gallon a day for drinking and cooking. A family of four needs 12 gallons. Add more for pets and hot weather.'],
      ['What food is best for a 3-day kit?', 'Food that needs no cooking and no fridge: cans, peanut butter, crackers and bars. Pack a manual can opener.'],
      ['Where should I keep my emergency kit?', 'Somewhere cool, dry and easy to grab, like a hall closet. Make sure everyone in the house knows where it is.'],
      ['How often should I check the kit?', 'About twice a year. Swap out food and water that is getting old, test the flashlights, and update medicine and papers.'],
      ['What do people forget most?', 'A manual can opener, prescription medicine, cash in small bills, and supplies for pets.'],
    ],
    src: LIST_SOURCES,
  },
  'list:2-weeks': {
    intro: 'Two weeks is what it takes to ride out a long outage at home, after a hurricane, ice storm or grid failure. It is the 3-day kit stretched out, plus a way to cook, a way to treat more water and a toilet plan.',
    faq: [
      ['How much water do I need for 2 weeks?', '14 gallons for each person. That is a lot to store, so also keep plain unscented bleach or a water filter so you can make more water safe.'],
      ['What food should I store for 2 weeks?', 'Shelf food your family already eats: rice, beans, pasta, oats, canned meat, fish, vegetables and fruit, peanut butter, oil, salt and sugar. Add a few comfort foods like coffee, tea and chocolate.'],
      ['How do I cook for 2 weeks with no power?', 'A camp stove with enough fuel, used outdoors only. Never cook with a camp stove or grill inside.'],
      ['Do I need a carbon monoxide alarm?', 'Yes. A battery carbon monoxide alarm is on the list because people turn to stoves, fires and generators in an outage, and the fumes have no smell.'],
      ['How do I store 2 weeks of food without wasting it?', 'Buy a little extra of what you already eat, put the newest at the back, and eat from the front. Nothing gets old.'],
    ],
    src: LIST_SOURCES,
  },
  'list:3-months': {
    intro: 'Three months moves you from waiting out an outage to living without shops for a season. Nobody stores three months of water, so the plan changes: store a month, and set up a way to refill. Food becomes simple bulk staples you buy a bag at a time.',
    faq: [
      ['How much food does one adult need for 3 months?', 'About 100 lb of grains, 15 lb of dried beans and lentils, 15 lb of sugar or honey, 3 quarts of cooking oil, 2 lb of salt and 4 lb of powdered milk, plus canned food for variety. Children under 7 need about half.'],
      ['How much water should I store for 3 months?', 'Three months is about 90 gallons each, more than most homes can store. Store 30 gallons per person and have a source you can walk to, plus a filter and plain bleach.'],
      ['How do I build a 3-month supply on a budget?', 'Buy a little extra every shop. Rice, beans, oats and pasta are cheap and keep well. Eat from your store so it stays fresh.'],
      ['What about medicine?', 'Aim for 90 days of any prescription medicine. Ask your doctor or pharmacist what is possible.'],
    ],
    src: LIST_SOURCES,
  },
  'list:1-year': {
    intro: 'A year without shops, taps or the grid is a different kind of plan. You cannot store your way through it. Stored food buys you time, and the rest is water you can renew, food you can grow and skills you have practiced. Build this up slowly.',
    faq: [
      ['How much food does one person need for a year?', 'For one adult: about 400 lb of grains, 60 lb of dried beans and lentils, 60 lb of sugar or honey, 10 quarts of cooking oil, 8 lb of salt and 16 lb of powdered milk, plus canned or dried fruit, vegetables and meat. Children under 7 need about half.'],
      ['Can I store a year of water?', 'No. A year is about 365 gallons each. You need a source you can keep going back to, like a well, spring, stream or rain off your roof, plus barrels, a gravity filter and a way to boil.'],
      ['How do I store bulk food so it keeps?', 'Dry staples keep best in food-grade buckets with mylar bags and oxygen absorbers, in a cool, dry, dark place.'],
      ['Where do I start?', 'Start with the 3-day kit, then 2 weeks, then 3 months. Each list builds on the last.'],
      ['What matters most after food and water?', 'Skills and people. Learn first aid, learn to grow and keep food, and get to know neighbors you trust.'],
    ],
    src: LIST_SOURCES,
  },
  year: {
    intro: 'If a disaster knocks out power, water and shops for a long time, the order you do things in matters more than how much you own. This plan puts the jobs in order, from the first hour to the second year, so you always know what comes next.',
    faq: [
      ['What should I do in the first hour of a disaster?', 'Make sure everyone is safe, treat anyone who is hurt, and save water while the taps still run. The full first-hour list is above.'],
      ['What are the survival priorities, in order?', 'Safety and first aid, then shelter and warmth, then water, then food. Cold and injury can kill in hours, thirst in days, hunger in weeks.'],
      ['When should I start growing food?', 'As early as the season allows. Stored food buys you time, and growing food is what gets you past the first year.'],
      ['Do I need a plan like this if I only want a 3-day kit?', 'No. Start with the 3-day kit. This plan is for people who want to be ready for the long haul.'],
    ],
    src: [S.readyPlan, S.readyKit],
  },
};
