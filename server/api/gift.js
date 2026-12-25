// Buy Lifetime, gift Lifetime (Troy, 2026-12-25). Everyone who paid for Lifetime gets ONE link
// to give a friend a free Lifetime. The gift is an Apple one-time offer code.
//
// POST /api/gift  { "id": "<random install id>", "rcId": "<RevenueCat app user id>" }
//   -> { url }                    the same link every time this buyer asks
//   -> { error: "not yet" }       RevenueCat doesn't show a purchase yet: try again shortly
//   -> { error: "no gift" }       their Lifetime was itself a gift, or was refunded
//   -> { error: "over" }          bought after the offer ended
//   -> { error: "off" | ... }     anything else: the app says "try again later"
// The friend's page is api/g.js.
//
// Who paid: RevenueCat's v2 API says what each purchase brought in (revenue_in_usd.gross) and
// whether it was refunded. A redeemed gift brings in 0, so it can't earn another gift.
//
// Env: GIFT_ON=1, RC_V2_KEY (secret v2 key that can only read customers' purchases and
// products), RC_PROJECT (proj...). GIFT_SANDBOX=1 also accepts TestFlight purchases, for
// testing only: each one uses up a real code. GIFT_PAGE overrides where links point.
//
// Storage (the same private Vercel Blob store as api/codes.js):
//   gift/pool.json        { expires, codes: [...] }, loaded with tools/upload-pool.mjs
//   gift/buyer/<hash>     the link token of a buyer. Written once: one gift per buyer.
//   gift/link/<token>     the code behind a link. Written once.
//   gift/claims/<code>    which token a code went to. Written once: no code goes out twice.
//   gift/ip/<hash>/<day>/<n>  at most IP_PER_DAY questions to RevenueCat per address per day.
// Nothing personal is stored: buyers and addresses are hashed.

import { createHash, randomBytes } from 'node:crypto';
import { get, put } from '@vercel/blob';

const RC = 'https://api.revenuecat.com/v2';
// Purchases until January 10 ends everywhere on Earth count.
const BOUGHT_BY = Date.parse('2027-01-11T12:00:00Z');
const IP_PER_DAY = 60;
const ID_OK = /^[a-zA-Z0-9-]{16,64}$/;
const RC_ID_OK = /^[\w$.:-]{1,120}$/;
// Lifetime, its price for old Medium owners, and the old Large pack (Unlimited for life now).
const LIFETIME = ['unlimited_lifetime', 'unlimited_lifetime_upgrade', 'pack_large'];

const hash = (s) => createHash('sha256').update(`last-app:${s}`).digest('hex').slice(0, 32);

export async function readText(path) {
  const r = await get(path, { access: 'private', useCache: false });
  if (!r) return null;
  return (await new Response(r.stream).text()).trim();
}

// Creates `path` only if it doesn't exist yet. True = it's ours.
async function claim(path, body) {
  try {
    await put(path, body, { access: 'private', allowOverwrite: false, addRandomSuffix: false });
    return true;
  } catch (e) {
    if (/exist/i.test(String(e?.message))) return false;
    throw e;
  }
}

/** Every item of a RevenueCat list. Null when the customer isn't known (yet). */
async function rcList(path) {
  const items = [];
  let url = `${RC}/projects/${process.env.RC_PROJECT}${path}`;
  for (let page = 0; url && page < 10; page++) {
    const res = await fetch(url, { headers: { Authorization: `Bearer ${process.env.RC_V2_KEY}` } });
    if (res.status === 404) return null;
    if (!res.ok) throw new Error(`revenuecat ${res.status}`);
    const json = await res.json();
    items.push(...(json.items ?? []));
    url = json.next_page ? new URL(json.next_page, `${RC}/`).href : null;
    // The key only ever goes to RevenueCat.
    if (url && !url.startsWith('https://api.revenuecat.com/')) url = null;
  }
  return items;
}

