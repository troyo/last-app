// The smarter half of "Ask anything": the phone's own AI model, used carefully.
//
// Newer phones carry a small language model that runs on the phone itself (Apple Intelligence
// on iPhone 15 Pro and newer, Gemini Nano on some Android phones). It needs no internet, so it
// fits an app made for when there is none. We reach it through Expo's `expo-ai`.
//
// It is never trusted on its own. What it does:
//   1. Understands the question. People in trouble don't type "hemorrhage"; they type "my
//      buddy's leg won't stop gushing". The model turns that into everyday search words
//      ("bleeding", "tourniquet"), so the plain Ask (ask.ts) finds the right guides.
//   2. Writes a short answer in plain words, built ONLY from what those guides say. The
//      guides themselves are always shown under it, so every answer has its source.
//
// What it never does:
//   - reword the emergency cards or disaster steps. Those were checked by hand, so they are
//     shown word for word (see `CHECKED`).
//   - give medicine amounts or doses. Those questions get the guides only.
//   - make up numbers. An answer with a number the guides don't contain is thrown away.
//
// Phones without the model, or with it turned off, get exactly what Ask did before.
// To make Ask smarter in an update, tune the words below (`ANSWER_RULES`, `DOSE`) and the
// test questions in tools/ask-questions.md, and add guides: the AI only knows what they say.

import { createSessionAsync, generateAsync, getAvailabilityAsync, schema } from 'expo-ai';
import { Platform } from 'react-native';
import { Answer, ask } from './ask';
import { withEarlier } from './ask-reply';
import { everydayCards } from './everyday';
import { symptomsOf } from './symptoms';

// Browsers' AI (only used by the web preview) rejects an output cap, so phones only.
const cap = (n: number) => (Platform.OS === 'web' ? {} : { maximumOutputTokens: n });

export type AiStatus =
  /** The phone's AI is ready: answers are written by it. */
  | 'on'
  /** The phone can do it, but Apple Intelligence is switched off in Settings. */
  | 'turned-off'
  /** The phone can do it, but the model is still downloading or setting up. */
  | 'getting-ready'
  /** This phone has no on-phone AI (older phone, or not iOS 26 yet). Plain Ask only. */
  | 'none';

let cached: AiStatus | null = null;

/** Can this phone write answers with its own AI right now? Never downloads anything. */
export async function aiStatus(fresh = false): Promise<AiStatus> {
  if (cached && !fresh) return cached;
  try {
    const a = await getAvailabilityAsync();
    if (a.status === 'available') cached = 'on';
    else if (a.status === 'unavailable')
      cached = a.reason === 'intelligence-disabled' ? 'turned-off' : 'none';
    else cached = 'getting-ready';
  } catch {
    cached = 'none';
  }
  return cached;
}

/** Answers from these were written and checked by hand: shown word for word, never reworded. */
const CHECKED = new Set(['Emergency steps', 'Disaster guide']);

/** Questions about how much medicine to take. The AI must never answer these. */
const DOSE =
  /\b(dose|doses|dosage|dosing|overdose|how (much|many) (\w+ )?(pills?|tablets?|mg|ml|medicine|medication|meds|ibuprofen|tylenol|acetaminophen|paracetamol|aspirin|advil|motrin|benadryl|insulin|antibiotics?|amoxicillin|morphine|epinephrine)|milligrams?|\d+\s?(mg|mcg|ml|cc|units?)\b)/i;

/** An answer that names an amount of medicine gets thrown away, whatever the guides say. */
const AMOUNT =
  /\b\d+(\.\d+)?\s?(mg|mcg|µg|milligrams?|micrograms?|ml|cc|units?|tablets?|pills?|capsules?)\b/i;

const ANSWER_RULES = `You help people in an emergency who have no internet and no doctor nearby.
Answer the QUESTION using ONLY the NOTES. The NOTES come from the survival guides saved on this phone.
Rules:
- Write for someone scared and new to this. Short, plain, everyday words.
- Start with what to do. Use at most 5 short sentences, or up to 5 numbered steps.
- Never add facts, numbers, times or advice that are not in the NOTES.
- Never give medicine doses or amounts.
- Never mention "the notes" or "the guides". Just answer.
- If the NOTES do not answer the QUESTION, reply with exactly: NOT_IN_GUIDES`;

const UNDERSTAND_RULES = `You turn a question from a person in a survival situation into search words.
Give 2 to 6 short, everyday English words or terms someone would find in a first-aid or survival guide about it.
Example: "my buddy's leg won't stop gushing" -> bleeding, wound, tourniquet, pressure.
If there is an EARLIER question, use it to understand a short follow-up like "what about kids?".`;

const PICK_RULES = `You check which guides answer a question from a person in a survival situation.
You get the QUESTION and numbered GUIDES (title and first lines).
List the numbers of the guides that really help with this QUESTION, best first.
Leave out guides that only share a word with the question but are about something else.
If none help, give an empty list.`;

/**
 * Plain Ask matches words, so "why keep spare glasses" can find "Keep chickens". The AI
 * reads the question and the guides found and puts them in order of real help. It only
 * reorders and drops what was found; it never adds or rewrites anything here.
 * Returns null when no guide helps, and the guides untouched if the AI stumbles.
 */
