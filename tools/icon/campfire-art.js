// Round 6: polished lantern + campfire takes.
const svg = (b) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024">${b}</svg>`;
const noise = (p, o = 0.05) => `<filter id="${p}n"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 ${o} 0"/></filter>`;
const grain = (p) => `<rect width="1024" height="1024" filter="url(#${p}n)"/>`;
const blur = (p, id, s) => `<filter id="${p}${id}" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="${s}"/></filter>`;

// ---------- Lantern pieces ----------
function lantern(p, { metalA, metalB, metalHi, cx = 512, s = 1, glass = true }) {
  const T = (x, y) => `${cx + (x - 512) * s} ${y * s + (1 - s) * 560}`;
  return `<defs>
<linearGradient id="${p}m" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${metalB}"/><stop offset=".3" stop-color="${metalHi}"/><stop offset=".55" stop-color="${metalA}"/><stop offset="1" stop-color="${metalB}"/></linearGradient>
<radialGradient id="${p}gl" cx=".5" cy=".62" r=".62"><stop offset="0" stop-color="#FFFBEA"/><stop offset=".3" stop-color="#FFD983"/><stop offset=".75" stop-color="#F7A53A"/><stop offset="1" stop-color="#D9781A"/></radialGradient>
<linearGradient id="${p}fl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".7" stop-color="#FFF0B8"/><stop offset="1" stop-color="#FFB547"/></linearGradient>
${blur(p, 'gb', 34)}${blur(p, 'sh', 16)}</defs>
<g transform="translate(${cx - 512 * s} ${(1 - s) * 560}) scale(${s})">
<ellipse cx="512" cy="826" rx="210" ry="26" fill="#000" opacity=".45" filter="url(#${p}sh)"/>
<path d="M404 262 C404 150 620 150 620 262" fill="none" stroke="url(#${p}m)" stroke-width="20" stroke-linecap="round"/>
<circle cx="512" cy="186" r="16" fill="url(#${p}m)"/>
<path d="M430 300 L594 300 L566 248 L458 248Z" fill="url(#${p}m)"/>
<rect x="396" y="296" width="232" height="38" rx="14" fill="url(#${p}m)"/>
<rect x="396" y="296" width="232" height="5" rx="2" fill="#fff" opacity=".25"/>
<path d="M512 340 C664 340 692 450 692 556 C692 664 636 722 512 722 C388 722 332 664 332 556 C332 450 360 340 512 340Z" fill="url(#${p}gl)"/>
<path d="M512 340 C664 340 692 450 692 556 C692 664 636 722 512 722 C388 722 332 664 332 556 C332 450 360 340 512 340Z" fill="#FFE29A" opacity=".55" filter="url(#${p}gb)"/>
<path d="M512 452 C556 512 566 560 546 604 C536 626 488 626 478 604 C458 560 468 512 512 452Z" fill="url(#${p}fl)"/>
<rect x="500" y="612" width="24" height="40" rx="6" fill="#B26A1E" opacity=".7"/>
${glass ? `<path d="M372 430 C356 500 358 610 388 670" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="16" stroke-linecap="round"/><path d="M640 420 C652 450 656 480 656 500" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="10" stroke-linecap="round"/>` : ''}
${[408, 616].map((x) => `<rect x="${x - 9}" y="330" width="18" height="400" rx="9" fill="url(#${p}m)"/>`).join('')}
<rect x="372" y="716" width="280" height="52" rx="20" fill="url(#${p}m)"/>
<rect x="340" y="762" width="344" height="44" rx="18" fill="url(#${p}m)"/>
<rect x="340" y="762" width="344" height="5" rx="2" fill="#fff" opacity=".22"/>
</g>`;
}
// ---------- Campfire pieces ----------
function fire(p, { cx = 512, s = 1, sparks = true, parts = 'all' }) {
  const F = parts === 'all' || parts === 'flame', Lg = parts === 'all' || parts === 'logs';
  return `<defs>
<linearGradient id="${p}f1" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#D93A0B"/><stop offset=".55" stop-color="#FF8A1F"/><stop offset="1" stop-color="#FFC24D"/></linearGradient>
<linearGradient id="${p}f2" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#FF9A2E"/><stop offset="1" stop-color="#FFE08A"/></linearGradient>
<linearGradient id="${p}f3" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#FFE9A8"/><stop offset="1" stop-color="#FFFFFF"/></linearGradient>
<linearGradient id="${p}lg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#A8743F"/><stop offset=".5" stop-color="#7A4E26"/><stop offset="1" stop-color="#4A2C12"/></linearGradient>
<radialGradient id="${p}end" cx=".45" cy=".4" r=".6"><stop offset="0" stop-color="#F2CF9A"/><stop offset="1" stop-color="#C9965E"/></radialGradient>
${blur(p, 'fb', 26)}${blur(p, 'sh', 14)}</defs>
<g transform="translate(${cx - 512 * s} ${(1 - s) * 600}) scale(${s})">
${Lg ? `<ellipse cx="512" cy="812" rx="300" ry="34" fill="#000" opacity=".45" filter="url(#${p}sh)"/>` : ''}
${F ? `<path d="M512 196 C548 270 640 330 670 430 C700 530 664 640 600 690 C566 716 540 724 512 724 C484 724 458 716 424 690 C360 640 324 540 354 450 C370 400 400 372 420 330 C436 380 452 404 474 418 C462 340 474 262 512 196Z" fill="#FF8A1F" opacity=".55" filter="url(#${p}fb)"/>
<path d="M512 196 C548 270 640 330 670 430 C700 530 664 640 600 690 C566 716 540 724 512 724 C484 724 458 716 424 690 C360 640 324 540 354 450 C370 400 400 372 420 330 C436 380 452 404 474 418 C462 340 474 262 512 196Z" fill="url(#${p}f1)"/>
<path d="M520 360 C560 420 612 470 606 560 C602 630 560 700 512 700 C464 700 426 650 424 590 C422 530 456 500 474 460 C484 490 496 504 508 510 C500 460 504 410 520 360Z" fill="url(#${p}f2)"/>
<path d="M514 500 C540 540 566 576 560 626 C556 664 536 692 512 692 C488 692 468 668 466 636 C464 596 492 566 514 500Z" fill="url(#${p}f3)"/>
` : ''}
${F && sparks ? [[612, 250, 9], [400, 290, 7], [660, 340, 6], [440, 200, 5], [580, 170, 5]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#FFD36B"/><circle cx="${x}" cy="${y}" r="${r * 2.6}" fill="#FFB547" opacity=".35" filter="url(#${p}sh)"/>`).join('') : ''}
${!Lg ? '' : [-1, 1].map((d) => `<g transform="rotate(${d * 13} 512 770)">
<rect x="262" y="730" width="500" height="80" rx="40" fill="url(#${p}lg)"/>
<path d="M310 752 H520 M380 788 H600 M560 752 H700" stroke="#3A220C" stroke-width="5" stroke-linecap="round" opacity=".45"/>
<ellipse cx="${d > 0 ? 300 : 724}" cy="770" rx="30" ry="40" fill="url(#${p}end)"/>
<ellipse cx="${d > 0 ? 300 : 724}" cy="770" rx="16" ry="22" fill="none" stroke="#8A5A2C" stroke-width="5"/></g>`).join('')}
</g>`;
}

const r6 = {
  // Lantern 1: night forest, glowing. Moody, premium.
  lanternNight: (p = 'a') => svg(`<defs>${noise(p)}
