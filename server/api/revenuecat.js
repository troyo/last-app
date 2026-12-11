// POST /api/revenuecat  (RevenueCat webhook; header Authorization must equal env
// REVENUECAT_WEBHOOK_AUTH, set the same value in RevenueCat > Integrations > Webhooks)
//
// When someone starts Unlimited (the free trial counts) and they used a friend's code
// (api/friend.js), that friend gets one step closer to their free year. At GOAL friends the
// year is granted (lib/referrals.js). Every other event is acknowledged and ignored.
//
// Sandbox (TestFlight, Xcode) purchases only count when env COUNT_SANDBOX=1, for testing.
import { timingSafeEqual } from 'node:crypto';
import { claim, key, RC_OK, readJson } from '../lib/blob.js';
import { maybeReward } from '../lib/referrals.js';

const COUNTED_TYPES = new Set(['INITIAL_PURCHASE', 'NON_RENEWING_PURCHASE']);
const UNLIMITED = new Set(['unlimited_yearly', 'unlimited_lifetime', 'unlimited_lifetime_upgrade']);

function authorized(req) {
  const want = Buffer.from(process.env.REVENUECAT_WEBHOOK_AUTH ?? '');
  const got = Buffer.from(String(req.headers.authorization ?? ''));
  return want.length >= 24 && got.length === want.length && timingSafeEqual(got, want);
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST' || !authorized(req)) return res.status(404).end();
  const ev = req.body?.event ?? {};
  if (!COUNTED_TYPES.has(ev.type) || !UNLIMITED.has(ev.product_id)) return res.json({ ok: true });
  if (ev.environment === 'SANDBOX' && process.env.COUNT_SANDBOX !== '1')
    return res.json({ ok: true, skipped: 'sandbox' });

  try {
    // The same person can have several ids (anonymous id, restored purchases): check them all.
    const ids = [ev.app_user_id, ev.original_app_user_id, ...(ev.aliases ?? [])].filter(
      (x, i, all) => typeof x === 'string' && RC_OK.test(x) && all.indexOf(x) === i,
    );
    let friend = null;
    let friendId = null;
    for (const rc of ids) {
      friend = await readJson(`friends/${key(rc)}.json`);
      if (friend?.referrer) {
        friendId = rc;
        break;
      }
    }
    if (!friend) return res.json({ ok: true });

    // One mark per friend: a renewal, a second purchase or a resent webhook changes nothing.
    await claim(`joined/${key(friend.referrer)}/${key(friendId)}`, new Date().toISOString());
    const rewarded = await maybeReward(friend.referrer);
    return res.json({ ok: true, rewarded });
  } catch (e) {
    console.error(e);
    // 500 makes RevenueCat retry later, which is what we want if Blob or RevenueCat hiccuped.
    return res.status(500).json({ error: 'server' });
  }
}
