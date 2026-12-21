// Last App: "When the lights go out" opening film. Everything is drawn in code.
// World units: 390 x 844 phone. x=0 is the middle. draw(clock) is fully repeatable.
const TAU = Math.PI * 2;
// Set by export.js: the clips inside the app loop every 8 seconds, carry no words, and any
// slow swaying is nudged onto a beat that fits the loop, so the join can't be seen.
let APP = false;
const BEAT = TAU / 8;
const beat = (w) => (APP ? Math.max(1, Math.round(w / BEAT)) * BEAT : w);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, k) => a + (b - a) * k;
const span = (t, a, b) => clamp((t - a) / (b - a));
const smooth = (k) => k * k * (3 - 2 * k);
const inOut = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const outCubic = (k) => 1 - Math.pow(1 - k, 3);
function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const hash = (n) => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };
const noise = (x) => { const i = Math.floor(x), f = x - i; return lerp(hash(i), hash(i + 1), smooth(f)) * 2 - 1; };
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, k) => { const A = hex(a), B = hex(b); return '#' + A.map((v, i) => Math.round(lerp(v, B[i], k)).toString(16).padStart(2, '0')).join(''); };
const rgba = (h, a) => { const [r, g, b] = hex(h); return `rgba(${r},${g},${b},${a})`; };

let R = 2; // pixels per world unit for the painted layers
function bake(x, y, w, h, paint, res = R) {
  const c = document.createElement('canvas'); c.width = Math.ceil(w * res); c.height = Math.ceil(h * res);
  const g = c.getContext('2d'); g.scale(res, res); g.translate(-x, -y); paint(g);
  return { c, x, y, w, h };
}
const put = (g, l) => g.drawImage(l.c, l.x, l.y, l.w, l.h);
function glow(g, x, y, r, color, a, sy = 1) {
  if (a <= 0.003) return;
  g.save(); g.translate(x, y); g.scale(1, sy);
  const q = g.createRadialGradient(0, 0, 0, 0, 0, r);
  q.addColorStop(0, rgba(color, a)); q.addColorStop(0.25, rgba(color, a * 0.55)); q.addColorStop(0.55, rgba(color, a * 0.17)); q.addColorStop(1, rgba(color, 0));
  g.fillStyle = q; g.fillRect(-r, -r, r * 2, r * 2); g.restore();
}

// ---------- three times of day: 0 dusk, 1 night, 2 dawn ----------
const SKY = [
  ['#141c46', '#3a3570', '#8d5583', '#e58873', '#ffc78c'],
  ['#040a1c', '#081631', '#10294e', '#1d4468', '#336482'],
  ['#3b78bd', '#7eaeda', '#e6c6bd', '#ffb877', '#ffd98c'],
];
const T = {
  far: [['#6a5688', '#b9788c'], ['#16304f', '#25506f'], ['#8b9cc2', '#f6c09a']],
  farSnow: ['#e7a59a', '#4a7896', '#ffe9cf'],
  mid: [['#41406f', '#8a6283'], ['#0e2440', '#1a3e5b'], ['#5f7fa0', '#dcb299']],
  midSnow: ['#c0838f', '#2f5a7a', '#fbe7cc'],
  near: [['#262d55', '#4b4670'], ['#081a2f', '#0e2a40'], ['#2f6468', '#93a088']],
  town: ['#1a1f40', '#071425', '#46586b'],
  roof: ['#141833', '#050f1d', '#35455a'],
  lake: [['#d98a7d', '#6b4d7d', '#1a2147'], ['#1f4866', '#0d2745', '#050f22'], ['#ffcb8c', '#c3b3b4', '#35708c']],
  pineA: ['#141b38', '#050f1c', '#174b45'],
  pineB: ['#0c1129', '#030a14', '#0d3530'],
  hill: [['#10182f', '#080d1c'], ['#0b2425', '#04100f'], ['#2f7049', '#0a2a22']],
};

function ridge(peaks, x0, x1, base, rough, seed) {
  const pts = [];
  for (let x = x0; x <= x1; x += 2) {
    let y = base;
    for (const [px, py, l, r] of peaks) {
      const d = x < px ? (px - x) / l : (x - px) / r;
      if (d < 1) y = Math.min(y, lerp(py, base, Math.pow(d, 0.86)));
    }
    y += (noise(x * 0.09 + seed) * 0.55 + noise(x * 0.23 + seed * 3) * 0.3 + noise(x * 0.5 + seed * 7) * 0.15) * rough * clamp((base - y) / 26);
    pts.push([x, y]);
  }
  return pts;
}
const yAt = (pts, x) => pts[clamp(Math.round((x - pts[0][0]) / 2), 0, pts.length - 1)][1];
function mountains(g, peaks, rough, cols, snow, depth, lightLeft) {
  const rnd = rng(peaks.length * 97 + depth), top = Math.min(...peaks.map((p) => p[1]));
  for (const pk of peaks.slice().sort((a, b) => a[1] - b[1])) {
    const [px, , l, r] = pk, pts = ridge([pk], -360, 360, 402, rough, px * 0.37 + depth), py = yAt(pts, px), H = 402 - py, dir = lightLeft ? 1 : -1;
    g.save(); g.beginPath(); g.moveTo(px - l, 403); pts.forEach((p) => p[0] > px - l && p[0] < px + r && g.lineTo(p[0], p[1])); g.lineTo(px + r, 403); g.closePath(); g.clip();
    const q = g.createLinearGradient(0, top, 0, 402); q.addColorStop(0, cols[0]); q.addColorStop(1, cols[1]); g.fillStyle = q; g.fillRect(-460, top - 9, 920, 420);
    // snow running down in tongues
    const deep = H * 0.38, n = 13, wide = Math.min(l, r) * 0.62; g.beginPath(); g.moveTo(px - 200, py - 30); g.lineTo(px + 200, py - 30);
    for (let i = n; i >= 0; i--) { const u = i / n * 2 - 1, d = deep * (1 - Math.abs(u) * 0.55) * (i % 2 ? 0.45 + rnd() * 0.25 : 0.8 + rnd() * 0.3); g.lineTo(px + u * wide, py + d + Math.abs(u) * H * 0.18); }
    g.closePath(); const sn = g.createLinearGradient(0, py, 0, py + deep * 1.2); sn.addColorStop(0, rgba(snow, 0.95)); sn.addColorStop(1, rgba(snow, 0.45)); g.fillStyle = sn; g.fill();
    // the side turned away from the light
    let x = px, y = py - 3; g.beginPath(); g.moveTo(x, y - 9); g.lineTo(x, y);
    while (y < 403) { y += 5 + rnd() * 9; x += dir * (rnd() * 11 - 3.4); g.lineTo(x, y); }
    g.lineTo(px + dir * 400, 403); g.lineTo(px + dir * 400, py - 12); g.closePath();
    const sh = g.createLinearGradient(0, py, 0, 402); sh.addColorStop(0, rgba('#101a40', 0.4)); sh.addColorStop(1, rgba('#101a40', 0.03)); g.fillStyle = sh; g.fill(); g.restore();
  }
}
function pine(g, x, y, h, color, seed, rim, side = 0) {
  const rnd = rng(seed), tiers = Math.max(6, Math.round(h / 9)), w = h * 0.2;
  const L = [], Rr = [];
  for (let i = 0; i < tiers; i++) {
    const u = (i + 1) / tiers, yy = y - h + h * 0.94 * Math.pow(u, 0.96), ww = w * Math.pow(u, 0.82);
    const a = ww * (0.82 + rnd() * 0.36), b = ww * (0.82 + rnd() * 0.36);
    L.push([x - a, yy + rnd() * 2], [x - ww * 0.42, yy - h * 0.018]); Rr.push([x + b, yy + rnd() * 2], [x + ww * 0.42, yy - h * 0.018]);
  }
  g.fillStyle = color; g.fillRect(x - h * 0.013, y - h * 0.1, h * 0.026, h * 0.12);
  const shape = () => { g.beginPath(); g.moveTo(x, y - h); L.forEach((p) => g.lineTo(p[0], p[1])); Rr.slice().reverse().forEach((p) => g.lineTo(p[0], p[1])); g.closePath(); };
  shape(); g.fill();
  if (rim) { g.save(); shape(); g.clip(); const q = g.createLinearGradient(x + side * w, 0, x - side * w * 0.5, 0); q.addColorStop(0, rgba(rim, 0.85)); q.addColorStop(0.5, rgba(rim, 0.22)); q.addColorStop(1, rgba(rim, 0)); g.fillStyle = q; g.fillRect(x - w * 1.3, y - h, w * 2.6, h); g.restore(); }
}

