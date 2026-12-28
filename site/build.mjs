import crypto from 'node:crypto';
// Builds the Last App website into site/dist.
//
// The homepage is written here. Every guide, disaster and prep page is made from the
// same content the app ships with (src/lib), so the site never drifts from the app.
// Run: cd site && npm install && npm run build
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import esbuild from 'esbuild';
import { loadData } from './load-data.mjs';
import { EXTRAS, HAZARD_SOURCES, HAZARD_EXTRAS, GLOSSARY, PATH_EXTRAS, SIT_EXTRAS, TOPIC_EXTRAS } from './src/extras.mjs';
import { STEP_TITLES, NUMBERS } from './src/guide-notes.mjs';
import { LEADS } from './src/leads.mjs';
import { GRID_HUB, GRID_PAGES, GRID_SOURCES, GRID_SRC } from './src/grid-down.mjs';
import { PREP_PAGES, PREP_SRC } from './src/prep-pages.mjs';
import { GEAR_PAGES, GEAR_SRC, GEAR_CALC } from './src/gear-pages.mjs';
import { TOURNIQUET } from './src/tourniquet.mjs';
import { SEO } from './src/seo-meta.mjs';
import { RELATED, TOPIC_SEE, PATH_MORE, HAZ_MORE, LIST_TOOLS, SIT_TOOLS, FAQ_ASK } from './src/related.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(here, '..');
const dist = path.join(here, 'dist');
const SITE = (process.env.SITE_URL || 'https://trylastapp.com').replace(/\/$/, '');
const APP = 'https://apps.apple.com/us/app/id6836123951';
// Download buttons use Apple's campaign link, so App Store Connect (Analytics > Acquisition > Campaigns)
// shows installs that came from the website. pt = provider token, ct = campaign name. Structured data and llms.txt keep the clean APP link.
const APP_LINK = 'https://apps.apple.com/app/apple-store/id6836123951?pt=128427043&ct=website&mt=8';
const APP_HREF = APP_LINK.replace(/&/g, '&amp;');
const APP_ID = '6836123951';
const BUILD_DAY = new Date().toISOString().slice(0, 10);
// Real "last changed" dates. Pages are written with these two stand-ins, and write() swaps in the day the
// page's content last changed. That day is remembered in src/page-dates.json (a fingerprint of each page
// plus its date), so a page only gets a new date when its words, pictures or links really change.
// Run the build and commit page-dates.json with any change to the site, or the changed pages will show the publish day.
const TODAY = '@@PAGE_DATE@@';
const UPDATED = '@@PAGE_MONTH@@';
const monthOf = (day) => new Date(day + 'T00:00:00Z').toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });
// One plain line on what Last App is. "Last app" is also an everyday phrase, so the site's structured data spells it out.
// The one sentence that says what the product is. Keep it word for word the same in llms.txt and the Organization schema; the homepage
// hero carries a shorter version (Troy found the full sentence too long there), so search engines and AI tools all read the same thing (SEO audit, December 2026).
const WHAT = 'Last App: Prepper’s Survival is an offline survival guide app for iPhone with first aid steps, disaster plans, prep checklists, offline maps and how-to guides saved on the phone, so they work with no power, no Wi-Fi and no cell service.';
const FIRST_DAY = '@@PAGE_FIRST@@'; // swapped for the day the page was first published
const DATES_FILE = path.join(path.dirname(fileURLToPath(import.meta.url)), 'src', 'page-dates.json');
const oldDates = fs.existsSync(DATES_FILE) ? JSON.parse(fs.readFileSync(DATES_FILE, 'utf8')) : {};
const pageDates = {};

const d = await loadData();
// Order guides by how much they matter in a real emergency and how often people search for them.
// (Our judgment of demand, not measured search volume.) Everything that lists guides follows this order.
const RANK = ['water', 'cpr', 'bleeding', 'choking', 'drowning', 'house-fire', 'heart-attack', 'stroke', 'poison', 'co-poison', 'power', 'food-cold', 'store-water', 'burn', 'warm', 'heat', 'cold', 'fire',
  'shelter', 'wound', 'dehydration', 'broken-bone', 'allergy', 'seizure', 'asthma', 'low-sugar', 'head-injury', 'eye-injury', 'gas-smell', 'car-water', 'snake-bite', 'insulin', 'find-water', 'cook', 'light', 'toilet', 'cool',
  'phone', 'cyberattack', 'no-phones', 'no-cards', 'cyber-ready', 'money-gone', 'lock-accounts', 'paper-backup', 'lost', 'signal', 'camp-start', 'camp-animals', 'camp-lightning', 'camp-plan', 'camp-pack', 'camp-site', 'camp-stream', 'camp-food', 'camp-sleep', 'camp-ticks', 'camp-feet', 'camp-toilet', 'camp-long', 'nuclear', 'fallout-clean', 'pandemic', 'baby-feed', 'baby-care', 'unrest', 'tear-gas', 'pets', 'pet-hurt', 'mold', 'tree-line', 'chainsaw', 'roof-tarp', 'well-flood', 'generator', 'elec-safe', 'car-no-start', 'jump-start', 'flat-tire', 'car-charge', 'radio-listen', 'lithium', 'keep-food', 'ration', 'garden', 'sick', 'firewood', 'forage', 'soap', 'latrine', 'find-way', 'trap',
  'birth', 'tooth', 'chickens', 'watch', 'mend', 'death', 'germs', 'remedies', 'meat', 'staples', 'save-seed', 'well', 'overheat', 'car-stuck', 'car-battery', 'car-check', 'solar-phone', 'battery-test', 'flashlight', 'walkie', 'fuel', 'siphon', 'bike-flat', 'solar-12v', 'inverter', 'wire-join', 'car-layup', 'bike-care', 'grain', 'soil',
  'goats', 'charcoal', 'rope', 'cloth', 'clay-pots', 'mud-brick', 'tan', 'lime', 'forge', 'teach', 'calendar', 'meeting', 'morale', 'elders'];
const DUO_URL = '/iphone-duo-survival-app/';
const rankOf = (id) => { const i = RANK.indexOf(id); return i < 0 ? RANK.length : i; };
const CARDS = [...d.QUICK_HELP].sort((a, b) => rankOf(a.id) - rankOf(b.id));
const missing = CARDS.filter((c) => !RANK.includes(c.id)).map((c) => c.id);
if (missing.length) console.warn('Guides with no rank (listed last):', missing.join(', '));
const LISTS = d.getChecklists();

// Guide counts are never typed by hand. The built-in count is the number of cards, and the
// library count comes from the published pack list (the same one the app reads) through the
// app's own guideCount(), so the site and the paywall always show the same number. If the pack list cannot be fetched, the last
// number we saw (site/src/library-count.json) is used.
const CATALOG_URL = 'https://github.com/troyo/last-app/releases/latest/download/catalog.json';
const countFile = path.join(here, 'src', 'library-count.json');
let libraryCount = JSON.parse(fs.readFileSync(countFile, 'utf8')).large;
try {
  const res = await fetch(CATALOG_URL, { signal: AbortSignal.timeout(20000) });
  if (!res.ok) throw new Error('HTTP ' + res.status);
  d.setCatalog(await res.json());
  const large = d.guideCount('large');
  if (large > 0) {
    if (large !== libraryCount) fs.writeFileSync(countFile, JSON.stringify({ large }) + '\n');
    libraryCount = large;
  }
} catch (e) {
  console.warn('Could not read the pack list (' + e.message + '). Using the saved library count: ' + libraryCount);
}
const LIB = libraryCount.toLocaleString('en-US');

// ---------- small helpers ----------
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const slugify = (s) => s.toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const lc = (s) => s.charAt(0).toLowerCase() + s.slice(1);
const clip = (s, n) => (s.length <= n ? s : s.slice(0, s.lastIndexOf(' ', n - 1)).replace(/[,;:.]$/, '') + '…');
// Search results show about 60 characters of a title and about 155 of a description. Pick the first
// version that fits whole, so nothing is cut off with "…" in Google.
const TITLE_MAX = 60;
const DESC_MAX = 155;
const fits = (list, n = DESC_MAX) => list.filter(Boolean).find((s) => s.length <= n) || clip(list.filter(Boolean).pop(), n);
const BRAND = ' | Last App';
const firstSentence = (t) => t.match(/^.*?[.?!](?=\s|$)/)?.[0] || t;
const plainTitle = (t) => t.replace(/ \| Last App$/, '');
// The same small drawings (an arrow on every row, a flame, a drop) repeat many times on the long list pages. Each drawing used more
// than once is written into the page one time and pointed at from everywhere else. It looks the same and roughly halves the big pages.
function shareIcons(html) {
  const seen = new Map();
  const re = /<path d="([^"]{60,})"\/>/g;
  const at = html.indexOf('<body');
  if (at < 0) return html;
  const start = html.indexOf('>', at) + 1;
  const body = html.slice(start);
  for (const [, p] of body.matchAll(re)) seen.set(p, (seen.get(p) || 0) + 1);
  const ids = new Map([...seen].filter(([, n]) => n > 1).map(([p], i) => [p, `g${i}`]));
  if (!ids.size) return html;
  const defs = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${[...ids].map(([p, id]) => `<path id="${id}" d="${p}"/>`).join('')}</defs></svg>`;
  return html.slice(0, start) + defs + body.replace(re, (all, p) => (ids.has(p) ? `<use href="#${ids.get(p)}"/>` : all));
}
// Accessibility attributes on the page's own part. They are left out of the page's fingerprint, so adding them does not re-date a page.
const MAIN_A11Y = ' id="main" tabindex="-1"';
const TABLE_A11Y = ' tabindex="0" role="region" aria-label="Comparison table, scrolls sideways"';
const pages = []; // every page written, for the sitemap and llms.txt
function write(rel, html) {
  if (rel.endsWith('.html')) {
    // Asset version stamps (?v=...) change when shared CSS or scripts change, which is not a change to this page.
    // Only the page's own part counts (title plus everything inside <main>), so a new footer link does not re-date every page.
    const own = (html.match(/<title>.*?<\/title>/s)?.[0] || '') + (html.match(/<main[\s>].*<\/main>/s)?.[0] || html);
    const print = crypto.createHash('sha256').update(own.replace(MAIN_A11Y, '').replace(TABLE_A11Y, '').replace(/\?v=[0-9a-f]+/g, '')).digest('hex').slice(0, 16);
    const was = oldDates[rel];
    const day = was && was.print === print ? was.day : BUILD_DAY;
    // The day the page was first published. It never changes once set.
    const first = was?.first || BUILD_DAY;
    pageDates[rel] = { day, first, print };
    html = html.replaceAll(FIRST_DAY, first).replaceAll(TODAY, day).replaceAll(UPDATED, monthOf(day));
  }
  if (rel.endsWith('.html')) html = shareIcons(html);
  const file = path.join(dist, rel);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, html);
}

const FALLBACK_ICON = 'M480-80q-83 0-156-31.500T197-197q-54-54-85.500-127T80-480q0-83 31.500-156T197-763q54-54 127-85.500T480-880q83 0 156 31.500T763-763q54 54 85.500 127T880-480q0 83-31.500 156T763-197q-54 54-127 85.500T480-80Z';
// Icons the app's set has no drawing for. Without a stand-in they would show as a plain dot.
const ICON_SWAP = { snake: 'bandage', axe: 'campfire', cellphone: 'radio-handheld', 'format-list-checks': 'clipboard-list-outline' };
function icon(name, hue, cls = '') {
  const p = d.SYMBOL_PATH[d.SYMBOL_NAME[ICON_SWAP[name] || name]] || FALLBACK_ICON;
  // One quiet icon style. Red stays for emergencies only.
  return `<span class="ico ${cls}${hue === 'red' ? ' em' : ''}"><svg viewBox="0 -960 960 960" aria-hidden="true"><path d="${p}"/></svg></span>`;
}
const GO = '<svg class="go" viewBox="0 0 24 24" aria-hidden="true"><path d="M9.3 5.3a1 1 0 0 1 1.4 0l6 6a1 1 0 0 1 0 1.4l-6 6a1 1 0 1 1-1.4-1.4l5.3-5.3-5.3-5.3a1 1 0 0 1 0-1.4z"/></svg>';
const PRINTER = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3h10v5H7zM5 9h14a3 3 0 0 1 3 3v6h-4v3H6v-3H2v-6a3 3 0 0 1 3-3zm3 6v4h8v-4z"/></svg>';
const TICK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm4.7 7.7-5.4 6a1 1 0 0 1-1.5 0l-2.5-2.6a1 1 0 1 1 1.4-1.4l1.8 1.8 4.7-5.2a1 1 0 0 1 1.5 1.4z"/></svg>';
const APPLE = '<svg viewBox="0 0 24 24" fill="#fff" aria-hidden="true"><path d="M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701"/></svg>';
// Apple's official badge, served from Apple's own marketing tools (their standard embed).
const BADGE_SRC = 'https://tools.applemediaservices.com/api/badges/download-on-the-app-store/black/en-us?size=250x83';
const badge = (where) =>
  `<a class="badge" href="${APP_HREF}" data-cta="${where}"><img src="${BADGE_SRC}" alt="Download on the App Store" width="174" height="58"></a>`;

// ---------- pictures ----------
const copied = new Map();
// Two pictures were saved with a white frame around them. The site trims it off.
const FRAMED = new Set(['water-bleach.webp', 'rb-lime-0.webp']);
const trimmed = {};
for (const dir of ['assets']) for (const f of fs.readdirSync(path.join(root, dir), { recursive: true })) {
  if (path.basename(path.dirname(f)) === 'dark') continue; // the app's night copies
  if (FRAMED.has(path.basename(f))) trimmed[path.basename(f)] = await sharp(path.join(root, dir, f)).extract({ left: 48, top: 35, width: 984, height: 710 }).resize(1080, 780, { fit: 'fill' }).webp({ quality: 86 }).toBuffer();
}
function pic(file) {
  if (!file) return null;
  if (!copied.has(file)) {
    const name = path.basename(file);
    fs.mkdirSync(path.join(dist, 'img/steps'), { recursive: true });
    const bytes = trimmed[name] || fs.readFileSync(file);
    fs.writeFileSync(path.join(dist, 'img/steps', name), bytes);
    // Pictures are cached for 30 days, so a redrawn picture needs a new address.
    copied.set(file, `/img/steps/${name}?v=${crypto.createHash('md5').update(bytes).digest('hex').slice(0, 8)}`);
  }
  return copied.get(file);
}
function stepPic(card, i) {
  const dia = card.pictures?.[i];
  if (dia && d.DIAGRAMS[dia]) return { src: pic(d.DIAGRAMS[dia].image), alt: d.DIAGRAMS[dia].alt };
  const f = d.stepPicture(card.id, i);
  return f ? { src: pic(f), alt: '' } : null;
}

// ---------- where everything lives ----------
const TOPICS = [
  { id: 'first-aid', title: 'First aid', h1: 'First aid guide: what to do when help can’t come', icon: 'medical-bag', hue: 'red',
    blurb: 'Bleeding, CPR, choking, heart attack, stroke, poison, asthma, burns, broken bones and more. Big, plain steps with pictures, for when you are on your own.' },
  { id: 'outdoor-survival', title: 'Outdoor survival', h1: 'Outdoor survival basics', icon: 'tent', hue: 'green',
    blurb: 'Safe water, fire, shelter, signaling and what to do if you are lost.' },
  { id: 'camping', title: 'Camping with no signal', h1: 'Camping with no cell service: the complete guide', icon: 'tent', hue: 'green',
    blurb: 'Everything for a trip where your phone can’t call anyone: a trip plan, the 10 essentials, a safe campsite, bears, lightning, streams, ticks and staying warm at night. Also for anyone lost or living outside when the grid goes down.' },
  { id: 'power-outage', title: 'Power outage', h1: 'Living through a power outage', icon: 'power-off', hue: 'violet',
    blurb: 'Light, heat, cooking, food, water and toilets when the grid is down, using what is already in the house.' },
  { id: 'big-emergencies', title: 'Big emergencies', h1: 'House fires, cyberattacks, nuclear fallout and riots: what to do', icon: 'radioactive', hue: 'coral',
    blurb: 'A fire at home, a car in water, a cyberattack, nuclear fallout, a disease spreading fast or riots. Calm, plain steps for the emergencies people fear most.' },
  { id: 'babies-and-pets', title: 'Babies and pets', h1: 'Babies and pets in an emergency', icon: 'paw', hue: 'brown',
    blurb: 'Feeding a baby with no power or clean water, keeping a baby warm and sleeping safely, and keeping pets safe and helping a hurt one.' },
  { id: 'storm-cleanup', title: 'Storm cleanup', h1: 'Storm damage cleanup: a safety checklist, step by step', icon: 'home-roof', hue: 'teal',
    blurb: 'What to check before you start, a gas smell or a downed power line, the photos to take for insurance, and how to clear trees, tarp a roof and dry out a flooded house before mold sets in.' },
  { id: 'vehicles', title: 'Vehicles and fuel', h1: 'Keep a car or bike running with no mechanic', icon: 'car-wrench', hue: 'coral',
    blurb: 'A car that will not start, a flat tire, an overheating engine, old fuel and bicycle repairs, in plain steps for people who have never opened a hood.' },
  { id: 'power-radio', title: 'Power, batteries and radio', h1: 'Power, batteries and radio when the grid is down', icon: 'solar-power', hue: 'sun',
    blurb: 'Generator safety, charging from a car or the sun, testing batteries, fixing a flashlight, finding news on a radio and talking by walkie-talkie.' },
  { id: 'long-term-survival', title: 'Long-term survival', h1: 'Long-term survival skills', icon: 'sprout', hue: 'teal',
    blurb: 'The weeks and months after: food, sanitation, caring for the sick, keeping watch and getting through winter.' },
  { id: 'rebuild', title: 'Rebuild', h1: 'Skills to rebuild from scratch', icon: 'anvil', hue: 'brown',
    blurb: 'Old skills worth keeping: growing staple food, making rope, cloth, pots, bricks and tools, and living well as a group.' },
];
const FIRST_AID = new Set(['bleeding', 'cpr', 'choking', 'drowning', 'burn', 'broken-bone', 'heat', 'cold', 'snake-bite', 'seizure', 'dehydration', 'wound', 'allergy', 'head-injury', 'heart-attack', 'stroke', 'poison', 'eye-injury', 'asthma', 'low-sugar', 'co-poison']);
const MEDICAL = new Set([...FIRST_AID, 'sick', 'birth', 'tooth', 'death', 'remedies', 'elders', 'tear-gas', 'fallout-clean', 'insulin']);
const topicOf = (c) =>
  c.group === 'camp' ? 'camping' : c.group === 'crisis' ? 'big-emergencies' : c.group === 'family' ? 'babies-and-pets' : c.group === 'cleanup' ? 'storm-cleanup' :
  c.group === 'vehicle' ? 'vehicles' : c.group === 'electric' ? 'power-radio' : c.group === 'outage' ? 'power-outage' : c.group === 'long' ? 'long-term-survival' : c.group === 'rebuild' ? 'rebuild' : FIRST_AID.has(c.id) ? 'first-aid' : 'outdoor-survival';

const H1 = {
  'head-injury': 'Head injury: what to do, and the danger signs to watch for', 'heart-attack': 'Heart attack: signs, aspirin and what to do with no ambulance',
  stroke: 'Stroke: how to spot it and what to do',
  poison: 'Someone swallowed poison: what to do', 'eye-injury': 'Eye injury: what to do for a splash, dirt or a hit',
  asthma: 'Asthma attack: what to do, with or without an inhaler', 'low-sugar': 'Low blood sugar: what to do',
  'co-poison': 'Carbon monoxide poisoning: signs and what to do', insulin: 'How to keep insulin cool with no power',
  'house-fire': 'House fire: how to get out safely', 'car-water': 'Car sinking in water: how to get out',
  cyberattack: 'Cyberattack happening now: what to do first', 'cyber-ready': 'Get your home ready for a cyberattack: 8 steps',
  'money-gone': 'Money missing from your bank account: what to do right now', 'lock-accounts': 'Protect your bank accounts and identity from hackers', 'paper-backup': 'Make a paper backup sheet for your household',
  'no-phones': 'Phones and internet down: how to reach family and get news', 'no-cards': 'Cards and ATMs down: how to pay for food and gas',
  'gas-smell': 'Gas smell in the house: what to do', 'tree-line': 'Tree or wire down on a power line: what to do',
  'well-flood': 'How to clean a well after a flood',
  'camp-start': 'Camping with no cell service: what to do before and during your trip', 'camp-plan': 'How to leave a trip plan before you lose signal',
  'camp-pack': 'The 10 essentials: what to pack for camping with no signal', 'camp-site': 'How to pick a safe campsite',
  'camp-animals': 'Bear or mountain lion nearby: what to do', 'camp-food': 'How to keep food away from bears and animals at camp',
  'camp-lightning': 'Lightning while camping: how to stay safe', 'camp-stream': 'How to cross a stream or river safely on foot',
  'camp-sleep': 'How to sleep warm in a tent on a cold night', 'camp-ticks': 'Ticks and poison ivy: what to do outdoors',
  'camp-feet': 'Blisters and sore feet on a hike: how to treat them', 'camp-toilet': 'How to go to the toilet outdoors (cathole)',
  'camp-long': 'How to live at a camp for weeks when the grid is down',
  drowning: 'Someone is drowning: how to help without going under', nuclear: 'Nuclear blast or fallout: what to do', 'fallout-clean': 'How to wash off radioactive fallout',
  pandemic: 'How to stay well when a disease is spreading', unrest: 'Riots or civil unrest nearby: how to stay safe', 'tear-gas': 'Tear gas or pepper spray: what to do',
  'baby-feed': 'How to feed a baby with no power or clean water', 'baby-care': 'How to keep a baby warm and safe with no power',
  pets: 'How to keep pets safe in a disaster', 'pet-hurt': 'Pet first aid when there is no vet', chainsaw: 'How to use a chainsaw safely after a storm',
  'roof-tarp': 'How to cover a damaged roof with a tarp safely', mold: 'How to clean up a flooded house and stop mold',
  'car-no-start': 'Car won’t start: what to check, step by step', 'jump-start': 'How to jump-start a car safely', 'flat-tire': 'How to change a flat tire',
  overheat: 'Engine overheating: what to do', 'car-stuck': 'How to get a car unstuck from mud, snow or sand', 'car-check': 'The 5-minute car check anyone can do',
  'car-battery': 'How to keep a car battery from dying', fuel: 'How long gas lasts, and how to store fuel safely', siphon: 'How to move fuel between tanks safely',
  'car-layup': 'How to store a car for months', 'bike-flat': 'How to fix a flat bike tire', 'bike-care': 'How to keep a bicycle running',
  'elec-safe': 'Electricity safety rules for a power outage', generator: 'How to run a generator safely', 'battery-test': 'How to test a battery with a multimeter',
  'car-charge': 'How to charge a phone from a car in a power outage', 'solar-phone': 'How to charge a phone with a small solar panel', 'solar-12v': 'How to connect a solar panel to a 12-volt battery',
  inverter: 'How to run a plug-in device from a car battery', flashlight: 'How to fix a flashlight that won’t turn on', 'wire-join': 'How to join a broken wire safely',
  lithium: 'Swollen or hot battery: what to do', 'radio-listen': 'How to find news on a radio when phones are down', walkie: 'How to use walkie-talkies in an emergency',
  bleeding: 'How to stop bad bleeding', cpr: 'How to do CPR when someone is not breathing', choking: 'What to do when someone is choking',
  burn: 'How to treat a burn', 'broken-bone': 'How to treat a broken bone or bad sprain', heat: 'Overheating: how to cool someone down fast',
  cold: 'Too cold: how to warm someone up safely', water: 'How to make water safe to drink', lost: 'Lost outdoors: what to do',
  power: 'Power is out: what to do first', 'snake-bite': 'Snake bite: what to do', seizure: 'What to do when someone has a seizure',
  dehydration: 'Diarrhea and vomiting: how to stop dehydration', wound: 'How to clean and cover a cut', allergy: 'Bad allergic reaction: what to do',
  toilet: 'How to use a toilet with no running water', tooth: 'Toothache: what to do with no dentist', watch: 'How to set up a night watch and group rules',
  forage: 'How to find wild food you can trust', death: 'What to do when someone dies', germs: 'Germs: why washing and boiling keep you well',
  grain: 'How to turn grain into bread', remedies: 'Simple, safe home remedies', firewood: 'How to get firewood ready for winter',
  'food-cold': 'How to keep food from spoiling in a power outage', phone: 'How to make your phone battery last', 'store-water': 'How to save water before the taps stop',
  sick: 'How to care for someone who is sick', birth: 'How to help a baby be born', warm: 'How to stay warm with no heat', cool: 'How to stay cool with no AC',
  light: 'How to make light in a blackout', cook: 'How to cook with no power', mend: 'How to mend clothes and sharpen tools',
  elders: 'How to care for the old and dying', staples: 'How to grow beans and potatoes', chickens: 'How to keep chickens', goats: 'How to keep goats for milk',
  'find-way': 'How to find your way without GPS', meat: 'How to dry, smoke and salt meat', 'keep-food': 'How to keep food without a fridge',
};
const h1Of = (c) => H1[c.id] || `How to ${lc(c.title)}`;
const cardUrl = (c) => `/guides/${slugify(h1Of(c))}/`;
const byId = Object.fromEntries(CARDS.map((c) => [c.id, c]));

const HAZ = {
  hurricane: { slug: 'hurricane', a: 'a hurricane', h1: 'Hurricane preparedness: before, during and after' },
  tornado: { slug: 'tornado', a: 'a tornado', h1: 'Tornado safety: before, during and after' },
  earthquake: { slug: 'earthquake', a: 'an earthquake', h1: 'Earthquake safety: before, during and after' },
  wildfire: { slug: 'wildfire', a: 'a wildfire', h1: 'Wildfire safety: before, during and after' },
  flood: { slug: 'flood', a: 'a flood', h1: 'Flood safety: before, during and after' },
  winter: { slug: 'winter-storm', a: 'a winter storm', h1: 'Winter storm and blizzard survival' },
  heat: { slug: 'extreme-heat', a: 'extreme heat', h1: 'Extreme heat: how to get through a heat wave' },
};
const hazUrl = (h) => `/disasters/${HAZ[h.id]?.slug || h.id}/`;
const LIST = {
  '3-days': { slug: '3-day-emergency-kit', h1: '3-day survival kit checklist (72-hour kit)' },
  '2-weeks': { slug: '2-week-emergency-supply-list', h1: '2-week emergency supply list' },
  '3-months': { slug: '3-month-food-and-water-supply', h1: '3-month food and water supply list' },
  '1-year': { slug: '1-year-prepper-supply-list', h1: '1-year prepper supply list' },
};
const listUrl = (l) => `/prep/${LIST[l.id]?.slug || l.id}/`;
// The hand-written checklist pages (src/prep-pages.mjs) live beside the app's own lists under /prep/.
const prepUrl = (g) => `/prep/${g.slug}/`;
const prepRow = (g) => row(g.icon, g.hue, g.name, g.sub, prepUrl(g));
const SIT = {
  hurt: { slug: 'someone-is-hurt', h1: 'Someone’s hurt: where to start' },
  power: { slug: 'power-is-out', h1: 'Power’s out: what to do, in order' },
  water: { slug: 'no-water', h1: 'No water: what to do when the taps stop' },
  storm: { slug: 'storm-coming', h1: 'Storm coming: how to get ready fast' },
  temp: { slug: 'too-hot-or-too-cold', h1: 'Too hot or too cold: how to stay safe' },
  leave: { slug: 'need-to-leave', h1: 'Need to leave: how to evacuate fast' },
};
const sitUrl = (s) => `/help/${SIT[s.id]?.slug || s.id}/`;
// The first aid skill path is part of /guides/first-aid/ (one first aid page, not two that compete in Google).
// /skills/first-aid/ forwards there (vercel.json).
const FIRST_AID_URL = '/guides/first-aid/';
const skillUrl = (p) => (p.id === 'medicine' ? `${FIRST_AID_URL}#learn-in-order` : `/skills/${slugify(p.title)}/`);
const YEAR_URL = '/prep/first-year-plan/';
const TOURNIQUET_URL = `/guides/${TOURNIQUET.slug}/`; // a website page, not one of the app's guides

/** Turns a link the app uses (/help/cpr) into this site's address. */
function appHref(href) {
  if (!href) return null;
  const [, kind, id] = href.split('/');
  if (kind === 'help' && byId[id]) return cardUrl(byId[id]);
  if (kind === 'hazard') { const h = d.HAZARDS.find((x) => x.id === id); if (h) return hazUrl(h); }
  if (kind === 'checklist') { const l = LISTS.find((x) => x.id === id); if (l) return listUrl(l); }
  if (kind === 'situation') { const s = d.SITUATIONS.find((x) => x.id === id); if (s) return sitUrl(s); }
  return null;
}

