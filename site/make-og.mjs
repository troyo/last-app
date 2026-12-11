// Draws the share image (site/src/og.jpg, 1200 x 630) in the look of the app's opening screen:
// the cabin at first light, stars fading, white type. Needs a built site: npm run build && node make-og.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { sceneHTML, skyHTML } from './src/scene.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const { chromium } = createRequire(import.meta.url)('playwright');
const b64 = (f) => fs.readFileSync(path.join(here, f)).toString('base64');
const css = fs.readFileSync(path.join(here, 'src/styles.css'), 'utf8').replace(/url\(['"]?\/fonts\/(InterDisplay-(?:ExtraBold|SemiBold))\.woff2['"]?\)/g, (_, n) => `url(data:font/woff2;base64,${b64(`src/fonts/${n}.woff2`)})`);

// Fixed star field so the picture is the same every run.
let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const stars = Array.from({ length: 90 }, () => {
  const x = rnd() * 1200, y = rnd() * 400, big = rnd() < 0.16, r = big ? 6 + rnd() * 6 : 1.2 + rnd() * 1.8, o = (0.5 + rnd() * 0.5) * (1 - y / 560);
  return big
    ? `<path transform="translate(${x.toFixed(0)} ${y.toFixed(0)})" opacity="${o.toFixed(2)}" d="M0 ${-r}Q0 0 ${r} 0Q0 0 0 ${r}Q0 0 ${-r} 0Q0 0 0 ${-r}Z"/>`
    : `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${r.toFixed(1)}" opacity="${o.toFixed(2)}"/>`;
}).join('');

const html = `<!doctype html><html><head><meta charset="utf-8"><style>${css}
html, body { margin: 0; width: 1200px; height: 630px; overflow: hidden; background: #0f2a4a; }
.stage { position: relative; width: 1200px; height: 630px; overflow: hidden; --sw: 1900px; --cx: 73%; isolation: isolate; }
.stage * { transition: none !important; animation: none !important; }
.stage [class^='sky-'], .stage .stars, .stage .moon, .stage .clouds { display: none; }
.ogsky { position: absolute; inset: 0; z-index: -4; background: linear-gradient(180deg, #5f8fb8 0%, #86a6c4 30%, #b3aebd 56%, #e2b6a4 76%, #f3c39a 100%); }
.ogstars { position: absolute; inset: 0; z-index: -3; fill: #fff; }
.warm { position: absolute; z-index: -3; left: 73%; bottom: 60px; width: 1100px; height: 760px; transform: translateX(-50%); background: radial-gradient(closest-side, rgba(255, 221, 140, 0.55), rgba(255, 200, 130, 0.22) 55%, transparent); }
.stage .sun { transform: translateY(30%); opacity: 1; background: #ffe05a; }
.stage .land { filter: brightness(0.8) saturate(0.98); }
.stage .glow { opacity: 0.9; }
.shade { position: absolute; inset: 0; z-index: -1; background: linear-gradient(90deg, rgba(14, 38, 64, 0.5) 0%, rgba(14, 38, 64, 0.26) 38%, transparent 62%), linear-gradient(0deg, rgba(6, 30, 22, 0.5), transparent 30%); }
.smoke2 { position: absolute; z-index: -1; left: 790px; bottom: 386px; width: 56px; height: 140px; overflow: visible; }
.copy { position: absolute; left: 72px; top: 58px; width: 640px; color: #fff; }
.mark { display: flex; align-items: center; gap: 16px; font-family: var(--display); font-weight: 800; font-size: 34px; letter-spacing: -0.02em; }
.mark img { width: 68px; height: 68px; border-radius: 16px; box-shadow: 0 8px 24px rgba(6, 30, 22, 0.35); }
.copy h1 { margin: 58px 0 0; font-family: var(--display); font-weight: 800; font-size: 96px; line-height: 0.98; letter-spacing: -0.035em; color: #fff; text-shadow: 0 4px 30px rgba(10, 30, 50, 0.35); }
.copy p { margin: 22px 0 0; font-size: 29px; line-height: 1.3; font-weight: 600; color: #fff; max-width: 560px; text-shadow: 0 2px 16px rgba(10, 30, 50, 0.4); }
.pill { position: absolute; left: 72px; bottom: 50px; display: inline-flex; align-items: center; gap: 12px; padding: 12px 22px; border-radius: 99px; background: #fff; color: #0c3524; font-weight: 700; font-size: 23px; box-shadow: 0 10px 30px rgba(6, 30, 22, 0.3); }
.pill svg { width: 26px; height: 26px; fill: #0c3524; }
</style></head><body>
<div class="stage" data-phase="dawn">
  <div class="ogsky"></div>
  <svg class="ogstars" viewBox="0 0 1200 630">${stars}</svg>
  <div class="warm"></div>
  ${skyHTML()}${sceneHTML()}
  <svg class="smoke2" viewBox="0 0 60 150"><path d="M24 150c-14-22 16-30 6-52s-20-26-4-48 4-30 2-50" fill="none" stroke="#fff" stroke-opacity="0.55" stroke-width="7" stroke-linecap="round"/></svg>
  <div class="shade"></div>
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
