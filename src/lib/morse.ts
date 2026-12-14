// Morse code: letters as short and long flashes. SOS (... --- ...) is the one signal
// rescuers everywhere know.

const CODE: Record<string, string> = {
  a: '.-',
  b: '-...',
  c: '-.-.',
  d: '-..',
  e: '.',
  f: '..-.',
  g: '--.',
  h: '....',
  i: '..',
  j: '.---',
  k: '-.-',
  l: '.-..',
  m: '--',
  n: '-.',
  o: '---',
  p: '.--.',
  q: '--.-',
  r: '.-.',
  s: '...',
  t: '-',
  u: '..-',
  v: '...-',
  w: '.--',
  x: '-..-',
  y: '-.--',
  z: '--..',
  0: '-----',
  1: '.----',
  2: '..---',
  3: '...--',
  4: '....-',
  5: '.....',
  6: '-....',
  7: '--...',
  8: '---..',
  9: '----.',
};

/** "sos" -> "... --- ...". Words are split by " / ". Anything Morse has no code for is dropped. */
export function toMorse(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .split(/\s+/)
    .map((word) =>
      [...word]
        .map((ch) => CODE[ch])
        .filter(Boolean)
        .join(' '),
    )
    .filter(Boolean)
    .join(' / ');
}

/**
 * The light's on and off times, in milliseconds, for a Morse string.
 * Standard timing: a dash is 3 dots long; 1 dot of dark between flashes, 3 between
 * letters and 7 between words. `unit` is the length of one dot.
 */
export function flashes(morse: string, unit = 250): { on: boolean; ms: number }[] {
  const out: { on: boolean; ms: number }[] = [];
  const dark = (units: number) => {
    const last = out[out.length - 1];
    if (last && !last.on) last.ms = Math.max(last.ms, units * unit);
    else out.push({ on: false, ms: units * unit });
  };
  for (const ch of morse) {
    if (ch === '.' || ch === '-') {
      out.push({ on: true, ms: (ch === '.' ? 1 : 3) * unit });
      dark(1);
    } else if (ch === ' ') dark(3);
    else if (ch === '/') dark(7);
  }
  // A long pause before the message starts over.
  dark(7);
  return out;
}