<radialGradient id="${p}bg" cx=".5" cy=".55" r=".78"><stop offset="0" stop-color="#20503F"/><stop offset=".6" stop-color="#0B2420"/><stop offset="1" stop-color="#040E0B"/></radialGradient>
<radialGradient id="${p}glow" cx=".5" cy=".53" r=".5"><stop offset="0" stop-color="#FFC861" stop-opacity=".7"/><stop offset=".45" stop-color="#FF9F2E" stop-opacity=".18"/><stop offset="1" stop-color="#FF9F2E" stop-opacity="0"/></radialGradient></defs>
<rect width="1024" height="1024" fill="url(#${p}bg)"/><circle cx="512" cy="540" r="540" fill="url(#${p}glow)"/>
${lantern(p, { metalA: '#14382D', metalB: '#06140F', metalHi: '#3E7A63' })}${grain(p)}`),
  // Lantern 2: dusk sky, warm and friendly; brass lantern.
  lanternDusk: (p = 'b') => svg(`<defs>${noise(p)}
<linearGradient id="${p}bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1E3F5C"/><stop offset=".55" stop-color="#2F6E62"/><stop offset="1" stop-color="#E8A35A"/></linearGradient>
<radialGradient id="${p}glow" cx=".5" cy=".53" r=".5"><stop offset="0" stop-color="#FFD27A" stop-opacity=".65"/><stop offset="1" stop-color="#FFD27A" stop-opacity="0"/></radialGradient></defs>
<rect width="1024" height="1024" fill="url(#${p}bg)"/><circle cx="512" cy="540" r="520" fill="url(#${p}glow)"/>
${[[160, 150, 4], [820, 120, 5], [880, 300, 3], [120, 360, 3], [700, 200, 3]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" opacity=".8"/>`).join('')}
${lantern(p, { metalA: '#7A5320', metalB: '#3A240A', metalHi: '#E0B266' })}${grain(p)}`),
  // Lantern 3: bold and simple. Bright green, white lantern, glowing amber.
  lanternBold: (p = 'c') => svg(`<defs>${noise(p, .04)}
<linearGradient id="${p}bg" x1=".2" y1="0" x2=".8" y2="1"><stop offset="0" stop-color="#1FA176"/><stop offset="1" stop-color="#075239"/></linearGradient></defs>
<rect width="1024" height="1024" fill="url(#${p}bg)"/>
${lantern(p, { metalA: '#EAF6F0', metalB: '#BFDCCF', metalHi: '#FFFFFF', s: 1.05 })}${grain(p)}`),
  // Campfire 1: night, sparks rising, warm glow.
  fireNight: (p = 'd') => svg(`<defs>${noise(p)}
<radialGradient id="${p}bg" cx=".5" cy=".72" r=".85"><stop offset="0" stop-color="#3F2A12"/><stop offset=".45" stop-color="#13221C"/><stop offset="1" stop-color="#050C0A"/></radialGradient>
<radialGradient id="${p}glow" cx=".5" cy=".55" r=".5"><stop offset="0" stop-color="#FF9F2E" stop-opacity=".55"/><stop offset="1" stop-color="#FF9F2E" stop-opacity="0"/></radialGradient></defs>
<rect width="1024" height="1024" fill="url(#${p}bg)"/><circle cx="512" cy="560" r="500" fill="url(#${p}glow)"/>
${fire(p, {})}${grain(p)}`),
  // Campfire 2: under the stars, deep green sky, pine silhouettes.
  fireStars: (p = 'e') => svg(`<defs>${noise(p)}
<linearGradient id="${p}bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0B1F2E"/><stop offset=".7" stop-color="#113A30"/><stop offset="1" stop-color="#0A2A20"/></linearGradient>
<radialGradient id="${p}glow" cx=".5" cy=".62" r=".45"><stop offset="0" stop-color="#FF9F2E" stop-opacity=".5"/><stop offset="1" stop-color="#FF9F2E" stop-opacity="0"/></radialGradient></defs>
<rect width="1024" height="1024" fill="url(#${p}bg)"/>
${[[120, 120, 4], [300, 80, 3], [850, 110, 5], [930, 260, 3], [180, 280, 3], [760, 60, 3]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" opacity=".85"/>`).join('')}
${[[80, 900, 150, 420], [210, 900, 110, 330], [930, 900, 150, 420], [810, 900, 110, 330]].map(([x, b, w, h]) => `<path d="M${x} ${b - h} L${x + w / 2} ${b} L${x - w / 2} ${b}Z" fill="#06180F" opacity=".9"/>`).join('')}
<circle cx="512" cy="620" r="460" fill="url(#${p}glow)"/>
${fire(p, { s: 0.9, sparks: true })}${grain(p)}`),
  // Campfire 3: bold and simple, cream background, like a field-badge.
  fireBold: (p = 'f') => svg(`<defs>${noise(p, .04)}
<linearGradient id="${p}bg" x1=".2" y1="0" x2=".8" y2="1"><stop offset="0" stop-color="#17805D"/><stop offset="1" stop-color="#06301F"/></linearGradient>
<radialGradient id="${p}disc" cx=".45" cy=".35" r=".7"><stop offset="0" stop-color="#FFF6E2"/><stop offset="1" stop-color="#F1DFB8"/></radialGradient></defs>
<rect width="1024" height="1024" fill="url(#${p}bg)"/>
<circle cx="512" cy="530" r="380" fill="url(#${p}disc)"/>
${fire(p, { s: 0.78, sparks: false })}${grain(p)}`),
};
module.exports = { r6 };
