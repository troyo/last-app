// The small picture on the "Want more guides?" row: a neat stack of guide books with a
// spark, on a soft round tile. Same flat style and colors as upgrade-art.js.
// Run from the repo root: node tools/icon/more-guides-art.js  (writes assets/illustrations/more-guides.png and library-badge.png)
const { chromium } = require('playwright');

const CREAM = '#FBF7EF',
  SUN = '#F6B93B',
  CORAL = '#F08A6B',
  CORAL2 = '#DD7355',
  BLUE = '#5B9BD5',
  BLUE2 = '#3F7FBF',
  SAGE = '#BFD8C8',
  G2 = '#2F7A63',
  INK = '#17352C',
  WHITE = '#FFFFFF';

// One book lying flat: a colored cover with cream pages showing on the right-hand side.
const book = (x, y, w, c, c2, tilt = 0) => `<g transform="translate(${x} ${y}) rotate(${tilt})">
  <rect x="${-w / 2}" y="-24" width="${w}" height="48" rx="12" fill="${c}"/>
  <rect x="${-w / 2 + 16}" y="-15" width="${w - 22}" height="30" rx="6" fill="${CREAM}"/>
  <rect x="${-w / 2}" y="-24" width="26" height="48" rx="12" fill="${c2}"/>
  <rect x="${-w / 2 + 40}" y="-3" width="${w - 90}" height="6" rx="3" fill="${INK}" opacity=".14"/></g>`;
const spark = (x, y, s, c) =>
  `<path transform="translate(${x} ${y}) scale(${s})" d="M0 -20 Q3 -3 20 0 Q3 3 0 20 Q-3 3 -20 0 Q-3 -3 0 -20Z" fill="${c}"/>`;

const art = (
  bg,
) => `<svg xmlns="http://www.w3.org/2000/svg" width="360" height="360" viewBox="0 0 360 360">
  <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1F8F68"/><stop offset="1" stop-color="#0B3F2F"/></linearGradient></defs>
  <rect width="360" height="360" rx="96" fill="${bg}"/>
  <g transform="translate(180 196) scale(1.24) translate(-180 -180)">
  <ellipse cx="180" cy="286" rx="104" ry="10" fill="${INK}" opacity=".10"/>
  ${book(180, 254, 196, G2, '#1F5C4A')}
  ${book(172, 204, 170, BLUE, BLUE2, -2)}
  ${book(190, 154, 150, CORAL, CORAL2, 3)}
  ${spark(268, 92, 1.5, SUN)}
  ${spark(96, 108, 0.8, SUN)}
  <circle cx="232" cy="52" r="7" fill="${SAGE}"/>
  </g>
</svg>`;

(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 360, height: 360 } });
  // White tile for the rows inside the app; the app icon's green for the setup film.
  for (const [bg, file] of [
    [WHITE, 'more-guides'],
    ['url(#g)', 'library-badge'],
  ]) {
    await p.setContent(`<body style="margin:0;background:transparent">${art(bg)}</body>`);
    await p.screenshot({ path: `assets/illustrations/${file}.png`, omitBackground: true });
  }
  await b.close();
})();
