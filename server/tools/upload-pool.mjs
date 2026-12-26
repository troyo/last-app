// Uploads a batch of one-time offer codes from App Store Connect as the pool to hand out.
//
//   1. App Store Connect > Large pack > Offer Codes > "Friend 20 off Large" >
//      Create One-Time Use Codes (up to 25,000, expiry up to 6 months) > Download.
//   2. ADMIN_KEY=... node tools/upload-pool.mjs <codes file> <expiry YYYY-MM-DD> [server url]
//      ADMIN_KEY is the project's environment variable of that name on Vercel.
//
//   Free Lifetime gifts (api/gift.js): add --gift. Same steps, on the unlimited_lifetime product.
//
// A new batch replaces the old one; installs get fresh codes the next time they ask.
import { readFileSync } from 'node:fs';

const [file, expires, url = 'https://last-app-codes.vercel.app'] = process.argv
  .slice(2)
  .filter((a) => a !== '--gift');
const gift = process.argv.includes('--gift');
if (!file || !/^\d{4}-\d{2}-\d{2}$/.test(expires ?? '') || !process.env.ADMIN_KEY) {
  console.error('usage: ADMIN_KEY=... node tools/upload-pool.mjs <codes file> <YYYY-MM-DD> [url] [--gift]');
  process.exit(1);
}
// Apple's file is one code per line (sometimes with a header or a link column).
const codes = [
  ...new Set(
    readFileSync(file, 'utf8')
      .split(/[\r\n,;\t]+/)
      .map((s) => s.trim().replace(/^"|"$/g, ''))
      .filter((s) => /^[A-Z0-9]{6,64}$/.test(s)),
  ),
];
const res = await fetch(`${url}/api/admin-pool`, {
  method: 'POST',
  headers: { 'content-type': 'application/json', 'x-admin-key': process.env.ADMIN_KEY },
  body: JSON.stringify({ expires, codes, ...(gift && { pool: 'gift' }) }),
});
console.log(res.status, await res.text());
