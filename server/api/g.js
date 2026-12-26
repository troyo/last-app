// GET /g/<token>  (see vercel.json): the page a friend opens from a Lifetime gift link.
// Two steps on purpose: Apple's code page can't be relied on to install the app for someone who
// doesn't have it yet, so the app comes first and the gift second.
import { readText } from './gift.js';

const APP_ID = '6836123951';
const APP_LINK = `https://apps.apple.com/app/id${APP_ID}`;
const TOKEN_OK = /^[\w-]{12}$/;

export default async function handler(req, res) {
  const token = String(req.query?.token ?? '');
  let code = null;
  let status = 404;
  try {
    if (TOKEN_OK.test(token)) code = await readText(`gift/link/${token}`);
    if (code) status = 200;
  } catch (e) {
    console.error(e);
    status = 500;
  }
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  // The link is the gift: keep it out of caches, search engines and other sites' logs.
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Robots-Tag', 'noindex');
  res.setHeader('Referrer-Policy', 'no-referrer');
  return res.status(status).send(page(code, status));
}

export function page(code, status) {
  const redeem = `https://apps.apple.com/redeem?ctx=offercodes&id=${APP_ID}&code=${encodeURIComponent(code ?? '')}`;
  const body = code
    ? `<h1>A friend got you<br>Last App for life</h1>
<p>Guides and maps that work with no signal. Nothing to pay.</p>
<a class="one" href="${APP_LINK}">1. Get the app</a>
<a class="two" href="${redeem}">2. Open my gift</a>
<p class="last">Do these in order, on your iPhone.</p>`
    : `<h1>${status === 500 ? 'That didn’t load' : 'This gift link doesn’t look right'}</h1>
<p>${status === 500 ? 'Please try again in a moment.' : 'Ask your friend to send it again.'}</p>
<a class="one" href="${APP_LINK}">Get Last App</a>`;
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="robots" content="noindex">
<title>A gift for you: Last App for life</title>
<meta property="og:title" content="A gift for you: Last App for life">
<meta property="og:description" content="Guides and maps that work with no signal.">
<style>
  * { box-sizing: border-box; margin: 0; }
  body { min-height: 100vh; min-height: 100svh; display: flex; flex-direction: column; font: 18px/1.4 -apple-system, system-ui, sans-serif; background: #04100f; color: #f1f5f3; text-align: center; }
  .pic { flex: 1; min-height: 200px; max-height: 480px; background: linear-gradient(transparent 70%, #04100f), url(/camp.jpg) 48% 88% / max(100%, 760px) auto no-repeat; }
  main { width: 100%; max-width: 440px; margin: 0 auto; padding: 0 22px calc(24px + env(safe-area-inset-bottom)); }
  h1 { font-size: 34px; line-height: 1.15; letter-spacing: -.8px; }
  p { margin: 12px 0 26px; }
  a { display: block; text-decoration: none; font-size: 19px; font-weight: 800; border-radius: 30px; padding: 17px; margin-top: 12px; color: #08201a; }
  .one { background: #fff; }
  .two { background: #63d6a8; }
  .last { margin: 16px 0 0; font-size: 16px; }
</style>
</head>
<body>
<div class="pic"></div>
<main>
${body}
</main>
</body>
</html>`;
}