// ---------- the town ----------
const TOWN = (() => {
  const rnd = rng(41), b = [], win = [], lamps = [];
  const add = (x, w, h, kind, back) => {
    b.push({ x, w, h, kind, back });
    const cw = kind === 'flat' ? 4.6 : 5.6, cols = Math.max(1, Math.floor((w - 2.5) / cw)), rows = Math.max(1, Math.floor((h - 3) / (kind === 'flat' ? 5.4 : 6.4)));
    const x0 = x + (w - cols * cw) / 2 + (cw - 2.3) / 2;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) if (rnd() < (back ? 0.62 : 0.78)) win.push({ x: x0 + c * cw, y: 402 - h + 3.2 + r * (kind === 'flat' ? 5.4 : 6.4), w: 2.3, h: 2.9, tone: rnd(), k: rnd(), back });
  };
  let x = -300;
  while (x < 300) { const c = Math.exp(-Math.pow((x + 8) / 95, 2)); const w = 12 + rnd() * 12; if (rnd() < 0.35 + c * 0.6) add(x, w, 12 + rnd() * 10 + c * (18 + rnd() * 36), 'flat', true); x += w * 0.86; }
  x = -310;
  while (x < 310) { const w = 13 + rnd() * 10; const gap = Math.abs(x) > 190 ? 0.55 : 0.93; if (rnd() < gap) add(x, w, 8 + rnd() * 6, rnd() < 0.82 ? 'gable' : 'flat', false); x += w + rnd() * 3; }
  for (let i = -300; i <= 300; i += 15) lamps.push({ x: i + rnd() * 5, k: rnd() });
  return { b, win, lamps };
})();
function paintTown(g, s) {
  const body = T.town[s], roof = T.roof[s];
  for (const back of [true, false]) {
    for (const o of TOWN.b) if (o.back === back) {
      const top = 402 - o.h; g.fillStyle = back ? mix(body, T.near[s][1], 0.35) : body; g.fillRect(o.x, top, o.w, o.h + 1);
      if (o.kind === 'gable') { g.fillStyle = roof; g.beginPath(); g.moveTo(o.x - 1.4, top + 0.6); g.lineTo(o.x + o.w * 0.5, top - o.w * 0.36); g.lineTo(o.x + o.w + 1.4, top + 0.6); g.fill(); }
      else { g.fillStyle = roof; g.fillRect(o.x - 0.5, top - 1.2, o.w + 1, 1.8); if (o.w > 19) g.fillRect(o.x + o.w * 0.6, top - 5, 4, 4); }
    }
    if (back) { // church and water tower, so it reads as a real town
      g.fillStyle = body; g.fillRect(74, 366, 9, 36); g.fillRect(82, 385, 17, 17); g.beginPath(); g.moveTo(82, 385.5); g.lineTo(91, 377); g.lineTo(101, 385.5); g.fill(); g.fillRect(78, 335, 1, 8); g.fillRect(76.2, 337.4, 4.6, 1); g.beginPath(); g.moveTo(72.5, 367); g.lineTo(78.5, 341); g.lineTo(84.5, 367); g.fill();
      g.beginPath(); g.ellipse(-104, 357, 10, 7.5, 0, 0, TAU); g.fill(); g.fillRect(-111, 361, 14, 3); g.lineWidth = 1.2; g.strokeStyle = body; g.beginPath(); g.moveTo(-110, 363); g.lineTo(-113, 402); g.moveTo(-98, 363); g.lineTo(-95, 402); g.moveTo(-104, 363); g.lineTo(-104, 402); g.stroke();
    }
  }
  g.fillStyle = roof; g.fillRect(-350, 400.5, 700, 3);
}
function phoneMast(g, s) { g.strokeStyle = s === 2 ? '#46586b' : s === 1 ? '#0b2036' : '#23284c'; g.lineWidth = 1; g.beginPath(); g.moveTo(140, 372); g.lineTo(145, 306); g.lineTo(150, 372); for (let i = 0; i < 7; i++) { const a = 372 - i * 9, b = a - 9, wa = 5 * (1 - i / 7.4), wb = 5 * (1 - (i + 1) / 7.4); g.moveTo(145 - wa, a); g.lineTo(145 + wb, b); g.moveTo(145 + wa, a); g.lineTo(145 - wb, b); } g.stroke(); g.lineWidth = 1.8; g.beginPath(); g.moveTo(141, 316); g.lineTo(141, 324); g.moveTo(149, 316); g.lineTo(149, 324); g.stroke(); }

