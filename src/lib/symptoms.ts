// Understands how people describe being hurt or sick.
//
// Someone who types "my leg is hurting" wants first aid, not a recipe that
// happens to have "legs" in its name. Matching letters can't tell the two
// apart, so this file reads the whole phrase first. When it sounds like an
// injury or a symptom, it names the emergency cards to show and the kinds of
// guide to look for (by words in their titles), best first.
//
// It only speaks up when the phrase is clearly about a body. "Frog legs",
// "hand saw" and "back up power" are left alone.

export type Symptoms = {
  /** Emergency card ids (quick-help.ts) to show first, best first. */
  cards: string[];
  /** Words to look for in guide titles, best first. */
  terms: string[];
  /** Body parts that were named ("ankle"), so guides about that part rise. */
  parts: string[];
  /**
   * A follow-up to show above the results: a question when the phrase is too vague to pick
   * one guide ("What happened to your leg?"), otherwise a few related searches. Tapping an
   * option runs that search. Options only point at guides; they never diagnose.
   */
  more?: FollowUp;
};
export type FollowUp = {
  title: string;
  question: boolean;
  options: { label: string; query: string }[];
};

const LIMB =
  'leg|legs|knee|knees|ankle|ankles|shin|thigh|calf|hip|foot|feet|toe|toes|heel|arm|arms|wrist|elbow|shoulder|hand|hands|finger|fingers|thumb';
const OTHER_PARTS =
  'head|face|neck|back|spine|chest|ribs|rib|stomach|belly|tummy|gut|abdomen|eye|eyes|ear|ears|nose|throat|mouth|lip|lips|tongue|tooth|teeth|gum|gums|jaw|skin|muscle|bone|joint';
const BODY = new RegExp(`\\b(${LIMB}|${OTHER_PARTS})\\b`, 'g');

// Words that say "something is wrong with it" without saying what.
const COMPLAINT =
  /\b(hurt|hurts|hurting|pain|pains|painful|ache|aches|aching|achy|sore|swollen|swelling|swelled|throbbing|tender|injured|injury|killing|stiff|bruised|cramp|cramps|cramping|numb|tingling|itchy|itching|bleeding|broken|broke|twisted|sprained|pulled|burned|burnt|cut|red)\b/;

// The kind of complaint a sprain or a break causes (not a cut, a burn or an itch).
const ACHE =
  /\b(hurt|hurts|hurting|pain|pains|painful|ache|aches|aching|achy|sore|swollen|swelling|swelled|throbbing|tender|injured|injury|killing|stiff|bruised|cramp|cramps|cramping|twisted|sprained|pulled|rolled|landed|fell)\b/;

// Guides named for one bone, and the body part people would call it.
const PART_WORDS: Record<string, string[]> = {
  leg: ['femoral', 'traction splint', 'crutch', 'deep vein'],
  hip: ['hip fracture', 'pelvic'],
  arm: ['sling', 'distal radius', 'pulled elbow'],
  wrist: ['distal radius'],
  elbow: ['pulled elbow'],
  shoulder: ['dislocated shoulder', 'clavicle', 'sling'],
  finger: ['buddy wrapping'],
  toe: ['buddy wrapping', 'ingrown nail'],
  foot: ['trench foot', "athlete's foot"],
  head: ['skull'],
  rib: ['rib fracture', 'flail chest'],
};

// Signs the phrase is about a person, not a thing ("I cut my hand" vs "cut wood").
const PERSON =
  /\b(i|i'm|im|i've|my|me|myself|he|he's|she|she's|his|her|him|they|their|we|our|kid|kids|child|son|daughter|wife|husband|mom|mum|dad|mother|father|friend|buddy|someone|somebody|baby|grandma|grandpa|brother|sister|partner|boyfriend|girlfriend)\b/;

type Rule = {
  /** The phrase sounds like this... */
  when: (
    q: string,
    has: { body: string[]; complaint: boolean; ache: boolean; person: boolean },
  ) => boolean;
  cards?: string[];
  terms: string[];
  /** Asked when this is the only thing we understood. "{part}" becomes the body part typed. */
  ask?: [title: string, ...options: [label: string, query: string][]];
  /** Unless the phrase already answers the question. */
  answered?: RegExp;
  /** Related searches, offered when there is no question to ask. */
  also?: string[];
};

