// Makes the picture on the campfire paywall: node tools/film/export-paywall.js
// The family by the fire from the opening film, sharp enough to fill the screen, without the
// cabin (it would be cut in half at the edge). src/components/PaywallCamp.tsx places it.
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const [W, H] = [2768, 3840]; // twice the size of the film
const CROP = [1800, 1640, 406, 1290]; // width, height, left, top
const OUT = path.join(__dirname, '../../assets/illustrations/paywall-camp.jpg');
const font = (f) =>
  fs.readFileSync(path.join(__dirname, '../../store/fonts', f)).toString('base64');

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.setContent(`<style>
    @font-face{font-family:LA;font-weight:800;src:url(data:font/otf;base64,${font('InterDisplay-ExtraBold.otf')})}
    @font-face{font-family:LA;font-weight:600;src:url(data:font/otf;base64,${font('InterDisplay-SemiBold.otf')})}
    </style><canvas id="c" width="${W}" height="${H}"></canvas>
    <script>${fs.readFileSync(path.join(__dirname, 'film.js'), 'utf8')}; APP = true;</script>`);
  const shot = await page.evaluate(async (H) => {
    await Promise.all(['800 20px LA', '600 20px LA'].map((f) => document.fonts.load(f)));
    const f = new Film(document.getElementById('c'));
    f.build(H / 844);
    f.smoke = () => {};
    const two = f.two.bind(f);
    f.two = (g, layer, ...rest) => layer !== f.L.cabin && two(g, layer, ...rest);
    // Its lit windows are drawn as glows of their own.
    const glowing = glow;
    window.glow = (g, x, y, ...rest) => [101, 144, 122].includes(x) || glowing(g, x, y, ...rest);
    f.start(0);
    f.to(1, 100);
    f.draw(109);
    return f.cv.toDataURL('image/png');
  }, H);
  await browser.close();
  const png = path.join(os.tmpdir(), 'paywall-camp.png');
  fs.writeFileSync(png, Buffer.from(shot.split(',')[1], 'base64'));
  const [w, h, x, y] = CROP;
  execFileSync('ffmpeg', [
    ...['-y', '-loglevel', 'error', '-i', png, '-vf', `crop=${w}:${h}:${x}:${y}`],
    ...['-q:v', '4', OUT],
  ]);
  console.log('paywall-camp', Math.round(fs.statSync(OUT).size / 1024), 'KB');
})();