// ---------- shared page shell ----------
const ld = (o) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`;
const crumbsLd = (trail) => ({
  '@context': 'https://schema.org', '@type': 'BreadcrumbList',
  itemListElement: trail.map(([name, url], i) => ({ '@type': 'ListItem', position: i + 1, name, item: SITE + url })),
});

// Search titles and descriptions. A hand-written line in src/seo-meta.mjs (for the pages people
// already find in Google) wins over the generated one. Counts are filled in from the catalog, never typed.
let stepsByUrl;
const metaSeen = [];
function searchMeta(url, title, desc) {
  stepsByUrl ||= Object.fromEntries(CARDS.map((c) => [cardUrl(c), c.steps.length]));
  const o = SEO[url];
  if (o) {
    const fill = (t) => t.replace(/\{(\w+)\}/g, (_, k) => {
      const v = { steps: stepsByUrl[url], guides: CARDS.length.toLocaleString('en-US'), lib: LIB, year: new Date().getUTCFullYear() }[k];
      if (v === undefined) throw new Error(`seo-meta.mjs: no value for {${k}} on ${url}`);
      return v;
    });
    if (o.title) title = fill(o.title);
    if (o.desc) desc = fill(o.desc);
  }
  title = plainTitle(title);
  if (!/Last App/.test(title) && title.length + BRAND.length <= TITLE_MAX) title += BRAND;
  return { title, desc };
}

// The Meta Pixel (in Tag Manager) only runs where ad_storage is granted. We have no cookie banner, so it is
// denied in the EU, EEA, UK and Switzerland, where ad pixels need consent first. Google Analytics is not affected.
const NO_AD_PIXEL = 'AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE IS LI NO GB CH'.split(' ');
const AD_CONSENT = `gtag('consent', 'default', { ad_storage: 'granted' });
  gtag('consent', 'default', { ad_storage: 'denied', region: ${JSON.stringify(NO_AD_PIXEL)} });`;

function head({ title, desc, url, image = '/img/og.jpg', type = 'website', extra = '' }) {
  ({ title, desc } = searchMeta(url, title, desc));
  metaSeen.push({ url, title, desc });
  return `<!doctype html>
<html lang="en">
<head>
<!-- Google tag -->
<script async src="https://www.googletagmanager.com/gtm.js?id=GTM-5WTGV8HN"></script>
<script>
  window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  ${AD_CONSENT}
  gtag('js', new Date());
  document.documentElement.className = 'js';
</script>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${SITE}${url}">
<meta name="apple-itunes-app" content="app-id=${APP_ID}">
<meta name="google-site-verification" content="TQ18BcWtZMLxUO6Uf_GuZG5cr7TEb2vV7c5IuUnNfk0">
<meta name="msvalidate.01" content="52CC3405FCAD399B8BE58BA3007897AE">
<meta property="og:type" content="${type}">
<meta property="og:site_name" content="Last App">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${SITE}${url}">
<meta property="og:image" content="${SITE}${image}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="theme-color" content="#0e3b2c">
<link rel="icon" href="/favicon.png">
<link rel="apple-touch-icon" href="/img/icon-180.png">
<link rel="preload" href="/fonts/InterDisplay-SemiBold.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/styles.css?v=${ver('styles.css')}">
${extra}
</head>`;
}

const MAG = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" stroke-width="2.3"/><path d="M15.5 15.5 21 21" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"/></svg>';
// Looks like a search box. Opens the search window (site.js); without scripts it goes to the list of guides.
const findBox = (hint) => `<a class="find-box" href="/guides/" data-find>${MAG}<span>${esc(hint)}</span></a>`;
const topbar = () => `<a class="skip" href="#main">Skip to main content</a><header class="top"><div class="wrap">
  <a class="brand" href="/"><img src="/img/icon-96.png" alt="" width="38" height="38">Last App</a>
  <nav class="main" aria-label="Main"><a href="/guides/">Guides</a><a href="/disasters/">Disasters</a><a href="/prep/">Get ready</a><a href="/tools/">Calculators</a></nav>
  <a class="find-btn" href="/guides/" data-find aria-label="Search the guides">${MAG}<span>Search</span></a>
  <a class="get" href="${APP_HREF}" data-cta="top">Get the app</a>
  <details class="menu"><summary aria-label="Menu"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg></summary>
    <nav aria-label="Menu"><a href="/guides/">Guides</a><a href="/disasters/">Disasters</a><a href="/prep/">Get ready</a><a href="/tools/">Calculators</a><a href="/help/">What’s happening?</a><a href="/grid-down/">Grid down</a><a href="/best-offline-survival-app/">Best survival apps</a><a href="/about/">About</a></nav></details>
</div></header>`;

const li = (t, u) => `<li><a href="${u}">${esc(t)}</a></li>`;
function footer() {
  const pick = (ids) => ids.map((id) => li(byId[id].title, cardUrl(byId[id]))).join('');
  return `<footer><div class="wrap">
  <div class="fcols">
    <div><h2>First aid</h2><ul>${pick(['bleeding', 'cpr', 'choking', 'burn', 'broken-bone', 'wound', 'allergy', 'seizure'])}${li(TOURNIQUET.name, TOURNIQUET_URL)}${li('All first aid', '/guides/first-aid/')}</ul></div>
    <div><h2>Power’s out</h2><ul>${pick(['power', 'light', 'warm', 'cool', 'cook', 'food-cold', 'toilet', 'phone'])}${li('If the grid goes down', GRID_HUB)}${li('All power outage guides', '/guides/power-outage/')}</ul></div>
    <div><h2>Disasters</h2><ul>${d.HAZARDS.map((h) => li(h.title, hazUrl(h))).join('')}${li('All disaster guides', '/disasters/')}</ul></div>
    <div><h2>Get ready</h2><ul>${LISTS.map((l) => li(LIST[l.id].h1.replace(' checklist', ''), listUrl(l))).join('')}${PREP_PAGES.map((g) => li(g.name, prepUrl(g))).join('')}${GEAR_PAGES.map((g) => li(g.name, prepUrl(g))).join('')}${li('First-year survival plan', YEAR_URL)}${li('All prep lists', '/prep/')}</ul></div>
    <div><h2>Survival skills</h2><ul>${pick(['water', 'find-water', 'fire', 'shelter', 'signal', 'lost'])}${TOPICS.slice(3).map((t) => li(t.title, `/guides/${t.id}/`)).join('')}${li('All survival guides', '/guides/')}</ul></div>
    <div><h2>Last App</h2><ul>${li('Download for iPhone', APP_HREF)}${li('Home', '/')}${li('Learn a skill path', '/skills/')}${li('What’s happening?', '/help/')}${li('About', '/about/')}${li('Calculators', '/tools/')}${li('Prepper glossary', '/glossary/')}${li('Best survival apps for preppers', '/best-offline-survival-app/')}${li('Survival app for iPhone Duo', DUO_URL)}${li('How we write these', '/how-we-write/')}${li('Sources', '/sources/')}${li('Support', '/support/')}${li('Accessibility', '/accessibility/')}${li('Privacy', '/privacy/')}${li('Terms', '/terms/')}</ul></div>
  </div>
  <div class="legal">
    <a class="brand" href="/"><img src="/img/icon-96.png" alt="" width="38" height="38">Last App</a>
    <p>Last App gives general information only. It is not medical advice and does not replace a doctor, emergency services or training. If you can reach emergency services, do that first.</p>
    <p>© ${new Date().getFullYear()} Last App. Apple and App Store are trademarks of Apple Inc.</p>
  </div>
</div></footer>`;
}

// Desktop only: hovering the badge opens a small card with a code to scan. Phones never load or see it.
const scanCode = (px) => `<span class="scan-code"><img src="/qr-app.svg?v=${ver('static/qr-app.svg')}" alt="" width="${px}" height="${px}" loading="lazy"><img class="scan-icon" src="/img/icon-96.png" alt="" width="26" height="26" loading="lazy"></span>`;
// Guide pages have a quiet light side column, so there the code is always on show (desktop only).
const scanShow = () => `<span class="scan-show" aria-hidden="true">${scanCode(84)}<span>Or scan with your iPhone camera</span></span>`;
const scanBadge = (where) => `<span class="scan">${badge(where)}<span class="scan-pop" aria-hidden="true">${scanCode(120)}<b>Scan with your iPhone camera</b></span></span>`;
const stick = ([b, t] = ['Want all of this offline?', 'Works with no signal']) => `<div class="stick" role="region" aria-label="Get the app"><img src="/img/icon-96.png" alt="" width="42" height="42"><div><b>${esc(b)}</b><span>${esc(t)}</span></div><a class="get" href="${APP_HREF}" data-cta="stick" aria-label="Get Last App on the App Store">Get</a></div>`;

// Every content page points at the comparison page, the site's main "best survival app" page.
const compareLink = `<a class="side-compare" href="/best-offline-survival-app/"><b>Comparing survival apps?</b><span>See which ones still work with no signal</span></a>`;
const appCard = (line, head = 'Want all of this offline on your phone forever?') => `<aside class="appcard">
  <img class="icon" src="/img/icon-180.png" alt="Last App icon" width="76" height="76" loading="lazy">
  <h2>${esc(head)}</h2>
  <p>${esc(line)}</p>
  ${badge('side')}
  <span class="fine">Free to download.</span>
</aside>`;

// Pages show their full content. The "lock" box lists what the app adds on top (offline, sized lists, maps, ticks).
const LOCK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a5 5 0 0 0-5 5v3H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8a2 2 0 0 0-2-2h-1V7a5 5 0 0 0-5-5zm-3 8V7a3 3 0 0 1 6 0v3H9z"/></svg>';
const lockBox = (items, where = 'lock', lead = 'The rest of this is in Last App', head = 'Want all of this offline on your phone forever?') => `<div class="lock"><picture class="lock-ph" aria-hidden="true"><source media="(max-width: 760px)" srcset="/img/hero/dusk-m.webp?v=${HV['dusk-m']}"><img src="/img/hero/dusk.webp?v=${HV.dusk}" alt="" width="2200" height="1228" loading="lazy" decoding="async"></picture><div class="lock-in"><h2>${esc(head)}</h2><p>${lead}:</p><ul>${items.filter(Boolean).map((x) => `<li>${LOCK}<span>${esc(x)}</span></li>`).join('')}</ul><div class="cta-row">${badge(where)}<span class="fine">Free to download. Works with no signal.</span></div></div></div>`;
const moreLine = (n, what) => (n > 0 ? `<a class="more-in-app" href="${APP_HREF}" data-cta="more">${LOCK}<span>${n} more ${n === 1 ? what.replace(/s\b/, '') : what} in the app</span></a>` : '');
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
// Extra writing for the strongest pages: intro, what to have, common questions, sources.
const mergeSrc = (...lists) => { const seen = new Set(); return lists.flat().filter((x) => x && !seen.has(x.url + x.title) && seen.add(x.url + x.title)); };
const shortBy = (by) => (by.match(/\(([^)]+)\)\s*$/)?.[1] || by);
const byline = (src) => `<p class="byline">${src.length ? `<a href="#sources">Sources: ${esc([...new Set(src.map((x) => shortBy(x.by)))].slice(0, 4).join(', '))}</a><i> · </i>` : ''}<span>By <a href="/about/">Last App</a>, the offline survival app for iPhone</span><i> · </i><span>Updated <time datetime="${TODAY}">${UPDATED}</time></span><i> · </i><a href="/how-we-write/">How we write these</a></p>`;
const introBlock = (x) => (x?.intro ? `<p class="intro">${esc(x.intro)}</p>` : '');
const haveBlock = (x) => (x?.have ? `<div class="block"><h2>What to have on hand</h2><p class="lead">None of it? The steps below still work with what is in most homes.</p><ul class="check have">${x.have.map((t) => `<li>${esc(t)}</li>`).join('')}</ul></div>` : '');
const faqBlock = (x) => (x?.faq ? `<div class="block"><h2>Common questions</h2><div class="qa">${x.faq.map(([q, a], i) => `<details name="faq"${i === 0 ? ' open' : ''}><summary><h3>${esc(q)}</h3></summary><p>${esc(a)}</p></details>`).join('')}</div></div>` : '');
const faqLd = (x) => (x?.faq ? { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: x.faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) } : null);
const sourcesBlock = (src, lead) => (src.length ? `<div class="block" id="sources"><h2>Sources</h2><p class="lead">${lead}</p><ul class="sources">${src.map((x) => `<li><a href="${esc(x.url)}" rel="noopener${/apps\.apple\.com/.test(x.url) ? ' nofollow' : ''}">${esc(x.by)}: ${esc(x.title)}</a></li>`).join('')}</ul><a class="more-link" href="/sources/">Every source we use</a></div>` : '');
const inlineApp = (h, p) => `<div class="inline-app"><div><h2>${esc(h)}</h2><p>${esc(p)}</p></div>${badge('inline')}</div>`;

// ---------- Blue Hour inner pages ----------
// Every guide, disaster, list and skill page opens with a navy band holding its title and its own first picture. The short answer sits in a
// white card that overlaps the photo, a list of what is on the page runs down the left, and the article reads on the right.
const divEnd = (html, start) => {
  const re = /<div\b|<\/div>/g; re.lastIndex = start;
  let depth = 0, m;
  while ((m = re.exec(html))) { if (m[0] === '</div>') { if (--depth === 0) return re.lastIndex; } else depth++; }
  return -1;
};
const cut = (html, open) => { const a = html.indexOf(open); if (a < 0) return [html, '']; const b = divEnd(html, a); return [html.slice(0, a) + html.slice(b), html.slice(a, b)]; };
function blueHour(body, crumbs, nums, lead) {
  let [rest, top] = cut(body, '<div class="head">');
  if (!top) [rest, top] = cut(body, '<div class="hub-head">');
  if (!top) return null;
  let answer, side;
  [rest, answer] = cut(rest, '<div class="answer">');
  [rest, side] = cut(rest, '<div class="side">');
  const toc = [];
  rest = rest.replace(/<div class="block"([^>]*)><h2>(.*?)<\/h2>/g, (all, attrs, t) => {
    const text = t.replace(/<[^>]+>/g, '');
    const id = attrs.match(/id="([^"]+)"/)?.[1] || slugify(text.replace(/&[a-z]+;/g, ' '));
    toc.push([id, text]);
    return `<div class="block"${/id="/.test(attrs) ? attrs : ` id="${id}"${attrs}`}><h2>${t}</h2>`;
  });
  const numsHTML = nums?.length ? `<div class="quick-b"><h2>The numbers to remember</h2><ul class="nums">${nums.map(([n, t]) => `<li><b>${esc(n)}</b><span>${esc(t)}</span></li>`).join('')}</ul></div>` : '';
  const quick = answer ? `<div class="quick${numsHTML ? '' : ' solo'}">${answer.replace('<div class="answer">', '<div class="quick-a">')}${numsHTML}</div>` : '';
  const line = side.match(/<p>(.*?)<\/p>/s)?.[1];
  const sideHead = side.match(/<h2>(.*?)<\/h2>/s)?.[1] || '';
  const sideHTML = side ? `<aside class="side">${toc.length > 1 ? `<nav class="toc" aria-label="On this page"><b>On this page</b><ol>${toc.map(([id, t]) => `<li><a href="#${id}">${t}</a></li>`).join('')}</ol></nav>` : ''}<div class="mini"><b>${/^Want all of this/.test(sideHead) ? 'Keep this when the signal is gone.' : sideHead}</b>${line ? `<p>${line}</p>` : ''}${badge('side')}<span class="fine">Free to download.</span>${scanShow()}</div>${side.match(/<a class="side-compare".*?<\/a>/s)?.[0] || ''}</aside>` : '';
  if (side) rest = rest.replace('<div class="cols">', `<div class="cols">${sideHTML}`);
  if (quick) rest = rest.replace(/^<div class="wrap">/, `<div class="wrap">${quick}`);
  // Phones have no side column, so the same list becomes one row of links under the title, with the steps first.
  const go = toc.find(([id]) => id === 'step-by-step' || id === 'do-this-now');
  const jumps = [...(go ? [go] : []), ...toc.filter((x) => x !== go && !/^(more-|read-next|related|work-it-out|other-|want-all|get-this)/.test(x[0]))].slice(0, 5);
  const jump = jumps.length > 1 && !/class="calc[" ]/.test(rest) ? `<nav class="jump" aria-label="Jump to">${jumps.map((x) => `<a href="#${x[0]}"${x === go ? ' class="main"' : ''}>${x === go ? 'Go to the steps' : x[1]}</a>`).join('')}</nav>` : '';
  if (jump) top = top.replace(/<\/div>\s*$/, `${jump}</div>`);
  // The top shows the page's own first picture (a guide's first step, a disaster's first move). Pages with no picture get plain navy.
  const m = rest.match(/<img src="(\/img\/steps\/[^"]+)" alt="([^"]*)"/);
  const fig = lead ? `<figure class="bh-fig"><img src="/img/lead/${lead.pic}?v=${ver(`lead/${lead.pic}`)}" alt="${esc(lead.alt)}" width="1080" height="780" fetchpriority="high" decoding="async"></figure>` : m ? `<figure class="bh-fig"><img src="${m[1]}" alt="${m[2]}" width="1080" height="780" fetchpriority="high" decoding="async"></figure>` : '';
  return `<section class="bh${quick ? ' has-quick' : ''}${fig ? ' has-fig' : ''}"><div class="wrap">${crumbs}${top}${fig}</div></section>${rest}`;
}

