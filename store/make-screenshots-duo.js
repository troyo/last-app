// App Store screenshots for iPhone Duo (the "Made for iPhone Duo" badge).
// Apple's sizes: inner display 2853x2007 (held open, landscape), outer display 1398x2034.
// Same look as the v3 iPhone set: the opening film behind, night to morning as you swipe.
// Raws: store/raw-duo/open/<name>.png (2853x2007) and store/raw-duo/closed/<name>.png
// (1398x2034): the app at the Duo's real sizes. Run: node store/make-screenshots-duo.js
const { chromium } = require('playwright');
const fs = require('fs');
const { execFileSync } = require('child_process');
const RAW = process.env.RAW || `${__dirname}/raw-duo`;
const FR = process.env.FRAMES || '/tmp/film-frames';
const b64 = (p) => fs.readFileSync(p).toString('base64');
const font = (f) => `data:font/otf;base64,${b64(`${__dirname}/fonts/${f}`)}`;
const png = (p) => `data:image/png;base64,${b64(p)}`;

if (!fs.existsSync(`${FR}/s9.png`)) {
  fs.mkdirSync(FR, { recursive: true });
  for (let i = 0; i < 10; i++) {
    execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-ss', String(0.2 + i * 0.75), '-i',
      `${__dirname}/../assets/video/opening-loop.mp4`, '-frames:v', '1', `${FR}/s${i}.png`]);
  }
}

// The guide count is never typed by hand: the website build computes it (library + built-in
// cards) and saves it here. Run `node site/build.mjs` first if guides were added.
const GUIDES = JSON.parse(
  fs.readFileSync(process.env.COUNT || `${__dirname}/../site/src/library-count.json`),
).large.toLocaleString('en-US');

// [raw, headline when open (one line), headline when closed (two lines), other raw when closed].
// The raws are the real app on the iPhone Duo simulator (Miami setup, whole library saved, an
// offline Miami map), status bar at 9:41. Maps and the guide library come right after Home.
const S = [
  ['home', 'Opens like a survival guide', 'Survive anything.<br>No signal needed.'],
  ['map', 'Offline maps of your town', 'Offline maps<br>of your town'],
  ['arrow', 'Follow the arrow, no signal needed', 'Follow the arrow.<br>No signal needed.'],
  ['walk', 'Walk to safety, street by street', 'Walk to safety,<br>street by street'],
  ['bleeding', 'First aid, step by step', 'First aid,<br>step by step'],
  ['ask', 'Ask a question, get clear steps', 'Ask a question,<br>get clear steps'],
  ['guides', `${GUIDES} survival how-to guides`, `${GUIDES} survival<br>how-to guides`],
  ['emergency', 'Help for every emergency', 'Help for every<br>emergency'],
  ['power-out', 'Power goes out? Know what to do.', 'Power goes out?<br>Know what to do.'],
  ['prep', 'See how long you can last', 'See how long<br>you can last'],
];
// Film frames to use, night first, full morning last.
const FRAME = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
// Closed, the headline sits lower, so the sun stays down for as long as the type is white.
const FRAME_CLOSED = [0, 1, 1, 2, 3, 5, 6, 7, 8, 9];

const base = (W, H) => `@font-face{font-family:I;font-weight:800;src:url(${font('InterDisplay-ExtraBold.otf')})}
*{margin:0;box-sizing:border-box}
body{width:${W}px;height:${H}px;overflow:hidden;background:#1A5A3C;font-family:I;text-align:center;position:relative}`;

