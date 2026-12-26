// Links that open the app from outside it.
//
// A trusted circle invite is a normal web link (https://trylastapp.com/p#KEY), so it works for
// someone who doesn't have the app yet. When the app IS installed, the phone hands that link
// straight to us (a "universal link") and this turns it into the join screen, so nobody with the
// app ever sees the web page. Every other link is left exactly as it came.
import { keyIn } from '../lib/circle-join';

export function redirectSystemPath({ path }: { path: string; initial: boolean }) {
  try {
    // The invite page's own button. It asks for Home, which every version of the app has, so an
    // older one opens there instead of on "page not found".
    const asked = /^lastapp:\/{2,3}\?circle=([A-Za-z0-9_-]{16})$/.exec(path);
    if (asked) return `/circle/join?k=${asked[1]}`;
    if (!/^https?:\/\/(?:www\.)?trylastapp\.com\/p(?:[/?#]|$)/.test(path)) return path;
    // A link that got cut off on the way still opens the join page, which says what to do.
    const key = keyIn(path);
    return key ? `/circle/join?k=${key}` : '/circle/join?lost=1';
  } catch {
    return path;
  }
}
