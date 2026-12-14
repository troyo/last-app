# Step pictures for the big-emergency, babies-and-pets and storm-cleanup cards (src/lib/crisis-cards.ts).
# Named rb-<card>-<step>.webp so tools/art/index-rebuild.mjs and the auto Show me pick them up.
P="Style: warm, friendly modern flat vector illustration for a survival guide app, like a premium Headspace or Apple Health explainer. Soft subtle paper grain, gentle soft shadows, rounded simple shapes, people have kind calm faces with simple features. Objects, animals' surroundings, buildings, vehicles and tools never have faces. Palette: warm sunrise orange, soft amber, sage green, deep navy blue, on a plain soft warm light-gray background with a faint round sun-glow circle behind the action. {who}Clear, calm, reassuring, not scary, no injuries or blood shown. Clean uncluttered composition with lots of space, {frame}. No text, no letters, no labels, no numbers.{extra}"
PEOPLE="The main person is an adult wearing a sage green t-shirt and dark gray trousers; the second person is an adult wearing a blue t-shirt and navy trousers. "
ONE="The person is an adult wearing a sage green shirt and dark gray trousers. "
NO=" Shown with a big red 'not allowed' circle with a diagonal red slash over it."
H=" Hands only, no faces. Exactly two hands, each with five fingers."
BABY=" The baby is a calm sleeping infant with a round face."
AWAKE=" The baby is a calm, awake infant with open eyes and a round face, held semi-upright."
S={
# ---- drowning
'rb-drowning-0':(1,"A person stands firmly on a grassy riverbank, cupping one hand by their mouth and calling out, while pointing with the other hand toward a small head and raised arm in the water a short way out. The person stays on dry land."),
'rb-drowning-1':(2,"A person lies flat on their stomach on a wooden dock, holding out a long wooden pole over the water. A second person in the water, shoulders up, grabs the far end of the pole."),
'rb-drowning-2':(2,"A person standing on a lakeshore throws an orange ring-shaped life buoy on a rope toward a second person in the water, who reaches for it. A dotted arc shows the throw."),
'rb-drowning-3':(2,"A person swims holding a bright orange foam float out in front of them, offering it to a second person in the water who holds onto the float with both hands. The two bodies do not touch; the float is between them."),
'rb-drowning-4':(2,"On a grassy bank beside water, a person kneels beside a second person who lies on their back, wet, and leans close to their face to look, listen and feel for breathing, one hand on the person's shoulder."),
'rb-drowning-5':(2,"Side view on a grassy bank: a person kneels beside a second person who lies flat on their back, unconscious with eyes closed. The helper's one hand rests on the lying person's forehead tilting the head back, the other hand's two fingers lift the chin up, and the helper's mouth is lowered close over the lying person's open mouth to give a rescue breath."),
'rb-drowning-6':(2,"On a grassy bank, a person kneels beside a second person who lies on their back, unconscious with eyes closed and a relaxed neutral face. The helper's arms are straight, shoulders right above, both hands stacked on the center of the chest, pushing down firmly. Small down-and-up arrows beside the hands."),
'rb-drowning-7':(2,"On a grassy bank, a person kneels on both knees on the grass a little behind a second person in a blue t-shirt, who lies on their side in the recovery position with eyes closed: the top leg bent with its knee resting on the ground in front, the top hand tucked under the cheek, mouth angled toward the ground. The helper's knees stay on the grass, not touching the lying person; one helper hand rests on the lying person's shoulder."),
# ---- nuclear
'rb-nuclear-0':(1,"A person lies face down flat on the ground behind a low stone wall, arms tucked under their body and head down, wearing long sleeves and long trousers. Far in the distance on the horizon behind the wall is a soft bright white glow in the sky. The person is not looking at it."),
'rb-nuclear-1':(1,"A person walks quickly toward the open front door of a solid red brick building with small windows. A simple round clock shape floats above showing a short time."),
'rb-nuclear-2':(1,"A person standing just outside an open door takes off a dusty outer jacket, holding it away from their body. Fine gray dust specks on the jacket only. A plastic bag waits on the ground."),
'rb-nuclear-3':(0,"Cut-away side view of a two-story brick house with a basement. A small family of three people sits together in the middle of the basement, far from the outside walls and roof, with blankets and water jugs. The basement is highlighted with a soft green glow; the upper rooms are plain."),
'rb-nuclear-4':(1,"Inside a home, a person closes and latches a window. Nearby a floor fan and a wall air-conditioning unit are switched off, shown by small off-switch symbols. The door behind is shut."),
'rb-nuclear-5':(1,"In a bathroom, a person washes their face and hands at a sink with soap and running water, a bar of soap beside the tap. Clean folded clothes wait on a stool."),
'rb-nuclear-6':(0,"Cut-away view of a basement room with a family of three resting calmly on blankets with water jugs, canned food and a battery radio. A simple day-and-night symbol (sun then moon then sun) on the wall shows a full day passing."),
'rb-nuclear-7':(1,"Inside a home, a person sits calmly on a couch holding a phone with no signal bars, deciding to stay put. Through the window a quiet street; the front door is closed and locked."),
# ---- fallout-clean
'rb-fallout-clean-0':(1,"A person slowly and carefully peels off a dusty outer jacket, holding it away from their face, keeping their hands away from their eyes, nose and mouth. Fine gray dust specks on the jacket only."),
'rb-fallout-clean-1':(0,"Close-up: two hands tie the top of a plastic bag shut. The bag holds folded dusty clothes. A curved arrow points from the bag to a spot far away by an outside wall."+H),
'rb-fallout-clean-2':(1,"A person in a shower cubicle, seen from the shoulders up behind a frosted glass panel, washing their hair with shampoo foam under warm water. A bar of soap and a bottle on a shelf."),
'rb-fallout-clean-3':(0,"Close-up: a hand gently wipes a soapy forearm with a soft washcloth using light, gentle strokes. A small adhesive bandage covers a spot on the forearm and stays dry."+H),
'rb-fallout-clean-4':(1,"A person stands at a bathroom sink washing their hands and face with soap and plenty of running water."),
'rb-fallout-clean-5':(0,"Close-up: a hand wipes the back of another hand with a damp folded cloth. A bowl of water sits nearby."+H),
'rb-fallout-clean-6':(1,"A person gently wipes their closed eyelid with a clean damp cloth. A box of tissues sits nearby on the counter."),
'rb-fallout-clean-7':(1,"A person pulls on a clean sweater taken from a dresser drawer inside a bedroom. The drawer is open with neatly folded clean clothes."),
# ---- pandemic
'rb-pandemic-0':(2,"A cozy living room: a person reads on a couch while a second person sets a table, both relaxed at home. Through the window the street outside is quiet and empty."),
'rb-pandemic-1':(0,"Close-up of two hands rubbing together with white soap foam under a running kitchen tap. A small round timer shape with a curved arrow floats beside them."+H),
'rb-pandemic-2':(1,"A person wearing a snug light-blue face mask covering both nose and mouth, pressing the mask's top edge to fit the nose, standing at a front door ready to go out."),
'rb-pandemic-3':(2,"Two people standing in a line at an outdoor market, spaced apart, with a dotted double-headed arrow on the ground between them showing the gap, about two long strides. Both wear masks."),
'rb-pandemic-4':(1,"A person coughs into the bend of their raised elbow, turned away from a table."),
'rb-pandemic-5':(0,"Close-up: a hand in a yellow rubber glove wipes a door handle with a cloth. A spray bottle sits nearby on a small table."+H),
'rb-pandemic-6':(2,"Doorway of a bedroom: a person in a mask hands a tray with a bowl of soup and a glass of water to a second person resting in bed under a blanket. The bed has its own cup and a small trash bin beside it."),
'rb-pandemic-7':(0,"A tidy pantry shelf stocked with water jugs, canned food, rice, pasta, a first-aid kit and medicine bottles, neatly arranged."),
# ---- unrest
'rb-unrest-0':(1,"A person walks away calmly down a quiet side street, looking back over their shoulder at a distant crowd with raised flags and signs at the far end of a main road. Plenty of distance between them."),
'rb-unrest-1':(1,"Inside a home at dusk, a person turns the lock on the front door. On a side table nearby: a phone on a charger, water bottles, a bag of food and a medicine box."),
'rb-unrest-2':(1,"A person walks briskly but calmly away along a sidewalk, away from a distant crowd, phone put away in a pocket. Arrows on the ground point away from the crowd."),
'rb-unrest-3':(1,"Top-down view of a dense crowd of simple rounded figures moving one way. One person in a sage green shirt moves diagonally toward the edge of the crowd and an open side street, shown by a curved arrow."),
'rb-unrest-4':(1,"A person walks on a sidewalk keeping to the side away from a row of large shop windows and glass doors, which are shown on the far side of the path."),
'rb-unrest-5':(0,"Top-down view of a road: "+"a simple rounded navy blue car"+" turns off early into a side street, shown by a curved arrow, well before a distant crowd blocking the road ahead. The side street is open, not a dead end."),
'rb-unrest-6':(1,"A person who has parked a navy blue car on a side street walks away from it calmly, pressing a key fob to lock it, heading toward the open door of a shop."),
'rb-unrest-7':(1,"A person walks up a grassy slope away from a low drifting gray haze at the bottom of the hill, covering their nose and mouth with the collar of their shirt. An arrow points uphill."),
# ---- tear-gas
'rb-tear-gas-0':(1,"A person walks quickly uphill away from a low drifting gray haze lying at the bottom of the hill, into clear fresh air. An arrow points uphill."),
'rb-tear-gas-1':(0,"Close-up: a hand holds a small open contact lens case and drops a tiny clear contact lens into a small trash bin."+H),
'rb-tear-gas-2':(1,"A person bends over a sink, tilting their head to one side while pouring clean water from a bottle gently over one open eye, the water running away from the other eye. A simple round timer shape floats nearby."),
'rb-tear-gas-3':(0,"Close-up: two hands use blunt-tipped scissors to cut up the front of a t-shirt lying flat on a table, instead of pulling it over a head."+H),
'rb-tear-gas-4':(0,"Close-up: two hands place a tied plastic bag with clothes inside into a second plastic bag."+H),
'rb-tear-gas-5':(1,"A person stands under a shower behind a frosted glass panel, shown from the shoulders up, washing their hair with soap foam under running water."),
'rb-tear-gas-6':(0,"Close-up: two hands wash a pair of glasses with soap foam under a running tap."+H),
# ---- baby-feed
'rb-baby-feed-0':(1,"A mother in a sage green top sits calmly in an armchair by a window breastfeeding a small baby wrapped in a soft blanket, shown modestly with the baby held close to her chest."+BABY),
'rb-baby-feed-1':(0,"Close-up: a small sealed bottle of ready-to-feed liquid baby formula next to a clean baby bottle on a kitchen counter, with a small green tick beside the bottle of formula."),
'rb-baby-feed-2':(0,"Close-up: two hands rub clear hand sanitizer gel together above a kitchen counter."+H),
'rb-baby-feed-3':(0,"A pot of water at a rolling boil on a small camping stove outdoors next to a sealed jug of bottled water. A simple round timer shape with a curved arrow floats nearby."),
'rb-baby-feed-4':(0,"Close-up: a hand pours water from a jug into an empty baby bottle first, while a can of powdered formula with a scoop rests on the counter waiting. A curved arrow goes from the jug to the bottle."+H),
'rb-baby-feed-5':(0,"Close-up: two hands shake a closed baby bottle with the cap on, with small motion lines around it."+H),
'rb-baby-feed-6':(1,"A parent sits holding a calm baby and feeding it from a small baby bottle. A simple round clock shape floats nearby showing a short time."+AWAKE),
'rb-baby-feed-7':(1,"A parent sits holding a calm baby upright on their lap and gently tilts a small paper cup of milk so it just touches the baby's lips, letting the baby sip."+AWAKE),
# ---- baby-care
'rb-baby-care-0':(2,"A small cozy room with a closed door and a rug, two adults and a toddler gathered together under blankets on a couch, a battery lantern on the table. Through the window it is snowing."),
'rb-baby-care-1':(0,"A soft cozy baby outfit laid flat: a long-sleeved onesie, footed pajamas on top and soft socks, no hat, arranged as layers side by side with a plus sign between them."),
'rb-baby-care-2':(0,"Top-down view: a calm sleeping baby in a zipped sage green wearable blanket (sleep sack), lying on its back in an empty crib with a fitted sheet. No pillows, toys or loose blankets."+BABY),
'rb-baby-care-3':(0,"Side view of a simple wooden crib: a calm baby sleeps on its back on a firm flat mattress with a fitted sheet, wearing a sleep sack, nothing else in the crib."+BABY),
'rb-baby-care-4':(1,"A bedroom at night: a person sleeps in an adult bed while a baby sleeps in its own crib right beside the bed, close by in the same room."+BABY),
'rb-baby-care-5':(0,"Close-up: an adult's hand rests gently on the chest of a baby wearing a sleep sack to feel how warm the baby is."+BABY+" Only one adult hand shown, with five fingers."),
'rb-baby-care-6':(1,"A parent sits in a shady, cool room with closed curtains, holding a baby dressed in a light short-sleeved onesie. A hand fan rests nearby; bright sun outside the window."+BABY),
'rb-baby-care-7':(1,"Outdoors beside a house, a person stands next to a portable generator placed far from the house on the grass, with a long dotted line showing the big distance to the closed windows and door."),
# ---- pets
'rb-pets-0':(1,"A person walks out of a house carrying a pet carrier with a cat inside in one hand and holding a leash with a happy medium-size dog in the other, heading to a car."),
'rb-pets-1':(0,"A dog house in a yard with a loose chain lying on the empty ground, the dog not there."+NO),
'rb-pets-2':(0,"Items laid out neatly on a floor: a bag of pet food, a jug of water, two bowls, a leash, a pet carrier, a small medicine bottle and a folder of papers."),
'rb-pets-3':(0,"Close-up: a hand attaches a round metal tag to the collar of a calm, happy dog."+H),
'rb-pets-4':(1,"A person walks a dog on a short leash along a street with fallen branches, keeping the dog close beside them."),
'rb-pets-5':(1,"A person holds a dog on a leash and steers it away from a muddy brown puddle of floodwater on the road."+NO),
'rb-pets-6':(0,"A cozy quiet room: a cat curled up resting on its own bed with a favorite toy and a bowl of water, curtains half drawn, soft light."),
# ---- pet-hurt
'rb-pet-hurt-0':(1,"A person crouches slowly near a lying dog, keeping a little distance, one hand held low and open, approaching calmly and carefully."),
'rb-pet-hurt-1':(1,"A person kneels beside a calm medium-size dog and gently loops a long soft strip of cloth around the dog's long snout to make a loose muzzle. The dog has a long nose."),
'rb-pet-hurt-2':(0,"Close-up: a hand presses a folded clean cloth firmly on the side of a dog's front leg. No blood shown."+H),
'rb-pet-hurt-3':(1,"In the shade of a tree, a person gently pours cool water from a cup over the body and belly of a dog lying on its side panting, a bucket of cool water beside them."),
'rb-pet-hurt-4':(1,"In the shade, a person holds a small bowl of water low so a resting dog can lap a little."),
'rb-pet-hurt-5':(2,"Two people carefully slide a lying dog onto a flat wooden board, one supporting the dog's head and neck, the other the hips."),
'rb-pet-hurt-6':(0,"A calm cat wrapped snugly in a soft towel next to an open cardboard box with several small round air holes in the sides."),
# ---- chainsaw
'rb-chainsaw-0':(1,"A person stands ready in full chainsaw safety gear: orange hard hat, clear safety glasses, ear muffs, heavy work gloves, orange chainsaw chaps over trousers, and sturdy ankle boots. A chainsaw rests on the ground beside them."),
'rb-chainsaw-1':(1,"A person in a hard hat stands back and looks up at a fallen tree tangled near a sagging power line, keeping well away. A dotted circle on the ground marks a wide distance from the wire."),
'rb-chainsaw-2':(0,"Close-up: a hand pours fuel from a red fuel can with a spout into the tank of a chainsaw sitting on the ground, engine off. Far away in the background a small campfire, with a long dotted line showing the distance."+H),
'rb-chainsaw-3':(1,"A person kneels and holds a chainsaw firmly on the flat ground with one hand on the top handle and a boot through the rear handle, pulling the starter cord with the other hand."),
'rb-chainsaw-4':(1,"A person in safety gear stands with feet apart and firm, holding a chainsaw with both hands on its two handles, cutting a log on the ground."),
'rb-chainsaw-5':(1,"A person in safety gear cuts a fallen log at waist height or lower. Above them a high branch is marked with a red not-allowed circle."),
'rb-chainsaw-6':(0,"Side diagram of a chainsaw bar: the upper part of the bar's rounded tip is highlighted in red as a danger zone, with a curved red arrow showing the saw kicking up and back. The lower edge of the bar near the body is highlighted green."),
'rb-chainsaw-7':(0,"A fallen tree trunk bent under strain like a bow, pinned under another log, with small spring-shaped curved arrows showing it may snap back. A caution triangle shape with an exclamation mark beside it."),
'rb-chainsaw-8':(2,"A person in safety gear cuts branches off a fallen tree while a second person waits far back behind a dotted line on the ground, watching from a safe distance."),
# ---- roof-tarp
'rb-roof-tarp-0':(1,"A person stands in a yard on the ground looking up at a house roof with a sagging dip and missing shingles, hands on hips, studying it from below."),
'rb-roof-tarp-1':(0,"A house on a calm, dry, sunny day with clear sky and still trees, a ladder and a rolled blue tarp waiting at the side of the house."),
'rb-roof-tarp-2':(1,"A person looks up at an overhead power line near the edge of a house roof, carrying a fiberglass ladder held well away from the wire. A dotted gap shows the distance."),
'rb-roof-tarp-3':(0,"Side diagram: an extension ladder leaning against a house wall on flat firm ground. A simple right-angle triangle is drawn under it showing the foot set out a short distance from the wall, about one quarter of the ladder's height."),
'rb-roof-tarp-4':(0,"Side view: an extension ladder leaning on a roof edge, with its top sticking up well above the roof edge. The top three rungs are tinted red."),
'rb-roof-tarp-5':(2,"A person climbs a ladder facing it, both hands gripping the rails and one foot on a rung, a tool bag on their shoulder, while a second person on the ground holds the base of the ladder steady."),
'rb-roof-tarp-6':(1,"A person in soft grippy shoes and a helmet kneels carefully on a gently sloped dry roof, well back from the edge, testing the roof with one hand."),
'rb-roof-tarp-7':(0,"Simple side view of a house roof with a blue tarp laid over a damaged patch, extending up over the top ridge and a little down the other side. Small raindrops run down over the tarp, shown by arrows."),
'rb-roof-tarp-8':(0,"Close-up on a roof: a blue tarp's edge is rolled tightly around a long wooden board, and a hand drives a screw through the board into the roof with a cordless drill."+H),
# ---- mold
'rb-mold-0':(1,"A person standing on a dry floor in rubber boots flips the main switch on a gray electrical breaker panel to off. The floor under them is dry."),
'rb-mold-1':(1,"A person stands at the open front door of a house on a bright day, looking in carefully before stepping inside, holding a flashlight."),
'rb-mold-2':(1,"A person standing in full cleanup gear: white N95 face mask, sealed safety goggles, green rubber gloves and tall rubber boots."),
'rb-mold-3':(0,"A room with doors and windows wide open, a box fan in a window blowing air outside, shown by airflow arrows leaving the house."),
'rb-mold-4':(0,"A wet room drying: sunlight through open windows, a floor fan blowing across a bare wet floor, the walls drying. A simple sun-and-clock symbol shows one to two days."),
'rb-mold-5':(2,"Two people in gloves and masks carry a soggy rolled-up carpet out the front door to a pile at the curb with a wet mattress and couch cushions."),
'rb-mold-6':(1,"A person in mask, goggles and gloves cuts out the lower wet section of a drywall wall with a utility knife, showing the wooden studs behind. A dark water line marks where the flood reached."),
'rb-mold-7':(0,"Close-up: a hand in a green rubber glove scrubs a hard tiled wall with a stiff brush, next to a bucket of water. A plain bleach jug stands beside the bucket."+H),
'rb-mold-8':(0,"A clean, empty room with bare dry floor and studs, open windows and sunlight, everything drying. A small green tick floats in the corner."),
}
# Scenes rewritten after review (the first pictures broke a rule: dust flying, mixed skin tones,
# a flame lantern, sun on a hot baby, a hand at a hurt dog's mouth, an axe instead of a saw,
# a ladder leaning on nothing...). These are the briefs the kept pictures were made from.
REDO={
'rb-fallout-clean-0':"A person slowly and carefully peels an outer jacket off their shoulders, rolling it inward and holding it out at arm's length, away from their face. Their hands stay away from their eyes, nose and mouth. A few fine gray dust specks sit on the jacket fabric only; nothing falls or flies off it.",
'rb-fallout-clean-5':"A person standing at a kitchen counter wipes the back of their hand with a damp folded cloth. A bowl of clean water sits on the counter beside them.",
'rb-tear-gas-3':"Close-up from above: one person's two hands, both the same skin tone with matching sleeves, use blunt-tipped scissors to cut straight up the front of a t-shirt lying flat on a table. One hand holds the scissors, the other flattens the shirt."+H,
'rb-baby-feed-2':"A parent stands in a kitchen next to a baby bottle and a can of formula, pressing the pump of a hand sanitizer bottle to squirt gel into their open palm before making a bottle. Plain empty counter.",
'rb-baby-care-0':"A small cozy room with a closed door and a rug: two adults sit awake on a couch with a toddler between them, all wrapped in blankets and wearing sweaters. A battery-powered LED lantern with no flame glows on the table. Through the window it is snowing.",
'rb-baby-care-2':"Laid flat side by side: a zipped sage green baby sleep sack (wearable blanket) and a one-piece footed baby sleeper, each with a small green tick. Beside them a loose fluffy blanket with a red not-allowed circle and slash over it.",
'rb-baby-care-6':"A dim, shady, cool room: the curtains are fully closed so no sunlight comes in. A parent sits in an armchair holding a baby dressed only in a light short-sleeved onesie, gently fanning the air with a hand fan."+AWAKE,
'rb-pets-3':"Side view: a person kneels on the floor beside a calm, happy golden-brown dog that is sitting, and clips a round metal name tag onto the dog's navy collar. A pet carrier with a paper label stands nearby. One person, two arms, two hands.",
'rb-pet-hurt-0':"A person crouches slowly a safe distance away from a lying dog that looks hurt and wary, more than an arm's length apart, both hands kept close to their own body, watching the dog calmly before coming closer. A dotted gap on the ground shows the distance.",
'rb-chainsaw-1':"A fallen tree lies on the ground with its top branches resting against a sagging power line between two poles. A dotted circle on the ground surrounds the tree and the wire. A person in a hard hat stands OUTSIDE the circle, well away from it, looking up and around before doing anything.",
'rb-chainsaw-3':"A person in full safety gear (hard hat, safety glasses, ear muffs, gloves, orange chaps, boots) starts a chainsaw on flat ground: the saw sits on the ground, one hand presses the top handle down, the toe of one boot is through the rear handle, and the other hand pulls the starter cord. One person, two arms, two hands.",
'rb-chainsaw-5':"A person in a hard hat, safety glasses, ear muffs, gloves and orange chaps holds an orange CHAINSAW (not an axe) with both hands and cuts a fallen log lying on the ground, the cut at knee height. Above them, a high tree branch is marked with a red not-allowed circle and slash. One person, two arms, two hands.",
'rb-chainsaw-6':"Simple flat technical diagram, no people: side view of a chainsaw lying flat. The upper half of the rounded tip of the guide bar is shaded red as the danger zone, with a curved red arrow showing the saw kicking up and back toward the handle. The straight lower edge of the bar near the body is shaded green as the safe cutting area.",
'rb-chainsaw-8':"Wide outdoor scene on a sunny day: a worker in a hard hat and orange chaps trims small branches off a fallen tree with an orange chainsaw. Far back on the grass, behind a long dotted line, a second person stands calmly and watches. A big empty gap between them.",
'rb-roof-tarp-0':"A person stands on the lawn in front of a house and looks up at the roof, which has a few missing shingles and a small dip. They study it calmly from the ground.",
'rb-roof-tarp-2':"Beside a house, a person carries a long fiberglass ladder held flat and level at waist height, parallel to the ground. High above the edge of the roof runs an overhead power line. A long dotted gap shows the big distance between the ladder and the wire. The person looks up to check the wire.",
'rb-roof-tarp-3':"Simple side diagram: a tall house wall on the right and flat firm ground. An extension ladder leans against the wall at a steep angle, about 75 degrees, almost upright. Its foot sits only a short distance out from the wall, one quarter of the ladder's height. A small bracket on the ground marks that short gap and a tall bracket on the wall marks the height, labeled 1 and 4.",
'rb-roof-tarp-5':"Side view of a house wall with an extension ladder leaning firmly against the roof edge. A person climbs it facing the ladder, both hands gripping the rails, a tool bag slung on their shoulder. A second person stands on the ground holding the base of the ladder steady with both hands.",
'rb-roof-tarp-7':"Simple side view of a pitched house roof with no people. One big smooth blue tarp, with no holes, lies over the front slope and continues up over the top ridge and a little way down the back slope. The edges are held flat by wooden boards. Small arrows show rain running down over the tarp and off the edge.",
}
for k,v in REDO.items(): S[k]=(S[k][0],v)+S[k][2:]
import json
out={}
for k,v in S.items():
    kind,scene=v[0],v[1]; extra=v[2] if len(v)>2 else ''
    who={2:PEOPLE,1:ONE,0:''}[kind]
    frame='whole bodies fully in frame with margin around them' if kind in (1,2) else 'the subject centered and fully in frame'
    out[k]=scene+' '+P.format(who=who,frame=frame,extra=extra)
json.dump(out,open(__file__.replace('.py','.json'),'w'),indent=0)
print(len(out), max(len(v) for v in out.values()))