// ---------- the hill, the cabin and the family ----------
const hillY = (x) => 497 + x * x * 0.00062 + noise(x * 0.02 + 4) * 3 - 5 * Math.exp(-Math.pow((x - 122) / 60, 2));
const FIRE = { x: 0, y: 552 };
function paintHill(g, s, lit) {
  g.beginPath(); g.moveTo(-345, 1000); for (let x = -345; x <= 345; x += 5) g.lineTo(x, hillY(x)); g.lineTo(345, 1000); g.closePath();
  const c = T.hill[s], q = g.createLinearGradient(0, 490, 0, 690);
  if (lit) { q.addColorStop(0, '#6d5a26'); q.addColorStop(0.45, '#4d4a20'); q.addColorStop(1, '#17220f'); }
  else { q.addColorStop(0, c[0]); q.addColorStop(0.55, mix(c[0], c[1], 0.7)); q.addColorStop(1, c[1]); }
  g.fillStyle = q; g.fill();
  const rnd = rng(8); g.lineCap = 'round';
  for (let i = 0; i < 1500; i++) {
    const x = rnd() * 690 - 345, d = Math.pow(rnd(), 1.5), y = hillY(x) + d * 190, h = 2.4 + d * 7 + rnd() * 2, lean = (rnd() - 0.5) * 3;
    g.strokeStyle = lit ? rgba(rnd() < 0.5 ? '#c08a35' : '#8a7a2e', 0.5 * (1 - d * 0.6)) : rgba(s === 2 ? (rnd() < 0.5 ? '#7fb35b' : '#1d5a3c') : s === 1 ? '#1d4a44' : '#28335a', 0.42 * (1 - d * 0.75));
    g.lineWidth = 0.7 + d * 0.5; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x, y - h * 0.6, x + lean, y - h); g.stroke();
  }
}
const HILL_PINES = [[-205, 505, 150, 1], [-172, 512, 122, 2], [-232, 520, 175, 3], [-146, 503, 74, 4], [196, 508, 138, 5], [226, 516, 170, 6], [172, 501, 80, 7], [262, 520, 150, 8], [-268, 520, 140, 9], [-300, 525, 170, 10], [300, 524, 170, 11], [70, 496, 44, 12], [-122, 500, 46, 13]];
function paintHillPines(g, s, lit) { for (const [x, y, h, k] of HILL_PINES) pine(g, x, y, h, lit ? '#2b2a14' : k % 2 ? T.pineA[s] : mix(T.pineA[s], T.pineB[s], 0.5), k * 31, lit ? '#e08a35' : s === 2 ? '#ffd58a' : null, lit ? (x < 0 ? 1 : -1) : x < 0 ? 0.9 : -0.9); }
function paintCabin(g, s) {
  const day = s === 2, x = 84, y = 500, W = 78, H = 29; // front wall
  const wall = day ? ['#a06b3e', '#7d4f2c'] : ['#4a3226', '#2b1c19'];
  g.fillStyle = day ? 'rgba(6,30,22,.35)' : 'rgba(0,0,0,.4)'; g.beginPath(); g.ellipse(x + W / 2, y + 1, W * 0.62, 5, 0, 0, TAU); g.fill();
  g.fillStyle = day ? '#8b8a84' : '#2c3340'; g.fillRect(x + 57, y - 72, 10, 34); g.fillStyle = day ? '#6f6e69' : '#1f2530'; g.fillRect(x + 55.5, y - 74, 13, 4);
  g.fillStyle = wall[1]; g.fillRect(x, y - H, W, H);
  for (let i = 0; i < 6; i++) { const yy = y - H + i * (H / 6); g.fillStyle = wall[0]; g.beginPath(); g.roundRect(x - 2.5, yy + 0.4, W + 5, H / 6 - 0.9, 2); g.fill(); g.fillStyle = day ? '#d9a066' : '#5c4030'; g.beginPath(); g.arc(x - 1, yy + 2.6, 1.7, 0, TAU); g.arc(x + W + 1, yy + 2.6, 1.7, 0, TAU); g.fill(); }
  // roof
  const ro = g.createLinearGradient(0, y - H - 29, 0, y - H + 3); ro.addColorStop(0, day ? '#d5513f' : '#8a2f33'); ro.addColorStop(1, day ? '#a83530' : '#4d1b27');
  g.fillStyle = ro; g.beginPath(); g.moveTo(x - 9, y - H + 3); g.lineTo(x + 5, y - H - 27); g.lineTo(x + W - 5, y - H - 27); g.lineTo(x + W + 9, y - H + 3); g.closePath(); g.fill();
  g.strokeStyle = day ? 'rgba(90,20,20,.35)' : 'rgba(10,2,10,.35)'; g.lineWidth = 0.8;
  for (let r = 1; r < 5; r++) { const u = r / 5, yy = y - H - 27 + u * 30; g.beginPath(); g.moveTo(x + 5 - 14 * u, yy); g.lineTo(x + W - 5 + 14 * u, yy); g.stroke(); }
  // door and windows
  g.fillStyle = day ? '#5b3520' : '#24140f'; g.fillRect(x + 32, y - 22, 13, 22); g.fillStyle = '#e7b75c'; g.beginPath(); g.arc(x + 42.4, y - 11, 0.9, 0, TAU); g.fill();
  for (const wx of [x + 10, x + 53]) {
    g.fillStyle = day ? '#4d2f1c' : '#1b0f0c'; g.fillRect(wx - 1.4, y - 23.4, 16.8, 14.8);
    const q = g.createLinearGradient(0, y - 22, 0, y - 10); q.addColorStop(0, day ? '#ffe9ae' : '#ffdf8e'); q.addColorStop(1, day ? '#ffd27c' : '#ff9d3c'); g.fillStyle = q; g.fillRect(wx, y - 22, 14, 12);
    g.fillStyle = day ? '#4d2f1c' : '#2a160e'; g.fillRect(wx + 6.4, y - 22, 1.2, 12); g.fillRect(wx, y - 16.6, 14, 1.2);
  }
}
// Everyone is seen from behind, looking out over the valley and up at the sky.
const shade = (g, near, far, xNear, xFar) => { const q = g.createLinearGradient(xNear, 0, xFar, 0); q.addColorStop(0, near); q.addColorStop(0.32, mix(near, far, 0.62)); q.addColorStop(1, far); return q; };
function paintBench(g, s) {
  const day = s === 2; g.fillStyle = day ? 'rgba(5,30,20,.35)' : 'rgba(0,0,0,.45)'; g.beginPath(); g.ellipse(-75, 565, 52, 5, 0, 0, TAU); g.fill();
  g.fillStyle = shade(g, day ? '#a87446' : '#c4722e', day ? '#6f4628' : '#2a1a16', -26, -122); g.beginPath(); g.roundRect(-122, 551, 96, 12.5, 6); g.fill();
  g.strokeStyle = day ? 'rgba(60,30,15,.5)' : 'rgba(10,4,4,.5)'; g.lineWidth = 0.9; for (const [a, b, c] of [[-116, -88, 556], [-80, -48, 559.5], [-64, -36, 555]]) { g.beginPath(); g.moveTo(a, c); g.lineTo(b, c); g.stroke(); }
  g.fillStyle = day ? '#e0b27c' : '#f0a552'; g.beginPath(); g.ellipse(-27, 557.2, 3.4, 6.2, 0, 0, TAU); g.fill(); g.strokeStyle = day ? '#a87446' : '#a65a24'; g.beginPath(); g.ellipse(-27, 557.2, 1.6, 3.2, 0, 0, TAU); g.stroke();
}
// One sleeve: a soft limb that is wider at the shoulder than at the wrist.
function limb(g, [a, b, c], w0, w1, fill) {
  g.fillStyle = fill; g.beginPath();
  for (let i = 0; i <= 60; i++) { const u = i / 60, v = 1 - u, x = v * v * a[0] + 2 * v * u * b[0] + u * u * c[0], y = v * v * a[1] + 2 * v * u * b[1] + u * u * c[1], r = lerp(w0, w1, u) / 2; g.moveTo(x + r, y); g.arc(x, y, r, 0, TAU); }
  g.fill();
}
function adult(g, s, lift) { // mustard jacket, red beanie
  const d = s === 2, near = d ? '#e9b04a' : '#f3a23a', far = d ? '#b97b25' : '#33241f', dark = d ? '#8f5c18' : '#1d1214';
  const coat = shade(g, near, far, 17, -19), seam = d ? 'rgba(110,65,15,.5)' : 'rgba(20,8,10,.5)', jean = shade(g, d ? '#4a6a8c' : '#7a5a4a', d ? '#33506e' : '#15182a', 18, -18);
  g.save(); g.translate(-92, 554);
  // hips and thighs on the log
  g.fillStyle = jean; g.beginPath(); g.moveTo(-11, -8); g.lineTo(11, -8); g.bezierCurveTo(17, -6, 18, -1, 13.5, 1.6); g.quadraticCurveTo(7, 3.4, 0, 1.2); g.quadraticCurveTo(-7, 3.4, -13.5, 1.6); g.bezierCurveTo(-18, -1, -17, -6, -11, -8); g.fill();
  g.save(); g.translate(0, lift * 0.5);
  // far arm, elbow out, hand resting on the knee
  restHand(g, d);
  limb(g, [[-13.6, -34], [-22.5, -20], [-17.4, -6.4]], 8.4, 6, shade(g, mix(near, dark, 0.35), mix(far, dark, 0.35), 0, -22));
  // back: square shoulders in to the waist, then the hem of the jacket
  g.fillStyle = coat; g.beginPath(); g.moveTo(-4.4, -43); g.bezierCurveTo(-9, -41.5, -15, -41, -17, -36.5); g.bezierCurveTo(-17.4, -30, -13.4, -20, -11.6, -12); g.lineTo(-12.6, -4.4); g.quadraticCurveTo(0, -2.2, 12.6, -4.4); g.lineTo(11.6, -12); g.bezierCurveTo(13.4, -20, 17.4, -30, 17, -36.5); g.bezierCurveTo(15, -41, 9, -41.5, 4.4, -43); g.closePath(); g.fill();
  g.strokeStyle = seam; g.lineWidth = 0.85; g.lineCap = 'round'; g.beginPath(); g.moveTo(-14.6, -30.5); g.quadraticCurveTo(0, -28, 14.6, -30.5); g.moveTo(0, -28.8); g.lineTo(0, -10); g.moveTo(-11.8, -10); g.quadraticCurveTo(0, -7.8, 11.8, -10); g.stroke();
  // neck, going down inside the collar
  g.fillStyle = shade(g, d ? '#d79a70' : '#e89a62', d ? '#ad7350' : '#2f1d1e', 6, -6); g.beginPath(); g.moveTo(-4.3, -52); g.lineTo(4.5, -52); g.lineTo(5.2, -41); g.lineTo(-5.2, -41); g.closePath(); g.fill();
  // collar
  g.fillStyle = shade(g, mix(near, dark, 0.25), mix(far, dark, 0.3), 7, -7); g.beginPath(); g.moveTo(-7.6, -40.6); g.quadraticCurveTo(-6.6, -44.6, -5.7, -45.4); g.quadraticCurveTo(0, -43.6, 5.7, -45.4); g.quadraticCurveTo(6.6, -44.6, 7.6, -40.6); g.quadraticCurveTo(0, -38.4, -7.6, -40.6); g.fill();
  g.restore();
  // head: neck, ears, hair, hat
  g.save(); g.translate(0, lift * 0.75 - 45 + 1.8); g.rotate(0.15); g.translate(0, 45);
  const skin = shade(g, d ? '#d79a70' : '#e89a62', d ? '#ad7350' : '#2f1d1e', 8, -8), hair = shade(g, d ? '#5f3b25' : '#a5602f', d ? '#432817' : '#1c100f', 8, -8);
  g.fillStyle = skin; g.beginPath(); g.ellipse(-7.3, -54, 1.5, 2.3, 0.1, 0, TAU); g.ellipse(7.3, -54, 1.5, 2.3, -0.1, 0, TAU); g.fill();
  g.fillStyle = hair; g.beginPath(); g.moveTo(-7, -57); g.bezierCurveTo(-7.4, -51, -5.6, -47.6, -3.6, -46.8); g.quadraticCurveTo(0, -45.6, 3.6, -46.8); g.bezierCurveTo(5.6, -47.6, 7.4, -51, 7, -57); g.closePath(); g.fill();
  g.fillStyle = shade(g, d ? '#d9483f' : '#f0583a', d ? '#a92f31' : '#33131f', 9, -9); g.beginPath(); g.moveTo(-7.7, -56); g.bezierCurveTo(-8.2, -64, -4.4, -68.6, 0, -68.6); g.bezierCurveTo(4.4, -68.6, 8.2, -64, 7.7, -56); g.closePath(); g.fill();
  g.fillStyle = shade(g, d ? '#ee6a5c' : '#ff7a4c', d ? '#bd3d3b' : '#451b26', 9, -9); g.beginPath(); g.roundRect(-8.3, -58.8, 16.6, 4.5, 1.8); g.fill();
  g.fillStyle = d ? '#fff1dc' : '#e9b088'; g.beginPath(); g.arc(0.2, -69.4, 2.5, 0, TAU); g.fill();
  g.restore(); g.restore();
}
function child(g, s, lift) { // teal jacket, ponytail, leaning in to see
  const d = s === 2, near = d ? '#3fae9b' : '#5fb98a', far = d ? '#237a70' : '#0f2a30', dark = d ? '#175650' : '#081a20';
  g.save(); g.translate(-48, 554);
  g.fillStyle = shade(g, d ? '#7d5a86' : '#8a5648', d ? '#5c3f66' : '#1c1526', 12, -12); g.beginPath(); g.moveTo(-8, -6); g.lineTo(8, -6); g.bezierCurveTo(12.6, -5, 13.2, -1, 10, 1.4); g.quadraticCurveTo(5, 2.9, 0, 1); g.quadraticCurveTo(-5, 2.9, -10, 1.4); g.bezierCurveTo(-13.2, -1, -12.6, -5, -8, -6); g.fill();
  g.rotate(-0.13); g.save(); g.translate(0, lift * 0.5);
  limb(g, [[-8.8, -23], [-13.6, -11], [-8.6, -5]], 6, 4.6, shade(g, mix(near, dark, 0.35), mix(far, dark, 0.35), 0, -14)); limb(g, [[8.8, -23], [12.6, -12], [8.4, -5]], 6, 4.6, shade(g, near, mix(near, dark, 0.35), 14, 4));
  g.fillStyle = shade(g, near, far, 11, -12); g.beginPath(); g.moveTo(-3.4, -29.4); g.bezierCurveTo(-6.6, -28.6, -10.6, -28, -11.4, -24.6); g.bezierCurveTo(-11.4, -19, -8.8, -13, -8, -8); g.lineTo(-8.8, -3); g.quadraticCurveTo(0, -1.2, 8.8, -3); g.lineTo(8, -8); g.bezierCurveTo(8.8, -13, 11.4, -19, 11.4, -24.6); g.bezierCurveTo(10.6, -28, 6.6, -28.6, 3.4, -29.4); g.closePath(); g.fill();
  g.strokeStyle = d ? 'rgba(10,60,55,.5)' : 'rgba(2,12,16,.55)'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(-8.2, -7.4); g.quadraticCurveTo(0, -5.8, 8.2, -7.4); g.stroke();
  g.fillStyle = shade(g, d ? '#d79a70' : '#e89a62', d ? '#ad7350' : '#2f1d1e', 4, -4); g.beginPath(); g.moveTo(-3, -36); g.lineTo(3, -36); g.lineTo(3.8, -28); g.lineTo(-3.8, -28); g.closePath(); g.fill();
  // hood lying on the shoulders
  g.fillStyle = shade(g, mix(near, dark, 0.22), mix(far, dark, 0.3), 8, -8); g.beginPath(); g.moveTo(-7, -28.4); g.quadraticCurveTo(-5, -31.6, 0, -31.6); g.quadraticCurveTo(5, -31.6, 7, -28.4); g.quadraticCurveTo(4.4, -21.4, 0, -20.6); g.quadraticCurveTo(-4.4, -21.4, -7, -28.4); g.fill();
  g.restore();
  g.save(); g.translate(0, lift * 0.75 - 32 + 1.4); g.rotate(-0.14); g.translate(0, 32);
  const hair = shade(g, d ? '#7a4a2b' : '#d47a35', d ? '#4d2c1b' : '#24140f', 7, -7);
  g.fillStyle = shade(g, d ? '#d79a70' : '#e89a62', d ? '#ad7350' : '#2f1d1e', 6, -6); g.beginPath(); g.ellipse(-6.4, -38, 1.2, 1.9, 0.1, 0, TAU); g.ellipse(6.4, -38, 1.2, 1.9, -0.1, 0, TAU); g.fill();
  g.fillStyle = hair; g.beginPath(); g.moveTo(0, -48.4); g.bezierCurveTo(5, -48.4, 7.2, -44.6, 6.8, -40); g.bezierCurveTo(6.6, -35.6, 4.4, -32.6, 0, -32.4); g.bezierCurveTo(-4.4, -32.6, -6.6, -35.6, -6.8, -40); g.bezierCurveTo(-7.2, -44.6, -5, -48.4, 0, -48.4); g.fill();
  // ponytail, over a shadow so it reads against the hair
  const tail = (o) => { g.beginPath(); g.moveTo(-1.8, -42 + o); g.bezierCurveTo(-4.6, -36, -4, -28, -0.6, -21.6 + o); g.bezierCurveTo(3.6, -27, 4.4, -36, 1.8, -42 + o); g.closePath(); g.fill(); };
  g.fillStyle = d ? 'rgba(40,20,10,.4)' : 'rgba(10,4,4,.5)'; g.save(); g.translate(-0.9, 0.5); tail(0.6); g.restore(); g.fillStyle = shade(g, d ? '#8d5936' : '#e58a40', d ? '#5c3721' : '#301b13', 4, -4); tail(0);
  g.fillStyle = d ? '#ffcf5c' : '#ffd36b'; g.beginPath(); g.roundRect(-2.4, -43.2, 4.8, 2.3, 1.1); g.fill();
  g.restore(); g.restore();
}
// A small copy of the real Last App home page, on a 100 x 200 screen.
function appScreen(g, day) {
  const box = (x, y, w, h, r, f) => { g.fillStyle = f; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
  const say = (txt, x, y, size, f, w = 800) => { g.font = `${w} ${size}px LA`; g.textAlign = 'left'; g.fillStyle = f; g.fillText(txt, x, y); };
  const poly = (p) => { g.beginPath(); p.forEach(([x, y], n) => (n ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); };
  const q = g.createLinearGradient(0, 0, 100, 200); q.addColorStop(0, '#b9f0d6'); q.addColorStop(0.38, '#fdf6ec'); q.addColorStop(0.68, '#dfe9ff'); q.addColorStop(1, '#ffdcd6'); box(0, 0, 100, 200, 0, q);
  box(35, 5, 30, 8, 4, '#0b1210'); say(day ? 'Good morning' : 'Good evening', 7, 30, 12.4, '#0b1a15');
  const red = g.createLinearGradient(0, 38, 0, 72); red.addColorStop(0, '#ff6a6e'); red.addColorStop(1, '#dd3238'); box(6, 38, 88, 33, 9, red);
  box(11, 45.5, 18, 18, 5, '#ffffff'); g.fillStyle = '#e03a40'; g.fillRect(18, 48.8, 4, 11.4); g.fillRect(14.3, 52.5, 11.4, 4); say('Someone\u2019s hurt', 33, 57.3, 7.6, '#ffffff');
  box(6, 77, 88, 20, 10, '#0b6b4f'); box(7.4, 78.4, 85.2, 17.2, 8.6, '#ffffff'); say('Ask anything', 15, 90, 8.2, '#33443d', 600); g.fillStyle = '#0b6b4f'; g.beginPath(); g.arc(84, 87, 6.8, 0, TAU); g.fill(); g.fillStyle = '#ffffff'; poly([[84, 82.8], [87.4, 86.8], [85, 86.8], [85, 90.8], [83, 90.8], [83, 86.8], [80.6, 86.8]]);
  const icon = [
    (x, y) => poly([[x + 1.4, y - 5.4], [x - 4, y + 1], [x - 0.6, y + 1], [x - 1.4, y + 5.4], [x + 4, y - 1.2], [x + 0.6, y - 1.2]]), // power
    (x, y) => { g.beginPath(); g.moveTo(x, y - 5.6); g.bezierCurveTo(x + 5.6, y + 0.6, x + 4, y + 5, x, y + 5); g.bezierCurveTo(x - 4, y + 5, x - 5.6, y + 0.6, x, y - 5.6); g.fill(); }, // water
    (x, y) => { g.beginPath(); g.arc(x - 2.8, y + 1, 2.7, 0, TAU); g.arc(x + 0.6, y - 1.4, 3.7, 0, TAU); g.arc(x + 3.8, y + 1.2, 2.5, 0, TAU); g.rect(x - 2.8, y, 6.6, 3.7); g.fill(); }, // storm
    (x, y) => { g.beginPath(); g.roundRect(x - 1.5, y - 5.6, 3, 9, 1.5); g.moveTo(x + 3, y + 3); g.arc(x, y + 3, 3, 0, TAU); g.fill(); }, // heat
    (x, y) => { poly([[x, y - 5.4], [x + 5.4, y], [x + 3.8, y], [x + 3.8, y + 4.8], [x - 3.8, y + 4.8], [x - 3.8, y], [x - 5.4, y]]); }, // shelter
    (x, y) => { for (let n = 0; n < 3; n++) { g.save(); g.translate(x, y); g.rotate(n * TAU / 6); g.fillRect(-1.3, -5.4, 2.6, 10.8); g.restore(); } }, // emergency
  ];
  [['#8a6bff', '#5f3fe0'], ['#4d9bff', '#1f68e0'], ['#2ec4a6', '#108a74'], ['#ffc043', '#ee9410'], ['#ff8f56', '#ea5a22'], ['#ff7078', '#dc343c']].forEach(([a, b], n) => {
    const x = 6 + (n % 3) * 30.2, y = 103 + (n > 2 ? 32.5 : 0); box(x, y, 27.6, 29.5, 7, '#ffffff'); const c = g.createLinearGradient(0, y + 4, 0, y + 21); c.addColorStop(0, a); c.addColorStop(1, b); box(x + 5, y + 3.8, 17.6, 17.6, 5.4, c); box(x + 6.8, y + 24, 14, 2.2, 1.1, '#5d6d66'); g.fillStyle = '#ffffff'; icon[n](x + 13.8, y + 12.6);
  });
  box(9, 173, 82, 18, 9, '#ffffff'); box(11, 175, 20, 14, 7, '#cfeadd'); g.save(); g.fillStyle = '#0b6b4f'; icon[4](21, 182); g.fillStyle = '#22332c'; icon[5](41, 182); g.fillRect(56, 178, 9.6, 8.4); g.fillStyle = '#ffffff'; g.fillRect(58.8, 178, 0.9, 8.4); g.fillRect(62, 178, 0.9, 8.4); g.strokeStyle = '#22332c'; g.lineWidth = 1.7; g.beginPath(); g.arc(79, 181, 3.4, 0, TAU); g.moveTo(81.5, 183.5); g.lineTo(84, 186); g.stroke(); g.restore();
}
// Sizes come from life: a grown-up's head is about 15 units across here, so a phone is about
// 9 by 19, a finger under 2 thick, and a thumb a bit over 5 long.
function phone(g, a, t) { // held up between the two of them, screen toward us
  const k = clamp((1 - a) / 0.7), skin = mix('#e2a077', '#d99d73', k), deep = mix('#a9663f', '#b57850', k), near = mix('#f3a23a', '#e9b04a', k), far = mix('#33241f', '#b97b25', k);
  // the forearm reaches forward from the elbow, so it is mostly hidden behind the upper arm
  limb(g, [[-74.4, 541.2], [-69.6, 536], [-73.4, 528]], 5.4, 5.4, shade(g, mix(near, far, 0.3), mix(near, far, 0.6), -68, -78));
  const W = 4.9, H = 10.2; g.save(); g.translate(-75.2, 514.4); g.rotate(0.04);
  g.globalCompositeOperation = 'lighter'; glow(g, 0, 0, 34, '#c4f2dd', 0.42 * a); g.globalCompositeOperation = 'source-over';
  const cloth = g.createLinearGradient(0, 4, 0, 16); cloth.addColorStop(0, skin); cloth.addColorStop(1, mix(skin, deep, 0.45));
  // behind the phone: wrist and palm
  g.fillStyle = cloth; g.beginPath(); g.moveTo(-1.9, 14.7); g.bezierCurveTo(-2.2, 13.6, -4.6, 12.4, -5, 9.4); g.lineTo(-4.4, 2); g.lineTo(4.4, 2); g.lineTo(5.4, 9); g.bezierCurveTo(5, 11.6, 3.4, 12.8, 3, 14.7); g.closePath(); g.fill();
  // the ends of the fingers, wrapping round from behind
  const tips = [[2.4, 1.5, 0.13], [4.4, 1.5, 0.05], [6.3, 1.1, -0.04]]; // tucked behind the shoulder from here
  g.fillStyle = '#0b1210'; g.beginPath(); g.roundRect(-W, -H, W * 2, H * 2, 1.75); g.fill(); g.strokeStyle = 'rgba(190,215,210,.6)'; g.lineWidth = 0.22; g.stroke();
  g.save(); g.beginPath(); g.roundRect(-W + 0.42, -H + 0.42, W * 2 - 0.84, H * 2 - 0.84, 1.4); g.clip(); g.translate(-W + 0.42, -H + 0.42); g.scale((W * 2 - 0.84) / 100, (H * 2 - 0.84) / 200); appScreen(g, k > 0.5); g.restore();
  for (const [y, reach, turn] of tips) { g.save(); g.translate(-W, y); g.rotate(turn); g.fillStyle = deep; g.beginPath(); g.roundRect(-0.95, -0.82, 0.95 + reach, 1.86, 0.9); g.fill(); g.fillStyle = skin; g.beginPath(); g.roundRect(-0.95, -0.92, 0.95 + reach, 1.7, 0.85); g.fill(); g.restore(); }
  // the thumb: one line from the wrist, up the edge, bending in to touch the glass
  const thumb = () => { g.beginPath(); g.moveTo(3, 14.7); g.bezierCurveTo(3.4, 12.8, 5.6, 11.4, 6.15, 8.6); g.bezierCurveTo(6.5, 6.5, 6, 5, 4.9, 3.5); g.bezierCurveTo(4.3, 2.65, 3.1, 2.95, 3.15, 4); g.bezierCurveTo(3.25, 5.3, 4.2, 6.2, 4, 7.8); g.bezierCurveTo(3.8, 9.4, 2.4, 10.2, 1.4, 11.4); g.lineTo(0.6, 14.7); g.closePath(); };
  g.save(); g.beginPath(); g.roundRect(-W, -H, W * 2, H * 2, 1.75); g.clip(); g.translate(-0.4, 0.3); g.fillStyle = 'rgba(30,12,6,.32)'; thumb(); g.fill(); g.restore();
  g.fillStyle = cloth; thumb(); g.fill();
  g.fillStyle = mix('#f2c4a4', '#eec09e', k); g.save(); g.translate(4.35, 4.15); g.rotate(-0.55); g.beginPath(); g.roundRect(-0.5, -0.75, 1, 1.35, 0.48); g.fill(); g.restore();
  g.restore();
  g.save(); g.translate(-74, 528.8); g.rotate(-0.12); g.fillStyle = mix('#a9682a', '#b87d2a', k); g.beginPath(); g.roundRect(-3.2, -1, 6.5, 2.5, 1); g.fill(); g.restore();
}
// The near upper arm: down from the shoulder to a bent elbow. It passes in front of the phone.
function upperArm(g, s) {
  const d = s === 2, near = d ? '#e9b04a' : '#f3a23a', far = d ? '#b97b25' : '#33241f';
  limb(g, [[-79.7, 520.8], [-72.2, 528.6], [-75.2, 541.4]], 9.4, 5.6, shade(g, near, far, -75, -111));
  g.strokeStyle = d ? '#94641c' : '#5a3a22'; g.lineWidth = 0.85; g.lineCap = 'round'; g.beginPath(); g.moveTo(-82, 526); g.quadraticCurveTo(-79.6, 529.4, -79, 533.4); g.stroke();
}
// The other hand, resting on the log with the fingers over the bark.
function restHand(g, d) {
  const skin = d ? '#d39a70' : '#80503c', deep = d ? '#a86f49' : '#4a2a22';
  g.fillStyle = skin; g.beginPath(); g.moveTo(-19.3, -7); g.bezierCurveTo(-20.4, -4.6, -21, -3, -20.9, -0.6); g.lineTo(-14.9, -0.6); g.bezierCurveTo(-14.8, -3, -15, -5, -15.4, -7); g.closePath(); g.fill();
  g.save(); g.translate(-15.2, -3.4); g.rotate(-0.5); g.beginPath(); g.roundRect(-0.9, 0, 1.75, 4.6, 0.87); g.fill(); g.restore();
  [[-20.9, 2.5, 0.12], [-19.35, 3.5, 0.05], [-17.8, 3.7, 0], [-16.3, 3, -0.06]].forEach(([x, l, r]) => { g.save(); g.translate(x + 0.75, -1.4); g.rotate(r); g.fillStyle = deep; g.beginPath(); g.roundRect(-0.85, 0, 1.75, l + 1.55, 0.87); g.fill(); g.fillStyle = skin; g.beginPath(); g.roundRect(-0.85, -0.4, 1.5, l + 1.7, 0.75); g.fill(); g.restore(); });
}
function dog(g, s, t) {
  const d = s === 2, near = d ? '#e2a458' : '#ffa94a', far = d ? '#b87632' : '#3a2119';
  g.save(); g.translate(50, 565);
  g.fillStyle = d ? 'rgba(5,30,20,.35)' : 'rgba(0,0,0,.4)'; g.beginPath(); g.ellipse(2, 1, 21, 4, 0, 0, TAU); g.fill();
  const col = shade(g, near, far, -14, 15);
  // tail, always wagging a little
  const wag = Math.sin(t * beat(7.5)) * 0.3 * (0.55 + 0.45 * Math.sin(t * beat(0.8))); g.save(); g.translate(9, -4); g.rotate(wag); g.strokeStyle = col; g.lineCap = 'round'; g.lineWidth = 5.4; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(12, 0, 17, -11); g.stroke(); g.restore();
  g.fillStyle = col; g.beginPath(); g.moveTo(-14, 0); g.bezierCurveTo(-18, -12, -10, -21, -8, -33); g.quadraticCurveTo(0, -39, 8, -33); g.bezierCurveTo(10, -21, 18, -12, 14, 0); g.quadraticCurveTo(0, 3, -14, 0); g.fill();
  g.fillStyle = d ? '#d9423a' : '#e0503a'; g.beginPath(); g.roundRect(-8.2, -35.4, 16.4, 3.4, 1.6); g.fill();
  const tilt = Math.sin(t * beat(0.7)) * 0.07 + smooth(span(Math.sin(t * beat(0.42) + 1), 0.75, 0.95)) * 0.22;
  g.translate(0, -35); g.rotate(tilt); g.fillStyle = shade(g, near, far, -11, 12);
  g.beginPath(); g.ellipse(0, -8, 9.8, 9.2, 0, 0, TAU); g.fill();
  g.fillStyle = shade(g, mix(near, '#8a4a1c', 0.45), mix(far, '#1a0d0a', 0.4), -13, 13); const flick = Math.max(0, Math.sin(t * beat(1.9)) - 0.93) * 3;
  for (const k of [-1, 1]) { g.save(); g.scale(k, 1); g.translate(7.4, -14); g.rotate(k > 0 ? -flick : 0); g.beginPath(); g.moveTo(-3, -1); g.bezierCurveTo(3, -4, 7.4, 2, 6.2, 11.5); g.bezierCurveTo(4.5, 15, 0, 11, -1.2, 5); g.closePath(); g.fill(); g.restore(); }
  g.restore();
}
function tongue(g, x, y, h, w, t, seed, fill) {
  const L = [], Rr = [], n = 16;
  for (let i = 0; i <= n; i++) { const u = i / n, W = w * Math.pow(u + 0.03, 0.42) * Math.pow(1 - u, 0.82) * 1.55; const sw = (noise(t * 2.6 + seed - u * 1.7) * 0.75 + noise(t * 5.3 + seed * 2 - u * 3) * 0.3) * h * 0.15 * Math.pow(u, 1.35); L.push([x + sw - W, y - h * u]); Rr.push([x + sw + W, y - h * u]); }
  g.fillStyle = fill; g.beginPath(); g.moveTo(L[0][0], L[0][1]);
  const curve = (p) => { for (let i = 1; i < p.length - 1; i++) g.quadraticCurveTo(p[i][0], p[i][1], (p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2); g.lineTo(p.at(-1)[0], p.at(-1)[1]); };
  curve(L); curve(Rr.reverse()); g.quadraticCurveTo(x, y + w * 0.7, L[0][0], L[0][1]); g.fill();
}
function fire(g, t, k, part) { // part: 'logs' or 'flame' for just that, else both
  const { x, y } = FIRE;
  if (part !== 'flame') { g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(x, y + 11, 31, 5.5, 0, 0, TAU); g.fill(); }
  const flick = 1 + noise(t * 6) * 0.07, h = 60 * k * flick;
  const grad = (a, b, c, H) => { const q = g.createLinearGradient(0, y - H, 0, y + 6); q.addColorStop(0, a); q.addColorStop(0.5, b); q.addColorStop(1, c); return q; };
  if (k > 0.02 && part !== 'logs') {
    const o = grad('#ffb63f', '#ff7e22', '#dd3d12', h);
    tongue(g, x - 8.5, y + 2, h * 0.66, 8.6, t, 11, o); tongue(g, x + 9, y + 2, h * 0.58, 8, t, 23, o); tongue(g, x, y + 3, h, 14, t, 5, o);
    const m = grad('#ffe08a', '#ffbb4a', '#ff8a28', h * 0.7); tongue(g, x - 5, y + 3, h * 0.42, 5.4, t, 31, m); tongue(g, x + 2, y + 3, h * 0.66, 8.6, t, 7, m);
    tongue(g, x, y + 3, h * 0.38, 5, t, 9, grad('#fffef2', '#fff4c4', '#ffdc7a', h * 0.4));
  }
  // the flame on its own has the logs cut out of it, so it can be laid over a picture of them
  if (part === 'flame') g.globalCompositeOperation = 'destination-out';
  for (const f of [-1, 1]) { g.save(); g.translate(x, y + 6); g.rotate(f * 0.22); const q = g.createLinearGradient(0, -5, 0, 5); q.addColorStop(0, '#b9773f'); q.addColorStop(1, '#4b2c1a'); g.fillStyle = q; g.beginPath(); g.roundRect(-25, -4.4, 50, 8.8, 4.4); g.fill(); g.fillStyle = '#e8b879'; g.beginPath(); g.ellipse(f * -22, 0, 3, 4, 0, 0, TAU); g.fill(); g.strokeStyle = '#8a5a30'; g.lineWidth = 0.8; g.beginPath(); g.ellipse(f * -22, 0, 1.4, 2, 0, 0, TAU); g.stroke(); g.restore(); }
}

// ---------- sky things ----------
const STARS = (() => { const r = rng(77); return Array.from({ length: 520 }, () => ({ x: r() * 660 - 330, y: r() * 470 - 40, m: Math.pow(r(), 3.2), p: r() * TAU, s: 0.6 + r() * 1.8, w: r() })); })();
function paintMilky(g) {
  const r = rng(5), gauss = () => (r() + r() + r() + r() - 2) / 2; g.save(); g.translate(20, 175); g.rotate(-0.92);
  g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 210; i++) { const x = r() * 760 - 380, y = gauss() * 74; glow(g, x, y, 26 + r() * 48, ['#5f8fc4', '#8b86c9', '#c79ab8', '#77b6c4'][(r() * 4) | 0], 0.05); }
  for (let i = 0; i < 60; i++) glow(g, gauss() * 300, gauss() * 26, 16 + r() * 26, '#ffe3c4', 0.05);
  g.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 70; i++) { const x = r() * 700 - 350; glow(g, x, noise(x * 0.013) * 24 + gauss() * 10, 12 + r() * 20, '#000000', 0.26, 0.6); }
  g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 2600; i++) { const x = r() * 800 - 400, y = gauss() * 88; g.fillStyle = `rgba(${215 + r() * 40},${225 + r() * 30},255,${0.12 + Math.pow(r(), 3) * 0.7})`; const z = 0.35 + r() * 0.5; g.beginPath(); g.arc(x, y, z, 0, TAU); g.fill(); }
  g.restore();
}
// Star pictures: [label, centre x, centre y, points, lines]
const CON = [
  { name: 'First aid', x: -106, y: 146, p: [[-11, -34], [11, -34], [11, -11], [34, -11], [34, 11], [11, 11], [11, 34], [-11, 34], [-11, 11], [-34, 11], [-34, -11], [-11, -11]], e: 'loop' },
  { name: 'Clean water', x: 104, y: 146, p: [[0, -40], [15, -15], [25, 8], [18, 28], [0, 36], [-18, 28], [-25, 8], [-15, -15]], e: 'loop' },
  { name: 'Shelter', x: 0, y: 246, p: [[0, -32], [42, 30], [13, 30], [0, 2], [-13, 30], [-42, 30]], e: 'loop' },
  { name: 'Fire', x: -122, y: 322, p: [[2, -38], [20, -10], [25, 12], [14, 32], [-6, 35], [-22, 22], [-24, 2], [-12, -12], [-6, -2]], e: 'loop' },
  { name: 'Offline maps', x: 118, y: 322, p: [[-36, -22], [-12, -31], [12, -22], [36, -31], [36, 22], [12, 31], [-12, 22], [-36, 31]], e: 'loop', extra: [[1, 6], [2, 5]] },
];
let seq = 0; CON.forEach((c, i) => { c.at = i * 0.42; c.id = p => i * 20 + p; c.edges = c.p.map((_, j) => [j, (j + 1) % c.p.length]).concat(c.extra || []); });

