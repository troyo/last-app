// What someone says to a hands-free guide, turned into what to do. Kept apart from the
// microphone so it can be checked with plain node: `node tools/check-voice-words.mjs`.
//
// The whole of what was said has to be a command. People talk while they help someone ("roll
// him onto his back", "keep going", "back up"), and none of that may turn the page. So leave out
// anything people shout to each other in an emergency when adding a phrase here.

export type Command = 'next' | 'back' | 'repeat' | 'restart' | 'done';

const SAY: Record<Command, string[]> = {
  next: ['next', 'next step', 'next one', 'go next', 'go to next step'],
  back: ['back', 'go back', 'previous', 'previous step', 'go back a step'],
  repeat: ['repeat', 'repeat that', 'repeat it', 'say again', 'say it again', 'say that again'],
  restart: ['start over', 'start again', 'from the start', 'from the beginning'],
  done: ['done', 'im done', 'finished', 'im finished', 'all done'],
};

const COMMANDS = new Map<string, Command>(
  (Object.keys(SAY) as Command[]).flatMap((c) => SAY[c].map((s) => [s, c] as const)),
);

// How phones sometimes write down a lone "next".
const LIKE_NEXT = new Set(['necks', 'nex', 'text']);

// Said around a command without changing it: "okay, next please".
const FILLER = new Set(['ok', 'okay', 'um', 'uh', 'hey', 'please', 'now', 'the', 'and', 'alright']);

export const wordsOf = (heard: string) =>
  heard
    .toLowerCase()
    .replace(/[’']/g, '')
    .replace(/[^a-z0-9 ]+/g, ' ')
    .split(' ')
    .filter(Boolean);

export function commandIn(words: string[]): Command | null {
  const said = words.filter((w) => !FILLER.has(w));
  const all = said.join(' ');
  const whole = LIKE_NEXT.has(all) ? 'next' : COMMANDS.get(all);
  if (whole) return whole;
  // "Next, next, next": said again because the phone seemed not to hear.
  if (said.length > 1 && said.every((w) => w === said[0])) return COMMANDS.get(said[0]) ?? null;
  return null;
}

/** What the phone itself is saying, so its own words can be told from the person's. */
export type Echo = {
  /** Every word of the step. */
  script: Set<string>;
  /** Said so far, so it may be coming back through the microphone. */
  spoken: Set<string>;
};

/**
 * A command said over the phone's own voice. What's heard is then a mix: "get them into next
 * shade". It counts when the words around it are the phone's own, and the command itself isn't
 * something the phone has said ("lay them on their back").
 */
export function commandOver(words: string[], { script, spoken }: Echo): Command | null {
  const said = words.filter((w) => !FILLER.has(w));
  for (let i = said.length - 1; i >= Math.max(0, said.length - 8); i--) {
    for (let n = Math.min(4, said.length - i); n > 0; n--) {
      const phrase = said.slice(i, i + n);
      const command = COMMANDS.get(phrase.join(' '));
      if (!command || phrase.every((w) => spoken.has(w))) continue;
      if (!said.slice(i + n).every((w) => spoken.has(w))) continue;
      const before = said[i - 1];
      if (!before || script.has(before) || before === phrase[0]) return command;
    }
  }
  return null;
}

export type Heard = {
  command: Command | null;
  /** The new words, without what was said before the last pause. Empty when nothing is new. */
  said: string;
};

const startsWith = (words: string[], first: string[]) => first.every((w, i) => words[i] === w);

/**
 * Makes sense of what the phone hands over while it listens. That comes in two kinds: one line
 * growing word by word, or a fresh line after every pause (iOS 18 and later). Either way this
 * keeps only what came after the last pause, so a command still works after some talk.
 *
 * `guesses` are the phone's readings of the same sound, best first: a short word like "next" is
 * often right in the second one. Pass `echo` while the phone is talking.
 */
export function makeHearing(pauseMs = 1200) {
  let before: string[] = []; // everything already dealt with
  let latest: string[] = [];
  let at = 0;
  let ended = false;
  const hear = (guesses: string[], now: number, final = false, echo?: Echo): Heard => {
    const lines = guesses.map(wordsOf).filter((w) => w.length);
    const best = lines[0];
    // Phones often close a sentence with an empty line. That says nothing new, and it takes
    // nothing back either.
    if (!best) {
      ended ||= final;
      return { command: null, said: '' };
    }
    const changed = best.join(' ') !== latest.join(' ');
    const grew = best.length > latest.length && startsWith(best, latest);
    // A new sentence, even when it's the same word as the last one: "next" ... "next".
    if (ended && !final && !grew) before = [];
    else if (changed && latest.length && (ended || now - at > pauseMs)) before = latest;
    if (changed) at = now;
    latest = best;
    ended = final;
    const fresh = (words: string[]) =>
      startsWith(words, before) ? words.slice(before.length) : words;
    let command: Command | null = null;
    for (const words of lines)
      command ??= echo ? commandOver(fresh(words), echo) : commandIn(fresh(words));
    return { command, said: fresh(best).join(' ') };
  };
  /** Everything up to here is dealt with. */
  const cut = () => {
    before = latest;
  };
  return { hear, cut };
}
