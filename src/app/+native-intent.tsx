// Links that open the app from outside it.
//
// A trusted circle invite is a normal web link (https://trylastapp.com/p#KEY), so it works for
// someone who doesn't have the app yet. When the app IS installed, the phone hands that link
// straight to us (a "universal link") and this turns it into the join screen, so nobody with the
// app ever sees the web page. Every other link is left exactly as it came.
import { keyIn } from '../lib/circle-join';

export function redirectSystemPath({ path }: { path: string; initial: boolean }) {
  try {
    if (!/^https?:\/\/(?:www\.)?trylastapp\.com\/p(?:[/?#]|$)/.test(path)) return path;
    // A link that got cut off on the way still opens the join page, which says what to do.
    const key = keyIn(path);
    return key ? `/circle/join?k=${key}` : '/circle/join?lost=1';
  } catch {
    return path;
  }
}
