// POST /api/admin-pool  (header x-admin-key: ADMIN_KEY)  { "expires": "2027-05-31", "codes": [...] }
// Replaces the batch of one-time codes that /api/codes hands out, or with "pool": "gift" the free
// Lifetime codes behind /api/gift. Only for tools/upload-pool.mjs.
import { timingSafeEqual } from 'node:crypto';
import { put } from '@vercel/blob';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const want = Buffer.from(process.env.ADMIN_KEY ?? '');
  const got = Buffer.from(String(req.headers['x-admin-key'] ?? ''));
  if (req.method !== 'POST' || want.length < 24 || got.length !== want.length || !timingSafeEqual(got, want))
    return res.status(404).end();
  const { expires, codes, pool } = req.body ?? {};
  if (pool !== undefined && pool !== 'gift') return res.status(400).json({ error: 'bad pool' });
  const clean = Array.isArray(codes)
    ? [...new Set(codes.filter((c) => typeof c === 'string' && /^[A-Z0-9]{6,64}$/.test(c)))]
    : [];
  if (!/^\d{4}-\d{2}-\d{2}$/.test(expires ?? '') || clean.length < 10)
    return res.status(400).json({ error: 'need expires and codes' });
  await put(pool === 'gift' ? 'gift/pool.json' : 'pool/current.json', JSON.stringify({ expires, codes: clean }), {
    access: 'private',
    allowOverwrite: true,
    addRandomSuffix: false,
    contentType: 'application/json',
  });
  return res.json({ ok: true, count: clean.length });
}
