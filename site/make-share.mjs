// Draws the share images (site/src/share/<page>.jpg, 1200 x 630) for the pages in src/leads.mjs:
// the page's own picture on the right, its name on the left. Run: node make-share.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { LEADS } from './src/leads.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const { chromium } = createRequire(import.meta.url)('playwright');
const sharp = (await import('sharp')).default;
const b64 = (f) => fs.readFileSync(path.join(here, f)).toString('base64');

const css = `@font-face { font-family: Inter; font-weight: 600; src: url(data:font/woff2;base64,${b64('src/fonts/InterDisplay-SemiBold.woff2')}); }
html, body { margin: 0; }
.stage { position: relative; width: 1200px; height: 630px; overflow: hidden; background: #0e1b2b; color: #fff; font-family: Inter; font-weight: 600; }
.pic { position: absolute; right: 48px; top: 87px; width: 630px; height: 455px; border-radius: 24px; }
.copy { position: absolute; left: 60px; top: 0; width: 430px; height: 630px; display: flex; flex-direction: column; justify-content: center; }
.mark { position: absolute; top: 52px; display: flex; align-items: center; gap: 14px; font-size: 30px; }
.mark img { width: 56px; height: 56px; border-radius: 13px; }
h1 { margin: 40px 0 0; font-weight: 600; font-size: 56px; line-height: 1.06; letter-spacing: -0.03em; }
.site { position: absolute; bottom: 54px; font-size: 26px; color: #ffb36b; }`;

fs.mkdirSync(path.join(here, 'src/share'), { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 2 });
for (const [url, { pic, share }] of Object.entries(LEADS)) {
  await page.setContent(`<!doctype html><meta charset="utf-8"><style>${css}</style><div class="stage"><img class="pic" src="data:image/webp;base64,${b64(`src/lead/${pic}`)}"><div class="copy"><div class="mark"><img src="data:image/png;base64,${b64('../assets/icon.png')}">Last App</div><h1>${share}</h1><div class="site">trylastapp.com</div></div></div>`);
  await page.evaluate(() => Promise.all([document.fonts.ready, ...[...document.images].map((i) => i.decode())]));
  const png = await page.screenshot({ type: 'png' });
  const file = `src/share/${url.split('/').filter(Boolean).pop()}.jpg`;
  await sharp(png).resize(1200, 630).jpeg({ quality: 86, mozjpeg: true }).toFile(path.join(here, file));
  console.log(`Wrote ${file}`);
}
await browser.close();
