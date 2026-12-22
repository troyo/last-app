// How Ask talks back. ask.ts finds the right steps; this puts a person's words around them:
// a line that answers first, a question back when the phrase was too vague, and what to ask
// next. Nothing here gives advice of its own. Steps always come from a guide, word for word.

import { Answer } from './ask';
import { missingWord } from './card-match';
import { needsCare } from './everyday';
import { FREEZER_HOURS, FRIDGE_HOURS, Outage } from './power-out';
import { readNext } from './read-next';
import { broadQuestion, FollowUp, symptomsOf } from './symptoms';

export type Reply = {
  /** Said first, in its own bubble. */
  say: string;
  /** Asked back, with buttons to tap. */
  back?: FollowUp;
  /** Good questions to ask after this one. */
  next: string[];
  /** Someone may be in danger from themselves: people and a phone line, never a list of steps. */
  care?: boolean;
  /** The question is about food or the power, and the power is out right now. */
  outage?: string;
};

const HOUR = 3600000;
const clock = (at: number) =>
  new Date(at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });

/** What this blackout means for the food, from the time it started. */
function foodNow(outage: Outage, now: number): string {
  const fridge = outage.since + FRIDGE_HOURS * HOUR;
  const freezer = outage.since + FREEZER_HOURS * HOUR;
  const since = `Your power has been out since ${clock(outage.since)}.`;
  if (now < fridge)
    return `${since} If the door stayed shut, the fridge is safe until about ${clock(fridge)}.`;
  if (now < freezer)
    return `${since} The fridge is past its safe ${FRIDGE_HOURS} hours. A full freezer that stayed shut lasts about 2 days.`;
  return `${since} That is too long for the fridge and the freezer.`;
}

export function replyTo(
  question: string,
  answers: Answer[],
  why: 'checked' | 'dose' | undefined,
  outage: Outage | null,
  now: number,
): Reply {
  // Someone may be in danger from themselves: people first, no buttons, no other topics.
  if (needsCare(question))
    return {
      say: 'I’m really glad you told me. You don’t have to carry this alone. Please go be with someone you trust right now, and tell them what you told me.\nIf this is about someone else, stay with them and don’t leave them on their own.',
      care: true,
      next: [],
    };
  const top = answers[0];
  const sym = symptomsOf(question);
  const more = sym?.more ?? broadQuestion(question);
  const back = more?.question ? more : undefined;
  const cardId = top?.key.startsWith('help-') ? top.key.slice(5) : null;
  const shown = new Set(answers.map((a) => a.title));
  const next = (cardId && !top.near ? readNext(cardId).cards : [])
    .map((h) => h.title)
    .filter((title) => !shown.has(title))
    .slice(0, 3);
  const food =
    outage && /\b(fridge|freezer|food|milk|meat|leftovers|eggs?|spoil\w*)\b/i.test(question)
      ? foodNow(outage, now)
      : undefined;

  const missing = !top || top.near ? missingWord(question) : undefined;
  const none = missing
    ? `I don’t have a guide about ${missing} yet.`
    : 'I don’t have a guide on that yet.';

  let say: string;
  if (!top)
    say = back
      ? 'I can help with that. Tell me a bit more.'
      : why === 'dose'
        ? 'I can’t work out medicine amounts, so please follow the label on the package.'
        : `${none} Try it in different words, or look through every guide.`;
  else if (why === 'dose')
    say =
      'I can’t work out medicine amounts, so please follow the label on the package. Here is what I can show you.';
  else if (top.near) say = `${none} These come closest.`;
  else if (back) say = 'I’m with you. Let’s narrow it down.';
  else if (cardId === 'morale')
    say = 'That makes sense. This is hard, and feeling this way is normal. These things help.';
  else if (sym?.cards.length) say = 'Okay, I’m with you. Start here and go in order.';
  else if (top.from === 'Disaster guide') say = 'If it’s happening right now, do this first.';
  else if (top.key.startsWith('list-')) say = 'That’s on your list. Here’s what it says.';
  else if (top.steps) say = 'Here’s how, one step at a time.';
  else say = 'Here’s what your guides say about that.';
  return { say, back, next, outage: food };
}

const FOLLOW =
  /^(and|but|what about|how about|what if|why|how long|how much|how many|how often|is (it|that|this)|does (it|that)|can (i|we) (still|do) (it|that))\b/i;

/** "What about kids?" only means something next to the question before it. */
export function withEarlier(question: string, earlier?: string): string {
  if (!earlier || !FOLLOW.test(question.trim()) || question.trim().split(/\s+/).length > 6)
    return question;
  return `${earlier} ${question}`;
}