function page({ url, title, desc, trail, body, lds = [], image, priority = 0.6, summary, nums, stickText }) {
  pages.push({ url, title: searchMeta(url, title, desc).title, desc: summary || desc, priority });
  const crumbsOf = (cls) => (trail
    ? `<nav class="crumbs${cls}" aria-label="Breadcrumb">${trail.map(([n, u], i) => (i < trail.length - 1 ? `<a href="${u}">${esc(n)}</a><span>›</span>` : `<b>${esc(n)}</b>`)).join('')}</nav>`
    : '');
  // A page in src/leads.mjs has its own share image, drawn by make-share.mjs.
  const share = `share/${url.split('/').filter(Boolean).pop()}.jpg`;
  if (LEADS[url] && fs.existsSync(path.join(here, 'src', share))) image = `/img/${share}?v=${ver(share)}`;
  // Every article says when it was first published and carries a picture: its own first one, or the share image.
  const isArticle = lds.some((x) => x?.['@type'] === 'Article');
  lds = lds.map((x) => (x?.['@type'] === 'Article' ? { ...x, image: [SITE + (image || '/img/og.jpg')], datePublished: FIRST_DAY } : x));
  const bh = blueHour(body.trim(), crumbsOf(''), nums, LEADS[url]);
  const html = `${head({ title, desc, url, image, type: isArticle ? 'article' : 'website', extra: [...lds.filter(Boolean), trail && crumbsLd(trail)].filter(Boolean).map(ld).join('\n') })}
<body class="page${bh ? ' bhp' : ''}">
${topbar()}
<main${MAIN_A11Y}>${bh || crumbsOf(' wrap') + body}</main>
${closer()}
${footer()}
${stick(stickText)}
<script src="/site.js?v=${ver('site.js')}" defer></script>
</body></html>`;
  write(url === '/' ? 'index.html' : url.replace(/^\//, '') + 'index.html', html);
}

// The cabin, photographed at five times of day. The page fades from one to the next.
const PHASES = ['night', 'dawn', 'morning', 'day', 'dusk'];
// Photos are cached for 30 days, so each link carries a fingerprint that changes when the file does.
const ver = (rel) => crypto.createHash('md5').update(fs.readFileSync(path.join(here, 'src', rel))).digest('hex').slice(0, 8);
const HV = Object.fromEntries(PHASES.flatMap((p) => [[p, ver(`hero/${p}.webp`)], [`${p}-m`, ver(`hero/${p}-m.webp`)]]));
// Only the first photo loads with the page. The other four wait until the page is ready (site.js), so the first view is quick.
const photoHTML = (only) => `<div class="photos" aria-hidden="true">${(only ? [only] : PHASES).map((p, i) => { const late = !only && i > 0 ? 'data-' : ''; return `<picture class="ph ph-${p}"><source media="(max-width: 760px)" ${late}srcset="/img/hero/${p}-m.webp?v=${HV[`${p}-m`]}"><img ${late}src="/img/hero/${p}.webp?v=${HV[p]}" alt="" width="2200" height="1228" ${only ? 'loading="lazy"' : late ? '' : 'fetchpriority="high"'} decoding="async"></picture>`; }).join('')}<div class="shade"></div></div>`;
const closer = (phase = 'night') => `<section class="stage closer" aria-label="Download Last App" data-phase="${phase}">
  ${photoHTML(phase)}
  <div class="wrap">
    <h2>Be ready before you need it</h2>
    <p>Download Last App while you have signal. After that, it works anywhere, even in airplane mode.</p>
    <div class="cta-row">${scanBadge('closer')}<span class="fine">Free to download.</span></div>
  </div>
</section>`;

const row = (ic, hue, t, sub, u) => `<a class="row" href="${u}">${icon(ic, hue, 'sm')}<div><b>${esc(t)}</b>${sub ? `<span>${esc(sub)}</span>` : ''}</div>${GO}</a>`;
const cardRow = (c) => row(c.icon, c.hue, c.title, c.when, cardUrl(c));

// ---------- reset the output folder and copy fixed files ----------
fs.rmSync(dist, { recursive: true, force: true });
fs.mkdirSync(path.join(dist, 'img'), { recursive: true });
fs.mkdirSync(path.join(dist, 'fonts'), { recursive: true });
for (const f of fs.readdirSync(path.join(here, 'src/fonts'))) fs.copyFileSync(path.join(here, 'src/fonts', f), path.join(dist, 'fonts', f));
// Comments and spaces are stripped on the way out, so phones download less. The originals in src stay readable.
for (const f of ['styles.css', 'site.js', 'tools.js']) fs.writeFileSync(path.join(dist, f), (await esbuild.transform(fs.readFileSync(path.join(here, 'src', f), 'utf8'), { loader: path.extname(f).slice(1), minify: true, target: ['safari15', 'chrome100', 'firefox100'] })).code);
// Files served as they are from the site root (search engine ownership checks).
// /get/ is where the desktop QR code points. It records the scan for Google Analytics, then opens the
// App Store. It moves on after a moment even if analytics is blocked, and is kept out of search.
{
  const store = APP_LINK.replace('ct=website&', 'ct=website_qr&');
  const storeHref = store.replace(/&/g, '&amp;');
  fs.mkdirSync(path.join(dist, 'get'), { recursive: true });
  fs.writeFileSync(path.join(dist, 'get/index.html'), `<!doctype html>
<html lang="en">
<head>
<script async src="https://www.googletagmanager.com/gtm.js?id=GTM-5WTGV8HN"></script>
<script>
  window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  ${AD_CONSENT}
  gtag('js', new Date());
  var gone = false, go = function () { if (gone) return; gone = true; location.replace(${JSON.stringify(store)}); };
  gtag('event', 'qr_scan', { link_url: ${JSON.stringify(store)}, link_area: 'qr code', page_path: '/get/', transport_type: 'beacon', event_callback: go });
  // Leave as soon as the scan has been sent, or after 2 seconds on a slow connection.
  var wait = setInterval(function () {
    var sent = performance.getEntriesByType('resource').some(function (r) { return /en=qr_scan/.test(r.name); });
    if (sent) { clearInterval(wait); go(); }
  }, 100);
  setTimeout(go, 2000);
</script>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>Get Last App</title>
<noscript><meta http-equiv="refresh" content="0;url=${storeHref}"></noscript>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#0e1b2b;color:#fff;font:600 19px/1.4 -apple-system,system-ui,sans-serif;text-align:center}h1{margin:0;font:inherit}p{margin:0}a{color:#fff}</style>
</head>
<body><main><h1>Opening the App Store…</h1><p><a href="${storeHref}">Tap here if nothing happens</a></p></main></body>
</html>
`);
}
for (const f of fs.readdirSync(path.join(here, 'src/static')).filter((x) => !x.startsWith('.'))) fs.copyFileSync(path.join(here, 'src/static', f), path.join(dist, f));
fs.mkdirSync(path.join(dist, 'img/duo'), { recursive: true });
for (const f of fs.readdirSync(path.join(here, 'src/duo'))) fs.copyFileSync(path.join(here, 'src/duo', f), path.join(dist, 'img/duo', f));
for (const dir of ['lead', 'share']) if (fs.existsSync(path.join(here, 'src', dir))) fs.cpSync(path.join(here, 'src', dir), path.join(dist, 'img', dir), { recursive: true });
// Trusted circle invites (/p) open straight in the app when it is installed. Apple checks this
// file to allow that. It needs the Apple developer Team ID, which is public.
const TEAM = (process.env.APPLE_TEAM_ID || 'VYVWPD8GG9').trim();
if (/^[A-Z0-9]{10}$/.test(TEAM)) {
  fs.mkdirSync(path.join(dist, '.well-known'), { recursive: true });
  fs.writeFileSync(
    path.join(dist, '.well-known/apple-app-site-association'),
    JSON.stringify({ applinks: { details: [{ appIDs: [`${TEAM}.com.troyo.lastapp`], components: [{ '/': '/plan', comment: 'circle invite' }, { '/': '/plan/*' }, { '/': '/p', comment: 'circle invite' }, { '/': '/p/' }] }] } }),
  );
} else console.warn('APPLE_TEAM_ID is not set: invite links will open the web page first, even with the app installed.');
fs.mkdirSync(path.join(dist, 'img/hero'), { recursive: true });
for (const f of fs.readdirSync(path.join(here, 'src/hero'))) fs.copyFileSync(path.join(here, 'src/hero', f), path.join(dist, 'img/hero', f));
if (fs.existsSync(path.join(here, 'src/og.jpg'))) fs.copyFileSync(path.join(here, 'src/og.jpg'), path.join(dist, 'img/og.jpg'));
const iconSrc = path.join(root, 'assets/icon.png');
await sharp(iconSrc).resize(180).png().toFile(path.join(dist, 'img/icon-180.png'));
await sharp(iconSrc).resize(96).png().toFile(path.join(dist, 'img/icon-96.png'));
await sharp(iconSrc).resize(48).png().toFile(path.join(dist, 'favicon.png'));
const SHOTS = ['home', 'help', 'show-compressions', 'walk', 'ask', 'hazard', 'checklist', 'search', 'maps-saved'];
for (const s of SHOTS) {
  await sharp(path.join(root, 'store/raw-v3/light', `${s}.png`)).extract({ left: 0, top: 0, width: 1320, height: 2100 }).resize(640).webp({ quality: 82 }).toFile(path.join(dist, 'img', `shot-${s}.webp`));
}

const TOOLS = [
  { url: '/tools/water-storage-calculator/', title: 'Water storage calculator', blurb: 'How many gallons to store for your household.', icon: 'water', hue: 'blue' },
  { url: '/tools/food-storage-calculator/', title: 'Food storage calculator', blurb: 'How much rice, beans and other staples to store.', icon: 'food-apple', hue: 'orange' },
  { url: '/tools/power-outage-food-safety/', title: 'Power outage food checker', blurb: 'Is the food in your fridge and freezer still safe?', icon: 'fridge', hue: 'teal' },
];

// Links between pages that belong together (src/related.mjs). Each one is written as a short name and
// turned into a row here. A name that points at nothing stops the build, so a link can never be dead.
const APP_PAGES = {
  storm: ['cellphone', 'green', 'Apps to download before a hurricane', 'What to put on your phone while you still have signal.', '/apps-to-download-before-a-hurricane/'],
  maps: ['map', 'green', 'Offline maps for iPhone, compared', 'Which map apps still work with no cell service.', '/best-offline-map-app-for-emergencies/'],
  ai: ['cellphone', 'green', 'Offline AI survival apps', 'Which AI tools still answer with no signal.', '/offline-ai-survival-app/'],
  tourniquet: [TOURNIQUET.icon, 'red', TOURNIQUET.name, TOURNIQUET.sub, TOURNIQUET_URL],
  manual: ['book-open-variant', 'green', 'Offline survival manual', 'A survival manual on your iPhone that opens in Airplane Mode.', '/offline-survival-manual/'],
};
const TOOL_KEY = { water: 0, food: 1, fridge: 2 };
function refRow(ref) {
  if (byId[ref]) return cardRow(byId[ref]);
  const at = ref.indexOf(':'), kind = ref.slice(0, at), id = ref.slice(at + 1);
  if (kind === 'haz') { const h = d.HAZARDS.find((x) => x.id === id); if (h) return row(h.icon, h.hue, HAZ[h.id]?.h1 || h.title, h.blurb, hazUrl(h)); }
  if (kind === 'list') { const l = LISTS.find((x) => x.id === id); if (l) return row(l.icon, l.hue, LIST[l.id].h1, l.blurb, listUrl(l)); }
  if (kind === 'sit') { const t = d.SITUATIONS.find((x) => x.id === id); if (t) return row(t.icon, t.hue, SIT[t.id].h1, t.blurb, sitUrl(t)); }
  if (kind === 'skill') { const k = d.SKILL_PATHS.find((x) => x.id === id); if (k) return row(k.icon, k.hue, `Skill path: ${k.title}`, k.goal, skillUrl(k)); }
  if (kind === 'topic') { const t = TOPICS.find((x) => x.id === id); if (t) return row(t.icon, t.hue, t.h1, firstSentence(t.blurb), `/guides/${t.id}/`); }
  if (kind === 'tool' && TOOLS[TOOL_KEY[id]]) { const t = TOOLS[TOOL_KEY[id]]; return row(t.icon, t.hue, t.title, t.blurb, t.url); }
  if (kind === 'prep') { const g = [...PREP_PAGES, ...GEAR_PAGES].find((x) => x.slug === id); if (g) return prepRow(g); }
  if (kind === 'app' && APP_PAGES[id]) return row(...APP_PAGES[id]);
  if (kind === 'grid' && !id) return row('power-off', 'green', 'Grid down, cyberattack and no internet', 'What to do if the power grid, the internet, phones or banks stop working.', GRID_HUB);
  if (kind === 'grid') { const g = GRID_PAGES.find((x) => x.slug === id); if (g) return row(g.icon, 'green', g.name, g.sub, `${GRID_HUB}${g.slug}/`); }
  throw new Error(`src/related.mjs links to something that does not exist: ${ref}`);
}
const refRows = (refs) => (refs || []).map(refRow).join('');
const relBlock = (h, refs, lead) => (refs?.length ? `<div class="block"><h2>${esc(h)}</h2>${lead ? `<p class="lead">${esc(lead)}</p>` : ''}<div class="rows">${refRows(refs)}</div></div>` : '');
for (const map of [RELATED, TOPIC_SEE, PATH_MORE, HAZ_MORE, LIST_TOOLS, SIT_TOOLS]) Object.values(map).forEach(refRows);
for (const id of Object.keys(RELATED)) if (!byId[id]) throw new Error(`src/related.mjs lists a guide that does not exist: ${id}`);

// Common questions for a first-aid guide. The questions are written by hand (src/related.mjs); every answer is the
// guide's own words (its first steps, its "what not to do" list, its danger signs), so nothing new is said about treatment.
const dot = (t) => (/[.?!]$/.test(t) ? t : `${t}.`);
function firstAidFaq(c) {
  const ask = FAQ_ASK[c.id];
  if (!ask) return undefined;
  const lead = [];
  for (const t of c.steps.map(plain)) { if (lead.length >= 2 && lead.join(' ').length + t.length > 330) break; lead.push(t); }
  const faq = [];
  if (ask.first) faq.push([ask.first, `${lead.join(' ')}${lead.length < c.steps.length ? ` Then follow the rest of the ${c.steps.length} steps on this page, in order.` : ''}`]);
  if (ask.dont && c.dont?.length) faq.push([ask.dont, c.dont.map(plain).map(dot).join(' ')]);
  if (ask.danger && c.danger?.length) faq.push([ask.danger, `Do whatever it takes to reach help if you see any of these. ${c.danger.map(plain).map(dot).join(' ')}`]);
  if (ask.more) faq.push(...ask.more); // written by hand from the guide's own words and the sources it lists
  return faq.length ? { faq, src: ask.src } : undefined;
}

// A first look at a guide, used on skill path and "what's happening" pages: its first picture and how it starts.
// It shows nothing the guide's own page does not already show.
const peek = (c, n, why) => {
  const p = stepPic(c, 0);
  return `<div class="peek"><div class="peek-text"><h3>${n ? `<span class="num">${n}</span>` : ''}<a href="${cardUrl(c)}">${esc(h1Of(c))}</a></h3>${why ? `<p class="why">${esc(why)}</p>` : ''}<p><b>When:</b> ${esc(c.when)}</p><p><b>How it starts:</b></p><ol>${c.steps.slice(0, 2).map((x) => `<li>${esc(plain(x))}</li>`).join('')}</ol><a class="more-link" href="${cardUrl(c)}">Read the guide: ${c.steps.length} steps${p ? ' with pictures' : ''}</a></div>${p ? `<a class="peek-pic" href="${cardUrl(c)}" tabindex="-1" aria-hidden="true"><img src="${p.src}" alt="${esc(p.alt || `${h1Of(c)}: step 1`)}" width="1080" height="780" loading="lazy"></a>` : ''}</div>`;
};
const MED_NOTE = `<p class="note">If you can reach 911 or a doctor, do that first. These guides are written for when help can’t come. General info, not medical advice.</p>`;
const articleLd = (headline, desc, url, src = []) => ({ '@context': 'https://schema.org', '@type': 'Article', headline, description: desc, dateModified: TODAY, mainEntityOfPage: SITE + url, author: { '@type': 'Organization', name: 'Last App', url: SITE }, publisher: { '@type': 'Organization', name: 'Last App', description: WHAT, url: SITE }, citation: src.map((x) => ({ '@type': 'CreativeWork', name: `${x.by}: ${x.title}`, url: x.url })) });
// ---------- guide pages ----------
// A step is shown as a short name with the app's own wording under it. If the wording already opens with that name,
// the name is shown once. A step that is nothing but its name stands alone.
const stepText = (name, text) => {
  if (!name) return `<p class="solo">${linked(text)}</p>`;
  if (text === name || text === name + '.') return `<h3>${linked(text)}</h3>`;
  // "Stir and wait 30 minutes" + "Stir and wait 30 minutes before drinking." says it twice, so the full line is the heading.
  if (text.startsWith(name) && text.length - name.length < 34 && !/[.?!]\s/.test(text)) return `<h3>${linked(text).replace(/\.$/, '')}</h3>`;
  const opens = ['. ', '? '].find((end) => text.startsWith(name + end));
  if (opens === '. ') return `<h3>${esc(name)}</h3><p>${linked(text.slice(name.length + 2))}</p>`;
  return `<h3>${esc(name)}</h3><p>${linked(text)}</p>`;
};
// The app's tips point at other guides as cards ("Open the “Burns” card"). On the site those become links.
const cardByTitle = new Map(CARDS.map((c) => [c.title, c]));
// Lines that only make sense inside the app, said the way they work on a web page.
const TIP_WEB = {
  'This phone can find where you are with no phone service. If you saved a map of your area, open Maps.': 'Your phone can find where you are with no phone service. To see it on a map, save a map of your area in Last App before you go.',
  'Meat can be kept by drying or salting it. Search the guides for “drying food”.': 'Meat can be kept by drying or salting it. Open the “Keep food without a fridge” card.',
  'Don’t test wall sockets, generators or inverters this way. This card is for batteries only.': 'Don’t test wall sockets, generators or inverters this way. This guide is for batteries only.',
  'Don’t let children help with anything in this section.': 'Don’t let children help with electrical work.',
};
const tipsUsed = new Set();
function tipHtml(line) {
  if (TIP_WEB[line]) tipsUsed.add(line);
  const text = TIP_WEB[line] || line;
  const link = (name) => {
    const to = cardByTitle.get(name) || cardByTitle.get(`${name}s`);
    if (!to) throw new Error(`A guide tip points at a card that does not exist: ${name}`);
    return `<a href="${cardUrl(to)}">${esc(h1Of(to))}</a>`;
  };
  const out = esc(text)
    .replace(/\b([Oo])pen the “([^”]+)” card to clean it/g, (_, o, n) => `${o === 'O' ? 'See' : 'see'} ${link(n)} to clean it`)
    .replace(/\b([Oo])pen the “([^”]+)” card/g, (_, o, n) => `${o === 'O' ? 'See' : 'see'} ${link(n)}`)
    .replace(/\b([Ss])ee the card (?:“|"|&quot;)(.+?)(?:”|"|&quot;)/g, (_, s, n) => `${s}ee ${link(n)}`)
    .replace(/with the “([^”]+)” card/g, (_, n) => `with ${link(n)}`)
    .replace(/\bor the “([^”]+)” card/g, (_, n) => `or ${link(n)}`);
  // A bank card is a real card, not one of our guides, so there only a leftover “Title” card counts.
  const words = out.replace(/<[^>]+>/g, '');
  const leftover = /\b(bank|debit|credit|thief|wallet|ATMs?)\b|Cards don’t work/i.test(words) ? /” cards?\b/ : /\bcards?\b/;
  if (leftover.test(words) && !/card(board)|jumper/.test(out)) throw new Error(`A guide tip still talks about a card: ${text}`);
  return out;
}
// Steps, danger signs and disaster plans point at cards the same way. `linked` gives the web version with links;
// `plain` gives it as text only, for the short answers, the questions and the data search engines read.
const talksOfCard = (t) => !!TIP_WEB[t] || /the “[^”]+” card|the card “/.test(t);
const linked = (t) => (talksOfCard(t) ? tipHtml(t) : esc(t));
const plain = (t) => (talksOfCard(t) ? tipHtml(t).replace(/<a [^>]*>(.*?)<\/a>/g, '“$1”').replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&') : t);
// ---------- printable checklists ----------
// PDFs (src/pdf, drawn by make-pdf.mjs) with the same words as the page and a code that opens the app.
// lists.json is what make-pdf.mjs draws from. If a list changes after its PDF was drawn, the build says so.
// A list can name `turn`, the group that starts page two. Without it the whole list goes on one page.
// Links are no use on paper. One that stands on its own after a sentence is dropped; one inside a sentence keeps its words.
const onPaper = (t) => t.replace(/([.!?]) <a href[^>]*>[^<]*<\/a>\.?/g, '$1').replace(/<[^>]+>/g, '');
const asPrinted = (blocks) => blocks.map((b) => [b.h, b.items.map((t) => onPaper(Array.isArray(t) ? t[0] : t)), b.kind]);
const printSrc = (src) => [...new Set(src.map((x) => x.by))];
const PAPER_NOTE = 'If you can reach 911 or a doctor, do that first. This sheet is for when help can’t come. General info, not medical advice.';
const cardSteps = (id, h) => [h, byId[id].steps.map(plain), 'steps'];
const PRINT = Object.fromEntries([
  ['72-hour-kit-checklist', { title: '72-hour kit checklist', sub: 'What to have at home for the first 3 days. Amounts are for one person.', url: listUrl(LISTS[0]), src: printSrc(EXTRAS['list:3-days'].src), groups: LISTS[0].groups.map((g) => [g.title, g.items.map((i) => i.text)]) }],
  ...PREP_PAGES.filter((g) => g.pdf).map((g) => [g.pdf, { title: g.name, sub: g.sub, url: prepUrl(g), src: printSrc(g.src.map((k) => PREP_SRC[k])), groups: asPrinted(g.blocks.filter((b) => b.kind === 'check' || b.print)) }]),
  ['storm-damage-cleanup-checklist', (() => {
    const x = TOPIC_EXTRAS['storm-cleanup'];
    const cards = CARDS.filter((c) => topicOf(c) === 'storm-cleanup');
    // On paper, what to wear goes on the first page, before any work starts.
    const wear = x.blocks.find((b) => b.h === 'What to wear');
    const blocks = [x.blocks[0], wear, ...x.blocks.slice(1).filter((b) => b !== wear)];
    return { title: 'Storm damage cleanup checklist', sub: 'The safe order: check for danger, take photos, stop the rain, then dry the house.', url: '/guides/storm-cleanup/', turn: 3,
      src: printSrc(mergeSrc(x.src, ...cards.map((c) => d.sourcesFor(c.id)))),
      groups: [...asPrinted(blocks), ['Step-by-step guides on trylastapp.com', cards.map(h1Of), 'plain']] };
  })()],
  ['grid-down-checklist', (() => {
    const g = GRID_PAGES.find((p) => p.slug === 'checklist');
    return { title: 'Grid-down checklist', sub: 'Before, first hour, first day and first week of a long blackout', url: `${GRID_HUB}${g.slug}/`, src: printSrc(g.src.map((k) => GRID_SRC[k])),
      groups: [['The numbers to remember', g.nums.map(([n, t]) => `${n}${/^of /.test(t) ? '' : ':'} ${t}`), 'plain'], ...asPrinted(g.blocks)] };
  })()],
  ['first-aid-quick-reference', (() => {
    const path_ = d.SKILL_PATHS.find((p) => p.id === 'medicine');
    const ids = ['bleeding', 'cpr', 'choking', 'burn', 'drowning'];
    return { title: 'First aid quick reference', sub: 'The first steps for five emergencies, in plain words', note: PAPER_NOTE, url: FIRST_AID_URL, turn: 5, src: printSrc(mergeSrc(...ids.map((id) => d.sourcesFor(id)))),
      groups: [cardSteps('bleeding', 'Bad bleeding'), cardSteps('cpr', 'Not breathing: CPR'), cardSteps('choking', 'Choking'), cardSteps('burn', 'Burns'), cardSteps('drowning', 'Someone is drowning'),
        ['What not to do', ['bleeding', 'burn', 'drowning'].flatMap((id) => byId[id].dont.map((t) => `${{ bleeding: 'Bleeding', burn: 'Burns', drowning: 'Drowning' }[id]}: ${lc(t)}`)), 'dont'],
        ['Do whatever it takes to reach help if', ['bleeding', 'choking', 'burn', 'drowning'].flatMap((id) => byId[id].danger.map((t) => `${{ bleeding: 'Bleeding', choking: 'Choking', burn: 'Burns', drowning: 'Drowning' }[id]}: ${lc(plain(t)).replace(/^bleeding (?=will)/, '')}`)), 'plain'],
        ['What to have on hand', PATH_EXTRAS.medicine.have],
        ['Learn first aid in this order', path_.steps.filter((k) => byId[k.card]).map((k) => h1Of(byId[k.card])), 'steps']] };
  })()],
  ['household-paper-backup-sheet', (() => {
    const c = byId['paper-backup'];
    // Blank lines to write on: [heading, note, columns, rows]. The headings follow the guide's own steps.
    return { title: 'Household paper backup sheet', sub: 'Fill it in by hand. Use it when your phone, your bank or the internet is down.', url: cardUrl(c), src: printSrc(d.sourcesFor(c.id)), turn: 3,
      groups: [
        ['Money', [['Bank or card', 'Phone number printed on it']], 'fill', 5],
        ['People', [['Name (family, neighbor, school, one person far away)', 'Phone number']], 'fill', 6],
        ['Health', [['Doctor, pharmacy, or medicine', 'Phone number, or how much you take']], 'fill', 7],
        ['Home', [['Company', 'Phone number', 'Account number']], 'fill', 4, ['Power', 'Water', 'Phone', 'Insurance']],
        ['Bills that get paid by themselves', [['Bill', 'Day it’s due', 'Another way to pay it']], 'fill', 5],
        ['Pay', [['Who to ask at work if your pay doesn’t come', 'Phone number']], 'fill', 1],
        ['Places to meet', [['Near home', 'Farther away']], 'fill', 1],
        ['Put these with this sheet', ['The newest statement from each bank, loan and savings account', 'Cash, in a zip bag', 'Copies of your IDs', 'A map of your area']],
        ['Keep it safe', c.dont.map(plain), 'dont'],
      ] };
  })()],
]);
const PDF_PAGES = (name) => (PRINT[name].turn ? 'two-page' : 'one-page');
{
  const dir = path.join(here, 'src/pdf');
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'lists.json'), JSON.stringify(PRINT, null, 1) + '\n');
  const made = fs.existsSync(path.join(dir, 'made.json')) ? JSON.parse(fs.readFileSync(path.join(dir, 'made.json'), 'utf8')) : {};
  fs.mkdirSync(path.join(dist, 'pdf'), { recursive: true });
  for (const [name, list] of Object.entries(PRINT)) {
    const file = path.join(dir, `${name}.pdf`);
    if (!fs.existsSync(file)) { console.warn(`No PDF for ${name}. Run: node make-pdf.mjs, then build again.`); continue; }
    if (made[name]?.print !== crypto.createHash('md5').update(JSON.stringify(list)).digest('hex')) console.warn(`The ${name} list changed after its PDF was made. Run: node make-pdf.mjs, then build again.`);
    fs.copyFileSync(file, path.join(dist, 'pdf', `${name}.pdf`));
  }
}
// `label` is what people search for ("3 day survival kit checklist"), when that is not the sheet's own title.
const printBlock = (name, label) => {
  if (!PRINT[name]) throw new Error(`No printable list called ${name}`);
  return `<p class="print-it"><a href="/pdf/${name}.pdf" data-pdf="${name}">${PRINTER}<span><b>${esc(label || PRINT[name].title)} (PDF)</b><small>Free ${PDF_PAGES(name)} sheet to print</small></span></a></p>`;
};
// How long food keeps with no power. The food checker and the power outage guide show the same table.
const FOOD_TABLE = `<div class="block"><h2>How long food lasts with no power</h2><p class="lead">With the doors kept shut.</p>
      <div class="amounts-wrap"><table class="amounts words"><thead><tr><th scope="col">Where</th><th scope="col">Safe for</th><th scope="col">After that</th></tr></thead>
      <tbody><tr><th scope="row">Fridge</th><td>About 4 hours</td><td>Throw out meat, fish, milk, soft cheese, eggs and leftovers</td></tr><tr><th scope="row">Freezer, full</th><td>About 2 days</td><td>Keep only what still has ice crystals or feels fridge-cold</td></tr><tr><th scope="row">Freezer, half full</th><td>About 1 day</td><td>Keep only what still has ice crystals or feels fridge-cold</td></tr></tbody></table></div></div>`;
// The sheet that goes with a guide.
const GUIDE_PDF = { power: ['power-outage-checklist'], 'paper-backup': ['household-paper-backup-sheet', 'Paper backup sheet to fill in'] };

// Guides where a cheery "in 8 simple steps" title would read wrong.
const QUIET_TITLE = new Set(['death', 'elders', 'birth']);
// Guides that pair with a calculator get a link to it right after the steps.
const GUIDE_TOOLS = { ration: ['/tools/food-storage-calculator/'], 'store-water': ['/tools/water-storage-calculator/'], 'food-cold': ['/tools/power-outage-food-safety/'], power: ['/tools/power-outage-food-safety/'] };
const toolBlock = (c) => {
  const tools = (GUIDE_TOOLS[c.id] || []).map((u) => TOOLS.find((t) => t.url === u)).filter(Boolean);
  return tools.length ? `<div class="block"><h2>Work it out</h2><div class="rows">${tools.map((t) => row(t.icon, t.hue, t.title, t.blurb, t.url)).join('')}</div></div>` : '';
};
const hasShow = (c) => !!d.SHOW_ME[c.id];
function guidePage(c) {
  const topic = TOPICS.find((t) => t.id === topicOf(c));
  const h1 = h1Of(c);
  const url = cardUrl(c);
  const x = EXTRAS[c.id] || firstAidFaq(c);
  const src = mergeSrc(d.sourcesFor(c.id), x?.src || []);
  const med = MEDICAL.has(c.id);
  // Guides that are free in the app say so on their download buttons. Guides in the paid plan do not.
  const getIt = d.cardLocked(c.id) ? 'Get this guide offline in Last App.' : 'Get this guide offline in Last App, free.';
  // A short name for each step shown on the page. Written by hand in guide-notes.mjs; the step's own words come from the app.
  const titles = STEP_TITLES[c.id] || [];
  // Only the pictures shown on the page are copied to the site; the rest stay in the app.

  const nPics = c.steps.filter((_, i) => c.pictures?.[i] || d.stepPicture(c.id, i)).length;
  const withPics = `${c.steps.length} steps${nPics ? ' with pictures' : ''}`;
  const tail = c.dont?.length ? `${withPics}, plus what not to do.` : `${withPics}.`;
  // Lead with the answer (the first step), so the result is worth clicking. Hand-written lines in src/seo-meta.mjs win.
  const desc = fits([`${c.when} ${c.steps[0]} ${tail}`, `${c.when} ${c.steps[0]} ${withPics}.`, `${c.when} ${firstSentence(c.steps[0])} ${tail}`, `${c.when} ${firstSentence(c.steps[0])} ${withPics}.`, `${c.steps[0]} ${tail}`, `${c.when} ${tail}`, `${c.when} ${withPics}.`, `${firstSentence(c.when)} ${tail}`]);
  const answer = c.steps.slice(0, 2).map(plain).join(' ');
  const firstAid = FIRST_AID.has(c.id);
  // Every guide shows every step with its picture (Troy, 2026-12-14: cutting a guide short annoys readers), and the tips and
  // mistakes around them (Troy, 2026-12-21). What stays in the app is offline use, steps read out loud, maps and the full library.
  const shown = c.steps.length;
  // Every step shown on the page gets its picture. Pictures for the locked steps stay in the app.
  const picsShown = shown;
  if (titles.length !== shown) console.warn(`Step names for "${c.id}": ${titles.length} written, ${shown} steps shown. Fix site/src/guide-notes.mjs.`);
  const pics = c.steps.map((_, i) => (i < picsShown ? stepPic(c, i) : null));
  const nShownPics = pics.filter(Boolean).length;
  const hidden = c.steps.length - shown;
  const related = CARDS.filter((x) => x.id !== c.id && topicOf(x) === topic.id).slice(0, 40);
  const at = CARDS.filter((x) => topicOf(x) === topic.id).indexOf(c);
  const sameTopic = CARDS.filter((x) => topicOf(x) === topic.id);
  const path_ = d.SKILL_PATHS.find((p) => p.steps.some((s) => s.card === c.id));
  const nextStep = path_ && path_.steps[path_.steps.findIndex((s) => s.card === c.id) + 1];
  // "Read next" already links the next guide and its skill path, so the list below it leaves them out.
  const related_ = RELATED[c.id]?.filter((ref) => !(nextStep && byId[nextStep.card]) || (ref !== nextStep.card && ref !== `skill:${path_.id}`));
  const near = [];
  // The "Related guides" block comes first, so a guide listed there is not repeated here.
  for (let k = 1; near.length < 6 && k < sameTopic.length; k++) { const o = sameTopic[(at + k) % sameTopic.length]; if (!RELATED[c.id]?.includes(o.id) && o.id !== nextStep?.card) near.push(o); }

  const body = `<div class="wrap">
  <div class="head">
    ${icon(c.icon, c.hue)}
    <h1>${esc(h1)}</h1>
    <p class="when">${esc(c.when)}</p>
    <div class="chips">${c.level ? `<span class="chip">${c.level === 'basic' ? 'Basic: anyone can do this' : 'Advanced: takes practice or tools'}</span>` : ''}<span class="chip">${c.steps.length} steps</span>${nPics ? `<span class="chip">${plural(nPics, 'picture')}</span>` : ''}${c.risky ? `<span class="chip warn">${esc(`${c.risky.title.replace(/[.!]$/, "")}. ${c.risky.why}`)}</span>` : ''}</div>
    ${byline(src)}
  </div>
  <div class="cols">
    <article>
      ${med ? `<p class="note">If you can reach 911 or a doctor, do that first. This page is written for when help can’t come. General info, not medical advice.</p>` : ''}
      ${introBlock(x)}
      <div class="answer"><h2>The short answer</h2><p>${esc(answer)}</p></div>
      ${GUIDE_PDF[c.id] ? printBlock(...GUIDE_PDF[c.id]) : ''}
      ${haveBlock(x)}
      <div class="block"><h2>${med ? 'Do this now' : 'Step by step'}</h2>
        <ol class="steps tl">${c.steps.slice(0, shown).map((s, i) => `<li id="step-${i + 1}"><div class="st">${stepText(titles[i], s)}</div>${pics[i] && i < picsShown ? `<img src="${pics[i].src}" alt="${esc(pics[i].alt || `Step ${i + 1}: ${s}`)}" width="1080" height="780" loading="${i < 1 ? 'eager' : 'lazy'}">` : ''}</li>`).join('')}</ol>
        ${moreLine(hidden, 'steps')}
      </div>
      ${c.id === 'power' ? FOOD_TABLE : ''}
      ${toolBlock(c)}
      ${c.danger?.length ? `<div class="block"><h2>Danger signs</h2><p class="lead">This is beyond home care. Do whatever it takes to reach help.</p><ul class="danger">${c.danger.map((s) => `<li>${linked(s)}</li>`).join('')}</ul></div>` : ''}
      ${c.dont?.length ? `<div class="block"><h2>What not to do</h2><ul class="dont">${c.dont.map((s) => `<li>${tipHtml(s)}</li>`).join('')}</ul></div>` : ''}
      ${c.next?.length ? `<div class="block"><h2>What to do next</h2><p class="lead">${med ? 'Looking after them over the hours and days that follow.' : 'Once the steps are done, and good to know.'}</p><ul class="plain">${c.next.map((s) => `<li>${tipHtml(s)}</li>`).join('')}</ul></div>` : ''}
      ${lockBox([
        'This guide saved on your phone, so it opens with no signal',
        hasShow(c) ? 'Every step as a big picture, read out loud' : '',
        `${CARDS.length - 1} more built-in guides, and up to ${LIB} how-to guides`,
        'Offline maps with walking directions, a compass and an arrow to the closest hospital',
      ], 'lock', 'What you get in Last App', getIt)}
      ${faqBlock(x)}
      ${nextStep && byId[nextStep.card] ? `<div class="block"><h2>Read next</h2><p class="lead">${esc(nextStep.why)}</p><div class="rows">${cardRow(byId[nextStep.card])}${row(path_.icon, path_.hue, `Skill path: ${path_.title}`, path_.goal, skillUrl(path_))}</div></div>` : ''}
      ${relBlock('Related guides', related_, 'People who need this guide often need these next.')}
      <div class="block"><h2>More ${esc(lc(topic.title))} guides</h2><div class="rows">${near.map(cardRow).join('')}</div><a class="more-link" href="/guides/${topic.id}/">${topic.id === 'first-aid' ? `First aid guide: all ${sameTopic.length} emergencies` : `All ${esc(lc(topic.title))} guides`}</a></div>
      ${sourcesBlock(src, 'This guide follows published guidance from:')}
    </article>
    <div class="side">${appCard(hasShow(c) ? 'Last App shows these steps as big pictures and reads them out loud. No signal needed.' : 'Last App saves this guide and thousands more on your iPhone. No signal needed.', getIt)}${compareLink}</div>
  </div></div>`;

  const howto = {
    '@context': 'https://schema.org', '@type': 'HowTo', name: h1, description: c.when,
    image: pics.find(Boolean) ? SITE + pics.find(Boolean).src : undefined,
    step: c.steps.slice(0, shown).map((s, i) => ({ '@type': 'HowToStep', position: i + 1, name: titles[i] || undefined, text: plain(s), image: pics[i] && i < picsShown ? SITE + pics[i].src : undefined, url: `${SITE}${url}#step-${i + 1}` })),
  };
  const article = {
    '@context': 'https://schema.org', '@type': 'Article', headline: h1, description: desc, dateModified: TODAY, mainEntityOfPage: SITE + url,
    author: { '@type': 'Organization', name: 'Last App', url: SITE }, publisher: { '@type': 'Organization', name: 'Last App', description: WHAT, url: SITE },
    citation: src.map((s) => ({ '@type': 'CreativeWork', name: `${s.by}: ${s.title}`, url: s.url })),
  };
  page({ url, priority: rankOf(c.id) < 27 ? 0.9 : rankOf(c.id) < 43 ? 0.7 : 0.5, title: fits([QUIET_TITLE.has(c.id) ? h1 : /:/.test(h1) ? `${h1} (${c.steps.length} steps)` : `${h1} in ${c.steps.length} simple steps`, h1], TITLE_MAX), desc, summary: `${c.when} ${answer}`, trail: [['Home', '/'], ['Guides', '/guides/'], [topic.title, `/guides/${topic.id}/`], [c.title, url]], body, lds: [howto, article, faqLd(x)], image: pics.find(Boolean)?.src, nums: NUMBERS[c.id], stickText: [d.cardLocked(c.id) ? 'Get this guide offline' : 'Get this guide offline, free', 'Opens with no signal'] });
}
CARDS.forEach(guidePage);

// How to make a tourniquet (src/tourniquet.mjs): a page of the website only, under the first aid guides.
{
  const t = TOURNIQUET;
  const link = (id) => cardUrl(byId[id]);
  const shot = (f) => pic(path.join(root, 'assets/show/ai', f));
  page({
    url: TOURNIQUET_URL, title: t.title, desc: t.desc, priority: 0.8, summary: t.answer, nums: t.nums,
    trail: [['Home', '/'], ['Guides', '/guides/'], ['First aid', '/guides/first-aid/'], [t.name, TOURNIQUET_URL]],
    image: shot(t.steps.find((s) => s[2] === 'tourniquet.webp')[2]),
    body: `<div class="wrap"><div class="head">${icon(t.icon, 'red')}<h1>${esc(t.h1)}</h1><p class="when">${esc(t.when)}</p><div class="chips"><span class="chip">${t.steps.length} steps</span><span class="chip warn">Only for an arm or leg</span></div>${byline(t.src)}</div>
    <div class="cols"><article>
      <p class="note">If you can reach 911 or a doctor, do that first. This page is written for when help can’t come. General info, not medical advice.</p>
      <p class="intro">${esc(t.intro)}</p>
      <div class="answer"><h2>The short answer</h2><p>${esc(t.answer)}</p></div>
      <div class="block"><h2>Do this now</h2><ol class="steps tl">${t.steps.map(([name, text, f, alt], i) => `<li id="step-${i + 1}"><div class="st"><h3>${esc(name)}</h3><p>${esc(text)}</p></div>${f ? `<img src="${shot(f)}" alt="${esc(alt)}" width="1080" height="780" loading="${i < 1 ? 'eager' : 'lazy'}">` : ''}</li>`).join('')}</ol></div>
      <div class="block"><h2>What not to do</h2><ul class="dont">${t.dont.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>
      <div class="block"><h2>Not sure it is bad enough?</h2><p class="lead">Start with pressure. Our guide on <a href="${link('bleeding')}">how to stop bad bleeding</a> takes you through it step by step, with pictures.</p></div>
      ${lockBox(['The bleeding, CPR and choking guides saved on your phone, so they open with no signal', 'Every step as a big picture, read out loud while your hands are busy', 'Offline maps with walking directions, a compass and an arrow to the closest hospital'], 'lock', 'What you get in Last App', 'Get first aid steps offline in Last App, free.')}
      ${faqBlock(t)}
      ${relBlock('Related guides', t.related, 'People who need this page often need these next.')}
      ${sourcesBlock(t.src, 'The steps on this page follow published guidance from:')}
    </article><div class="side">${appCard('Last App shows first aid steps as big pictures and reads them out loud. No signal needed.', 'Get first aid steps offline in Last App, free.')}${compareLink}</div></div></div>`,
    lds: [{ '@context': 'https://schema.org', '@type': 'HowTo', name: t.h1, description: t.when, step: t.steps.map(([name, text, f], i) => ({ '@type': 'HowToStep', position: i + 1, name, text, image: f ? SITE + shot(f) : undefined, url: `${SITE}${TOURNIQUET_URL}#step-${i + 1}` })) }, articleLd(t.h1, t.desc, TOURNIQUET_URL, t.src), faqLd(t)],
    stickText: ['First aid steps, offline and free', 'Opens with no signal'],
  });
}

// Topic hubs and the main guides hub.
// A topic can carry its own written sections (src/extras.mjs, "blocks"): a checklist, steps in order or a "do not" list.
// {card-id} inside a line becomes that guide's address.
const hubLink = (html) => html.replace(/\{([a-z0-9-]+)\}/g, (all, id) => { if (!byId[id]) throw new Error(`extras.mjs links to a guide that does not exist: ${id}`); return cardUrl(byId[id]); });
const hubBlock = (b) => `<div class="block"><h2>${esc(b.h)}</h2>${b.lead ? `<p class="lead">${hubLink(b.lead)}</p>` : ''}${b.kind === 'steps' ? `<ol class="steps gd">${b.items.map((t) => `<li>${hubLink(t)}</li>`).join('')}</ol>` : `<ul class="${b.kind === 'dont' ? 'dont gd' : 'check'}">${b.items.map((t) => `<li>${hubLink(t)}</li>`).join('')}</ul>`}</div>`;
const HUB_PDF = { 'storm-cleanup': 'storm-damage-cleanup-checklist', 'first-aid': 'first-aid-quick-reference' };
for (const t of TOPICS) {
  const list = CARDS.filter((c) => topicOf(c) === t.id);
  // First aid: this page also carries the "learn it in order" path that used to be a page of its own.
  const medPath = t.id === 'first-aid' ? d.SKILL_PATHS.find((p) => p.id === 'medicine') : null;
  const medSteps = medPath ? medPath.steps.filter((k) => byId[k.card]) : [];
  const x = medPath ? { ...TOPIC_EXTRAS[t.id], faq: [...TOPIC_EXTRAS[t.id].faq, ...PATH_EXTRAS.medicine.faq.slice(1)] } : TOPIC_EXTRAS[t.id];
  const top = list.slice(0, 4);
  const src = mergeSrc(x?.src || [], ...list.map((c) => d.sourcesFor(c.id))).slice(0, 10);
  const desc = fits([`${t.blurb} ${list.length} free guides with pictures.`, `${t.blurb} ${list.length} free guides.`, t.blurb, `${firstSentence(t.blurb)} ${list.length} free guides with pictures.`]);
  const url = `/guides/${t.id}/`;
  page({
    url, title: fits(/:/.test(t.h1) ? [`${t.h1} (${list.length} guides)`, t.h1] : [`${t.h1}: ${list.length} step-by-step guides`, `${t.h1}: ${list.length} guides`, t.h1], TITLE_MAX), desc, priority: 0.8,
    trail: [['Home', '/'], ['Guides', '/guides/'], [t.title, url]],
    image: top.map((c) => stepPic(c, 0)).find(Boolean)?.src,
    body: `<div class="wrap"><div class="hub-head">${icon(t.icon, t.hue)}<h1 style="margin-top:16px">${esc(t.h1)}</h1><p>${esc(t.blurb)}</p></div>
      <div class="hub-body">
      ${byline(src)}
      ${t.id === 'first-aid' ? `<p class="note" style="margin-top:22px">If you can reach 911 or a doctor, do that first. These guides are written for when help can’t come. General info, not medical advice.</p>` : ''}
      ${introBlock(x)}
      ${HUB_PDF[t.id] ? printBlock(HUB_PDF[t.id]) : ''}
      ${(x?.blocks || []).map(hubBlock).join('')}
      ${medPath ? `<div class="block" id="learn-in-order" style="margin-top:26px"><h2>Learn first aid in this order</h2><p class="lead">${esc(medPath.goal.replace(/^You can/, 'By the end you can'))} Start with the ones that can be over in minutes.</p><ol class="steps">${medSteps.map((k) => `<li><a href="${cardUrl(byId[k.card])}">${esc(h1Of(byId[k.card]))}</a><br><span style="font-weight:500">${esc(k.why)}</span></li>`).join('')}</ol></div>${haveBlock(PATH_EXTRAS.medicine).replace('The steps below still work with what is in most homes.', 'Start anyway. Most of these guides work with what is in most homes.')}` : ''}
      </div>
      <div class="group"><h2>${x?.blocks ? `The ${list.length} step-by-step guides` : `All ${list.length} ${esc(lc(t.title))} guides`}</h2><div class="rows">${list.map(cardRow).join('')}</div></div>
      ${inlineApp('All of these work offline in Last App', 'Download once while you have signal. After that the guides, pictures and maps work anywhere.')}
      <div class="hub-body">
      <div class="block"><h2>Start with these</h2><p class="lead">The guides people need most in this topic, and how each one starts.</p><div class="peeks">${top.map((c) => peek(c, 0, '')).join('')}</div></div>
      ${faqBlock(x)}
      ${relBlock('Related pages', TOPIC_SEE[t.id])}
      ${sourcesBlock(src, 'These guides follow published guidance from:')}
      </div>
      <div class="group"><h2>More topics</h2><div class="rows">${TOPICS.filter((o) => o.id !== t.id).map((o) => row(o.icon, o.hue, o.title, o.blurb, `/guides/${o.id}/`)).join('')}</div></div>
      <div style="height:60px"></div></div>`,
    lds: [{ '@context': 'https://schema.org', '@type': 'ItemList', name: t.h1, itemListElement: list.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: h1Of(c), url: SITE + cardUrl(c) })) }, articleLd(t.h1, desc, url, src), faqLd(x)],
  });
}
page({
  url: '/guides/', title: `Survival guides: ${CARDS.length} step-by-step how-tos | Last App`, priority: 0.9,
  desc: `${CARDS.length} survival guides: first aid, power outages, safe water, fire, shelter and long-term skills. Written for when there is no power and no signal.`,
  trail: [['Home', '/'], ['Guides', '/guides/']],
  body: `<div class="wrap"><div class="hub-head"><h1>Survival guides</h1><p>${CARDS.length} plain, step-by-step guides for when the power is out and help can’t come. Every one is built into Last App and works with no signal. Want to learn from the start? See the <a href="/skills/">survival skills to learn, in order</a>.</p>${findBox('Try “burn” or “no water”')}</div>
    <nav class="topic-jump" aria-label="Topics">${TOPICS.map((t) => `<a href="#${t.id}">${esc(t.title)}</a>`).join('')}</nav>
    ${TOPICS.map((t) => `<div class="group" id="${t.id}"><h2><a href="/guides/${t.id}/" style="color:inherit;text-decoration:none">${esc(t.title)}</a></h2><p>${esc(t.blurb)}</p><div class="rows">${CARDS.filter((c) => topicOf(c) === t.id).map(cardRow).join('')}</div></div>`).join('')}
    ${inlineApp(`Want ${LIB} more?`, `Last App Unlimited puts ${LIB} how-to guides on your iPhone, including Army field manuals. The essential guides are free.`)}
    <div style="height:60px"></div></div>`,
});

