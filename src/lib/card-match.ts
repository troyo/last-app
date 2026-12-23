// Which emergency card or disaster guide a plain question is about. Shared by Ask and Search, so
// both open the same card for the same words.

import type { Answer } from './ask';
import { buyFor } from './calc';
import { everydayCards, needsCare } from './everyday';
import { HAZARDS } from './hazards';
import { findQuickHelp, helpText, QUICK_HELP, QuickHelp } from './quick-help';
import { found, wordScore, wordsOf } from './search';
import { symptomsOf } from './symptoms';

// Words that say nothing about the subject, on top of the ones search already drops.
const LOOSE = new Set(
  'keep use using used make making go going come coming about after before why much many long last lasts thing things something anything everything everyone people year years week weeks month months day days night tonight today now ok okay give tell stay staying one two good best way ways know want happen happens happening wont won don doesn isn can cannot could will still too also some any more most again rule rules put take let safely properly'.split(
    ' ',
  ),
);
/** How much of the question a source has to speak to before it counts as an answer. */
export const ENOUGH = 0.55;

// How many cards mention each word: "hurricane" says far more about a question than "water".
const rarity = new Map<string, number>();
function weigh(word: string): number {
  let w = rarity.get(word);
  if (w === undefined) {
    const n = QUICK_HELP.filter((h) => found(helpText(h).toLowerCase(), word)).length;
    w = 1 + Math.log((QUICK_HELP.length + 1) / (n + 1)) / 2;
    rarity.set(word, w);
  }
  return w;
}

/** Does any card or disaster guide speak of this at all, in these words or similar ones? */
const known = (word: string) =>
  QUICK_HELP.some(
    (h) => wordScore(word, helpText(h).toLowerCase(), h.steps.join(' ').toLowerCase()) > 0,
  ) || HAZARDS.some((h) => wordScore(word, `${h.title} ${h.search}`.toLowerCase(), '') > 0);

/** The share of the question's subject (0 to 1) that a title and its text speak to. */
export function coverOf(typed: string[], weak: Set<string>) {
  const subject = typed.filter((w) => !LOOSE.has(w));
  const words = subject.length ? subject : typed;
  const all = words.reduce((n, w) => n + weigh(w), 0);
  return (title: string, text: string) => {
    const [t, x] = [title.toLowerCase(), text.toLowerCase()];
    let got = 0;
    for (const w of words) if (wordScore(w, t, x) > 0) got += weigh(w);
    // The AI's words for the same thing can stand in for the ones typed, but not fully.
    let extra = 0;
    for (const w of weak) if (found(t, w)) extra = Math.max(extra, 0.6);
    return Math.max(got / all, extra);
  };
}

export type Scored = Answer & { score: number };
const helpAnswer = (h: QuickHelp, score: number): Scored => ({
  key: `help-${h.id}`,
  from: 'Emergency steps',
  title: h.title,
  steps: h.steps,
  href: `/help/${h.id}`,
  linkLabel: 'Open the full card',
  score,
});

/** The words of the question no card or disaster guide speaks of. */
export const unknownIn = (typed: string[]) => typed.filter((w) => !LOOSE.has(w) && !known(w));

/** The thing asked about that we have nothing on, as the person wrote it ("insulin"). */
export function missingWord(question: string): string | undefined {
  const w = unknownIn(wordsOf(question)).sort((a, b) => b.length - a.length)[0];
  if (!w || w.length < 4) return undefined;
  return question.toLowerCase().match(new RegExp(`\\b${w}[a-z]*`))?.[0];
}

export function cardsFor(question: string, typed: string[], weak: Set<string>) {
  const cards = (ids: string[]) => ({
    fits: ids
      .map(findQuickHelp)
      .filter((h): h is QuickHelp => !!h)
      .map((h, i) => helpAnswer(h, 40 - i * 6)),
    near: [] as Answer[],
  });
  // Someone hurt or sick: the symptom reader was written and checked for exactly this.
  const sym = symptomsOf(question);
  if (needsCare(question)) return cards(['morale']);
  if (sym?.cards.length) return cards(sym.cards);
  // What to buy: the Prep page's own answer, then the safety card behind it.
  const buy = buyFor(question);
  if (buy) {
    const more = cards(buy.id === 'generator' ? ['generator'] : ['ration', 'keep-food']);
    const answer: Scored = {
      key: `calc-${buy.id}`,
      from: 'Prep',
      title: buy.title,
      text: buy.text,
      href: `/calc/${buy.id}`,
      linkLabel: buy.id === 'generator' ? 'Find the size you need' : 'See how many you need',
      score: 46,
    };
    return { fits: [answer, ...more.fits], near: [] };
  }
  // Then the everyday phrases we know the right card for.
  const everyday = everydayCards(question);
  if (everyday.length) return cards(everyday);
  const cover = coverOf(typed, weak);
  const unknown = unknownIn(typed);
  const all: { answer: Scored; share: number }[] = [];
  const add = (title: string, text: string, steps: string, make: (score: number) => Scored) => {
    let share = Math.max(cover(title, text), cover(title, `${text} ${steps}`) * 0.8);
    if (share === 0) return;
    // The subject itself is missing ("insulin", "pool"): close at best, never the answer.
    if (unknown.length) share = Math.min(share, ENOUGH - 0.01);
    const named = cover(title, '');
    all.push({ answer: make(share * 14 + named * 12), share });
  };
  for (const h of QUICK_HELP)
    add(h.title, helpText(h), h.steps.join(' '), (score) => helpAnswer(h, score));
  for (const h of HAZARDS)
    add(h.title, h.search, h.during.join(' '), (score) => ({
      key: `hazard-${h.id}`,
      from: 'Disaster guide',
      title: `${h.title}: if it’s happening now`,
      steps: h.during,
      href: `/hazard/${h.id}`,
      linkLabel: 'See before, during and after',
      score: score + 2,
    }));
  all.sort((a, b) => b.answer.score - a.answer.score);
  // A health question no card covers gets guides only: a near miss could do harm.
  const near = sym
    ? []
    : all
        .filter((c) => c.share >= 0.4)
        .slice(0, 2)
        .map((c) => ({ ...c.answer, near: true }));
  return { fits: all.filter((c) => c.share >= ENOUGH).map((c) => c.answer), near };
}
