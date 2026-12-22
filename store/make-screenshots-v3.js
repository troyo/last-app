// App Store screenshots v3 (1.0.5): the onboarding cabin film as the backdrop,
// going from night to morning as you swipe. Raws: store/raw-v3/<mode>/<name>.png
// (iPhone 17 Pro Max sim, 1320x2868, 9:41). Run: node store/make-screenshots-v3.js [names...]
// Env: RAW=dir (defaults to raw-v3/light), OUT=dir, FRAMES=dir of film frames s0..s9.png
const { chromium } = require('playwright');
const fs = require('fs');
const { execFileSync } = require('child_process');
const RAW = process.env.RAW || `${__dirname}/raw-v3/light`;
const FR = process.env.FRAMES || '/tmp/film-frames';
const b64 = (p) => fs.readFileSync(p).toString('base64');
const font = (f) => `data:font/otf;base64,${b64(`${__dirname}/fonts/${f}`)}`;
const png = (p) => `data:image/png;base64,${b64(p)}`;
// The guide count is never typed by hand: the website build computes it (library + built-in
// cards) and saves it here. Run `node site/build.mjs` first if guides were added.
const GUIDES = JSON.parse(fs.readFileSync(process.env.COUNT || `${__dirname}/../site/src/library-count.json`)).large.toLocaleString('en-US');

// Pull 10 frames from the opening film, night (0) to full morning (9).
if (!fs.existsSync(`${FR}/s9.png`)) {
  fs.mkdirSync(FR, { recursive: true });
  for (let i = 0; i < 10; i++) {
    execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-ss', String(0.2 + i * 0.75), '-i',
      `${__dirname}/../assets/video/opening-loop.mp4`, '-frames:v', '1', `${FR}/s${i}.png`]);
  }
}

// [raw, headline]. Strongest first: people decide on the first three.
const S = (process.env.SLIDES ? JSON.parse(process.env.SLIDES) : [
  ['home', 'Survive anything.<br>No signal needed.'],
  ['map', 'Offline maps<br>of your town'],
  ['arrow', 'Offline compass<br>guides you back'],
  ['walk', 'Walk to safety,<br>street by street'],
  ['bleeding', 'First aid,<br>step by step'],
  ['ask', 'Ask a question,<br>get clear steps'],
  ['guides', `${GUIDES} survival<br>how-to guides`],
  ['emergency', 'Help for every<br>emergency'],
  ['power-out', 'Power goes out?<br>Know what to do.'],
  ['prep', 'See how long<br>you can last'],
]);

const page = ([shot, h], i, W, H) => {
  const k = W / 1320;
  const pw = Math.round(W * 0.82), bez = Math.round(16 * k), sw = pw - bez * 2;
  const top = Math.round(H * 0.272);
  // Scene: film frame 1080x1920, hilltop under the cabin at y=1285. Sit the cabin on the phone.
  const sc = 1.32 * k, fw = 1080 * sc, fh = 1920 * sc, fx = (W - fw) / 2, fy = top + 26 * k - 1285 * sc;
  const dark = i < 6; // night/dawn frames get white type, bright morning gets deep green
  const ink = dark ? '#FFFFFF' : '#0E3B2C';
  const shadow = dark ? `0 ${4 * k}px ${30 * k}px rgba(0,0,20,.45)` : 'none';
  return `<html><head><style>
@font-face{font-family:I;font-weight:800;src:url(${font('InterDisplay-ExtraBold.otf')})}
*{margin:0;box-sizing:border-box}
body{width:${W}px;height:${H}px;overflow:hidden;background:#1A5A3C;font-family:I;text-align:center;position:relative}
.bg{position:absolute;left:${fx}px;top:${fy}px;width:${fw}px;height:${fh}px}
.fade{position:absolute;left:0;right:0;top:${fy + fh - 300 * k}px;bottom:0;background:linear-gradient(180deg,rgba(26,90,60,0),#1A5A3C ${300 * k}px)}
h1{position:relative;font-weight:800;font-size:${Math.round(118 * k)}px;line-height:1.06;letter-spacing:-${2.8 * k}px;color:${ink};padding-top:${Math.round(H * 0.05)}px;text-shadow:${shadow}}
.ph{position:absolute;left:${(W - pw) / 2}px;top:${top}px;width:${pw}px;border-radius:${Math.round(164 * k)}px;padding:${bez}px;
 background:linear-gradient(145deg,#3A3F3D,#0E1110 40%,#2B302E);box-shadow:0 ${40 * k}px ${120 * k}px rgba(0,20,10,.55),0 0 0 ${2 * k}px rgba(255,255,255,.18) inset}
.sc{border-radius:${Math.round(149 * k)}px;overflow:hidden;background:#F4F7F6}
.sc img{display:block;width:${sw}px}
</style></head><body><img class="bg" src="${png(`${FR}/s${Math.min(i, 9)}.png`)}"><div class="fade"></div><h1>${h}</h1>
<div class="ph"><div class="sc"><img src="${png(`${RAW}/${shot}.png`)}"></div></div></body></html>`;
};

(async () => {
  const b = await chromium.launch();
  const only = process.argv.slice(2);
  for (const [name, W, H] of [['iphone-6.9', 1320, 2868], ['iphone-6.5', 1284, 2778], ['iphone-6.3', 1206, 2622]]) {
    const dir = `${process.env.OUT || `${__dirname}/screenshots`}/${name}`;
    fs.mkdirSync(dir, { recursive: true });
    const p = await b.newPage({ viewport: { width: W, height: H } });
    for (let i = 0; i < S.length; i++) {
      if (only.length && !only.includes(S[i][0])) continue;
      if (!fs.existsSync(`${RAW}/${S[i][0]}.png`)) { console.log('missing raw', S[i][0]); continue; }
      await p.setContent(page(S[i], i, W, H));
      await p.waitForTimeout(300);
      await p.screenshot({ path: `${dir}/${String(i + 1).padStart(2, '0')}-${S[i][0]}.png` });
    }
    await p.close();
  }
  await b.close();
})();
