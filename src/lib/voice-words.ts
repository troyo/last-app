// What someone says to a hands-free guide, turned into what to do. Kept apart from the
// microphone so it can be checked with plain node: `node tools/check-voice-words.mjs`.
//
// The whole of what was said has to be a command. People talk while they help someone ("roll
// him onto his back", "keep going", "back up"), and none of that may turn the page. So leave out
// anything people shout to each other in an emergency when adding a phrase here.

export type Command = 'next' | 'back' | 'repeat' | 'restart' | 'done';

const SAY: Record<Command, string[]> = {
  // The odd ones are how phones sometimes write down a lone "next".
  next: ['next', 'necks', 'nex', 'text', 'next step', 'next one', 'go next', 'go to next step'],
  back: ['back', 'go back', 'previous', 'previous step', 'go back a step'],
  repeat: ['repeat', 'repeat that', 'repeat it', 'say again', 'say it again', 'say that again'],
  restart: ['start over', 'start again', 'from the start', 'from the beginning'],
  done: ['done', 'im done', 'finished', 'im finished', 'all done'],
};

const COMMANDS = new Map<string, Command>(
  (Object.keys(SAY) as Command[]).flatMap((c) => SAY[c].map((s) => [s, c] as const)),
);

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
  const whole = COMMANDS.get(all);
  if (whole) return whole;
  // "Next, next, next": said again because the phone seemed not to hear.
  if (said.length > 1 && said.every((w) => w === said[0])) return COMMANDS.get(said[0]) ?? null;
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
 * often right in the second one.
 */
export function makeHearing(pauseMs = 1200) {
  let before: string[] = []; // everything up to the last pause
  let latest: string[] = [];
  let at = 0;
  let ended = false;
  return (guesses: string[], now: number, final = false): Heard => {
    const lines = guesses.map(wordsOf).filter((w) => w.length);
    const best = lines[0];
    // Phones often close a sentence with an empty line. That says nothing new, and it takes
    // nothing back either.
    if (!best) {
      ended ||= final;
      return { command: null, said: '' };
    }
    const changed = best.join(' ') !== latest.join(' ');
    if (changed && latest.length && (ended || now - at > pauseMs)) before = latest;
    if (changed) at = now;
    latest = best;
    ended = final;
    const fresh = (words: string[]) =>
      startsWith(words, before) ? words.slice(before.length) : words;
    let command: Command | null = null;
    for (const words of lines) command ??= commandIn(fresh(words));
    return { command, said: fresh(best).join(' ') };
  };
}
