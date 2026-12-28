// Library articles (Wikibooks and Simple Wikipedia) come from volunteers, and a few lines in
// them could get someone killed. These are swapped for today's advice when the article is
// opened or quoted, so it also works for packs already saved on a phone.
//
// `was` must match the saved article exactly. Several articles share the same paragraph, so a
// fix applies wherever its words appear. The license asks us to say when words were changed,
// so every fix ends with a short note.
const FIXES: { was: string; now: string }[] = [
  // Poison
  {
    was: 'Usually, people who have eaten or drunk <a href="lastapp://item/simple-poison">poison</a> are made to vomit any residual (leftover) poison.',
    now: 'Never make someone vomit after they swallow <a href="lastapp://item/simple-poison">poison</a>. It can burn the throat again or choke them.',
  },
  // Water and food
  {
    was: 'If there is no available liquid and you are severely dehydrated, drinking urine can become an extreme survival option.',
    now: 'Don’t drink urine. It is salty and dries you out faster. Rest in the shade, move only when it is cool, and keep looking for water.',
  },
  {
    was: 'In a beach situation, digging in the sand below sea level, the sand well will fill with drinkable water; it may taste salty or brackish, but the sand acts as a filter reducing the salt content the further you dig inland. Stagnant water can be made drinkable by filtration through a sieve of charcoal.',
    now: 'Never drink water from a beach hole if it tastes salty. Sand does not take salt out, and salty water dries you out faster. Charcoal makes still water look and smell better, but it does not kill germs. Boil the water after you filter it.',
  },
  {
    was: 'Blue and black berries are usually safe to eat.',
    now: 'Never trust a berry because it is blue or black. Deadly nightshade berries are black.',
  },
  {
    was: 'The "berry rule" is that 10% of white and yellow berries are edible; 50% of red berries are edible; 90% of blue, black, or purple berries are edible, and 99% of aggregated berries are edible.  This is only a guideline, and unknown berries shouldn\'t be eaten.',
    now: 'Never eat a berry you can’t name for sure. Color does not tell you if it is safe.',
  },
  {
    was: 'Single fruits on a stem are usually considered safe to eat.',
    now: 'A single fruit on a stem is not a sign that it is safe. Some of the deadliest berries grow that way.',
  },
  {
    was: 'Bitter tea made with the blossoms of Tansy has been effectively used for centuries as a drug that expels parasitic worms.',
    now: 'Don’t drink tansy tea. People once used it for worms, but it is poisonous.',
  },
  // Breathing and bleeding
  {
    was: 'Otherwise, continue with rescue breathing: 2 breaths every 5 seconds.',
    now: 'If you are not trained, push anyway: hard and fast in the center of the chest, about 2 pushes a second. Someone who is not breathing needs chest pushes.',
  },
  {
    was: 'Typically pressure would be applied for 10 minutes, then released for a couple, then reapplied and so on.',
    now: 'Don’t let go of a wound that is bleeding badly. Keep pressing on the wound itself. If an arm or leg still pours blood, use a tourniquet.',
  },
  {
    was: 'A tourniquet is a <i>last resort</i> method of bleeding control. Other methods that should be applied first and in conjunction, if possible, include:',
    now: 'If blood is pouring or spurting from an arm or leg and hard pressure doesn’t stop it, put a tourniquet on right away. Don’t wait, and don’t loosen it once the bleeding stops. For other bleeding, use:',
  },
  {
    was: 'Even in these cases, the use of a pressure point above the wound is strongly preferred.',
    now: 'In these cases, use a tourniquet right away.',
  },
  {
    was: 'The decision to employ a tourniquet should be made by an emergency medical technician or preferably a doctor if at all possible.  But when severe external bleeding cannot be controlled by other means, a tourniquet may be the only way for a first-aider to save the casualty.',
    now: 'Don’t wait for a doctor to decide. A person can bleed to death in minutes, and a tourniquet may be the only way to save them.',
  },
  {
    was: 'Most civilian first aid instruction in the United States no longer teaches the use of the tourniquet for the following reasons:',
    now: 'First aid classes teach tourniquets again today. Years ago many stopped, for these reasons:',
  },
  {
    was: 'This is not a standard procedure and should <b>only be used as an ABSOLUTE last resort when the victim will die without it</b>.',
    now: 'If blood is pouring or spurting from an arm or leg and hard pressure doesn’t stop it, <b>put a tourniquet on right away</b>.',
  },
  {
    was: 'and the application of a tourniquet may result in the loss of the limb.',
    now: 'but if an arm or leg keeps pouring blood, use a tourniquet right away. Saving the life comes first.',
  },
  // Allergic reaction
  // The pen has to be the first step in that list, so it takes the place of the first line.
  {
    was: 'Eliminate or minimize allergen contact.',
    now: '<b>Use an epinephrine pen (EpiPen) right away, in the outer thigh.</b> If they are no better in 5 to 15 minutes, use a second one if you have it.</li>\n<li>Get them away from whatever caused it.',
  },
  {
    was: 'Use a rescue inhaler with albuterol. (Preferred)',
    now: 'An inhaler can help with wheezing after the epinephrine, but it never replaces it.',
  },
  {
    was: 'To prevent the airway from closing, the preferred method is to administer albuterol. This is the base component of rescue inhalers. Albuterol is a corticosteroid that works by increasing respiration, allowing more air to be taken in to compensate for the restricted airway. After albuterol is administered to, diphenhydramine should be administered in accordance with the dosing instructions until the patient arrives at a medical facility. ANY CORTICOSTEROID OR ANTIHISTAMINE WILL WORK.',
    now: 'Epinephrine is the only medicine that stops this kind of reaction. Allergy pills like Benadryl, steroids and inhalers work too slowly or do too little on their own. Give them only after the epinephrine, and never wait to see if they work first.',
  },
  // Snake bites and ticks
  {
    was: 'Elevate the affected limb at a 45° angle to the body to help minimize swelling.',
    now: 'Don’t raise the bitten arm or leg. Keep it still, at about the level of the heart.',
  },
  {
    was: 'keep affected area lower than the heart, never put a cold compress',
    now: 'keep the bitten arm or leg still, at about the level of the heart, never put a cold compress',
  },
  {
    was: 'they should be treated by compressing and cooling the bite(many say the bite should not be cooled, http://www.fda.gov/fdac/features/995_snakes.html) and evacuating the victim, on a litter if possible.',
    now: 'don’t squeeze, ice or cut the bite. Keep the bitten arm or leg still, at about the level of the heart, and get the person to a hospital, carried if possible.',
  },
  {
    was: 'If a victim is unable to reach medical care within 30 minutes, a bandage, wrapped two to four inches above the bite, may help slow venom. The bandage should not cut off blood flow from a vein or artery. A good rule of thumb is to make the band loose enough that a finger can slip under it',
    now: 'Don’t tie a band or tourniquet above the bite. It can trap the venom and cost the person the arm or leg. Take off rings, watches and tight clothes before it swells',
  },
  {
    was: 'Flame can be used (if accepted in your area).',
    now: 'Never burn a tick. It can push more germs into the bite and burn your skin.',
  },
  // Cold
  {
    was: 'If the victim is inside a warm  place and is conscious, the most effective method of warming is immersion in a tub of warm (100° to 105&#160;°F or 38° to 41&#160;°C) water.  The water should be warm to the elbow - never hot.  Observe closely for signs of respiratory failure and cardiac arrest (rewarming shock).   Rewarming shock can be minimized by warming the body trunk before the limbs to prevent vasodilation in the  extremities  with  subsequent  shock  due to blood volume shifts.',
    now: 'Don’t put a very cold person in a tub or shower. It can stop their heart or make them pass out in the water. Take off wet clothes, wrap them in dry blankets, and put warm (not hot) packs on the neck, chest and groin. Move them gently.',
  },
  // Electricity
  {
    was: 'If it cannot be turned off quickly, try to knock the wire off with something that does not conduct electricity, such as a shoe (take it off first), a wooden broom handle, or a wooden chair.',
    now: 'Never do this near a power line outside: stay at least 35 feet away, because even wood can carry that much power. For a house cord only, if you can’t turn it off, stand on something dry and push the cord away with a dry wooden broom handle or chair.',
  },
  {
    was: 'If you cannot find the switch, use a non-conducting pole such as a wooden broom handle, a non-metallic chair, a shoe, or some similar object and move the wire off the person.',
    now: 'Never do this near a power line outside: stay at least 35 feet away, because even wood can carry that much power. For a house cord only, if you can’t find the switch, stand on something dry and push the cord off the person with a dry wooden broom handle or chair.',
  },
  // Earthquake, lightning, bears
  {
    was: 'Stay somewhere safe such as under a heavy table or in a doorway and away from breakable objects.',
    now: 'Drop, cover and hold on: get under a heavy table and hold on to it, away from windows and things that can fall. Don’t stand in a doorway.',
  },
  {
    was: 'If you are inside a building then go outside',
    now: 'If you are inside, stay inside. Don’t run out: falling glass and bricks hurt people at the door',
  },
  {
    was: 'If you cannot leave a building, hide under a strong sturdy table or desk',
    now: 'Get under a strong table or desk and hold on to it until the shaking stops',
  },
  {
    was: 'During a strong lightning storm it is important to be in the presence of tall objects. If you are in a field with very little trees in your immediate surroundings it is optimal to lay on the ground in the attempt to become the shortest thing in the area. Do not stand under trees, especially if it is a lone tree.',
    now: 'In a lightning storm, get inside a real building or a car with a hard roof and the windows up. If you can’t, get off hills and open fields and away from water, metal and tall things. Never lie flat on the ground, and never stand under a lone tree.',
  },
  {
    was: 'Do not run from them, and do not play dead unless an attack has already started.  If one attacks you playing dead in a ball until it gets bored is a good strategy.',
    now: 'Do not run from them. If a black bear attacks, never play dead: fight back and hit its face. Play dead only if a brown or grizzly bear attacks: lie flat on your stomach with your hands behind your neck. If any bear keeps attacking or comes into your tent, fight back.',
  },
  {
    was: 'Finally, if a bear does attack, the usual advice is to curl into a fetal position so as to shield vital organs and appear non-threatening. If this is not effective in stopping the attack, the only option left is to fight the bear in any way you can.',
    now: 'If a black bear attacks, never play dead: fight back any way you can. If a brown or grizzly bear attacks, play dead: lie flat on your stomach with your hands behind your neck. If it keeps attacking, or any bear comes into your tent, fight back.',
  },
];

const NOTE = ' <i>(Corrected by Last App.)</i>';

/** The article as saved, with its dangerous lines replaced by today's advice. */
export function fixArticle(html: string): string {
  let out = html;
  for (const { was, now } of FIXES) if (out.includes(was)) out = out.split(was).join(now + NOTE);
  return out;
}
