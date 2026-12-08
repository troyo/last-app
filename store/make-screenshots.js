// Builds the App Store screenshots from raw simulator captures in store/raw-v2
// (iPhone 17 Pro Max, 1320x2868, status bar set to 9:41). Run: node store/make-screenshots.js
// Look matches the Dec 2026 redesign: soft glass backdrop, Inter Display (SF stand-in),
// forest green + campfire amber, the campfire app icon on the first slide.
const { chromium } = require('playwright');
const fs = require('fs');
const RAW = process.env.RAW || `${__dirname}/raw-v2`;
const b64 = (p) => fs.readFileSync(p).toString('base64');
const font = (f) => `data:font/otf;base64,${b64(`${__dirname}/fonts/${f}`)}`;
const img = (n) => `data:image/png;base64,${b64(`${RAW}/${n}.png`)}`;
const ICON = `data:image/png;base64,${b64(`${__dirname}/../assets/icon.png`)}`;

// Backgrounds. light = the app's own backdrop; night = campfire dark; ember = warm.
const BG = {
  light: `radial-gradient(60% 40% at 8% 4%, #A8E8CB 0%, transparent 100%), radial-gradient(55% 38% at 96% 10%, #FFD79A 0%, transparent 100%), radial-gradient(60% 40% at 85% 60%, #C8D9FF 0%, transparent 100%), radial-gradient(60% 40% at 10% 95%, #FFC9BF 0%, transparent 100%), #F4F7F6`,
  night: `radial-gradient(80% 45% at 50% 100%, rgba(255,159,46,.35) 0%, transparent 100%), radial-gradient(110% 60% at 50% 0%, #17805D 0%, #0B3B2C 55%, #051C14 100%)`,
  ember: `radial-gradient(70% 40% at 50% 0%, #FFE3A8 0%, transparent 100%), linear-gradient(180deg, #FFF3DC 0%, #FFD9A8 100%)`,
};
const TXT = { light: ['#0B1A15', '#0B6B4F', '#3B4A44'], night: ['#FFFFFF', '#FFC24D', '#CFE7DC'], ember: ['#3A1F05', '#D9480F', '#6B4A22'] };

// [raw capture, background, headline (b = accent), subline]
const S = [
  ['home', 'night', 'Survive anything.<br><b>No signal needed.</b>', 'The offline survival guide for when the grid goes down', true],
  ['emergency', 'light', 'Know what to do<br><b>in seconds</b>', 'Step-by-step help for real emergencies'],
  ['show', 'ember', 'It shows you how,<br><b>out loud</b>', 'Moving pictures anyone can follow'],
  ['help', 'light', 'First aid when<br><b>help can’t come</b>', 'CPR, bleeding, burns, broken bones and more'],
  ['maps', 'night', 'Find help<br><b>near you</b>', 'Hospitals, shelters and water on offline maps'],
  ['hazard', 'light', 'Ready for <b>your</b><br>disasters', 'Hurricanes, tornadoes, quakes, floods, wildfire'],
  ['checklist', 'ember', 'Prep for 3 days,<br><b>2 weeks or 1 year</b>', 'Prepper checklists sized for your household'],
  ['ask', 'light', 'Ask anything.<br><b>Works offline.</b>', 'Instant answers from your saved guides'],
  ['search', 'night', 'How-to guides that<br><b>need no power</b>', 'Water, food, shelter, medical and hand-tool skills'],
];

const page = ([shot, bg, h, sub, withIcon], W, H) => {
  const [hc, ac, sc] = TXT[bg];
  const k = W / 1320;
  const pw = Math.round(W * 0.8), bez = Math.round(16 * k), sw = pw - bez * 2;
  const top = Math.round(H * (withIcon ? 0.3 : 0.262));
  return `<html><head><style>
@font-face{font-family:I;font-weight:800;src:url(${font('InterDisplay-ExtraBold.otf')})}
@font-face{font-family:I;font-weight:600;src:url(${font('InterDisplay-SemiBold.otf')})}
*{margin:0;box-sizing:border-box}
body{width:${W}px;height:${H}px;overflow:hidden;background:${BG[bg]};font-family:I;text-align:center;position:relative}
.icon{width:${Math.round(150 * k)}px;height:${Math.round(150 * k)}px;border-radius:${Math.round(34 * k)}px;margin:${Math.round(H * 0.045)}px auto 0;display:block;box-shadow:0 ${14 * k}px ${40 * k}px rgba(0,0,0,.35)}
h1{font-weight:800;font-size:${Math.round(122 * k)}px;line-height:1.04;letter-spacing:-${3.5 * k}px;color:${hc};padding-top:${Math.round(H * (withIcon ? 0.022 : 0.058))}px}
h1 b{color:${ac};font-weight:800}
p{text-wrap:balance;font-weight:600;font-size:${Math.round(50 * k)}px;line-height:1.25;letter-spacing:-${0.5 * k}px;color:${sc};margin:${Math.round(30 * k)}px ${Math.round(120 * k)}px 0}
.ph{position:absolute;left:${(W - pw) / 2}px;top:${top}px;width:${pw}px;border-radius:${Math.round(160 * k)}px;padding:${bez}px;
 background:linear-gradient(145deg,#3A3F3D,#0E1110 40%,#2B302E);box-shadow:0 ${50 * k}px ${130 * k}px rgba(6,28,20,.35),0 0 0 ${2 * k}px rgba(255,255,255,.18) inset}
.sc{border-radius:${Math.round(146 * k)}px;overflow:hidden;position:relative;background:#F4F7F6}
.sc img{display:block;width:${sw}px}
</style></head><body>${withIcon ? `<img class="icon" src="${ICON}">` : ''}<h1>${h}</h1><p>${sub}</p>
<div class="ph"><div class="sc"><img src="${img(shot)}"></div></div></body></html>`;
};

(async () => {
  const b = await chromium.launch();
  const only = process.argv.slice(2);
  for (const [name, W, H] of [['iphone-6.9', 1320, 2868], ['iphone-6.5', 1284, 2778]]) {
    const dir = `${__dirname}/screenshots/${name}`;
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
