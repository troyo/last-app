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

/**
 * The phone hands over everything heard since it started listening, growing word by word.
 * This keeps only what came after the last pause, so a command still works after some talk.
 */
export function makeHearing(pauseMs = 1200) {
  let from = 0; // words before the last pause
  let count = 0;
  let at = 0;
  return (heard: string, now: number): Command | null => {
    const words = wordsOf(heard);
    if (words.length < from) from = 0; // the phone began a fresh sentence
    else if (words.length > count && count > 0 && now - at > pauseMs) from = count;
    if (words.length !== count) at = now;
    count = words.length;
    return commandIn(words.slice(from));
  };
}
