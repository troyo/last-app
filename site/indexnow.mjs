// Tell Bing (and other IndexNow search engines) that pages changed, so they re-crawl within minutes.
// Bing's index also feeds Copilot and ChatGPT search. Run after each publish:  node indexnow.mjs
// Sends every URL in dist/sitemap.xml. The key file is site/src/static/<key>.txt, served at the site root.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const KEY = 'c4339b17c4183089658dded5cc3f8c54';
const sitemap = fs.readFileSync(path.join(here, 'dist/sitemap.xml'), 'utf8');
const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
const host = new URL(urls[0]).host;
const res = await fetch('https://api.indexnow.org/indexnow', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json; charset=utf-8' },
  body: JSON.stringify({ host, key: KEY, keyLocation: `https://${host}/${KEY}.txt`, urlList: urls }),
});
console.log(`IndexNow: sent ${urls.length} URLs for ${host}, answer ${res.status} ${res.statusText}`);
if (res.status >= 400) process.exit(1);