let productIds = null; // RevenueCat's own ids of our lifetime products, cached per warm instance
async function lifetimeProducts() {
  if (productIds?.size) return productIds;
  const all = (await rcList('/products?limit=100')) ?? [];
  productIds = new Set(all.filter((p) => LIFETIME.includes(p.store_identifier)).map((p) => p.id));
  if (!productIds.size) throw new Error('no lifetime products found');
  return productIds;
}

/** What a customer's purchases earn: 'yes', or why not. Exported for the test. */
export function verdict(purchases, products, { sandbox = false, boughtBy = BOUGHT_BY } = {}) {
  const life = (purchases ?? []).filter(
    (p) => products.has(p.product_id) && (sandbox || p.environment === 'production'),
  );
  if (!life.length) return 'not yet';
  // Family Sharing and promotional grants aren't purchases by this person.
  const paid = life.filter(
    (p) =>
      p.status === 'owned' &&
      p.store !== 'promotional' &&
      !/family/i.test(String(p.ownership ?? '')) &&
      Number(p.revenue_in_usd?.gross) > 0,
  );
  if (!paid.length) return 'no gift';
  return paid.some((p) => p.purchased_at < boughtBy) ? 'yes' : 'over';
}

/** The code behind a link, picked the first time and kept. */
async function codeFor(token) {
  const have = await readText(`gift/link/${token}`);
  if (have) return have;
  const pool = JSON.parse((await readText('gift/pool.json')) ?? 'null');
  if (!pool?.codes?.length || pool.expires < new Date().toISOString().slice(0, 10)) return null;
  const tried = new Set();
  while (tried.size < Math.min(pool.codes.length, 60)) {
    const code = pool.codes[Math.floor(Math.random() * pool.codes.length)];
    if (tried.has(code)) continue;
    tried.add(code);
    if (!(await claim(`gift/claims/${code}`, token))) continue;
    if (await claim(`gift/link/${token}`, code)) return code;
    // Two requests at once: the other one won, use its code.
    return readText(`gift/link/${token}`);
  }
  return null;
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  const { id, rcId } = req.body ?? {};
  if (typeof id !== 'string' || !ID_OK.test(id)) return res.status(400).json({ error: 'bad id' });
  if (typeof rcId !== 'string' || !RC_ID_OK.test(rcId))
    return res.status(400).json({ error: 'bad id' });
  if (process.env.GIFT_ON !== '1' || !process.env.RC_V2_KEY || !process.env.RC_PROJECT)
    return res.status(503).json({ error: 'off' });

  try {
    const ip = String(req.headers['x-forwarded-for'] ?? '').split(',')[0].trim();
    const day = new Date().toISOString().slice(0, 10);
    let slot = false;
    // Start at a random slot, so a busy address doesn't walk past every used one.
    const start = Math.floor(Math.random() * IP_PER_DAY);
    for (let n = 0; n < IP_PER_DAY && !slot; n++)
      slot = await claim(`gift/ip/${hash(ip)}/${day}/${(start + n) % IP_PER_DAY}`, id);
    if (!slot) return res.status(429).json({ error: 'try again tomorrow' });

    const [products, purchases] = await Promise.all([
      lifetimeProducts(),
      rcList(`/customers/${encodeURIComponent(rcId)}/purchases?limit=100`),
    ]);
    const say = verdict(purchases, products, { sandbox: process.env.GIFT_SANDBOX === '1' });
    if (say !== 'yes') return res.status(409).json({ error: say });

    // One gift per store purchase, whatever phone or install it is asked from.
    const mine = purchases
      .filter((p) => products.has(p.product_id) && Number(p.revenue_in_usd?.gross) > 0)
      .sort((a, b) => a.purchased_at - b.purchased_at)[0];
    const buyer = `gift/buyer/${hash(mine.store_purchase_identifier || mine.id)}`;
    const fresh = randomBytes(9).toString('base64url');
    const token = (await claim(buyer, fresh)) ? fresh : await readText(buyer);
    if (!token || !(await codeFor(token))) return res.status(503).json({ error: 'out of codes' });
    const page = process.env.GIFT_PAGE || 'https://last-app-codes.vercel.app/g/';
    return res.json({ url: `${page}${token}` });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: 'server' });
  }
}
