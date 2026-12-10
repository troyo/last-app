// The cabin on the hill, drawn as shapes so it stays sharp at any size and the page
// can change the time of day around it. Matches the app's opening film.
const TONES = {
  dark: ['#0d4a33', '#0a3f2b'],
  mid: ['#4d7c3c', '#44703a'],
  light: ['#7fa94d', '#739c45'],
};

function tree(x, base, h, tone = 'dark') {
  const [a, b] = TONES[tone];
  const w = h * 0.62;
  const trunkH = h * 0.2;
  const top = base - h;
  const tiers = [
    [0.0, 0.42, 0.5],
    [0.2, 0.62, 0.72],
    [0.4, 0.82, 1.0],
  ];
  const shapes = tiers
    .map(([t0, t1, wide], i) => {
      const y0 = top + (h - trunkH) * t0;
      const y1 = top + (h - trunkH) * t1 + (i === 2 ? (h - trunkH) * 0.18 : 0);
      const half = (w * wide) / 2;
      return `<path d="M${x} ${y0.toFixed(1)} L${(x + half).toFixed(1)} ${y1.toFixed(1)} Q${x} ${(y1 - 6).toFixed(1)} ${(x - half).toFixed(1)} ${y1.toFixed(1)} Z" fill="${i % 2 ? b : a}"/>`;
    })
    .join('');
  return `<g><ellipse cx="${x}" cy="${base}" rx="${(w * 0.5).toFixed(1)}" ry="${(h * 0.035).toFixed(1)}" fill="#0b2e20" opacity=".35"/><rect x="${(x - h * 0.045).toFixed(1)}" y="${(base - trunkH - 2).toFixed(1)}" width="${(h * 0.09).toFixed(1)}" height="${(trunkH + 2).toFixed(1)}" fill="#6b3d28"/>${shapes}</g>`;
}

const backTrees = [
  [40, 392, 100, 'dark'], [130, 374, 88, 'mid'], [300, 347, 112, 'dark'], [470, 354, 84, 'light'], [610, 376, 72, 'dark'],
  [1820, 352, 82, 'dark'], [1960, 330, 112, 'mid'], [2130, 328, 92, 'dark'], [2290, 347, 110, 'light'], [2385, 374, 80, 'dark'],
];
const crestTrees = [
  [770, 296, 100, 'dark'], [690, 348, 118, 'mid'], [1520, 232, 84, 'dark'], [1655, 304, 104, 'light'], [1745, 372, 96, 'dark'],
];
const frontTrees = [
  [850, 252, 112, 'light'], [1575, 262, 132, 'dark'], [975, 338, 122, 'light'], [1425, 366, 150, 'dark'],
  [705, 432, 152, 'dark'], [1650, 478, 142, 'light'], [1215, 500, 120, 'mid'], [560, 505, 120, 'light'], [1870, 510, 110, 'dark'],
];

const cabin = (lit) => {
  const win = lit ? '#ffe680' : '#e0b94c';
  return `<g transform="translate(1100 36)">
  ${lit ? '' : `<rect x="16" y="2" width="20" height="44" fill="#7a4a2e"/><rect x="12" y="-2" width="28" height="8" rx="1.5" fill="#8a5636"/>
  <rect x="8" y="64" width="186" height="56" fill="#87573a"/>
  <path d="M0 66 L48 18 L96 66 Z" fill="#9c6b49"/><rect x="8" y="64" width="84" height="56" fill="#9c6b49"/>
  <g stroke="#6f4329" stroke-width="2" opacity=".55"><path d="M8 78H194M8 92H194M8 106H194"/></g>
  <path d="M48 14 H170 L208 66 H94 Z" fill="#b01622"/><path d="M48 14 L-6 68" stroke="#c9222e" stroke-width="9" stroke-linecap="round"/><path d="M48 14 L96 62" stroke="#8e0f1a" stroke-width="5" stroke-linecap="round"/>
  <rect x="112" y="80" width="26" height="40" rx="2" fill="#6b3f25"/><circle cx="133" cy="101" r="1.8" fill="#e0b94c"/>`}
  <rect x="34" y="76" width="28" height="30" rx="2" fill="${win}"/><rect x="152" y="82" width="22" height="20" rx="2" fill="${win}"/>
  <g stroke="#7a4a2e" stroke-width="2.5"><path d="M48 76V106M163 82V102M152 92H174"/></g>
</g>`;
};

export function sceneHTML() {
  const t = (list) => list.map((a) => tree(...a)).join('');
  return `<div class="scene" aria-hidden="true">
  <div class="sun"><i></i></div>
  <svg class="land" viewBox="0 0 2400 520" preserveAspectRatio="none">
    <defs>
      <linearGradient id="hillG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a7d50"/><stop offset="1" stop-color="#1c6842"/></linearGradient>
      <linearGradient id="ridgeG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1d6543"/><stop offset="1" stop-color="#155438"/></linearGradient>
    </defs>
    <ellipse cx="350" cy="900" rx="800" ry="560" fill="url(#ridgeG)"/>
    <ellipse cx="2050" cy="920" rx="800" ry="600" fill="url(#ridgeG)"/>
    ${t(backTrees)}
    ${t(crestTrees)}
    <ellipse cx="1200" cy="1050" rx="900" ry="900" fill="url(#hillG)"/>
    <rect x="0" y="500" width="2400" height="20" fill="#1c6842"/>
    ${cabin(false)}
    ${t(frontTrees)}
  </svg>
  <svg class="lights" viewBox="0 0 2400 520" preserveAspectRatio="none">
    <defs>
      <radialGradient id="glowG"><stop offset="0" stop-color="#ffd76a" stop-opacity=".55"/><stop offset="1" stop-color="#ffd76a" stop-opacity="0"/></radialGradient>
      <radialGradient id="rimG"><stop offset="0" stop-color="#e6e37a" stop-opacity=".5"/><stop offset="1" stop-color="#e6e37a" stop-opacity="0"/></radialGradient>
    </defs>
    <g class="glow"><ellipse cx="1200" cy="158" rx="330" ry="26" fill="url(#rimG)"/><circle cx="1148" cy="127" r="70" fill="url(#glowG)"/><circle cx="1263" cy="128" r="52" fill="url(#glowG)"/>${cabin(true)}</g>
    <g class="smoke" fill="#fff"><circle cx="1126" cy="30" r="9"/><circle cx="1126" cy="30" r="9"/><circle cx="1126" cy="30" r="9"/><circle cx="1126" cy="30" r="9"/></g>
  </svg>
</div>`;
}

export function skyHTML() {
  return `<div class="sky sky-night"></div><div class="sky sky-dawn"></div><div class="sky sky-morning"></div><div class="sky sky-day"></div><div class="sky sky-dusk"></div>
<div class="stars" aria-hidden="true"></div><div class="moon" aria-hidden="true"></div>
<div class="clouds" aria-hidden="true"><i></i><i></i><i></i></div>`;
}
