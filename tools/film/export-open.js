// Makes the pictures for the app-open animation, "First light": node tools/film/export-open.js
// The same place as the opening film. src/components/LaunchAnimation.tsx fades and moves these.
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const [W, H] = [1152, 1600];
const OUT = path.join(__dirname, '../../assets/open');
const font = fs
  .readFileSync(path.join(__dirname, '../../store/fonts/InterDisplay-ExtraBold.otf'))
  .toString('base64');

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.setContent(`<style>@font-face{font-family:LA;font-weight:800;src:url(data:font/otf;base64,${font})}</style>
    <canvas id="c" width="${W}" height="${H}"></canvas>
    <script>${fs.readFileSync(path.join(__dirname, 'film.js'), 'utf8')}; APP = true;</script>`);
  const shots = await page.evaluate(async (H) => {
    await document.fonts.load('800 40px LA');
    const f = new Film(document.getElementById('c'));
    f.build(H / 844);
    const place = { ...PAGES[3], hy: 392, ty: 512, ly: 14, mist: 0.3 };
    const at = (o, s0 = 99) => {
      PAGES[0] = { ...place, sun: 0, tod: 1, star: 1, milky: 0.6, fire: 1, ...o };
      f.start(0);
      f.t0 = 40 - s0; // seconds since the film began, which decides how dark the town is
      f.at = -99;
      f.draw(40);
      return f.cv.toDataURL('image/png');
    };
    const day = { tod: 2, sun: 1, star: 0, milky: 0, fire: 0.72, mist: 1 };
    f.noFlame = f.noSun = true; // the app moves these itself
    const out = {
      night: at({}),
      dawn: at({ tod: 1.45, sun: 0.12, star: 0.25, milky: 0.1, fire: 0.85, mist: 0.6 }),
      dusk: at({ fire: 0, star: 0, milky: 0 }, 1.7),
      lit: at({ fire: 0.8 }, 3.5),
      day: at(day),
    };
    const piece = (x, y, w, h, paint) => {
      const c = document.createElement('canvas');
      const k = H / 844;
      c.width = w * k;
      c.height = h * k;
      const g = c.getContext('2d');
      g.scale(k, k);
      g.translate(-x, -y);
      paint(g);
      return c.toDataURL('image/png');
    };
    // Just the hills and town in front of the sun, cut from the day picture, so the sun can
    // come up from behind them. (Numbers here are repeated in LaunchAnimation.tsx.)
    out.ridge = piece(-60, 240, 120, 180, (g) => {
      const far = (k, layer) => {
        const s = 1 + (place.hs * 1.02 - 1) * (0.45 + k * 0.55);
        g.save();
        g.translate(Math.sin(40 * BEAT) * 0.9 * k, place.hy);
        g.scale(s, s);
        g.translate(0, -402);
        put(g, layer);
        g.restore();
      };
      far(0.15, f.L.far[2]);
      far(0.25, f.L.mid[2]);
      far(0.4, f.L.near[2]);
      far(0.5, f.L.town[2]);
      far(0.5, f.L.lake[2]);
      g.globalCompositeOperation = 'source-in';
      const w = (f.cv.width / H) * 844;
      g.drawImage(f.cv, -w / 2, 0, w, 844);
    });
    // The campfire's flame, sitting on the logs at the bottom middle of its picture.
    out.flame = piece(-30, 500, 60, 80, (g) => {
      g.translate(0, 560 + place.ly);
      g.scale(place.ls, place.ls);
      g.translate(0, -560);
      fire(g, 40, 1, 'flame');
    });
    // The name, on nothing, at 3x. The phone's own launch screen shows the very same picture,
    // so it sits above the middle of an otherwise empty square.
    const c = document.createElement('canvas');
    c.width = 600 * 3;
    c.height = 600 * 3;
    const g = c.getContext('2d');
    g.scale(3, 3);
    g.font = '800 44px LA';
    g.letterSpacing = '-0.8px';
    g.textAlign = 'center';
    g.fillStyle = '#fff';
    g.fillText('Last App', 300, 42);
    out.name = c.toDataURL('image/png');
    return out;
  }, H);
  await browser.close();
  fs.mkdirSync(OUT, { recursive: true });
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'open-'));
  for (const [name, url] of Object.entries(shots)) {
    const png = path.join(tmp, `${name}.png`);
    fs.writeFileSync(png, Buffer.from(url.split(',')[1], 'base64'));
    if (['name', 'ridge', 'flame'].includes(name))
      fs.copyFileSync(png, path.join(OUT, `${name}.png`));
    else execFileSync('convert', [png, '-quality', '84', path.join(OUT, `${name}.jpg`)]);
  }
  fs.rmSync(tmp, { recursive: true });
})();
