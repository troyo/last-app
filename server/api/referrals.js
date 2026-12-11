// POST /api/referrals  { "id": "<install id>", "rc": "<RevenueCat id>" }
// -> { "friends": 1, "goal": 3, "rewarded": false }
//
// How many friends this install has brought in, for the bar on the app's share page. Also
// remembers the install's RevenueCat id and grants the free year if it was earned before the
// server knew where to send it.
import { ID_OK, RC_OK, readJson, writeJson } from '../lib/blob.js';
import { friendsJoined, GOAL, maybeReward } from '../lib/referrals.js';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  const { id, rc } = req.body ?? {};
  if (!ID_OK.test(id ?? '')) return res.status(400).json({ error: 'bad id' });
  try {
    if (typeof rc === 'string' && RC_OK.test(rc)) {
      const user = await readJson(`users/${id}.json`);
      // Only installs that already have codes can have friends; don't create records here.
      if (user && user.rc !== rc) await writeJson(`users/${id}.json`, { ...user, rc });
    }
    let rewarded = false;
    try {
      rewarded = await maybeReward(id);
    } catch (e) {
      console.error(e); // RevenueCat down or not set up: still answer with the count
    }
    return res.json({ friends: await friendsJoined(id), goal: GOAL, rewarded });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: 'server' });
  }
}