// ---------- disasters ----------
const HAZ_PDF = { winter: ['winter-storm-checklist', 'Winter storm prep checklist'], hurricane: ['hurricane-kit-checklist'] };
for (const h of d.HAZARDS) {
  const m = HAZ[h.id];
  const url = hazUrl(h);
  const src = HAZARD_SOURCES[h.id] || [];
  const frames = (d.SHOW_ME[`hazard-${h.id}`] || []).filter((f) => f.pics?.[0]);
  const seenPic = new Set();
  const shots = frames.filter((f) => !seenPic.has(f.pics[0]) && seenPic.add(f.pics[0]));
  const KEEP = shots.length;
  const picBlock = shots.length ? `<div class="block"><h2>In pictures</h2><p class="lead">The moves that matter most, one picture each.</p><div class="picgrid">${shots.slice(0, KEEP).map((f, i) => `<figure><img src="${pic(f.pics[0])}" alt="${esc(f.say)}" width="1080" height="780" loading="${i < 2 ? 'eager' : 'lazy'}"><figcaption>${esc(f.say)}</figcaption></figure>`).join('')}</div>${moreLine(shots.length - KEEP, 'pictures')}</div>` : '';
  const sec = (title, lead, items, cls = 'plain', keep = 99, what = 'steps') => `<div class="block"><h2>${title}</h2><p class="lead">${lead}</p><ul class="${cls}">${items.slice(0, keep).map((s) => `<li>${linked(s)}</li>`).join('')}</ul>${moreLine(items.length - keep, what)}</div>`;
  const desc = fits([`${h.blurb} What to do before, during and after, even with no power or phone service.`, `${h.blurb} What to do before, during and after.`]);
  page({
    url, title: m.h1, desc, priority: 0.9, summary: `${h.blurb} Before: ${h.before[0]} During: ${h.during[0]} After: ${h.after[0]}`,
    trail: [['Home', '/'], ['Disasters', '/disasters/'], [h.title, url]],
    body: `<div class="wrap"><div class="head">${icon(h.icon, h.hue)}<h1>${esc(m.h1)}</h1><p class="when">${esc(h.blurb)}</p>${byline(src)}</div>
    <div class="cols"><article>
      ${introBlock(HAZARD_EXTRAS[h.id])}
      <div class="answer"><h2>The short answer</h2><p>${esc(`Before: ${h.before[0]} During: ${h.during[0]} After: ${h.after[0]}`)}</p></div>
      ${HAZ_PDF[h.id] ? printBlock(...HAZ_PDF[h.id]) : ''}
      ${sec(`How to prepare for ${m.a}`, 'Do these on a calm day.', h.before, 'check')}
      ${sec(`What to do during ${m.a}`, 'What to do right now.', h.during)}
      ${picBlock}
      ${sec(`What to do after ${m.a}`, 'The hours and days after, on your own.', h.after)}
      ${sec('What not to do', 'These are the mistakes that hurt people.', h.dont, 'dont')}
      ${lockBox([`This ${lc(h.title)} plan saved on your phone, so it opens with no signal`, 'A prep list sized for your household and your area', 'Offline maps with walking directions, plus an arrow to the closest hospital', `${CARDS.length} built-in guides for power, water and first aid`], 'lock', 'There’s more for this in Last App')}
      ${faqBlock(HAZARD_EXTRAS[h.id])}
      <div class="block"><h2>Guides you may need</h2><div class="rows">${['power', 'store-water', 'water', 'food-cold', 'bleeding', 'wound'].map((id) => cardRow(byId[id])).join('')}${LISTS.slice(0, 2).map((l) => row(l.icon, l.hue, LIST[l.id].h1, l.blurb, listUrl(l))).join('')}</div></div>
      ${relBlock('Work it out, and what comes after', HAZ_MORE[h.id])}
      <div class="block"><h2>Other disasters</h2><div class="rows">${d.HAZARDS.filter((x) => x.id !== h.id).map((x) => row(x.icon, x.hue, x.title, x.blurb, hazUrl(x))).join('')}</div></div>
      ${sourcesBlock(src, 'Official guidance to read alongside this page:')}
    </article><div class="side">${appCard('Last App has this plan ready offline, with prep lists sized for your home. No signal needed.')}${compareLink}</div></div></div>`,
    lds: [{ '@context': 'https://schema.org', '@type': 'Article', headline: m.h1, description: desc, dateModified: TODAY, mainEntityOfPage: SITE + url, author: { '@type': 'Organization', name: 'Last App', url: SITE }, publisher: { '@type': 'Organization', name: 'Last App', description: WHAT, url: SITE } }, faqLd(HAZARD_EXTRAS[h.id])],
  });
}
for (const line of Object.keys(TIP_WEB)) if (!tipsUsed.has(line)) throw new Error(`TIP_WEB rewrites a tip no guide has any more: ${line}`);
page({
  url: '/disasters/', title: 'Disaster guides: before, during and after | Last App', priority: 0.9,
  desc: 'Plain plans for hurricanes, tornadoes, earthquakes, wildfires, floods, winter storms and extreme heat. What to do before, during and after, even with no power.',
  trail: [['Home', '/'], ['Disasters', '/disasters/']],
  body: `<div class="wrap"><div class="hub-head"><h1>Disaster guides</h1><p>What to set up beforehand, what to do while it is happening, and how to get through the days after. Written for when the power and phones are down.</p></div>
    <div class="rows" style="margin-top:30px">${d.HAZARDS.map((x) => row(x.icon, x.hue, x.title, x.blurb, hazUrl(x))).join('')}</div>
    ${d.HAZARDS.map((x) => `<div class="group"><h2><a href="${hazUrl(x)}">${esc(HAZ[x.id].h1)}</a></h2><ul class="hub-list"><li><b>Before:</b> ${esc(x.before[0])}</li><li><b>During:</b> ${esc(x.during[0])}</li><li><b>After:</b> ${esc(x.after[0])}</li><li><b>Never forget:</b> ${esc(x.dont[0])}</li></ul></div>`).join('')}
    <div class="group"><h2>What’s happening right now?</h2><div class="rows">${d.SITUATIONS.map((s) => row(s.icon, s.hue, s.title, s.blurb, sitUrl(s))).join('')}</div></div>
    ${inlineApp('Ready for your local disasters', 'Tell Last App where you live and it shows the plans that matter for your area. Everything works offline.')}
    <div style="height:60px"></div></div>`,
});

// ---------- prep lists ----------
// The 3-day kit by household. Worked out from the list's own per-person amounts: 1 gallon a day (1.5 in hot weather, as in the water
// calculator), 3 meals a day, and one light and one blanket each.
const KIT_ROWS = [['Water', (p) => `${p * 3} gallons`], ['Water in hot weather', (p) => `${p * 4.5} gallons`], ['No-cook meals, at 3 a day', (p) => `${p * 9}`], ['Flashlights', (p) => `${p}`], ['Blankets or sleeping bags', (p) => `${p}`]];
const KIT_TABLE = `<h3 class="table-h">3-day amounts for 1, 2 and 4 people</h3><div class="amounts-wrap soft"><table class="amounts soft"><thead><tr><th scope="col">For 3 days</th>${[1, 2, 4].map((p) => `<th scope="col">${p === 1 ? '1 person' : `${p} people`}</th>`).join('')}</tr></thead><tbody>${KIT_ROWS.map(([t, f]) => `<tr><th scope="row">${t}</th>${[1, 2, 4].map((p) => `<td>${f(p)}</td>`).join('')}</tr>`).join('')}</tbody></table></div><p class="lead">More people, pets or days? Use the <a href="/tools/water-storage-calculator/">water storage calculator</a>.</p>`;
for (const l of LISTS) {
  const m = LIST[l.id];
  const url = listUrl(l);
  const n = l.groups.reduce((a, g) => a + g.items.length, 0);
  const x = EXTRAS[`list:${l.id}`];
  const src = x?.src || [];
  const desc = fits([`${l.blurb} What to have and why, starting with water and food. A free checklist.`, `${l.blurb} What to have and why, starting with water and food.`, l.blurb]);
  page({
    url, title: fits([`${m.h1}: what to have`, m.h1], TITLE_MAX), desc, priority: 0.9,
    trail: [['Home', '/'], ['Get ready', '/prep/'], [l.title, url]],
    body: `<div class="wrap"><div class="head">${icon(l.icon, l.hue)}<h1>${esc(m.h1)}</h1><p class="when">${esc(l.blurb)}</p><div class="chips"><span class="chip">${n} items</span><span class="chip">Amounts are for one person</span></div>${byline(src)}</div>
    <div class="cols"><article>
      ${introBlock(x)}
      <div class="answer"><h2>The short answer</h2><p>${esc(`Start with ${l.groups[0].items.slice(0, 3).map((i) => lc(i.text)).join('; ')}. Then work down the list a little at a time.`)}</p></div>
      ${l.id === '3-days' ? printBlock('72-hour-kit-checklist', '3-day survival kit checklist') : ''}
      ${l.groups.map((g, gi) => { const keep = g.items.length; return `<div class="block"><h2>${esc(g.title)}</h2>${g.note ? `<p class="lead">${esc(g.note)}</p>` : ''}<ul class="check">${g.items.slice(0, keep).map((i) => `<li>${esc(i.text)}${i.why ? `<small>${esc(i.why)}</small>` : ''}</li>`).join('')}</ul>${moreLine(g.items.length - keep, 'items')}${l.id === '3-days' && gi === 0 ? KIT_TABLE : ''}</div>`; }).join('')}
      ${lockBox(['Amounts worked out for the number of people in your home', 'Extra items for the disasters where you live', 'Tick things off as you pack, saved on your phone', 'The whole list on your phone, with no signal needed'], 'lock', 'There’s more for this list in Last App')}
      ${faqBlock(x)}
      ${relBlock('Work out your amounts', LIST_TOOLS[l.id], 'Free calculators that size this list for your household.')}
      <div class="block"><h2>Other prep lists</h2><div class="rows">${LISTS.filter((x) => x.id !== l.id).map((x) => row(x.icon, x.hue, LIST[x.id].h1, x.blurb, listUrl(x))).join('')}${PREP_PAGES.map(prepRow).join('')}${row('calendar-month', 'green', 'First-year survival plan', 'What to do in the first hour, day, week, month and each season.', YEAR_URL)}</div></div>
      ${sourcesBlock(src, 'Official guidance to read alongside this list:')}
    </article><div class="side">${appCard('Last App sizes this list for your household and keeps your ticks saved on your iPhone.')}${compareLink}</div></div></div>`,
    lds: [faqLd(x)],
  });
}
{
  const jobs = d.YEAR_PLAN.reduce((a, p) => a + p.jobs.length, 0);
  page({
    url: YEAR_URL, title: 'First-year survival plan: hour, day, week, month | Last App', priority: 0.8,
    desc: clip(`A plain plan for the first year after a disaster: what to do in the first hour, day, week and month, in the order that matters. From Last App.`, 158),
    trail: [['Home', '/'], ['Get ready', '/prep/'], ['First-year plan', YEAR_URL]],
    body: `<div class="wrap"><div class="head">${icon('calendar-month', 'green')}<h1>The first-year survival plan</h1><p class="when">What to do first, and what can wait. ${jobs} jobs in the order that matters, from the first hour to the second year.</p>${byline(EXTRAS.year.src)}</div>
    <div class="cols"><article>
      ${introBlock(EXTRAS.year)}
      ${d.YEAR_PLAN.map((p, pi) => `<div class="block" id="${p.id}"><h2>${esc(p.title)}</h2><p class="lead">Goal: ${esc(p.goal)}</p><ul class="check">${p.jobs.map((j) => { const u = j.open && appHref(j.open.href); return `<li>${esc(j.text)}${u ? `<small><a href="${u}">${esc(j.open.label)}</a></small>` : ''}</li>`; }).join('')}</ul></div>`).join('')}
      ${lockBox(['The whole plan saved on your phone, with no power or signal needed', 'The right guide opens for each job, with pictures', 'Tick jobs off as you go, saved on your phone', `${CARDS.length} built-in guides, and up to ${LIB} with the Unlimited Plan`], 'lock', 'There’s more to this plan in Last App')}
      ${faqBlock(EXTRAS.year)}
      ${sourcesBlock(EXTRAS.year.src, 'Official guidance to read alongside this plan:')}
    </article><div class="side">${appCard('Last App keeps the whole plan and every guide it points to on your iPhone.')}${compareLink}</div></div></div>`,
    lds: [faqLd(EXTRAS.year)],
  });
}
page({
  url: '/prep/', title: 'Emergency Kit Checklists: 3 Days to 1 Year | Last App', priority: 0.9,
  desc: 'Emergency kit checklists for 3 days, 2 weeks, 3 months and 1 year, plus a bug out bag list, a power outage checklist, and MRE and generator guides.',
  trail: [['Home', '/'], ['Get ready', '/prep/']],
  body: `<div class="wrap"><div class="hub-head"><h1>Emergency kit checklists</h1><p>Pick how long you want to be ready for. Start small. Three days of supplies already puts you ahead of most homes.</p></div>
    <div class="rows" style="margin-top:30px">${LISTS.map((x) => row(x.icon, x.hue, LIST[x.id].h1, x.blurb, listUrl(x))).join('')}${row('calendar-month', 'green', 'First-year survival plan', 'What to do in the first hour, day, week, month and each season.', YEAR_URL)}</div>
    <div class="group"><h2>More checklists</h2><p>For leaving in a hurry, a blackout, and getting your whole household ready.</p><div class="rows">${PREP_PAGES.map(prepRow).join('')}</div></div>
    <div class="group"><h2>MREs and generators</h2><p>What to know before you choose one, with calculators for how many and what size.</p><div class="rows">${GEAR_PAGES.map(prepRow).join('')}</div></div>
    <div class="group"><h2>Learn a skill path</h2><p>Short sets of guides, in the order to learn them.</p><div class="rows">${d.SKILL_PATHS.map((p) => row(p.icon, p.hue, p.title, p.goal, skillUrl(p))).join('')}</div></div>
    <div class="group"><h2>Calculators</h2><p>Quick answers for your own household.</p><div class="rows">${TOOLS.map((t) => row(t.icon, t.hue, t.title, t.blurb, t.url)).join('')}</div></div>
    ${inlineApp('Prep lists made for your home', 'Last App multiplies every amount for your household and adds what your area needs, like hurricane or deep-cold supplies.')}
    <div style="height:60px"></div></div>`,
});

// ---------- extra checklist pages (src/prep-pages.mjs) and MRE and generator pages (src/gear-pages.mjs) ----------
// Bug out bag, emergency preparedness, power outage and prepper checklists, then the gear guides. Same look as the prep lists above.
const prepLinks = []; // links to other pages on this site, checked once every page is built
{
  const link = (html) => html.replace(/\{([a-z0-9-]+)\}/g, (all, id) => { if (id === 'app') return APP_HREF; if (!byId[id]) throw new Error(`prep-pages.mjs links to a guide that does not exist: ${id}`); return cardUrl(byId[id]); })
    .replace(/href="(\/[^"]*)"/g, (all, u) => { prepLinks.push(u); return all; });
  const checkLi = (t) => (Array.isArray(t) ? `<li>${esc(t[0])}<small>${esc(t[1])}</small></li>` : `<li>${esc(t)}</li>`);
  const tableOf = (b) => `<div class="amounts-wrap soft"><table class="amounts soft${b.words ? ' words' : ''}"><thead><tr>${b.head.map((t) => `<th scope="col">${esc(t)}</th>`).join('')}</tr></thead><tbody>${b.rows.map(([t, ...cells]) => `<tr><th scope="row">${esc(t)}</th>${cells.map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  const listOf = (b) => (b.kind === 'table' ? tableOf(b) : b.kind === 'picks' ? `<ol class="steps picks">${b.items.map(([what, name, why]) => `<li><span class="pick-what">${esc(what)}</span><br><b>${esc(name)}</b><br><span style="font-weight:500">${esc(why)}</span></li>`).join('')}</ol>` : b.kind === 'calc' ? GEAR_CALC[b.calc] : b.kind === 'steps' ? `<ol class="steps gd">${b.items.map((t) => `<li>${link(t)}</li>`).join('')}</ol>` : b.kind === 'check' ? `<ul class="check">${b.items.map(checkLi).join('')}</ul>` : `<ul class="${b.kind} gd">${b.items.map((t) => `<li>${link(t)}</li>`).join('')}</ul>`);
  const blockPic = ([f, alt]) => `<figure class="block-pic"><img src="${pic(path.join(root, 'assets/show/ai', f))}" alt="${esc(alt)}" width="1080" height="780" loading="lazy"></figure>`;
  const blockOf = (b) => `<div class="block"${b.id ? ` id="${b.id}"` : ''}><h2>${esc(b.h)}</h2>${b.lead ? `<p class="lead">${esc(b.lead)}</p>` : ''}${b.pic ? blockPic(b.pic) : ''}${listOf(b)}${b.after ? `<p class="lead">${esc(b.after)}</p>` : ''}${b.more ? `<a class="more-link" href="${b.more[1]}">${esc(b.more[0])}</a>` : ''}</div>`;
  // The prepper checklist reads its steps from the app's own lists, so it can never drift from them.
  const fromLists = () => LISTS.map((l, i) => {
    const n = l.groups.reduce((a, g) => a + g.items.length, 0);
    return { h: `Step ${i + 1}: ${l.title}`, lead: l.blurb, kind: 'check', items: l.groups.flatMap((g) => g.items.slice(0, 2)).map((it) => (it.why ? [it.text, it.why] : it.text)), more: [`See all ${n} items on the ${lc(LIST[l.id].h1.replace(/ \(.*\)$/, ''))}`, listUrl(l)] };
  });
  for (const g of [...PREP_PAGES, ...GEAR_PAGES]) {
    const gear = GEAR_PAGES.includes(g);
    const SRC = gear ? GEAR_SRC : PREP_SRC;
    const url = prepUrl(g);
    const blocks = g.fromLists ? [...fromLists(), ...g.blocks] : g.blocks;
    const peeks = g.peeks.filter(([id]) => byId[id]);
    const cards = g.rows.map((id) => { if (!byId[id]) throw new Error(`prep-pages.mjs lists a guide that does not exist: ${id}`); return byId[id]; });
    const src = mergeSrc(g.src.map((k) => { if (!SRC[k]) throw new Error(`${g.slug}: no source called ${k}`); return SRC[k]; }), ...peeks.map(([id]) => d.sourcesFor(id))).slice(0, 10);
    const fq = { faq: g.faq };
    const count = blocks.filter((b) => b.kind === 'check').reduce((a, b) => a + b.items.length, 0);
    (g.links || []).forEach(([u]) => prepLinks.push(u));
    const cut = Math.min(2, blocks.length);
    page({
      url, title: `${g.title} | Last App`, priority: 0.9, desc: g.desc, nums: g.nums, summary: g.answer,
      trail: [['Home', '/'], ['Get ready', '/prep/'], [g.name, url]],
      body: `<div class="wrap"><div class="head">${icon(g.icon, g.hue)}<h1>${esc(g.h1)}</h1><p class="when">${esc(g.when)}</p>${gear ? '' : `<div class="chips"><span class="chip">${count} things to tick off</span>${g.slug === 'emergency-preparedness-checklist' ? '' : '<span class="chip">Amounts are for one person</span>'}</div>`}${byline(src)}</div>
      <div class="cols"><article>
        <p class="intro">${esc(g.intro)}</p>
        <div class="answer"><h2>The short answer</h2><p>${esc(g.answer)}</p></div>
        ${g.pdf ? printBlock(g.pdf, g.pdfLabel) : ''}
        ${blocks.slice(0, cut).map(blockOf).join('')}
        ${inlineApp(...(g.inline || ['Keep this list when the signal is gone', 'Last App saves its checklists, guides and your maps on your iPhone, so they open with no power, no Wi-Fi and no cell service.']))}
        ${blocks.slice(cut).map(blockOf).join('')}
        <div class="block"><h2>Guides to open next</h2><p class="lead">What each guide is for and how it starts. Open a guide for the steps and pictures.</p><div class="peeks">${peeks.map(([id, why]) => peek(byId[id], 0, why)).join('')}</div><div class="rows" style="margin-top:18px">${cards.map(cardRow).join('')}${(g.links || []).map(([u, ic, hue, t, sub]) => row(ic, hue, t, sub, u)).join('')}</div></div>
        ${lockBox(g.lock, 'prep', gear ? 'There’s more in Last App' : 'There’s more for this list in Last App')}
        ${faqBlock(fq)}
        ${gear ? relBlock('Related pages', g.refs) : `<div class="block"><h2>Other checklists</h2><div class="rows">${PREP_PAGES.filter((o) => o.slug !== g.slug).map(prepRow).join('')}${LISTS.map((l) => row(l.icon, l.hue, LIST[l.id].h1, l.blurb, listUrl(l))).join('')}</div></div>`}
        ${sourcesBlock(src, 'The facts on this page come from published guidance:')}
      </article><div class="side">${appCard(g.side)}${compareLink}</div></div></div>${blocks.some((b) => b.kind === 'calc') ? `<script src="/tools.js?v=${ver('tools.js')}" defer></script>` : ''}`,
      lds: [faqLd(fq), articleLd(g.h1, g.desc, url, src)].filter(Boolean),
    });
  }
}

