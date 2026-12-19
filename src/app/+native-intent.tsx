// Links that open the app from outside it.
//
// A family plan invite is a normal web link (https://trylastapp.com/p/CODE#KEY, or the long
// kind https://trylastapp.com/plan/?c=CODE#PLAN when it was made with no internet) so it
// works for someone who doesn't have the app yet. When the app IS installed, the phone hands
// that link straight to us (a "universal link") and this turns it into the plan screen, so
// nobody with the app ever sees the web page. Every other link is left exactly as it came.
export function redirectSystemPath({ path }: { path: string; initial: boolean }) {
  try {
    // The short kind: /p/<code>#<key>, or #<key><two letters for who it is for>. The plan is fetched, locked,
    // and opened on this phone with the key (src/lib/plan-share.ts).
    const short =
      /^https?:\/\/(?:www\.)?trylastapp\.com\/p\/([A-Za-z0-9]{6})\/?(?:\?[^#]*)?#([A-Za-z0-9_-]{16})([A-Za-z0-9]{2})?$/.exec(
        path,
      );
    if (short)
      return `/family?join=s&k=${short[1].toUpperCase()}&s=${short[2]}${short[3] ? `&me=${short[3]}` : ''}`;
    if (/^https?:\/\/(?:www\.)?trylastapp\.com\/p\//.test(path)) return '/family?join=lost';
    const m = /^https?:\/\/(?:www\.)?trylastapp\.com\/plan\/?(\?[^#]*)?#([A-Za-z0-9_-]+)$/.exec(
      path,
    );
    if (!m) {
      // A plan link whose plan got cut off on the way (long links can be): open the plan
      // screen anyway, which says so kindly and asks for a resend, instead of a dead end.
      return /^https?:\/\/(?:www\.)?trylastapp\.com\/plan\/?\?[^#]*[cm]=/.test(path)
        ? '/family?join=lost'
        : path;
    }
    const code = /[?&]c=([A-Za-z0-9]{1,6})(?:&|$)/.exec(m[1] ?? '')?.[1] ?? '';
    const me = /[?&]m=([A-Za-z0-9_-]{1,24})(?:&|$)/.exec(m[1] ?? '')?.[1] ?? '';
    return `/family?join=${m[2]}${code ? `&code=${code}` : ''}${me ? `&me=${me}` : ''}`;
  } catch {
    return path;
  }
}
