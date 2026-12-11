# Step pictures for the Vehicles and fuel + Power, batteries and radio cards (src/lib/tech-cards.ts).
# Named rb-<card>-<step>.webp so tools/art/index-rebuild.mjs picks them up like the Rebuild pictures.
P="Style: warm, friendly modern flat vector illustration for a survival guide app, like a premium Headspace or Apple Health explainer. Soft subtle paper grain, gentle soft shadows, rounded simple shapes, kind calm faces with simple features. Palette: warm sunrise orange, soft amber, sage green, deep navy blue, on a plain soft warm light-gray background with a faint round sun-glow circle behind the action. {who}Clear, calm, reassuring, not scary. Clean uncluttered composition with lots of space, {frame}. No text, no letters, no labels, no numbers.{extra}"
PEOPLE="The main person is an adult wearing a sage green t-shirt and dark gray trousers; the second person is an adult wearing a blue t-shirt and navy trousers. "
ONE="The person is an adult wearing a sage green shirt and dark gray trousers. "
NO=" Shown with a big red 'not allowed' circle with a diagonal red slash over it."
H=" Hands only, no faces."
PM=" The only symbols allowed are one plus sign and one minus sign on the battery."
CAR="a simple rounded compact hatchback car in soft navy blue"
CAR2="a second simple rounded compact car in warm orange"
BATT="a black rectangular car battery with two round metal posts on top: the left post has a red plastic collar and a clear plus sign next to it, the right post has a black collar and a clear minus sign next to it"
HOOD="The car's hood is propped open, showing a simple tidy engine bay."
GEN="a portable generator: a boxy red-orange machine in a black tube frame with two small wheels and a pull cord"
MM="a yellow handheld multimeter with a round dial, a small gray screen, and one red and one black test lead"
S={
# ---- car-no-start
'rb-car-no-start-0':(1,"Inside a car seen through the open driver's door: a person sits in the driver's seat pressing the brake pedal with one foot, one hand on the gear lever, the other hand gently turning the steering wheel left and right. Small curved motion arrows beside the steering wheel."),
'rb-car-no-start-1':(0,"Close-up of a car dashboard: a hand holds a small black car key fob pressed directly against a round engine start button."+H),
'rb-car-no-start-2':(1,"A person sits in the driver's seat of "+CAR+" with the door open, turning the key, head tilted and one hand cupped behind an ear, listening carefully. Three small curved sound lines come from the front of the car."),
'rb-car-no-start-3':(0,"Close-up under an open car hood: two hands wiggle a cable clamp on a post of "+BATT+" to check if it is loose. Small motion lines by the clamp."+H,PM),
'rb-car-no-start-4':(0,"A dim car dashboard with faint, weak warning lights and a battery-shaped warning icon glowing dull orange, a hand turning the key in the ignition. Several small zigzag click marks near the key."+H),
'rb-car-no-start-5':(0,"Close-up low in a car engine bay: a hand taps a small metal cylinder-shaped starter motor, mounted low on the side of the engine, with the wooden handle of a hammer. Small tap lines."+H),
'rb-car-no-start-6':(0,"Close-up of a car fuel gauge on a dashboard with the needle resting at the empty end, next to a small fuel pump icon glowing orange."),
'rb-car-no-start-7':(1,"A person stands calmly beside "+CAR+" with the driver's door open, waiting with arms relaxed. A simple wall clock shape floats nearby showing time passing with a curved arrow around it. The car is switched off."),
# ---- jump-start
'rb-jump-start-0':(0,"Close-up of a damaged car battery under an open hood: the black battery case is bulging outward and has a visible crack with a little liquid leaking down the side."+NO),
'rb-jump-start-1':(0,"Top-down view of two cars parked nose to nose with a small clear gap between them, both hoods open: "+CAR+" and "+CAR2+". They do not touch."),
'rb-jump-start-2':(0,"Close-up: a hand clips a red jumper cable clamp onto the left post of "+BATT+". The clamp is bright red. The other post is empty."+H,PM),
'rb-jump-start-3':(0,"Two car batteries side by side in two open engine bays, left bay navy blue, right bay orange. One red jumper cable runs between them, a red clamp on the plus post of each battery. Both minus posts are empty. Each battery has a red collar on its plus post and a black collar on its minus post.",PM),
'rb-jump-start-4':(0,"Close-up in an orange car's engine bay: a hand clips a black jumper cable clamp onto the minus post of "+BATT+". A red clamp is already on the plus post of the same battery."+H,PM),
'rb-jump-start-5':(0,"Close-up in a navy blue car's engine bay: a hand clips a black jumper cable clamp onto a large bare shiny metal bolt on the engine block, clearly far away from the car battery which is visible at the other side of the engine bay with only a red clamp on it."+H),
'rb-jump-start-6':(1,"Two cars parked nose to nose with hoods open and red and black jumper cables linking them: a navy blue car and an orange car. A person sits in the driver's seat of the orange car, which is running, shown by small puffs from its exhaust pipe. The navy car is off."),
'rb-jump-start-7':(1,"Two cars nose to nose with hoods open and jumper cables linking them: a navy blue car and an orange car. A person sits in the navy blue car turning the key, and the navy car's headlights have just come on bright."),
'rb-jump-start-8':(1,"A person standing between two cars with open hoods lifts a black jumper cable clamp off a metal bolt on the engine of the navy blue car, holding it well away from the red clamp. The cars are a navy blue car and an orange car."),
# ---- flat-tire
'rb-flat-tire-0':(0,"Side view of "+CAR+" parked on flat hard ground well off to the side of a quiet road, with one rear tire clearly flat and squashed at the bottom, hazard lights blinking orange."),
'rb-flat-tire-1':(0,"Close-up of a car's front wheel on the ground with one large rock wedged tight in front of the tire and another large rock wedged tight behind it, so the wheel cannot roll."),
'rb-flat-tire-2':(1,"A person lifts a spare wheel out of the open trunk of "+CAR+", from a well under the raised trunk floor. A small scissor jack and an L-shaped wheel wrench lie on the ground beside them."),
'rb-flat-tire-3':(1,"A person pushes down with both hands on a wheel wrench fitted onto a lug nut of a flat tire. The car is still on the ground, not lifted. A curved arrow shows the wrench turning to the left, counterclockwise."),
'rb-flat-tire-4':(0,"Close-up low side view: a small scissor jack placed on the ground under the metal edge of a car body just behind the front wheel, lined up with a small notch in the metal seam. Two hands steady it."+H),
'rb-flat-tire-5':(1,"A person kneels beside "+CAR+", turning the handle of a scissor jack. The corner of the car is raised so the flat tire hangs just a little above the ground with a small gap under it. The person's body is beside the car, not under it."),
'rb-flat-tire-6':(1,"A person kneeling beside a jacked-up car pulls the wheel straight off toward themselves with both hands. Five lug nuts sit together in an upturned hubcap on the ground."),
'rb-flat-tire-7':(0,"Close-up front view of a car wheel with five lug nuts. A hand tightens one nut by hand. Curved arrows drawn across the wheel connect the nuts in a five-pointed star pattern, showing the order of jumping across to the opposite nut."+H),
'rb-flat-tire-8':(1,"A car is back down with all four wheels on the ground. A person presses down firmly with a foot on a wheel wrench fitted to a lug nut on the newly fitted wheel. The scissor jack lies on the ground beside them, removed."),
# ---- overheat
'rb-overheat-0':(0,"Close-up of a car dashboard: the temperature gauge needle is in the red hot zone, and a hand turns the heater dial all the way to the warm red side with the fan dial on high."+H),
'rb-overheat-1':(0,"Side view of "+CAR+" pulled over and stopped safely on the side of a road, engine off, a little white steam drifting from the edges of the closed hood."),
'rb-overheat-2':(1,"A person stands waiting calmly a few steps away from "+CAR+" whose hood is closed with a little steam at its edges. A simple clock shape with a curved arrow floats nearby to show waiting."),
'rb-overheat-3':(1,"A person leans over the open engine bay of a car, pointing at a black rubber hose that has a small split with a drip of green liquid. A small green puddle is on the ground under the engine."),
'rb-overheat-4':(0,"Close-up in a car engine bay: a see-through white plastic coolant tank with two level lines on its side. The green liquid inside is clearly below the lower line. A finger points at the low level."+H),
'rb-overheat-5':(0,"Close-up: a hand covered with a thick folded cloth rests on top of the round cap of a coolant tank in a car engine bay, turning it slowly. A tiny wisp of steam escapes from under the cloth."+H),
'rb-overheat-6':(1,"A person pours clear water from a plastic jug into the open plastic coolant tank in a car's engine bay, filling it up to the upper level line."),
'rb-overheat-7':(0,"Close-up of a car dashboard: the temperature gauge needle now sits safely in the middle of the gauge, and a hand rests on the steering wheel."+H),
# ---- car-stuck
'rb-car-stuck-0':(0,"Close-up of a car's rear wheel sunk deep in brown mud, spinning and flinging mud backward, with deep ruts."+NO),
'rb-car-stuck-1':(1,"A person in a warm coat kneels behind a car stuck in deep snow, scooping snow away from around the exhaust tailpipe with a gloved hand so the pipe is clear."),
'rb-car-stuck-2':(1,"A person with a small shovel digs mud away from in front of a car's wheel that is sunk in mud, making a gentle ramp in front of the tire."),
'rb-car-stuck-3':(0,"Top-down view of a car with its two front wheels pointing perfectly straight ahead. Two straight arrows point forward from the front wheels."),
'rb-car-stuck-4':(1,"A person kneels and wedges a rubber car floor mat and some leafy branches tight under the front of a car's drive wheel that sits in mud."),
'rb-car-stuck-5':(2,"A car eases slowly forward out of mud onto branches laid under its wheels, driven by a person at the wheel. A second person stands well off to the side at a safe distance, watching and giving a thumbs up."),
'rb-car-stuck-6':(0,"Side view of a car in a shallow muddy dip, with a curved double-headed arrow underneath showing it rocking gently forward and backward."),
'rb-car-stuck-7':(0,"Close-up: a hand presses the tip of a small stick into the air valve of a car tire sitting on soft sand, letting air hiss out. The bottom of the tire bulges wide on the sand."+H),
# ---- car-check
'rb-car-check-0':(0,"Side view of "+CAR+" parked on flat level ground with its hood propped open, engine off, in calm morning light."),
'rb-car-check-1':(0,"Close-up: two hands hold a long thin metal engine oil dipstick horizontally over a rag. The tip of the dipstick has two small notch marks and a film of golden-brown oil reaching between the two marks."+H),
'rb-car-check-2':(0,"Close-up in a car engine bay: a see-through white plastic coolant tank with two level lines on its side. The green liquid inside sits neatly between the two lines."),
'rb-car-check-3':(1,"A person crouches beside a car wheel pressing a small pencil-shaped tire pressure gauge onto the tire's air valve."),
'rb-car-check-4':(0,"Close-up: fingers push a copper penny coin edge-first into the tread groove of a car tire, with the head on the coin upside down, going into the groove."+H),
'rb-car-check-5':(0,"Close-up in a car engine bay: a finger points at a black rubber drive belt that has several small cracks across it, next to a black rubber hose with a visible bulge."+H),
'rb-car-check-6':(1,"A person crouches and looks under the front of a parked car at the ground, where there are two small puddles: one dark brown and one bright green."),
'rb-car-check-7':(2,"A car with its headlights and tail lights on. One person sits in the driver's seat and a second person stands behind the car giving a thumbs up at the glowing brake lights."),
# ---- car-battery
'rb-car-battery-0':(0,"Side view of a dusty "+CAR+" that has sat unused: a few dry leaves on the hood and windshield, and a small spider web by a wheel. Quiet and still."),
'rb-car-battery-1':(1,"A person drives "+CAR+" along an open country road on a sunny day, window down, relaxed."),
'rb-car-battery-2':(0,"Close-up: a hand with a small wrench loosens the cable clamp on the minus post of "+BATT+" and lifts the black cable off the post. The red cable on the plus post stays connected."+H,PM),
'rb-car-battery-3':(0,"Close-up: a hand scrubs a car battery post that has white-green crusty powder on it with an old toothbrush. A cup of water with a spoon and a small open box of white powder sit beside the battery."+H),
'rb-car-battery-4':(0,"Close-up: a hand with a small wrench tightens the clamp of a red cable onto the plus post of "+BATT+". The black cable waits loose beside the minus post, not yet connected."+H,PM),
'rb-car-battery-5':(0,"Close-up: the red test lead of "+MM+" touches the plus post of a car battery and the black test lead touches the minus post. The battery has a red collar on one post and a black collar on the other."+H),
'rb-car-battery-6':(0,"A car battery on a workbench connected to a small boxy battery charger by a red clip on one post and a black clip on the other, with a small green light glowing on the charger. An open window behind it."),
# ---- fuel
'rb-fuel-0':(0,"A red plastic fuel can next to a simple wall calendar with six pages fanned out, a curved arrow sweeping across the pages to show months passing."),
'rb-fuel-1':(0,"A red plastic fuel can and a yellow plastic fuel can stand side by side with their caps on tight. Beside them a glass bottle and a milk jug are crossed out with a red X."),
'rb-fuel-2':(0,"Cutaway side view of a red plastic fuel can filled with amber liquid almost to the top, with a clear small air gap left under the cap."),
'rb-fuel-3':(0,"A small garden shed standing well apart from a house, with three red fuel cans on a shelf inside the open shed door, in the shade of a tree."),
'rb-fuel-4':(0,"Close-up: a hand sticks a strip of pale tape onto the side of a red fuel can and marks it with a pen. The writing is only simple scribble lines, not readable."+H),
'rb-fuel-5':(1,"A person outdoors carefully pours a little amber fuel from a red fuel can into a clear glass jar that stands on a tree stump."),
'rb-fuel-6':(0,"Two clear glass jars side by side on a table outdoors. The left jar holds clear pale yellow liquid. The right jar holds dark cloudy brownish liquid with a separate clear layer of water at the bottom. A green tick floats above the left jar and a red X above the right jar."),
'rb-fuel-7':(1,"A person outdoors pours from two red fuel cans, one in each hand, into a funnel in a third can, mixing them."),
# ---- siphon
'rb-siphon-0':(0,"Two cars parked outdoors in an open yard with engines off and hoods closed, a red fuel can on the ground between them. In the corner, a lit match and a cigarette are crossed out with a red 'not allowed' circle."),
'rb-siphon-1':(0,"Side view: a red fuel can sits on the ground, clearly lower than the fuel filler opening on the side of a car. A dotted arrow curves downhill from the filler opening to the can."),
'rb-siphon-2':(1,"A person kneels by a car's open fuel filler, squeezing the rubber bulb of a hand siphon pump. One clear hose goes into the car's fuel filler and the other hose runs down into a red fuel can on the ground, with amber fuel flowing through it."),
'rb-siphon-3':(0,"Close-up of a car's open fuel filler neck with two clear hoses pushed in: one long hose that loops down to a red fuel can on the ground, and one short hose sticking out a hand's length."),
'rb-siphon-4':(0,"Close-up: two hands pack a wet cloth rag tightly around two clear hoses where they enter a car's fuel filler neck, sealing the opening."+H),
'rb-siphon-5':(1,"A person blows into a short clear hose that sticks out of a rag-sealed car fuel filler. A second longer hose from the same filler runs down into a red fuel can on the ground, with amber fuel flowing through it into the can."),
'rb-siphon-6':(1,"A person lifts the end of a clear hose high above the level of a car's fuel filler, holding it up over a red fuel can, so the amber fuel in the hose drains back and stops."),
'rb-siphon-7':(1,"A person outdoors screws the cap tightly onto a red fuel can. Behind them a few cloth rags are spread out flat on a fence in the open air to dry, far from a small house in the distance."),
# ---- car-layup
'rb-car-layup-0':(1,"A person pours a small bottle of liquid into the open fuel filler of "+CAR+" using a funnel."),
'rb-car-layup-1':(1,"A person crouches by a car wheel pumping up the tire with a foot pump that has a round pressure dial."),
'rb-car-layup-2':(0,""+CAR+" parked on dry level ground under a simple open-sided carport roof."),
'rb-car-layup-3':(0,"Close-up of a car's rear wheel with a wooden block wedged tight in front of the tire and another wooden block wedged behind it."),
'rb-car-layup-4':(0,"Close-up: a hand lifts a black cable clamp off the minus post of "+BATT+" and tucks the cable to the side, away from the post. The red cable stays on the plus post."+H,PM),
'rb-car-layup-5':(0,"Close-up of a car's exhaust tailpipe with a wad of gray steel wool stuffed into its opening and a bright red ribbon tied around the pipe, hanging down."),
'rb-car-layup-6':(0,"Close-up of a car's side window opened just a narrow finger-width gap at the top, with a hand holding one finger up next to the gap to show its size."+H),
# ---- bike-flat
'rb-bike-flat-0':(1,"A bicycle stands upside down resting on its seat and handlebars. A person flips open the small lever at the center of the front wheel and lifts the wheel out of the fork."),
'rb-bike-flat-1':(0,"Close-up: two hands use two small plastic tire levers hooked under the edge of a bicycle tire to pry one side of the tire up and over the wheel rim."+H),
'rb-bike-flat-2':(0,"Close-up: two hands pull a floppy black rubber inner tube out from inside a bicycle tire that is still half on the wheel rim."+H),
'rb-bike-flat-3':(0,"Close-up: two hands hold a section of a pumped-up black bicycle inner tube under water in a bowl. A stream of small bubbles rises from one spot on the tube."+H),
'rb-bike-flat-4':(0,"Close-up: fingertips slowly feel along the inside of a bicycle tire and find a small sharp thorn poking through. The other hand holds small pliers ready to pull it out."+H),
'rb-bike-flat-5':(0,"Close-up: a hand spreads a thin layer of glue from a tiny tube onto a roughened patch of a black bicycle inner tube lying on a table. A small square of sandpaper and a round orange-edged patch lie beside it."+H),
'rb-bike-flat-6':(0,"Close-up: a thumb presses a round orange-edged patch down hard onto a black bicycle inner tube lying on a table."+H),
'rb-bike-flat-7':(0,"Close-up: two thumbs push the edge of a bicycle tire back over the wheel rim, with the lightly pumped inner tube tucked inside the tire."+H),
'rb-bike-flat-8':(1,"A person pumps up the tire of a bicycle wheel with a tall floor pump, pushing the handle down with both hands. The wheel is back on the bicycle."),
# ---- bike-care
'rb-bike-care-0':(1,"A person standing beside a bicycle bends down and squeezes the front tire firmly between thumb and fingers to check it. A tall floor pump stands beside them."),
'rb-bike-care-1':(0,"Close-up of a bicycle handlebar: a hand squeezes the brake lever, and the lever stops with a clear gap of space between it and the handlebar grip."+H),
'rb-bike-care-2':(0,"Close-up of a bicycle brake lever on a handlebar: fingers turn the small round barrel adjuster where the brake cable comes out of the lever. A small curved arrow shows it turning."+H),
'rb-bike-care-3':(0,"Close-up of a bicycle wheel rim and its rubber brake pads: one pad is new and thick with clear grooves, and beside it a worn-out pad is thin and smooth with no grooves. A green tick by the new pad and a red X by the worn pad."),
'rb-bike-care-4':(0,"Close-up: a hand holds a rag wrapped around a bicycle chain while the other hand turns the pedal backward. The rag has black dirt streaks on it."+H),
'rb-bike-care-5':(0,"Close-up: a hand drips single drops of oil from a small oil bottle onto the links of a bicycle chain near the rear gears."+H),
'rb-bike-care-6':(1,"A person lifts a bicycle a little way off the ground by its frame and lets it drop, listening for rattles. Small motion lines near the wheels."),
# ---- elec-safe
'rb-elec-safe-0':(0,"Two groups of objects side by side with clear space between them. Left group: an AA battery, a USB cable and a car battery, with a small amber caution triangle above. Right group: a wall power socket, a portable generator and a boxy power inverter, with a larger red danger triangle above."),
'rb-elec-safe-1':(0,"A house wall with a power socket and a light switch, and a loose wire hanging from a ceiling light fitting. A hand reaching toward the wire is stopped by a big red 'not allowed' circle with a slash."),
'rb-elec-safe-2':(1,"A power line has fallen from a leaning wooden pole and lies across a street. A person stands far back at a long safe distance, about three car lengths away, holding an arm out to keep back. A dotted line on the ground marks the long gap between the person and the wire."),
'rb-elec-safe-3':(0,"A puddle of water on a floor with a plugged-in extension cord lying in it, and wet bare feet stepping toward it."+NO),
'rb-elec-safe-4':(0,"Close-up: a hand pulls a power plug out of a wall socket. A screwdriver and a small radio with its back cover still closed wait on a table beside it."+H),
'rb-elec-safe-5':(0,"A microwave oven, an old boxy tube television and a window air conditioner unit in a row, each with its case closed. A screwdriver pointing toward them is crossed out with a red 'not allowed' circle."),
'rb-elec-safe-6':(0,"Close-up: hands take off a metal wristwatch and a ring and set them in a small dish on a workbench, next to a car battery."+H),
'rb-elec-safe-7':(2,"A person kneels working on a car battery on the ground while a second person stands close by, watching attentively and holding a flashlight for them."),
# ---- generator
'rb-generator-0':(0,"Wide view of a house and its yard. Far from the house, across the lawn, sits "+GEN+". A dotted line with seven evenly spaced footprints stretches along the ground from the house wall to the generator, showing a long distance."),
'rb-generator-1':(0,"Top-down view of a house and "+GEN+" far out in the yard. Small gray exhaust puffs and an arrow point from the generator away from the house, toward the open yard and away from the windows and doors."),
'rb-generator-2':(0,""+GEN.capitalize()+" sits on a dry flat paving slab under a simple open-sided canopy roof on four posts, with light rain falling around it. The generator stays dry and all four sides are open to the air."),
'rb-generator-3':(1,"A person outdoors pours fuel from a red fuel can through a funnel into the top tank of a switched-off portable generator in a black tube frame. No cords are plugged in."),
'rb-generator-4':(1,"A person outdoors pulls the starter cord of a portable generator in a black tube frame. No cords are plugged into it yet. An orange extension cord lies coiled on the ground nearby, unplugged."),
'rb-generator-5':(0,"A thick orange outdoor extension cord runs from a portable generator in the yard, along the ground and in through a slightly open door of a house, to a refrigerator plugged into the end of the cord."),
'rb-generator-6':(0,"Close-up: a finger points at a small silver rating label on the back of a refrigerator near its power cord. The label has only simple scribble lines, not readable. Beside it, a small lamp and a phone charger wait on the floor."+H),
'rb-generator-7':(1,"A person stands waiting beside a switched-off portable generator outdoors with a red fuel can on the ground at their feet, cap closed. Small heat shimmer lines rise from the generator's engine. A simple clock shape with a curved arrow floats nearby to show waiting."),
# ---- battery-test
'rb-battery-test-0':(0,"Close-up of "+MM+". A hand turns the round dial so its pointer aims at a section marked with a capital V beside a short straight line.",' The only symbol allowed is one capital letter V with a straight line on the multimeter dial.'),
'rb-battery-test-1':(0,"Close-up of the bottom of a yellow handheld multimeter with three round sockets in a row. A hand pushes the plug of a black test lead into one socket; the plug of a red test lead is already in the socket beside it."+H),
'rb-battery-test-2':(0,"Close-up: a single AA battery held between two test lead tips. The red tip touches the end with the small raised button, and the black tip touches the flat end. A yellow multimeter sits behind."+H),
'rb-battery-test-3':(0,"Three AA batteries standing in a row. Above each is a simple battery-level bar icon: the first full and green, the second half full and amber, the third nearly empty and red."),
'rb-battery-test-4':(0,"Close-up: a square 9-volt battery with its two snap terminals on top. A red test lead tip touches one terminal and a black test lead tip touches the other. A yellow multimeter sits behind."+H),
'rb-battery-test-5':(0,"Under an open car hood with the engine off: the red test lead of a yellow multimeter touches the red-collared post of a car battery and the black test lead touches the black-collared post. A hand holds the multimeter."+H),
'rb-battery-test-6':(0,"Under an open car hood with the engine running, shown by small vibration lines around the engine: the red and black test leads of a yellow multimeter touch the two posts of a car battery. A green tick floats above the multimeter."),
'rb-battery-test-7':(0,"Close-up: a slim flat silver rechargeable phone battery pack and a cylindrical rechargeable battery cell lie on a table, with the red and black test lead tips of a yellow multimeter touching the two ends of the cylindrical cell."+H),
# ---- car-charge
'rb-car-charge-0':(0,"Close-up of a car's center console: a round 12-volt power socket with its little cap flipped open, next to a rectangular USB port. A finger points at the round socket."+H),
'rb-car-charge-1':(0,"Close-up: a hand pushes a small USB car charger plug, a short stubby cylinder with a USB port on its face, into the round 12-volt socket on a car's center console."+H),
'rb-car-charge-2':(0,"Close-up of a car ignition: a hand turns the key just one position, and the dashboard lights glow softly while the engine stays off."+H),
'rb-car-charge-3':(0,"Close-up inside a car: a smartphone rests on the center console connected by a cable to a USB car charger in the round socket. The phone screen shows a large green battery icon with a small lightning bolt."),
'rb-car-charge-4':(1,"A person sits relaxed in the passenger seat of a parked car with the door open, engine off, no exhaust. A phone charges on a cable from the center console."),
'rb-car-charge-5':(0,"Close-up of a car dashboard and center console with the headlight switch, fan dial and radio all turned off and dark. A hand turns the last dial to off."+H),
'rb-car-charge-6':(0,"A car parked outdoors in an open driveway, well away from the house, with its engine running, shown by small puffs from the exhaust pipe at the back. A simple clock shape with a curved arrow floats nearby."),
# ---- solar-phone
'rb-solar-phone-0':(0,"A folding portable solar panel with four dark blue panels standing propped up on grass under a clear sky with a big bright sun high overhead."),
'rb-solar-phone-1':(1,"A person kneels on grass adjusting a folding solar panel so its face tilts up directly toward the sun. Straight rays from the sun hit the panel face squarely."),
'rb-solar-phone-2':(0,"Two folding solar panels on grass side by side. The left one is fully in sunlight with a green tick above it. The right one has the shadow of a tree branch falling across one corner, with a red X above it."),
'rb-solar-phone-3':(0,"Close-up: a small rectangular power bank connected by a short cable to the USB port on the back of a folding solar panel. A smartphone lies beside them, not plugged in."),
'rb-solar-phone-4':(0,"Side view of a folding solar panel propped up in the sun on grass. In the cool shadow behind the panel lies a small power bank connected to the panel by a cable."),
'rb-solar-phone-5':(1,"A person turns a folding solar panel on grass to face the sun, which is now lower in the sky to one side. A curved dotted arc across the sky shows the sun's path."),
'rb-solar-phone-6':(0,"Close-up: a hand gently wipes the dark blue surface of a solar panel with a soft damp cloth, leaving a clean shiny stripe through a layer of dust."+H),
# ---- solar-12v
'rb-solar-12v-0':(0,"Four items laid out neatly in a row on a wooden table: a rigid rectangular dark blue solar panel in a silver frame, a black car-style battery with a red-collared post and a black-collared post, a small blue box charge controller with a row of screw terminals and a tiny screen, and a coil of red and black wire with a small inline fuse holder."),
'rb-solar-12v-1':(1,"A person drapes a thick blanket completely over a rigid solar panel that leans against a wall outdoors, so no sunlight reaches it."),
'rb-solar-12v-2':(0,"Close-up on a table: a small blue box charge controller with screw terminals connected by a red wire and a black wire to a car-style battery. The red wire goes to the red-collared post and has a small inline fuse holder close to the battery. The black wire goes to the black-collared post. No other wires are connected to the controller."),
'rb-solar-12v-3':(0,"Close-up of a small blue box charge controller wired to a battery, with a small green light glowing on its front. A finger points at the glowing light."+H),
'rb-solar-12v-4':(0,"A blanket-covered solar panel leans against a wall. A red wire and a black wire run from it to a small blue box charge controller on a table, which is already wired to a car-style battery. A hand tightens a screw terminal on the controller with a small screwdriver."+H),
'rb-solar-12v-5':(1,"A person lifts a blanket off a rigid solar panel that is tilted up toward a bright midday sun. Wires run from the panel to a small blue box controller and a battery in the shade beside it."),
'rb-solar-12v-6':(0,"Close-up of a small blue box charge controller with two USB ports on its front. A phone cable is plugged into one USB port, leading to a smartphone, and a small LED lamp is wired to the controller. A car-style battery sits behind, with nothing clipped directly onto it."),
'rb-solar-12v-7':(1,"A person drapes a blanket over a rigid solar panel outdoors with one hand, while wires from the panel lead to a small blue controller box on a table beside them."),
# ---- inverter
'rb-inverter-0':(0,"A power inverter on a table: a flat metal box with cooling fins, a power switch, and one household power socket on its front, with a red cable and a black cable at the back. Beside it, a car battery."),
'rb-inverter-1':(0,"Close-up: a finger points at a small rating label on the brick-shaped power adapter of a laptop charger. The label has only simple scribble lines, not readable. A power inverter box sits beside it."+H),
'rb-inverter-2':(0,"Close-up inside a car: a small cup-sized power inverter is plugged into the round 12-volt socket on the center console. A laptop charger is plugged into the inverter, with a laptop resting on the passenger seat."),
'rb-inverter-3':(0,"Close-up under an open car hood: a hand clips a red clamp from a power inverter's red cable onto the red-collared post of a car battery. The black clamp waits in the other hand, not yet connected."+H),
'rb-inverter-4':(0,"A power inverter box sits on a flat wooden board on dry ground beside a car, under the shelter of the car's open hood, with clear open space on all sides of the inverter. Small wavy lines show air moving around it."),
'rb-inverter-5':(0,"Close-up: a finger presses the power switch on the front of a power inverter box and a small green light comes on. A plug is held ready in the other hand, not yet in the socket."+H),
'rb-inverter-6':(0,"A car parked outdoors in an open yard with its engine running, shown by small exhaust puffs at the rear. From the open hood a cable leads to a power inverter on a board on the ground, which powers a laptop on a small folding table a few steps away from the car, upwind of the exhaust."),
'rb-inverter-7':(0,"Close-up under an open car hood: a hand lifts a black clamp off the black-collared post of a car battery. The red clamp is still on the red-collared post. A power inverter with its light off sits nearby."+H),
# ---- flashlight
'rb-flashlight-0':(0,"Close-up: a hand tips two AA batteries out of an opened flashlight onto a table. Inside the open battery tube, small plus and minus marks are visible.",' The only symbols allowed are small plus and minus signs inside the flashlight.'),
'rb-flashlight-1':(0,"Close-up: a hand slides two fresh AA batteries into the open body of a flashlight. Two old dull batteries lie set aside on the table."+H),
'rb-flashlight-2':(0,"Close-up looking into the open end of a flashlight and its unscrewed tail cap: a shiny coiled metal spring in the cap and a shiny round metal contact inside the tube, both clean and bright."),
'rb-flashlight-3':(0,"Close-up: a hand wipes white and blue-green crusty powder off the metal spring of a flashlight tail cap with a small cloth. A small bowl of clear liquid and half a lemon sit beside it on the table. The hand wears a thin glove."+H),
'rb-flashlight-4':(0,"Close-up: fingers rub a small folded piece of sandpaper on the round metal contact inside a flashlight's tail cap until it shines."+H),
'rb-flashlight-5':(0,"Close-up: fingertips gently pull a squashed coiled metal spring in a flashlight tail cap outward to stretch it a little longer."+H),
'rb-flashlight-6':(0,"Close-up: two hands screw the tail cap firmly onto the end of a flashlight. A curved arrow shows the cap turning tight."+H),
'rb-flashlight-7':(0,"Close-up: one hand taps a flashlight against the open palm of the other hand, and the flashlight's beam flickers on with a short burst of light rays."+H),
# ---- wire-join
'rb-wire-join-0':(0,"Close-up: a hand lifts two AA batteries out of the open battery compartment of a small portable radio, to remove the power before working. A cut wire hangs from the radio."+H),
'rb-wire-join-1':(0,"Close-up: scissors snip the frayed, ragged end off a thin red wire, leaving a clean straight cut. A second wire waits beside it."+H),
'rb-wire-join-2':(0,"Close-up: fingers pull a short sleeve of red plastic covering off the end of a wire, leaving a thumbnail's length of bare shiny copper strands showing. A small knife lies on the table."+H),
'rb-wire-join-3':(0,"Close-up of a two-wire cable, one red wire and one black wire, being repaired: the join in the red wire is at one place and the join in the black wire is clearly further along the cable, so the two joins do not sit side by side."),
'rb-wire-join-4':(0,"Close-up: two hands hold two cut cable ends facing each other, lining up red wire with red wire and black wire with black wire."+H),
'rb-wire-join-5':(0,"Close-up: fingers twist the bare copper ends of two red wires tightly together side by side into a single neat spiral twist, like a tiny rope."+H),
'rb-wire-join-6':(0,"Close-up: fingers wrap black electrical tape from a small roll around a twisted wire join, overlapping onto the red plastic covering on both sides so no bare copper shows."+H),
'rb-wire-join-7':(0,"Close-up: fingertips rest lightly on a taped wire join to feel if it is warm, while a small LED lamp connected to the wire glows brightly beside it."+H),
# ---- lithium
'rb-lithium-0':(0,"Close-up: a hand pulls a charging cable out of a smartphone whose back cover is bulging outward and lifting at the edges, lying on a table."+H),
'rb-lithium-1':(1,"A person carries a swollen power bank outdoors at arm's length, resting on a metal baking tray, and sets it down on a bare concrete patio far from the house."),
'rb-lithium-2':(2,"A small power bank on a table in a living room gives off a thin trail of gray smoke. Two people walk quickly out of the room through an open door, one guiding the other, covering their noses with their sleeves."),
'rb-lithium-3':(1,"A person standing at a distance pours a bucket of water over a small smoking phone that lies on bare concrete outdoors, away from the house."),
'rb-lithium-4':(2,"An electric bicycle with a smoking battery pack stands in a garage. Two people hurry away from it out through the open garage doorway to the outside, one pulling the door closed behind them."),
'rb-lithium-5':(0,"A swollen power bank sits alone on a bare concrete patio outdoors, far from a house in the background. A simple sun and a simple moon with a curved arrow between them float above, showing a full day passing."),
'rb-lithium-6':(0,"A swollen, bulging power bank sits on a table next to a charging cable. The cable reaching toward it is stopped by a big red 'not allowed' circle with a diagonal slash."),
# ---- radio-listen
'rb-radio-listen-0':(1,"A person sits in the driver's seat of a parked car with the door open, engine off, turning the knob of the car radio in the dashboard. Small curved sound waves come from the radio."),
'rb-radio-listen-1':(0,"Close-up: fingers slowly turn the round tuning knob of a small portable radio with a long dial scale and a telescopic antenna pulled up. Daylight through a window. Small curved sound waves come from the speaker."),
'rb-radio-listen-2':(0,"Night scene: a small portable radio on a windowsill under a starry sky with a moon. Curved dotted radio waves arc from a tiny distant city skyline on the far horizon, bounce high off the sky, and come down to the radio."),
'rb-radio-listen-3':(0,"Top-down view: two hands slowly rotate a small portable radio on a table, with a curved double-headed arrow around the radio showing it being turned to face different directions."+H),
'rb-radio-listen-4':(0,"Close-up: a finger presses a button on a compact emergency weather radio that has a hand crank on its side and a small solar strip on top. A small cloud-and-lightning icon glows on the button."+H),
'rb-radio-listen-5':(1,"A person sits at a table beside a small portable radio, writing notes in a notebook with a pencil. The writing is only simple scribble lines, not readable."),
'rb-radio-listen-6':(0,"A small portable radio on a table next to a simple round wall clock whose two hands point straight up to the top of the clock. Small curved sound waves come from the radio."),
# ---- walkie
'rb-walkie-0':(0,"A matching pair of small handheld walkie-talkie radios, sage green with short stubby antennas and a small screen, standing upright side by side on a table."),
'rb-walkie-1':(2,"Two people stand facing each other, each holding up a small handheld walkie-talkie to show the other its small screen, matching their settings. Both nod."),
'rb-walkie-2':(0,"Close-up: a thumb presses the small up-arrow button on the front of a handheld walkie-talkie to change its channel. The small screen shows only a simple glowing bar, no readable digits."+H),
'rb-walkie-3':(0,"Close-up: two handheld walkie-talkies held side by side in two hands, both small screens showing the same simple glowing icon, with a green tick floating between them."+H),
'rb-walkie-4':(1,"A person holds a handheld walkie-talkie upright a hand's width in front of their mouth, thumb pressing the large button on its side, speaking calmly. The antenna points straight up. Small curved sound waves leave the radio."),
'rb-walkie-5':(2,"Split scene with a dotted curved radio wave linking two halves: on the left a person on a porch speaks into a handheld walkie-talkie; on the right a second person in a forest holds a walkie-talkie to their ear and listens."),
'rb-walkie-6':(2,"Two people with backpacks stand at a table with a hand-drawn map, each holding a handheld walkie-talkie, pointing at a simple round clock on the table as they agree a plan before splitting up."),
}
import json
out={}
for k,v in S.items():
    kind,scene=v[0],v[1]; extra=v[2] if len(v)>2 else ''
    who={2:PEOPLE,1:ONE,0:''}[kind]
    frame='whole bodies fully in frame with margin around them' if kind in (1,2) else 'the subject centered and fully in frame'
    out[k]=scene+' '+P.format(who=who,frame=frame,extra=extra)
json.dump(out,open(__file__.replace('.py','.json'),'w'),indent=0)
print(len(out), max(len(v) for v in out.values()))
