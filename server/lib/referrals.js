// "Invite 3 friends, get a year free" (see src/lib/referrals.ts in the app for the whole story).
//
// Blob layout, next to the friend codes (api/codes.js):
//   claims/<code>                  the install id that owns this code (written by api/codes.js)
//   users/<id>.json                that install's codes, plus `rc`: its RevenueCat id
//   friends/<rc>.json              { referrer, code, at }: this store user used a friend's code.
//                                  First write wins, so nobody can be credited twice.
//   joined/<referrer>/<rc>         a friend of <referrer> started Unlimited. One file per friend,
//                                  so counting them is a list() and repeats change nothing.
//   rewarded/<referrer>            the free year was granted. Written once.
import { del, list } from '@vercel/blob';
import { claim, key, readJson } from './blob.js';

export const GOAL = 3;
/** The RevenueCat entitlement the free year turns on. Must match PROMO_ENTITLEMENT in the app. */
export const ENTITLEMENT = 'unlimited';

export async function friendsJoined(referrer) {
  let n = 0;
  let cursor;
  do {
    const page = await list({ prefix: `joined/${key(referrer)}/`, cursor, limit: 100 });
    n += page.blobs.length;
    cursor = page.hasMore ? page.cursor : undefined;
  } while (cursor);
  return n;
}

export async function isRewarded(referrer) {
  const page = await list({ prefix: `rewarded/${key(referrer)}`, limit: 1 });
  return page.blobs.length > 0;
}

/** Give a year of Unlimited through RevenueCat. Needs env REVENUECAT_SECRET_KEY (a v1 secret key). */
async function grantYear(rc) {
  const secret = process.env.REVENUECAT_SECRET_KEY;
  if (!secret) throw new Error('REVENUECAT_SECRET_KEY not set');
  const url =
    `https://api.revenuecat.com/v1/subscribers/${encodeURIComponent(rc)}` +
    `/entitlements/${ENTITLEMENT}/promotional`;
  const r = await fetch(url, {
    method: 'POST',
    headers: { Authorization: `Bearer ${secret}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ duration: 'yearly' }),
  });
  if (!r.ok) throw new Error(`RevenueCat ${r.status}: ${await r.text()}`);
}

/**
 * If this inviter has GOAL friends and no free year yet, grant it. Safe to call any number of
 * times: the rewarded/ marker is claimed first, so only one call ever grants. If RevenueCat
 * fails, the marker is removed again and the next call retries.
 */
export async function maybeReward(referrer) {
  if (await isRewarded(referrer)) return true;
  if ((await friendsJoined(referrer)) < GOAL) return false;
  const user = await readJson(`users/${referrer}.json`);
  if (!user?.rc) return false; // granted later, when the app tells us its store id
  const marker = `rewarded/${key(referrer)}`;
  if (!(await claim(marker, new Date().toISOString()))) return true; // another call got it
  try {
    await grantYear(user.rc);
  } catch (e) {
    await del(marker).catch(() => {});
    throw e;
  }
  return true;
}
