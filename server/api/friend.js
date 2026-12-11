// POST /api/friend  { "id": "<install id>", "rc": "<RevenueCat id>", "code": "ABC123" }
// -> { "ok": true }
//
// A phone is about to redeem a friend's code (the app calls this just before opening Apple's
// code screen). Remembers whose code it was, so that friend gets credit once this person starts
// Unlimited (api/revenuecat.js). Apple never says who redeemed which one-time code, so this
// is the only link. The first code a person uses is the one that counts.
import { claim, CODE_OK, ID_OK, key, RC_OK, readText } from '../lib/blob.js';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  const { id, rc, code } = req.body ?? {};
  if (!ID_OK.test(id ?? '') || !RC_OK.test(rc ?? '') || !CODE_OK.test(code ?? ''))
    return res.status(400).json({ error: 'bad request' });
  try {
    const referrer = await readText(`claims/${code}`);
    if (!referrer) return res.status(404).json({ error: 'not a friend code' });
    if (referrer === id) return res.status(400).json({ error: 'own code' });
    await claim(
      `friends/${key(rc)}.json`,
      JSON.stringify({ referrer, code, id, at: new Date().toISOString() }),
    );
    return res.json({ ok: true });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: 'server' });
  }
}
