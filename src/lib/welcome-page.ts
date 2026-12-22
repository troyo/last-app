// The moment someone unlocks everything: the lock opens, the guides fly out, each feature gets
// a second of its own, and then a member card and confetti. It is one small page drawn on a
// canvas, shown by Welcome.tsx. Everything it needs is passed in, so it works with no internet.

/** The pictures, as data (on a phone) or as addresses (in the browser preview). */
export type WelcomeArt = {
  night: string;
  sunrise: string;
  card: string;
  flame: string;
  guides: string;
  step: string;
  maps: [string, string, string];
};

const ICONS = {
  lock: 'M225.09-67q-32.68 0-55.95-23.27-23.27-23.27-23.27-55.95v-423.82q0-32.91 23.27-56.35 23.27-23.44 55.95-23.44h58.69v-83.56q0-82.44 57.17-140.18 57.16-57.73 139.02-57.73 81.86 0 139.05 57.73 57.2 57.74 57.2 140.18v83.56h58.69q32.91 0 56.35 23.44 23.44 23.44 23.44 56.35v423.82q0 32.68-23.44 55.95Q767.82-67 734.91-67H225.09ZM534.5-303.16q22.5-22.03 22.5-52.97 0-30-22.67-54.5t-54.5-24.5q-31.83 0-54.33 24.5t-22.5 55q0 30.5 22.67 52.5t54.5 22q31.83 0 54.33-22.03ZM363-649.83h234v-83.43q0-49.96-33.79-84.11-33.8-34.15-82.96-34.15t-83.21 34.15Q363-783.22 363-733.26v83.43Z',
  guides:
    'M512-234.17q50-25 98-37.5t102-12.5q38 0 78.5 6t69.5 16v-429q-34-17.57-72-25.29-38-7.71-76-7.71-54 0-104.5 16.5t-95.5 46.5v427Zm-44.5 91.63q-7.63-1.5-13.76-6.07-46.44-29-98.98-45.56-52.54-16.57-106.76-16.57-35.64 0-69.34 9.28-33.7 9.29-67.57 21.16-28.66 14.39-56.37-2.53Q27-199.74 27-232.91v-462.44q0-20.65 9.26-38.07 9.26-17.41 27.78-27.01 43.13-18.87 89.2-28.09 46.06-9.22 93.57-9.22 63.62 0 123.41 17.28Q430-763.17 482-727.04q51-35.57 109.78-53.13 58.79-17.57 121.41-17.57 47.51 0 93.07 9.5 45.57 9.5 88.7 27.81 18.52 9.6 28.28 27.01Q933-716 933-695.35v468.66q0 33.08-28.43 48.43-28.44 15.35-56.66-2.04-32.87-12.87-66.57-21.66-33.7-8.78-69.34-8.78-53.43 0-103.74 16.85-50.3 16.85-95.74 45.28-5.56 4.57-13.19 6.07t-15.92 1.5q-8.28 0-15.91-1.5ZM560-593.3q0-5.46 3.72-10.38 3.71-4.93 8.71-7.49 30-11 61.5-17t66.07-6q22 0 43 2.54 21 2.53 41 7.59 6 1.47 11 7.37 5 5.91 5 12.5 0 11.56-7.5 17.28-7.5 5.72-18.5 2.72-17.57-5-35.78-7.5-18.22-2.5-38.22-2.5-29 0-55.72 5.21-26.71 5.22-52.15 16.22-14.5 5-23.31-.88-8.82-5.87-8.82-19.68Zm0 220q0-5.46 3.72-10.88 3.71-5.43 8.71-7.99 30-11 61.5-16.5t66.07-5.5q22 0 43 2.54 21 2.53 41 7.59 6 1.47 11 7.37 5 5.91 5 12.5 0 11.56-7.5 17.28-7.5 5.72-18.5 2.72-17.57-5-35.78-7.5-18.22-2.5-38.22-2.5-29 0-55.72 4.71-26.71 4.72-52.15 15.72-14.5 5-23.31-.09-8.82-5.08-8.82-19.47Zm0-110q0-5.46 3.72-10.38 3.71-4.93 8.71-7.49 30-11 61.5-17t66.07-6q22 0 43 2.54 21 2.53 41 7.59 6 1.47 11 7.37 5 5.91 5 12.5 0 11.56-7.5 17.28-7.5 5.72-18.5 2.72-17.57-5-35.78-7.5-18.22-2.5-38.22-2.5-29 0-55.72 5.21-26.71 5.22-52.15 16.22-14.5 5-23.31-.88-8.82-5.87-8.82-19.68Z',
  map: 'M585.78-114.56 349-198.3l-188.57 76.13q-10.82 3.56-20.08 1.78-9.26-1.78-16.96-6.91-8.26-5.13-12.89-13.11-4.63-7.98-4.63-18.81V-731q0-17.52 10.04-31.48 10.05-13.96 26.57-20.09L322.78-846q6.13-2 12.83-3.07 6.69-1.06 13.39-1.06t13.39 1.06q6.7 1.07 12.83 3.07L612-762.7l188.13-76.13q10.26-3.56 19.52-2.28 9.26 1.28 17.24 6.41 7.98 5.13 12.89 13.61 4.92 8.48 4.92 19.31V-223q0 16.09-10.33 27.76-10.33 11.68-25.85 16.81l-180.3 63.87q-6.13 2.56-12.83 3.63-6.69 1.06-13.39 1.06t-13.39-1.06q-6.7-1.07-12.83-3.63ZM578-201.22v-493.13l-196-66v493.13l196 66Z',
  noSignal:
    'M778.35-88.74 414.39-450.56q-38.61 9.43-71.5 27.52-32.89 18.08-60.06 39.69-18.39 13.13-39.44 14.35-21.04 1.22-37.3-14.48-15.7-15.69-14.98-37.02.72-21.33 16.98-35.46 26.74-23.17 56.63-42.04 29.89-18.87 69.06-34.74L232.39-633.56q-32.74 17.43-63.13 37.95-30.39 20.52-57.13 42.7-17.26 14.13-39.09 14.35-21.82.21-37.52-15.48-15.69-15.13-14.19-36.46t17.76-36.02q27.74-24.74 57.19-45.76 29.46-21.02 59.07-37.33l-67.61-67.61q-10.13-10.13-10.13-23.48 0-13.34 10.13-24.04 10.69-10.13 24.04-10.13t24.05 10.13L825.3-134.7q9.57 9.57 9.57 22.98 0 13.42-9.57 22.98-10.13 10.13-23.76 10.13t-23.19-10.13ZM417-154q-27-27-27-63t27-63q27-27 63-27t63 27q27 27 27 63t-27 63q-27 27-63 27t-63-27Zm345.83-237.83q-12.87 12.87-30.74 13.16-17.87.28-31.74-11.59-32.57-27-72.07-57.28-39.5-30.29-73.06-55.29l-2.96.05q-15.56-11.57-6.72-29.85 8.85-18.28 27.16-14.28 54.17 11 98.84 35.21 44.68 24.22 85.85 59.96 13.87 12.44 15.81 30.02 1.93 17.59-10.37 29.89Zm162.21-161.65q-15.69 15.7-38.02 15.48-22.32-.22-40.15-14.35-80.74-66.61-171.5-105.63Q584.61-697 480-697q-31.35 0-60.26 4.22-28.91 4.22-47.39 10.52-20.83 6-38.74-5.04-17.91-11.05-23.63-31.87-5.72-20.83 4.76-39.74 10.48-18.92 31.3-23.92 30.35-9.3 64.48-13.24Q444.65-800 480-800q126.87 0 239.24 47.65t202.8 128.09q15.7 14.13 16.92 34.89 1.21 20.76-13.92 35.89Z',
  check:
    'm419.87-403.7-87.26-87.26q-11.26-11.26-27.72-11.26-16.45 0-29.15 12.26-11.26 11.83-11.26 28.22t11.82 27.65l115.22 116.22q12.08 11.83 28.2 11.83 16.11 0 28.5-11.83l232.21-232.78q12.83-12.26 12.83-28.43 0-16.18-12.83-28.88-12.26-11.26-29.21-10.76-16.95.5-28.66 11.76L419.87-403.7Zm60.21 337.83q-85.47 0-161.01-32.39-75.53-32.4-131.97-88.84-56.44-56.44-88.84-131.89-32.39-75.46-32.39-160.93 0-86.47 32.39-162.01 32.4-75.53 88.75-131.5t131.85-88.62q75.5-32.65 161.01-32.65 86.52 0 162.12 32.61 75.61 32.6 131.53 88.5 55.93 55.89 88.55 131.45Q894.7-566.58 894.7-480q0 85.55-32.65 161.07-32.65 75.53-88.62 131.9-55.97 56.37-131.42 88.77-75.46 32.39-161.93 32.39Z',
};
const icon = (name: keyof typeof ICONS) =>
  `<svg viewBox="0 -960 960 960" aria-hidden="true"><path d="${ICONS[name]}"/></svg>`;
