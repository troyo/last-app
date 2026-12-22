// Draws the one-page printable checklists (src/pdf/<name>.pdf) from src/pdf/lists.json, which the build writes from the same
// lists the web pages show. Run after changing a list that has a PDF:
//   npm run build && node make-pdf.mjs && npm run build
// Each list has to fit on one Letter page. The type shrinks a little until it does, and the script stops if it can't.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import sharp from 'sharp';

const here = path.dirname(fileURLToPath(import.meta.url));
const { chromium } = createRequire(import.meta.url)('playwright');
const read = (f) => fs.readFileSync(path.join(here, f));
const b64 = (f) => read(f).toString('base64');
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const lists = JSON.parse(read('src/pdf/lists.json'));
const qr = `data:image/svg+xml;base64,${b64('src/static/qr-app.svg')}`;
const icon = `data:image/png;base64,${(await sharp(path.join(here, '../assets/icon.png')).resize(160).png().toBuffer()).toString('base64')}`;
const fonts = fs.readdirSync(path.join(here, 'src/fonts')).filter((f) => /^InterDisplay-SemiBold\.woff2$/.test(f));

const MIN = 9.5, MAX = 14.5; // points
const html = (list, size) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${esc(list.title)} | Last App</title><style>
@font-face { font-family: Inter; font-weight: 600; src: url(data:font/woff2;base64,${b64(`src/fonts/${fonts[0]}`)}); }
@page { size: Letter; margin: 0; }
* { box-sizing: border-box; margin: 0; padding: 0; }
body { font: ${size}pt/1.32 Helvetica, Arial, sans-serif; color: #0e1b2b; }
.sheet { width: 8.5in; height: 11in; padding: .5in .55in .45in; display: flex; flex-direction: column; overflow: hidden; }
header { margin-bottom: .2in; }
h1 { font: 600 25pt/1.1 Inter; letter-spacing: -.02em; }
header p { margin-top: 5pt; font-size: 11.5pt; }
main { flex: 1; min-height: 0; columns: 2; column-gap: .4in; column-fill: balance; }
section { margin-bottom: 1.05em; }
h2 { font: 600 1.18em/1.2 Inter; margin-bottom: .35em; break-after: avoid; }
li { list-style: none; position: relative; padding-left: 1.75em; margin-bottom: .42em; break-inside: avoid; }
li::before { content: ''; position: absolute; left: 0; top: .1em; width: 1.05em; height: 1.05em; border: 1.3pt solid #0e1b2b; border-radius: 3pt; }
ul.steps { counter-reset: n; }
ul.steps li::before { counter-increment: n; content: counter(n) '.'; border: 0; font-weight: 700; }
ul.dont li::before { content: '✕'; border: 0; font-weight: 700; }
footer { display: flex; align-items: center; gap: .2in; margin-top: .15in; padding: .14in .18in; border-radius: 12pt; background: #e7efeb; }
footer .code { width: .95in; height: .95in; flex: none; background: #fff; border-radius: 8pt; padding: 5pt; position: relative; }
footer .code > img { width: 100%; height: 100%; display: block; }
footer .code > img + img { position: absolute; width: 20%; height: 20%; left: 40%; top: 40%; border-radius: 3pt; }
footer b { display: block; font: 600 13pt/1.2 Inter; }
footer p { font-size: 10.5pt; margin-top: 3pt; }
</style></head><body><div class="sheet"><header><h1>${esc(list.title)}</h1><p>${esc(list.sub)}</p></header>
<main>${list.groups.map(([h, items, kind]) => `<section><h2>${esc(h)}</h2><ul class="${kind || 'check'}">${items.map((t) => `<li>${esc(t)}</li>`).join('')}</ul></section>`).join('')}</main>
<footer><div class="code"><img src="${qr}" alt=""><img src="${icon}" alt=""></div><div><b>Your iPhone can help with no signal</b><p>Scan to get Last App, free to download. It keeps prep lists, first aid steps and a map of your town on your phone. This list online: trylastapp.com${list.url}</p></div></footer></div></body></html>`;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 816, height: 1056 } });
const made = {};
for (const [name, list] of Object.entries(lists)) {
  let size = MAX;
  for (; size >= MIN; size -= 0.25) {
    await page.setContent(html(list, size));
    await page.evaluate(() => document.fonts.ready);
    // A list that is too long spills into a third column, past the right edge.
    if (await page.evaluate(() => { const m = document.querySelector('main'); return m.scrollWidth <= m.clientWidth + 1 && m.scrollHeight <= m.clientHeight + 1; })) break;
  }
  if (size < MIN) throw new Error(`${name} does not fit on one page. Shorten the list.`);
  await page.pdf({ path: path.join(here, `src/pdf/${name}.pdf`), preferCSSPageSize: true, printBackground: true, tagged: true });
  made[name] = crypto.createHash('md5').update(JSON.stringify(list)).digest('hex');
  console.log(`Wrote src/pdf/${name}.pdf at ${size} pt`);
}
fs.writeFileSync(path.join(here, 'src/pdf/made.json'), JSON.stringify(made, null, 1) + '\n');
await browser.close();
