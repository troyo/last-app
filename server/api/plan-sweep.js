// Runs once a day (see "crons" in vercel.json). Wipes every locked note that was last saved
// more than 90 days ago, the day-old slots that cap requests per network address, and the
// old limit records of the invite texts (text.js).
// Vercel calls it with "Authorization: Bearer <CRON_SECRET>" when that env variable is set;
// set it, so nobody else can trigger a sweep. A sweep only ever deletes what is already old.

import { del, list } from '@vercel/blob';
import { KEEP_MS } from './plan.js';

const DAY_MS = 24 * 3600 * 1000;

async function sweep(prefix, olderThan) {
  let cursor;
  let gone = 0;
  do {
    const page = await list({ prefix, cursor, limit: 1000 });
    const old = page.blobs
      .filter((b) => Date.now() - new Date(b.uploadedAt).getTime() > olderThan)
      .map((b) => b.url);
    for (let i = 0; i < old.length; i += 100) await del(old.slice(i, i + 100));
    gone += old.length;
    cursor = page.hasMore ? page.cursor : undefined;
  } while (cursor);
  return gone;
}

export default async function handler(req, res) {
  const secret = process.env.CRON_SECRET;
  if (secret && req.headers.authorization !== `Bearer ${secret}`)
    return res.status(401).json({ error: 'no' });
  try {
    const plans = await sweep('plan/d/', KEEP_MS);
    const slots = await sweep('plan/ip/', 2 * DAY_MS);
    // text.js: the daily caps, then the monthly per-number cap. "This invite was already
    // texted" is kept 180 days, well past the 90 an invite lasts. Opt-outs (text/stop/) are kept for good.
    let texts = 0;
    for (const p of ['text/id/', 'text/ip/', 'text/day/']) texts += await sweep(p, 2 * DAY_MS);
    texts += await sweep('text/to/', 35 * DAY_MS);
    texts += await sweep('text/plan/', 180 * DAY_MS);
    return res.status(200).json({ plans, slots, texts });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: 'server' });
  }
}