const BOOKS_ICON =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6H2v14c0 1.1.9 2 2 2h14v-2H4V6zm16-4H8c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm-1 9H9V9h10v2zm-4 4H9v-2h6v2zm4-8H9V5h10v2z"/></svg>';

const FEATURES: [string, string][] = [
  ['Guides', icon('guides')],
  ['Maps', icon('map')],
  ['Books', BOOKS_ICON],
  ['No signal', icon('noSignal')],
];
// The last one ends up on top.
const BOOKS: [string, string, string, string][] = [
  ['CERT Basic Training', 'FEMA', '#6b4a2a', '#4b341d'],
  ['Map Reading and Land Navigation', 'US Army', '#2a4a5e', '#1d3442'],
  ['Survival', 'US Army', '#4d5a34', '#363f24'],
  ['First Aid for Soldiers', 'US Army', '#7a3428', '#55241c'],
  ['Ranger Medic Handbook', '75th Ranger Regiment, 2007', '#0b5a43', '#083f2f'],
];
const TILES = 32; // guides.jpg is 8 pictures across and 4 down

const STYLE = `
* { box-sizing: border-box; margin: 0; -webkit-tap-highlight-color: transparent; }
html, body { height: 100%; overflow: hidden; background: #04120d; }
body { font: 16px/1.4 -apple-system, BlinkMacSystemFont, Inter, Roboto, sans-serif; color: #fff; user-select: none; -webkit-user-select: none; }
i { font-style: normal; } svg { fill: currentColor; } button { border: 0; font: inherit; }
#ul { position: fixed; inset: 0; overflow: hidden; text-align: center; }
#ul > *, #ul > div[aria-hidden] > * { position: absolute; }
#ul > div[aria-hidden] { inset: 0; }
.bg { inset: 0; background-position: 50% 50%; background-size: cover; } .sun { opacity: 0; filter: brightness(1.45) saturate(1.25); }
.dim { inset: 0; opacity: 0; background: radial-gradient(75% 40% at 50% 50%, #04120df2 30%, #04120d99); }
.shade { inset: 0; opacity: 0; background: linear-gradient(#04120d00 42%, #04120dd8 60%, #04120df8 74%); }
canvas { inset: 0; width: 100%; height: 100%; pointer-events: none; z-index: 1; }
.gc { left: 0; top: 0; width: 88px; height: 64px; margin: -32px 0 0 -44px; border-radius: 13px; border: 2.5px solid #fff; background-size: 800% 400%; background-origin: border-box; box-shadow: 0 6px 16px #0007; opacity: 0; will-change: transform; }
.glow { left: 50%; top: 50%; width: 460px; height: 460px; margin: -230px; border-radius: 50%; background: radial-gradient(#9ff0cd99, #63d6a840 38%, #0000 68%); opacity: 0; }
.lock { left: 50%; top: 50%; width: 128px; height: 128px; margin: -64px; border-radius: 50%; display: grid; place-items: center; background: linear-gradient(#ffffff50, #ffffff18); box-shadow: inset 0 0 0 1.5px #ffffff80, inset 0 2px 3px #fffc, 0 14px 40px #0008; -webkit-backdrop-filter: blur(14px); backdrop-filter: blur(14px); opacity: 0; }
.lock svg { width: 66px; height: 66px; overflow: visible; fill: none; }
.ct { left: 0; right: 0; top: 50%; margin-top: -62px; opacity: 0; } .ct b { display: block; font-size: 78px; line-height: 1; letter-spacing: -3.5px; font-weight: 800; font-variant-numeric: tabular-nums; } .ct span { font-size: 23px; font-weight: 800; }
.fx { inset: 0; opacity: 0; } .fx > * { position: absolute; }
.cap { left: 20px; right: 20px; top: 61%; } .cap b { display: block; font-size: 34px; line-height: 1.1; letter-spacing: -1px; font-weight: 800; text-wrap: balance; } .cap span { display: block; font-size: 19px; font-weight: 600; margin-top: 8px; }
.mpc { left: 50%; top: 34%; width: 216px; height: 270px; margin: -135px 0 0 -108px; border-radius: 24px; overflow: hidden; border: 4px solid #fff; background: #fff; box-shadow: 0 18px 40px #0009; }
.mpc i { position: absolute; inset: 0; background-size: cover; } .mpc b { position: absolute; left: 10px; bottom: 10px; background: #fff; color: #0b1a15; font-size: 18px; font-weight: 800; padding: 5px 14px 5px 10px; border-radius: 16px; display: flex; gap: 6px; align-items: center; } .mpc svg { width: 20px; height: 20px; color: #0b6b4f; }
.book { left: 50%; top: 34%; width: 150px; height: 206px; margin: -103px 0 0 -75px; transform-origin: 50% 130%; border-radius: 5px 12px 12px 5px; text-align: left; padding: 20px 14px 14px 22px; box-shadow: inset 9px 0 0 #0003, inset 11px 0 0 #ffffff30, inset 0 0 0 1px #ffffff30, 0 16px 34px #000a; display: flex; flex-direction: column; font-weight: 800; font-size: 19px; line-height: 1.15; }
.book small { margin-top: auto; font-size: 15px; font-weight: 600; } .book:nth-child(2), .book:nth-child(4) { text-align: right; }
.phn { left: 50%; top: 34%; width: 190px; height: 340px; margin: -170px 0 0 -95px; border-radius: 34px; background: #f3f8f6; color: #0b1a15; border: 7px solid #0b1110; box-shadow: 0 0 0 1.5px #ffffff50, 0 20px 46px #000b; overflow: hidden; text-align: left; }
.sb { display: flex; justify-content: space-between; align-items: center; padding: 9px 16px 7px; font-size: 15px; font-weight: 800; height: 36px; } .sb svg { width: 21px; height: 21px; }
.phn img { display: block; width: 100%; } .phn p { padding: 12px 14px; font-size: 18px; font-weight: 800; line-height: 1.25; display: flex; gap: 8px; } .phn p b { flex: none; color: #0b6b4f; font-size: 24px; line-height: 1; }
.lks { display: flex; justify-content: center; gap: 14px; } .lks > i { width: 74px; display: grid; justify-items: center; gap: 7px; font-size: 15px; font-weight: 800; line-height: 1.1; }
.lks u { position: relative; text-decoration: none; width: 60px; height: 60px; border-radius: 50%; display: grid; place-items: center; background: linear-gradient(#ffffff40, #ffffff14); box-shadow: inset 0 0 0 1.5px #ffffff70, inset 0 2px 3px #ffffffb0; } .lks u.on { background: #fff; color: #0b6b4f; box-shadow: 0 6px 16px #0006; }
.lks svg { width: 28px; height: 28px; grid-area: 1/1; } .lks u:after { content: ''; position: absolute; inset: 0; border-radius: 50%; box-shadow: 0 0 0 3px #8ff0c6; opacity: var(--o, 0); transform: scale(var(--k, 1)); }
.lk1 { left: 0; right: 0; bottom: 0; opacity: 0; padding: 60px 0 calc(16px + max(3%, env(safe-area-inset-bottom))); background: linear-gradient(#04120d00, #04120df5 45%); }
.mc0 { left: 50%; width: 306px; height: 192px; margin-left: -153px; top: max(9%, calc(env(safe-area-inset-top) + 16px)); perspective: 900px; }
.mc1 { position: absolute; inset: 0; border-radius: 24px; overflow: hidden; text-align: left; padding: 18px 20px; background-size: cover; background-position: 60% 78%; box-shadow: inset 0 0 0 1.5px #ffffff70, inset 0 2px 2px #ffffffa0, 0 20px 44px #0009; opacity: 0; }
.n { font-size: 19px; font-weight: 800; display: flex; align-items: center; } .n img { width: 34px; height: 34px; object-fit: contain; margin-right: 8px; } .u { font-size: 38px; font-weight: 800; letter-spacing: -1.4px; line-height: 1; margin-top: 34px; } .d { white-space: nowrap; font-size: 16.5px; font-weight: 600; margin-top: 9px; }
.sw { position: absolute; top: -40px; bottom: -40px; width: 70px; left: -120px; background: linear-gradient(90deg, #fff0, #ffffff70, #fff0); transform: rotate(18deg); }
.en { left: 22px; right: 22px; bottom: max(24px, calc(env(safe-area-inset-bottom) + 8px)); display: grid; gap: 11px; visibility: hidden; z-index: 2; } .en > * { opacity: 0; } .en h1 { font-size: 37px; line-height: 1.08; letter-spacing: -1.1px; font-weight: 800; } .en p { font-size: 18px; font-weight: 600; } .en .lks { margin: 4px 0; }
.wb { min-height: 60px; border-radius: 30px; width: 100%; margin-top: 5px; background: #fff; color: #0b1a15; font-size: 19px; font-weight: 800; }
.short .mc0 { top: max(20px, env(safe-area-inset-top)); } .short .en { gap: 7px; bottom: 16px; } .short .en h1 { font-size: 31px; } .short .mpc, .short .book, .short .phn { scale: 0.8; } .short .cap { top: 58%; } .short .cap b { font-size: 29px; } .short .en u { width: 48px; height: 48px; } .short .en .lks { margin: 0; }
.wide .mpc, .wide .book, .wide .phn { left: 28%; top: 40%; scale: 0.8; } .wide .cap { left: 50%; right: 5%; top: 30%; text-align: left; } .wide .lk1 { padding-bottom: 14px; }
.wide .mc0 { left: 26%; top: 50%; margin-top: -96px; } .wide .en { left: 52%; right: 6%; bottom: auto; top: 50%; translate: 0 -50%; }
.wide .shade { background: linear-gradient(90deg, #04120d00 30%, #04120dd8 52%, #04120df0); }
`;

