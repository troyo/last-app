// What people type when they are cold, scared or in a hurry, and the card that helps. These are
// phrases that matching words alone gets wrong or misses ("too hot no ac", "alone", "break in").
// Checked before anything else. Add a line here when a real question lands on the wrong guide.

/** Someone may be thinking of ending their life. Answered with care, before anything else. */
const CARE =
  /\bsuicid\w*|\b(kill|hurt|harm|hurting|harming|killing)(ing)? (myself|himself|herself|themsel\w+)\b|\bend(ing)? (my|his|her|their|it) (own )?(life|lives|all)\b|\b(want|wants|wanting) to die\b|\bdon'?t want to (live|be here|be alive)\b|\bself[- ]?harm\w*|\bno reason to live\b/i;
export const needsCare = (question: string) => CARE.test(question.replace(/’/g, "'"));

const PHRASES: [when: RegExp, ...cards: string[]][] = [
  [
    /\b(survive|alone|stuck|stranded)\b.*\b(woods?|forest|wilderness|mountains?|desert)\b/,
    'lost',
    'shelter',
  ],
  [/\b(wash|clean|do)(ing)? (\w+ )?(clothes|laundry)\b/, 'soap', 'germs'],
  [/\bchok(e|es|ing|ed)\b/, 'choking'],
  [
    /\b(in|into|going into) labou?r\b|\bwater(s)? broke\b|\bbaby is coming\b|\bgiv(e|ing) birth\b/,
    'birth',
  ],
  [
    /\bdehydrated\b.*\b(baby|infant)\b|\b(baby|infant)\b.*\bdehydrated\b/,
    'dehydration',
    'baby-feed',
  ],
  [/\b(carbon monoxide|co (alarm|detector|poisoning)|fumes)\b/, 'co-poison', 'generator'],
  [
    /\bgas (leak|smell)|\b(smell\w*|smells like|leaking) (of )?(gas|propane)\b|\brotten eggs?\b|\b(turn|shut)(ing)? off (the |my )?gas\b/,
    'gas-smell',
  ],
  [
    /^(?!.*\b(build|make|start|light)(ing)? (a |the )?fire\b).*(\b(house|home|apartment|kitchen|grease|oil|pan|oven|stove|room|bedroom|garage|building|electrical|outlet)('?s)? (is )?(on )?fire\b|\bsmoke (alarm|detector)\b|\b(smoke|fire) (in|inside) (the |my |our )?(house|home|apartment|kitchen|room|building|bedroom|hallway)\b|\b(clothes|shirt|hair|curtains?|couch|bed|mattress)( is| are)? (on|caught|catch) fire\b|\bsmell(ing)? smoke\b|\btrapped (in|by) (a |the )?fire\b)/,
    'house-fire',
    'burn',
  ],
  [
    /\b(car|truck|vehicle|suv|van)\b.*\b(sinking|sank|sinks?|under ?water|submerged|floating|in (the |a )?(water|lake|river|canal|pond|flood\w*|ocean))\b|\b(drove|drive|crashed|went) into (the |a )?(water|lake|river|canal|pond|ocean)\b|\bdriv(e|ing) (through|in|into) (flood\w* |deep )*(water|floods?)\b|\b(stuck|trapped) in (my |the |a )?(car|truck) .*\b(flood\w*|water)\b/,
    'car-water',
    'drowning',
  ],
  [
    /\btwo[- ](step|factor)\b|\bpasskeys?\b|\bcredit freeze\b|\bfreeze (my |our )?credit\b|\bidentity (theft|stolen)\b|\b(stole|stolen|steal|protect) (my |our )?(identity|passwords?|accounts?)\b|\bsim swap\w*|\birs pin\b|\b(strong|better|safe) passwords?\b|\b(safe|code) word\b/,
    'lock-accounts',
    'money-gone',
  ],
  [
    /\b(prepare|preparing|ready|prep|protect)\b.*\b(cyber ?-?attacks?|hack\w*)\b|\b(cyber ?-?attacks?|hack\w*)\b.*\b(prep|prepare|checklist|kit|ready)\b/,
    'cyber-ready',
    'lock-accounts',
    'cyberattack',
  ],
  [
    /\bmoney (is |was |has been )?(missing|gone|stolen|taken)\b|\b(stole|took|drained|emptied|missing)\b.*\b(money|bank account|savings)\b|\b(bank|savings|checking|debit card)( account)?\b.*\b(hacked|drained|emptied|stolen)\b|\bhacked\b.*\bbank\b|\b(charges?|payments?) i (didn'?t|don'?t|never)\b|\b(got|been|was) scammed\b|\bstolen (debit |credit |bank )?card\b/,
    'money-gone',
    'lock-accounts',
  ],
  [
    /\bpaper (copy|copies|backup|sheet|records?)\b|\b(important|emergency) (papers|documents|phone numbers|contacts)\b|\bphone numbers? (on|to) (paper|write)\b|\bbank statements?\b/,
    'paper-backup',
    'cyber-ready',
  ],
  [/\bcyber\w*|\bransomware\b/, 'cyberattack', 'cyber-ready', 'no-phones'],
  [/\bhack(ed|ers?|ing)\b/, 'cyberattack', 'lock-accounts', 'money-gone'],
  [
    /^(?!.*\b(power|river|food) banks?\b).*(\b(atms?|(credit|debit|bank) cards?|cards?|banks?|bank app|payments?)\b.*\b(down|declined|not working|won'?t work|don'?t work|doesn'?t work|stopped working|closed|offline|failed|out)\b|\bno cash\b)/,
    'no-cards',
    'cyberattack',
  ],
  [
    /^(?!.*\b(camp\w*|hik\w*|lost|woods?|trail)\b).*(\b(internet|wi-?fi|cell service|phone service|phone lines?|phones|cell towers?|network)\b.*\b(down|out|not working|won'?t work|don'?t work|dead|gone|stopped)\b|\bno (internet|wi-?fi|bars|phone service)\b|\bcan'?t (call|text|reach|contact) (my |our )?(family|mom|dad|wife|husband|kids?|anyone|911|son|daughter|parents)\b|\bsos only\b)/,
    'no-phones',
    'radio-listen',
  ],
  [/\binsulin\b/, 'insulin', 'low-sugar'],
  [/\b(low|blood) (blood )?sugar\b|\bhypoglyc\w*|\bdiabetic (shaking|shaky|passed out|confused)\b/, 'low-sugar', 'insulin'],
  [
    /\bheart attack\b|\bangina\b|\bchest (pains?|pressure|tightness|hurts?|is tight|feels tight)\b|\b(pain|pressure|tightness|tight) in (my|his|her|their|the) chest\b/,
    'heart-attack',
    'cpr',
  ],
  [/^(?!.*\bheat\b).*\bstroke\b|\bface (is )?droop\w*|\bslurr\w*/, 'stroke'],
  [/\bconcussion\b|\b(hit|bumped|banged|cracked|fell on|landed on) (my|his|her|their|the|your) head\b|\bhead injur\w*/, 'head-injury'],
  [/\basthma\b|\binhaler\b/, 'asthma', 'allergy'],
  [
    /^(?!.*\b(food|ivy|oak|dogs?|cats?|pets?)\b).*(\bpoison(ed|ing)?\b|\b(swallowed|drank|ate) (some |a |the )?(bleach|cleaner|detergent|pills?|battery|batteries|chemicals?|gasoline|antifreeze|mushrooms?|berries)\b)|\boverdos\w*/,
    'poison',
  ],
  [/\b(in|hit|poked|scratched) (my|his|her|their|the) eyes?\b|\beye injur\w*/, 'eye-injury'],
  [/\bwell\b.*\bflood\w*|\bflood\w*.*\bwell\b|\bwell water\b/, 'well-flood', 'water'],
  [
    /\b(downed?|fallen|fell|tree)\b.*\b(power ?lines?|wires?)\b|\b(power ?lines?|wires?)\b.*\b(down|fell|fallen)\b/,
    'tree-line',
    'elec-safe',
  ],
  [
    /^(?!.*\b(cook|warm|cold|baby|fridge|freezer|food|light|phone|charge|insulin|medicine|toilet|cool|sleep|generator|solar|inverter)).*(\b(power|electricity|lights?) (went|has gone|is|are|just went|'?s) (out|off)\b|\b(power|electric) outage\b|\bblackout\b|\blost power\b)/,
    'power',
  ],
  [
    /^(?!.*\b(generator|inverter|battery|solar|insulin|medicine|baby|breast ?milk|formula)).*(\b(fridge|freezer|refrigerator)\b|\bis my food (still )?(good|safe|ok)\b|\bfood (is )?(still )?(good|safe)\b)/,
    'food-cold',
  ],
  [
    /^(?!.*\b(engine|car|battery)\b).*(\btoo hot\b|\bno (ac|a\/c|air con\w*)\b|\bwithout (ac|air con\w*)\b)/,
    'cool',
    'heat',
  ],
  [
    /^(?!.*\b(baby|infant|newborn|food|tent|camping|pet|dog|cat|chickens?|goats?)\b).*(\b(stay|keep|get|staying|keeping) (\w+ )?warm\b|\bno heat\b|\bheat(ing)? (is|went) (out|off)\b|\bfreezing (in|at) (my|the|our) (house|home|apartment)\b)/,
    'warm',
    'cold',
  ],
  [/\btoilet\b.*\b(flush|water|work)\w*\b|\bflush\b|\b(bathroom|toilet)\b.*\bno water\b/, 'toilet'],
  [
    /\b(bleach|boil|boiling|filter|purify|treat|pond|lake|pool)\b.*\bwater\b|\bwater\b.*\b(bleach|boil|filter|purify|flood|safe|ok to drink)\b|\b(safe|ok|okay) to drink\b|\bcan (i|we) drink\b/,
    'water',
  ],
  [/\bsun ?burn(t|ed)?\b/, 'burn'],
  [/\b(wet|damp) wood\b|\b(make|start|light|build)(ing)? (a |the )?(camp)?fire\b/, 'fire'],
  [
    /^(?!.*\b(boots?|shoes?)\b).*\b(break[- ]?in|breaking in|broke in|intruders?|looters?|looting|robbed|burglars?)\b/,
    'watch',
    'unrest',
  ],
  [
    /\b(i'?m|i am|we'?re|feel|feeling) (so |really |very |all )?(scared|lonely|alone|afraid|hopeless|depressed|sad|panick\w*|anxious)\b|^(so )?(scared|lonely|alone|afraid|hopeless|depressed|sad|panic\w*|anxious)$/,
    'morale',
  ],
  [/\b(find|which way is|where is) north\b/, 'find-way'],
  [/\blost (in|on|at) (the |a )?(woods?|forest|trail|mountains?|hike|desert)\b/, 'lost'],
  [/\bbears?\b(?! (fruit|weight))|\bmountain lions?\b|\bcougars?\b/, 'camp-animals', 'camp-food'],
  [/\bfaint(ed|ing)?\b|\bpassed out\b/, 'cpr'],
];

/** The cards for a phrase we know, best first. Empty when it isn't one of them. */
export function everydayCards(question: string): string[] {
  const q = question.toLowerCase().trim().replace(/’/g, "'");
  if (needsCare(q)) return ['morale'];
  return (PHRASES.find(([when]) => when.test(q))?.slice(1) as string[] | undefined) ?? [];
}
