// App icon + launch layers (campfire badge, picked by Troy 2026-12-08). Run: node tools/icon/campfire-export.js assets
const { chromium } = require('playwright'); const { r6 } = require('./campfire-art.js');
const out = process.argv[2];
const disc = `<radialGradient id="ddisc" cx=".45" cy=".35" r=".7"><stop offset="0" stop-color="#FFF6E2"/><stop offset="1" stop-color="#F1DFB8"/></radialGradient>`;
// fire() needs its own defs; reuse via r6 source by requiring internals through a small trick:
const src = require('fs').readFileSync(__dirname + '/campfire-art.js', 'utf8');
const mod = new Function('module', src + '; return { fire, svg, noise, grain };')({ exports: {} });
const { fire, svg } = mod;
const layers = {
  'icon.png': [r6.fireBold(), false, 1024],
  'launch-disc.png': [svg(`<defs>${disc}</defs><circle cx="512" cy="530" r="380" fill="url(#ddisc)"/>`), true, 660],
  'launch-flame.png': [svg(fire('fl', { s: 0.78, sparks: false, parts: 'flame' })), true, 660],
  'launch-logs.png': [svg(fire('lg', { s: 0.78, sparks: false, parts: 'logs' })), true, 660],
  'launch-base.png': [svg(`<defs>${disc}</defs><circle cx="512" cy="530" r="380" fill="url(#ddisc)"/>${fire('lc', { s: 0.78, sparks: false, parts: 'logs' })}`), true, 660],
  'android-icon-foreground.png': [svg(`<defs>${disc}</defs><g transform="translate(512 512) scale(.62) translate(-512 -530)"><circle cx="512" cy="530" r="380" fill="url(#ddisc)"/>${fire('af', { s: 0.78, sparks: false })}</g>`), true, 1024],
  'android-icon-background.png': [svg(`<defs><linearGradient id="g" x1=".2" y1="0" x2=".8" y2="1"><stop offset="0" stop-color="#17805D"/><stop offset="1" stop-color="#06301F"/></linearGradient></defs><rect width="1024" height="1024" fill="url(#g)"/>`), false, 1024],
  'android-icon-monochrome.png': [svg(`<g transform="translate(512 512) scale(.62) translate(-512 -530)" style="filter:brightness(0) invert(1)">${fire('am', { s: 0.78, sparks: false })}</g>`), true, 1024],
  'favicon.png': [r6.fireBold(), false, 48],
};
(async () => { const b = await chromium.launch();
  for (const [name, [s, transparent, size]] of Object.entries(layers)) {
    const pg = await b.newPage({ viewport: { width: size, height: size } });
    await pg.setContent(`<html><body style="margin:0;background:${transparent ? 'transparent' : '#fff'}">${s.replace('<svg ', `<svg width="${size}" height="${size}" `)}</body></html>`);
    await pg.screenshot({ path: `${out}/${name}`, omitBackground: transparent }); await pg.close();
  }
  await b.close(); })();