const SCRIPT = `
const $ = (q) => document.querySelector(q), all = (q) => [...document.querySelectorAll(q)];
const send = (m) => window.ReactNativeWebView ? ReactNativeWebView.postMessage(m) : parent.postMessage(m, '*');
const END = 13.5, FINALE = 7.9; // seconds
const root = $('#ul'), canvas = $('canvas'), G = canvas.getContext('2d');
let W, H, wide, homes, pieces, ribbons, frames, clock = 0, raf = 0;
const FPS = 60;
const rng = (n) => () => (n = (n * 16807) % 2147483647) / 2147483647;

const PAPER = [['#0f8a62', '#7fe0b8'], ['#8ff0c6', '#d5fbea'], ['#ffffff', '#e9efec'], ['#f4a27c', '#ffd9c4'], ['#6fb6ee', '#cfe6fb']];
const FOIL = ['#d9b25f', '#fff0c4'];

// Real paper: each piece tumbles in 3D, catches the air on its flat side and slips on its edge.
// The whole fall is worked out once, then any moment of it can be drawn.
function throwConfetti() {
  const R = rng(11), rn = (a, b) => a + R() * (b - a), N = Math.round((END - FINALE) * FPS), P = [];
  const add = (x, y, z, vx, vy, vz, delay, big) => {
    const foil = R() < 0.22, c = foil ? FOIL : PAPER[(R() * 5) | 0], q = R();
    const w = q < 0.55 ? rn(6, 9) : q < 0.8 ? rn(4, 5.5) : rn(7, 9);
    const h = q < 0.55 ? w * rn(1.3, 1.8) : q < 0.8 ? rn(13, 19) : w, k = big ? 2.4 : 1;
    const ax = [rn(-1, 1), rn(-1, 1), rn(-0.4, 0.4)], l = Math.hypot(...ax);
    P.push({ x, y, z, vx, vy, vz, delay, foil, c, big, w: w * k, h: h * k, dot: q > 0.93, ax: ax.map((v) => v / l),
      a: rn(0, 6.28), s: rn(0, 6.28), wa: rn(5, 13) * (R() < 0.5 ? -1 : 1), ws: rn(-2.5, 2.5), kn: rn(5.5, 9), f: new Float32Array(N * 5) });
  };
  // Two cannons at the sides, a light fall from the top, and a few pieces close to the eye.
  for (let i = 0; i < 300; i++) {
    const left = i % 2, an = rn(0.98, 1.5), v = rn(500, 2350) * Math.min(1, Math.sqrt(H / 780));
    add(left ? -14 : W + 14, H * 0.66 + rn(-12, 12), rn(-60, 60), (left ? 1 : -1) * Math.cos(an) * v, -Math.sin(an) * v, rn(-300, 300), rn(0, 0.14) + (i % 4 > 1 ? 0.32 : 0));
  }
  for (let i = 0; i < 80; i++) add(rn(-20, W + 20), -24, rn(-160, 120), rn(-40, 40), rn(20, 120), 0, rn(0.9, 3));
  for (let i = 0; i < 9; i++) add(rn(0, W), -60, rn(230, 300), rn(-50, 50), rn(60, 200), 0, rn(0.4, 2.2), 1);
  const dt = 1 / FPS, g = 920;
  for (const p of P) {
    let { x, y, z, vx, vy, vz, a, s } = p;
    const start = Math.round(p.delay * FPS), [ux, uy, uz] = p.ax;
    for (let n = 0; n < N; n++) {
      const j = n * 5;
      if (n < start) { p.f[j + 4] = -1; continue; }
      for (let m = 0; m < 2; m++) {
        const h = dt / 2, sa = Math.sin(a), ca = Math.cos(a);
        const nx = uy * sa * Math.cos(s) + ux * (1 - ca) * uz, ny = ca + uy * uy * (1 - ca), nz = -ux * sa + uy * (1 - ca) * uz;
        const nl = Math.hypot(nx, ny, nz) || 1, vn = (vx * nx + vy * ny + vz * nz) / nl, sp = Math.hypot(vx, vy, vz);
        const q = Math.min(1, 0.16 + Math.max(0, (n - start) / FPS - 0.12) * 2.2), k = p.kn * q, kt = 0.7 + 0.5 * q;
        vx += ((-k * vn * nx) / nl - kt * vx) * h; vy += (g - (k * vn * ny) / nl - kt * vy) * h; vz += ((-k * vn * nz) / nl - kt * vz) * h;
        x += vx * h; y += vy * h; z += vz * h;
        a += p.wa * (0.55 + Math.min(1.6, sp / 420)) * h; s += p.ws * h;
      }
      p.f[j] = x; p.f[j + 1] = y; p.f[j + 2] = z; p.f[j + 3] = a; p.f[j + 4] = s + 100;
    }
  }
  ribbons = [0, 3, 1, 4, 2, 0, 3].map((c, i) => {
    const left = i % 2, an = rn(1, 1.4), v = rn(1500, 2700) * Math.min(1, Math.sqrt(H / 780)), f = new Float32Array(N * 2);
    let x = left ? -14 : W + 14, y = H * 0.66, vx = (left ? 1 : -1) * Math.cos(an) * v, vy = -Math.sin(an) * v;
    for (let n = 0; n < N; n++) {
      vx += (-2.1 * vx + Math.sin(n * 0.05 + i) * 90) * dt; vy += (300 - 2.1 * vy) * dt;
      x += vx * dt; y += vy * dt; f[n * 2] = x; f[n * 2 + 1] = y;
    }
    return { f, c: PAPER[c], r: rn(5, 8), w: rn(3.6, 4.8), q: rn(0, 6) };
  });
  pieces = P.sort((a, b) => (a.big ? 1 : 0) - (b.big ? 1 : 0)); frames = N;
}

const mix = (c, k, w) => 'rgb(' + [1, 3, 5].map((i) => Math.min(255, (parseInt(c.slice(i, i + 2), 16) * k + 255 * w) | 0)).join() + ')';

function drawConfetti(t) {
  const T = t - FINALE;
  G.clearRect(0, 0, W, H);
  if (T < 0 || t >= END) return;
  const n = Math.min(frames - 1, Math.floor(T * FPS)), fade = 1 - Math.max(0, Math.min(1, (t - END + 1.6) / 1.5));
  G.lineCap = 'round';
  for (const s of ribbons) {
    let m = n, x0 = s.f[n * 2], y0 = s.f[n * 2 + 1], px, py;
    for (let i = 0; i < 46; i++) {
      let need = 2.1; // walk back along its path a fixed length at a time
      while (need > 0 && m > 0) {
        const ax = s.f[(m - 1) * 2], ay = s.f[(m - 1) * 2 + 1], d = Math.hypot(ax - x0, ay - y0);
        if (d > need) { x0 += ((ax - x0) * need) / d; y0 += ((ay - y0) * need) / d; need = 0; }
        else { x0 = ax; y0 = ay; need -= d; m--; }
      }
      if (need > 0) break;
      const an = i * 0.42 + T * 6 + s.q, r = s.r * Math.min(1, i / 8), x = x0 + Math.cos(an) * r, y = y0 + Math.sin(an) * r * 0.55, k = Math.cos(an + 0.8);
      if (i) {
        G.globalAlpha = fade; G.strokeStyle = mix(k > 0 ? s.c[0] : s.c[1], 0.68 + 0.32 * Math.abs(k), 0); G.lineWidth = s.w * (0.45 + 0.55 * Math.abs(k));
        G.beginPath(); G.moveTo(px, py); G.lineTo(x, y); G.stroke();
      }
      px = x; py = y;
    }
  }
  for (const p of pieces) {
    const j = n * 5;
    if (p.f[j + 4] < 0) continue;
    const draw = (q, alpha, grow) => {
      const x = p.f[q], y = p.f[q + 1], z = p.f[q + 2], a = p.f[q + 3], s = p.f[q + 4] - 100, k = 620 / (620 - Math.min(z, 360)), X = W / 2 + (x - W / 2) * (0.6 + 0.4 * k);
      if (y > H + 40 || y < -90) return;
      // Turn the piece: spin in its own plane, then tumble about its axis.
      const [ux, uy, uz] = p.ax, ca = Math.cos(a), sa = Math.sin(a), c1 = 1 - ca;
      const rot = (vx, vy) => [vx * (ca + ux * ux * c1) + vy * (ux * uy * c1 - uz * sa), vx * (uy * ux * c1 + uz * sa) + vy * (ca + uy * uy * c1)];
      const cs = Math.cos(s), sn = Math.sin(s), nx = ux * uz * c1 + uy * sa, ny = uy * uz * c1 - ux * sa, nz = ca + uz * uz * c1;
      const li = Math.abs(nx * -0.35 + ny * -0.62 + nz * 0.7), shine = p.foil ? Math.pow(li, 9) * 0.95 : Math.pow(li, 14) * 0.25;
      G.globalAlpha = alpha * fade; G.fillStyle = mix(p.c[nz > 0 ? 0 : 1], 0.5 + 0.5 * li, shine);
      const hw = (p.w * k * grow) / 2, hh = (p.h * k * grow) / 2;
      G.beginPath();
      if (p.dot) for (let e = 0; e < 12; e++) { const b = (e * Math.PI) / 6, [qx, qy] = rot(Math.cos(b) * hw, Math.sin(b) * hw); e ? G.lineTo(X + qx, y + qy) : G.moveTo(X + qx, y + qy); }
      else [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([cx, cy], e) => { const [qx, qy] = rot(cx * hw * cs - cy * hh * sn, cx * hw * sn + cy * hh * cs); e ? G.lineTo(X + qx, y + qy) : G.moveTo(X + qx, y + qy); });
      G.closePath(); G.fill();
    };
    // Close to the eye it is out of focus: soft edges from a few see-through layers.
    if (p.big) { for (const k of [1.42, 1.34, 1.26, 1.18, 1.1, 1.02, 0.94, 0.86, 0.78, 0.7]) draw(j, 0.1, k); continue; }
    const b = j - 5;
    if (n > 0 && p.f[b + 4] > 0 && Math.hypot(p.f[j] - p.f[b], p.f[j + 1] - p.f[b + 1]) > 11) {
      for (let m = 1; m < 4; m++) { const q = j - m * 5; if (q >= 0 && p.f[q + 4] > 0) draw(q, 0.34 - m * 0.08, 1); }
      draw(j, 0.75, 1); continue;
    }
    draw(j, 1, 1);
  }
  G.globalAlpha = 1;
}

const clamp = (x) => Math.max(0, Math.min(1, x)), out = (x) => 1 - (1 - x) ** 3, back = (x) => 1 + 2.2 * (x - 1) ** 3 + 1.2 * (x - 1) ** 2;
const io = (x) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2);
const set = (e, o, tr) => { e.style.opacity = o; if (tr != null) e.style.transform = tr; };
const el = { lock: $('.lock'), shackle: $('.shackle'), glow: $('.glow'), tiles: all('.gc'), count: $('.ct'), num: $('.ct b'), f: all('.fx'), maps: all('.mpc'), books: all('.book'), phone: $('.phn'), bar: $('.sb'), locks: $('.lk1'), sun: $('.sun'), dim: $('.dim'), shade: $('.shade'), card: $('.mc1'), sweep: $('.sw'), end: $('.en') };

// Everything is drawn from one clock, so any instant can be shown on its own.
function at(t) {
  const u = (a, b) => clamp((t - a) / (b - a));
  // 1. The lock shakes and opens.
  const shake = t > 0.5 && t < 1.05 ? Math.sin((t - 0.5) * 46) * 7 * (1 - u(0.5, 1.05) * 0.3) : 0, open = u(1.05, 1.3), gone = u(1.36, 1.58);
  set(el.lock, u(0.05, 0.25) * (1 - gone), \`translateY(\${-gone * 30}px) scale(\${back(u(0.05, 0.45)) * (1 + open * 0.12) * (1 + gone * 0.5)}) rotate(\${shake}deg)\`);
  el.shackle.setAttribute('transform', \`translate(0 \${open > 0 ? -9 * back(open) : 0}) rotate(\${-24 * out(open)} 46 32)\`);
  set(el.glow, u(1.05, 1.35) * (1 - u(1.35, 2.6)), \`scale(\${0.3 + out(u(1.05, 2.6)) * 2})\`);
  // 2. The guides fly out into a wall, then gather where the maps will be.
  const cx = W / 2, cy = H / 2, gx = wide ? W * 0.28 : cx, gy = H * (wide ? 0.4 : 0.34);
  el.tiles.forEach((e, i) => {
    const [a, b, c] = homes[i], cols = wide ? 8 : 4, col = i % cols, row = (i / cols) | 0;
    const x = W * (wide ? 0.07 + col * 0.123 : 0.135 + col * 0.2433) + (a - 0.5) * 10;
    const y = H * (wide ? [0.1, 0.27, 0.73, 0.9][row] : row < 4 ? 0.07 + row * 0.098 : 0.635 + (row - 4) * 0.098) + (b - 0.5) * 10;
    const d = 1.25 + ((i * 13) % 32) * 0.036, p = out(u(d, d + 0.75)), s = 3.35 + ((i * 7) % 32) * 0.011, g = io(u(s, s + 0.6));
    const sx = cx + (x - cx) * p, sy = cy + (y - cy) * p + Math.sin(t * 1.7 + i) * 3 * p;
    set(e, t < d ? 0 : u(d, d + 0.12) * (g > 0.93 ? 1 - (g - 0.93) / 0.07 : 1),
      \`translate(\${sx + (gx - sx) * g}px,\${sy + (gy - sy) * g - Math.sin(g * Math.PI) * 50}px) rotate(\${(c - 0.5) * 12 * p + (1 - p) * (a - 0.5) * 200 + g * (a - 0.5) * 90}deg) scale(\${(0.15 + 0.85 * back(p)) * (1 - g * 0.62)})\`);
  });
  el.num.textContent = Math.round(FROM + (TO - FROM) * io(u(1.6, 3.05))).toLocaleString('en-US');
  set(el.count, u(1.56, 1.76) * (1 - u(3.4, 3.65)), \`scale(\${0.8 + 0.2 * out(u(1.5, 1.8)) + Math.sin(u(3.05, 3.25) * Math.PI) * 0.09})\`);
  // 3. One moment per feature. Its lock below opens as it arrives.
  const M = 3.55, B = 5.05, O = 6.4, F = FINALE, during = (a, b) => u(a, a + 0.28) * (1 - u(b - 0.26, b));
  const [fMaps, fBooks, fPhone] = el.f, cap = (f, a) => set(f.lastElementChild, u(a, a + 0.25), \`translateY(\${(1 - out(u(a, a + 0.45))) * 26}px)\`);
  set(fMaps, during(M, B)); cap(fMaps, M + 0.45);
  el.maps.forEach((c, i) => {
    const x = u(M + 0.02 + i * 0.2, M + 0.5 + i * 0.2), k = back(x);
    set(c, u(M + i * 0.2, M + 0.12 + i * 0.2), \`translate(\${[-72, 72, 0][i] * k}px,\${[-14, -8, 16][i] + (1 - out(x)) * 340}px) rotate(\${[-11, 10, -1][i] * k}deg) scale(\${0.86 + 0.08 * i})\`);
    c.firstElementChild.style.transform = \`scale(\${1 + (t - M) * 0.07})\`;
    c.lastElementChild.style.transform = \`scale(\${back(u(M + 0.42 + i * 0.2, M + 0.72 + i * 0.2))})\`;
  });
  set(fBooks, during(B, O)); cap(fBooks, B + 0.1);
  el.books.forEach((c, i) => {
    const x = back(u(B + 0.1 + i * 0.05, B + 0.75 + i * 0.05));
    c.style.transform = \`translate(\${[-62, 62, -33, 33, 0][i] * x}px,\${(1 - out(u(B, B + 0.4))) * 260 + [16, 16, 4, 4, 0][i] * x}px) rotate(\${[-22, 22, -11, 11, 0][i] * x}deg)\`;
  });
  set(fPhone, during(O, F)); cap(fPhone, O + 0.1);
  el.phone.style.transform = \`translateY(\${(1 - out(u(O, O + 0.5))) * 300}px) rotate(\${(1 - back(u(O, O + 0.5))) * 9}deg)\`;
  el.bar.style.background = t > O + 0.55 ? \`rgba(200,60,40,\${0.18 * (1 - u(O + 0.9, O + 1.3))})\` : '';
  set(el.locks, u(1.6, 1.9) * (1 - u(F - 0.2, F)));
  [...el.locks.children].forEach((c, i) => {
    const o = [2.9, M + 0.55, B + 0.5, O + 0.45][i], x = u(o, o + 0.35), b = c.firstElementChild, [shut, icon] = b.children;
    set(shut, 1 - u(o, o + 0.1), \`scale(\${1 + u(o, o + 0.1) * 0.5})\`); set(icon, u(o + 0.06, o + 0.12), \`scale(\${back(x)})\`);
    b.className = x > 0 ? 'on' : ''; b.style.transform = \`scale(\${1 + Math.sin(x * Math.PI) * 0.18})\`;
    b.style.setProperty('--o', x > 0 ? 1 - u(o, o + 0.6) : 0); b.style.setProperty('--k', 1 + out(u(o, o + 0.6)) * 0.7);
  });
  // 4. Sunrise, the member card, and confetti.
  set(el.sun, io(u(F - 0.45, F + 0.6))); set(el.dim, u(1.05, 1.6) * 0.92 * (1 - u(F - 0.35, F + 0.35))); set(el.shade, u(F, F + 0.5));
  const m = u(F - 0.05, F + 0.65);
  set(el.card, u(F - 0.05, F + 0.05), \`rotateY(\${(1 - out(m)) * -200}deg) scale(\${0.35 + 0.65 * back(m)})\`);
  el.sweep.style.left = -120 + u(F + 0.95, F + 1.7) * 520 + 'px';
  [...el.end.children].forEach((e, i) => { const d = F + 0.4 + i * 0.17, x = out(u(d, d + 0.45)); set(e, x, \`translateY(\${(1 - x) * 18}px)\`); });
  el.end.style.visibility = t > F + 0.4 ? 'visible' : 'hidden';
  drawConfetti(t);
}

function size() {
  W = root.clientWidth; H = root.clientHeight; wide = W >= 560 && W > H;
  root.classList.toggle('wide', wide); root.classList.toggle('short', !wide && H < 700);
  const dp = Math.min(2, devicePixelRatio || 1);
  canvas.width = W * dp; canvas.height = H * dp; G.setTransform(dp, 0, 0, dp, 0, 0);
  const R = rng(7); homes = el.tiles.map(() => [R(), R(), R()]);
  throwConfetti();
}
// Taps on the phone itself, felt in the hand: the lock opening, each feature, the finale.
const BEATS = [[1.05, 'open'], [2.9, 'tick'], [4.1, 'tick'], [5.55, 'tick'], [6.85, 'tick'], [FINALE, 'finale']];
function play() {
  let last = 0, t0 = 0;
  const step = (now) => {
    t0 = t0 || now;
    const t = (now - t0) / 1000;
    for (const [when, what] of BEATS) if (last < when && t >= when) send(what);
    last = clock = t; at(Math.min(t, END));
    if (t < END) raf = requestAnimationFrame(step);
  };
  raf = requestAnimationFrame(step);
}
const finish = () => { cancelAnimationFrame(raf); clock = END; at(END); };
addEventListener('resize', () => { if (root.clientWidth) { size(); if (clock >= FINALE) finish(); } });
root.addEventListener('click', (e) => { if (e.target.closest('.wb')) send('next'); else if (clock < FINALE + 0.5) finish(); });
size();
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
at(0);
// The clock starts once the pictures are drawn, or after a moment without them.
const go = () => { if (go.done) return; go.done = true; send('ready'); if (calm || window.STILL != null) { clock = END; at(window.STILL ?? END); } else play(); };
const pictures = [...document.querySelectorAll('[style*="url("], .gc:first-child, img')].map((e) => e.src || (getComputedStyle(e).backgroundImage.match(/url\\("?([^")]+)/) || [])[1]).filter(Boolean);
Promise.all(pictures.map((src) => { const i = new Image(); i.src = src; return i.decode().catch(() => {}); })).then(go);
setTimeout(go, 2500);
`;

