// GET /i/<CODE>  (see vercel.json): the page a friend lands on from an invite link.
// Two steps, because a phone can't carry the invite through the App Store on its own:
// get the app, then come back and tap the second button, which opens the app with the code.

const APP_LINK = 'https://apps.apple.com/app/id6836123951';
const CODE_OK = /^[A-HJKMNP-Z2-9]{6}$/;

export default function handler(req, res) {
  const code = String(req.query?.code ?? '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '');
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=300');
  if (!CODE_OK.test(code)) return res.status(404).send(page('', false));
  return res.status(200).send(page(code, true));
}

function page(code, ok) {
  const open = `lastapp:///give?code=${code}`;
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>You're invited to Last App</title>
<meta property="og:title" content="You're invited to Last App">
<meta property="og:description" content="Survival guides that work with no internet.">
<style>
  :root { color-scheme: light dark; }
  body { margin: 0; font: 17px/1.45 -apple-system, system-ui, sans-serif; background: #f4f6f5; color: #0b1a15; }
  main { max-width: 420px; margin: 0 auto; padding: 48px 22px; text-align: center; }
  h1 { font-size: 30px; line-height: 1.15; letter-spacing: -0.5px; margin: 0 0 10px; }
  p { margin: 0 0 26px; }
  .step { display: block; text-decoration: none; font-weight: 800; border-radius: 18px; padding: 16px; margin: 12px 0; }
  .one { background: #0b6b4f; color: #fff; }
  .two { background: #e6f2ec; color: #0b6b4f; }
  .code { font-size: 26px; font-weight: 800; letter-spacing: 4px; margin: 22px 0 6px; }
  small { font-size: 15px; }
  @media (prefers-color-scheme: dark) {
    body { background: #0b1a15; color: #fff; }
    .two { background: #12382d; color: #fff; }
  }
</style>
</head>
<body>
<main>
${
  ok
    ? `<h1>You're invited to Last App</h1>
<p>Survival guides that work with no internet.</p>
<a class="step one" href="${APP_LINK}">1. Get the app</a>
<a class="step two" href="${open}">2. Then tap here to use your invite</a>
<div class="code">${code}</div>
<small>Or type this code in the app: More, then Share and codes.</small>`
    : `<h1>This invite link doesn't look right</h1>
<p>Ask your friend to send it again.</p>
<a class="step one" href="${APP_LINK}">Get Last App</a>`
}
</main>
</body>
</html>`;
}