// ---------- where the camera is, and what is happening, on each of the four pages ----------
const PAGES = [
  { hy: 398, hs: 1.24, ty: 566, ts: 1.22, ly: 300, ls: 1.5, tod: 1, star: 1, milky: 0.85, fire: 0, con: 0, sun: 0, mist: 0 },
  { hy: 376, hs: 0.95, ty: 497, ts: 0.62, ly: 0, ls: 1, tod: 1, star: 1, milky: 1, fire: 1, con: 0, sun: 0, mist: 0.12 },
  { hy: 440, hs: 0.95, ty: 552, ts: 0.62, ly: 40, ls: 1, tod: 1, star: 0.8, milky: 0.5, fire: 1, con: 1, sun: 0, mist: 0 },
  { hy: 384, hs: 1.02, ty: 500, ts: 0.65, ly: 2, ls: 1.03, tod: 2, star: 0, milky: 0, fire: 0.72, con: 0, sun: 1, mist: 1 },
];
const MOVE = [2.4, 2.5, 3, 4.4];
const COPY = [
  { h: ['When the', 'lights go out'], b: ['No power. No signal. No internet.', 'Last App still works.'], cta: 'Get started' },
  { h: ['Your guide', 'stays on'], b: ['It lives on your phone, so it opens', 'with no signal and no Wi-Fi.'], cta: 'Next' },
  { h: ['Help for whatever', 'comes next'], b: ['Calm, clear steps you can follow.'], cta: 'Next' },
  { h: ['Ready for', 'anything'], b: ['A few quick questions, then it’s', 'set up for you and where you live.'], cta: 'Let’s get you set up' },
];

