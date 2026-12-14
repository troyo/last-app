// Redraws src/static/qr-app.svg, the "scan with your phone" code shown to desktop visitors.
// It points at /get/ on this site, a tiny page that records the scan in Google Analytics and then
// opens the App Store with its own campaign name (ct=website_qr), so both Google and App Store
// Connect can tell scans apart from button taps. A short link also means bigger squares, which
// scan more easily at small sizes. Only needed if the link or the look changes:
//   npm i --no-save qrcode && node make-qr.mjs
// The code is drawn by hand so it matches the site: soft-cornered modules, round-cornered
// finder squares, and a clear middle where the page lays the app icon. Error correction is
// "H" (30%), which is what lets the middle be covered and the code still scan.
import QRCode from 'qrcode';
import fs from 'node:fs';
const url = 'https://trylastapp.com/get/';
const INK = '#0b1a15';
const q = QRCode.create(url, { errorCorrectionLevel: 'H' });
const n = q.modules.size;
const on = (x, y) => x >= 0 && y >= 0 && x < n && y < n && q.modules.get(y, x);
const inFinder = (x, y) => (x < 7 && y < 7) || (x >= n - 7 && y < 7) || (x < 7 && y >= n - 7);
// Clear a round space in the middle for the icon: about 22% of the width.
const mid = (n - 1) / 2, hole = n * 0.135;
const inHole = (x, y) => Math.hypot(x - mid, y - mid) < hole;
let d = '';
const r = 0.42; // corner softness of a lone module
for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
  if (!on(x, y) || inFinder(x, y) || inHole(x, y)) continue;
  const up = on(x, y - 1) && !inHole(x, y - 1), dn = on(x, y + 1) && !inHole(x, y + 1), lf = on(x - 1, y) && !inHole(x - 1, y), rt = on(x + 1, y) && !inHole(x + 1, y);
  // Round only the corners that stick out, so runs of modules join into smooth shapes.
  const tl = !up && !lf ? r : 0, tr = !up && !rt ? r : 0, br = !dn && !rt ? r : 0, bl = !dn && !lf ? r : 0;
  d += `M${x + tl} ${y}H${x + 1 - tr}${tr ? `a${tr} ${tr} 0 0 1 ${tr} ${tr}` : ''}V${y + 1 - br}${br ? `a${br} ${br} 0 0 1 -${br} ${br}` : ''}H${x + bl}${bl ? `a${bl} ${bl} 0 0 1 -${bl} -${bl}` : ''}V${y + tl}${tl ? `a${tl} ${tl} 0 0 1 ${tl} -${tl}` : ''}Z`;
}
const finder = (x, y) => `<rect x="${x + 0.5}" y="${y + 0.5}" width="6" height="6" rx="1.9" fill="none" stroke="${INK}" stroke-width="1"/><rect x="${x + 2}" y="${y + 2}" width="3" height="3" rx="0.95" fill="${INK}"/>`;
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n} ${n}"><path fill="${INK}" d="${d}"/>${finder(0, 0)}${finder(n - 7, 0)}${finder(0, n - 7)}</svg>`;
fs.writeFileSync(new URL('./src/static/qr-app.svg', import.meta.url), svg);
console.log(`qr-app.svg: ${n} modules, ${svg.length} bytes`);
