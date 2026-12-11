// Draws the share image (site/src/og.jpg, 1200 x 630) in the look of the app's opening screen:
// the cabin at first light, stars fading, white type. Needs a built site: npm run build && node make-og.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const here = path.dirname(fileURLToPath(import.meta.url));
const { chromium } = createRequire(import.meta.url)('playwright');
const b64 = (f) => fs.readFileSync(path.join(here, f)).toString('base64');
const css = fs.readFileSync(path.join(here, 'src/styles.css'), 'utf8').replace(/url\(['"]?\/fonts\/(InterDisplay-(?:ExtraBold|SemiBold))\.woff2['"]?\)/g, (_, n) => `url(data:font/woff2;base64,${b64(`src/fonts/${n}.woff2`)})`);

const html = `<!doctype html><html><head><meta charset="utf-8"><style>${css}
html, body { margin: 0; width: 1200px; height: 630px; overflow: hidden; background: #0c1a2a; }
.stage { position: relative; width: 1200px; height: 630px; overflow: hidden; isolation: isolate; }
.bg { position: absolute; inset: 0; z-index: -2; background: url(data:image/webp;base64,${b64('src/hero/dawn.webp')}) 80% 58% / 118% auto no-repeat; }
.shade { position: absolute; inset: 0; z-index: -1; background: linear-gradient(90deg, rgba(8, 18, 34, 0.86) 0%, rgba(8, 18, 34, 0.6) 40%, rgba(8, 18, 34, 0) 68%), linear-gradient(0deg, rgba(8, 18, 34, 0.55), transparent 32%); }
.copy { position: absolute; left: 72px; top: 58px; width: 640px; color: #fff; }
.mark { display: flex; align-items: center; gap: 16px; font-family: var(--display); font-weight: 800; font-size: 34px; letter-spacing: -0.02em; }
.mark img { width: 68px; height: 68px; border-radius: 16px; box-shadow: 0 8px 24px rgba(6, 30, 22, 0.35); }
.copy h1 { margin: 58px 0 0; font-family: var(--display); font-weight: 800; font-size: 96px; line-height: 0.98; letter-spacing: -0.035em; color: #fff; text-shadow: 0 4px 30px rgba(10, 30, 50, 0.35); }
.copy p { margin: 22px 0 0; font-size: 29px; line-height: 1.3; font-weight: 600; color: #fff; max-width: 560px; text-shadow: 0 2px 16px rgba(10, 30, 50, 0.4); }
.pill { position: absolute; left: 72px; bottom: 50px; display: inline-flex; align-items: center; gap: 12px; padding: 12px 22px; border-radius: 99px; background: #fff; color: #0c3524; font-weight: 700; font-size: 23px; box-shadow: 0 10px 30px rgba(6, 30, 22, 0.3); }
.pill svg { width: 26px; height: 26px; fill: #0c3524; }
</style></head><body>
<div class="stage">
  <div class="bg"></div><div class="shade"></div>
  <div class="copy">
    <div class="mark"><img src="data:image/png;base64,${b64('../assets/icon.png')}" alt="">Last App</div>
    <h1>Ready for<br>anything</h1>
    <p>The offline survival guide for when the power and the phones are down.</p>
  </div>
  <div class="pill">Get it for iPhone</div>
</div></body></html>`;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 2 });
await page.setContent(html);
await page.evaluate(() => document.fonts.ready);
await page.waitForTimeout(300);
const png = await page.screenshot({ type: 'png' });
await browser.close();
const sharp = (await import('sharp')).default;
await sharp(png).resize(1200, 630).jpeg({ quality: 90, mozjpeg: true }).toFile(path.join(here, 'src/og.jpg'));
fs.writeFileSync(path.join(here, '.cache/og@2x.png'), png);
console.log('Wrote src/og.jpg');