export function welcomePage(p: {
  art: WelcomeArt;
  /** Guides they had, and guides they have now. */
  from: number;
  to: number;
  plan: string;
  since: string;
  /** Under "It's all yours": what they started. */
  line: string;
  button: string;
}) {
  const bg = (src: string) => `background-image:url(${src})`;
  const tiles = Array.from(
    { length: TILES },
    (_, i) =>
      `<i class="gc" style="background-position:${((i % 8) / 7) * 100}% ${(Math.floor(i / 8) / 3) * 100}%"></i>`,
  ).join('');
  const maps = ['School', 'Work', 'Home']
    .map(
      (name, i) =>
        `<div class="mpc"><i style="${bg(p.art.maps[i])}"></i><b>${icon('check')}${name}</b></div>`,
    )
    .join('');
  const books = BOOKS.map(
    ([name, by, light, dark]) =>
      `<div class="book" style="background:linear-gradient(120deg,${light},${dark})">${name}<small>${by}</small></div>`,
  ).join('');
  return `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover,user-scalable=no">
<style>${STYLE}.gc{${bg(p.art.guides)}}</style></head><body>
<div id="ul">
<i class="bg" style="${bg(p.art.night)}"></i><i class="bg sun" style="${bg(p.art.sunrise)}"></i><i class="dim"></i>
<div aria-hidden="true">${tiles}<i class="glow"></i>
<div class="ct"><b></b><span>guides unlocked</span></div>
<div class="lock"><svg viewBox="0 0 66 66"><path class="shackle" d="M20 32V21a13 13 0 0 1 26 0V32" stroke="#fff" stroke-width="7" stroke-linecap="round"/><rect x="11" y="30" width="44" height="32" rx="9" fill="#fff"/><circle cx="33" cy="46" r="5" fill="#0b6b4f"/></svg></div>
<div class="fx">${maps}<div class="cap"><b>Maps for everywhere you go</b><span>With walking directions to safety</span></div></div>
<div class="fx">${books}<div class="cap"><b>Whole books and manuals</b><span>From the Army, FEMA and more</span></div></div>
<div class="fx"><div class="phn"><div class="sb"><span>No signal</span>${icon('noSignal')}</div><img src="${p.art.step}" alt=""><p><b>1</b>Press hard on the wound with a cloth or your hand.</p></div><div class="cap"><b>All of it with no signal</b><span>Saved right on your phone</span></div></div>
<div class="lks lk1">${FEATURES.map(([name, svg]) => `<i><u>${icon('lock')}${svg}</u>${name}</i>`).join('')}</div></div>
<i class="shade"></i><canvas aria-hidden="true"></canvas>
<div class="mc0"><div class="mc1" style="background-image:linear-gradient(100deg,#063526f0 20%,#0b6b4fb0 60%,#0b6b4f30),url(${p.art.card})"><div class="n"><img src="${p.art.flame}" alt="">Last App</div><div class="u">${p.plan}</div><div class="d">Member since ${p.since}</div><i class="sw"></i></div></div>
<div class="en"><h1>Welcome.<br>It’s all yours.</h1><p>${p.line}</p><div class="lks" aria-hidden="true">${FEATURES.map(([name, svg]) => `<i><u class="on">${svg}</u>${name}</i>`).join('')}</div><button class="wb">${p.button}</button></div>
</div><script>const FROM=${p.from},TO=${p.to};${SCRIPT}</script></body></html>`;
}