async function pickHelpful(question: string, answers: Answer[]): Promise<Answer[] | null> {
  if (answers.length === 0) return answers;
  const list = answers
    .map((a, i) => {
      const start = (a.steps?.slice(0, 2).join(' ') ?? a.text ?? '').slice(0, 160);
      return `[${i + 1}] ${a.title}: ${start}`;
    })
    .join('\n');
  try {
    const r = await generateAsync(`QUESTION: ${question}\n\nGUIDES:\n${list}`, {
      instructions: PICK_RULES,
      schema: schema.object({
        helpful: schema.array(schema.integer({ minimum: 1, maximum: answers.length }), {
          maxItems: answers.length,
        }),
      }),
      ...cap(40),
      timeoutMs: 8000,
    });
    const order = [...new Set(r.value.helpful)].filter((n) => n >= 1 && n <= answers.length);
    if (order.length === 0) return null;
    return order.map((n) => answers[n - 1]);
  } catch {
    return answers;
  }
}

const understandSchema = schema.object({
  words: schema.array(schema.string(), { minItems: 1, maxItems: 6 }),
});

/** Everyday search words for the question. Empty if the AI is off or stumbles. */
async function searchWords(question: string, earlier?: string): Promise<string[]> {
  try {
    const input = earlier ? `EARLIER: ${earlier}\nQUESTION: ${question}` : `QUESTION: ${question}`;
    const r = await generateAsync(input, {
      instructions: UNDERSTAND_RULES,
      schema: understandSchema,
      ...cap(60),
      timeoutMs: 8000,
    });
    return r.value.words
      .map((w) => w.trim().toLowerCase())
      .filter((w) => w.length > 1 && w.length < 30)
      .slice(0, 6);
  } catch {
    return [];
  }
}

const notesFor = (answers: Answer[]) => {
  let room = 2600; // the phone's model reads about 4,000 words-pieces at once; leave space
  const out: string[] = [];
  answers.forEach((a, i) => {
    const body = a.context ?? a.text ?? a.steps?.join(' ') ?? '';
    const note = `[${i + 1}] ${a.title}: ${body}`.slice(0, room);
    if (note.length < 80) return;
    room -= note.length;
    out.push(note);
  });
  return out.join('\n\n');
};

/** Every number in the answer has to appear in the guides it was written from. */
function onlyKnownNumbers(answer: string, notes: string): boolean {
  // Step numbers ("1.", "2)") at the start of a line aren't facts.
  const facts = answer.replace(/^\s*\d+[.)]\s/gm, '');
  const numbers = facts.match(/\d+(?:[.,]\d+)?/g) ?? [];
  return numbers.every((n) => notes.includes(n));
}

export type SmartAnswer = {
  answers: Answer[];
  /** Why no AI answer was written, when that is worth telling the person. */
  why?: 'checked' | 'dose';
  /** Writes the AI answer, calling `onText` as it appears. Resolves to the final text, or null. */
  write?: (onText: (text: string) => void) => Promise<string | null>;
};

/**
 * Ask, made smarter by the phone's AI when it has one. Finds the guides first, then (if it
 * makes sense) offers `write` to put them in plain words. Without the AI this is plain Ask.
 */
export async function smartAsk(question: string, earlier?: string): Promise<SmartAnswer> {
  const status = await aiStatus();
  const dosing = DOSE.test(question);
  if (status !== 'on') {
    const answers = await ask(withEarlier(question, earlier));
    // "Closest" is no help with a medicine question: say what we can't do, and stop there.
    if (dosing) return { answers: answers.filter((a) => !a.near), why: 'dose' };
    return { answers };
  }
  // Someone is hurt and a checked card fits: show it at once, without waiting for the AI.
  if (!dosing && (symptomsOf(question)?.cards.length || everydayCards(question).length))
    return { answers: await ask(question), why: 'checked' };

  const found = await ask(question, await searchWords(question, earlier));
  if (found.length === 0) return { answers: found, why: dosing ? 'dose' : undefined };
  const picked = await pickHelpful(question, found);
  // None of what the words found really fits: say so plainly, rather than show "Keep
  // chickens" for a question about glasses. "Search all guides" stays one tap away.
  if (!picked) return { answers: [] };
  const answers = picked;
  if (dosing) return { answers: answers.filter((a) => !a.near), why: 'dose' };
  if (answers[0].near) return { answers };
  if (CHECKED.has(answers[0].from)) return { answers, why: 'checked' };

  const sources = answers.filter((a) => !CHECKED.has(a.from));
  const notes = notesFor(sources);
  if (!notes) return { answers };

  const write = async (onText: (text: string) => void) => {
    const session = await createSessionAsync({ instructions: ANSWER_RULES }).catch(() => null);
    if (!session) return null;
    let text = '';
    try {
      for await (const e of session.generateStream(`QUESTION: ${question}\n\nNOTES:\n${notes}`, {
        ...cap(320),
        timeoutMs: 25000,
      })) {
        if (e.type === 'text') text = e.text;
        else if (e.type === 'result') text = e.result.value;
        // Hold back anything that might be a refusal or a dose until it's checked.
        if (!/NOT_IN/.test(text) && !AMOUNT.test(text)) onText(text.trim());
      }
    } catch {
      return null;
    } finally {
      session.dispose();
    }
    text = text.trim();
    if (!text || /NOT_IN_GUIDES/.test(text) || AMOUNT.test(text)) return null;
    if (!onlyKnownNumbers(text, notes)) return null;
    return text;
  };
  return { answers, write };
}
