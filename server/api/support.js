// POST /api/support  { "email": "...", "message": "...", "name"?: "...", "about"?: "..." }
// -> { "ok": true }
//
// The app's "Contact support" form (src/app/support.tsx). Emails the message to Troy, with the
// sender's address as Reply-To, so a reply goes straight to them. The support address lives
// only here (env SUPPORT_TO), never in the app.
//
// Every message is also saved to the Blob store (support/<date>/<id>.json) first, so nothing is
// lost if email isn't set up yet or the email service is down.
//
// Email goes through Resend (resend.com). Env:
//   RESEND_API_KEY   the Resend key
//   SUPPORT_TO       where messages go (troy@zagged.com)
//   SUPPORT_FROM     a sender on a domain verified in Resend, e.g. "Last App <support@trylastapp.com>"
import { createHash, randomUUID } from 'node:crypto';
import { claim, writeJson } from '../lib/blob.js';

const EMAIL_OK = /^[^\s@<>]{1,64}@[^\s@<>]{1,190}\.[a-zA-Z]{2,24}$/;
const IP_PER_DAY = 10;

const clip = (v, n) => (typeof v === 'string' ? v.trim().slice(0, n) : '');
const today = () => new Date().toISOString().slice(0, 10);
const esc = (s) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

async function sendEmail(m) {
  const key = process.env.RESEND_API_KEY;
  const to = process.env.SUPPORT_TO;
  const from = process.env.SUPPORT_FROM;
  if (!key || !to || !from) return false;
  const subject = `Last App support: ${m.message.split('\n')[0].slice(0, 60)}`;
  const lines = [
    `From: ${m.name ? `${m.name} ` : ''}<${m.email}>`,
    m.about ? `App: ${m.about}` : '',
    '',
    m.message,
  ].filter((l, i) => l || i > 1);
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from,
      to: [to],
      reply_to: m.email,
      subject,
      text: lines.join('\n'),
      html: `<pre style="font:15px/1.5 -apple-system,sans-serif;white-space:pre-wrap">${esc(lines.join('\n'))}</pre>`,
    }),
  });
  if (!r.ok) throw new Error(`Resend ${r.status}: ${await r.text()}`);
  return true;
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  const m = {
    email: clip(req.body?.email, 254),
    name: clip(req.body?.name, 100),
    message: clip(req.body?.message, 5000),
    about: clip(req.body?.about, 200),
  };
  if (!EMAIL_OK.test(m.email)) return res.status(400).json({ error: 'email' });
  if (m.message.length < 2) return res.status(400).json({ error: 'message' });

  try {
    // At most IP_PER_DAY messages per address per day, so the form can't be used to spam.
    const ip = String(req.headers['x-forwarded-for'] ?? '').split(',')[0].trim();
    const ipHash = createHash('sha256').update(`last-app-support:${ip}`).digest('hex').slice(0, 24);
    let slot = false;
    for (let n = 0; n < IP_PER_DAY && !slot; n++)
      slot = await claim(`support-ip/${ipHash}/${today()}/${n}`, '1');
    if (!slot) return res.status(429).json({ error: 'too many' });

    const id = randomUUID();
    await writeJson(`support/${today()}/${id}.json`, { ...m, at: new Date().toISOString() });
    let emailed = false;
    try {
      emailed = await sendEmail(m);
    } catch (e) {
      console.error(e); // saved above; still tell the person it went through
    }
    if (!emailed) console.warn(`support message ${id} saved, not emailed (email not set up)`);
    return res.json({ ok: true });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: 'server' });
  }
}
