// A guide bundle is one big file shaped like { "guide-id": "<its page>", ... }, often 10 to
// 20 MB. Reading all of it in one go (JSON.parse) freezes the app for a second or more on a
// phone. This finds where each guide starts and ends instead, so they can be taken out one
// at a time with the screen free to draw in between.
//
// It only accepts exactly that shape. Anything else throws, and the caller falls back to
// reading the whole file the plain way.

/** Where each guide's page sits in the bundle text: [start, end) of its quoted string. */
export type BundleFrames = Map<string, [number, number]>;

const isSpace = (c: number) => c === 32 || c === 10 || c === 13 || c === 9;

/** The index just past the quoted string that starts at `at` (which must be a quote mark). */
function endOfString(text: string, at: number): number {
  if (text.charCodeAt(at) !== 34) throw new Error('bundle: expected a string');
  let j = text.indexOf('"', at + 1);
  while (j !== -1) {
    // A quote mark after an odd number of backslashes is part of the words, not the end.
    let slashes = 0;
    for (let b = j - 1; b > at && text.charCodeAt(b) === 92; b--) slashes++;
    if (slashes % 2 === 0) return j + 1;
    j = text.indexOf('"', j + 1);
  }
  throw new Error('bundle: string never ends');
}

/**
 * Find every guide in a bundle. `rest` is called between guides (when given), so the caller
 * can let the screen draw during a long file.
 */
export async function frameBundle(
  text: string,
  rest?: () => Promise<void> | void,
): Promise<BundleFrames> {
  const frames: BundleFrames = new Map();
  const n = text.length;
  let i = 0;
  const skip = () => {
    while (i < n && isSpace(text.charCodeAt(i))) i++;
  };
  // Some tools put an invisible mark at the very start of a file.
  if (text.charCodeAt(0) === 0xfeff) throw new Error('bundle: byte order mark');
  skip();
  if (text.charCodeAt(i) !== 123) throw new Error('bundle: expected {');
  i++;
  skip();
  if (text.charCodeAt(i) === 125) i++;
  else {
    for (;;) {
      skip();
      const keyEnd = endOfString(text, i);
      const key = JSON.parse(text.slice(i, keyEnd)) as string;
      i = keyEnd;
      skip();
      if (text.charCodeAt(i) !== 58) throw new Error('bundle: expected :');
      i++;
      skip();
      const valueEnd = endOfString(text, i);
      // The same id twice: the later one wins, as it does when the whole file is read at once.
      frames.set(key, [i, valueEnd]);
      i = valueEnd;
      skip();
      const c = text.charCodeAt(i);
      i++;
      if (c === 125) break;
      if (c !== 44) throw new Error('bundle: expected , or }');
      if (rest) await rest();
    }
  }
  skip();
  if (i !== n) throw new Error('bundle: extra text after the end');
  return frames;
}

/** One guide's page out of the bundle (undefined when the bundle doesn't hold it). */
export function pageFrom(text: string, frames: BundleFrames, id: string): string | undefined {
  const at = frames.get(id);
  return at ? (JSON.parse(text.slice(at[0], at[1])) as string) : undefined;
}