// ---------- "what's happening" pages ----------
const linkRow = (k) => {
  if (k.kind === 'help' && byId[k.id]) return cardRow(byId[k.id]);
  if (k.kind === 'hazard') { const h = d.HAZARDS.find((x) => x.id === k.id); return h ? row(h.icon, h.hue, h.title, h.blurb, hazUrl(h)) : ''; }
  if (k.kind === 'checklist') { const l = LISTS.find((x) => x.id === k.id); return l ? row(l.icon, l.hue, LIST[l.id].h1, l.blurb, listUrl(l)) : ''; }
  return '';
};
for (const s of d.SITUATIONS) {
  const m = SIT[s.id];
  const url = sitUrl(s);
  const hurt = s.id === 'hurt';
  const x = SIT_EXTRAS[s.id];
  const links = hurt ? [...['bleeding', 'cpr'].map((id) => ({ kind: 'help', id })), ...s.links] : s.links;
  const cards = links.filter((k) => k.kind === 'help' && byId[k.id]).map((k) => byId[k.id]);
  const src = mergeSrc(x?.src || [], ...cards.map((c) => d.sourcesFor(c.id))).slice(0, 10);
  const lead = hurt ? 'Find the right first aid steps fast.' : s.blurb;
  const desc = fits([`${lead} ${s.first?.length ? s.first[0] + ' ' : ''}Plain steps that work with no power and no phone service.`, `${lead} ${s.first?.length ? s.first[0] + ' ' : ''}Steps that work with no signal.`, `${lead} Plain steps that work with no power and no phone service.`]);
  page({
    url, title: m.h1, priority: 0.8, desc,
    trail: [['Home', '/'], ['What’s happening?', '/help/'], [s.title, url]],
    image: cards.map((c) => stepPic(c, 0)).find(Boolean)?.src,
    body: `<div class="wrap"><div class="head">${icon(s.icon, s.hue)}<h1>${esc(m.h1)}</h1><p class="when">${esc(hurt ? 'Pick what you see. Each guide gives big, plain steps with pictures.' : s.blurb)}</p>${byline(src)}</div>
    <div class="cols"><article>
      ${hurt || cards.some((c) => MEDICAL.has(c.id)) ? MED_NOTE : ''}
      ${introBlock(x)}
      ${hurt ? printBlock('first-aid-quick-reference') : s.id === 'power' ? printBlock('power-outage-checklist') : ''}
      ${s.first?.length ? `<div class="block" style="margin-top:8px"><h2>Do these first</h2><ol class="steps">${s.first.map((t) => `<li>${esc(t)}</li>`).join('')}</ol></div>` : ''}
      <div class="block"><h2>${hurt ? 'What is wrong?' : 'Then open these, in order'}</h2><div class="rows">${links.map(linkRow).join('')}</div></div>
      ${inlineApp('One tap from your home screen', `Last App opens “${s.title}” from its first screen and walks you through it, with no signal needed.`)}
      ${cards.length ? `<div class="block"><h2>A first look at each guide</h2><p class="lead">What each guide is for and how it starts. Open a guide for the steps and pictures.</p><div class="peeks">${cards.map((c) => peek(c, 0, '')).join('')}</div></div>` : ''}
      ${faqBlock(x)}
      ${relBlock('Also useful', SIT_TOOLS[s.id])}
      <div class="block"><h2>Something else happening?</h2><div class="rows">${d.SITUATIONS.filter((o) => o.id !== s.id).map((o) => row(o.icon, o.hue, o.title, o.blurb, sitUrl(o))).join('')}</div></div>
      ${sourcesBlock(src, 'These guides follow published guidance from:')}
    </article><div class="side">${appCard('Last App asks what’s happening and gives you the steps, even in airplane mode.')}</div></div></div>`,
    lds: [articleLd(m.h1, desc, url, src), faqLd(x)],
  });
}
page({
  url: '/help/', title: 'What’s happening? Find the right steps fast | Last App', priority: 0.8,
  desc: 'Someone hurt, power out, no water, storm coming, too hot or cold, or need to leave? Start here for plain steps that work with no signal.',
  trail: [['Home', '/'], ['What’s happening?', '/help/']],
  body: `<div class="wrap"><div class="hub-head"><h1>What’s happening?</h1><p>People in trouble think in situations, not topics. Pick yours and follow the steps.</p></div>
    <div class="rows" style="margin-top:30px">${d.SITUATIONS.map((s) => row(s.icon, s.hue, s.title, s.blurb, sitUrl(s))).join('')}</div>
    ${d.SITUATIONS.map((s) => {
      const guides = s.links.filter((k) => k.kind === 'help' && byId[k.id]).map((k) => byId[k.id]);
      const first = s.first?.length ? s.first : null;
      return `<div class="group"><h2><a href="${sitUrl(s)}">${esc(SIT[s.id].h1)}</a></h2><p>${first ? 'Do these first:' : s.id === 'hurt' ? 'Look at what you see, then open that guide:' : `${esc(s.blurb)} Work through these in order:`}</p>
      ${first ? `<ol class="steps">${first.map((t) => `<li>${esc(t)}</li>`).join('')}</ol>` : `<ul class="hub-list">${(s.id === 'hurt' ? [byId.bleeding, byId.cpr, ...guides] : guides).map((c) => `<li><a href="${cardUrl(c)}">${esc(h1Of(c))}</a><span>${esc(c.when)}</span></li>`).join('')}</ul>`}</div>`;
    }).join('')}
    <div style="height:60px"></div></div>`,
});

