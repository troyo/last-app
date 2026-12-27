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
  // ---------- questions for guides that had none (Semrush research, December 2026). Answers are the guide's own words. ----------
  'camp-pack': {
    faq: [
      ['What are the 10 essentials?', 'A map and compass, a headlamp, sun protection, extra clothes, a first aid kit, a way to start a fire, a knife or multi-tool, extra food, water with a way to make more safe, and an emergency shelter.'],
      ['Do I need the 10 essentials for a day hike?', 'Yes. Short trips are when people get caught out. Even for one day, bring a warm layer, a rain jacket, a light, extra food and water, and a space blanket.'],
      ['Can I use my phone as my map?', 'As one of your maps, yes, if you save the area before you go. Phones run flat and break, so carry a paper map and compass too, and learn to use them before you leave.'],
      ['How much extra food should I bring?', 'One more day than you plan to be out, in food that needs no cooking: nuts, bars and dried fruit.'],
    ],
  },
  'flat-tire': {
    faq: [
      ['Do you loosen the lug nuts before or after jacking up the car?', 'Before. While the tire is still on the ground, turn each nut to the left a quarter to half a turn. Take them off only once the car is lifted.'],
      ['Where does the jack go?', 'Under the metal lifting point next to the flat tire. Look for a notch or a mark under the door edge. Never jack on plastic, and never get under the car while it is on the jack.'],
      ['What order do you tighten lug nuts in?', 'A star pattern: tighten one, then jump to the nut across from it, not the one next door. Tighten them by hand first, then hard with the wrench once the tire touches the ground.'],
      ['How far can I drive on a donut spare?', 'Short trips only, and under 50 miles an hour. Check its air as soon as you can. Small spares usually need 60 psi, more than a normal tire.'],
      ['Can a flat tire be fixed?', 'Often, yes. A nail hole in the flat part of the tread can be plugged with a tire plug kit and pumped up again.'],
    ],
  },
  'jump-start': {
    faq: [
      ['Which jumper cable goes on first?', 'Red to the plus (+) post of the dead battery. Then red to plus on the good battery, black to minus (−) on the good battery, and the last black clamp to bare metal on the dead car.'],
      ['Why not put the last black clamp on the dead battery?', 'Batteries can give off a gas that a spark sets on fire. Clip it to bare, unpainted metal away from the battery, such as a big bolt on the engine.'],
      ['How long should I let the good car run?', '3 to 5 minutes before you try to start the dead car. If it only turns slowly, wait 5 more minutes and try again.'],
      ['How long should I drive after a jump-start?', '20 to 30 minutes, so the battery fills back up. If the car dies again soon after, the battery or the part that charges it may have failed.'],
      ['Can I jump-start a hybrid or electric car?', 'Not unless its manual says how, and don’t use one to jump another car either.'],
      ['Can I jump-start a car without another car?', 'Yes, with a charged jump pack. It works the same way: red to plus, black to bare metal.'],
    ],
  },
  nuclear: {
    faq: [
      ['How long do I have to get inside after a nuclear blast?', 'About ten minutes before fallout, the radioactive dust, starts coming down. Get into the nearest solid building. Brick, concrete and basements are best.'],
      ['How long should I stay inside?', 'At least 24 hours, unless you are told to leave. Fallout is most dangerous in the first hours. Use a battery or crank radio to learn when it is safe.'],
      ['Where is the safest place in the house?', 'The basement. If there isn’t one, the middle of the building, as far from the outside walls and roof as you can get.'],
      ['Should I go and get my children from school?', 'No. Stay where you are. Schools and hospitals have plans to keep people inside, and going out puts you both at risk.'],
      ['Should I take potassium iodide (KI) pills?', 'Only if health officials tell you to. They protect the thyroid, and only from one kind of fallout.'],
      ['Is the food and water in my house safe?', 'Food and drinks that were inside are safe. Wipe sealed cans and boxes that were outside with a damp cloth before you open them. Don’t eat anything that was uncovered outside.'],
    ],
  },
  well: {
    faq: [
      ['How deep can you dig a well by hand?', 'Stop at about 20 feet, or as deep as your ladder reaches. If a test hole doesn’t hit wet sand or gravel within about 15 feet, try another spot.'],
      ['Is it dangerous to dig a well by hand?', 'Yes. The walls can cave in, and bad air with no smell can collect at the bottom. Never dig alone, keep a rope on the digger, line the walls every 3 feet, and climb out at the first crack or dizzy spell. If you can collect rain or carry water instead, do that first.'],
      ['How far should a well be from a toilet?', 'At least 200 feet, about 70 big steps, and uphill from it. The same goes for animal pens and graves.'],
      ['Is water from a hand-dug well safe to drink?', 'Boil it first. If the well turns cloudy after heavy rain, dirty surface water is getting in, so fix the top and the slope around it.'],
    ],
  },
  'save-seed': {
    faq: [
      ['How long do saved seeds last?', 'Most stay good for 2 to 4 years if you keep them cool and dry. Onion and parsnip seed lasts only about a year, so grow those every season.'],
      ['What is the best way to store seeds?', 'Dry them fully first. Then keep them in paper or cloth inside a jar or tin with a tight lid, somewhere cool, dark and dry. Write the plant and the year on each packet.'],
      ['Can I keep seeds in the fridge or freezer?', 'Yes, if they are fully dry and sealed in a jar or can. Below 40°F is ideal. Damp seed molds or dies.'],
      ['Which seeds are easiest to save?', 'Beans, peas, tomatoes, lettuce and peppers. Beans and peas are the simplest: leave the pods on the plant until they are brown, dry and rattle.'],
      ['Can I save seeds from store-bought vegetables?', 'You can try, but many are hybrids, and their seed may not grow into the same plant.'],
    ],
    src: [{ by: 'Colorado State University Extension', title: 'Storing vegetable and flower seeds', url: 'https://extension.colostate.edu/resource/storing-vegetable-and-flower-seeds/' }],
  },
  remedies: {
    faq: [
      ['Can you put honey on a wound?', 'On a small, clean wound or burn, yes, if there is nothing better. Use plain honey from a clean, closed jar, cover it, and change it every day. It does not replace cleaning the wound first.'],
      ['How do you make a drink for diarrhea at home?', 'Mix 6 level teaspoons of sugar and half a teaspoon of salt into 1 quart of boiled, cooled water. Measure carefully and sip it all day.'],
      ['What helps a sore throat with no medicine?', 'Stir half a teaspoon of salt into a cup of boiled, warm water. Gargle and spit, several times a day.'],
      ['Is willow bark safe?', 'It works like a weak aspirin, so it is for adults only. Don’t give it to children or teenagers, or to anyone who is pregnant, bleeds easily, takes aspirin or blood thinners, or reacts badly to aspirin.'],
      ['Who should never have honey?', 'Babies under one year old. It can make them dangerously sick.'],
    ],
  },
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
      ['How do I sleep with no AC?', 'Sleep on the lowest floor, or outside in the shade, on a thin sheet and not a thick mattress. Open windows on both sides of the house so air moves through, and put a wet cloth on your neck and wrists.'],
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
      ['Can you flush the toilet when the power is out?', 'Usually, yes. Most home toilets flush with gravity, so they work as long as water is coming in. If you have a well, the pump stops, so you only have what is left in the tank. Toilets with an electric pump may not flush, and tall apartment buildings can lose water. After that, use a bucket.'],
      ['Can I flush a toilet with a bucket of water?', 'Yes. Pour a bucket of water straight into the bowl and it will flush. Use water that is not for drinking, such as water from the bathtub. Do not flush if sewage is backing up or you were told the sewer is broken.'],
      ['How do I make an emergency toilet?', 'Lift the seat, line the dry bowl or a sturdy bucket with two trash bags, and put the seat back down. After every use, cover the waste with a cup of sawdust, dry dirt, ash, shredded paper or cat litter.'],
      ['How do I stop a bucket toilet from smelling?', 'Cover the waste after every use and keep a lid on. If you can, use one bucket for pee and one for poo. Keeping them apart cuts the smell a lot.'],
      ['Where does the waste go?', 'Tie the bag when it is half full and put it in a bin with a tight lid, outside and away from water. In a long outage, bury the contents in a hole 2 feet deep, at least 200 feet from any well, stream or lake.'],
    ],
    src: [{ by: 'Bob Vila', title: 'Can you flush the toilet when the power is out?', url: 'https://www.bobvila.com/articles/can-you-flush-the-toilet-when-the-power-is-out/' }],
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
      ['How long can you store tap water?', 'Replace it every 6 months. Keep it in clean, food-grade containers with tight lids, somewhere cool and out of the sun.'],
      ['What water in the house is not safe to drink?', 'Water from a waterbed, a radiator, a pool or a toilet bowl. Melted ice from the freezer and the liquid in canned fruit and vegetables are safe.'],
    ],
    src: [S.readyWater, S.cdcWater, { by: 'Centers for Disease Control and Prevention (CDC)', title: 'How to create an emergency water supply', url: 'https://www.cdc.gov/water-emergency/about/how-to-create-and-store-an-emergency-water-supply.html' }],
  },

  // ---------- water, fire, shelter, rescue ----------
  water: {
    intro: 'After a storm, flood or long outage, tap water can carry germs that cause bad diarrhea, and so can any water from a stream or rain barrel. Boiling is the surest way to make it safe. When you cannot boil, a few drops of plain household bleach will do the job.',
    have: ['A pot and a way to boil water', 'Plain, unscented household bleach', 'A clean dropper', 'A clean cloth or coffee filter', 'Clean containers with lids'],
    faq: [
      ['How long do I boil water to make it safe?', 'Bring it to a full rolling boil for 1 minute. High in the mountains, boil it for 3 minutes. Let it cool before you drink it.'],
      ['How much bleach makes a gallon of water safe?', 'Check the label. With 6% bleach, use 8 drops per gallon. With 8.25% bleach, use 6 drops. Double it if the water is cloudy or very cold. Do not add extra: too much can hurt you. Stir and wait 30 minutes before drinking.'],
      ['Can I use any bleach?', 'No. Use plain, unscented household bleach. Do not use scented, “splashless” or color-safe bleach, or bleach with added cleaners. Never mix bleach with any other cleaner, because it makes a poison gas.'],
      ['Does boiling remove chemicals?', 'No. Boiling and bleach kill germs. They do not remove chemicals or fuel. Do not drink flood water or water that smells of fuel.'],
      ['What if the water is cloudy?', 'Let it settle, then pour it through a clean cloth or coffee filter before you boil or treat it.'],
      ['Is rainwater safe to drink?', 'Rain you catch yourself in clean pots is the safest wild water, but treat it the same way before drinking.'],
      ['How do I purify water with bleach?', 'Filter it first if it is cloudy. Add 8 drops of plain 6% bleach per gallon, or 6 drops of 8.25% bleach, and double that for cloudy or very cold water. Stir and wait 30 minutes before you drink it.'],
    ],
  },
  'find-water': {
    intro: 'A person can only go about three days without water, less in the heat, so finding it comes before finding food. Start with the water already hidden in your home. Outdoors, water runs downhill and leaves signs you can learn to read.',
    have: ['Clean pots, bottles and buckets', 'A tarp, sheet or trash bags to catch rain', 'A cloth for collecting dew and straining', 'A way to make water safe: a pot to boil it, or plain bleach', 'Something to dig with'],
    faq: [
      ['Where can I find water in my house when the taps are dry?', 'The water heater tank (turn off its power or gas, then let it cool), the toilet tank (not the bowl, and only if there is no blue cleaner or tablet in it), melted ice cubes, and the liquid from canned food.'],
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
      ['How do I build an emergency shelter with a tarp?', 'Tie a line between two trees, hang the tarp over it and weigh down the edges with rocks or logs. A poncho or trash bags work too. Then make a thick bed of leaves under you.'],
      ['How long before dark should I start building?', 'At least 2 hours. Look for something to improve first, such as a rock overhang, a fallen tree or a thick evergreen, because that is faster than building from nothing.'],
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
      ['Is a 72-hour kit the same as a 3-day emergency kit?', 'Yes. 72 hours is 3 days. Both names mean the supplies to get your household through the first 3 days of a storm, blackout or other emergency without outside help.'],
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
      ['How do I store bulk food so it keeps?', 'Dry staples keep best in food-grade buckets with mylar bags and oxygen absorbers, in a cool, dry, dark place. Only use oxygen absorbers with fully dry food. Damp food sealed without air can grow botulism, a deadly poison.'],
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

// ---------- disaster pages: intro and common questions ----------
export const HAZARD_EXTRAS = {
  hurricane: {
    intro: 'A hurricane gives you days of warning, and that is its one gift. The wind is frightening, but water does most of the killing, from storm surge on the coast and flooding inland. The weeks without power afterwards are the long part, so your plan needs to cover both the storm and the month after it.',
    faq: [
      ['What is the difference between a hurricane watch and a warning?', 'A watch means hurricane conditions are possible in your area, usually within about 2 days. A warning means they are expected, usually within about a day and a half. Finish getting ready during the watch. By the warning you should be leaving or staying put.'],
      ['Should I evacuate or stay for a hurricane?', 'If you live near the coast, in a flood zone or in a mobile home, plan to leave early. If officials tell your area to leave, go. Roads jam and flood, so the last moment is too late.'],
      ['How much food and water do I need for a hurricane?', 'Aim for 2 weeks. That is 14 gallons of water per person, plus food that needs no cooking. Shops empty days before the storm.'],
      ['What is the eye of the storm?', 'The calm in the middle. The sky can clear and the wind can drop, then the wind comes back from the other side. Stay inside until the whole storm has passed.'],
      ['Is tap water safe after a hurricane?', 'Treat it as unsafe until you are told otherwise. Boil it for 1 minute or treat it with plain bleach.'],
      ['What kills people after the storm has passed?', 'Floodwater, generators run indoors or too close to the house, and cleanup injuries. Stay out of floodwater, run generators outside far from windows, and wear boots and gloves.'],
      ['How do I prepare my house for a hurricane?', 'Cut plywood to fit your windows or fit storm shutters, and bring in anything the wind could throw. Store 2 weeks of water and food, fill the car, and put cash, medicine and papers in one waterproof bag.'],
      ['How do I stay safe during a hurricane?', 'Stay in an inside room or hallway, away from windows, until the whole storm has passed. If water rises inside, go up, and take a tool that can break through the roof.'],
    ],
  },
  tornado: {
    intro: 'A tornado gives you minutes, sometimes less. There is no time to make a plan when the siren goes, so the plan has to exist already: one safe spot that everyone in the house can reach in under a minute, with shoes and a flashlight waiting there.',
    faq: [
      ['What is the difference between a tornado watch and a warning?', 'A watch means tornadoes are possible, so stay alert and know where you will go. A warning means one has been seen or picked up on radar. Go to your safe spot right now.'],
      ['Where is the safest place in a house during a tornado?', 'A basement. If you have none, a small inside room on the lowest floor with no windows, like a closet, hallway or bathroom. Get under something sturdy and cover your head and neck.'],
      ['Should I open the windows before a tornado?', 'No. It does not protect the house and it wastes time you need to reach shelter.'],
      ['What if I am in a car or outside?', 'Get into a sturdy building if you can. With no shelter, lie flat in a ditch or low spot and cover your head. Do not shelter under a highway bridge, and do not try to outrun it through traffic.'],
      ['Is a mobile home safe in a tornado?', 'No. Find a sturdy building nearby that you can run to, and go as soon as a warning is given.'],
      ['What are the signs a tornado is close?', 'A loud roar like a train, a dark green sky, large hail or a sudden calm.'],
      ['How do I prepare for a tornado?', 'Pick your safe spot today and practice getting everyone there in under a minute. Keep shoes, a flashlight, a whistle and a helmet for each person in it, and get a battery or hand-crank weather radio.'],
      ['What should I do right after a tornado?', 'Wait for the roar to pass fully, because another can follow. Put on sturdy shoes, stay away from fallen wires, and get out if you smell gas. Then check on your neighbors.'],
    ],
  },
  earthquake: {
    intro: 'An earthquake comes with no warning at all, so everything that protects you is done on a calm day beforehand. Most injuries come from things that fall and break, not from buildings coming down. Strapping furniture and knowing three moves, drop, cover and hold on, covers most of the risk.',
    faq: [
      ['What should I do during an earthquake?', 'Drop to your hands and knees, cover your head and neck, and hold on until the shaking stops. Get under a sturdy table if one is close.'],
      ['Should I stand in a doorway?', 'No. A doorway is no safer than the rest of the house, and it does not protect you from things that fall or fly.'],
      ['Should I run outside when the shaking starts?', 'No. Falling glass and bricks near the outside of buildings hurt the most people. Stay in and take cover until the shaking stops.'],
      ['What if I am in bed?', 'Stay there and cover your head with a pillow. Keep shoes and a flashlight under the bed for afterwards, because there will be broken glass.'],
      ['What do I do after an earthquake?', 'Put on shoes, check everyone for injuries, and expect aftershocks. If you smell gas or hear hissing, get everyone out first. Then shut the gas off at the outside meter, if it is safe to reach. Leave buildings with big cracks or leaning walls.'],
      ['Can an earthquake cause a tsunami?', 'Yes. If you are near the coast and the shaking was strong or went on for a long time, walk to high ground right away. Do not wait for a warning.'],
    ],
  },
  wildfire: {
    intro: 'A wildfire can move faster than you can run, and the smoke arrives before the flames. Leaving early is the whole plan. The work you do beforehand is about two things: making the house harder to light, and making it possible to be out of the door in minutes.',
    faq: [
      ['When should I evacuate from a wildfire?', 'As soon as you see or smell it close, or as soon as you are told to. Do not wait for an official order if the fire is near. People who leave early get out.'],
      ['How do I protect my house from wildfire?', 'Clear dry leaves, brush and firewood 5 feet back from the house, and clean dry leaves and needles off the roof and out of the gutters. That gap matters most.'],
      ['What should I wear when leaving a wildfire?', 'Long cotton or wool clothes, sturdy shoes, and a mask or dry cloth over your nose. Do not wear synthetic clothes, which melt.'],
      ['What if I am trapped by a wildfire in my car?', 'Park in a clear area away from brush, close the windows and vents, and lie on the floor under a wool blanket or coat.'],
      ['Is it safe to go home after a wildfire?', 'Wait until it is fully burned out, because fires flare up again in wind. Watch for smoking stumps and ash pits, wet ash down before sweeping, and do not drink tap water until you know it is clean.'],
      ['What should be on a wildfire evacuation checklist?', 'Water, masks, medicine, papers and sturdy shoes in a go bag by the door. The car facing out with at least half a tank. As you leave, shut all windows and doors and turn off the gas.'],
      ['How do I make a wildfire evacuation plan?', 'Know two ways out by car and one on foot, and agree on a meeting place outside the area. Then leave as soon as you see or smell fire close by.'],
    ],
  },
  flood: {
    intro: 'Floods are the most common disaster there is, and they happen far from rivers and coasts too. Most people who die in floods are in cars. The rules are short: get to higher ground early, and never walk or drive into moving water.',
    faq: [
      ['How much water does it take to float a car?', 'About 1 foot of moving water can float a car, and 6 inches can knock a person over. You cannot tell how deep or fast water is by looking at it.'],
      ['What is the difference between a flood watch and a flood warning?', 'A watch means flooding is possible. A warning means it is happening or about to. On a warning, move to higher ground now.'],
      ['What should I do if my car stalls in floodwater?', 'Get out and move to higher ground. Do not stay with the car.'],
      ['Should I turn off the power in a flood?', 'Yes, at the main switch, but only if you can reach it while dry. Never touch anything electrical while standing in water.'],
      ['Is floodwater dangerous to touch?', 'Yes. Floodwater carries sewage and chemicals. Wash with soap and clean water after any contact, and do not let children play in it.'],
      ['Can I eat food that touched floodwater?', 'No. Throw out any food that touched floodwater, even if it is sealed in cardboard or a screw-top jar.'],
    ],
  },
  winter: {
    intro: 'A winter storm can leave you with no heat and no power for days, and cold does its harm quietly, often indoors. The plan is to shrink your home down to one warm room and keep everyone dry, fed and together. The other danger is the heat source itself: fumes from stoves and generators kill people every winter.',
    faq: [
      ['How do I stay warm in a winter power outage?', 'Pick one small room and live in it. Close the doors, hang blankets over windows and doorways, wear layers and a hat, and sleep together in a tent or blanket fort inside that room.'],
      ['Can I use a grill, oven or camp stove for heat?', 'No. A grill, camp stove, gas oven or generator used indoors for heat gives off fumes that kill without warning. Keep a battery carbon monoxide alarm.'],
      ['What should I do if I am stuck in my car in a blizzard?', 'Stay with the car. Run the engine for 10 minutes each hour with a window cracked, and keep the tailpipe clear of snow.'],
      ['How do I stop pipes from freezing?', 'Let taps drip and open the cabinet doors under sinks. If a pipe bursts, shut off the main water valve.'],
      ['What are the signs of frostbite and hypothermia?', 'Numb, white skin is frostbite. Shivering with confusion is hypothermia. Both need warming right away. See our guide to warming someone up safely.'],
      ['Can I eat snow for water?', 'Melt it first. Eating snow chills your body.'],
    ],
  },
  heat: {
    intro: 'Heat kills more people than storms do, and it does it slowly enough that people do not notice until they are in trouble. With no power there is no air conditioning, so you cool the body directly: water inside, water on the skin, shade and moving air.',
    faq: [
      ['How much water should I drink in extreme heat?', 'Drink before you are thirsty. When working, aim for a cup every 20 minutes. Store at least 1.5 gallons per person per day for a heat wave. Pale pee means you are doing well.'],
      ['Do fans help in extreme heat?', 'A fan alone stops helping above about 95°F. Wet your skin and clothes as well, so the moving air can carry heat away.'],
      ['How do I keep a house cool with no power?', 'Close windows and curtains by day and open everything at night. Stay in the coolest room, usually the lowest floor on the shady side.'],
      ['Who is most at risk in a heat wave?', 'Babies, older people and pets overheat first. Check on them often. Never leave anyone in a parked car, even for a minute.'],
      ['What are the warning signs of overheating?', 'Headache, cramps, dizziness or feeling sick. Stop, cool down and drink. Someone who is hot and confused needs cooling right now. See our guide to cooling someone down fast.'],
    ],
  },
};

// ---------- prepper glossary ----------
export const GLOSSARY = [
  ['Boil-water notice', 'An official warning that tap water may carry germs. Boil it at a full rolling boil for 1 minute before you drink it or cook with it.', '/guides/how-to-make-water-safe-to-drink/'],
  ['Bug in', 'Staying at home to ride out an emergency. For most people and most disasters, this is the right plan.'],
  ['Bug out', 'Leaving home fast because it is no longer safe, for example ahead of a wildfire, flood or hurricane.'],
  ['Bug out bag (BOB)', 'A packed bag that lets you leave in minutes and get by for about 3 days. Also called a go bag or 72-hour bag.', '/prep/3-day-emergency-kit/'],
  ['Bug out location (BOL)', 'The place you plan to go if you have to leave home, such as a relative’s house away from the danger.'],
  ['Carbon monoxide (CO)', 'A gas with no smell or color, made by generators, grills, stoves and engines. It kills people in power outages. Never run those indoors or in a garage.'],
  ['Deep pantry', 'A larger stock of the ordinary food your family already eats, used and replaced as you go.'],
  ['EDC (everyday carry)', 'The few useful things you carry every day, like a small flashlight, a knife or multi-tool, and a lighter.'],
  ['FIFO (first in, first out)', 'Eating your oldest stored food first and putting new food at the back, so nothing goes out of date.'],
  ['Generator', 'A machine that makes electricity from gasoline, propane or natural gas. Run it outside only, at least 20 feet from the house.', '/prep/generator-for-power-outage/'],
  ['Get home bag', 'A small bag kept at work or in the car with what you need to walk home if roads and transport stop.'],
  ['Go bag', 'Another name for a bug out bag: a packed bag by the door for leaving in a hurry.', '/prep/3-day-emergency-kit/'],
  ['Grid down', 'A long, wide power outage. When the grid is down, water pumps, fuel pumps, card payments and phone networks often stop too.', '/guides/power-is-out-what-to-do-first/'],
  ['Heirloom seeds', 'Open-pollinated seeds. You can save seed from the plants and grow the same crop next year, which you cannot rely on with hybrid seeds.'],
  ['MRE (meal, ready to eat)', 'A sealed military-style meal that keeps for years in a cool place and needs no cooking.', '/prep/mre-guide/'],
  ['Mylar bags', 'Foil-lined bags used with oxygen absorbers inside food-grade buckets to keep dry food like rice and beans for many years.', '/prep/1-year-prepper-supply-list/'],
  ['NOAA weather radio', 'A radio that picks up the National Weather Service’s round-the-clock broadcasts and alerts. Battery and hand-crank models work when power and phones are out.'],
  ['Off-grid', 'Living without public power, water or sewer, using your own sources instead.'],
  ['Oxygen absorber', 'A small packet that removes oxygen from a sealed container so stored dry food lasts longer.'],
  ['Potable water', 'Water that is safe to drink.', '/guides/how-to-make-water-safe-to-drink/'],
  ['Prepper', 'Someone who gets ready ahead of time for emergencies, from a 3-day storm kit to a year of supplies.', '/prep/'],
  ['Rule of threes', 'A rough guide to priorities: about 3 minutes without air, 3 hours without shelter in harsh weather, 3 days without water, 3 weeks without food.'],
  ['Shelter in place', 'Staying indoors where you are because going outside is more dangerous.'],
  ['SHTF', 'Short for “stuff hits the fan”: prepper slang for a serious, wide emergency.'],
  ['Situational awareness', 'Paying attention to what is going on around you so you notice trouble early.'],
  ['Storm surge', 'Sea water pushed onto land by a hurricane. It is the deadliest part of most hurricanes.', '/disasters/hurricane/'],
  ['TEOTWAWKI', 'Short for “the end of the world as we know it”: prepper slang for a collapse that does not get fixed in weeks or months.', '/prep/first-year-plan/'],
  ['Tourniquet', 'A tight band put high on an arm or leg to stop life-threatening bleeding.', '/guides/how-to-stop-bad-bleeding/'],
  ['Water filter and water purifier', 'A filter strains out dirt and most germs. Purifying, by boiling or with bleach, kills germs. Neither removes fuel or chemicals.', '/guides/how-to-make-water-safe-to-drink/'],
];

/**
 * Skill path pages. Every fact here comes from the app's own cards on that path
 * (or from the sources listed), so the page and the guides never disagree.
 */
export const PATH_EXTRAS = {
  water: {
    intro: 'A person can go weeks without food but only a few days without water, so water is the first skill to learn. This path takes you from the easy part, saving tap water while it still runs, to the hard part, having a clean supply all year. Learn the guides in order. Each one covers a gap the one before it leaves open.',
    have: ['Clean pots, jugs and bottles with lids', 'Plain, unscented household bleach', 'A clean cloth or coffee filters', 'A pot and a way to boil water', 'Sturdy trash bags and a bucket'],
    faq: [
      ['How much water does one person need a day?', 'Plan on 1 gallon per person per day for drinking and cooking. A family of four needs about 12 gallons to get through 3 days. Add more for pets, hot weather and washing.'],
      ['What is the safest way to make water drinkable?', 'Boiling. Bring the water to a full rolling boil for 1 minute, or 3 minutes high in the mountains, then let it cool. If the water is cloudy, let it settle and pour it through a clean cloth first.'],
      ['Where can I find water in my home when the taps are dry?', 'The water heater tank (turn off its power or gas, then let it cool), the toilet tank (not the bowl, and only if it has no blue cleaner in it), melted ice cubes and the liquid in canned food. Rain you catch yourself is the safest water from outdoors.'],
      ['Why is a toilet guide on the water path?', 'Because waste is how water gets dirty. A latrine or toilet too close to your water undoes everything else. Keep it at least 200 feet from any well, stream or lake, and downhill from where you collect water.'],
    ],
    src: [S.readyWater, S.cdcWater, S.epaWater],
  },
  fire: {
    intro: 'Fire gives you heat, light, cooked food and safe water, which is why everything else on this path depends on the first guide. Start with building a fire that lights the first time, then learn to cook and light a room safely, then how to keep people warm and spot the signs when someone is getting dangerously cold.',
    have: ['Matches or lighters kept dry, in more than one place', 'Dry tinder: paper, lint or bark shavings', 'A grill or camp stove for outdoor cooking', 'A flashlight or headlamp for each person', 'Dry socks, hats and layers for everyone'],
    faq: [
      ['What do I need to start a fire?', 'Three piles, gathered before you light anything: tinder such as dry grass, paper or lint, kindling such as twigs thinner than a pencil, and fuel such as wrist-thick dead wood. Collect twice what you think you need.'],
      ['Can I cook indoors on a grill or camp stove when the power is out?', 'No. A grill, camp stove or open fire must be used outdoors, well away from doors and windows. The fumes hold carbon monoxide, which has no smell and can kill.'],
      ['How far ahead do I need to cut firewood?', 'Months. Fresh-cut wood needs 6 months to a year to dry. For this winter, gather dead branches and dead standing trees first, because they are already dry.'],
      ['How do I know someone is getting too cold?', 'Watch for hard shivering, slurred words, clumsiness or sleepiness. Get them out of the wind, rain and snow, and swap wet clothes for dry ones.'],
    ],
    src: [S.readyPower],
  },
  food: {
    intro: 'Food is a long game. In the first days the job is to save what is already in your fridge and count what is in the cupboard. After that it turns to keeping food without a fridge and bringing in more: a garden, wild plants you are sure of, fish, eggs and grain. This is the longest path, and the early guides matter most.',
    have: ['A cooler and ice, or frozen water bottles', 'A written list of every can, bag and jar', 'Salt, for keeping meat and fish', 'Seeds, or sprouting potatoes and dry beans', 'A spade and a sunny patch near water'],
    faq: [
      ['How long does food stay safe in a fridge with no power?', 'About 4 hours if the door stays shut. A full freezer lasts about 2 days and a half-full one about 1 day. Keep both doors closed, because cold escapes every time you open them.'],
      ['How do I work out how long my food will last?', 'Bring it all to one place and count it. An adult needs about 2,000 calories a day, and labels show the calories. With no labels, one pound of dry rice, beans, flour or pasta feeds one adult for about a day.'],
      ['What should I plant first?', 'Beans and potatoes. They give the most food for the least skill and land. Pick a spot with sun for most of the day and start small, with a bed you can reach across without stepping on it.'],
      ['Is it safe to eat wild plants?', 'Only a plant you can name for sure. If you are not sure, leave it. Hunger takes weeks to do harm, and the wrong plant can do it in a day. Start with a few that are easy to know, such as dandelion and cattail.'],
    ],
    src: [S.readyFood, S.foodSafety],
  },
  shelter: {
    intro: 'Cold and wet can put a person in danger faster than hunger or thirst, so shelter comes before food. This path covers a night outdoors, what to do the moment you realise you are lost, finding your way without a compass and making yourself easy to find. It ends with keeping a group safe and your gear in working order.',
    have: ['A tarp, plastic sheet or large trash bags', 'Cord or rope', 'A whistle and a small mirror', 'Warm layers and a hat', 'A needle and strong thread'],
    faq: [
      ['What should I do first if I am lost?', 'Stop. Sit down, breathe and stay where you are. People who stay put get found faster. Then get warm and dry: put on layers and get out of the wind and rain.'],
      ['How do I signal for help without a phone?', 'Three of anything means help: 3 whistle blasts, 3 shouts, 3 flashes or 3 fires. Pause, then repeat. Get into the open and as high as is safe, such as a clearing, hilltop, shoreline or roof.'],
      ['When should I start building a shelter?', 'At least 2 hours before dark. Pick a spot that is dry, flat and out of the wind, away from dead trees, cliffs and river banks that can flood.'],
      ['How can I find north without a compass?', 'Use the sun. It rises in the east and sets in the west. In the United States it sits in the south at midday, so midday shadows point north.'],
    ],
    src: [],
  },
  medicine: {
    intro: 'These are the injuries and illnesses most likely to put a life at risk when help can’t come, in the order to learn them. Bad bleeding comes first because it can be over in minutes. Read each guide now, while things are calm, so the steps are familiar when you need them. If you can reach 911 or a doctor, do that first. General info, not medical advice.',
    have: ['Clean cloths or gauze', 'Soap and clean water', 'Gloves', 'Sugar and salt, for a rehydration drink', 'Something stiff for a splint, such as a rolled magazine'],
    faq: [
      ['What first aid should I learn first?', 'Bad bleeding, then CPR, then choking. Those three can be over in minutes, so there is no time to look them up. Cuts, burns, broken bones and caring for someone sick come after.'],
      ['How do I stop bad bleeding?', 'Press hard, right on the wound, with a clean cloth or your bare hand. Keep pressing for at least 10 minutes and do not lift to peek. The bad bleeding guide has every step.'],
      ['How long should I cool a burn?', 'Cool it with cool, clean water for 20 minutes. With no running water, pour it slowly from a jug or keep re-wetting a clean cloth. Take off rings, watches or tight clothes near the burn unless they are stuck to the skin.'],
      ['Does this replace a first aid class?', 'No. A hands-on class is the best way to learn CPR and bleeding control, and a doctor or 911 always comes first when you can reach them. These guides are for when you cannot.'],
    ],
    src: [],
  },
  make: {
    intro: 'Rope frays, pots crack, clothes wear thin and tools go blunt. This path is about making and mending the things that wear out. It starts with what needs nothing but your hands, such as rope from plants and a needle and thread, and works up to charcoal, clay, mud brick, leather, cloth and shaping steel.',
    have: ['A needle, strong thread and dental floss', 'A sharp knife and a way to sharpen it', 'A bucket and a steel drum or large can', 'Hardwood ash and saved fat, for soap', 'Scrap steel and a heavy hammer'],
    faq: [
      ['What can I make first with no tools?', 'Rope and string. You need only your hands and some fibers: the inner bark of dead branches, nettle or milkweed stalks, long grass, or strips of cloth or plastic bags. Pull a fiber hard and knot it. If it does not snap, it will make string.'],
      ['Why does soap matter so much?', 'Soap prevents more sickness than any medicine, because clean hands stop germs before they spread. It can be made from two things most groups have: white ash from hardwood fires and saved fat.'],
      ['How do I know if dirt is clay?', 'Wet a lump and roll it into a snake as thick as a finger. If it bends into a ring without cracking, it is clay. Look in stream banks, pond edges and road cuts.'],
      ['Should I mend things or make new ones?', 'Mend first. Fix small damage right away, because a small tear soon becomes a ruined coat. Making new takes far more time and material than a few stitches.'],
    ],
    src: [],
  },
  community: {
    intro: 'People last longer together than alone, but only if the group stays healthy, fair and hopeful. This path covers the habits that prevent most sickness, how to make decisions and share the night watch, and how to keep track of the date and the stores. It ends with looking after spirits, children, elders and each other.',
    have: ['Soap and a place to wash hands', 'Paper and pencils', 'A wall or board for rules and the date', 'A whistle or bell for the night watch', 'Plain honey and salt'],
    faq: [
      ['What keeps a group from falling apart?', 'A few fair rules agreed together before there is trouble, written where everyone can see them, and a meeting on the same day every week where everyone old enough to work may speak.'],
      ['Which habits prevent the most sickness?', 'Washing hands, boiling or treating water, and keeping waste away from water and food. Germs get in through the mouth, nose, eyes and any break in the skin, so those few habits block most of them.'],
      ['How do we keep track of the date with no phones?', 'Write down the full date today, while a phone still works, then mark one line for every day after. Give one person the job each morning and a second person to check them.'],
      ['How do you keep spirits up in a long emergency?', 'Keep a daily rhythm: get up, eat, work and sleep at the same times. Give everyone a job that matters, including children, older people and anyone who is hurt. Feeling useful steadies people.'],
    ],
    src: [],
  },
};

/** "What's happening?" pages. Same rule: facts come from the linked cards or the sources listed. */
export const SIT_EXTRAS = {
  hurt: {
    intro: 'When someone is hurt, the hardest part is knowing where to start. Check the two things that cannot wait first: bad bleeding, and whether they are awake and breathing. After that, match what you see to a guide below. Each one gives big, plain steps, one action at a time.',
    faq: [
      ['What should I check first when someone is hurt?', 'Bad bleeding and breathing. If blood is flowing, spurting or soaking through, press hard on the wound. If they will not wake up and are not breathing normally, start CPR. Everything else can wait a moment.'],
      ['What are the basic first aid steps?', 'Stop bad bleeding first by pressing hard on the wound. Next, check that they are awake and breathing, and start CPR if they are not. Then treat what is left, such as burns, cuts and broken bones, and keep them warm.'],
      ['What if I am not sure what is wrong?', 'Go by what you can see: blood, a burn, a limb that looks bent, trouble breathing, hard shivering or someone who is far too hot. Pick the guide that matches. If you can reach 911 or a doctor, do that first.'],
      ['Can I use these guides without internet?', 'On this website you need a connection. In the Last App iPhone app, every guide is saved on the phone and works with no signal, with a picture for each step.'],
    ],
    src: [],
  },
  power: {
    intro: 'Most power outages end within a few hours, but storms and grid failures can last days. The order matters: protect your home from fire first, then your food, then your phone battery, then heat or cooling. These guides use what is already in most homes.',
    faq: [
      ['What should I do first when the power goes out?', 'Grab a flashlight instead of candles and unplug TVs and computers so a surge does not damage them when the power returns. Then keep the fridge and freezer shut.'],
      ['How long is food safe in the fridge without power?', 'About 4 hours if the door stays shut. A full freezer holds for about 2 days and a half-full one for about 1 day.'],
      ['Is it safe to run a generator in the garage?', 'No. Never run a generator, grill or camp stove indoors or in a garage, even with the door open. The fumes hold carbon monoxide, which has no smell and can kill.'],
      ['Should I save water during a power outage?', 'Yes. Fill pots, bottles and the bathtub with water while the taps still run. Plan on 1 gallon for each person each day.'],
    ],
    src: [S.readyPower, S.foodSafety],
  },
  water: {
    intro: 'If the taps are dry or the water is not safe, work through four jobs in order: save whatever still comes out, make any water safe before you drink it, find more, and keep the toilet from becoming a health problem. Plan on 1 gallon per person per day.',
    faq: [
      ['What should I do first when the water stops?', 'Save what is left. If any taps still run, fill every clean pot, bottle, jug and bowl and put lids on them. Fill the bathtub and sinks for washing and flushing.'],
      ['Can I drink water from the water heater?', 'Yes. The water heater tank is one of the best sources in a home. Turn off its power or gas, then let it cool. The toilet tank also works, but not the bowl, and only if there is no blue cleaner or tablet in it.'],
      ['How do I make water safe to drink?', 'Bring it to a full rolling boil for 1 minute, or 3 minutes high in the mountains, then let it cool. If it is cloudy, let it settle and pour it through a clean cloth first.'],
      ['How do I flush a toilet with no running water?', 'Pour a bucket of water that is not for drinking straight into the bowl. With no spare water, line the dry bowl or a sturdy bucket with two trash bags.'],
    ],
    src: [S.readyWater, S.cdcWater, S.epaWater],
  },
  storm: {
    intro: 'A storm warning gives you something most emergencies do not: time. Use the hours before it arrives for the jobs that become impossible later, such as filling water containers, charging phones and fuelling the car. Then open the plan for your kind of storm.',
    faq: [
      ['What should I do first when a storm is coming?', 'Fill water containers and the bathtub, charge every phone and power bank, fill the car with fuel, bring in or tie down anything loose outside, and put medicine, papers, cash and chargers in one bag by the door.'],
      ['How much water should I store before a storm?', 'Plan on 1 gallon per person per day, for at least 3 days. A family of four needs about 12 gallons. Fill the bathtub as well, for washing and flushing.'],
      ['Should I stay or leave?', 'If officials tell you to leave, go, and go early. Roads fill up and flood. If you stay, the plan for your kind of storm shows the safest place in the home.'],
    ],
    src: [S.readyKit, S.readyPlan],
  },
  temp: {
    intro: 'Heat and cold are dangerous in the same quiet way: a person slides into trouble without noticing. There are two different jobs here. One is helping a person who is already too hot or too cold. The other is keeping a home liveable with no heating or air conditioning.',
    faq: [
      ['What are the signs someone is too cold?', 'Hard shivering, slurred words, clumsiness or sleepiness. Get them out of the wind, rain and snow, and swap wet clothes for dry ones.'],
      ['How do I stay warm in a house with no heat?', 'Put on layers before you feel cold: a snug layer next to the skin, a thick loose layer, and something that blocks wind on top. Cover your head, neck, hands and feet. Dry socks matter most.'],
      ['Who is most at risk in extreme heat?', 'Babies, older people and pets overheat fastest. Check on them often, and never leave a child or a pet in a parked car, even for a minute.'],
    ],
    src: [],
  },
  leave: {
    intro: 'Leaving early is almost always safer than leaving late. Fire, flood water and traffic all move faster than people expect. If you are told to go, or you see flames, rising water or smell gas, go now. The list below is what to grab, and the guides after it cover the trip itself.',
    faq: [
      ['What should I take if I have to leave fast?', 'Water, medicine, phone and charger, papers and cash, warm clothes and sturdy shoes. Take pets, with their food and a leash or carrier.'],
      ['How do I make an emergency evacuation plan?', 'Decide where you would go and pick two ways to get there. Agree on a meeting place outside your area, keep a go bag by the door, and keep the car at least half full. Then practice it once with everyone at home.'],
      ['Should I turn off the gas, water and power before I go?', 'Only if there is time and you know how. Do not delay leaving to do it. Leave a note on the door saying where you went and when.'],
      ['Is it safe to drive through flood water?', 'No. Never walk or drive into moving water. Six inches can knock you over and 1 foot can float a car. Take roads you know, and do not drive around road barriers.'],
    ],
    src: [S.readyPlan, S.readyKit],
  },
};

/** Topic pages (/guides/<topic>/). Facts come from the app's own cards in that topic. */
export const TOPIC_EXTRAS = {
  camping: {
    intro: 'Most camping advice assumes you can call for help. Out past the last cell tower, you can’t. These guides are for that trip, and for anyone who ends up outside with no signal because they are lost, the grid is down or home is gone. Start with the trip plan and the 10 essentials before you leave, then read the campsite, lightning and bear guides. Fire, shelter, safe water, finding your way and signaling for help each have their own guide too.',
    faq: [
      ['What should I do before camping with no cell service?', 'Leave a trip plan with someone who is not going: where you will be, your route, your car and the day and time you will be back. Tell them to call the rangers or emergency services if you are late. Save a map of the area on your phone while you still have internet, and pack the 10 essentials.'],
      ['What are the 10 essentials?', 'A map and compass, a headlamp or flashlight, sun protection, extra clothes, a first aid kit, fire starters, a knife and repair kit, an extra day of food, water and a way to make more safe, and emergency shelter such as a tent, tarp or space blanket.'],
      ['Does my phone’s GPS work without cell service?', 'Yes. GPS works with no cell service, so a map you saved before the trip can still show where you are. An iPhone 14 or newer can also text emergency services by satellite in many countries, when you are outside with a clear view of the sky.'],
      ['Is a tent safe in a thunderstorm?', 'No. A tent gives no protection from lightning. Get into a car with a hard roof or a building if one is close. If not, get off hilltops and ridges, stay away from tall lone trees and water, spread out, and wait 30 minutes after the last thunder.'],
      ['What do I do if I meet a bear?', 'Stay calm and don’t run. Talk in a calm voice, stand your ground and slowly wave your arms. If it is not moving, back away slowly and sideways. If a grizzly attacks, play dead on your stomach. If a black bear attacks, fight back.'],
      ['How far from water should I camp?', 'At least 200 feet, about 70 big steps, from lakes and streams. Stay out of low ground next to streams and out of dry streambeds, which can flood in minutes from rain miles away.'],
    ],
  },
  'first-aid': {
    intro: 'Most first aid advice ends with "call for help". These guides are for the times you cannot: the lines are down, the roads are closed or help is hours away. Each one gives a single action per step, with a picture, in the order to do them. Read the first three now, while things are calm.',
    faq: [
      ['Which first aid guides should I read first?', 'Bad bleeding, CPR and choking. Those three can be over in minutes, so there is no time to look them up. Burns, broken bones, cuts and the rest can be read as you need them.'],
      ['What do I do if someone is choking?', 'If they can cough or talk, let them keep coughing. If they cannot, lean them forward and give 5 firm slaps between the shoulder blades. The choking guide has every step, including what to do next.'],
      ['What if I have no first aid kit?', 'Most steps work with what is in a home: a clean cloth and firm pressure for bleeding, cool clean water for a burn, a stick or a rolled magazine to hold a broken limb still.'],
      ['Is this medical advice?', 'No. It is general information for when help can’t come. If you can reach 911 or a doctor, do that first.'],
    ],
  },
  'outdoor-survival': {
    intro: 'Outdoors, the dangers come in a set order: cold and wet first, then water, then being found. Food comes last. These guides follow that order, from building a shelter and making water safe to starting a fire, finding your way and signaling for help.',
    faq: [
      ['What matters most if I am stuck outdoors?', 'Shelter. Cold, wind and wet are the danger, so shelter comes before food. Start at least 2 hours before dark, and use what is already there first, such as a car, a rock overhang or a thick evergreen.'],
      ['What should I do if I get lost?', 'Stop. Sit down, breathe and stay where you are. People who stay put get found faster. Then get warm and dry before anything else.'],
      ['How do I make water from a stream safe to drink?', 'Let cloudy water settle and pour it through a clean cloth. Then bring it to a full rolling boil for 1 minute, or 3 minutes high in the mountains, and let it cool.'],
      ['How do I call for help with no phone signal?', 'Three of anything means help: 3 whistle blasts, 3 shouts, 3 flashes or 3 fires. A whistle carries much farther than your voice and saves your strength.'],
    ],
  },
  'power-outage': {
    intro: 'A power outage takes away light, heat, cooking, the fridge and, after a while, running water. These guides take them one at a time, using what is already in the house. Start with what to do in the first hour, then keep your food cold and your phone alive.',
    faq: [
      ['What should I do first in a power outage?', 'Use flashlights, not candles. Keep the fridge and freezer shut. Unplug TVs and computers so a surge does not damage them, and put your phone in Low Power Mode.'],
      ['How long does food last in the fridge with no power?', 'About 4 hours with the door shut. A full freezer lasts about 2 days and a half-full one about 1 day. Eat fridge food first, then freezer food, then cans and dry food.'],
      ['How can I cook with no power?', 'Outside, on a grill, camp stove or fire, well away from doors and windows. A gas stovetop may still work if you light the burner with a match.'],
      ['Why should I store water in a power outage?', 'Fill pots, bottles and the bathtub while the taps still run. Plan on 1 gallon for each person each day, for drinking and cooking.'],
    ],
  },
  vehicles: {
    intro: 'When there is no mechanic to call, a car that will not start or a flat tire can leave you stuck. These guides are written for people who have never opened a hood. Each one starts with the simple checks, tells you what the car is telling you, and says clearly when to stop.',
    faq: [
      ['Why won’t my car start?', 'Listen when you turn the key. Nothing at all and no dash lights means an empty battery or a loose battery cable. Fast clicking means a weak battery. An engine that spins normally but never catches is usually not getting fuel.'],
      ['What order do jumper cables go on?', 'Red to the plus post of the dead battery, red to the plus post of the good battery, black to the minus post of the good battery, and the last black clamp to bare metal on the dead car, away from the battery. Take them off in the reverse order.'],
      ['When should I not jump-start a car?', 'If the dead battery is cracked, swollen, leaking or smells like rotten eggs, do not jump it.'],
      ['Can I charge my phone from a car that does not run?', 'Yes. Any car with a battery will do. Turn the key one click to ACC without starting the engine and use the USB port or a USB car charger in the round 12-volt socket.'],
    ],
  },
  'power-radio': {
    intro: 'With the grid down, small amounts of power matter a lot: a charged phone, a working flashlight, a radio for news. These guides stick to low-power jobs a beginner can do safely, and they start with the safety rules, because wall power, generators and damaged batteries can do real harm.',
    faq: [
      ['Where is it safe to run a generator?', 'Outside, at least 20 feet from the house, with the exhaust pointing away from every window, door and vent. Never run one inside a house, garage, basement, shed or porch, even with the doors open.'],
      ['Can I plug a generator into a wall socket?', 'No. It sends power back down the lines and can kill a neighbor or a repair worker. Plug things straight into the generator with a thick outdoor extension cord.'],
      ['How do I get news when phones and internet are down?', 'Use a radio. Every car has one. Try FM first in the daytime, and AM after dark, when signals travel hundreds of miles. Listen at the start of each hour, when most stations read the news.'],
      ['What should I do with a swollen or hot battery?', 'Stop using it and unplug it. If it is not smoking, carry it outside and set it on bare dirt, concrete or stone, far from anything that burns. If it is hissing or smoking, do not pick it up. Get everyone away from the smoke.'],
      ['Which walkie-talkie channels reach farthest?', 'On the common FRS radios sold in pairs, use channels 1 to 7 or 15 to 22 for distance. Channels 8 to 14 are low power and reach less than half a mile.'],
    ],
  },
  'long-term-survival': {
    intro: 'After the first days, the job changes from getting through tonight to getting through the season. These guides cover the weeks and months after: making food last, growing and catching more, keeping clean, caring for someone sick and getting ready for winter.',
    faq: [
      ['How do I make food last when no more is coming?', 'Bring it all to one place and count it. An adult needs about 2,000 calories a day. Divide the food by the number of people and days, eat what spoils first, and count again every week.'],
      ['How far should a latrine be from water?', 'At least 200 feet, about 70 big steps, from any well, stream or lake, and downhill from where you get water.'],
      ['When should I start cutting firewood for winter?', 'Months ahead. Fresh-cut wood needs 6 months to a year to dry. For this winter, gather dead branches and dead standing trees first, because they are already dry.'],
      ['What should I plant first?', 'Beans and potatoes. They give the most food for the least skill and land.'],
    ],
  },
  rebuild: {
    intro: 'These are old skills, the kind every village once had: growing staple food, making rope, soap, pots, bricks and cloth, shaping steel, and living well as a group. None of them are quick, and most take practice. They are here so the knowledge is on your phone if you ever need it.',
    faq: [
      ['Which rebuilding skill should I learn first?', 'Rope and mending. Rope needs only your hands and some plant fibers, and fixing what you have comes before making new.'],
      ['Can soap really be made at home?', 'Yes, from white hardwood ash and saved fat. It is worth the work, because soap prevents more sickness than any medicine.'],
      ['How does a group make fair decisions?', 'Meet on the same day every week, where everyone old enough to work may speak. Pick someone to run the meeting and someone to write down what is decided, and change them every month.'],
      ['Do these guides need power or special tools?', 'No. They are written for no power and few tools. Some, such as the forge and charcoal guides, need a steel drum, scrap steel and a lot of care.'],
    ],
  },
  // Storm cleanup. Google shows this page for "storm damage cleanup", so it is written as one checklist in a safe order.
  // Every line comes from the app's own cards (chainsaw, roof tarp, flooded house, generator, electricity, food, water, cuts),
  // from the "afterwards" lists on the disaster pages, or from FEMA's FloodSmart page on documenting damage.
  // {card-id} becomes a link to that guide.
  'storm-cleanup': {
    intro: 'The storm has passed, but the cleanup is when many people get hurt: chainsaw cuts, falls from roofs and ladders, live wires, generator fumes and mold. This storm damage cleanup checklist puts the jobs in a safe order. Check for danger, take photos for insurance, stop more rain getting in, then dry the house within 1 to 2 days. It works after a hurricane, tornado, flood or wind storm, and it is written for when power and phones are still down.',
    blocks: [
      { h: 'Before you touch anything: the safety check', kind: 'check', lead: 'Walk around the outside first, in daylight. Do not start work until every line here is clear.', items: [
        'Stay at least 35 feet, about three car lengths, from any power line that is down or sagging, and from anything it touches. <a href="{elec-safe}">Electricity safety rules</a>',
        'Treat every wire as live, even in a blackout. Power can come back with no warning, or from a neighbor’s generator.',
        'Smell gas or hear hissing? Get everyone out first. Then shut it off at the outside meter, if it is safe to reach.',
        'Stay out of floodwater. It hides holes, live wires, sewage and snakes.',
        'Roof sagging, cracking or creaking? Stay off it, and keep everyone out of the rooms below.',
        'Go inside by daylight. Leave at once if you hear cracking or creaking.',
        'Wet wires or outlets? Turn the power off at the main switch first, but only if you can reach it without standing in water.',
        'Put on sturdy shoes or boots and heavy gloves before you move anything. There will be glass and nails, and small cuts get infected fast in floodwater.',
      ] },
      { h: 'Take photos for insurance before you clean', kind: 'check', lead: 'Do this before you move, fix or throw out anything. These steps come from FEMA’s flood insurance guidance. Your own insurer may ask for more, so check with them when you can reach them.', items: [
        'Take clear photos and videos of everything damaged before you clean it, fix it or throw it out. Take wide shots of each room, then close-ups.',
        'Photograph the water lines on walls, furniture and appliances, and any damage to floors, ceilings and the foundation.',
        'Write down the serial numbers of damaged electronics and appliances.',
        'Keep small samples of damaged carpet, drywall and insulation to show the insurance agent.',
        'Once it is photographed, throw away anything that is a health risk right away, like spoiled food and moldy clothes, cushions and pillows.',
        'Contact your insurance company as soon as you can.',
        'Save every receipt for repairs and for things you buy to replace what was lost.',
        'Talk to your insurer before you sign a contract with a repair company or pay one.',
      ] },
      { h: 'Storm damage cleanup, in order', kind: 'steps', lead: 'Work from what can hurt you today to what will cost you next week.', items: [
        'Clear only what blocks your way. Leave trees resting on wires, or big trees on the house, alone: they can fall or shift without warning. For the rest, see <a href="{chainsaw}">how to use a chainsaw safely after a storm</a>. Never cut alone, above your shoulders or from a ladder.',
        'Stop more rain getting in. If you can stop a leak from inside the attic or from the ground, do that. If not, wait for a dry, calm day and <a href="{roof-tarp}">cover the damaged roof with a tarp</a>. Never work on a roof alone.',
        'Running a generator? Put it outside, at least 20 feet from the house, with the exhaust pointing away from every window, door and vent. <a href="{generator}">How to run a generator safely</a>',
        'Start drying the house within 1 to 2 days. Mold starts growing that fast. Open the doors and windows, and run fans that blow out a window if you have power.',
        'Throw out what can’t be cleaned and dried fast: mattresses, carpet and its pad, rugs, couches, pillows, stuffed toys, books and paper.',
        'Cut out wet drywall and insulation that floodwater touched.',
        'Scrub hard surfaces with soap and water. For mold, use no more than 1 cup of bleach in 1 gallon of water. Then rinse and let everything dry completely. <a href="{mold}">How to clean up a flooded house and stop mold</a>',
        'Check your food. A closed fridge keeps food safe for about 4 hours, a full freezer for about 2 days. Throw out any food that touched floodwater. <a href="{food-cold}">How to keep food from spoiling</a>',
        'Treat tap water as unsafe until you know the supply is clean. Boil it for 1 minute or use bleach. <a href="{water}">How to make water safe to drink</a>',
        'Look after yourself. Take breaks, because tired hands slip. Wash your hands when you finish, and <a href="{wound}">clean any cuts</a> with soap and water and keep them covered.',
      ] },
      { h: 'What to wear', kind: 'check', lead: 'None of it? Do the jobs you can do safely without it and leave the rest.', items: [
        'For wet, moldy rooms: an N95 mask, rubber or nitrile gloves, goggles that seal around your eyes, and rubber boots.',
        'For a chainsaw: hard hat, safety glasses, ear protection, heavy gloves, boots that cover the ankle, and chainsaw chaps if you have them.',
        'For a roof: soft, grippy shoes, and a helper to hold the ladder.',
      ] },
      { h: 'What not to do', kind: 'dont', items: [
        'Don’t run a generator, pressure washer or grill inside, in a garage or near windows.',
        'Don’t mix bleach with ammonia or any other cleaner. It makes a poison gas.',
        'Don’t cut near power lines or anything touching them.',
        'Don’t go up on a roof in rain or wind, or onto a wet or sagging roof.',
        'Don’t switch the power back on if wiring got wet.',
        'Don’t taste food to check it. When in doubt, throw it out.',
        'Don’t clean mold if you have asthma, allergies, lung disease or a weak immune system. Let someone else do it.',
        'Don’t lift more than 50 pounds on your own. Lift heavy things with a partner.',
      ] },
    ],
    faq: [
      ['What should I do first after storm damage?', 'Check for danger before anything else: downed power lines, the smell of gas, floodwater and a roof or walls that sag or creak. Then take photos of the damage for insurance, stop more rain getting in, and start drying the house within 1 to 2 days.'],
      ['Should I take photos before cleaning up storm damage?', 'Yes. Take clear photos and videos of everything damaged before you clean it, fix it or throw it out, including the water lines on walls. Write down the serial numbers of damaged appliances, keep small samples of damaged carpet and drywall, and save every receipt.'],
      ['How soon does mold start after a flood or a roof leak?', 'Within 1 to 2 days. Getting things dry fast matters more than any cleaner. Open the house up, pull out wet carpet, and cut out wet drywall and insulation that floodwater touched.'],
      ['How far should I stay from a downed power line?', 'At least 35 feet, about three car lengths, and the same from anything the line touches. The ground around it can be live. Treat every wire as live, even in a blackout.'],
      ['Is it safe to run a generator in the garage while I clean up?', 'No. Never run a generator inside a house, garage, basement, shed or porch, even with the doors open. Put it outside, at least 20 feet from the house, with the exhaust pointing away from windows, doors and vents.'],
      ['What should I throw away after a flood?', 'Anything that can’t be cleaned and dried fast: mattresses, carpet and its pad, rugs, couches, pillows, stuffed toys, books and paper. Throw out any food that touched floodwater, and cut out wet drywall and insulation.'],
      ['Can I clear fallen trees myself?', 'Small ones, with care: wear a hard hat, safety glasses, ear protection, gloves and boots, cut at waist height or lower, and never cut alone. Leave trees resting on wires, or big trees on the house, alone.'],
    ],
    src: [{ by: 'FloodSmart (FEMA, National Flood Insurance Program)', title: 'Document damage', url: 'https://www.floodsmart.gov/recover/document-damage' }],
  },
};