// Held open: a wide page. The film fills the back, softened, and the open phone sits on it.
const open = ([shot, h], i) => {
  const W = 2853, H = 2007;
  const dark = i < 6;
  const sw = 2120, sh = Math.round((sw * 2007) / 2853), bez = 24, top = 404;
  return `<html><head><style>${base(W, H)}
.bg{position:absolute;inset:-60px;width:${W + 120}px;height:${H + 120}px;object-fit:cover;object-position:50% 58%;filter:blur(14px)}
.tint{position:absolute;inset:0;background:linear-gradient(180deg,rgba(10,40,30,${dark ? 0.2 : 0}),rgba(14,59,44,.55))}
h1{position:relative;font-weight:800;font-size:138px;line-height:1.05;letter-spacing:-3.4px;color:${dark ? '#FFFFFF' : '#0E3B2C'};
 padding-top:138px;text-shadow:${dark ? '0 4px 30px rgba(0,0,20,.45)' : 'none'}}
.ph{position:absolute;left:${(W - sw) / 2 - bez}px;top:${top}px;padding:${bez}px;border-radius:92px;
 background:linear-gradient(145deg,#3A3F3D,#0E1110 40%,#2B302E);box-shadow:0 40px 120px rgba(0,20,10,.55),0 0 0 2px rgba(255,255,255,.18) inset}
.sc{border-radius:70px;overflow:hidden;background:#F4F7F6}
.sc img{display:block;width:${sw}px;height:${sh}px}
</style></head><body><img class="bg" src="${png(`${FR}/s${FRAME[i]}.png`)}"><div class="tint"></div><h1>${h}</h1>
<div class="ph"><div class="sc"><img src="${png(`${RAW}/open/${shot}.png`)}"></div></div></body></html>`;
};

// Closed: an upright phone, laid out like the iPhone set.
const closed = ([first, , h, other], i) => {
  const shot = other || first;
  const W = 1398, H = 2034, k = W / 1320;
  const pw = Math.round(W * 0.8), bez = Math.round(16 * k), sw = pw - bez * 2;
  const top = Math.round(H * 0.3);
  const sc = 1.42 * k, fw = 1080 * sc, fh = 1920 * sc, fx = (W - fw) / 2, fy = top + 26 * k - 1285 * sc;
  const dark = i < 5;
  return `<html><head><style>${base(W, H)}
.bg{position:absolute;left:${fx}px;top:${fy}px;width:${fw}px;height:${fh}px}
.fade{position:absolute;left:0;right:0;top:${fy + fh - 300 * k}px;bottom:0;background:linear-gradient(180deg,rgba(26,90,60,0),#1A5A3C ${300 * k}px)}
h1{position:relative;font-weight:800;font-size:${Math.round(118 * k)}px;line-height:1.06;letter-spacing:-${2.8 * k}px;color:${dark ? '#FFFFFF' : '#0E3B2C'};
 padding-top:${Math.round(H * 0.055)}px;text-shadow:${dark ? `0 ${4 * k}px ${30 * k}px rgba(0,0,20,.45)` : 'none'}}
.ph{position:absolute;left:${(W - pw) / 2}px;top:${top}px;width:${pw}px;border-radius:${Math.round(120 * k)}px;padding:${bez}px;
 background:linear-gradient(145deg,#3A3F3D,#0E1110 40%,#2B302E);box-shadow:0 ${40 * k}px ${120 * k}px rgba(0,20,10,.55),0 0 0 ${2 * k}px rgba(255,255,255,.18) inset}
.sc{border-radius:${Math.round(105 * k)}px;overflow:hidden;background:#F4F7F6}
.sc img{display:block;width:${sw}px}
</style></head><body><img class="bg" src="${png(`${FR}/s${FRAME_CLOSED[i]}.png`)}"><div class="fade"></div><h1>${h}</h1>
<div class="ph"><div class="sc"><img src="${png(`${RAW}/closed/${shot}.png`)}"></div></div></body></html>`;
};

(async () => {
  const b = await chromium.launch();
  for (const [name, W, H, make] of [['duo-open', 2853, 2007, open], ['duo-closed', 1398, 2034, closed]]) {
    const dir = `${process.env.OUT || `${__dirname}/screenshots`}/${name}`;
    fs.mkdirSync(dir, { recursive: true });
    const p = await b.newPage({ viewport: { width: W, height: H } });
    for (let i = 0; i < S.length; i++) {
      await p.setContent(make(S[i], i));
      await p.waitForTimeout(400);
      // JPEG-free PNG with no alpha, as App Store Connect asks.
      await p.screenshot({ path: `${dir}/${String(i + 1).padStart(2, '0')}-${S[i][0]}.png`, omitBackground: false });
    }
    await p.close();
  }
  await b.close();
})();
