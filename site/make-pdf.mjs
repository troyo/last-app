// Draws the printable checklists (src/pdf/<name>.pdf) from src/pdf/lists.json, which the build writes from the same
// lists the web pages show. Run after changing a list that has a PDF:
//   npm run build && node make-pdf.mjs && npm run build
// Each list fits on one Letter page, or two when it names the group that starts page two (`turn`). The type shrinks a little until
// it fits, and the script stops if it can't.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import sharp from 'sharp';
import { PDFDocument } from 'pdf-lib';

const here = path.dirname(fileURLToPath(import.meta.url));
const { chromium } = createRequire(import.meta.url)('playwright');
const read = (f) => fs.readFileSync(path.join(here, f));
const b64 = (f) => read(f).toString('base64');
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const lists = JSON.parse(read('src/pdf/lists.json'));
const qr = `data:image/svg+xml;base64,${b64('src/static/qr-app.svg')}`;
const icon = `data:image/png;base64,${(await sharp(path.join(here, '../assets/icon.png')).resize(160).png().toBuffer()).toString('base64')}`;
const fonts = fs.readdirSync(path.join(here, 'src/fonts')).filter((f) => /^InterDisplay-SemiBold\.woff2$/.test(f));

const SITE = 'https://trylastapp.com';
const NAME = 'Last App: Prepper’s Survival';
// The same App Store page the code opens, with its own campaign name so installs from a sheet can be told apart.
const APP_LINK = 'https://apps.apple.com/app/apple-store/id6836123951?pt=128427043&amp;ct=pdf&amp;mt=8';
const month = new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'America/New_York' });

const MIN = 9.5, MAX = 14.5; // points
const pagesOf = (list) => (list.turn ? [list.groups.slice(0, list.turn), list.groups.slice(list.turn)] : [list.groups]);
// "fill" groups are blank lines to write on: [heading, [column names], 'fill', rows, names printed in the first column].
const groupHtml = ([h, items, kind, rows, names]) => `<section><h2>${esc(h)}</h2>${kind === 'fill'
  ? `<table><thead><tr>${items[0].map((t) => `<th scope="col">${esc(t)}</th>`).join('')}</tr></thead><tbody>${Array.from({ length: rows }, (_, i) => `<tr>${items[0].map((_, k) => `<td>${k === 0 && names?.[i] ? esc(names[i]) : ''}</td>`).join('')}</tr>`).join('')}</tbody></table>`
  : `<ul class="${kind || 'check'}">${items.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>`}</section>`;
const html = (list, size) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${esc(list.title)}</title><style>
@font-face { font-family: Inter; font-weight: 600; src: url(data:font/woff2;base64,${b64(`src/fonts/${fonts[0]}`)}); }
@page { size: Letter; margin: 0; }
* { box-sizing: border-box; margin: 0; padding: 0; }
body { font: ${size}pt/1.32 Helvetica, Arial, sans-serif; color: #0e1b2b; }
.sheet { width: 8.5in; height: 11in; padding: .5in .55in .45in; display: flex; flex-direction: column; overflow: hidden; }
.sheet + .sheet { break-before: page; }
header { margin-bottom: .16in; }
.again { font-size: 14pt; }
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
ul.plain li { padding-left: 1em; }
ul.plain li::before { content: '•'; border: 0; }
.note { margin-top: 6pt; font-size: 10pt; font-weight: 700; }
.form main { columns: 1; }
.form section { margin-bottom: .9em; }
table { width: 100%; border-collapse: collapse; table-layout: fixed; }
th { text-align: left; font-size: 10pt; font-weight: 400; padding: 0 0 2pt 5pt; }
td { height: .28in; border: .8pt solid #0e1b2b; padding: 0 5pt; font-size: 10pt; }
.app { display: flex; align-items: center; gap: .2in; margin-top: .12in; padding: .1in .16in; border-radius: 12pt; background: #e7efeb; }
.app .code { display: block; width: .85in; height: .85in; flex: none; background: #fff; border-radius: 8pt; padding: 5pt; position: relative; }
.app .code > img { width: 100%; height: 100%; display: block; }
.app .code > img + img { position: absolute; width: 20%; height: 20%; left: 40%; top: 40%; border-radius: 3pt; }
.app b { display: block; font: 600 13pt/1.2 Inter; }
.app p { font-size: 10.5pt; margin-top: 3pt; }
footer { margin-top: .1in; font-size: 8.5pt; line-height: 1.35; }
footer div { display: flex; justify-content: space-between; gap: .2in; }
footer span { white-space: nowrap; }
a { color: inherit; }
</style></head><body>${pagesOf(list).map((groups, i, all) => `<div class="sheet${groups.some((g) => g[2] === 'fill') ? ' form' : ''}"><header>${i ? `<h2 class="again">${esc(list.title)}, continued</h2>` : `<h1>${esc(list.title)}</h1><p>${esc(list.sub)}</p>${list.note ? `<p class="note">${esc(list.note)}</p>` : ''}`}</header>
<main>${groups.map(groupHtml).join('')}</main>
${i === all.length - 1 ? `<div class="app"><a class="code" href="${APP_LINK}"><img src="${qr}" alt="Code that opens Last App on the App Store"><img src="${icon}" alt=""></a><div><b>Your iPhone can help with no signal</b><p>Scan to get Last App, free to download. It keeps prep lists, first aid steps and a map of your town on your phone.</p></div></div>` : ''}
<footer>${i === all.length - 1 ? `<p>Follows guidance from: ${esc(list.src.join(', '))}. Full sources are on the web page.</p>` : ''}<div><span>${NAME} · <a href="${SITE}${list.url}">trylastapp.com${list.url}</a></span><span>Updated ${month} · Page ${i + 1} of ${all.length}</span></div></footer></div>`).join('')}</body></html>`;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 816, height: 1056 } });
const made = {};
for (const [name, list] of Object.entries(lists)) {
  let size = MAX;
  for (; size >= MIN; size -= 0.25) {
    await page.setContent(html(list, size));
    await page.evaluate(() => document.fonts.ready);
    // A list that is too long spills into a third column, past the right edge.
    if (await page.evaluate(() => { return [...document.querySelectorAll('main')].every((m) => m.scrollWidth <= m.clientWidth + 1 && m.scrollHeight <= m.clientHeight + 1); })) break;
  }
  if (size < MIN) throw new Error(`${name} does not fit. Shorten the list.`);
  await page.pdf({ path: path.join(here, `src/pdf/${name}.pdf`), preferCSSPageSize: true, printBackground: true, tagged: true });
  // Chromium leaves the author out, so add it here.
  const file = path.join(here, `src/pdf/${name}.pdf`);
  const doc = await PDFDocument.load(fs.readFileSync(file), { updateMetadata: false });
  if (doc.getPageCount() !== pagesOf(list).length) throw new Error(`${name} came out as ${doc.getPageCount()} pages.`);
  doc.setTitle(list.title);
  doc.setAuthor(NAME);
  fs.writeFileSync(file, await doc.save());
  made[name] = { print: crypto.createHash('md5').update(JSON.stringify(list)).digest('hex') };
  console.log(`Wrote src/pdf/${name}.pdf at ${size} pt`);
}
fs.writeFileSync(path.join(here, 'src/pdf/made.json'), JSON.stringify(made, null, 1) + '\n');
await browser.close();
