// Links that open the app from outside it.
//
// A family plan invite is a normal web link (https://trylastapp.com/plan/?c=CODE#PLAN) so it
// works for someone who doesn't have the app yet. When the app IS installed, the phone hands
// that link straight to us (a "universal link") and this turns it into the plan screen, so
// nobody with the app ever sees the web page. Every other link is left exactly as it came.
export function redirectSystemPath({ path }: { path: string; initial: boolean }) {
  try {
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
