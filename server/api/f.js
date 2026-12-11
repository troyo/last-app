// GET /api/f?code=ABC123  - the link in a friend's message.
//
// Opens Last App on that code (lastapp://friend?code=...), so the app can credit the friend
// who sent it before Apple's code screen opens (api/friend.js). If the app isn't installed,
// the page offers the App Store, then a second tap opens the app.
const APP_LINK = 'https://apps.apple.com/app/id6836123951';
const CODE_OK = /^[A-Z0-9]{6,64}$/;

export default function handler(req, res) {
  const code = String(req.query?.code ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (!CODE_OK.test(code)) return res.redirect(302, APP_LINK);
  const open = `lastapp://friend?code=${code}`;
  const appleRedeem = `https://apps.apple.com/redeem?ctx=offercodes&id=6836123951&code=${code}`;
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.send(`<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>A gift from a friend · Last App</title>
<style>
  body{margin:0;font:17px/1.45 -apple-system,system-ui,sans-serif;background:#0d3b2e;color:#fff;
    display:flex;min-height:100vh;align-items:center;justify-content:center}
  main{max-width:420px;padding:32px 24px;text-align:center}
  h1{font-size:28px;line-height:1.15;margin:0 0 12px}
  p{margin:0 0 22px;opacity:.9}
  a.btn{display:block;padding:17px;border-radius:999px;font-weight:700;text-decoration:none;margin:0 0 12px}
  .main{background:#fff;color:#0d3b2e}.alt{border:2px solid rgba(255,255,255,.6);color:#fff}
  small{display:block;margin-top:18px;opacity:.75}
  code{font-size:18px;letter-spacing:1px;font-weight:700}
</style></head><body><main>
<h1>A friend sent you 30 days of Last App free</h1>
<p>Survival guides that work with no internet. Your code: <code>${code}</code></p>
<a class="btn main" href="${open}">Open Last App</a>
<a class="btn alt" href="${APP_LINK}">Don’t have it yet? Get the app</a>
<small>After installing, come back here and tap “Open Last App”.<br>
Trouble? <a href="${appleRedeem}" style="color:#fff">Use the code at Apple</a> instead.</small>
</main></body></html>`);
}
