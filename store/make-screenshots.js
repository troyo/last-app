// Older v2 builder (Night background). The current set comes from make-screenshots-v3.js.
// Builds the App Store screenshots from raw simulator captures in store/raw-v2
// (iPhone 17 Pro Max, 1320x2868, status bar set to 9:41). Run: node store/make-screenshots.js
// One bold headline per slide (no small print), Inter Display as the SF stand-in.
const { chromium } = require('playwright');
const fs = require('fs');
const RAW = process.env.RAW || `${__dirname}/raw-v2`;
const b64 = (p) => fs.readFileSync(p).toString('base64');
const font = (f) => `data:font/otf;base64,${b64(`${__dirname}/fonts/${f}`)}`;
const img = (n) => `data:image/png;base64,${b64(`${RAW}/${n}.png`)}`;

// Backgrounds, one per style. STYLE=night (default, Troy's pick) or another key below.
const STYLES = {
  forest: {
    bg: 'radial-gradient(90% 50% at 50% 0%, #1C7A5A 0%, #0F4D39 55%, #0A3528 100%)',
    head: '#FFFFFF',
    frame: 'rgba(0,0,0,.35)',
  },
  cream: {
    bg: 'radial-gradient(90% 50% at 50% 0%, #FFFBF1 0%, #F6EEDC 60%, #EFE3C8 100%)',
    head: '#0F4D39',
    frame: 'rgba(60,40,10,.22)',
  },
};
Object.assign(STYLES, {
  white: { bg: 'linear-gradient(180deg, #FFFFFF 0%, #EEF2F0 100%)', head: '#0B1A15', frame: 'rgba(11,26,21,.18)' },
  night: { bg: 'radial-gradient(80% 40% at 50% 100%, rgba(255,140,40,.38) 0%, transparent 100%), linear-gradient(180deg, #0B1422 0%, #101B2B 60%, #1A1A22 100%)', head: '#FFFFFF', frame: 'rgba(0,0,0,.5)' },
  green: { bg: '#0B6B4F', head: '#FFFFFF', frame: 'rgba(0,0,0,.3)' },
  black: { bg: 'radial-gradient(90% 50% at 50% 0%, #2A2D2C 0%, #0E0F0F 70%)', head: '#FFFFFF', frame: 'rgba(0,0,0,.6)' },
  ember: { bg: 'linear-gradient(180deg, #FF9A3D 0%, #F26A1B 100%)', head: '#FFFFFF', frame: 'rgba(90,30,0,.35)' },
  dusk: { bg: 'linear-gradient(180deg, #3D6FB6 0%, #8FA8D6 45%, #F4C29A 100%)', head: '#FFFFFF', frame: 'rgba(20,30,60,.3)' },
});
const ST = STYLES[process.env.STYLE || 'night'];

// [raw capture, headline]. Most helpful first: people decide on the first three.
const S = [
  ['home', 'Survive anything.<br>No signal needed.'],
  ['help', 'First aid,<br>step by step'],
  ['show', 'Pictures that<br>show you how'],
  ['maps', 'Offline maps<br>to find help'],
  ['ask', 'Ask anything.<br>Works offline.'],
  ['hazard', 'Ready for your<br>local disasters'],
  ['checklist', 'Prep lists made<br>for your home'],
  ['emergency', 'Help for every<br>emergency'],
  ['search', 'Thousands of<br>how-to guides'],
];

const page = ([shot, h], W, H) => {
  const k = W / 1320;
  const pw = Math.round(W * 0.84), bez = Math.round(16 * k), sw = pw - bez * 2;
  return `<html><head><style>
@font-face{font-family:I;font-weight:800;src:url(${font('InterDisplay-ExtraBold.otf')})}
*{margin:0;box-sizing:border-box}
body{width:${W}px;height:${H}px;overflow:hidden;background:${ST.bg};font-family:I;text-align:center;position:relative}
h1{font-weight:800;font-size:${Math.round(112 * k)}px;line-height:1.08;letter-spacing:-${2.5 * k}px;color:${ST.head};padding-top:${Math.round(H * 0.065)}px}
.ph{position:absolute;left:${(W - pw) / 2}px;top:${Math.round(H * 0.215)}px;width:${pw}px;border-radius:${Math.round(168 * k)}px;padding:${bez}px;
 background:linear-gradient(145deg,#3A3F3D,#0E1110 40%,#2B302E);box-shadow:0 ${50 * k}px ${130 * k}px ${ST.frame},0 0 0 ${2 * k}px rgba(255,255,255,.18) inset}
.sc{border-radius:${Math.round(153 * k)}px;overflow:hidden;position:relative;background:#F4F7F6}
.sc img{display:block;width:${sw}px}
</style></head><body><h1>${h}</h1>
<div class="ph"><div class="sc"><img src="${img(shot)}"></div></div></body></html>`;
};

(async () => {
  const b = await chromium.launch();
  const only = process.argv.slice(2);
  for (const [name, W, H] of [['iphone-6.9', 1320, 2868], ['iphone-6.5', 1284, 2778]]) {
    const dir = process.env.OUT ? `${process.env.OUT}/${name}` : `${__dirname}/screenshots/${name}`;
    fs.mkdirSync(dir, { recursive: true });
    const p = await b.newPage({ viewport: { width: W, height: H } });
    for (let i = 0; i < S.length; i++) {
      if (only.length && !only.includes(S[i][0])) continue;
      await p.setContent(page(S[i], W, H));
      await p.waitForTimeout(400);
      await p.screenshot({ path: `${dir}/${String(i + 1).padStart(2, '0')}-${S[i][0]}.png` });
    }
    await p.close();
  }
  await b.close();
})();