// ---------- calculators ----------
{
  const toolPage = ({ url, title, h1, desc, lead, answer, form, extra = '', how, faq, links, src }) => page({
    url, title: `${title} | Last App`, desc, priority: 0.8,
    trail: [['Home', '/'], ['Calculators', '/tools/'], [h1, url]],
    body: `<div class="wrap"><div class="head"><h1>${esc(h1)}</h1><p class="when">${esc(lead)}</p>${byline(src)}</div>
    <div class="cols"><article>
      ${answer ? `<div class="answer"><h2>The short answer</h2><p>${esc(answer)}</p></div>` : ''}
      ${form}
      ${extra}
      <div class="block"><h2>How this is worked out</h2>${how}</div>
      ${faqBlock({ faq })}
      <div class="block"><h2>Next steps</h2><div class="rows">${links}</div></div>
      ${sourcesBlock(src, 'The numbers follow published guidance from:')}
    </article><div class="side">${appCard('Last App sizes every prep list for your household and keeps it on your iPhone. No signal needed.')}${compareLink}</div></div></div>
    <script src="/tools.js?v=${ver('tools.js')}" defer></script>`,
    lds: [{ '@context': 'https://schema.org', '@type': 'WebApplication', name: h1, url: SITE + url, applicationCategory: 'UtilitiesApplication', operatingSystem: 'Any', offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' } }, faqLd({ faq })],
  });
  const num = (id, label, val, min = 0, max = 999) => `<label class="fld"><span>${label}</span><input type="number" inputmode="numeric" id="${id}" value="${val}" min="${min}" max="${max}"></label>`;
  const sel = (id, label, opts) => `<label class="fld"><span>${label}</span><select id="${id}">${opts.map(([v, t, on]) => `<option value="${v}"${on ? ' selected' : ''}>${t}</option>`).join('')}</select></label>`;
  const listRow = (id) => { const l = LISTS.find((x) => x.id === id); return row(l.icon, l.hue, LIST[id].h1, l.blurb, listUrl(l)); };
  const S2 = (by, title, url) => ({ by, title, url });
  const water = [S2('Ready.gov (FEMA)', 'Water', 'https://www.ready.gov/water'), S2('Centers for Disease Control and Prevention (CDC)', 'Making water safe in an emergency', 'https://www.cdc.gov/water-emergency/')];
  const food = [S2('Ready.gov (FEMA)', 'Food', 'https://www.ready.gov/food'), S2('FoodSafety.gov', 'Food safety during a power outage', 'https://www.foodsafety.gov/food-safety-charts/food-safety-during-power-outage')];

  // Worked examples for the water page. Every number is worked out here from the same rule the calculator uses.
  const gal = (people, days, each = 1) => Math.ceil(people * days * each);
  const n0 = (v) => v.toLocaleString('en-US');
  const SPANS = [[3, '3 days'], [14, '2 weeks'], [30, '1 month'], [90, '3 months']];
  const waterExtra = `<div class="block"><h2>Worked example: a family of 4 for 2 weeks</h2>
      <p class="lead">4 people × 14 days × 1 gallon each = <b>${gal(4, 14)} gallons</b>. That is about ${Math.ceil(gal(4, 14) / 3.17)} cases of bottled water (24 half-liter bottles each), or ${Math.ceil(gal(4, 14) / 5)} jugs of 5 gallons.</p>
      <p class="lead">In hot weather, or with no AC in summer, plan on 1.5 gallons each: 4 × 14 × 1.5 = <b>${gal(4, 14, 1.5)} gallons</b>. Add more for pets and washing.</p>
      <p class="lead">Short on space? Your water heater already holds 30 to 80 gallons of clean water. See <a href="${cardUrl(byId['store-water'])}">how to save water before the taps stop</a>.</p></div>
    <div class="block"><h2>How much water to store, by household</h2><p class="lead">Gallons for drinking and cooking, at 1 gallon per person per day.</p>
      <div class="amounts-wrap"><table class="amounts"><thead><tr><th scope="col">Household</th>${SPANS.map(([, t]) => `<th scope="col">${t}</th>`).join('')}</tr></thead>
      <tbody>${[1, 2, 4, 6].map((p) => `<tr><th scope="row">${p === 1 ? '1 person' : `${p} people`}</th>${SPANS.map(([dd]) => `<td>${n0(gal(p, dd))}<span> gal</span></td>`).join('')}</tr>`).join('')}</tbody></table></div>
      <p class="lead">For hot weather, multiply by 1.5.</p></div>
    <div class="block" id="how-long"><h2>How long will my water last?</h2><p class="lead">Already have some stored? Put in what you have.</p>
      <form class="calc" data-calc="waterdays" onsubmit="return false">
      <div class="flds">${num('d-gal', 'Gallons you have', 20, 1, 9999)}${num('d-people', 'People', 4, 1, 50)}${sel('d-hot', 'Weather', [[0, 'Normal', 1], [1, 'Hot, or no AC in summer']])}</div>
      <div class="result" aria-live="polite"><p class="big"><b id="d-days">5</b> <span id="d-unit">days</span></p><p id="d-detail">20 gallons for 4 people at 1 gallon each per day.</p></div>
      </form></div>`;
  toolPage({
    url: TOOLS[0].url, title: 'Emergency water storage calculator: how much to store', h1: 'Emergency water storage calculator', extra: waterExtra,
    desc: 'Work out how much emergency water to store for your household. Based on 1 gallon per person per day, with extra for hot weather.',
    lead: 'How much water should your household store? Put in your numbers.', src: water,
    form: `<form class="calc" data-calc="water" onsubmit="return false">
      <div class="flds">${num('w-people', 'People', 4, 1, 50)}${sel('w-days', 'How long', [[3, '3 days'], [14, '2 weeks', 1], [30, '1 month'], [90, '3 months']])}${sel('w-hot', 'Weather', [[0, 'Normal', 1], [1, 'Hot, or no AC in summer']])}</div>
      <div class="result" aria-live="polite"><p class="big"><b id="w-gal">56</b> gallons</p><p id="w-detail">That is 1 gallon per person per day for 4 people for 14 days.</p><ul class="plain" id="w-list"></ul></div>
    </form>`,
    how: `<p class="lead">The standard is 1 gallon per person per day, for drinking and cooking. In hot weather we use 1.5 gallons. Add more for pets, washing, and anyone who is sick, pregnant or nursing.</p><p class="lead">Past a month, most homes cannot store it all. Store what you can, and have a way to make more water safe.</p>`,
    faq: [
      ['How much water does one person need per day in an emergency?', 'Plan on 1 gallon per person per day for drinking and cooking. In hot weather, plan on 1.5 gallons.'],
      ['How much water does a family of 4 need for 2 weeks?', '56 gallons: 4 people, 14 days, 1 gallon each per day.'],
      ['How long does stored water last?', 'Store-bought bottled water keeps until its date if it stays sealed and out of the sun. Water you bottle yourself should be replaced about every 6 months.'],
      ['What should I store water in?', 'Clean food-grade containers with tight lids. Never use containers that held chemicals, fuel or bleach.'],
      ['What if I cannot store enough?', 'Keep plain unscented bleach or a filter, and know where you would get more: the water heater, rain, or a stream. Then make it safe before drinking.'],
      ['How much water do I need for 3 months?', `${gal(1, 90)} gallons per person: 1 gallon a day for 90 days. A family of 4 needs ${gal(4, 90)} gallons. Past a month, most homes cannot store it all, so store what you can and have a way to make more water safe.`],
      ['How long will my stored water last?', `Divide the gallons you have by the number of people. That is how many days it lasts at 1 gallon per person per day. For example, 20 gallons lasts 2 people ${Math.floor(20 / 2)} days. In hot weather, plan on 1.5 gallons each, so the same water lasts about ${Math.floor(20 / 3)} days.`],
      ['Does 1 gallon a day cover washing and flushing?', 'No. 1 gallon per person per day is for drinking and cooking. Add more for pets, washing and hot weather. Water from a filled bathtub or sink can be used for washing and flushing.'],
      ['Is there water already in my house?', 'Yes. A water heater holds 30 to 80 gallons of clean water. Do not drink water from a waterbed, a radiator, a pool or a toilet bowl.'],
    ],
    links: [cardRow(byId['store-water']), cardRow(byId.water), cardRow(byId['find-water']), cardRow(byId.toilet), listRow('3-days'), listRow('2-weeks'), refRow('tool:food'), refRow('haz:hurricane'), refRow('skill:water'), refRow('sit:water')].join(''),
  });
  toolPage({
    url: TOOLS[1].url, title: 'Food storage calculator: how much food to store', h1: 'Food storage calculator',
    desc: 'Work out how much rice, beans, oil, salt and other staples to store for your household, from 2 weeks to a full year.',
    lead: 'How much food should your household store? Put in your numbers.', src: [food[0]],
    form: `<form class="calc" data-calc="food" onsubmit="return false">
      <div class="flds">${num('f-adults', 'Adults and children 7 and up', 2, 0, 50)}${num('f-kids', 'Children under 7', 0, 0, 50)}${sel('f-days', 'How long', [[14, '2 weeks'], [30, '1 month'], [90, '3 months', 1], [180, '6 months'], [365, '1 year']])}</div>
      <div class="result" aria-live="polite"><p class="big"><b id="f-lb">270</b> lb of dry staples</p><p id="f-detail"></p><ul class="plain" id="f-list"></ul></div>
    </form>`,
    how: `<p class="lead">For one adult for a year, a simple staple store is about 400 lb of grains, 60 lb of dried beans and lentils, 60 lb of sugar or honey, 10 quarts of cooking oil, 8 lb of salt and 16 lb of powdered milk. The calculator scales that to your household and your time. Children under 7 count as half.</p><p class="lead">Staples are the base, not the whole meal. Add canned meat, fish, fruit and vegetables for variety, and a multivitamin. For a few days, ordinary shelf food that needs no cooking is all you need.</p>`,
    faq: [
      ['How much food does one person need for a year?', 'About 400 lb of grains, 60 lb of dried beans and lentils, 60 lb of sugar or honey, 10 quarts of cooking oil, 8 lb of salt and 16 lb of powdered milk, plus canned or dried fruit, vegetables and meat.'],
      ['How much food for 3 months?', 'For one adult: about 100 lb of grains, 15 lb of beans and lentils, 15 lb of sugar or honey, 3 quarts of oil, 2 lb of salt and 4 lb of powdered milk.'],
      ['What is the cheapest way to build a food store?', 'Buy a little extra of what you already eat every time you shop. Rice, beans, oats and pasta are cheap and keep well. Eat from your store and replace it, so nothing gets old.'],
      ['How should I store dry food?', 'In a cool, dry, dark place. For long storage, use food-grade buckets with mylar bags and oxygen absorbers.'],
    ],
    links: [listRow('3-months'), listRow('1-year'), cardRow(byId['keep-food']), row('calendar-month', 'green', 'First-year survival plan', 'What to do in the first hour, day, week, month and each season.', YEAR_URL)].join(''),
  });
  toolPage({
    url: TOOLS[2].url, title: 'Power outage food safety: is my fridge food still good?', h1: 'Power outage food checker',
    desc: 'Power out? Check if the food in your fridge and freezer is still safe, based on how long the power has been off. 4 hours for a fridge, up to 2 days for a freezer.',
    lead: 'The power is out. Is the food in your fridge and freezer still safe?',
    answer: 'With the doors kept shut, a fridge keeps food safe for about 4 hours, a full freezer for about 2 days and a half-full freezer for about 1 day. After that, throw out meat, fish, milk, eggs and leftovers. Frozen food that still has ice crystals can be cooked or frozen again.', src: [food[1], food[0]],
    form: `<form class="calc" data-calc="fridge" onsubmit="return false">
      <div class="flds">${num('r-hours', 'Hours without power', 3, 0, 500)}${sel('r-door', 'Fridge door', [[1, 'Kept shut', 1], [0, 'Opened a lot']])}${sel('r-full', 'Freezer', [[48, 'Full', 1], [24, 'About half full']])}</div>
      <div class="result" aria-live="polite"><div id="r-fridge"></div><div id="r-freezer" style="margin-top:14px"></div></div>
    </form>`,
    extra: FOOD_TABLE,
    how: `<p class="lead">A fridge keeps food safe for about 4 hours with the door shut. A full freezer holds for about 2 days and a half-full one for about 1 day, if the door stays shut. These are the standard food safety numbers for a power outage.</p><p class="lead">Never taste food to check it. Food can make you sick and still smell and taste fine. When in doubt, throw it out.</p>`,
    faq: [
      ['How long is food good in the fridge without power?', 'About 4 hours with the door shut. After that, throw out meat, fish, milk, soft cheese, eggs and leftovers unless you moved them onto ice.'],
      ['How long will a freezer keep food frozen without power?', 'About 2 days if it is full and about 1 day if it is half full, with the door kept shut.'],
      ['Can I refreeze thawed food?', 'Yes, if it still has ice crystals or feels as cold as a fridge. If it has been warm for more than 2 hours, throw it out.'],
      ['What can I keep after a long outage?', 'Hard cheese, butter, whole fruit and vegetables, bread, peanut butter, jam, ketchup and mustard are fine without a fridge.'],
    ],
    links: [cardRow(byId['food-cold']), cardRow(byId.power), cardRow(byId.cook), cardRow(byId['keep-food'])].join(''),
  });
  page({
    url: '/tools/', title: 'Emergency prep calculators: water, food, fridge safety | Last App', priority: 0.8,
    desc: 'Free calculators for emergency prep: how much water to store, how much food to store, and whether fridge food is safe after a power outage.',
    trail: [['Home', '/'], ['Calculators', '/tools/']],
    body: `<div class="wrap"><div class="hub-head"><h1>Calculators</h1><p>Quick answers for your own household. Free, with nothing to sign up for.</p></div>
      <div class="rows" style="margin-top:30px">${TOOLS.map((t) => row(t.icon, t.hue, t.title, t.blurb, t.url)).join('')}</div>
      <div class="group"><h2><a href="${TOOLS[0].url}">How much water to store</a></h2><p>Plan on 1 gallon per person per day for drinking and cooking, and 1.5 gallons in hot weather. A family of 4 needs ${gal(4, 3)} gallons for 3 days and ${gal(4, 14)} gallons for 2 weeks. The calculator also works out how long the water you already have will last.</p></div>
      <div class="group"><h2><a href="${TOOLS[1].url}">How much food to store</a></h2><p>For one adult, 3 months of staples is about 100 lb of grains, 15 lb of beans and lentils, 15 lb of sugar or honey, 3 quarts of oil, 2 lb of salt and 4 lb of powdered milk. Put in your household and the calculator scales it, from 2 weeks to a full year.</p></div>
      <div class="group"><h2><a href="${TOOLS[2].url}">Is the food in the fridge still safe?</a></h2><p>With the door kept shut, a fridge keeps food safe for about 4 hours. A full freezer holds for about 2 days, and a half-full one for about 1 day. Put in how long the power has been off to see what to keep and what to throw out.</p></div>
      <div class="group"><h2>More calculators</h2><p>For the food and backup power people ask about most.</p><div class="rows">${row('food-apple', 'orange', 'MRE calculator', 'How many MREs, cases and gallons of water for your household.', '/prep/mre-guide/#how-many')}${row('engine', 'blue', 'Generator size calculator', 'Tick what you want to run and get the watts.', '/prep/what-size-generator-do-i-need/#calculator')}</div></div>
      <div class="group"><h2>What to do with the answer</h2><p>Buy or fill what you need, then learn how to make more water safe and keep food without a fridge.</p><div class="rows">${refRows(['store-water', 'water', 'ration', 'food-cold', 'list:3-days', 'list:2-weeks'])}</div></div>
      <p style="margin-top:26px"><a class="more-link" href="/best-offline-survival-app/">Which survival apps work with no signal? See them compared</a></p>
      ${inlineApp('Your whole plan, sized for your home', 'Last App works out every prep list for your household and keeps it offline on your iPhone.')}
      <div style="height:60px"></div></div>`,
  });
}

// ---------- glossary, about, choosing an app ----------
{
  const gid = (t) => slugify(t);
  page({
    url: '/glossary/', title: 'Prepper glossary: bug out bag, SHTF, EDC and more | Last App', priority: 0.7,
    desc: `Plain definitions of ${GLOSSARY.length} prepper and survival terms: bug out bag, bug in, EDC, SHTF, TEOTWAWKI, grid down, rule of threes and more.`,
    trail: [['Home', '/'], ['Prepper glossary', '/glossary/']],
    body: `<div class="wrap"><div class="hub-head"><h1>Prepper glossary</h1><p>Prepping has its own slang. Here is what the common words mean, in plain English.</p></div>
      <dl class="gloss">${GLOSSARY.map(([t, def, u]) => `<div id="${gid(t)}"><dt>${esc(t)}</dt><dd>${esc(def)}${u ? ` <a href="${u}">Read the guide</a>` : ''}</dd></div>`).join('')}</dl>
      <p style="margin-top:26px"><a class="more-link" href="/best-offline-survival-app/">Which survival apps work with no signal? See them compared</a></p>
      ${inlineApp('New to all this?', 'Last App starts you with a simple 3-day kit and plain steps. No jargon needed.')}
      <div style="height:60px"></div></div>`,
    lds: [{ '@context': 'https://schema.org', '@type': 'DefinedTermSet', name: 'Prepper glossary', url: `${SITE}/glossary/`, hasDefinedTerm: GLOSSARY.map(([t, def]) => ({ '@type': 'DefinedTerm', name: t, description: def, url: `${SITE}/glossary/#${gid(t)}` })) }],
  });
  page({
    url: '/about/', title: 'About Last App: the offline survival guide | Last App', priority: 0.6,
    desc: 'Last App is an offline survival guide for iPhone, made by a small independent team. What it is, who it is for, and how the guides are written.',
    trail: [['Home', '/'], ['About', '/about/']],
    body: `<div class="wrap"><div class="hub-head"><h1>About Last App</h1><p>Last App: Prepper’s Survival is an offline survival guide app for iPhone. It is made for the day the power, the phones and the shops are all down.</p></div>
      <div class="prose">
      <h2>Why we made it</h2><p>Almost everything we know how to do now lives on the internet. In a hurricane, a blackout or an ice storm, the internet is the first thing to go. We wanted one app that keeps the things that matter on your phone, where no outage can take them away: first aid, disaster plans, prep lists, maps and thousands of how-to guides.</p>
      <h2>Who it is for</h2><p>Ordinary families, not experts. Every guide is written so that anyone in the house can follow it on a bad night, with short steps, plain words and a picture for each step shown.</p>
      <h2>Who makes it</h2><p>Last App is made by a small independent team. The guides are written and kept up to date by the Last App team, and the facts in them follow published guidance from groups like the CDC, FEMA, the American Red Cross and the National Weather Service. See <a href="/how-we-write/">how we write the guides</a> and <a href="/sources/">every source we use</a>.</p>
      <h2>What it is not</h2><p>Last App gives general information. It is not medical advice, and it does not replace a doctor, emergency services or hands-on training. If you can reach help, always do that first.</p>
      <h2>The short facts</h2><ul><li>For iPhone, on the App Store in most countries</li><li>Works with no signal, in Airplane Mode</li><li>No account needed</li><li>Free to download, with ${CARDS.length} built-in guides and a free starter library</li><li>The free version has the essential guides and one saved offline map</li><li>The Last App Unlimited Plan unlocks the full library of ${LIB} guides and as many offline maps as you want</li></ul>
      <h2>Comparing apps?</h2><p>See <a href="/best-offline-survival-app/">the best offline survival apps for preppers</a>, compared side by side, including where other apps do better.</p>
      <h2>Get in touch</h2><p>Questions, corrections or press: reach us through the <a href="/support/">Support page</a>.</p>
      </div>
      ${inlineApp('Be ready before you need it', 'Download Last App while you have signal. After that it works anywhere.')}
      <div style="height:60px"></div></div>`,
    lds: [{ '@context': 'https://schema.org', '@type': 'AboutPage', name: 'About Last App', url: `${SITE}/about/`, mainEntity: { '@type': 'Organization', name: 'Last App', alternateName: ['Last App: Prepper’s Survival', 'Last App survival app'], description: WHAT, url: SITE, logo: `${SITE}/img/icon-180.png`, sameAs: [APP] } }],
  });
  // "Best survival apps" page. Facts about other apps come from their own App Store listings (checked Dec 2026).
  // Keep it honest: say where Last App is not the right pick, and only claim what a listing says.
  const YEAR = new Date().getUTCFullYear();
  const BEST_URL = '/best-offline-survival-app/';
  // Named survival apps people compare with Last App. Facts only from each app's own App Store listing
  // (checked Dec 2026). No prices: they change often. Re-check before editing.
  const OTHERS = [
    { name: 'HAVEN: Offline Survival App', short: 'HAVEN', url: 'https://apps.apple.com/app/id6760320127',
      what: 'An all-in-one prepper kit: offline maps, survival scenario guides, a family emergency plan, a supply tracker, an offline library, plant identification and an AI assistant.',
      offline: 'Its listing says core features work fully offline after setup.',
      best: 'People who want a supply tracker and family plan in the same app.',
      know: 'A newer app. Free to download, with a one-time Pro upgrade and an optional paid alerts add-on. iPhone and iPad.' },
    { name: 'Prepper AI', short: 'Prepper AI', url: 'https://apps.apple.com/app/id6749353554',
      what: 'An AI assistant that runs on your phone, plus a library of survival and preparedness books and offline maps.',
      offline: 'Its listing says it works without internet, with the AI running on the device.',
      best: 'People who like to ask questions in a chat.',
      know: 'An AI can sound sure and still be wrong, so check first aid answers against sourced steps. Free to download, with paid plans. iPhone and iPad.' },
    { name: 'Kiwix', short: 'Kiwix', url: 'https://apps.apple.com/us/app/id997079563',
      what: 'A free reader that downloads all of Wikipedia, and other reference libraries, to your phone.',
      offline: 'You download the content once, then read it with no internet.',
      best: 'A huge reference library for long outages.',
      know: 'It is an encyclopedia, not step-by-step emergency help, and the full downloads are big. Free, no ads. Also on Android.' },
    { name: 'Organic Maps', short: 'Organic Maps', url: 'https://apps.apple.com/us/app/organic-maps-offline-map/id1567437057',
      what: 'A free map app with offline search and directions for walking, hiking, cycling and driving.',
      offline: 'Its listing says it works 100% offline, search and navigation included.',
      best: 'Offline navigation over long distances.',
      know: 'It is a map, so it will not tell you what to do when you get there. Free, no ads. Also on Android.' },
  ];
  const otherCards = (only) => `<div class="others">${OTHERS.filter((o) => !only || only.includes(o.short)).map((o) => `<div class="other"><h3><a href="${o.url}" rel="noopener nofollow">${esc(o.name)}</a></h3><p>${esc(o.what)}</p><dl><div><dt>Offline</dt><dd>${esc(o.offline)}</dd></div><div><dt>Best for</dt><dd>${esc(o.best)}</dd></div><div><dt>Good to know</dt><dd>${esc(o.know)}</dd></div></dl></div>`).join('')}</div>`;
  const otherSrc = OTHERS.map((o) => ({ by: 'Apple App Store', title: `${o.name} app listing`, url: o.url }));
  // Pages built around searches people make around "best survival app". Each points back to the main comparison.
  const RELATED = [
    ['/offline-survival-manual/', 'Offline survival manual for iPhone', 'A manual that opens with no signal'],
    ['/offline-ai-survival-app/', 'Offline AI survival apps', 'What AI can and can’t do with no signal'],
    ['/best-offline-map-app-for-emergencies/', 'Best offline map apps for emergencies', 'Maps that work when the network is down'],
    ['/apps-to-download-before-a-hurricane/', 'Apps to download before a hurricane or blackout', 'And what to set up on your phone first'],
    [DUO_URL, 'Survival app for iPhone Duo', 'Open your phone and the guide opens like a book'],
  ];
  const relatedBlock = (except) => `<div class="block"><h2>Related</h2><div class="rows">${[[BEST_URL, 'Best offline survival apps for preppers', 'Every option compared side by side'], ...RELATED].filter(([u]) => u !== except).map(([u, t, s]) => row('cellphone', 'green', t, s, u)).join('')}${row('power-off', 'green', 'Grid down, cyberattack and no internet', 'What to do when the things you rely on stop', GRID_HUB)}</div></div>`;
  const articleLdB = (headline, description, url, src) => ({ '@context': 'https://schema.org', '@type': 'Article', headline, description, dateModified: TODAY, mainEntityOfPage: SITE + url, author: { '@type': 'Organization', name: 'Last App', url: SITE }, publisher: { '@type': 'Organization', name: 'Last App', description: WHAT, url: SITE }, citation: src.map((x) => ({ '@type': 'CreativeWork', name: `${x.by}: ${x.title}`, url: x.url })) });
  const bestSrc = [
    { by: 'Apple App Store', title: 'FEMA app listing', url: 'https://apps.apple.com/us/app/fema/id474807486' },
    { by: 'Apple App Store', title: 'First Aid: American Red Cross app listing', url: 'https://apps.apple.com/us/app/first-aid-american-red-cross/id529160691' },
    { by: 'Ready.gov (FEMA)', title: 'Build a kit', url: 'https://www.ready.gov/kit' },
    { by: 'National Weather Service (NOAA)', title: 'NOAA Weather Radio', url: 'https://www.weather.gov/nwr/' },
  ];
  const PICKS = [
    ['Best all-in-one offline survival app', 'Last App', `First aid, ${d.HAZARDS.length} disaster plans, prep lists sized for your home, offline maps with walking directions and up to ${LIB} how-to guides, all working in Airplane Mode.`, APP_HREF],
    ['Best for live weather and emergency alerts', 'FEMA app', 'Free alerts from the National Weather Service for up to five places, plus tips on what to do before, during and after a disaster. Alerts need a signal.', 'https://apps.apple.com/us/app/fema/id474807486'],
    ['Best free first aid backup', 'First Aid: American Red Cross', 'Free step-by-step first aid. Its content is preloaded, so it works without reception. It sticks to first aid.', 'https://apps.apple.com/us/app/first-aid-american-red-cross/id529160691'],
    ['Best when the phone dies', 'A printed first aid guide and a paper map', 'No battery, no signal, no problem. Slow to search, but it never runs flat.', ''],
    ['Best for news when towers are down', 'A NOAA weather radio (not an app)', 'Hand-crank or battery radios get weather warnings even when cell and internet are out.', 'https://www.weather.gov/nwr/'],
  ];
  // Comparison table: columns are the options, rows are what preppers need.
  const COLS = ['Last App', 'FEMA app', 'Red Cross First Aid', 'Paper guide'];
  const Y = (t) => `<span class="yes">${t}</span>`, N = (t) => `<span class="no">${t}</span>`, M = (t) => `<span class="mid">${t}</span>`;
  const TABLE = [
    ['Works with no signal', Y('Yes, all of it, in Airplane Mode'), M('Alerts and searches need a signal'), Y('Yes, content is preloaded'), Y('Yes, no battery needed')],
    ['First aid steps', Y('Yes, with pictures and sources'), M('Not its focus'), Y('Yes, step by step'), M('Depends on the book')],
    ['Disaster plans', Y(`Yes, ${d.HAZARDS.length} disasters, before, during and after`), Y('Yes, before, during and after'), N('Not its focus'), M('Depends on the book')],
    ['Prep checklists', Y('3 days to 1 year, sized for your household'), M('Kit and family plan advice'), N('No'), M('You write your own')],
    ['Offline maps', Y('Yes, with walking directions, an arrow to the closest hospital, a compass, and shelters, police and fire marked'), N('No'), N('No'), M('Paper maps, no directions')],
    ['Long-term skills (water, food, shelter, repairs)', Y(`Up to ${LIB} how-to guides`), N('No'), N('No'), M('Depends on the book')],
    ['Live alerts', N('No, it is built for no signal'), Y('Yes, up to five places'), N('No'), N('No')],
    ['Account needed', Y('No'), Y('No'), Y('No'), Y('No')],
    ['Cost', Y('Free, with an optional Unlimited Plan'), Y('Free'), Y('Free'), M('Price of the book')],
    ['Phones', M('iPhone'), Y('iPhone and Android'), Y('iPhone and Android'), Y('Any')],
  ];
  const CHECKS = [
    ['Does it truly work offline?', 'Many “offline” apps still need the internet for search, pictures or maps. Test it: put your phone in Airplane Mode and try everything.', 'Yes. Guides, pictures, search and saved maps all work in Airplane Mode.'],
    ['Can you follow it under stress?', 'Long manuals are hard to use when you are scared. Look for short steps, big type and pictures.', 'Short, plain steps with a picture for each one, and steps can be read out loud.'],
    ['Does it show its sources?', 'First aid advice should say where it comes from, such as the CDC or the Red Cross.', 'Every medical guide lists its sources.'],
    ['Does it have offline maps?', 'When the network is down, a map you saved earlier is the only map you have.', 'Offline maps of your area with walking directions, and shelters, hospitals, police and fire marked. You can also follow a big arrow to the closest hospital, and there is a compass. Neither needs a signal.'],
    ['Does it help you get ready, not only react?', 'Checklists matter as much as emergency steps.', 'Prep lists from 3 days to 1 year, sized for your household.'],
    ['How much does it hold?', 'A few dozen tips will not cover a long emergency.', `${CARDS.length} built-in guides, and up to ${LIB} how-to guides with the Unlimited Plan.`],
    ['Does it need an account?', 'An app that needs a login can lock you out when servers are down.', 'No account.'],
    ['What does it really cost?', 'Check what you get for free, and what happens to your guides if you stop paying.', 'Free to download, with the essential guides and one saved offline map. The Last App Unlimited Plan unlocks the full library, and the guides you paid for keep working offline.'],
  ];
  const TEST = [
    'Turn on Airplane Mode and turn off Wi-Fi.',
    'Open the app and look up “bleeding”. Do clear steps come up, with pictures?',
    'Open the map. Can you see your own street and find the nearest hospital?',
    'Close the app fully and open it again, still in Airplane Mode. Does everything still load?',
    'Hand the phone to someone else in your home. Can they find the CPR steps in under 30 seconds?',
  ];
  const chooseFaq = [
    ['What is the best survival app for preppers?', `The best survival app is one that still works with no signal. For most preppers that means an offline guide such as Last App, which keeps first aid, disaster plans, prep lists, offline maps and up to ${LIB} how-to guides on the phone, plus the free FEMA app for alerts while the network is up.`],
    ['What is the best offline survival app for iPhone?', 'Pick one that works fully in Airplane Mode, that you can follow under stress, and that shows where its first aid advice comes from. Last App is built around those three things. Test any app in Airplane Mode before you rely on it.'],
    ['Do survival apps work without cell service?', 'Only if they store their content on your phone. Many apps need the internet for search, maps or alerts. Check by turning on Airplane Mode and opening guides, search and maps.'],
    ['What is the best free survival app?', `Free official apps are worth having: the FEMA app for alerts and the American Red Cross First Aid app, which works without reception. Last App is also free to download, with ${CARDS.length} built-in guides, every disaster plan, the prep lists and one saved offline map.`],
    ['Is there a good offline survival app for Android?', 'Last App is for iPhone only for now. On Android, the FEMA app and the American Red Cross First Aid app are free, and a printed first aid guide and paper map make a good backup on any phone.'],
    ['Can an AI chatbot replace a survival app?', 'Not when the network is down. Most AI chat apps need the internet, and an AI can sound sure and still be wrong. For first aid, use steps that show their sources.'],
    ['How does Last App compare with HAVEN, Prepper AI and Kiwix?', 'They are good at different things. HAVEN bundles a supply tracker and family plan, Prepper AI is built around an AI chat, and Kiwix is a free offline encyclopedia. Last App focuses on short, sourced steps with pictures, disaster plans, prep lists and offline maps that mark hospitals and shelters.'],
    ['Should I still keep a paper manual?', 'Yes, if you can. A phone can break or run flat. A printed first aid guide and a paper map of your area are good backups.'],
  ];
  const bestDesc = `The best offline survival apps for preppers in ${YEAR}, compared: which work with no signal, which have first aid, disaster plans and offline maps, and how to test one.`;
  page({
    url: BEST_URL, title: `Best Offline Survival Apps for Preppers (${YEAR}) | Last App`, priority: 0.9,
    desc: bestDesc,
    trail: [['Home', '/'], ['Best survival apps', BEST_URL]],
    body: `<div class="wrap"><div class="head"><h1>Survival apps that work offline, compared</h1><p class="when">Most survival apps stop working when the signal does. Here is what is worth keeping on your phone, compared side by side, and a 2-minute test you can run on any app.</p>${byline(bestSrc)}</div>
    <div class="cols"><article>
      <p class="intro">We make Last App, so we are not neutral, and you should know that up front. We have tried to be fair: the table below says where other apps do better, and where Last App is not the right pick. Everything we say about other apps comes from their own App Store listings.</p>
      <div class="answer"><h2>The short answer</h2><p>Keep one survival app that works fully offline, such as Last App, for first aid, disaster plans, prep lists and maps. Add the free FEMA app for alerts while the network is up. Back both up with a printed first aid guide, a paper map and a weather radio.</p></div>
      <div class="block"><h2>Our picks</h2><ol class="steps picks">${PICKS.map(([what, name, why, u]) => `<li><span class="pick-what">${esc(what)}</span><br>${u ? `<a href="${u}"${u.includes('id' + APP_ID) ? ' data-cta="best"' : u.includes('apps.apple.com') ? ' rel="noopener nofollow"' : ' rel="noopener"'}>${esc(name)}</a>` : esc(name)}<br><span style="font-weight:500">${esc(why)}</span></li>`).join('')}</ol></div>
      <div class="block"><h2>Survival apps compared</h2><p class="lead">What each one does when the power and the phones are down.<span class="swipe-hint"> Swipe the table sideways to see them all.</span></p>
        <div class="compare-wrap"${TABLE_A11Y}><table class="compare"><thead><tr><th scope="col"><span class="sr">Feature</span></th>${COLS.map((c, i) => `<th scope="col"${i === 0 ? ' class="ours"' : ''}>${esc(c)}</th>`).join('')}</tr></thead>
        <tbody>${TABLE.map(([k, ...v]) => `<tr><th scope="row">${esc(k)}</th>${v.map((x, i) => `<td${i === 0 ? ' class="ours"' : ''}>${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
        <p class="lead" style="margin-top:12px">Checked against each app’s App Store listing in ${UPDATED}. Apps change, so check the listing before you rely on one.</p></div>
      <div class="block"><h2>Other survival apps people compare</h2><p class="lead">Fair notes on the apps that come up most, from each app’s own App Store listing. Each is good at something different.</p>${otherCards()}</div>
      <div class="block"><h2>Last App: pros and cons</h2><div class="pc"><div><h3>Pros</h3><ul class="plain"><li>Everything works in Airplane Mode, maps included</li><li>Short steps with a picture for each, read out loud</li><li>Every medical guide lists its sources</li><li>Prep lists sized for your household</li><li>No account and no ads</li></ul></div><div><h3>Cons</h3><ul class="dont"><li>iPhone only, no Android yet</li><li>No live weather or emergency alerts</li><li>The full library and more than one saved map need the Unlimited Plan</li><li>Not a replacement for a first aid class or a doctor</li></ul></div></div></div>
      <div class="block"><h2>8 things to check in any survival app</h2><ol class="steps">${CHECKS.map(([q, why, us]) => `<li>${esc(q)}<br><span style="font-weight:500">${esc(why)}</span><br><span class="us"><b>Last App:</b> ${esc(us)}</span></li>`).join('')}</ol></div>
      <div class="block"><h2>Test any survival app in 2 minutes</h2><p class="lead">Do this today, while you still have signal to swap apps if one fails.</p><ol class="steps">${TEST.map((t) => `<li>${esc(t)}</li>`).join('')}</ol></div>
      <div class="block"><h2>Other kinds of apps preppers ask about</h2><ul class="plain"><li><b>AI chat apps.</b> Handy for planning, but most need the internet, and an AI can sound sure and still be wrong. For first aid, use steps that show their sources.</li><li><b>PDF and e-book libraries.</b> They work offline, but long manuals are hard to search when you are scared, and they have no maps.</li><li><b>Walkie-talkie and mesh chat apps.</b> Some let nearby phones message each other with no towers. They are for talking, not for knowing what to do, so pair one with a guide.</li><li><b>Map apps with offline downloads.</b> Good for navigation, but they will not tell you what to do once you get there.</li></ul></div>
      <div class="block"><h2>Where Last App is not the right pick</h2><ul class="plain"><li>You use Android. Last App is for iPhone only.</li><li>You want live alerts. Last App is built for when there is no signal, so it does not send weather or emergency alerts. Get the FEMA app for that.</li><li>You only want first aid. The free Red Cross First Aid app covers that well.</li></ul></div>
      ${lockBox(['Works in Airplane Mode: guides, pictures, search and maps', `${CARDS.length} built-in guides, and up to ${LIB} with the Unlimited Plan`, 'Offline maps with walking directions, a compass and an arrow to the closest hospital', 'Prep lists sized for your household'], 'best')}
      ${faqBlock({ faq: chooseFaq })}
      <div class="block"><h2>Start with these guides</h2><div class="rows">${['bleeding', 'cpr', 'water', 'power'].filter((id) => byId[id]).map((id) => cardRow(byId[id])).join('')}${row('calendar-month', 'green', 'First-year survival plan', 'What to do in the first hour, day, week and year', YEAR_URL)}</div></div>
      ${relatedBlock(BEST_URL)}
      ${sourcesBlock([...bestSrc, ...otherSrc], 'What we checked for this page:')}
    </article><div class="side">${appCard('Try it in Airplane Mode. Last App keeps working with no signal at all.')}</div></div></div>`,
    lds: [
      faqLd({ faq: chooseFaq }),
      { '@context': 'https://schema.org', '@type': 'Article', headline: `Survival apps that work offline, compared (${YEAR})`, description: bestDesc, dateModified: TODAY, mainEntityOfPage: `${SITE}${BEST_URL}`, author: { '@type': 'Organization', name: 'Last App', url: SITE }, publisher: { '@type': 'Organization', name: 'Last App', description: WHAT, url: SITE }, citation: bestSrc.map((x) => ({ '@type': 'CreativeWork', name: `${x.by}: ${x.title}`, url: x.url })) },
    ],
  });
  // ---- Offline AI survival apps ----
  {
    const url = '/offline-ai-survival-app/';
    const faq = [
      ['Can an AI survival app work without internet?', 'Some can. A few apps now run a small AI model on the phone itself, so they answer with no signal. Most AI chat apps still need the internet. Test any of them in Airplane Mode before you rely on it.'],
      ['Is AI safe to use for first aid?', 'Use it with care. An AI can sound sure and still be wrong. For bleeding, CPR, choking and other first aid, follow steps that show their sources, such as the American Red Cross or the CDC.'],
      ['Does Last App use AI?', 'Last App’s Ask feature lets you type a question in your own words. It answers from Last App’s own guides, on your phone, with no internet. It does not make up new advice.'],
      ['What is the best offline AI survival app?', 'It depends on what you want. If you like chatting with an AI, apps such as Prepper AI run one on your phone. If you want answers that only come from checked, sourced guides, Last App’s Ask feature is built for that. Many people keep both.'],
    ];
    const desc = 'Offline AI survival apps, explained: which ones answer with no signal, where AI goes wrong in an emergency, and how to test one before you rely on it.';
    page({
      url, title: `Offline AI Survival Apps (${YEAR}): What Works With No Signal | Last App`, priority: 0.8, desc,
      trail: [['Home', '/'], ['Best survival apps', BEST_URL], ['Offline AI survival apps', url]],
      body: `<div class="wrap"><div class="head"><h1>Offline AI survival apps: what works with no signal</h1><p class="when">AI survival apps are the hot new thing in prepping. Here is what they can really do when the network is down, where they go wrong, and how to pick one.</p>${byline(otherSrc.slice(0, 2))}</div>
      <div class="cols"><article>
        <p class="intro">We make Last App, which has its own offline question feature, so we are not neutral. We have tried to be fair about what AI is good at and where it is risky.</p>
        <div class="answer"><h2>The short answer</h2><p>Most AI chat apps need the internet, so they go quiet when the towers do. A few run a small AI on the phone itself and keep working. They are handy for questions, but an AI can be wrong, so for first aid use steps that show their sources.</p></div>
        <div class="block"><h2>Two kinds of “AI survival app”</h2><ul class="plain"><li><b>Cloud AI.</b> Sends your question to a server and sends back the answer. Smart, but useless with no signal. Most chat apps work this way.</li><li><b>On-device AI.</b> A smaller AI lives on your phone. It works in Airplane Mode, but it is less capable and uses more battery.</li></ul></div>
        <div class="block"><h2>Where AI helps, and where it hurts</h2><div class="pc"><div><h3>Good at</h3><ul class="plain"><li>Answering questions in your own words</li><li>Planning: meals, supplies, rotas</li><li>Explaining a term or an idea</li></ul></div><div><h3>Risky for</h3><ul class="dont"><li>First aid, where a wrong step can hurt</li><li>Which plants or mushrooms are safe to eat</li><li>Exact numbers, such as doses or water treatment amounts</li></ul></div></div></div>
        <div class="block"><h2>Offline AI apps people compare</h2><p class="lead">From each app’s own App Store listing.</p>${otherCards(['Prepper AI', 'HAVEN'])}</div>
        <div class="block"><h2>How Last App handles questions</h2><p class="lead">Last App’s Ask feature is built for the moment you have no signal.</p><ul class="plain"><li>Type what you need in your own words</li><li>It answers from Last App’s own guides, on your phone</li><li>Medical guides list their sources, so you can see where advice comes from</li><li>Nothing you type leaves your phone</li></ul></div>
        <div class="block"><h2>Test an AI survival app in 2 minutes</h2><ol class="steps"><li>Turn on Airplane Mode and turn off Wi-Fi.</li><li>Ask: “How do I stop bad bleeding?” Does it answer at all?</li><li>Check the answer against the <a href="${cardUrl(byId.bleeding)}">bleeding guide</a>. Does it say to press hard and keep pressing?</li><li>Ask something it can’t know, like today’s weather. Does it admit it can’t, or make something up?</li></ol></div>
        ${faqBlock({ faq })}
        ${relatedBlock(url)}
        ${sourcesBlock(otherSrc.slice(0, 2), 'What we checked for this page:')}
      </article><div class="side">${appCard('Ask Last App a question with no signal. It answers from its own sourced guides.')}</div></div></div>`,
      lds: [faqLd({ faq }), articleLdB('Offline AI survival apps: what works with no signal', desc, url, otherSrc.slice(0, 2))],
    });
  }
  // ---- Offline survival manual ----
  // Facts about the Army manual come from the manual itself (FM 3-05.70, May 2002). No claims about other apps here.
  {
    const url = '/offline-survival-manual/';
    const src = [
      { by: 'U.S. Army', title: 'FM 3-05.70 Survival (field manual, May 2002)', url: 'https://fas.org/publication/army_field_manual_on_survival/' },
      { by: 'Ready.gov (FEMA)', title: 'Build a kit', url: 'https://www.ready.gov/kit' },
    ];
    const faq = [
      ['What is an offline survival manual?', 'A survival manual saved on your phone, or printed, so you can read it with no internet. A good one covers first aid, water, fire, shelter, food and what to do in a disaster, and opens with no signal at all.'],
      ['Is there a free offline survival manual for iPhone?', `Yes. Last App is free to download and ${CARDS.length} guides work offline from the moment you install it, first aid included. The Unlimited Plan saves up to ${LIB} how-to guides on the phone.`],
      ['Is the Army survival manual free?', 'Yes. The U.S. Army field manual on survival, FM 3-05.70, is a public government document that you can download and read for free. It was written for soldiers cut off in the wild, so it is long and says little about storms, blackouts or caring for a family at home.'],
      ['Is a PDF survival manual good enough?', 'It is much better than nothing. The catch is that a manual of several hundred pages is slow to search when you are scared, and a PDF has no maps. Keep one as a backup, and keep short step-by-step guides for the first minutes.'],
      ['Should I still keep a printed survival manual?', 'Yes. A phone can break or run flat. Keep a printed first aid guide and a paper map of your area with your supplies.'],
    ];
    const desc = 'An offline survival manual for iPhone: first aid, water, fire, shelter and disaster plans saved on your phone, so they open with no signal. Free to start.';
    page({
      url, title: 'Offline Survival Manual for iPhone | Last App', priority: 0.8, desc,
      trail: [['Home', '/'], ['Best survival apps', BEST_URL], ['Offline survival manual', url]],
      body: `<div class="wrap"><div class="head"><h1>Offline survival manual for iPhone</h1><p class="when">A survival manual only helps if it opens when the internet is gone. Here is what a good one has, how the usual options compare, and how to set one up today.</p>${byline(src)}</div>
      <div class="cols"><article>
        <p class="intro">We make Last App, so we are not neutral. We have tried to be fair about the free options too, and you should keep more than one.</p>
        <div class="answer"><h2>The short answer</h2><p>An offline survival manual is a set of survival guides saved on your phone, so it opens with no internet and no cell service. Last App is one for iPhone: first aid, water, fire, shelter and ${d.HAZARDS.length} disaster plans as short steps with pictures. Keep a printed first aid guide too.</p></div>
        <div class="block"><h2>What a good survival manual covers</h2><p class="lead">Tap any of these to read the guides free on this site.</p><div class="rows">${TOPICS.map((t) => row(t.icon, t.hue, t.title, t.blurb, `/guides/${t.id}/`)).join('')}${row('weather-hurricane', 'green', 'Disaster plans', 'What to do before, during and after', '/disasters/')}${row('clipboard-list-outline', 'green', 'Prep checklists', 'From 3 days to a full year', '/prep/')}</div></div>
        <div class="block"><h2>Four kinds of survival manual</h2><ul class="plain"><li><b>A printed book.</b> Needs no battery and never crashes. It is heavy, you can’t search it, and it is not much use if it is at home and you are not.</li><li><b>The Army survival manual.</b> FM 3-05.70 is free and thorough. It was written for soldiers alone in the wild, so it runs to hundreds of pages and has little on storms, blackouts or family first aid at home.</li><li><b>A PDF or e-book on your phone.</b> Works offline once it is saved. Long pages are hard to search in a hurry, and there are no maps.</li><li><b>A survival guide app.</b> Short steps, pictures, search and maps in one place. Many need the internet, so test yours in Airplane Mode first.</li></ul></div>
        <div class="block"><h2>How Last App works as a manual</h2><ul class="plain"><li>${CARDS.length} guides work offline as soon as you install it, and up to ${LIB} with the Unlimited Plan</li><li>Each guide is a few short steps, with a picture for each step</li><li>Search by what is wrong, in your own words</li><li>Every medical guide lists its sources</li><li>Offline maps of your area, with hospitals and shelters marked, a compass, and an arrow to the closest hospital</li><li>No account and no ads</li></ul></div>
        <div class="block"><h2>Where it is not the right pick</h2><ul class="plain"><li>You use Android. Last App is for iPhone only.</li><li>You want one long book to read cover to cover. The Army manual or a printed handbook suits that better.</li><li>You want live weather alerts. Last App is built for when there is no signal.</li></ul></div>
        <div class="block"><h2>Set up your offline manual today</h2><ol class="steps"><li>Install it while you still have signal, and let the guides finish saving.</li><li>Save a map of your home area.</li><li>Turn on Airplane Mode and turn off Wi-Fi.</li><li>Open a first aid guide, such as <a href="${cardUrl(byId.bleeding)}">how to stop bad bleeding</a>. Do the steps and the pictures load?</li><li>Search for something. Does search work with no signal?</li><li>Put a printed first aid guide and a paper map with your supplies as a backup.</li></ol></div>
        ${lockBox(['Works in Airplane Mode: guides, pictures, search and maps', `${CARDS.length} built-in guides, and up to ${LIB} with the Unlimited Plan`, 'Offline maps with walking directions, a compass and an arrow to the closest hospital', 'Prep lists sized for your household'], 'manual')}
        ${faqBlock({ faq })}
        <div class="block"><h2>Start with these guides</h2><div class="rows">${['bleeding', 'cpr', 'water', 'fire', 'shelter'].filter((id) => byId[id]).map((id) => cardRow(byId[id])).join('')}${row('calendar-month', 'green', 'First-year survival plan', 'What to do in the first hour, day, week and year', YEAR_URL)}</div></div>
        ${relatedBlock(url)}
        ${sourcesBlock(src, 'What we checked for this page:')}
      </article><div class="side">${appCard('Try it in Airplane Mode. Last App keeps working with no signal at all.')}</div></div></div>`,
      lds: [faqLd({ faq }), articleLdB('Offline survival manual for iPhone', desc, url, src)],
    });
  }
  // ---- Offline maps ----
  {
    const url = '/best-offline-map-app-for-emergencies/';
    const faq = [
      ['Do offline maps work with no cell service?', 'Yes, if you download the area first. Your phone’s GPS works without signal, so a saved map can still show where you are.'],
      ['Does Google Maps or Apple Maps work offline?', 'Both let you save some areas ahead of time, but they lean on the internet for a lot. Test your saved area in Airplane Mode before a storm, not during it.'],
      ['Does a phone compass work without signal?', 'Yes. iPhones have a magnetic sensor inside, so the compass works with no cell service and no Wi-Fi. Hold the phone flat and stay away from cars, metal and magnets. Last App has a compass built in, next to your guides and saved maps.'],
      ['Can my phone point me to the nearest hospital with no signal?', 'Yes, with an app that keeps the places on your phone. In Last App, tap “Follow the arrow to help”. Your phone finds you by GPS, then a big arrow points to the closest hospital and shows how far it is, anywhere in the US. The arrow points in a straight line, so go around water, fences and busy roads. For a street route, use the walking directions on your saved map.'],
      ['How big an area should I save?', 'Start with your town and the routes to the nearest hospital and shelter. Smaller areas download faster and take less space. Add more if you plan to leave the area.'],
      ['Is a paper map still worth having?', 'Yes. A paper map of your area never runs flat. Mark your meeting place and the way to the hospital on it.'],
    ];
    const src = [otherSrc[3], { by: 'Ready.gov (FEMA)', title: 'Make a plan', url: 'https://www.ready.gov/plan' }];
    const desc = 'The best offline map apps for emergencies: which work with no cell service, which mark hospitals and shelters, and how to set one up before a storm.';
    page({
      url, title: `Best Offline Map Apps for Emergencies (${YEAR}) | Last App`, priority: 0.8, desc,
      trail: [['Home', '/'], ['Best survival apps', BEST_URL], ['Offline map apps', url]],
      body: `<div class="wrap"><div class="head"><h1>The best offline map apps for emergencies</h1><p class="when">When the cell network is down, the only map you have is the one you saved earlier. Here is what to use and how to set it up today.</p>${byline(src)}</div>
      <div class="cols"><article>
        <p class="intro">We make Last App, which has offline maps, so we are not neutral. Below we say what each option is best at, ours included.</p>
        <div class="answer"><h2>The short answer</h2><p>Save a map of your area before you need it. Your phone’s GPS works with no signal, so a saved map still shows where you are. Pick an app that marks hospitals and shelters, and keep a paper map as a backup.</p></div>
        <div class="block"><h2>Our picks</h2><ol class="steps picks"><li><span class="pick-what">Best for getting to help</span><br><a href="${APP_HREF}" data-cta="maps">Last App</a><br><span style="font-weight:500">Save your town or neighborhood with hospitals, shelters, police and fire stations clearly marked, and get walking directions to the nearest one with no signal. Or follow a big arrow that points straight to the closest hospital, fire station, shelter or police station and turns as you turn. There is a compass too. The free version keeps one saved map.</span></li><li><span class="pick-what">Best for long-distance navigation</span><br><a href="${OTHERS[3].url}" rel="noopener nofollow">Organic Maps</a><br><span style="font-weight:500">Free, with offline search and directions for walking, hiking, cycling and driving.</span></li><li><span class="pick-what">Best backup</span><br>A paper map of your area<br><span style="font-weight:500">No battery needed. Mark your meeting place and the way to the hospital on it.</span></li></ol></div>
        <figure class="phone-pic"><img src="/img/shot-walk.webp" alt="Last App on an iPhone, showing walking directions to a hospital on a saved map" width="640" height="1018" loading="lazy"><figcaption>Walking directions in Last App, on a saved map. They work the same with no signal.</figcaption></figure>
        <div class="block"><h2>Set up your offline map today</h2><ol class="steps"><li>Save a map of your home area while you still have signal.</li><li>Find the nearest hospital, shelter and fire station on it.</li><li>Turn on Airplane Mode and check the map still opens and shows where you are.</li><li>Open a compass app, hold the phone flat and find north. Step away from cars and metal, which throw it off.</li><li>Pick a family meeting place and note it on the map.</li><li>Print or buy a paper map of the same area as a backup.</li></ol></div>
        <div class="block"><h2>Other apps with offline maps</h2><p class="lead">From each app’s own App Store listing.</p>${otherCards(['Organic Maps', 'HAVEN'])}</div>
        ${faqBlock({ faq })}
        <div class="block"><h2>Guides to read next</h2><div class="rows">${['lost', 'signal', 'power'].filter((id) => byId[id]).map((id) => cardRow(byId[id])).join('')}</div></div>
        ${relatedBlock(url)}
        ${sourcesBlock(src, 'What we checked for this page:')}
      </article><div class="side">${appCard('Save your town in Last App and walk to the nearest hospital or shelter with no signal.')}</div></div></div>`,
      lds: [faqLd({ faq }), articleLdB('The best offline map apps for emergencies', desc, url, src)],
    });
  }
  // ---- Apps to get before a hurricane or blackout ----
  {
    const url = '/apps-to-download-before-a-hurricane/';
    const hz = d.HAZARDS.find((h) => h.id === 'hurricane');
    const faq = [
      ['What apps should I download before a hurricane?', 'Get an alerts app such as the FEMA app, an offline survival guide such as Last App, a free first aid app, and an offline map of your area. Download them and save your maps while you still have signal.'],
      ['Will my apps work when the power goes out?', 'Your phone keeps working on battery, but many apps need the internet. Cell towers can go down too. Only apps that store their content on your phone, and maps you saved earlier, keep working.'],
      ['How do I make my phone battery last in an outage?', 'Turn on Low Power Mode, turn the screen down, close apps you are not using and use Airplane Mode when you don’t need the network. Charge a power bank before the storm.'],
    ];
    const desc = 'The apps to download before a hurricane or blackout, while you still have signal, and how to set up your phone so they keep working when the power and towers go down.';
    page({
      url, title: `Apps to Download Before a Hurricane or Blackout | Last App`, priority: 0.8, desc,
      trail: [['Home', '/'], ['Best survival apps', BEST_URL], ['Apps to get before a storm', url]],
      body: `<div class="wrap"><div class="head"><h1>Apps to download before a hurricane or blackout</h1><p class="when">Once the storm hits, it may be too late to download anything. Get these on your phone now, and set them up while you still have signal.</p>${byline(bestSrc)}</div>
      <div class="cols"><article>
        <p class="intro">We make Last App, so it is on this list, but so are free apps from FEMA and the American Red Cross that we think everyone should have.</p>
        <div class="answer"><h2>The short answer</h2><p>Download an alerts app (FEMA), an offline survival guide (Last App), a first aid app (American Red Cross First Aid) and an offline map of your area. Open each one once, save your maps, then test them in Airplane Mode.</p></div>
        <div class="block"><h2>The apps</h2><ol class="steps picks"><li><span class="pick-what">For warnings before it hits</span><br><a href="https://apps.apple.com/us/app/fema/id474807486" rel="noopener nofollow">FEMA app</a><br><span style="font-weight:500">Free weather and emergency alerts for up to five places. Needs a signal.</span></li><li><span class="pick-what">For when the signal is gone</span><br><a href="${APP_HREF}" data-cta="storm">Last App</a><br><span style="font-weight:500">First aid, disaster plans, prep lists, offline maps and a compass, all working in Airplane Mode.</span></li><li><span class="pick-what">For first aid</span><br><a href="https://apps.apple.com/us/app/first-aid-american-red-cross/id529160691" rel="noopener nofollow">First Aid: American Red Cross</a><br><span style="font-weight:500">Free, and its content is preloaded, so it works without reception.</span></li><li><span class="pick-what">For getting around</span><br>An offline map of your area<br><span style="font-weight:500">Save it before the storm. See the <a href="/best-offline-map-app-for-emergencies/">best offline map apps</a>.</span></li></ol></div>
        <div class="block"><h2>Set up your phone before the storm</h2><ul class="check have"><li>Download the apps above and open each one once</li><li>Save an offline map of your home area</li><li>Charge your phone and a power bank</li><li>Write important phone numbers on paper too</li><li>Test everything in Airplane Mode</li></ul></div>
        <div class="block"><h2>When the power goes out</h2><ul class="plain"><li>Turn on Low Power Mode and dim the screen.</li><li>Use Airplane Mode when you don’t need the network. Searching for a signal drains the battery.</li><li>Text instead of calling. Texts often get through when calls don’t.</li></ul></div>
        ${faqBlock({ faq })}
        <div class="block"><h2>Guides to read before the storm</h2><div class="rows">${hz ? row(hz.icon, hz.hue, hz.title, 'Before, during and after', hazUrl(hz)) : ''}${['power', 'food-cold', 'store-water', 'light'].filter((id) => byId[id]).map((id) => cardRow(byId[id])).join('')}</div></div>
        ${relatedBlock(url)}
        ${sourcesBlock(bestSrc, 'What we checked for this page:')}
      </article><div class="side">${appCard('Get Last App while you have signal. After that it works anywhere, even in Airplane Mode.')}</div></div></div>`,
      lds: [faqLd({ faq }), articleLdB('Apps to download before a hurricane or blackout', desc, url, bestSrc)],
    });
  }
  // ---- iPhone Duo ----
  // Only publish once the App Store version with the two-page Duo layout (1.0.7) is live.
  {
    const url = DUO_URL;
    const faq = [
      ['Does Last App work on iPhone Duo?', 'Yes. Last App is built for iPhone Duo. Open the phone and each screen lays out as two pages, like a book. Close it and Last App works like it does on any iPhone.'],
      ['Do I need a special version for iPhone Duo?', 'No. It is the same Last App from the App Store. Update to the latest version and the two-page layout turns on by itself when you open your Duo.'],
      ['Does it work offline on iPhone Duo?', `Yes. Everything works the same with no signal: the first aid guides, disaster plans, prep lists, saved maps and up to ${LIB} how-to guides once you save them.`],
      ['Why is a foldable good for a survival app?', 'The big open screen shows the steps and the details side by side, so you can follow one page while you read the other. Closed, it fits in a pocket and works one-handed.'],
      ['Is Last App on other phones?', 'Last App works on every recent iPhone. There is no Android version yet.'],
    ];
    const desc = 'Last App is built for iPhone Duo: open your phone and every guide opens like a book, steps on one page, details on the other. Works with no signal.';
    // Screens captured from the app's open (two-page) layout at the Duo's size, 951 x 669 points.
    const duoShot = (f, alt, eager) => `<div class="duo"><div class="duo-screen"><img src="/img/duo/${f}.webp?v=${ver(`duo/${f}.webp`)}" alt="${esc(alt)}" width="1902" height="1338"${eager ? ' fetchpriority="high"' : ' loading="lazy"'}></div></div>`;
    const tour = [
      ['emergency', 'Emergency help, on one spread', 'Open the Emergency tab and the first aid cards sit on the left page, the power-out fixes on the right. Everything you might need in a bad moment, without scrolling.', 'bleeding'],
      ['someone-hurt', 'Answer a question, get the right steps', 'Someone’s hurt? Quick yes-or-no questions on the left page take you to the right first aid. Where the advice comes from sits on the right.', 'cpr'],
      ['show-me', 'Show me how, big and read aloud', 'Each step gets a big picture on one page and plain words on the other, read out loud, so you can keep your eyes and hands on the person.', 'choking'],
      ['hurricane', 'Disaster plans you can follow', 'What to do on a calm day, while it is happening and afterwards on the left. What not to do, and the sources, on the right.', null],
      ['prep-lists', 'Prep lists for 3 days to 1 year', 'Your goal and the short lists on the left page, the bigger 3-month and 1-year lists on the right. Tick things off as you get them.', 'store-water'],
    ];
    page({
      url, title: 'Survival App for iPhone Duo: Opens Like a Book', priority: 0.8, desc,
      trail: [['Home', '/'], ['Best survival apps', BEST_URL], ['iPhone Duo', url]],
      body: `<div class="wrap"><div class="head"><h1>A survival app made for iPhone Duo</h1><p class="when">Open your iPhone Duo and Last App opens like a book: two pages side by side, with the steps on one and the details on the other. Close it and it is the same pocket guide as always.</p>${byline([])}</div>
      ${duoShot('first-aid', 'Last App open on iPhone Duo: the CPR guide as two pages, steps on the left and what to do next on the right', true)}
      <div class="cols"><article>
        <div class="answer"><h2>The short answer</h2><p>Yes, Last App works on iPhone Duo, and it was redesigned for it. On the big inner screen every screen splits into two pages that sit either side of the fold, so nothing important lands on the crease. It all works offline, with no signal.</p></div>
        <div class="block"><h2>A tour of Last App on iPhone Duo</h2><p class="lead">Every screen below is the app open on the Duo’s inner screen.</p>${tour.map(([f, h, t, id]) => `<div class="duo-step"><h3>${esc(h)}</h3><p>${esc(t)}${id && byId[id] ? ` <a href="${cardUrl(byId[id])}">Read the ${esc(lc(byId[id].title))} guide</a>.` : ''}</p>${duoShot(f, `Last App open on iPhone Duo: ${h}`)}</div>`).join('')}<div class="duo-step"><h3>Long guides read like a book</h3><p>Longer guides spread across both pages, so you see more of the steps at once.</p></div></div>
        <div class="block"><h2>When it is closed</h2><ul class="plain"><li>The outer screen works like any iPhone, one page at a time.</li><li>Open it whenever you want the bigger, two-page view.</li></ul></div>
        <div class="block"><h2>The same Last App, offline</h2><ul class="check have"><li>First aid steps with pictures and their sources</li><li>Plans for hurricanes, tornadoes, earthquakes, wildfires, floods, winter storms and heat</li><li>Prep lists for 3 days to 1 year</li><li>Offline maps with walking directions, a compass, and an arrow to the closest hospital</li><li>${CARDS.length} built-in guides, and up to ${LIB} how-to guides you can save</li></ul></div>
        ${faqBlock({ faq })}
        <div class="block"><h2>Start with these guides</h2><div class="rows">${['cpr', 'bleeding', 'water', 'power'].map((id) => byId[id]).filter(Boolean).map(cardRow).join('')}</div></div>
        ${relatedBlock(url)}
      </article><div class="side">${appCard('Open your iPhone Duo and Last App opens like a book. No signal needed.')}</div></div></div>`,
      lds: [faqLd({ faq }), articleLdB('A survival app made for iPhone Duo', desc, url, [])],
    });
  }
}

// ---------- grid down, cyberattack, no internet ----------
// Pages for the searches people make when the power grid, the internet, the phones or the banks are in the news.
// The writing lives in src/grid-down.mjs. Each page leans on the app's own guides and links to the others.
const gridUrl = (g) => `${GRID_HUB}${g.slug}/`;
const gridRow = (g) => row(g.icon, 'green', g.name, g.sub, gridUrl(g));
const gridRows = (except) => GRID_PAGES.filter((g) => g.slug !== except).map(gridRow).join('');
{
  const HUB_H1 = 'Grid down, cyberattack and no internet: what to do';
  const link = (html) => html.replace(/\{([a-z0-9-]+)\}/g, (all, id) => { if (id === 'app') return APP_HREF; if (!byId[id]) throw new Error(`grid-down.mjs links to a guide that does not exist: ${id}`); return cardUrl(byId[id]); });
  const lis = (items, raw) => items.map((t) => `<li>${raw ? link(t) : esc(t)}</li>`).join('');
  const tableOf = (b) => `<div class="amounts-wrap soft"><table class="amounts soft words"><thead><tr>${b.head.map((t) => `<th scope="col">${esc(t)}</th>`).join('')}</tr></thead><tbody>${b.rows.map(([t, ...cells]) => `<tr><th scope="row">${esc(t)}</th>${cells.map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  const listOf = (kind, items) => (kind === 'steps' ? `<ol class="steps gd">${lis(items, true)}</ol>` : kind === 'check' ? `<ul class="check have">${lis(items)}</ul>` : `<ul class="${kind} gd">${lis(items, true)}</ul>`);
  const blockOf = (b) => `<div class="block"><h2>${esc(b.h)}</h2>${b.lead ? `<p class="lead">${esc(b.lead)}</p>` : ''}${b.kind === 'pc' ? `<div class="pc">${b.cols.map(([h, kind, items]) => `<div><h3>${esc(h)}</h3>${listOf(kind, items)}</div>`).join('')}</div>` : b.kind === 'table' ? tableOf(b) : listOf(b.kind, b.items)}</div>`;
  for (const g of GRID_PAGES) {
    const url = gridUrl(g);
    const peeks = g.peeks.filter(([id]) => byId[id]);
    const cards = g.rows.filter((id) => byId[id]).map((id) => byId[id]);
    const lists = (g.lists || []).map((id) => LISTS.find((l) => l.id === id)).filter(Boolean);
    const fq = { faq: [...g.faq.slice(0, 2), g.appFaq, ...g.faq.slice(2)] };
    const src = mergeSrc(g.src.map((k) => GRID_SRC[k]), ...peeks.map(([id]) => d.sourcesFor(id))).slice(0, 10);
    page({
      url, title: `${g.title} | Last App`, priority: 0.9, desc: g.desc, nums: g.nums,
      trail: [['Home', '/'], ['Grid down', GRID_HUB], [g.name, url]],
      image: peeks.map(([id]) => stepPic(byId[id], 0)).find(Boolean)?.src,
      body: `<div class="wrap"><div class="head"><h1>${esc(g.h1)}</h1><p class="when">${esc(g.when)}</p>${byline(src)}</div>
      <div class="cols"><article>
        ${g.med ? MED_NOTE : ''}
        <p class="intro">${esc(g.intro)}</p>
        <div class="answer"><h2>The short answer</h2><p>${esc(g.answer)}</p></div>
        ${g.slug === 'checklist' ? printBlock('grid-down-checklist') : ''}
        ${g.blocks.slice(0, 2).map(blockOf).join('')}
        ${inlineApp('Keep this when the internet is gone', 'Last App saves its guides and your maps on your iPhone, so they open with no power, no Wi-Fi and no cell service.')}
        ${g.blocks.slice(2).map(blockOf).join('')}
        <div class="block"><h2>Guides to open next</h2><p class="lead">What each guide is for and how it starts. Open a guide for the steps and pictures.</p><div class="peeks">${peeks.map(([id, why]) => peek(byId[id], 0, why)).join('')}</div><div class="rows" style="margin-top:18px">${cards.map(cardRow).join('')}${lists.map((l) => row(l.icon, l.hue, LIST[l.id].h1, l.blurb, listUrl(l))).join('')}</div></div>
        ${lockBox(g.lock, 'grid')}
        ${faqBlock(fq)}
        <div class="block"><h2>More on grid down and cyberattacks</h2><div class="rows">${gridRows(g.slug)}${row('cellphone', 'green', 'Best offline survival apps for preppers', 'Which ones still work with no signal', '/best-offline-survival-app/')}${row('fridge', 'green', 'Power outage food checker', 'Is the food in your fridge still safe?', '/tools/power-outage-food-safety/')}</div></div>
        ${sourcesBlock(src, 'The facts on this page come from published guidance:')}
      </article><div class="side">${appCard(g.side)}${compareLink}</div></div></div>`,
      lds: [faqLd(fq), articleLd(g.h1, g.desc, url, src)],
    });
  }
  const hubDesc = 'What to do if the power grid goes down, a cyberattack hits, or the internet, phones or banks stop working. Plain steps for families, with sources.';
  const hubFaq = { faq: [
    ['What should I do if the power grid goes down?', GRID_PAGES[0].answer],
    ['How do I prepare for a cyberattack?', GRID_PAGES[1].answer],
    ['What do I do if the internet and phones stop working?', 'Get news from a car or battery radio, text instead of calling, pay with cash and use the maps and guides already saved on your phone. Then fall back on your family plan: a meeting place and set check-in times.'],
  ] };
  const start = ['power', 'store-water', 'food-cold', 'radio-listen', 'phone', 'walkie', 'generator', 'car-charge'].filter((id) => byId[id]).map((id) => byId[id]);
  page({
    url: GRID_HUB, title: 'Grid Down, Cyberattack, No Internet: What to Do | Last App', priority: 0.9, desc: hubDesc,
    trail: [['Home', '/'], ['Grid down', GRID_HUB]],
    body: `<div class="wrap"><div class="hub-head">${icon('power-off', 'green')}<h1 style="margin-top:16px">${HUB_H1}</h1><p>The power grid, the internet, phone networks and banks are all in the news. If one of them stops, here is what to do, in plain steps that work with what you already have at home.</p></div>
      <div class="hub-body">
      ${byline(GRID_SOURCES.slice(0, 4))}
      <p class="intro">You do not need to know who caused an outage to get through it. A storm, a breakdown and a cyberattack all look the same from your kitchen: something you rely on has stopped. These pages cover each one, and they all start the same way. Stay calm, save water and battery, and get real news from a radio.</p>
      </div>
      <div class="group"><h2>Pick what is happening</h2><div class="rows">${gridRows()}</div></div>
      ${inlineApp('All of this works offline in Last App', 'Download once while you have signal. After that the guides, pictures and maps work anywhere.')}
      <div class="group"><h2>The guides behind these pages</h2><div class="rows">${start.map(cardRow).join('')}</div><a class="more-link" style="margin-top:14px" href="/guides/power-outage/">All power outage guides</a></div>
      <div class="hub-body">
      ${faqBlock(hubFaq)}
      <div class="block"><h2>Get ready before it happens</h2><div class="rows">${LISTS.slice(0, 2).map((l) => row(l.icon, l.hue, LIST[l.id].h1, l.blurb, listUrl(l))).join('')}${TOOLS.map((t) => row(t.icon, t.hue, t.title, t.blurb, t.url)).join('')}${row('cellphone', 'green', 'Best offline survival apps for preppers', 'Which ones still work with no signal', '/best-offline-survival-app/')}</div></div>
      ${sourcesBlock(GRID_SOURCES, 'The facts on these pages come from published guidance:')}
      </div>
      <div style="height:60px"></div></div>`,
    lds: [{ '@context': 'https://schema.org', '@type': 'ItemList', name: HUB_H1, itemListElement: GRID_PAGES.map((g, i) => ({ '@type': 'ListItem', position: i + 1, name: g.h1, url: SITE + gridUrl(g) })) }, articleLd(HUB_H1, hubDesc, GRID_HUB, GRID_SOURCES), faqLd(hubFaq)],
  });
}

// ---------- sources and how we write ----------
{
  const groups = new Map();
  const add = (x) => { const g = groups.get(x.by) || []; if (!g.some((y) => y.title === x.title)) g.push(x); groups.set(x.by, g); };
  d.allCardSources().forEach((g) => g.items.forEach(add));
  Object.values(HAZARD_SOURCES).flat().forEach(add);
  Object.values(EXTRAS).flatMap((x) => x.src || []).forEach(add);
  GRID_SOURCES.forEach(add);
  const all = [...groups.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  page({
    url: '/sources/', title: 'Sources for every Last App guide | Last App', priority: 0.5,
    desc: 'The published guidance behind Last App’s survival, first aid and disaster guides: CDC, FEMA, the Red Cross, the National Weather Service and more.',
    trail: [['Home', '/'], ['Sources', '/sources/']],
    body: `<div class="wrap"><div class="hub-head"><h1>Sources</h1><p>Our guides are written in plain words, but the facts in them come from published guidance. These are the organizations and pages we lean on. Each guide also lists its own sources at the bottom.</p></div>
      <div class="prose">${all.map(([by, items]) => `<h2>${esc(by)}</h2><ul class="sources">${items.map((x) => `<li><a href="${esc(x.url)}" rel="noopener">${esc(x.title)}</a></li>`).join('')}</ul>`).join('')}
      <p class="note" style="margin-top:34px">Last App gives general information only. It is not medical advice and does not replace a doctor, emergency services or training.</p>
      <p style="margin-top:18px"><a class="more-link" href="/how-we-write/">How we write these guides</a></p></div>
      <div style="height:60px"></div></div>`,
  });
  page({
    url: '/how-we-write/', title: 'How we write Last App guides | Last App', priority: 0.5,
    desc: 'How Last App guides are made: plain words, short steps, pictures made for each step, facts from published guidance, and written for when help can’t come.',
    trail: [['Home', '/'], ['How we write these', '/how-we-write/']],
    body: `<div class="wrap"><div class="hub-head"><h1>How we write these guides</h1><p>Last App is for the worst day, when the power is out, the phone has no signal and you have to handle it yourself. Every guide is written with that day in mind.</p></div>
      <div class="prose">
      <h2>Plain words, short steps</h2><p>You should be able to follow a guide while scared, tired and holding a flashlight. So each step is one short action, in everyday words, in the order you do it. Anyone in the family should be able to read it.</p>
      <h2>Facts from published guidance</h2><p>We do not invent advice. The steps follow published guidance from groups like the CDC, FEMA’s Ready.gov, the American Red Cross, the National Weather Service, the USDA and US Army field manuals. Each guide lists its sources, and the <a href="/sources/">Sources page</a> lists all of them.</p>
      <h2>Written for when help can’t come</h2><p>Most safety advice ends with “call 911”. Ours has to keep going, because the phones may be down. If you can reach emergency services or a doctor, always do that first. The guides are for when you can’t.</p>
      <h2>Pictures made for each step</h2><p>The pictures are made for their steps, in one calm style, so you can follow along even if reading is hard in the moment. In the app, the steps can also be read out loud.</p>
      <h2>What these guides are not</h2><p>They are general information, not medical advice. They do not replace a doctor, emergency services or hands-on training such as a first aid and CPR class. No guide can promise an outcome.</p>
      <h2>Keeping them up to date</h2><p>The website is built from the same guides that ship in the app, so the two always match. Each page shows the month it was last updated. This site was last updated in ${monthOf(BUILD_DAY)}.</p>
      <h2>Spot a mistake?</h2><p>Please tell us. You can reach us through the <a href="/support/">Support page</a>, and we will put it right.</p>
      </div>
      ${inlineApp('Every guide, offline on your iPhone', 'Download Last App while you have signal. After that it works anywhere, even in Airplane Mode.')}
      <div style="height:60px"></div></div>`,
    lds: [{ '@context': 'https://schema.org', '@type': 'AboutPage', name: 'How we write Last App guides', url: `${SITE}/how-we-write/` }],
  });
}

// ---------- skill paths ----------
for (const p of d.SKILL_PATHS) {
  if (p.id === 'medicine') continue; // lives on /guides/first-aid/
  const url = skillUrl(p);
  const steps = p.steps.filter((s) => byId[s.card]);
  const x = PATH_EXTRAS[p.id];
  const med = p.id === 'medicine';
  const src = mergeSrc(x?.src || [], ...steps.map((s) => d.sourcesFor(s.card))).slice(0, 10);
  const desc = fits([`${p.goal} ${steps.length} free step-by-step guides, in the order to learn them.`, `${p.goal} ${steps.length} guides, in the order to learn them.`, p.goal]);
  page({
    url, title: fits([`${p.title} skill path: ${steps.length} guides in order`, `${p.title} skill path`], TITLE_MAX), priority: 0.7, desc,
    trail: [['Home', '/'], ['Skill paths', '/skills/'], [p.title, url]],
    image: steps.map((s) => stepPic(byId[s.card], 0)).find(Boolean)?.src,
    body: `<div class="wrap"><div class="head">${icon(p.icon, p.hue)}<h1>${esc(p.title)}: learn it in order</h1><p class="when">${esc(p.goal)}</p><div class="chips"><span class="chip">${steps.length} guides</span><span class="chip">${steps.reduce((n, s) => n + byId[s.card].steps.length, 0)} steps in all</span></div>${byline(src)}</div>
    <div class="cols"><article>
      ${med || steps.some((k) => MEDICAL.has(k.card)) ? MED_NOTE : ''}
      ${introBlock(x)}
      <div class="block" style="margin-top:26px"><h2>The path at a glance</h2><ol class="steps">${steps.map((s) => `<li><a href="${cardUrl(byId[s.card])}">${esc(h1Of(byId[s.card]))}</a><br><span style="font-weight:500">${esc(s.why)}</span></li>`).join('')}</ol></div>
      ${haveBlock(x).replace('The steps below still work with what is in most homes.', 'Start anyway. Most of these guides work with what is in most homes.')}
      ${inlineApp('Tick off each skill as you learn it', 'Last App tracks your skill paths and suggests one small thing to learn each day.')}
      <div class="block"><h2>What each guide teaches</h2><p class="lead">Why it is on the path, when you would use it and how it starts.</p><div class="peeks">${steps.map((s, i) => peek(byId[s.card], i + 1, s.why)).join('')}</div></div>
      ${faqBlock(x)}
      ${relBlock(med ? 'More first aid guides' : 'Also useful', PATH_MORE[p.id], med ? 'Not on the path, but worth knowing where they are: heat, cold, snake bites, seizures and more.' : '')}
      <div class="block"><h2>Other skill paths</h2><div class="rows">${d.SKILL_PATHS.filter((o) => o.id !== p.id).map((o) => row(o.icon, o.hue, o.title, o.goal, skillUrl(o))).join('')}</div></div>
      ${sourcesBlock(src, 'The guides on this path follow published guidance from:')}
    </article><div class="side">${appCard('Last App keeps every skill path and guide on your iPhone, with pictures for each step.')}</div></div></div>`,
    lds: [{ '@context': 'https://schema.org', '@type': 'ItemList', name: `${p.title} skill path`, description: p.goal, numberOfItems: steps.length, itemListElement: steps.map((s, i) => ({ '@type': 'ListItem', position: i + 1, name: h1Of(byId[s.card]), url: SITE + cardUrl(byId[s.card]) })) }, articleLd(`${p.title}: learn it in order`, desc, url, src), faqLd(x)],
  });
}
page({
  url: '/skills/', title: 'Survival Skills to Learn, in Order | Last App', priority: 0.7,
  desc: 'Survival skills for beginners in short paths: water, fire, food, shelter, first aid and more. Each one lists the guides to learn, in order.',
  trail: [['Home', '/'], ['Skill paths', '/skills/']],
  body: `<div class="wrap"><div class="hub-head"><h1>Survival skills: what to learn, in order</h1><p>New to this? Pick one path and learn its guides in order. If you already know what you need, go straight to <a href="/guides/">all ${CARDS.length} survival guides</a>.</p></div>
    <div class="rows" style="margin-top:30px">${d.SKILL_PATHS.map((p) => row(p.icon, p.hue, p.title, p.goal, skillUrl(p))).join('')}</div>
    ${d.SKILL_PATHS.map((p) => `<div class="group"><h2><a href="${skillUrl(p)}">${esc(p.title)}</a></h2><p>${esc(p.goal)} Learn these in order:</p><ol class="hub-list">${p.steps.filter((s) => byId[s.card]).map((s) => `<li><a href="${cardUrl(byId[s.card])}">${esc(h1Of(byId[s.card]))}</a><span>${esc(s.why)}</span></li>`).join('')}</ol></div>`).join('')}
    <div style="height:60px"></div></div>`,
});

// ---------- privacy and support, carried over from docs/ ----------
for (const [name, title] of [['privacy', 'Privacy Policy'], ['support', 'Support']]) {
  let html = fs.readFileSync(path.join(root, 'docs', `${name}.html`), 'utf8');
  html = html.slice(html.indexOf('</nav>') + 6, html.indexOf('</main>')).replace(/href="privacy\.html"/g, 'href="/privacy/"').replace(/href="support\.html"/g, 'href="/support/"').replace(/href="\.\/"/g, 'href="/"');
  if (name === 'privacy') html += '<h2>This website</h2><p>This website (trylastapp.com) uses Google Analytics to count visits and see which pages and links people use, such as taps on the App Store button, and that search, a calculator or a checklist was used. What you type or tick is never sent. Google may set cookies in your browser to do this. The one place we ask for your email is the message form on our <a href="/accessibility/">Accessibility page</a>. A company called Web3Forms passes that message to our inbox, and we use your email only to answer you. This does not change how the app works: what you read and save in the app stays on your phone. You can block this with your browser settings or Google’s Analytics opt-out add-on.</p><p>We also use the Meta Pixel on this website, to see whether our Facebook and Instagram ads work and to show ads to people who are likely to want the app. It tells Meta which pages you visit here and that you tapped an App Store button, along with your IP address and basic details about your browser. Meta may set cookies, and may connect the visit to your Facebook or Instagram account if you have one. We never send Meta anything you type or tick. The Meta Pixel is turned off for visitors in the European Union, Iceland, Liechtenstein, Norway, the United Kingdom and Switzerland. You can limit this in your Facebook or Instagram settings under Ad preferences, or block it in your browser. Meta handles what it receives under its own <a href="https://www.facebook.com/privacy/policy/">privacy policy</a>.</p>';
  // Trusted circle invites (server/api/plan.js, src/lib/circle-share.ts).
  if (name === 'privacy') html += '<h2 id="circle">Your trusted circle</h2><p>A trusted circle is optional. If you make one, you choose the people in it, and each of you can see where the other lives, and a meeting spot if you pick one. The app does not follow anyone around: nothing is shared unless you save it.</p><p>What you share with each person is locked on your phone (AES-256 encryption) before it is sent. Our server passes the locked copy to that person’s phone. The key is in the invite link you send them, or is worked out by your two phones, and it is never sent to our server on its own, so we cannot read your name or your home. Anyone who opens an invite link before your friend does could see your first name and home, so only send it to people you trust. Once your friend joins, the link stops working. Locked copies are deleted 90 days after they were last saved, or right away when you cancel an invite. Removing someone deletes what you shared with them from our server and from their phone the next time it is online.</p><p>If you tap the button that invites people for you, the app sends us your first name, and the first name, phone number and invite link of each person you picked, so we can text them through our texting provider. We use them only to send that one invite. We do not keep them: we store only a scrambled fingerprint of each number, so the same person is not texted again and so anyone who replies STOP stays opted out. If texting this way is not available, your own Messages app opens instead.</p>';
  page({ url: `/${name}/`, title: `${title} | Last App`, desc: name === 'privacy' ? 'How Last App handles your information. No account, no ads in the app, and what you read and save stays on your phone.' : 'Help with Last App: restoring purchases, upgrades, downloads and using it offline.', trail: [['Home', '/'], [title, `/${name}/`]], body: `<div class="wrap"><div class="prose">${html}</div></div>`, priority: 0.3 });
}

// ---------- terms: the same words people agree to in the app ----------
page({
  url: '/terms/', title: 'Terms of Use | Last App',
  desc: 'The terms for using Last App, in plain words: general information only, use at your own risk, and how purchases work.',
  trail: [['Home', '/'], ['Terms of Use', '/terms/']],
  body: `<div class="wrap"><div class="prose"><h1>Terms of Use</h1>
    <p>These are the terms you agree to when you first open Last App. They are written in plain words on purpose. By using the app or this website, you agree to them.</p>
    ${d.TERMS.map((t) => `<h2>${esc(t.title)}</h2><p>${esc(t.body)}</p>`).join('')}
    <h2>This website</h2><p>The guides on trylastapp.com come from the app. The same terms apply to them: general information only, used at your own risk.</p>
    <h2>Purchases and subscriptions</h2><p>Last App is free to download. Last App Unlimited is sold through Apple’s App Store, either as a yearly subscription or as a one-time Lifetime purchase. A yearly subscription renews each year until you cancel it in your iPhone’s Settings, under your name, then Subscriptions. Apple handles payments and refunds. Your use of the app is also covered by <a href="https://www.apple.com/legal/internet-services/itunes/dev/stdeula/">Apple’s standard licence agreement for apps</a>.</p>
    <h2>Your privacy</h2><p>See the <a href="/privacy/">Privacy Policy</a>.</p>
    <h2>Questions</h2><p>Visit the <a href="/support/">Support page</a>.</p>
    </div></div>`, priority: 0.3,
});

// ---------- accessibility: what we aim for, what is not right yet, and a way to reach us without the app ----------
// The message form uses the same Web3Forms inbox as Settings > Support in the app. The key can only send to that inbox.
const FORM_KEY = fs.readFileSync(path.join(root, 'src/lib/config.ts'), 'utf8').match(/SUPPORT_FORM_KEY = '([^']+)'/)[1];
page({
  url: '/accessibility/', title: 'Accessibility | Last App', priority: 0.3,
  desc: 'How we make trylastapp.com work for people with disabilities, what is not right yet, and how to tell us about a problem.',
  trail: [['Home', '/'], ['Accessibility', '/accessibility/']],
  body: `<div class="wrap"><div class="prose"><h1>Accessibility</h1>
    <p>Everyone should be able to use a survival guide. We want this website to work for people who are blind or have low vision, who are deaf or hard of hearing, who can’t use a mouse, and who find moving pictures hard to be around.</p>
    <h2>What we aim for</h2><p>We work toward the Web Content Accessibility Guidelines (WCAG) 2.2, level AA. That is the standard most people use to judge a website.</p>
    <ul><li>Every page can be used with a keyboard, and you can see where you are.</li><li>Pages have headings, labels and picture descriptions for screen readers.</li><li>Words stay readable when you zoom in or make text bigger.</li><li>The moving picture on the homepage has a pause button, and it stays still if your device is set to reduce motion.</li></ul>
    <h2>What may not work well yet</h2><ul><li>People with disabilities have not tested the site for us yet. Our checks so far are our own.</li><li>The printable checklists are PDFs. If one is hard to read, the same list is on its web page.</li><li>The App Store and the official sources we link to are run by others, so we can’t fix problems there.</li></ul>
    <h2>Tell us about a problem</h2><p>If something here is hard to use, or you need a guide in another form, send us a message. Tell us which page and what went wrong.</p>
    <form class="calc contact" action="https://api.web3forms.com/submit" method="POST">
      <input type="hidden" name="access_key" value="${FORM_KEY}"><input type="hidden" name="subject" value="Website accessibility message"><input type="hidden" name="from_name" value="trylastapp.com">
      <input type="checkbox" name="botcheck" class="hp" tabindex="-1" aria-hidden="true" autocomplete="off">
      <label class="fld"><span>Your email, so we can answer (required)</span><input type="email" name="email" autocomplete="email" required></label>
      <label class="fld"><span>What went wrong, and on which page? (required)</span><textarea name="message" rows="5" required></textarea></label>
      <button class="get" type="submit">Send message</button>
    </form>
    </div></div>`,
});

// ---------- homepage ----------
const WORDS = ['the grid to go down', 'a hurricane', 'a tornado', 'natural disasters', 'a fire', 'a blizzard', 'an earthquake', 'a flood', 'a heat wave', 'a week with no power', 'no cell service', 'whatever comes next'];
const FAQ = [
  ['What is Last App?', `Last App is an offline survival guide for iPhone. It keeps first aid steps, disaster plans, prep checklists, offline maps and up to ${LIB} how-to guides saved on your phone, so they work with no power, no Wi-Fi and no cell service.`],
  ['Does Last App work without internet or cell service?', 'Yes. The emergency guides, disaster plans and checklists are built in and work from the first launch. Once you save a guide pack and a map of your area, everything works in airplane mode.'],
  ['Is Last App free?', `Yes. Last App is free to download, and the free version covers the essentials: the first aid guides, every disaster plan, the prep lists and one offline map of your area saved on your phone. For most emergencies, that is what you need. The Last App Unlimited Plan is for anyone who wants to be ready for anything. It unlocks the full library of ${LIB} how-to guides and as many offline maps as you want.`],
  ['What emergencies does Last App cover?', `Hurricanes, tornadoes, earthquakes, wildfires, floods, winter storms and extreme heat, plus power outages, unsafe water, camping or being lost with no cell service, house fires, a car sinking in water, cyberattacks, phone and bank outages, nuclear fallout, pandemics, riots, storm cleanup, babies and pets, and first aid such as bleeding, CPR, choking, drowning, heart attack, stroke, asthma attacks, swallowed poison, burns and broken bones. There are ${CARDS.length} built-in step-by-step guides and prep plans for 3 days, 2 weeks, 3 months or 1 year.`],
  ['Does Last App replace a doctor or 911?', 'No. Last App gives general information, not medical advice. If you can reach emergency services, do that first. The guides are written for the times when help can’t come, and every medical guide lists its sources, such as the American Red Cross, the CDC and the World Health Organization.'],
  ['Do I need an account?', 'No. There is no account and there are no ads in the app. Your place, your household, what you read and your location stay on your phone. The one thing you can choose to share is your home, with people you pick for your trusted circle. It is locked on your phone first, so only they can see it.'],
  ['How do the offline maps work?', 'You pick your town or neighborhood and Last App saves a map of it to your phone, with hospitals, shelters, police and fire stations marked. It can then give walking directions with no signal. No time to read a map? Tap “Follow the arrow to help” and a big arrow points to the closest hospital and turns as you turn. In the US it works even without a saved map. There is a compass too.'],
  ['Which phones does Last App work on?', 'Last App is for iPhone, including iPhone Duo, where it opens like a book with two pages side by side. It is on the App Store in most countries. There is no Android version yet.'],
];
const feat = (shot, bg, flip, h, p, pts) => `<div class="feature reveal${flip ? ' flip' : ''}">
  <div class="shot ${bg}"><div class="phone"><img src="/img/shot-${shot}.webp" alt="Last App screenshot: ${esc(h)}" width="640" height="1018" loading="lazy"></div></div>
  <div><h3>${esc(h)}</h3><p>${esc(p)}</p><ul>${pts.map((x) => `<li>${TICK}${esc(x)}</li>`).join('')}</ul></div>
</div>`;

const popular = RANK.slice(0, 12).map((id) => byId[id]);
const homeDesc = `Last App is the offline survival guide for iPhone. First aid, disaster plans, prep lists, offline maps and ${LIB} how-to guides that work with no power and no signal.`;
const home = `${head({
  title: 'Last App: Offline Survival Guide for iPhone | No Signal Needed', desc: homeDesc, url: '/',
  extra: [
    { '@context': 'https://schema.org', '@type': 'SoftwareApplication', name: 'Last App: Prepper’s Survival', alternateName: 'Last App', operatingSystem: 'iOS', applicationCategory: 'ReferenceApplication', description: homeDesc, url: SITE + '/', downloadUrl: APP, installUrl: APP, image: SITE + '/img/icon-180.png', offers: [{ '@type': 'Offer', price: '0', priceCurrency: 'USD', name: 'Free: essential guides and one saved offline map' }] },
    { '@context': 'https://schema.org', '@type': 'WebSite', name: 'Last App', url: SITE + '/' },
    { '@context': 'https://schema.org', '@type': 'Organization', name: 'Last App', alternateName: ['Last App: Prepper’s Survival', 'Last App survival app'], description: WHAT, url: SITE + '/', logo: SITE + '/img/icon-180.png', sameAs: [APP] },
    { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: FAQ.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
  ].map(ld).join('\n'),
})}
<body>
<div class="stage hero photo" data-phase="night" data-cycle>
  ${photoHTML()}
  ${topbar()}
  <div class="hero-in" role="region" aria-label="Introduction"><div class="hero-text">
    <p class="big-ask"><span class="sr">Are you prepared for whatever comes next?</span><span class="ask" aria-hidden="true">Are you prepared for</span><span class="line" aria-hidden="true"><span class="swap" data-words='${esc(JSON.stringify(WORDS))}'>${WORDS[0]}</span>?</span></p>
    <div class="lede"><h1>Last App is an offline survival guide app for iPhone.</h1> <p>First aid, disaster plans and how-to guides that work with no power and no signal.</p></div>
    <div class="cta-row">${scanBadge('hero')}<span class="fine">Free to download.</span></div>
    <a class="duo-note" href="${DUO_URL}">Made for iPhone Duo: it opens like a book</a>
    <button class="scroll-cue" type="button" aria-label="Scroll down to read more"><span>Scroll</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5.3 9.3a1 1 0 0 1 1.4 0l5.3 5.3 5.3-5.3a1 1 0 1 1 1.4 1.4l-6 6a1 1 0 0 1-1.4 0l-6-6a1 1 0 0 1 0-1.4z"/></svg></button>
  </div></div>
  <button class="still-btn" type="button" hidden aria-label="Pause the moving picture and words"><svg viewBox="0 0 24 24" aria-hidden="true"><path class="is-on" d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"/><path class="is-off" d="M8 5.2v13.6L19 12z"/></svg></button>
</div>
<main${MAIN_A11Y}>
<div class="srcstrip"><div class="wrap"><span>Guides follow published guidance from</span><b>CDC</b><b>FEMA</b><b>American Red Cross</b><b>National Weather Service</b><a href="/sources/">See all sources</a></div></div>
<div class="trust"><div class="wrap"><ul><li>${TICK}Works in airplane mode</li><li>${TICK}No account, no ads</li><li>${TICK}Sources on every medical guide</li><li>${TICK}Free to download</li></ul></div></div>

<section class="aurora"><div class="wrap">
  <div class="center reveal"><h2 class="kick">Know what to do, even when help can’t come</h2><p class="sub">Storms knock out power and cell towers right when you need answers. Last App keeps everything on your phone, written so anyone in the family can follow it.</p></div>
  ${feat('help', 'sky-a', false, 'First aid, step by step', 'Big, plain steps for bleeding, CPR, choking, burns and more. Written for when you are on your own.', ['One action per step', 'Sources on every medical guide', 'Timers built into the steps'])}
  ${feat('show-compressions', 'night-a', true, 'Pictures that show you how', 'Tap “Show me” and the app plays each step as a big picture and reads it out loud, so your hands stay free.', ['Read aloud, hands free', 'Keeps the beat for CPR', 'Clear enough for kids to follow'])}
  ${feat('walk', 'dusk-a', false, 'Walk to safety. No signal needed.', 'Save a map of your town and get walking directions to the nearest hospital or shelter, even in airplane mode.', ['Hospitals, shelters, police and fire marked', 'Turn-by-turn walking directions', 'A big arrow to the closest hospital', 'A compass that needs no signal'])}
  ${feat('ask', '', true, 'Ask a question, get clear steps', 'Type what you need in your own words. Last App answers from its guides right on your phone, with no internet.', ['Answers, not a list of links', 'Nothing leaves your phone', `Search ${LIB} guides in a moment`])}
  ${feat('checklist', 'sky-a', false, 'Prep lists made for your home', 'Tell it how many people you have and where you live. It works out the water, food and supplies for 3 days, 2 weeks, 3 months or 1 year.', ['Amounts sized for your household', 'A plain reason for every item', 'Extra items for your local disasters'])}
</div></section>

<section class="numbers"><div class="wrap center">
  <h2 class="kick reveal">A whole library that fits in your pocket</h2>
  <div class="grid reveal"><div><b>${LIB}</b><span>how-to guides with the Unlimited Plan</span></div><div><b>${CARDS.length}</b><span>built-in guides with step pictures</span></div><div><b>0</b><span>bars of signal needed</span></div></div>
</div></section>

<section><div class="wrap">
  <div class="center reveal"><h2 class="kick">Ready for your local disasters</h2><p class="sub">Tell Last App where you live and it shows the plans that matter for your area. Start reading here.</p></div>
  <div class="tiles reveal">${d.HAZARDS.map((h) => `<a class="tile" href="${hazUrl(h)}">${icon(h.icon, h.hue)}${esc(h.title)}</a>`).join('')}${d.SITUATIONS.slice(1, 4).map((s) => `<a class="tile" href="${sitUrl(s)}">${icon(s.icon, s.hue)}${esc(s.title)}</a>`).join('')}</div>
</div></section>

<section class="aurora"><div class="wrap">
  <div class="center reveal"><h2 class="kick">Start reading now</h2><p class="sub">Start any guide here. The app has every step and every picture, offline, read out loud.</p></div>
  <div class="rows reveal">${popular.map(cardRow).join('')}</div>
  <div class="center"><a class="more-link" href="/guides/">See all ${CARDS.length} guides</a></div>
</div></section>


<section class="aurora" id="faq"><div class="wrap">
  <div class="center reveal"><h2 class="kick">Questions people ask</h2></div>
  <div class="faq">${FAQ.map(([q, a], i) => `<details name="faq"${i === 0 ? ' open' : ''}><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}</div>
  <div class="center"><a class="more-link" href="/best-offline-survival-app/">Comparing apps? See the best offline survival apps for preppers</a></div>
</div></section>

<section id="all-guides"><div class="wrap">
  <div class="center reveal"><h2 class="kick">Every guide, in one place</h2><p class="sub">Survival guides, help and tips to get you started.</p></div>
  ${(() => {
    const topic = (t) => { const all = CARDS.filter((c) => topicOf(c) === t.id); return `<div class="group"><h2><a href="/guides/${t.id}/" style="color:inherit;text-decoration:none">${esc(t.title)}</a></h2><div class="rows">${all.slice(0, 6).map((c) => row(c.icon, c.hue, c.title, '', cardUrl(c))).join('')}</div>${all.length > 6 ? `<a class="more-link" style="margin-top:14px" href="/guides/${t.id}/">See all ${all.length} ${lc(t.title)} guides</a>` : ''}</div>`; };
    const disasters = `<div class="group"><h2>Disasters and prep lists</h2><div class="rows">${d.HAZARDS.map((h) => row(h.icon, h.hue, h.title, '', hazUrl(h))).join('')}${LISTS.map((l) => row(l.icon, l.hue, LIST[l.id].h1, '', listUrl(l))).join('')}${PREP_PAGES.map((g) => row(g.icon, g.hue, g.name, '', prepUrl(g))).join('')}${row('calendar-month', 'green', 'First-year survival plan', '', YEAR_URL)}</div></div>`;
    const order = ['first-aid', 'power-outage', 'outdoor-survival', 'camping'];
    const first = order.map((id) => TOPICS.find((t) => t.id === id)).filter(Boolean);
    const rest = TOPICS.filter((t) => !order.includes(t.id));
    // Skill paths and "what's happening" pages get a direct homepage link too, so search engines reach them in one hop.
    const skills = `<div class="group"><h2><a href="/skills/" style="color:inherit;text-decoration:none">Skill paths</a></h2><div class="rows">${d.SKILL_PATHS.map((p) => row(p.icon, p.hue, p.title, '', skillUrl(p))).join('')}</div></div>`;
    const happening = `<div class="group"><h2><a href="/help/" style="color:inherit;text-decoration:none">What’s happening?</a></h2><div class="rows">${d.SITUATIONS.map((s) => row(s.icon, s.hue, s.title, '', sitUrl(s))).join('')}</div></div>`;
    const grid = `<div class="group"><h2><a href="${GRID_HUB}" style="color:inherit;text-decoration:none">Grid down and cyberattacks</a></h2><div class="rows">${GRID_PAGES.map((g) => row(g.icon, 'green', g.name, '', gridUrl(g))).join('')}</div></div>`;
    return first.map(topic).join('') + disasters + grid + skills + happening + rest.map(topic).join('');
  })()}
</div></section>
</main>
${closer('dusk')}
${footer()}
${stick(['Last App for iPhone', 'Free to download'])}
<script src="/site.js?v=${ver('site.js')}" defer></script>
</body></html>`;
write('index.html', home);
pages.unshift({ url: '/', title: 'Last App: Offline Survival Guide for iPhone', desc: homeDesc, priority: 1 });

for (const u of Object.keys(LEADS)) if (!pages.some((p) => p.url === u)) throw new Error(`leads.mjs names a page that does not exist: ${u}`);
for (const u of prepLinks) if (!pages.some((p) => p.url === u.split('#')[0])) throw new Error(`prep-pages.mjs links to a page that does not exist: ${u}`);

// ---------- site search ----------
// One small file the search window loads the first time it opens: [name, one line about it, address, extra words].
{
  const words = (...x) => [...new Set(x.flat().filter(Boolean).join(' ').toLowerCase().replace(/[’']/g, '').split(/[^a-z0-9]+/).filter((w) => w.length > 2))].join(' ');
  // The app's own "everyday word -> the words guides use" list. Read as text, because search.ts pulls in phone-only code.
  const SYNONYMS = Function('return ' + fs.readFileSync(path.join(root, 'src/lib/search.ts'), 'utf8').match(/export const SYNONYMS[^=]*= (\{[\s\S]*?\n\});/)[1])();
  const items = [
    ...CARDS.map((c) => [h1Of(c), c.when, cardUrl(c), words(c.title, topicOf(c), STEP_TITLES[c.id], c.danger)]),
    ...d.SITUATIONS.map((x) => [SIT[x.id].h1, x.blurb, sitUrl(x), words(x.title)]),
    ...d.HAZARDS.map((h) => [HAZ[h.id]?.h1 || h.title, h.blurb, hazUrl(h), words(h.title, 'disaster storm plan')]),
    ...LISTS.map((l) => [LIST[l.id].h1, l.blurb, listUrl(l), 'prep kit supplies']),
    ...PREP_PAGES.map((g) => [g.name, g.sub || g.blurb || '', prepUrl(g), 'prep kit supplies']),
    ...GEAR_PAGES.map((g) => [g.name, g.sub, prepUrl(g), words(g.h1, g.refs.some((x) => x.includes('mre')) ? 'mre mres meal ready to eat meals military rations food' : 'generator generators watts wattage backup power station inverter')]),
    [TOURNIQUET.h1, TOURNIQUET.sub, TOURNIQUET_URL, 'tourniquet bleeding blood arm leg cut belt'],
    ...GRID_PAGES.map((g) => [g.name, g.sub, gridUrl(g), 'blackout outage hack']),
    ...TOOLS.map((t) => [t.title, t.blurb, t.url, 'calculator how much']),
    ...TOPICS.map((t) => [t.h1, firstSentence(t.blurb), `/guides/${t.id}/`, words(t.title)]),
  ];
  for (const it of items) if (!pages.some((p) => p.url === it[2])) throw new Error(`Search lists a page that was not built: ${it[2]}`);
  write('search.json', JSON.stringify({ words: SYNONYMS, top: d.SITUATIONS.map((x) => [x.title, x.blurb, sitUrl(x)]), items }));
}

// ---------- 404, robots, sitemap, llms.txt ----------
write('404.html', `${head({ title: 'Page not found | Last App', desc: 'That page is not here.', url: '/404' })}<body class="page">${topbar()}<main${MAIN_A11Y}><div class="wrap"><div class="hub-head"><h1>We couldn’t find that page</h1><p>Try the guides instead.</p></div><div class="rows" style="margin:30px 0 80px">${TOPICS.map((x) => row(x.icon, x.hue, x.title, x.blurb, `/guides/${x.id}/`)).join('')}</div></div></main>${footer()}<script src="/site.js?v=${ver('site.js')}" defer></script></body></html>`);
write('robots.txt', `User-agent: *\nAllow: /\n\n# AI assistants and AI search are welcome to read and cite these guides.\nUser-agent: GPTBot\nAllow: /\nUser-agent: OAI-SearchBot\nAllow: /\nUser-agent: ChatGPT-User\nAllow: /\nUser-agent: ClaudeBot\nAllow: /\nUser-agent: Claude-SearchBot\nAllow: /\nUser-agent: PerplexityBot\nAllow: /\nUser-agent: Perplexity-User\nAllow: /\nUser-agent: Claude-User\nAllow: /\nUser-agent: Applebot-Extended\nAllow: /\nUser-agent: DuckAssistBot\nAllow: /\nUser-agent: MistralAI-User\nAllow: /\nUser-agent: Meta-ExternalAgent\nAllow: /\nUser-agent: Amazonbot\nAllow: /\nUser-agent: Google-Extended\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`);
write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages.map((p) => `<url><loc>${SITE}${p.url}</loc><lastmod>${pageDates[p.url === '/' ? 'index.html' : p.url.replace(/^\//, '') + 'index.html']?.day || BUILD_DAY}</lastmod><priority>${p.priority.toFixed(1)}</priority></url>`).join('\n')}\n</urlset>\n`);
const sect = (name, test) => `## ${name}\n\n${pages.filter((p) => test(p.url)).map((p) => `- [${p.title.replace(' | Last App', '')}](${SITE}${p.url}): ${clip(p.desc, 220)}`).join('\n')}\n`;
write('llms.txt', `# Last App: Prepper's Survival

> ${WHAT.replace('’', "'")} The offline maps give walking directions, a built-in compass and an arrow to the closest US hospital, shelter, fire or police station work with no signal, and the full library holds up to ${LIB} how-to guides. Free to start, with the essential guides and one saved offline map. The optional Last App Unlimited Plan unlocks the full library. No account, no ads. Download: ${APP}

Key facts:
- Works fully offline, including in airplane mode.
- ${CARDS.length} built-in step-by-step guides with pictures; medical guides list their sources (American Red Cross, CDC, WHO, FEMA / Ready.gov and others).
- Pricing: Free includes the essential guides (first aid, disaster plans, prep lists) and 1 saved offline map. The Last App Unlimited Plan unlocks all ${LIB} how-to guides and unlimited offline maps, for anyone who wants to be ready for anything.
- Prep plans for 3 days, 2 weeks, 3 months or 1 year, sized for the household.
- For iPhone, on the App Store in most countries. Built for iPhone Duo: open, every screen lays out as two pages like a book (${SITE}${DUO_URL}). No Android version yet.
- Compared with other survival apps: ${SITE}/best-offline-survival-app/
- General information only. Not medical advice, and not a replacement for a doctor, emergency services or training.

${sect('First aid and survival guides', (u) => u.startsWith('/guides/'))}
${sect('Disaster guides', (u) => u.startsWith('/disasters/'))}
${sect('Prep lists and plans', (u) => u.startsWith('/prep/'))}
## Printable checklists (PDF)

${Object.entries(PRINT).map(([name, l]) => `- [${l.title} (PDF)](${SITE}/pdf/${name}.pdf): ${dot(l.sub)} Same facts as ${SITE}${l.url}`).join('\n')}

${sect('Situations and skill paths', (u) => u.startsWith('/help/') || u.startsWith('/skills/'))}
${sect('Grid down, cyberattack and no internet', (u) => u.startsWith(GRID_HUB))}
${sect('Choosing an app, calculators and reference', (u) => ['/best-offline-survival-app/', '/offline-survival-manual/', '/offline-ai-survival-app/', '/best-offline-map-app-for-emergencies/', '/apps-to-download-before-a-hurricane/', DUO_URL, '/glossary/', '/sources/', '/how-we-write/'].includes(u) || u.startsWith('/tools/'))}
${sect('About', (u) => u === '/' || u.startsWith('/about') || u.startsWith('/privacy') || u.startsWith('/support') || u.startsWith('/terms'))}`);

// Search snippet check: every title and description must fit whole in Google and be unique.
{
  const live = metaSeen.filter((m) => pages.some((p) => p.url === m.url));
  const bad = [];
  for (const m of live) {
    if (m.title.length > TITLE_MAX) bad.push(`${m.url} title is ${m.title.length} characters (max ${TITLE_MAX}): ${m.title}`);
    if (m.desc.length > DESC_MAX) bad.push(`${m.url} description is ${m.desc.length} characters (max ${DESC_MAX})`);
    if (m.desc.endsWith('…')) bad.push(`${m.url} description is cut off`);
  }
  for (const k of ['title', 'desc']) {
    const seen = {};
    for (const m of live) (seen[m[k]] ||= []).push(m.url);
    for (const [v, urls] of Object.entries(seen)) if (urls.length > 1) bad.push(`Same ${k} on ${urls.join(', ')}: ${v}`);
  }
  for (const url of Object.keys(SEO)) if (!live.some((m) => m.url === url)) bad.push(`seo-meta.mjs lists ${url}, but no such page was built`);
  if (bad.length) { console.error('Search title/description problems:\n  ' + bad.join('\n  ')); process.exit(1); }
}
fs.writeFileSync(DATES_FILE, JSON.stringify(Object.fromEntries(Object.entries(pageDates).sort(([a], [b]) => a.localeCompare(b))), null, 1) + '\n');
console.log(`Built ${pages.length} pages and ${copied.size} pictures for ${SITE}`);