class Film {
  constructor(canvas) { this.cv = canvas; this.g = canvas.getContext('2d', { alpha: false }); this.go = [{ page: 0, at: -99 }]; this.from = null; }
  build(res) {
    R = res; const three = (x, y, w, h, f) => [0, 1, 2].map((s) => bake(x, y, w, h, (g) => f(g, s)));
    const pf = [[-250, 292, 120, 110], [-150, 262, 110, 90], [-52, 236, 100, 92], [38, 268, 90, 80], [118, 246, 90, 110], [232, 274, 110, 120], [320, 290, 90, 90]];
    const pm = [[-300, 316, 90, 100], [-190, 306, 100, 84], [-104, 330, 70, 60], [70, 328, 80, 76], [172, 300, 96, 100], [290, 312, 90, 80]];
    const L = this.L = {};
    L.far = three(-350, 215, 700, 188, (g, s) => mountains(g, pf, 13, T.far[s], T.farSnow[s], 1, s !== 0));
    L.mid = three(-350, 280, 700, 123, (g, s) => mountains(g, pm, 11, T.mid[s], T.midSnow[s], 2, s !== 0));
    L.near = three(-350, 325, 700, 78, (g, s) => {
      const q = g.createLinearGradient(0, 340, 0, 402); q.addColorStop(0, T.near[s][0]); q.addColorStop(1, T.near[s][1]); g.fillStyle = q;
      const top = (x) => 374 - 14 * Math.exp(-Math.pow((x - 145) / 60, 2)) - 12 * Math.exp(-Math.pow((x + 200) / 80, 2)) + noise(x * 0.03) * 6;
      g.beginPath(); g.moveTo(-350, 403); const r = rng(3); for (let x = -350; x < 350; x += 3.2) { const y = top(x), h = 4 + r() * 7; g.lineTo(x, y); g.lineTo(x + 1.6, y - h); } g.lineTo(350, 403); g.fill(); phoneMast(g, s);
    });
    L.town = three(-350, 325, 700, 80, paintTown);
    L.lake = three(-350, 402, 700, 330, (g, s) => { const q = g.createLinearGradient(0, 402, 0, 600); T.lake[s].forEach((c, i) => q.addColorStop(i / 2, c)); g.fillStyle = q; g.fillRect(-350, 402, 700, 330); });
    // Trees along our side of the lake
    L.trees = three(-350, 320, 700, 560, (g, s) => {
      const r = rng(12), top = (x) => 572 + noise(x * 0.012 + 2) * 7 - Math.pow(Math.abs(x) / 190, 2) * 14;
      for (let i = 0; i < 64; i++) { const x = r() * 690 - 345, e = Math.pow(clamp(Math.abs(x) / 185), 1.7); pine(g, x, top(x) + 8, 24 + e * 78 + r() * 22, T.pineA[s], i + 50); }
      const q = g.createLinearGradient(0, 560, 0, 700); q.addColorStop(0, T.pineB[s]); q.addColorStop(1, mix(T.pineB[s], '#02060c', 0.5)); g.fillStyle = q;
      g.beginPath(); g.moveTo(-350, 880); for (let x = -350; x <= 350; x += 5) g.lineTo(x, top(x) + 6); g.lineTo(350, 880); g.fill();
      for (const [x, h] of [[-196, 205], [-168, 150], [-222, 235], [186, 190], [212, 225], [160, 118], [-140, 98], [252, 240], [-262, 240]]) pine(g, x, 604, h, T.pineB[s], x + 400);
    });
    L.pines = three(-345, 330, 690, 215, (g, s) => paintHillPines(g, s, false));
    L.hill = three(-345, 480, 690, 520, (g, s) => paintHill(g, s, false));
    L.cabin = three(60, 415, 125, 95, paintCabin);
    L.bench = three(-135, 540, 120, 34, paintBench);
    const mask = (g, x, y, r) => { g.globalCompositeOperation = 'destination-in'; g.save(); g.translate(x, y); const q = g.createRadialGradient(0, 0, 0, 0, 0, r); q.addColorStop(0, 'rgba(0,0,0,1)'); q.addColorStop(0.3, 'rgba(0,0,0,.72)'); q.addColorStop(0.65, 'rgba(0,0,0,.22)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(-600, -600, 1200, 1200); g.restore(); };
    L.hillLit = bake(-230, 480, 460, 260, (g) => { paintHill(g, 1, true); mask(g, 0, 556, 200); });
    L.pinesLit = bake(-345, 330, 690, 215, (g) => { paintHillPines(g, 1, true); mask(g, 0, 530, 290); });
    L.milky = bake(-345, -60, 690, 520, paintMilky, Math.min(R, 2));
    const r = rng(9); this.grain = document.createElement('canvas'); this.grain.width = this.grain.height = 256; const gg = this.grain.getContext('2d'), im = gg.createImageData(256, 256);
    for (let i = 0; i < im.data.length; i += 4) { const v = r() < 0.5 ? 0 : 255; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = r() * 8; } gg.putImageData(im, 0, 0);
    this.puff = bake(-32, -32, 64, 64, (g) => glow(g, 0, 0, 32, '#ffffff', 1), 1);
  }
  start(t) { this.t0 = t; this.page = 0; this.at = t - 99; this.from = { ...PAGES[0] }; this.prev = 0; }
  to(page, t) { if (page < 0 || page > 3 || page === this.page) return; this.from = this.params(t); this.prev = this.page; this.page = page; this.at = t; if (this.t0 > t - 6) this.t0 = t - 6; }
  params(t) {
    const a = this.from, b = PAGES[this.page], k = inOut(span(t - this.at, 0, MOVE[this.page])), o = {};
    for (const n in b) o[n] = lerp(a[n], b[n], k);
    if (this.page === 1) o.fire = lerp(a.fire, b.fire, outCubic(span(t - this.at, 1.1, 2.3)));
    if (this.page === 2) o.con = 1; else o.con = a.con * (1 - span(t - this.at, 0, 1.1));
    return o;
  }
  two(g, L, tod) { const i = Math.min(1, Math.floor(tod)), f = tod - i; const p = g.globalAlpha; if (f < 1) { g.globalAlpha = p < 1 ? p * (1 - f) : 1; put(g, L[i]); } if (f > 0) { g.globalAlpha = p * f; put(g, L[i + 1]); } g.globalAlpha = p; }
  draw(t) {
    const g = this.g, W = this.cv.width, H = this.cv.height, fit = Math.max(H / 844, W / 640), half = W / fit / 2;
    const P = this.params(t), L = this.L, s0 = t - this.t0; // seconds since the film began
    // Page one plays by itself: dusk, the lights go, the stars come out.
    const out0 = 1.9, night = smooth(span(s0, out0 + 0.3, out0 + 2.9)), tod = P.tod <= 1 ? night : P.tod, dayK = clamp(tod - 1);
    const starA = P.star * smooth(span(s0, out0 + 0.8, out0 + 3.4)), milkA = P.milky * smooth(span(s0, out0 + 1.2, out0 + 4.4));
    const push = 1 + 0.02 * smooth(span(s0, 0, 7)) * (1 - span(P.hs, 1.24, 0.95));
    g.setTransform(fit, 0, 0, fit, W / 2, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    const drift = Math.sin(t * beat(0.16)) * (APP ? 0.9 : 2.2); // the camera is never perfectly still
    // sky
    const q = g.createLinearGradient(0, 0, 0, P.hy); for (let i = 0; i < 5; i++) q.addColorStop([0, 0.32, 0.6, 0.84, 1][i], tod <= 1 ? mix(SKY[0][i], SKY[1][i], tod) : mix(SKY[1][i], SKY[2][i], dayK));
    g.fillStyle = q; g.fillRect(-half, 0, half * 2, 844);
    // first light: a band of rose and amber before the sun itself, so night never turns gray
    if (dayK > 0 && dayK < 1) { const f = Math.sin(Math.PI * dayK); g.globalCompositeOperation = 'screen'; glow(g, -7, P.hy, 330, '#ff6f4e', 0.75 * f, 0.62); glow(g, -7, P.hy - 40, 420, '#7a3f8e', 0.55 * f, 0.8); g.globalCompositeOperation = 'source-over'; }
    const skyY = (P.hy - 398) * 0.5;
    g.save(); g.translate(drift * 0.15, skyY);
    if (milkA > 0.01) { g.globalAlpha = milkA; g.globalCompositeOperation = 'lighter'; put(g, L.milky); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; }
    if (starA > 0.01) for (const s of STARS) { // each star arrives in its own time
      const on = clamp(starA * 1.9 - s.w * 0.9); if (!on) continue;
      const a = on * (0.35 + s.m * 0.65) * (0.72 + 0.28 * Math.sin(t * beat(s.s * 1.7) + s.p)) * (1 - span(s.y, 300, 400) * 0.8), z = 0.55 + s.m * 1.25;
      g.fillStyle = `rgba(${s.w > 0.8 ? '255,226,196' : '226,238,255'},${a})`; g.beginPath(); g.arc(s.x, s.y, z, 0, TAU); g.fill();
      if (s.m > 0.62) { glow(g, s.x, s.y, 9, '#bcd8ff', a * 0.4); g.strokeStyle = `rgba(230,242,255,${a * 0.55})`; g.lineWidth = 0.5; const l = 5 * s.m * (0.8 + 0.2 * Math.sin(t * 2 + s.p)); g.beginPath(); g.moveTo(s.x - l, s.y); g.lineTo(s.x + l, s.y); g.moveTo(s.x, s.y - l); g.lineTo(s.x, s.y + l); g.stroke(); }
    }
    // one shooting star, a little after the fire is lit
    if (this.page === 1) { const u = span(t - this.at, 3.5, 4.25); if (u > 0 && u < 1) { const x = -120 + u * 210, y = 96 + u * 74, a = Math.sin(u * Math.PI); const m = g.createLinearGradient(x, y, x - 74, y - 26); m.addColorStop(0, `rgba(255,255,255,${a})`); m.addColorStop(1, 'rgba(255,255,255,0)'); g.strokeStyle = m; g.lineWidth = 1.7; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 74, y - 26); g.stroke(); glow(g, x, y, 10, '#ffffff', a * 0.8); } }
    g.restore();

    // everything out at the horizon shares one scale and one waterline
    const far = (k, f) => { g.save(); g.translate(drift * k, P.hy); const s = lerp(1, P.hs * push, 0.45 + k * 0.55); g.scale(s, s); g.translate(0, -402); f(); g.restore(); };
    // the sun comes up in the gap between the mountains
    if (P.sun > 0) { const up = outCubic(P.sun), sy = lerp(404, 291, up); far(0.1, () => { g.globalCompositeOperation = 'screen'; glow(g, -7, sy, 300, '#ff9a48', 0.6 * P.sun); glow(g, -7, sy, 110, '#ffdf9a', 0.85 * P.sun); g.globalCompositeOperation = 'source-over'; if (this.noSun) return; g.fillStyle = `rgba(255,244,205,${span(P.sun, 0.3, 0.7)})`; g.beginPath(); g.arc(-7, sy, 27, 0, TAU); g.fill(); }); }
    far(0.15, () => this.two(g, L.far, tod));
    if (P.sun > 0) far(0.1, () => { g.globalCompositeOperation = 'screen'; glow(g, -7, 310, 130, '#ffb35e', 0.45 * P.sun); g.globalCompositeOperation = 'source-over'; });
    far(0.25, () => this.two(g, L.mid, tod));
    if (P.mist > 0.01) far(0.3, () => this.mist(g, t, 366, 26, P.mist * lerp(0.35, 0.8, dayK), dayK));
    far(0.4, () => this.two(g, L.near, tod));

    far(0.5, () => {
      const alive = (k, x) => { // the wave: right to left across town, each light stutters once
        const at = out0 + (300 - x) / 600 * 1.7 + k * 0.28; if (s0 >= at + 0.2) return 0; if (s0 < at) return 1; const u = (s0 - at) / 0.2; return u < 0.35 ? 0.15 : u < 0.6 ? 0.8 : 0.25;
      };
      const litAll = 1 - span(s0, out0 + 0.2, out0 + 1.9);
      if (litAll > 0) { g.globalCompositeOperation = 'lighter'; const cx = lerp(-190, 0, litAll); glow(g, cx, 388, 235, '#ff9e4a', 0.42 * litAll, 0.42); glow(g, cx, 380, 120, '#ffc27a', 0.28 * litAll, 0.6); g.globalCompositeOperation = 'source-over'; }
      this.two(g, L.town, tod);
      const twk = (w) => 0.88 + 0.12 * Math.sin(t * 3 + w.k * 50);
      if (litAll > 0 || s0 < out0 + 2.4) {
        for (const w of TOWN.win) { const a = alive(w.k, w.x) * twk(w) * (w.back ? 0.78 : 1); if (a <= 0) continue; g.fillStyle = w.tone < 0.7 ? `rgba(255,214,130,${a})` : w.tone < 0.88 ? `rgba(255,170,92,${a})` : `rgba(214,236,255,${a})`; g.fillRect(w.x, w.y, w.w, w.h); }
        g.globalCompositeOperation = 'lighter'; for (const l of TOWN.lamps) glow(g, l.x, 399.5, 8, '#ffcf87', 0.8 * alive(l.k, l.x)); g.globalCompositeOperation = 'source-over';
        // the phone mast blinks, then goes with the rest
        const m = s0 < out0 + 1 ? 0.35 + 0.65 * Math.pow(Math.max(0, Math.sin(t * 3.4)), 2) : 0; if (m) { g.globalCompositeOperation = 'lighter'; glow(g, 145, 306, 11, '#ff4a3c', m); g.globalCompositeOperation = 'source-over'; g.fillStyle = `rgba(255,120,100,${m})`; g.beginPath(); g.arc(145, 306, 1.3, 0, TAU); g.fill(); }
      }
      // lake: the sky, the mountains upside down, then the lights
      this.two(g, L.lake, tod);
      g.save(); g.beginPath(); g.rect(-350, 403, 700, 330); g.clip();
      g.save(); g.translate(0, 804); g.scale(1, -0.86); g.translate(0, 64.3); g.globalAlpha = 0.3; this.two(g, L.far, tod); this.two(g, L.mid, tod); g.globalAlpha = 0.55; this.two(g, L.town, tod); g.restore(); g.globalAlpha = 1;
      g.globalCompositeOperation = 'lighter';
      if (s0 < out0 + 2.4) for (const l of TOWN.lamps.concat(TOWN.win.filter((_, i) => i % 6 === 0))) { const a = alive(l.k, l.x); if (a <= 0) continue; const len = 46 + l.k * 74; for (let i = 0; i < 9; i++) { const u = i / 9, y = 406 + u * len; g.fillStyle = `rgba(255,190,110,${a * 0.34 * (1 - u)})`; const w = 1.6 + u * 4.5; g.fillRect(l.x + Math.sin(t * 2.2 + i * 1.7 + l.k * 30) * (0.6 + u * 2.4) - w / 2, y, w, len / 9 * 0.34); } }
      if (P.sun > 0) for (let i = 0; i < 46; i++) { const u = i / 46, y = 404 + u * u * 150, w = (12 + u * 46) * (0.35 + 0.65 * Math.abs(Math.sin(t * (0.9 + hash(i)) + i * 2.1))); g.fillStyle = `rgba(255,226,150,${0.5 * P.sun * (1 - u * 0.6)})`; g.fillRect(-7 - w / 2 + noise(i * 3.3 + t * 0.5) * (4 + u * 12), y, w, 0.8 + u * 1.5); }
      for (let i = 0; i < 60; i++) { const u = hash(i + 3), y = 406 + u * u * 190, w = 14 + u * 60, x = (hash(i + 90) - 0.5) * 660 + Math.sin(t * 0.4 + i) * 8, a = (0.05 + 0.08 * Math.max(0, Math.sin(t * 0.9 + i * 1.3))) * lerp(1, 1.5, dayK); g.fillStyle = `rgba(190,215,240,${a})`; g.fillRect(x, y, w, 0.7 + u); }
      if (starA > 0.05) for (let i = 0; i < 70; i++) { const s = STARS[i * 5], y = 408 + hash(i) * 120; g.fillStyle = `rgba(214,232,255,${starA * 0.4 * Math.max(0, Math.sin(t * 1.6 + s.p))})`; g.fillRect(s.x - 1.2, y, 2.4, 0.7); }
      g.restore(); g.globalCompositeOperation = 'source-over';
    });
    if (P.mist > 0.01) far(0.6, () => this.mist(g, t * 1.3 + 40, 414, 20, P.mist * lerp(0.3, 0.75, dayK), dayK));

    // trees on our shore
    g.save(); g.translate(drift * 1.1, P.ty); g.scale(P.ts * push, P.ts * push); g.translate(0, -572); this.two(g, L.trees, tod); g.restore();

    // the hill
    if (P.ly < 292) {
      const flick = P.fire * (0.9 + noise(t * 7) * 0.07 + noise(t * 13) * 0.04), warm = flick * (1 - dayK * 0.85), s = tod > 1 ? 2 : 1;
      g.save(); g.translate(drift * 1.6, 560 + P.ly); g.scale(P.ls, P.ls); g.translate(0, -560);
      this.smoke(g, t, 146, 424, 0.2 * lerp(1, 1.7, dayK), 0.9);
      this.two(g, L.pines, tod); g.globalAlpha = clamp(warm); put(g, L.pinesLit); g.globalAlpha = 1;
      this.two(g, L.hill, tod); g.globalAlpha = clamp(warm); put(g, L.hillLit); g.globalAlpha = 1;
      this.two(g, L.cabin, tod);
      g.globalCompositeOperation = 'lighter'; const wn = (1 - dayK * 0.8) * (0.94 + noise(t * 3) * 0.06); glow(g, 101, 484, 30, '#ffa040', 0.42 * wn); glow(g, 144, 484, 30, '#ffa040', 0.42 * wn); glow(g, 122, 504, 60, '#ff9a3c', 0.22 * wn, 0.25);
      glow(g, 0, 536, 190, '#ff8a2c', 0.34 * warm); glow(g, 0, 530, 74, '#ffb04a', 0.5 * warm); g.globalCompositeOperation = 'source-over';
      if (dayK > 0) this.smoke(g, t, 0, 505, 0.2 * dayK, 1.1);
      fire(g, t, P.fire, this.noFlame && 'logs');
      this.two(g, L.bench, tod);
      const br = Math.sin(t * beat(1.5)) * 0.5;
      // Everyone is painted whole, once by firelight and once by daylight, and the two finished
      // pictures are blended. (Blending piece by piece would let you see through them.)
      const family = (g, s) => { phone(g, s === 2 ? 0.3 : 1, t); adult(g, s, br); upperArm(g, s); child(g, s, Math.sin(t * beat(1.9) + 1) * 0.5); dog(g, s, t); };
      if (dayK < 1) family(g, 1);
      if (dayK >= 1) family(g, 2);
      else if (dayK > 0) {
        const m = g.getTransform(), o = this.day || (this.day = document.createElement('canvas')), z = m.a, w = Math.ceil(240 * z), h = Math.ceil(125 * z); if (o.width !== w || o.height !== h) { o.width = w; o.height = h; }
        const q = o.getContext('2d'); q.setTransform(1, 0, 0, 1, 0, 0); q.clearRect(0, 0, w, h); q.setTransform(z, 0, 0, z, 145 * z, -460 * z); family(q, 2); g.globalAlpha = dayK; g.drawImage(o, -145, 460, w / z, h / z); g.globalAlpha = 1;
      }
      // sparks
      g.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 16; i++) { const life = 1.7 + hash(i) * 1.4, u = ((t + hash(i + 40) * 9) % life) / life, n = Math.floor((t + hash(i + 40) * 9) / life), x = noise(u * 2.4 + i * 9 + n) * 20 * (0.3 + u) + (hash(i + n * 7) - 0.5) * 14, y = 530 - u * (62 + hash(i * 3 + n) * 78), a = P.fire * Math.sin(Math.PI * Math.min(1, u * 1.15)) * (1 - dayK * 0.7); g.fillStyle = `rgba(255,196,96,${a})`; g.beginPath(); g.arc(x, y, 1.15 * (1 - u * 0.5), 0, TAU); g.fill(); glow(g, x, y, 5, '#ff9a3c', a * 0.5); }
      g.globalCompositeOperation = 'source-over'; g.restore();
    }
    if (dayK > 0.2) this.birds(g, t - this.at, dayK);
    if (P.con > 0) this.stars(g, t, P);

    // soft dark floor so the words are always easy to read
    const fl = g.createLinearGradient(0, 548, 0, 700); fl.addColorStop(0, 'rgba(3,12,14,0)'); fl.addColorStop(0.45, 'rgba(3,12,14,.62)'); fl.addColorStop(1, 'rgba(3,12,14,.86)'); g.fillStyle = fl; g.fillRect(-half, 548, half * 2, 300);
    const vg = g.createLinearGradient(0, 0, 0, 120); vg.addColorStop(0, 'rgba(3,10,24,.28)'); vg.addColorStop(1, 'rgba(3,10,24,0)'); g.fillStyle = vg; g.fillRect(-half, 0, half * 2, 120);
    if (!APP) this.words(g, t, s0); // the app draws its own words and buttons
    // film grain hides banding in the sky
    const gt = APP ? 0 : t; // in the app's clips the grain holds still, which keeps the files small
    g.setTransform(1, 0, 0, 1, (Math.floor(gt * 12) * 71) % 256 - 256, (Math.floor(gt * 12) * 113) % 256 - 256); g.fillStyle = this.pat || (this.pat = g.createPattern(this.grain, 'repeat')); g.fillRect(0, 0, W + 512, H + 512);
    const fade = 1 - smooth(span(s0, 0, 0.7)); if (fade > 0) { g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = `rgba(4,10,24,${fade})`; g.fillRect(0, 0, W, H); }
  }
  mist(g, t, y, h, a, day) { g.save(); const p = this.puff.c; for (let i = 0; i < 16; i++) { const w = 130 + hash(i) * 150, x = ((hash(i + 8) * 820 + t * (3 + hash(i + 2) * 5)) % 820) - 410, hh = h * (0.7 + hash(i + 5) * 0.8); g.globalAlpha = clamp(a * (0.3 + hash(i + 11) * 0.35)) * lerp(0.35, 1, day); g.drawImage(p, x - w / 2, y - hh / 2 + (hash(i + 20) - 0.5) * h * 0.6, w, hh); } g.restore(); }
  smoke(g, t, x, y, a, k) { g.save(); for (let i = 0; i < 26; i++) { const u = ((t * 0.13 + i / 26) % 1), r = (4 + u * 17) * k, xx = x + Math.sin(u * 5 - t * 0.7) * (2 + u * 11) + u * 15, yy = y - u * 108 * k; g.globalAlpha = a * Math.sin(Math.PI * Math.pow(u, 0.6)) * 0.9; g.drawImage(this.puff.c, xx - r, yy - r, r * 2, r * 2); } g.restore(); }
  birds(g, u, a) { const v = APP ? 34 : 27; if (APP) a *= 1 - span(-260 + (u - 1.2) * v, 170, 225); if (a <= 0) return; g.save(); g.strokeStyle = `rgba(38,66,92,${0.85 * a})`; g.lineCap = 'round'; g.lineWidth = 1.7; for (let i = 0; i < 6; i++) { const x = -260 + (u - 1.2) * v + [0, -17, -31, -20, -40, 34][i], y = 212 - u * 4 + [0, 9, 20, -11, -19, 26][i], f = Math.sin(u * 6.5 + i * 1.1), s = 6.2; g.beginPath(); g.moveTo(x - s, y - f * 3.2); g.quadraticCurveTo(x - s * 0.45, y - 2.6 - f, x, y); g.quadraticCurveTo(x + s * 0.45, y - 2.6 - f, x + s, y - f * 3.2); g.stroke(); } g.restore(); }
  // Sparks leave the campfire, find their place in the sky and join up into pictures.
  stars(g, t, P) {
    const u0 = this.page === 2 ? t - this.at : 99, A = P.con; g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
    const sx = 0, sy = 530 + P.ly;
    CON.forEach((c, ci) => {
      const bob = Math.sin(t * beat(0.5) + ci * 1.4) * 1.6, X = c.x, Y = c.y + bob, land = (j) => 0.9 + c.at + j * 0.045 + 0.95, last = land(c.p.length - 1);
      const lineK = span(u0, last - 0.15, last + 0.85), done = smooth(span(u0, last + 0.5, last + 1.1));
      if (lineK > 0) {
        if (done > 0) { g.beginPath(); c.p.forEach((p, j) => (j ? g.lineTo(X + p[0], Y + p[1]) : g.moveTo(X + p[0], Y + p[1]))); g.closePath(); g.fillStyle = `rgba(255,205,120,${0.1 * done * A})`; g.fill(); }
        c.edges.forEach(([a, b], j) => { const k = smooth(clamp(lineK * c.edges.length - j)); if (k <= 0) return; const p = c.p[a], q = c.p[b]; for (const [w, al] of [[5, 0.12], [1.5, 0.92]]) { g.strokeStyle = `rgba(255,222,160,${al * A})`; g.lineWidth = w; g.beginPath(); g.moveTo(X + p[0], Y + p[1]); g.lineTo(X + lerp(p[0], q[0], k), Y + lerp(p[1], q[1], k)); g.stroke(); } });
      }
      g.globalCompositeOperation = 'lighter';
      c.p.forEach((p, j) => {
        const b = land(j), a0 = b - 0.95, k = span(u0, a0, b); if (k <= 0) return; const e = inOut(k) * 0.5 + outCubic(k) * 0.5, tx = X + p[0], ty = Y + p[1], h = hash(ci * 20 + j);
        const pos = (e) => [lerp(sx, tx, e) + Math.sin(e * Math.PI) * (h - 0.5) * 90, lerp(sy, ty, e)];
        const [x, y] = pos(e), flash = k >= 1 ? 1 - span(u0, b, b + 0.5) : 0, tw = 0.8 + 0.2 * Math.sin(t * beat(2.4) + h * 20);
        if (k < 1) { const [x2, y2] = pos(Math.max(0, e - 0.09)); const m = g.createLinearGradient(x, y, x2, y2); m.addColorStop(0, `rgba(255,205,120,${0.8 * A})`); m.addColorStop(1, 'rgba(255,150,60,0)'); g.strokeStyle = m; g.lineWidth = 1.8; g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke(); }
        glow(g, x, y, 9 + flash * 13, k < 1 ? '#ffa548' : '#ffd890', (0.55 + flash * 0.45) * A * tw); g.fillStyle = `rgba(255,246,222,${A})`; g.beginPath(); g.arc(x, y, 1.9 + flash * 1.4, 0, TAU); g.fill();
      });
      g.globalCompositeOperation = 'source-over';
      if (done > 0) { g.font = '600 16px LA'; g.textAlign = 'center'; g.fillStyle = `rgba(255,255,255,${done * A})`; g.shadowColor = 'rgba(3,10,26,.9)'; g.shadowBlur = 8 * this.g.getTransform().a; g.fillText(c.name, X, c.y + 60 + (1 - done) * 5); g.shadowBlur = 0; }
    });
    g.restore();
  }
  words(g, t, s0) {
    g.save(); g.textAlign = 'center'; const u = t - this.at, first = this.page === 0 && u > 90;
    const line = (txt, y, font, a, dy) => { if (a <= 0) return; g.font = font; g.fillStyle = `rgba(255,255,255,${a})`; g.fillText(txt, 0, y + dy); };
    const page = (i, on, off) => {
      const c = COPY[i], top = i === 2 ? 640 : 618, step = i === 2 ? 36 : 41, size = i === 2 ? 33 : 38; g.letterSpacing = '-0.6px';
      c.h.forEach((x, j) => { const k = outCubic(span(on, j * 0.12, j * 0.12 + 0.7)); line(x, top + j * step, `800 ${size}px LA`, k * off, (1 - k) * 18); }); g.letterSpacing = '0px';
      const y2 = top + step * c.h.length - (i === 2 ? 8 : 9);
      c.b.forEach((x, j) => { const wait = i === 0 ? (first ? 2.9 + j * 0.9 : 0.4 + j * 0.15) : 0.4 + j * 0.15, k = outCubic(span(on, wait, wait + 0.7)); line(x, y2 + j * 24, '600 17px LA', k * off, (1 - k) * 10); });
    };
    if (first) page(0, s0 - 0.55, 1);
    else { page(this.prev, 99, 1 - span(u, 0, 0.35)); page(this.page, u - [0.5, 1.8, 0.7, 2.1][this.page], 1); }
    // dots
    const k = first ? 1 : inOut(span(u, 0, 0.6)), ap = first ? smooth(span(s0, 0.9, 1.6)) : 1; let x = -31;
    for (let i = 0; i < 4; i++) { const on = (i === this.page ? k : 0) + (i === this.prev && !first ? 1 - k : 0), w = 8 + 14 * clamp(on); g.fillStyle = `rgba(255,255,255,${lerp(0.42, 1, clamp(on)) * ap})`; g.beginPath(); g.roundRect(x, 736, w, 8, 4); g.fill(); x += w + 6.0; }
    // button
    const press = this.pressed ? 1 - 0.035 * Math.sin(Math.PI * span(t - this.pressed, 0, 0.28)) : 1; g.save(); g.translate(0, 785); g.scale(press, press); g.globalAlpha = ap; g.fillStyle = '#ffffff'; g.beginPath(); g.roundRect(-171, -28, 342, 56, 28); g.fill();
    g.font = '800 18px LA'; const lbl = (i, a) => { if (a > 0) { g.fillStyle = `rgba(14,42,33,${a})`; g.fillText(COPY[i].cta, 0, 6.4); } }; if (first || COPY[this.prev].cta === COPY[this.page].cta) lbl(this.page, 1); else { lbl(this.prev, 1 - span(u, 0, 0.2)); lbl(this.page, span(u, 0.2, 0.45)); } g.restore();
    const sk = (this.page === 3 ? 1 - span(u, 0, 0.3) : this.prev === 3 ? span(u, 0, 0.3) : 1) * ap; if (sk > 0) { g.globalAlpha = sk; g.fillStyle = 'rgba(6,18,30,.5)'; g.beginPath(); g.roundRect(112, 56, 66, 36, 18); g.fill(); g.font = '600 17px LA'; g.fillStyle = '#fff'; g.fillText('Skip', 145, 80); }
    if (this.tap && t - this.tap < 0.6 && t > this.tap - 0.25) { const v = t - this.tap, a = v < 0 ? (v + 0.25) * 4 : 1 - v / 0.6; g.globalAlpha = a * 0.5; g.fillStyle = '#7d8f8a'; g.beginPath(); g.arc(95, 785, 17 + Math.max(0, v) * 24, 0, TAU); g.fill(); }
    g.restore();
  }
}
