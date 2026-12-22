// Makes the opening film's clips for the app: node tools/film/export.js [clip ...]
// Needs Playwright and ffmpeg. The film itself is drawn by film.js, frame by frame.
//
// One clip per welcome page. Each starts where the page before it was resting, plays the
// move, and ends with 8 seconds that loop (from `rest` to the end; see src/lib/film.ts).
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

const FPS = 30;
const LOOP = 8; // seconds
const JOIN = 1; // the last second melts into the start of the loop
// Wide enough that an open or closed folding phone and an iPhone SE lose nothing important.
const [W, H] = [1384, 1920];
const CLIPS = [
  { name: 'lights-out', page: 0, rest: 7 },
  { name: 'campfire', page: 1, rest: 5 },
  { name: 'stars', page: 2, rest: 5 },
  // Long enough for the birds to cross and leave before the loop begins.
  { name: 'sunrise', page: 3, rest: 16 },
];
const OUT = path.join(__dirname, '../../assets/video');
const font = (f) =>
  fs.readFileSync(path.join(__dirname, '../../store/fonts', f)).toString('base64');

async function clip(browser, { name, page: at, rest }) {
  const page = await browser.newPage({ viewport: { width: 400, height: 400 } });
  await page.setContent(`<style>
    @font-face{font-family:LA;font-weight:800;src:url(data:font/otf;base64,${font('InterDisplay-ExtraBold.otf')})}
    @font-face{font-family:LA;font-weight:600;src:url(data:font/otf;base64,${font('InterDisplay-SemiBold.otf')})}
    </style><canvas id="c" width="${W}" height="${H}"></canvas>
    <script>${fs.readFileSync(path.join(__dirname, 'film.js'), 'utf8')};
    window.film = { Film, app: () => (APP = true) };</script>`);
  await page.evaluate(
    async ([at, H]) => {
      await Promise.all(['800 20px LA', '600 20px LA'].map((f) => document.fonts.load(f)));
      const f = (window.f = new film.Film(document.getElementById('c')));
      film.app();
      f.build(H / 844);
      f.start(0);
      // Walk to the page before, let it settle, then set off at t = 100.
      for (let p = 1; p <= at; p++) f.to(p, p === at ? 100 : 100 - 20 * (at - p));
      const twin = document.createElement('canvas');
      twin.width = f.cv.width;
      twin.height = f.cv.height;
      window.shoot = (t, back, k, quality) => {
        f.draw(t);
        if (k > 0) {
          twin.getContext('2d').drawImage(f.cv, 0, 0);
          f.draw(back);
          const g = f.g;
          g.setTransform(1, 0, 0, 1, 0, 0);
          g.globalAlpha = 1 - k;
          g.drawImage(twin, 0, 0);
          g.globalAlpha = 1;
        }
        return f.cv.toDataURL('image/jpeg', quality);
      };
    },
    [at, H]
  );
  const zero = at === 0 ? 0 : 100;
  const frame = async (s, quality = 0.95) => {
    const k = Math.max(0, (s - (rest + LOOP - JOIN)) / JOIN);
    const d = await page.evaluate(
      ([t, b, k, q]) => shoot(t, b, k, q),
      [zero + s, zero + s - LOOP, k, quality]
    );
    return Buffer.from(d.split(',')[1], 'base64');
  };
  fs.mkdirSync(OUT, { recursive: true });
  const ff = spawn(
    'ffmpeg',
    [
      '-y',
      '-loglevel',
      'error',
      '-f',
      'image2pipe',
      '-framerate',
      `${FPS}`,
      '-c:v',
      'mjpeg',
      '-i',
      '-',
      '-an',
      '-vf',
      'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p',
      '-c:v',
      'libx264',
      '-preset',
      'slow',
      '-crf',
      '28',
      '-aq-mode',
      '3',
      '-profile:v',
      'high',
      '-colorspace',
      'bt709',
      '-color_primaries',
      'bt709',
      '-color_trc',
      'bt709',
      '-force_key_frames',
      `0,${rest}`,
      '-movflags',
      '+faststart',
      path.join(OUT, `${name}.mp4`),
    ],
    { stdio: ['pipe', 'inherit', 'inherit'] }
  );
  const done = new Promise((ok, no) =>
    ff.on('close', (c) => (c ? no(new Error(`ffmpeg ${c}`)) : ok()))
  );
  for (let i = 0; i <= (rest + LOOP) * FPS; i++) {
    if (!ff.stdin.write(await frame(i / FPS))) await new Promise((r) => ff.stdin.once('drain', r));
  }
  ff.stdin.end();
  await done;
  // The first setup screens show this still for the instant before their clip is ready.
  if (name === 'sunrise') fs.writeFileSync(path.join(OUT, 'sunrise.jpg'), await frame(rest, 0.75));
  console.log(name, 'done');
}

(async () => {
  const want = process.argv.slice(2);
  const browser = await chromium.launch();
  for (const c of CLIPS) if (!want.length || want.includes(c.name)) await clip(browser, c);
  await browser.close();
})();