const anyOf = (parts: string[], list: string) => parts.some((p) => list.split('|').includes(p));

// Checked top to bottom. Life-threatening things come first so their cards lead.
const RULES: Rule[] = [
  {
    when: (q) =>
      /\b(not|isn'?t|stopped|no longer) breathing\b|\bno pulse\b|\bheart (has )?stopped\b/.test(q),
    cards: ['cpr', 'choking'],
    terms: [
      'cpr',
      'cardiopulmonary',
      'for breathing',
      'cardiac arrest',
      'mouth-to-mouth',
      'airway',
    ],
    also: ['choking', 'drowning', 'recovery position'],
  },
  {
    when: (q) =>
      /\b(can'?t|cannot|can not|hard to|trouble|struggling to|difficulty) breath|\bshort(ness)? of breath\b|\bwheez|\bgasping\b/.test(
        q,
      ),
    cards: ['choking', 'asthma', 'allergy'],
    terms: ['asthma', 'choking', 'anaphyla', 'wheezing', 'for breathing', 'airway', 'inhaler'],
    ask: [
      'What is happening?',
      ['Something is stuck in the throat', 'choking'],
      ['Swelling, hives or a sting', 'allergic reaction'],
      ['Wheezing or asthma', 'asthma'],
      ['Breathed in smoke', 'smoke inhalation'],
      ['Not breathing at all', 'not breathing'],
    ],
    answered: /\b(chok\w*|stuck|allerg\w*|sting|stung|hives|asthma|wheez\w*|smoke)\b/,
  },
  {
    when: (q) =>
      /\b(passed out|pass out|fainted|fainting|unconscious|unresponsive|collapsed|blacked out)\b|\bknocked out(?! (a |my |his |her |some |the )?(tooth|teeth))|\b(won'?t|not|isn'?t|doesn'?t|can'?t) (wake|waking|respond)/.test(
        q,
      ),
    cards: ['cpr'],
    terms: ['recovery position', 'syncope', 'altered mental status', 'cpr', 'glasgow coma'],
    also: ['not breathing', 'seizure', 'heat stroke', 'hit my head'],
  },
  {
    when: (q, has) =>
      /\b(seizure|seizures|convuls\w*|epilep\w*)\b/.test(q) ||
      (has.person && /\b(shaking|jerking|twitching|fitting)\b/.test(q)),
    cards: ['seizure'],
    terms: ['seizure', 'epilepsy', 'status epilepticus'],
    also: ['recovery position', 'baby has a fever', 'hit my head'],
  },
  {
    when: (q) =>
      /\bstroke\b|\b(face|mouth) (is )?droop|\bslurr(ed|ing)\b|\bcan'?t move (one|his|her|my) (side|arm|leg)/.test(
        q,
      ) && !/\bheat ?stroke\b|\bsun ?stroke\b/.test(q),
    cards: ['stroke'],
    terms: ['stroke', 'transient ischemic'],
  },
  {
    when: (q, has) =>
      /\bheart attack\b|\bangina\b/.test(q) ||
      (/\barms?\b/.test(q) && /\bjaw\b/.test(q)) ||
      (has.body.includes('chest') &&
        (has.complaint || /\b(tight|pressure|crushing|heavy|burning|squeezing)\b/.test(q))),
    cards: ['heart-attack', 'cpr'],
    terms: ['chest pain', 'heart attack', 'myocardial infarction', 'angina', 'chest'],
    ask: [
      'What is it like?',
      ['Squeezing or pressure, spreading to the arm or jaw', 'heart attack'],
      ['Hard to breathe', 'trouble breathing'],
      ['After a fall or a hit', 'broken rib'],
      ['Burning after eating', 'heartburn'],
      ['Racing heart and panic', 'panic attack'],
    ],
    answered: /\b(heart attack|breath\w*|fell|fall|hit|rib|ribs|eating|heartburn|panic)\b/,
  },
  {
    when: (q, has) =>
      /\b(dog|dogs|cat|cats|pet|pets|puppy|kitten)\b/.test(q) &&
      (has.complaint || /\b(sick|limping|hit by|poisoned|ate)\b/.test(q)),
    cards: ['pet-hurt'],
    terms: ['pet first aid'],
  },
  {
    when: (q, has) =>
      /\bnose ?bleed|\bbloody nose\b/.test(q) || (has.body.includes('nose') && /\bbleed/.test(q)),
    terms: ['nosebleed', 'epistaxis'],
  },
  {
    when: (q, has) =>
      /\b(bleeding|bleeds|bleed|gushing)\b|\bblood\b(?! (sugar|pressure|type|test))/.test(q) ||
      (/\b(cut|sliced|slashed|gashed|gash|stabbed|scraped)\b/.test(q) &&
        (has.person || has.body.length > 0) &&
        !/\bcut (down|up|off|out)\b/.test(q)),
    cards: ['bleeding', 'wound'],
    terms: ['bleeding', 'wound', 'tourniquet', 'bandage', 'dressing', 'suture'],
    also: ['tourniquet', 'clean a wound', 'infected wound', 'nosebleed'],
  },
  {
    when: (q, has) => /\b(burned|burnt|scalded)\b/.test(q) && (has.person || has.body.length > 0),
    cards: ['burn'],
    terms: ['burn', 'sunburn'],
    also: ['blister', 'chemical burn', 'sunburn'],
  },
  {
    when: (q) => /\bsnake\b/.test(q) && /\b(bit|bite|bitten|bites)\b/.test(q),
    cards: ['snake-bite'],
    terms: ['snakebite', 'venomous snake', 'antivenom', 'envenomation'],
  },
  {
    when: (q) =>
      /\bticks?\b/.test(q) &&
      /\b(bit|bite|bites|bitten|on me|on my|stuck|attached|remove)\b/.test(q),
    cards: ['camp-ticks'],
    terms: ['tick', 'tick-borne', 'lyme disease'],
  },
  {
    when: (q) => /\bspiders?\b/.test(q) && /\b(bit|bite|bites|bitten)\b/.test(q),
    cards: ['wound', 'allergy'],
    terms: ['spider bite', 'brown recluse', 'latrodectus'],
  },
  {
    when: (q) =>
      /\b(bee|bees|wasp|wasps|hornet|hornets)\b/.test(q) && /\b(stung|sting|stings)\b/.test(q),
    cards: ['allergy'],
    terms: ['bee sting', 'anaphyla', 'bites and stings'],
  },
  {
    when: (q) =>
      /\b(dog|cat|animal|rat|bat|raccoon|squirrel|monkey|fox)\b/.test(q) &&
      /\b(bit|bite|bites|bitten)\b/.test(q),
    cards: ['wound'],
    terms: ['animal bite', 'dog bite', 'cat bite', 'rabies', 'tetanus'],
  },
  {
    when: (q, has) =>
      /\b(bit|bitten|stung)\b/.test(q) ||
      /\b(animal|dog|cat|spider|tick|insect|bug|mosquito) bites?\b|\b(bee|wasp|hornet|scorpion|jellyfish|insect) stings?\b/.test(
        q,
      ) ||
      (/\b(bite|bites|sting|stings)\b/.test(q) && (has.person || has.body.length > 0)),
    cards: ['allergy', 'camp-ticks', 'wound'],
    terms: [
      'bites and stings',
      'animal bite',
      'spider bite',
      'bee sting',
      'dog bite',
      'tick',
      'rabies',
      'scorpion',
    ],
    ask: [
      'What bit or stung you?',
      ['A snake', 'snake bite'],
      ['A dog or another animal', 'animal bite'],
      ['A spider', 'spider bite'],
      ['A bee or wasp', 'bee sting'],
      ['A tick', 'tick bite'],
      ['Not sure', 'insect bites and stings'],
    ],
    answered:
      /\b(snake|dog|cat|animal|spider|bee|wasp|hornet|tick|scorpion|jellyfish|bat|rat|raccoon|insect|bug|mosquito|ant|ants)\b/,
  },
  {
    when: (q) =>
      /\ballergic\b|\banaphyla|\b(lips?|tongue|throat|face) (is |are )?(swelling|swollen)\b|\bswollen (lips?|tongue|throat|face)\b/.test(
        q,
      ),
    cards: ['allergy'],
    terms: ['anaphyla', 'allergy', 'epinephrine', 'hives', 'antihistamine'],
  },
  {
    when: (q) => /\b(infected|infection|pus|oozing|festering)\b|\bred,? hot\b/.test(q),
    cards: ['wound', 'sick'],
    terms: ['infection', 'cellulitis', 'abscess', 'sepsis', 'antiseptic', 'antibiotic', 'wound'],
    also: ['clean a wound', 'fever', 'tetanus'],
  },
  {
    when: (q) =>
      /\bstepped on\b|\bpuncture|\bsplinter\b|\b(nail|glass|thorn|hook) (in|through|stuck)\b|\bstuck in my\b(?! (car|truck|house|home|room)\b)/.test(
        q,
      ),
    cards: ['wound'],
    terms: ['tetanus', 'wound', 'penetrating trauma', 'splinter', 'foreign body'],
  },
  {
    when: (q) =>
      /\b(popped out|dislocat\w*|out of (its |the |it's )?(socket|joint|place))\b/.test(q),
    cards: ['broken-bone'],
    terms: ['dislocation', 'dislocated shoulder', 'joint dislocation', 'sling', 'immobilization'],
  },
  {
    when: (q, has) =>
      /\b(broken|broke|snapped|fractured|fracture)\b/.test(q) &&
      (anyOf(has.body, LIMB) || anyOf(has.body, 'bone|rib|ribs|jaw|nose|neck|back')),
    cards: ['broken-bone'],
    terms: [
      'bone fracture',
      'open fracture',
      'treating fractures',
      'splint (medicine)',
      'immobilization',
      'sling',
      'musculoskeletal',
      'fracture',
    ],
  },
  {
    when: (q, has) => has.ache && anyOf(has.body, 'foot|feet|toe|toes|heel'),
    cards: ['camp-feet'],
    terms: ['blister'],
  },
  {
    when: (q, has) => has.ache && (anyOf(has.body, LIMB) || anyOf(has.body, 'muscle|joint|bone')),
    cards: ['broken-bone'],
    terms: [
      'sprain',
      'strain (injury)',
      'rice (medicine)',
      'musculoskeletal',
      'bone fracture',
      'splint (medicine)',
      'immobilization',
      'bruise',
      'dislocation',
    ],
    ask: [
      'What happened to your {part}?',
      ['I twisted it or fell on it', 'twisted my {part}'],
      ['It looks bent, or I can’t use it', 'my {part} is broken'],
      ['It is cut or bleeding', 'my {part} is bleeding'],
      ['Something bit or stung it', 'something bit my {part}'],
      ['It is numb or very cold', 'my {part} is numb'],
      ['It is red, hot and swollen', 'infection'],
    ],
    answered:
      /\b(twist\w*|sprain\w*|fell|fall|landed|rolled|pulled|broke|broken|bent|cramp\w*|stiff|bruise\w*|bit|stung|red|hot)\b/,
  },
  {
    when: (q, has) =>
      /\b(numb|tingling)\b/.test(q) ||
      (/\b(freezing|frozen|frostbit\w*|shivering)\b/.test(q) &&
        (has.person || has.body.length > 0)),
    cards: ['cold'],
    terms: [
      'frostbite',
      'hypothermia',
      'trench foot',
      'chilblains',
      'immersion foot',
      'cold-related',
    ],
    also: ['stay warm', 'hypothermia', 'frostbite'],
  },
  {
    when: (q) =>
      /\b(having|delivering|deliver) (a|the|her) baby\b|\bin labou?r\b|\bcontractions\b|\bwater (just )?broke\b|\bgiving birth\b|\bbaby is coming\b/.test(
        q,
      ),
    cards: ['birth'],
    terms: ['childbirth', 'home birth', 'neonatal', 'midwife', 'postpartum', 'newborn care'],
  },
  {
    when: (q) =>
      /\b(throwing up|throw up|threw up|throws up|vomit\w*|puk(e|ed|ing)|nause\w*|queasy)\b/.test(
        q,
      ),
    cards: ['dehydration', 'sick'],
    terms: ['vomiting', 'nausea', 'gastroenteritis', 'oral rehydration', 'dehydration'],
    also: ['diarrhea', 'dehydration', 'food poisoning', 'make water safe'],
  },
  {
    when: (q) => /\b(diarrh\w*|the runs|the shits)\b/.test(q),
    cards: ['dehydration'],
    terms: ['diarrhea', 'oral rehydration', 'dehydration', 'gastroenteritis', 'dysentery'],
    also: ['dehydration', 'throwing up', 'make water safe', 'toilet with no water'],
  },
  {
    when: (q, has) =>
      /\b(stomach|belly|tummy) ?ache\b/.test(q) ||
      (anyOf(has.body, 'stomach|belly|tummy|gut|abdomen') &&
        (has.complaint || /\b(upset|sick|bad|cramps?)\b/.test(q))),
    cards: ['dehydration', 'sick'],
    terms: [
      'gastroenteritis',
      'nausea',
      'diarrhea',
      'vomiting',
      'abdominal',
      'appendicitis',
      'constipation',
      'heartburn',
    ],
    ask: [
      'What else is going on?',
      ['Throwing up', 'throwing up'],
      ['Diarrhea', 'diarrhea'],
      ['Sharp pain low on the right side', 'appendicitis'],
      ['Burning after eating', 'heartburn'],
      ['Can’t poop', 'constipation'],
      ['After a hit or a fall', 'abdominal injury'],
    ],
  },
  {
    when: (q, has) =>
      /\b(hit|banged|bumped|cracked|smacked) (my|his|her|their|the) head\b|\bconcuss/.test(q) ||
      (/\bfell\b/.test(q) && has.body.includes('head')),
    cards: ['head-injury'],
    terms: ['concussion', 'head injury', 'head & facial', 'traumatic brain'],
  },
  {
    when: (q, has) =>
      /\b(headache|migraine)\b/.test(q) || (has.body.includes('head') && has.complaint),
    cards: ['remedies', 'co-poison'],
    terms: ['headache', 'migraine', 'concussion', 'dehydration', 'paracetamol', 'ibuprofen'],
    ask: [
      'What else is going on?',
      ['I hit my head', 'hit my head'],
      ['A heater, stove or generator is on', 'carbon monoxide'],
      ['I’ve been in the heat or not drinking', 'dehydration'],
      ['Fever and a stiff neck', 'meningitis'],
      ['It is a bad headache, nothing else', 'migraine'],
    ],
    answered: /\b(hit|banged|bumped|fell|heat|hot|sun|fever|neck|migraine)\b/,
  },
  {
    when: (q) => /\b(dizzy|dizziness|light-?headed|woozy|faint)\b/.test(q),
    cards: ['heat', 'dehydration', 'co-poison'],
    terms: ['dizziness', 'dehydration', 'heat exhaustion', 'syncope', 'hypoglycemia'],
    also: ['dehydration', 'heat stroke', 'hypoglycemia', 'passed out'],
  },
  {
    when: (q) => /\b(fever|feverish|high temperature|burning up|chills)\b/.test(q),
    cards: ['sick', 'remedies'],
    terms: ['fever', 'paracetamol', 'ibuprofen', 'infection', 'influenza'],
    also: ['dehydration', 'cough', 'infected wound', 'care for someone sick'],
  },
  {
    when: (q, has) =>
      /\btooth ?ache\b/.test(q) ||
      (anyOf(has.body, 'tooth|teeth|gum|gums|jaw') &&
        (has.complaint || /\b(knocked|chipped|cracked|loose|fell out|abscess)\b/.test(q))),
    cards: ['tooth'],
    terms: [
      'toothache',
      'dental abscess',
      'dental emergency',
      'dental avulsion',
      'tooth decay',
      'dental',
    ],
    also: ['dental abscess', 'knocked out a tooth'],
  },
  {
    when: (q, has) =>
      anyOf(has.body, 'eye|eyes') &&
      (has.complaint || /\b(something in|burning|blurry|can'?t see|watering|swollen)\b/.test(q)),
    cards: ['eye-injury'],
    terms: [
      'eye injury',
      'conjunctivitis',
      'chemical eye',
      'corneal abrasion',
      'foreign body',
      'stye',
    ],
  },
  {
    when: (q, has) => /\bear ?ache\b/.test(q) || (anyOf(has.body, 'ear|ears') && has.complaint),
    terms: ['ear pain', 'otitis media', 'otitis externa', 'earwax'],
  },
  {
    when: (q, has) => /\bsore throat\b/.test(q) || (has.body.includes('throat') && has.complaint),
    cards: ['sick'],
    terms: ['sore throat', 'streptococcal', 'common cold', 'influenza'],
  },
  {
    when: (q, has) => /\b(cough|coughing)\b/.test(q) && has.person,
    cards: ['sick'],
    terms: ['cough', 'common cold', 'bronchitis', 'pneumonia', 'influenza', 'whooping'],
  },
  {
    when: (q, has) => anyOf(has.body, 'back|neck|spine') && has.ache,
    terms: ['back pain', 'strain (injury)', 'spinal', 'massage', 'physical therapy'],
    also: ['pulled a muscle', 'meningitis'],
  },
  {
    when: (q, has) =>
      /\b(rash|rashes|itchy|itching|itch|hives)\b/.test(q) && !anyOf(has.body, 'eye|eyes'),
    cards: ['allergy', 'camp-ticks'],
    terms: [
      'rash',
      'hives',
      'poison ivy',
      'allergy',
      'ringworm',
      'contact dermatitis',
      'antihistamine',
    ],
    also: ['poison ivy', 'allergic reaction', 'tick bite', 'chickenpox'],
  },
  {
    when: (q) =>
      /\b(poisoned|overdos\w*)\b|\b(swallowed|drank|ate) (some |a |the )?(bleach|poison|chemical|pills|medicine|cleaner|gasoline|antifreeze)/.test(
        q,
      ),
    cards: ['poison'],
    terms: ['first aid/poisoning', 'poison', 'activated charcoal', 'opioid overdose'],
  },
  {
    when: (q) =>
      /\b(feel|feeling|feels|am|i'?m|is|he'?s|she'?s|getting|got) (really |very |so |a bit |pretty )?(sick|ill|unwell|awful|terrible|weak|rough)\b/.test(
        q,
      ),
    cards: ['sick', 'dehydration'],
    terms: [
      'fever',
      'nausea',
      'infection',
      'influenza',
      'common cold',
      'gastroenteritis',
      'home nursing',
    ],
    ask: [
      'What is the main problem?',
      ['Fever', 'fever'],
      ['Throwing up', 'throwing up'],
      ['Diarrhea', 'diarrhea'],
      ['Cough or sore throat', 'I have a cough'],
      ['Dizzy or weak', 'dizzy'],
      ['Stomach pain', 'stomach ache'],
    ],
  },
];

// "It hurts" with nothing else to go on.
const GENERAL: Rule = {
  when: () => true,
  cards: ['remedies'],
  terms: ['first aid', 'pain relief', 'analgesic', 'paracetamol', 'ibuprofen', 'wound', 'sprain'],
  ask: [
    'Where does it hurt?',
    ['Head', 'my head hurts'],
    ['Chest', 'my chest hurts'],
    ['Stomach', 'my stomach hurts'],
    ['Arm or leg', 'my leg hurts'],
    ['Back or neck', 'my back hurts'],
    ['Tooth', 'toothache'],
  ],
};

/**
 * Read what was typed. Returns null when it isn't about someone hurt or sick, so
 * ordinary searches work exactly as before.
 */
export function symptomsOf(query: string): Symptoms | null {
  const q = query.toLowerCase().replace(/[’`]/g, "'").replace(/\s+/g, ' ').trim();
  if (!q) return null;
  const body = [...new Set(q.match(BODY) ?? [])];
  const has = {
    body,
    complaint: COMPLAINT.test(q),
    ache: ACHE.test(q),
    person: PERSON.test(q),
  };
  const matched = RULES.filter((r) => r.when(q, has));
  // Plain "it hurts" / "I'm in pain", or a sore body part no rule above covers.
  const vague = /\b(hurt|hurts|hurting|pain|painful|ache|aches|aching|sore|injured|swollen)\b/.test(
    q,
  );
  if (matched.length === 0) {
    if (!vague || !(has.person || body.length > 0 || /^(it |in )?\w+$/.test(q) || /\bit\b/.test(q)))
      return null;
    matched.push(GENERAL);
  }
  const cards: string[] = [];
  const terms: string[] = [];
  for (const r of matched) {
    for (const c of r.cards ?? []) if (!cards.includes(c)) cards.push(c);
    for (const t of r.terms) if (!terms.includes(t)) terms.push(t);
  }
  // "legs" -> "leg", "feet" -> "foot", so "Ankle fracture" rises for a sore ankle.
  const parts = body.map((b) =>
    b === 'feet' ? 'foot' : b === 'teeth' ? 'tooth' : b.replace(/s$/, ''),
  );
  const named = [...new Set(parts)];
  // One clear reading but not enough to go on: ask. Otherwise offer nearby searches.
  let more: FollowUp | undefined;
  const asker = matched.find((r) => r.ask);
  const limb = body.find((b) => LIMB.split('|').includes(b)) ?? body[0] ?? 'it';
  const one = limb === 'feet' ? 'foot' : limb.replace(/s$/, '');
  const fill = (t: string) => t.replace('{part}', limb === 'it' ? 'body' : one);
  if (asker?.ask && matched.every((r) => r === asker || !r.ask) && !asker.answered?.test(q)) {
    // The foot rule only adds blister guides; it shouldn't stop "What happened to your foot?".
    const others = matched.filter((r) => r !== asker && !(r.cards?.[0] === 'camp-feet'));
    if (others.length === 0) {
      const [title, ...options] = asker.ask;
      more = {
        title: fill(title),
        question: true,
        options: options.map(([label, query]) => ({
          label,
          query: fill(query),
        })),
      };
    }
  }
  if (!more) {
    const near = [...new Set(matched.flatMap((r) => r.also ?? []))].filter((a) => a !== q);
    if (near.length) {
      more = {
        title: 'Also try',
        question: false,
        options: near.slice(0, 5).map((a) => ({ label: a, query: a })),
      };
    }
  }
  // Guides named for a bone in that part ("Femoral fracture" for a leg) count as about it too.
  const also = named.flatMap((p) => PART_WORDS[p] ?? []);
  return { cards: cards.slice(0, 4), terms, parts: [...named, ...also], more };
}

// ---------- One broad word ----------
//
// "Water" could mean making it safe, finding it or storing it. When the whole search is
// one broad word, ask which, so nobody has to scroll a long list to find their case.

type Broad = [title: string, ...options: [label: string, query: string][]];

const WATER: Broad = [
  'What do you need to do?',
  ['Make water safe to drink', 'make water safe'],
  ['Find water', 'find water'],
  ['Store water', 'store water'],
  ['Help someone who is dehydrated', 'dehydration'],
  ['Dig a well', 'dig a well'],
];
const FIRE: Broad = [
  'What do you need to do?',
  ['Start a fire', 'start a fire'],
  ['Help someone who got burned', 'burn'],
  ['Put a fire out', 'fire extinguisher'],
  ['Get ready for a wildfire', 'wildfire'],
  ['Cook over a fire', 'camp cooking'],
];
const FOOD: Broad = [
  'What do you need to do?',
  ['Store food for a long time', 'food storage'],
  ['Keep food safe with no fridge', 'fridge'],
  ['Find wild food', 'foraging'],
  ['Grow food', 'vegetable garden'],
  ['Make food last when it is running out', 'ration food'],
];
const POWER: Broad = [
  'What do you need to do?',
  ['Get through a power outage', 'power outage'],
  ['Charge a phone', 'charge phone'],
  ['Run a generator safely', 'generator'],
  ['Set up solar power', 'solar panel'],
  ['Get light with no power', 'lantern'],
];
const SHELTER: Broad = [
  'What do you need to do?',
  ['Build a shelter outdoors', 'build a shelter'],
  ['Stay warm at home with no heat', 'stay warm'],
  ['Pick a safe place to camp', 'campsite'],
  ['Patch a damaged roof', 'roof tarp'],
];
const LOST: Broad = [
  'What do you need to do?',
  ['Find my way', 'navigation'],
  ['Signal for help', 'signal for help'],
  ['Stay alive until I am found', 'lost outdoors'],
];
const CAR: Broad = [
  'What is wrong with it?',
  ['It won’t start', 'car won’t start'],
  ['Flat tire', 'flat tire'],
  ['It is stuck', 'car stuck'],
  ['It is overheating', 'overheating'],
  ['I need to store or move fuel', 'fuel'],
];
const COLD: Broad = [
  'What is going on?',
  ['Someone is dangerously cold', 'hypothermia'],
  ['Fingers or toes are numb or white', 'frostbite'],
  ['The house has no heat', 'stay warm'],
  ['A cold, with a cough or runny nose', 'common cold'],
];
const HOT: Broad = [
  'What is going on?',
  ['Someone is overheating', 'heat stroke'],
  ['The house is too hot', 'no ac'],
  ['Sunburn', 'sunburn'],
  ['Not drinking enough', 'dehydration'],
];
const SICK: Broad = [
  'What is the main problem?',
  ['Fever', 'fever'],
  ['Throwing up', 'throwing up'],
  ['Diarrhea', 'diarrhea'],
  ['Cough or sore throat', 'I have a cough'],
  ['Dizzy or weak', 'dizzy'],
  ['Stomach pain', 'stomach ache'],
];
const BABY: Broad = [
  'What do you need help with?',
  ['A baby is being born', 'childbirth'],
  ['Feeding a baby', 'feed a baby'],
  ['A baby has a fever', 'baby has a fever'],
  ['Keeping a baby warm and safe', 'newborn care'],
  ['A baby is choking', 'choking'],
];
const MEDICINE: Broad = [
  'What is it for?',
  ['Pain', 'pain'],
  ['Fever', 'fever'],
  ['An infection', 'antibiotics'],
  ['An allergic reaction', 'allergic reaction'],
  ['Remedies from plants', 'herbal medicine'],
];
const EMERGENCY: Broad = [
  'What is happening?',
  ['Someone is not breathing', 'not breathing'],
  ['Bad bleeding', 'bleeding'],
  ['Choking', 'choking'],
  ['A burn', 'burn'],
  ['A broken bone or bad sprain', 'broken bone'],
  ['Someone passed out', 'passed out'],
];
const STORM: Broad = [
  'Which kind?',
  ['Hurricane', 'hurricane'],
  ['Tornado', 'tornado'],
  ['Flood', 'flood'],
  ['Winter storm', 'winter storm'],
  ['Lightning', 'lightning'],
];

const BROAD: Record<string, Broad> = {
  water: WATER,
  thirsty: WATER,
  fire: FIRE,
  food: FOOD,
  hungry: FOOD,
  power: POWER,
  electricity: POWER,
  blackout: POWER,
  shelter: SHELTER,
  lost: LOST,
  car: CAR,
  truck: CAR,
  vehicle: CAR,
  cold: COLD,
  freezing: COLD,
  hot: HOT,
  heat: HOT,
  sick: SICK,
  ill: SICK,
  baby: BABY,
  medicine: MEDICINE,
  medication: MEDICINE,
  meds: MEDICINE,
  emergency: EMERGENCY,
  help: EMERGENCY,
  sos: EMERGENCY,
  storm: STORM,
  weather: STORM,
};

/** A question for a search that is just one broad word ("water"), or nothing. */
export function broadQuestion(query: string): FollowUp | undefined {
  const words = query
    .toLowerCase()
    .split(/[^a-z]+/)
    .filter(
      (w) =>
        w &&
        !/^(a|an|the|my|i|im|m|s|ve|am|is|are|need|no|some|it|its|me|we|so|too|very|please)$/.test(
          w,
        ),
    );
  if (words.length !== 1) return undefined;
  const hit = BROAD[words[0]];
  if (!hit) return undefined;
  const [title, ...options] = hit;
  return {
    title,
    question: true,
    options: options.map(([label, q]) => ({ label, query: q })),
  };
}
