// Builds the Last App website into site/dist.
//
// The homepage is written here. Every guide, disaster and prep page is made from the
// same content the app ships with (src/lib), so the site never drifts from the app.
// Run: cd site && npm install && npm run build
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { loadData } from './load-data.mjs';
import { sceneHTML, skyHTML } from './src/scene.mjs';
import { EXTRAS, HAZARD_SOURCES } from './src/extras.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(here, '..');
const dist = path.join(here, 'dist');
const SITE = (process.env.SITE_URL || 'https://trylastapp.com').replace(/\/$/, '');
const APP = 'https://apps.apple.com/us/app/id6836123951';
const APP_ID = '6836123951';
const TODAY = new Date().toISOString().slice(0, 10);
const UPDATED = new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });

const d = await loadData();
const CARDS = d.QUICK_HELP;
const LISTS = d.getChecklists();

// ---------- small helpers ----------
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const slugify = (s) => s.toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const lc = (s) => s.charAt(0).toLowerCase() + s.slice(1);
const clip = (s, n) => (s.length <= n ? s : s.slice(0, s.lastIndexOf(' ', n - 1)).replace(/[,;:.]$/, '') + '…');
const pages = []; // every page written, for the sitemap and llms.txt
function write(rel, html) {
  const file = path.join(dist, rel);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, html);
}

const FALLBACK_ICON = 'M480-80q-83 0-156-31.500T197-197q-54-54-85.500-127T80-480q0-83 31.500-156T197-763q54-54 127-85.500T480-880q83 0 156 31.500T763-763q54 54 85.500 127T880-480q0 83-31.500 156T763-197q-54 54-127 85.500T480-80Z';
function icon(name, hue, cls = '') {
  const p = d.SYMBOL_PATH[d.SYMBOL_NAME[name]] || FALLBACK_ICON;
  const [a, b] = d.GRADIENTS[hue] || d.GRADIENTS.green;
  return `<span class="ico ${cls}" style="background:linear-gradient(150deg,${a},${b})"><svg viewBox="0 -960 960 960" aria-hidden="true"><path d="${p}"/></svg></span>`;
}
const GO = '<svg class="go" viewBox="0 0 24 24" aria-hidden="true"><path d="M9.3 5.3a1 1 0 0 1 1.4 0l6 6a1 1 0 0 1 0 1.4l-6 6a1 1 0 1 1-1.4-1.4l5.3-5.3-5.3-5.3a1 1 0 0 1 0-1.4z"/></svg>';
const TICK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm4.7 7.7-5.4 6a1 1 0 0 1-1.5 0l-2.5-2.6a1 1 0 1 1 1.4-1.4l1.8 1.8 4.7-5.2a1 1 0 0 1 1.5 1.4z"/></svg>';
const APPLE = '<svg viewBox="0 0 24 24" fill="#fff" aria-hidden="true"><path d="M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701"/></svg>';
const badge = (where) =>
  `<a class="badge" href="${APP}" data-cta="${where}" aria-label="Download Last App on the App Store">${APPLE}<span>Download on the<strong>App Store</strong></span></a>`;

// ---------- pictures ----------
const copied = new Map();
function pic(file) {
  if (!file) return null;
  if (!copied.has(file)) {
    const name = path.basename(file);
    fs.mkdirSync(path.join(dist, 'img/steps'), { recursive: true });
    fs.copyFileSync(file, path.join(dist, 'img/steps', name));
    copied.set(file, `/img/steps/${name}`);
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
  { id: 'first-aid', title: 'First aid', h1: 'First aid when help can’t come', icon: 'medical-bag', hue: 'red',
    blurb: 'Bleeding, CPR, choking, burns, broken bones and more. Big, plain steps with pictures, for when you are on your own.' },
  { id: 'outdoor-survival', title: 'Outdoor survival', h1: 'Outdoor survival basics', icon: 'tent', hue: 'green',
    blurb: 'Safe water, fire, shelter, signaling and what to do if you are lost.' },
  { id: 'power-outage', title: 'Power outage', h1: 'Living through a power outage', icon: 'power-off', hue: 'violet',
    blurb: 'Light, heat, cooking, food, water and toilets when the grid is down, using what is already in the house.' },
  { id: 'long-term-survival', title: 'Long-term survival', h1: 'Long-term survival skills', icon: 'sprout', hue: 'teal',
    blurb: 'The weeks and months after: food, sanitation, caring for the sick, keeping watch and getting through winter.' },
  { id: 'rebuild', title: 'Rebuild', h1: 'Skills to rebuild from scratch', icon: 'anvil', hue: 'brown',
    blurb: 'Old skills worth keeping: growing staple food, making rope, cloth, pots, bricks and tools, and living well as a group.' },
];
const FIRST_AID = new Set(['bleeding', 'cpr', 'choking', 'burn', 'broken-bone', 'heat', 'cold', 'snake-bite', 'seizure', 'dehydration', 'wound', 'allergy']);
const MEDICAL = new Set([...FIRST_AID, 'sick', 'birth', 'tooth', 'death', 'remedies', 'elders']);
const topicOf = (c) =>
  c.group === 'outage' ? 'power-outage' : c.group === 'long' ? 'long-term-survival' : c.group === 'rebuild' ? 'rebuild' : FIRST_AID.has(c.id) ? 'first-aid' : 'outdoor-survival';

const H1 = {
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
  hurricane: { slug: 'hurricane', h1: 'Hurricane preparedness: before, during and after' },
  tornado: { slug: 'tornado', h1: 'Tornado safety: before, during and after' },
  earthquake: { slug: 'earthquake', h1: 'Earthquake safety: before, during and after' },
  wildfire: { slug: 'wildfire', h1: 'Wildfire safety: before, during and after' },
  flood: { slug: 'flood', h1: 'Flood safety: before, during and after' },
  winter: { slug: 'winter-storm', h1: 'Winter storm and blizzard survival' },
  heat: { slug: 'extreme-heat', h1: 'Extreme heat: how to get through a heat wave' },
};
const hazUrl = (h) => `/disasters/${HAZ[h.id]?.slug || h.id}/`;
const LIST = {
  '3-days': { slug: '3-day-emergency-kit', h1: '3-day emergency kit checklist' },
  '2-weeks': { slug: '2-week-emergency-supply-list', h1: '2-week emergency supply list' },
  '3-months': { slug: '3-month-food-and-water-supply', h1: '3-month food and water supply list' },
  '1-year': { slug: '1-year-prepper-supply-list', h1: '1-year prepper supply list' },
};
const listUrl = (l) => `/prep/${LIST[l.id]?.slug || l.id}/`;
const SIT = {
  hurt: { slug: 'someone-is-hurt', h1: 'Someone’s hurt: where to start' },
  power: { slug: 'power-is-out', h1: 'Power’s out: what to do, in order' },
  water: { slug: 'no-water', h1: 'No water: what to do when the taps stop' },
  storm: { slug: 'storm-coming', h1: 'Storm coming: how to get ready fast' },
  temp: { slug: 'too-hot-or-too-cold', h1: 'Too hot or too cold: how to stay safe' },
  leave: { slug: 'need-to-leave', h1: 'Need to leave: how to evacuate fast' },
};
const sitUrl = (s) => `/help/${SIT[s.id]?.slug || s.id}/`;
const skillUrl = (p) => `/skills/${p.id === 'medicine' ? 'first-aid' : slugify(p.title)}/`;
const YEAR_URL = '/prep/first-year-plan/';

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

function head({ title, desc, url, image = '/img/og.jpg', extra = '' }) {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${SITE}${url}">
<meta name="apple-itunes-app" content="app-id=${APP_ID}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Last App">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${SITE}${url}">
<meta property="og:image" content="${SITE}${image}">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#0e3b2c">
<link rel="icon" href="/favicon.png">
<link rel="apple-touch-icon" href="/img/icon-180.png">
<link rel="preload" href="/fonts/InterDisplay-ExtraBold.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/styles.css">
${extra}
</head>`;
}

const topbar = () => `<header class="top"><div class="wrap">
  <a class="brand" href="/"><img src="/img/icon-96.png" alt="" width="38" height="38">Last App</a>
  <nav aria-label="Main"><a href="/guides/">Guides</a><a href="/disasters/">Disasters</a><a href="/prep/">Get ready</a></nav>
  <a class="get" href="${APP}" data-cta="top">Get the app</a>
</div></header>`;

const li = (t, u) => `<li><a href="${u}">${esc(t)}</a></li>`;
function footer() {
  const pick = (ids) => ids.map((id) => li(byId[id].title, cardUrl(byId[id]))).join('');
  return `<footer><div class="wrap">
  <div class="fcols">
    <div><h4>First aid</h4><ul>${pick(['bleeding', 'cpr', 'choking', 'burn', 'broken-bone', 'wound', 'allergy', 'seizure'])}${li('All first aid', '/guides/first-aid/')}</ul></div>
    <div><h4>Power’s out</h4><ul>${pick(['power', 'light', 'warm', 'cool', 'cook', 'food-cold', 'toilet', 'phone'])}${li('All power outage guides', '/guides/power-outage/')}</ul></div>
    <div><h4>Disasters</h4><ul>${d.HAZARDS.map((h) => li(h.title, hazUrl(h))).join('')}${li('All disaster guides', '/disasters/')}</ul></div>
    <div><h4>Get ready</h4><ul>${LISTS.map((l) => li(LIST[l.id].h1.replace(' checklist', ''), listUrl(l))).join('')}${li('First-year survival plan', YEAR_URL)}${li('All prep lists', '/prep/')}</ul></div>
    <div><h4>Survival skills</h4><ul>${pick(['water', 'find-water', 'fire', 'shelter', 'signal', 'lost'])}${TOPICS.slice(3).map((t) => li(t.title, `/guides/${t.id}/`)).join('')}${li('All survival guides', '/guides/')}</ul></div>
    <div><h4>Last App</h4><ul>${li('Download for iPhone', APP)}${li('Home', '/')}${li('Learn a skill path', '/skills/')}${li('What’s happening?', '/help/')}${li('How we write these', '/how-we-write/')}${li('Sources', '/sources/')}${li('Support', '/support/')}${li('Privacy', '/privacy/')}</ul></div>
  </div>
  <div class="legal">
    <a class="brand" href="/"><img src="/img/icon-96.png" alt="" width="38" height="38">Last App</a>
    <p>Last App gives general information only. It is not medical advice and does not replace a doctor, emergency services or training. If you can reach emergency services, do that first.</p>
    <p>© ${new Date().getFullYear()} Last App. Apple and App Store are trademarks of Apple Inc.</p>
  </div>
</div></footer>`;
}

const stick = () => `<div class="stick"><img src="/img/icon-96.png" alt="" width="42" height="42"><div><b>Want all of this offline?</b><span>Every step and picture, on your iPhone</span></div><a class="get" href="${APP}" data-cta="stick">Get</a></div>`;

const appCard = (line) => `<aside class="appcard">
  <img class="icon" src="/img/icon-180.png" alt="Last App icon" width="76" height="76" loading="lazy">
  <h2>Want all of this offline on your phone forever?</h2>
  <p>${esc(line)}</p>
  ${badge('side')}
  <span class="fine">Free to start. No account, no ads.</span>
</aside>`;

// The site is a preview. What is held back is listed in a "lock" box that points to the app.
const LOCK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a5 5 0 0 0-5 5v3H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8a2 2 0 0 0-2-2h-1V7a5 5 0 0 0-5-5zm-3 8V7a3 3 0 0 1 6 0v3H9z"/></svg>';
const lockBox = (items, where = 'lock') => `<div class="lock"><h2>Want all of this offline on your phone forever?</h2><p>The rest of this is in Last App:</p><ul>${items.filter(Boolean).map((x) => `<li>${LOCK}${esc(x)}</li>`).join('')}</ul><div class="cta-row">${badge(where)}<span class="fine">Free to start. Works with no signal.</span></div></div>`;
const moreLine = (n, what) => (n > 0 ? `<a class="more-in-app" href="${APP}" data-cta="more">${LOCK}<span>${n} more ${n === 1 ? what.replace(/s\b/, '') : what} in the app</span></a>` : '');
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
// Extra writing for the strongest pages: intro, what to have, common questions, sources.
const mergeSrc = (...lists) => { const seen = new Set(); return lists.flat().filter((x) => x && !seen.has(x.url + x.title) && seen.add(x.url + x.title)); };
const shortBy = (by) => (by.match(/\(([^)]+)\)\s*$/)?.[1] || by);
const byline = (src) => `<p class="byline">${src.length ? `<a href="#sources">Sources: ${esc([...new Set(src.map((x) => shortBy(x.by)))].slice(0, 4).join(', '))}</a><span>·</span>` : ''}Updated ${UPDATED}<span>·</span><a href="/how-we-write/">How we write these</a></p>`;
const introBlock = (x) => (x?.intro ? `<p class="intro">${esc(x.intro)}</p>` : '');
const haveBlock = (x) => (x?.have ? `<div class="block"><h2>What to have on hand</h2><p class="lead">None of it? The steps below still work with what is in most homes.</p><ul class="check have">${x.have.map((t) => `<li>${esc(t)}</li>`).join('')}</ul></div>` : '');
const faqBlock = (x) => (x?.faq ? `<div class="block"><h2>Common questions</h2><div class="qa">${x.faq.map(([q, a]) => `<div><h3>${esc(q)}</h3><p>${esc(a)}</p></div>`).join('')}</div></div>` : '');
const faqLd = (x) => (x?.faq ? { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: x.faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) } : null);
const sourcesBlock = (src, lead) => (src.length ? `<div class="block" id="sources"><h2>Sources</h2><p class="lead">${lead}</p><ul class="sources">${src.map((x) => `<li><a href="${esc(x.url)}" rel="noopener nofollow">${esc(x.by)}: ${esc(x.title)}</a></li>`).join('')}</ul><a class="more-link" href="/sources/">Every source we use</a></div>` : '');
const inlineApp = (h, p) => `<div class="inline-app"><div><h2>${esc(h)}</h2><p>${esc(p)}</p></div>${badge('inline')}</div>`;

function page({ url, title, desc, trail, body, lds = [], image, priority = 0.6, summary }) {
  pages.push({ url, title, desc: summary || desc, priority });
  const crumbs = trail
    ? `<nav class="crumbs wrap" aria-label="Breadcrumb">${trail.map(([n, u], i) => (i < trail.length - 1 ? `<a href="${u}">${esc(n)}</a><span>›</span>` : `<b>${esc(n)}</b>`)).join('')}</nav>`
    : '';
  const html = `${head({ title, desc, url, image, extra: [...lds.filter(Boolean), trail && crumbsLd(trail)].filter(Boolean).map(ld).join('\n') })}
<body class="page">
${topbar()}
<main>${crumbs}${body}</main>
${closer()}
${footer()}
${stick()}
<script src="/site.js" defer></script>
</body></html>`;
  write(url === '/' ? 'index.html' : url.replace(/^\//, '') + 'index.html', html);
}

const closer = (phase = 'night') => `<section class="stage closer" data-phase="${phase}">
  ${skyHTML()}${sceneHTML()}
  <div class="wrap">
    <h2>Be ready before you need it</h2>
    <p>Download Last App while you have signal. After that, it works anywhere, even in airplane mode.</p>
    <div class="cta-row">${badge('closer')}<span class="fine">Free to start. No account, no ads.</span></div>
  </div>
</section>`;

const row = (ic, hue, t, sub, u) => `<a class="row" href="${u}">${icon(ic, hue, 'sm')}<div><b>${esc(t)}</b>${sub ? `<span>${esc(sub)}</span>` : ''}</div>${GO}</a>`;
const cardRow = (c) => row(c.icon, c.hue, c.title, c.when, cardUrl(c));

// ---------- reset the output folder and copy fixed files ----------
fs.rmSync(dist, { recursive: true, force: true });
fs.mkdirSync(path.join(dist, 'img'), { recursive: true });
fs.mkdirSync(path.join(dist, 'fonts'), { recursive: true });
for (const f of fs.readdirSync(path.join(here, 'src/fonts'))) fs.copyFileSync(path.join(here, 'src/fonts', f), path.join(dist, 'fonts', f));
fs.copyFileSync(path.join(here, 'src/styles.css'), path.join(dist, 'styles.css'));
fs.copyFileSync(path.join(here, 'src/site.js'), path.join(dist, 'site.js'));
if (fs.existsSync(path.join(here, 'src/og.jpg'))) fs.copyFileSync(path.join(here, 'src/og.jpg'), path.join(dist, 'img/og.jpg'));
const iconSrc = path.join(root, 'assets/icon.png');
await sharp(iconSrc).resize(180).png().toFile(path.join(dist, 'img/icon-180.png'));
await sharp(iconSrc).resize(96).png().toFile(path.join(dist, 'img/icon-96.png'));
await sharp(iconSrc).resize(48).png().toFile(path.join(dist, 'favicon.png'));
const SHOTS = ['home', 'help', 'show-compressions', 'walk', 'ask', 'hazard', 'checklist', 'search', 'maps-saved'];
for (const s of SHOTS) {
  await sharp(path.join(root, 'store/raw-v3/light', `${s}.png`)).extract({ left: 0, top: 0, width: 1320, height: 2100 }).resize(640).webp({ quality: 82 }).toFile(path.join(dist, 'img', `shot-${s}.webp`));
}

// ---------- guide pages ----------
const hasShow = (c) => !!d.SHOW_ME[c.id];
function guidePage(c) {
  const topic = TOPICS.find((t) => t.id === topicOf(c));
  const h1 = h1Of(c);
  const url = cardUrl(c);
  const x = EXTRAS[c.id];
  const src = mergeSrc(d.sourcesFor(c.id), x?.src || []);
  const med = MEDICAL.has(c.id);
  // Only the pictures shown on the page are copied to the site; the rest stay in the app.

  const nPics = c.steps.filter((_, i) => c.pictures?.[i] || d.stepPicture(c.id, i)).length;
  const desc = clip(`${c.when} ${c.steps.length} plain steps${nPics ? ' with pictures' : ''}, and what to watch for. From Last App, the offline survival guide.`, 158);
  const answer = c.steps.slice(0, 2).join(' ');
  // First aid keeps every "do this now" step: nobody in an emergency should get half an answer.
  // Other guides show the first part. Pictures, aftercare and extras stay in the app.
  const firstAid = FIRST_AID.has(c.id);
  const shown = firstAid ? c.steps.length : Math.min(c.steps.length - 2, Math.max(3, Math.ceil(c.steps.length / 2)));
  // Every step shown on the page gets its picture. Pictures for the locked steps stay in the app.
  const picsShown = shown;
  const pics = c.steps.map((_, i) => (i < picsShown ? stepPic(c, i) : null));
  const nShownPics = pics.filter(Boolean).length;
  const hidden = c.steps.length - shown;
  const related = CARDS.filter((x) => x.id !== c.id && topicOf(x) === topic.id).slice(0, 40);
  const at = CARDS.filter((x) => topicOf(x) === topic.id).indexOf(c);
  const sameTopic = CARDS.filter((x) => topicOf(x) === topic.id);
  const near = [];
  for (let k = 1; near.length < 6 && k < sameTopic.length; k++) near.push(sameTopic[(at + k) % sameTopic.length]);
  const path_ = d.SKILL_PATHS.find((p) => p.steps.some((s) => s.card === c.id));
  const nextStep = path_ && path_.steps[path_.steps.findIndex((s) => s.card === c.id) + 1];

  const body = `<div class="wrap">
  <div class="head">
    ${icon(c.icon, c.hue)}
    <h1>${esc(h1)}</h1>
    <p class="when">${esc(c.when)}</p>
    <div class="chips">${c.level ? `<span class="chip">${c.level === 'basic' ? 'Basic: anyone can do this' : 'Advanced: takes practice or tools'}</span>` : ''}<span class="chip">${c.steps.length} steps</span>${nPics ? `<span class="chip">${nPics} pictures in the app</span>` : ''}${c.risky ? `<span class="chip warn">${esc(c.risky)}</span>` : ''}</div>
    ${byline(src)}
  </div>
  <div class="cols">
    <article>
      ${med ? `<p class="note">If you can reach 911 or a doctor, do that first. This page is written for when help can’t come. General info, not medical advice.</p>` : ''}
      ${introBlock(x)}
      <div class="answer"><h2>The short answer</h2><p>${esc(answer)}</p></div>
      ${haveBlock(x)}
      <div class="block"><h2>${med ? 'Do this now' : 'Step by step'}</h2>
        <ol class="steps">${c.steps.slice(0, shown).map((s, i) => `<li>${esc(s)}${pics[i] && i < picsShown ? `<img src="${pics[i].src}" alt="${esc(pics[i].alt || `Step ${i + 1}: ${s}`)}" width="1080" height="780" loading="${i < 1 ? 'eager' : 'lazy'}">` : ''}</li>`).join('')}</ol>
        ${moreLine(hidden, 'steps')}
      </div>
      ${c.danger?.length ? `<div class="block"><h2>Danger signs</h2><p class="lead">This is beyond home care. Do whatever it takes to reach help.</p><ul class="danger">${c.danger.map((s) => `<li>${esc(s)}</li>`).join('')}</ul></div>` : ''}
      ${firstAid && c.dont?.length ? `<div class="block"><h2>What not to do</h2><ul class="dont">${c.dont.map((s) => `<li>${esc(s)}</li>`).join('')}</ul></div>` : ''}
      ${lockBox([
        hidden ? `The last ${plural(hidden, 'step')} of this guide` : '',
        nPics > nShownPics ? `The other ${plural(nPics - nShownPics, 'picture')}${hasShow(c) ? ', and every step read out loud' : ''}` : hasShow(c) ? 'Every step as a big picture, read out loud' : '',
        c.next?.length ? (med ? `Looking after them over the next hours and days (${plural(c.next.length, 'tip')})` : `What to do after (${plural(c.next.length, 'tip')})`) : '',
        !firstAid && c.dont?.length ? `${plural(c.dont.length, 'mistake')} to avoid` : '',
        `${CARDS.length - 1} more built-in guides, and up to 3,499 how-to guides`,
        'Offline maps of your town with walking directions',
      ])}
      ${faqBlock(x)}
      ${nextStep && byId[nextStep.card] ? `<div class="block"><h2>Read next</h2><p class="lead">${esc(nextStep.why)}</p><div class="rows">${cardRow(byId[nextStep.card])}${row(path_.icon, path_.hue, `Skill path: ${path_.title}`, path_.goal, skillUrl(path_))}</div></div>` : ''}
      <div class="block"><h2>More ${esc(lc(topic.title))} guides</h2><div class="rows">${near.map(cardRow).join('')}</div><a class="more-link" href="/guides/${topic.id}/">All ${esc(lc(topic.title))} guides</a></div>
      ${sourcesBlock(src, 'This guide follows published guidance from:')}
    </article>
    <div class="side">${appCard(hasShow(c) ? 'Last App shows these steps as big pictures and reads them out loud. No signal needed.' : 'Last App saves this guide and thousands more on your iPhone. No signal needed.')}</div>
  </div></div>`;

  const howto = {
    '@context': 'https://schema.org', '@type': 'HowTo', name: h1, description: c.when,
    image: pics.find(Boolean) ? SITE + pics.find(Boolean).src : undefined,
    step: c.steps.slice(0, shown).map((s, i) => ({ '@type': 'HowToStep', position: i + 1, text: s, image: pics[i] && i < picsShown ? SITE + pics[i].src : undefined, url: `${SITE}${url}#step-${i + 1}` })),
  };
  const article = {
    '@context': 'https://schema.org', '@type': 'Article', headline: h1, description: desc, dateModified: TODAY, mainEntityOfPage: SITE + url,
    author: { '@type': 'Organization', name: 'Last App', url: SITE }, publisher: { '@type': 'Organization', name: 'Last App', url: SITE },
    citation: src.map((s) => ({ '@type': 'CreativeWork', name: `${s.by}: ${s.title}`, url: s.url })),
  };
  page({ url, title: clip(`${h1} | Last App`, 64), desc, summary: `${c.when} ${answer}`, trail: [['Home', '/'], ['Guides', '/guides/'], [topic.title, `/guides/${topic.id}/`], [c.title, url]], body, lds: [howto, article, faqLd(x)], image: pics.find(Boolean)?.src, priority: FIRST_AID.has(c.id) ? 0.9 : 0.7 });
}
CARDS.forEach(guidePage);

// Topic hubs and the main guides hub.
for (const t of TOPICS) {
  const list = CARDS.filter((c) => topicOf(c) === t.id);
  page({
    url: `/guides/${t.id}/`, title: clip(`${t.h1}: ${list.length} step-by-step guides | Last App`, 66), desc: clip(`${t.blurb} ${list.length} guides from Last App, the offline survival guide for iPhone.`, 158), priority: 0.8,
    trail: [['Home', '/'], ['Guides', '/guides/'], [t.title, `/guides/${t.id}/`]],
    body: `<div class="wrap"><div class="hub-head">${icon(t.icon, t.hue)}<h1 style="margin-top:16px">${esc(t.h1)}</h1><p>${esc(t.blurb)}</p></div>
      ${t.id === 'first-aid' ? `<p class="note" style="margin-top:22px">If you can reach 911 or a doctor, do that first. These guides are written for when help can’t come. General info, not medical advice.</p>` : ''}
      <div class="rows" style="margin-top:30px">${list.map(cardRow).join('')}</div>
      ${inlineApp('All of these work offline in Last App', 'Download once while you have signal. After that the guides, pictures and maps work anywhere.')}
      <div class="group"><h2>More topics</h2><div class="rows">${TOPICS.filter((x) => x.id !== t.id).map((x) => row(x.icon, x.hue, x.title, x.blurb, `/guides/${x.id}/`)).join('')}</div></div>
      <div style="height:60px"></div></div>`,
    lds: [{ '@context': 'https://schema.org', '@type': 'ItemList', name: t.h1, itemListElement: list.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: h1Of(c), url: SITE + cardUrl(c) })) }],
  });
}
page({
  url: '/guides/', title: `Survival guides: ${CARDS.length} step-by-step how-tos | Last App`, priority: 0.9,
  desc: `${CARDS.length} survival guides: first aid, power outages, safe water, fire, shelter and long-term skills. Written for when there is no power and no signal.`,
  trail: [['Home', '/'], ['Guides', '/guides/']],
  body: `<div class="wrap"><div class="hub-head"><h1>Survival guides</h1><p>${CARDS.length} plain, step-by-step guides for when the power is out and help can’t come. Every one is built into Last App and works with no signal.</p></div>
    ${TOPICS.map((t) => `<div class="group" id="${t.id}"><h2><a href="/guides/${t.id}/" style="color:inherit;text-decoration:none">${esc(t.title)}</a></h2><p>${esc(t.blurb)}</p><div class="rows">${CARDS.filter((c) => topicOf(c) === t.id).map(cardRow).join('')}</div></div>`).join('')}
    ${inlineApp('Want 3,499 more?', 'Last App’s Large pack puts 3,499 how-to guides on your iPhone, including Army field manuals. 75 come free.')}
    <div style="height:60px"></div></div>`,
});

// ---------- disasters ----------
for (const h of d.HAZARDS) {
  const m = HAZ[h.id];
  const url = hazUrl(h);
  const src = HAZARD_SOURCES[h.id] || [];
  const frames = (d.SHOW_ME[`hazard-${h.id}`] || []).filter((f) => f.pics?.[0]);
  const seenPic = new Set();
  const shots = frames.filter((f) => !seenPic.has(f.pics[0]) && seenPic.add(f.pics[0]));
  const KEEP = 4;
  const picBlock = shots.length ? `<div class="block"><h2>In pictures</h2><p class="lead">The moves that matter most, one picture each.</p><div class="picgrid">${shots.slice(0, KEEP).map((f, i) => `<figure><img src="${pic(f.pics[0])}" alt="${esc(f.say)}" width="1080" height="780" loading="${i < 2 ? 'eager' : 'lazy'}"><figcaption>${esc(f.say)}</figcaption></figure>`).join('')}</div>${moreLine(shots.length - KEEP, 'pictures')}</div>` : '';
  const sec = (title, lead, items, cls = 'plain', keep = 99, what = 'steps') => `<div class="block"><h2>${title}</h2><p class="lead">${lead}</p><ul class="${cls}">${items.slice(0, keep).map((s) => `<li>${esc(s)}</li>`).join('')}</ul>${moreLine(items.length - keep, what)}</div>`;
  const desc = clip(`${h.blurb} What to do before, during and after, in plain steps, even with no power or phone service. From Last App.`, 158);
  page({
    url, title: clip(`${m.h1} | Last App`, 66), desc, priority: 0.9, summary: `${h.blurb} Before: ${h.before[0]} During: ${h.during[0]} After: ${h.after[0]}`,
    trail: [['Home', '/'], ['Disasters', '/disasters/'], [h.title, url]],
    body: `<div class="wrap"><div class="head">${icon(h.icon, h.hue)}<h1>${esc(m.h1)}</h1><p class="when">${esc(h.blurb)}</p>${byline(src)}</div>
    <div class="cols"><article>
      <div class="answer"><h2>The short answer</h2><p>${esc(`Before: ${h.before[0]} During: ${h.during[0]} After: ${h.after[0]}`)}</p></div>
      ${sec('Get ready', 'Do these on a calm day.', h.before, 'check', 3)}
      ${sec('It’s happening', 'What to do right now.', h.during)}
      ${picBlock}
      ${sec('Afterwards', 'The hours and days after, on your own.', h.after, 'plain', 2)}
      ${sec('What not to do', 'These are the mistakes that hurt people.', h.dont, 'dont', 2, 'mistakes to avoid')}
      ${lockBox([`The full ${lc(h.title)} plan: every get-ready job, and the days after`, 'A prep list sized for your household and your area', 'Offline maps to shelters and hospitals, with walking directions', `${CARDS.length} built-in guides for power, water and first aid`])}
      <div class="block"><h2>Guides you may need</h2><div class="rows">${['power', 'store-water', 'water', 'food-cold', 'bleeding', 'wound'].map((id) => cardRow(byId[id])).join('')}${row(LISTS[1].icon, LISTS[1].hue, LIST['2-weeks'].h1, LISTS[1].blurb, listUrl(LISTS[1]))}</div></div>
      <div class="block"><h2>Other disasters</h2><div class="rows">${d.HAZARDS.filter((x) => x.id !== h.id).map((x) => row(x.icon, x.hue, x.title, x.blurb, hazUrl(x))).join('')}</div></div>
      ${sourcesBlock(src, 'Official guidance to read alongside this page:')}
    </article><div class="side">${appCard('Last App has this plan ready offline, with prep lists sized for your home. No signal needed.')}</div></div></div>`,
    lds: [{ '@context': 'https://schema.org', '@type': 'Article', headline: m.h1, description: desc, dateModified: TODAY, mainEntityOfPage: SITE + url, author: { '@type': 'Organization', name: 'Last App', url: SITE }, publisher: { '@type': 'Organization', name: 'Last App', url: SITE } }],
  });
}
page({
  url: '/disasters/', title: 'Disaster guides: before, during and after | Last App', priority: 0.9,
  desc: 'Plain plans for hurricanes, tornadoes, earthquakes, wildfires, floods, winter storms and extreme heat. What to do before, during and after, even with no power.',
  trail: [['Home', '/'], ['Disasters', '/disasters/']],
  body: `<div class="wrap"><div class="hub-head"><h1>Disaster guides</h1><p>What to set up beforehand, what to do while it is happening, and how to get through the days after. Written for when the power and phones are down.</p></div>
    <div class="rows" style="margin-top:30px">${d.HAZARDS.map((x) => row(x.icon, x.hue, x.title, x.blurb, hazUrl(x))).join('')}</div>
    <div class="group"><h2>What’s happening right now?</h2><div class="rows">${d.SITUATIONS.map((s) => row(s.icon, s.hue, s.title, s.blurb, sitUrl(s))).join('')}</div></div>
    ${inlineApp('Ready for your local disasters', 'Tell Last App where you live and it shows the plans that matter for your area. Everything works offline.')}
    <div style="height:60px"></div></div>`,
});

// ---------- prep lists ----------
for (const l of LISTS) {
  const m = LIST[l.id];
  const url = listUrl(l);
  const n = l.groups.reduce((a, g) => a + g.items.length, 0);
  const x = EXTRAS[`list:${l.id}`];
  const src = x?.src || [];
  const desc = clip(`${l.blurb} What to have and why, starting with water and food. A checklist from Last App, the offline survival guide.`, 158);
  page({
    url, title: clip(`${m.h1}: what to have | Last App`, 66), desc, priority: 0.9,
    trail: [['Home', '/'], ['Get ready', '/prep/'], [l.title, url]],
    body: `<div class="wrap"><div class="head">${icon(l.icon, l.hue)}<h1>${esc(m.h1)}</h1><p class="when">${esc(l.blurb)}</p><div class="chips"><span class="chip">${n} items</span><span class="chip">Amounts are for one person</span></div>${byline(src)}</div>
    <div class="cols"><article>
      ${introBlock(x)}
      <div class="answer"><h2>The short answer</h2><p>${esc(`Start with ${l.groups[0].items.slice(0, 3).map((i) => lc(i.text)).join('; ')}. Then work down the list a little at a time.`)}</p></div>
      ${l.groups.map((g, gi) => { const keep = gi === 0 ? g.items.length : 2; return `<div class="block"><h2>${esc(g.title)}</h2>${g.note ? `<p class="lead">${esc(g.note)}</p>` : ''}<ul class="check">${g.items.slice(0, keep).map((i) => `<li>${esc(i.text)}${i.why && gi === 0 ? `<small>${esc(i.why)}</small>` : ''}</li>`).join('')}</ul>${moreLine(g.items.length - keep, 'items')}</div>`; }).join('')}
      ${lockBox([`All ${n} items, with the reason for each one`, 'Amounts worked out for the number of people in your home', 'Extra items for the disasters where you live', 'Tick things off as you pack, saved on your phone'])}
      ${faqBlock(x)}
      <div class="block"><h2>Other prep lists</h2><div class="rows">${LISTS.filter((x) => x.id !== l.id).map((x) => row(x.icon, x.hue, LIST[x.id].h1, x.blurb, listUrl(x))).join('')}${row('calendar-month', 'green', 'First-year survival plan', 'What to do in the first hour, day, week, month and each season.', YEAR_URL)}</div></div>
      ${sourcesBlock(src, 'Official guidance to read alongside this list:')}
    </article><div class="side">${appCard('Last App sizes this list for your household and keeps your ticks saved on your iPhone.')}</div></div></div>`,
    lds: [{ '@context': 'https://schema.org', '@type': 'ItemList', name: m.h1, description: l.blurb, numberOfItems: n, itemListElement: l.groups.flatMap((g) => g.items).map((i, k) => ({ '@type': 'ListItem', position: k + 1, name: i.text })) }, faqLd(x)],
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
      ${d.YEAR_PLAN.map((p, pi) => `<div class="block" id="${p.id}"><h2>${esc(p.title)}</h2><p class="lead">Goal: ${esc(p.goal)}</p><ul class="check">${p.jobs.slice(0, pi < 2 ? 99 : 1).map((j) => { const u = j.open && appHref(j.open.href); return `<li>${esc(j.text)}${u ? `<small><a href="${u}">${esc(j.open.label)}</a></small>` : ''}</li>`; }).join('')}</ul>${pi < 2 ? '' : moreLine(p.jobs.length - 1, 'jobs')}</div>`).join('')}
      ${lockBox([`All ${jobs} jobs, from the first hour to year two`, 'The right guide opens for each job', 'Tick jobs off as you go, saved on your phone', 'Works with no power and no signal'])}
      ${faqBlock(EXTRAS.year)}
      ${sourcesBlock(EXTRAS.year.src, 'Official guidance to read alongside this plan:')}
    </article><div class="side">${appCard('Last App keeps the whole plan and every guide it points to on your iPhone.')}</div></div></div>`,
    lds: [faqLd(EXTRAS.year)],
  });
}
page({
  url: '/prep/', title: 'Emergency prep lists: 3 days to 1 year | Last App', priority: 0.9,
  desc: 'Emergency supply checklists for 3 days, 2 weeks, 3 months and 1 year, plus a plan for the first year. Start here, then get the full lists in the app.',
  trail: [['Home', '/'], ['Get ready', '/prep/']],
  body: `<div class="wrap"><div class="hub-head"><h1>Get ready</h1><p>Pick how long you want to be ready for. Start small. Three days of supplies already puts you ahead of most homes.</p></div>
    <div class="rows" style="margin-top:30px">${LISTS.map((x) => row(x.icon, x.hue, LIST[x.id].h1, x.blurb, listUrl(x))).join('')}${row('calendar-month', 'green', 'First-year survival plan', 'What to do in the first hour, day, week, month and each season.', YEAR_URL)}</div>
    <div class="group"><h2>Learn a skill path</h2><p>Short sets of guides, in the order to learn them.</p><div class="rows">${d.SKILL_PATHS.map((p) => row(p.icon, p.hue, p.title, p.goal, skillUrl(p))).join('')}</div></div>
    ${inlineApp('Prep lists made for your home', 'Last App multiplies every amount for your household and adds what your area needs, like hurricane or deep-cold supplies.')}
    <div style="height:60px"></div></div>`,
});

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
  const links = hurt ? [...['bleeding', 'cpr'].map((id) => ({ kind: 'help', id })), ...s.links] : s.links;
  page({
    url, title: clip(`${m.h1} | Last App`, 66), priority: 0.8,
    desc: clip(`${hurt ? 'Find the right first aid steps fast.' : s.blurb} ${s.first?.length ? s.first[0] + ' ' : ''}Plain steps that work with no power and no phone service.`, 158),
    trail: [['Home', '/'], ['What’s happening?', '/help/'], [s.title, url]],
    body: `<div class="wrap"><div class="head">${icon(s.icon, s.hue)}<h1>${esc(m.h1)}</h1><p class="when">${esc(hurt ? 'Pick what you see. Each guide gives big, plain steps with pictures.' : s.blurb)}</p></div>
    <div class="cols"><article>
      ${hurt ? `<p class="note">If you can reach 911 or a doctor, do that first. These guides are written for when help can’t come. General info, not medical advice.</p>` : ''}
      ${s.first?.length ? `<div class="block" style="margin-top:8px"><h2>Do these first</h2><ol class="steps">${s.first.map((x) => `<li>${esc(x)}</li>`).join('')}</ol></div>` : ''}
      <div class="block"><h2>${hurt ? 'What is wrong?' : 'Then open these, in order'}</h2><div class="rows">${links.map(linkRow).join('')}</div></div>
      ${inlineApp('One tap from your home screen', `Last App opens “${s.title}” from its first screen and walks you through it, with no signal needed.`)}
      <div class="block"><h2>Something else happening?</h2><div class="rows">${d.SITUATIONS.filter((x) => x.id !== s.id).map((x) => row(x.icon, x.hue, x.title, x.blurb, sitUrl(x))).join('')}</div></div>
    </article><div class="side">${appCard('Last App asks what’s happening and gives you the steps, even in airplane mode.')}</div></div></div>`,
  });
}
page({
  url: '/help/', title: 'What’s happening? Find the right steps fast | Last App', priority: 0.8,
  desc: 'Someone hurt, power out, no water, storm coming, too hot or cold, or need to leave? Start here for plain steps that work with no signal.',
  trail: [['Home', '/'], ['What’s happening?', '/help/']],
  body: `<div class="wrap"><div class="hub-head"><h1>What’s happening?</h1><p>People in trouble think in situations, not topics. Pick yours and follow the steps.</p></div>
    <div class="rows" style="margin-top:30px">${d.SITUATIONS.map((s) => row(s.icon, s.hue, s.title, s.blurb, sitUrl(s))).join('')}</div><div style="height:60px"></div></div>`,
});

// ---------- sources and how we write ----------
{
  const groups = new Map();
  const add = (x) => { const g = groups.get(x.by) || []; if (!g.some((y) => y.title === x.title)) g.push(x); groups.set(x.by, g); };
  d.allCardSources().forEach((g) => g.items.forEach(add));
  Object.values(HAZARD_SOURCES).flat().forEach(add);
  Object.values(EXTRAS).flatMap((x) => x.src || []).forEach(add);
  const all = [...groups.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  page({
    url: '/sources/', title: 'Sources for every Last App guide | Last App', priority: 0.5,
    desc: 'The published guidance behind Last App’s survival, first aid and disaster guides: CDC, FEMA, the Red Cross, the National Weather Service and more.',
    trail: [['Home', '/'], ['Sources', '/sources/']],
    body: `<div class="wrap"><div class="hub-head"><h1>Sources</h1><p>Our guides are written in plain words, but the facts in them come from published guidance. These are the organizations and pages we lean on. Each guide also lists its own sources at the bottom.</p></div>
      <div class="prose">${all.map(([by, items]) => `<h2>${esc(by)}</h2><ul class="sources">${items.map((x) => `<li><a href="${esc(x.url)}" rel="noopener nofollow">${esc(x.title)}</a></li>`).join('')}</ul>`).join('')}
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
      <h2>Keeping them up to date</h2><p>The website is built from the same guides that ship in the app, so the two always match. Each page shows the month it was last updated. This site was last updated in ${UPDATED}.</p>
      <h2>Spot a mistake?</h2><p>Please tell us. You can reach us through the <a href="/support/">Support page</a>, and we will put it right.</p>
      </div>
      ${inlineApp('Every guide, offline on your iPhone', 'Download Last App while you have signal. After that it works anywhere, even in Airplane Mode.')}
      <div style="height:60px"></div></div>`,
    lds: [{ '@context': 'https://schema.org', '@type': 'AboutPage', name: 'How we write Last App guides', url: `${SITE}/how-we-write/` }],
  });
}

// ---------- skill paths ----------
for (const p of d.SKILL_PATHS) {
  const url = skillUrl(p);
  const steps = p.steps.filter((s) => byId[s.card]);
  page({
    url, title: clip(`${p.title} skill path: ${steps.length} guides in order | Last App`, 66), priority: 0.7,
    desc: clip(`${p.goal} ${steps.length} step-by-step guides in the order to learn them, from Last App, the offline survival guide.`, 158),
    trail: [['Home', '/'], ['Skill paths', '/skills/'], [p.title, url]],
    body: `<div class="wrap"><div class="head">${icon(p.icon, p.hue)}<h1>${esc(p.title)}: learn it in order</h1><p class="when">${esc(p.goal)}</p></div>
    <div class="cols"><article>
      <ol class="steps">${steps.map((s) => `<li><a href="${cardUrl(byId[s.card])}">${esc(h1Of(byId[s.card]))}</a><br><span style="font-weight:500">${esc(s.why)}</span></li>`).join('')}</ol>
      ${inlineApp('Tick off each skill as you learn it', 'Last App tracks your skill paths and suggests one small thing to learn each day.')}
      <div class="block"><h2>Other skill paths</h2><div class="rows">${d.SKILL_PATHS.filter((x) => x.id !== p.id).map((x) => row(x.icon, x.hue, x.title, x.goal, skillUrl(x))).join('')}</div></div>
    </article><div class="side">${appCard('Last App keeps every skill path and guide on your iPhone, with pictures for each step.')}</div></div></div>`,
  });
}
page({
  url: '/skills/', title: 'Survival skill paths: what to learn, in order | Last App', priority: 0.7,
  desc: 'Seven short learning paths for water, fire, food, shelter, first aid, making things and living together. Each one lists the guides to learn, in order.',
  trail: [['Home', '/'], ['Skill paths', '/skills/']],
  body: `<div class="wrap"><div class="hub-head"><h1>Skill paths</h1><p>Not sure where to start? Pick one path and learn its guides in order.</p></div>
    <div class="rows" style="margin-top:30px">${d.SKILL_PATHS.map((p) => row(p.icon, p.hue, p.title, p.goal, skillUrl(p))).join('')}</div><div style="height:60px"></div></div>`,
});

// ---------- privacy and support, carried over from docs/ ----------
for (const [name, title] of [['privacy', 'Privacy Policy'], ['support', 'Support']]) {
  let html = fs.readFileSync(path.join(root, 'docs', `${name}.html`), 'utf8');
  html = html.slice(html.indexOf('</nav>') + 6, html.indexOf('</main>')).replace(/href="privacy\.html"/g, 'href="/privacy/"').replace(/href="support\.html"/g, 'href="/support/"').replace(/href="\.\/"/g, 'href="/"');
  page({ url: `/${name}/`, title: `${title} | Last App`, desc: name === 'privacy' ? 'How Last App handles your information. No account, no ads in the app, and what you read and save stays on your phone.' : 'Help with Last App: restoring purchases, upgrades, downloads and using it offline.', trail: [['Home', '/'], [title, `/${name}/`]], body: `<div class="wrap"><div class="prose">${html}</div></div>`, priority: 0.3 });
}

// ---------- homepage ----------
const WORDS = ['the grid to go down', 'a hurricane', 'a tornado', 'natural disasters', 'a fire', 'a blizzard', 'an earthquake', 'a flood', 'a heat wave', 'a week with no power', 'no cell service', 'whatever comes next'];
const FAQ = [
  ['What is Last App?', 'Last App is an offline survival guide for iPhone. It keeps first aid steps, disaster plans, prep checklists, offline maps and up to 3,499 how-to guides saved on your phone, so they work with no power, no Wi-Fi and no cell service.'],
  ['Does Last App work without internet or cell service?', 'Yes. The emergency guides, disaster plans and checklists are built in and work from the first launch. Once you save a guide pack and a map of your area, everything works in airplane mode.'],
  ['Is Last App free?', 'It is free to start. The free Small pack has 75 guides and 1 saved map. Medium is $15 for 1,937 guides and unlimited maps. Large is $30 for 3,499 guides. Both are one-time purchases with no subscription, and Medium owners can upgrade to Large for $15.'],
  ['What emergencies does Last App cover?', `Hurricanes, tornadoes, earthquakes, wildfires, floods, winter storms and extreme heat, plus power outages, unsafe water and first aid such as bleeding, CPR, choking, burns and broken bones. There are ${CARDS.length} built-in step-by-step guides and prep plans for 3 days, 2 weeks, 3 months or 1 year.`],
  ['Does Last App replace a doctor or 911?', 'No. Last App gives general information, not medical advice. If you can reach emergency services, do that first. The guides are written for the times when help can’t come, and every medical guide lists its sources, such as the American Red Cross, the CDC and the World Health Organization.'],
  ['Do I need an account?', 'No. There is no account and there are no ads in the app. Your place, your household, what you read and your location stay on your phone.'],
  ['How do the offline maps work?', 'You pick your town or neighborhood and Last App saves a map of it to your phone, with hospitals, shelters, police and fire stations marked. It can then give walking directions with no signal.'],
  ['Which phones does Last App work on?', 'Last App is available for iPhone on the App Store in the United States.'],
];
const feat = (shot, bg, flip, h, p, pts) => `<div class="feature reveal${flip ? ' flip' : ''}">
  <div class="shot ${bg}"><div class="phone"><img src="/img/shot-${shot}.webp" alt="Last App screenshot: ${esc(h)}" width="640" height="1018" loading="lazy"></div></div>
  <div><h3>${esc(h)}</h3><p>${esc(p)}</p><ul>${pts.map((x) => `<li>${TICK}${esc(x)}</li>`).join('')}</ul></div>
</div>`;

const popular = ['bleeding', 'cpr', 'choking', 'burn', 'water', 'power', 'warm', 'fire', 'shelter', 'store-water', 'food-cold', 'lost'].map((id) => byId[id]);
const homeDesc = 'Last App is the offline survival guide for iPhone. First aid, disaster plans, prep lists, offline maps and 3,499 how-to guides that work with no power and no signal.';
const home = `${head({
  title: 'Last App: Offline Survival Guide for iPhone | No Signal Needed', desc: homeDesc, url: '/',
  extra: [
    { '@context': 'https://schema.org', '@type': 'SoftwareApplication', name: 'Last App: Prepper’s Survival', alternateName: 'Last App', operatingSystem: 'iOS', applicationCategory: 'ReferenceApplication', description: homeDesc, url: SITE + '/', downloadUrl: APP, installUrl: APP, image: SITE + '/img/icon-180.png', offers: [{ '@type': 'Offer', price: '0', priceCurrency: 'USD', name: 'Small pack (75 guides)' }, { '@type': 'Offer', price: '15', priceCurrency: 'USD', name: 'Medium pack (1,937 guides)' }, { '@type': 'Offer', price: '30', priceCurrency: 'USD', name: 'Large pack (3,499 guides)' }] },
    { '@context': 'https://schema.org', '@type': 'WebSite', name: 'Last App', url: SITE + '/' },
    { '@context': 'https://schema.org', '@type': 'Organization', name: 'Last App', url: SITE + '/', logo: SITE + '/img/icon-180.png', sameAs: [APP] },
    { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: FAQ.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
  ].map(ld).join('\n'),
})}
<body>
<div class="stage split hero" data-phase="night" data-cycle>
  ${skyHTML()}${sceneHTML()}
  ${topbar()}
  <div class="hero-in"><div class="hero-text">
    <h1 aria-label="Is your family prepared for whatever comes next?"><span class="ask" aria-hidden="true">Is your family prepared for</span><span class="line" aria-hidden="true"><span class="swap" data-words='${esc(JSON.stringify(WORDS))}'>${WORDS[0]}</span>?</span></h1>
    <p class="lede">Last App is the calm friend in your pocket. First aid, disaster plans and thousands of how-to guides, saved on your iPhone and ready with no power and no signal.</p>
    <div class="cta-row">${badge('hero')}<span class="fine">Free to start. No account, no ads.</span></div>
  </div></div>
</div>
<main>
<div class="trust"><div class="wrap"><ul><li>${TICK}Works in airplane mode</li><li>${TICK}No account, no ads</li><li>${TICK}Sources on every medical guide</li><li>${TICK}Free to start</li></ul></div></div>

<section class="aurora"><div class="wrap">
  <div class="center reveal"><h2 class="kick">Know what to do, even when help can’t come</h2><p class="sub">Storms knock out power and cell towers right when you need answers. Last App keeps everything on your phone, written so anyone in the family can follow it.</p></div>
  ${feat('help', 'sky-a', false, 'First aid, step by step', 'Big, plain steps for bleeding, CPR, choking, burns and more. Written for when you are on your own.', ['One action per step', 'Sources on every medical guide', 'Timers built into the steps'])}
  ${feat('show-compressions', 'night-a', true, 'Pictures that show you how', 'Tap “Show me” and the app plays each step as a big picture and reads it out loud, so your hands stay free.', ['Read aloud, hands free', 'Keeps the beat for CPR', 'Clear enough for kids to follow'])}
  ${feat('walk', 'dusk-a', false, 'Walk to safety. No signal needed.', 'Save a map of your town and get walking directions to the nearest hospital or shelter, even in airplane mode.', ['Hospitals, shelters, police and fire marked', 'Turn-by-turn walking directions', 'Works with no service'])}
  ${feat('ask', '', true, 'Ask a question, get clear steps', 'Type what you need in your own words. Last App answers from its guides right on your phone, with no internet.', ['Answers, not a list of links', 'Nothing leaves your phone', 'Search 3,499 guides in a moment'])}
  ${feat('checklist', 'sky-a', false, 'Prep lists made for your home', 'Tell it how many people you have and where you live. It works out the water, food and supplies for 3 days, 2 weeks, 3 months or 1 year.', ['Amounts sized for your household', 'A plain reason for every item', 'Extra items for your local disasters'])}
</div></section>

<section class="numbers"><div class="wrap center">
  <h2 class="kick reveal">A whole library that fits in your pocket</h2>
  <div class="grid reveal"><div><b>3,499</b><span>how-to guides in the Large pack</span></div><div><b>${CARDS.length}</b><span>built-in guides with step pictures</span></div><div><b>0</b><span>bars of signal needed</span></div></div>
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

<section><div class="wrap">
  <div class="center reveal"><h2 class="kick">Free to start. Pay once if you want more.</h2><p class="sub">No subscription. Pick the library size that fits your phone and your plans.</p></div>
  <div class="plans reveal">
    <div class="plan"><h3>Small</h3><div class="price">Free</div><ul><li>75 how-to guides</li><li>All first aid and disaster guides</li><li>Prep lists for your home</li><li>1 saved offline map</li></ul></div>
    <div class="plan"><h3>Medium</h3><div class="price">$15 <small>once</small></div><ul><li>1,937 how-to guides</li><li>Unlimited offline maps</li><li>Everything in Small</li></ul></div>
    <div class="plan best"><h3>Large</h3><div class="price">$30 <small>once</small></div><ul><li>3,499 how-to guides</li><li>Army field manuals included</li><li>Unlimited offline maps</li><li>Own Medium? Upgrade for $15</li></ul></div>
  </div>
</div></section>

<section class="aurora" id="faq"><div class="wrap">
  <div class="center reveal"><h2 class="kick">Questions people ask</h2></div>
  <div class="faq">${FAQ.map(([q, a], i) => `<details${i === 0 ? ' open' : ''}><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}</div>
</div></section>

<section id="all-guides"><div class="wrap">
  <div class="center reveal"><h2 class="kick">Every guide, in one place</h2><p class="sub">Survival guides, help and tips to get you started.</p></div>
  ${TOPICS.map((t) => `<div class="group"><h2><a href="/guides/${t.id}/" style="color:inherit;text-decoration:none">${esc(t.title)}</a></h2><div class="rows">${CARDS.filter((c) => topicOf(c) === t.id).map((c) => row(c.icon, c.hue, c.title, '', cardUrl(c))).join('')}</div></div>`).join('')}
  <div class="group"><h2>Disasters and prep lists</h2><div class="rows">${d.HAZARDS.map((h) => row(h.icon, h.hue, h.title, '', hazUrl(h))).join('')}${LISTS.map((l) => row(l.icon, l.hue, LIST[l.id].h1, '', listUrl(l))).join('')}${row('calendar-month', 'green', 'First-year survival plan', '', YEAR_URL)}</div></div>
</div></section>
</main>
${closer('dusk')}
${footer()}
<script src="/site.js" defer></script>
</body></html>`;
write('index.html', home);
pages.unshift({ url: '/', title: 'Last App: Offline Survival Guide for iPhone', desc: homeDesc, priority: 1 });

// ---------- 404, robots, sitemap, llms.txt ----------
write('404.html', `${head({ title: 'Page not found | Last App', desc: 'That page is not here.', url: '/404' })}<body class="page">${topbar()}<main><div class="wrap"><div class="hub-head"><h1>We couldn’t find that page</h1><p>Try the guides instead.</p></div><div class="rows" style="margin:30px 0 80px">${TOPICS.map((x) => row(x.icon, x.hue, x.title, x.blurb, `/guides/${x.id}/`)).join('')}</div></div></main>${footer()}<script src="/site.js" defer></script></body></html>`);
write('robots.txt', `User-agent: *\nAllow: /\n\n# AI assistants and AI search are welcome to read and cite these guides.\nUser-agent: GPTBot\nAllow: /\nUser-agent: OAI-SearchBot\nAllow: /\nUser-agent: ChatGPT-User\nAllow: /\nUser-agent: ClaudeBot\nAllow: /\nUser-agent: Claude-SearchBot\nAllow: /\nUser-agent: PerplexityBot\nAllow: /\nUser-agent: Google-Extended\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`);
write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages.map((p) => `<url><loc>${SITE}${p.url}</loc><lastmod>${TODAY}</lastmod><priority>${p.priority.toFixed(1)}</priority></url>`).join('\n')}\n</urlset>\n`);
const sect = (name, test) => `## ${name}\n\n${pages.filter((p) => test(p.url)).map((p) => `- [${p.title.replace(' | Last App', '')}](${SITE}${p.url}): ${clip(p.desc, 220)}`).join('\n')}\n`;
write('llms.txt', `# Last App

> Last App ("Last App: Prepper's Survival") is an offline survival guide app for iPhone. It keeps first aid steps, disaster plans, prep checklists, offline maps with walking directions, and up to 3,499 how-to guides saved on the phone, so they work with no power, no Wi-Fi and no cell service. Free to start; one-time purchases, no subscription, no account, no ads. Download: ${APP}

Key facts:
- Works fully offline, including in airplane mode.
- ${CARDS.length} built-in step-by-step guides with pictures; medical guides list their sources (American Red Cross, CDC, WHO, FEMA / Ready.gov and others).
- Packs: Small is free (75 guides, 1 saved map). Medium is $15 once (1,937 guides, unlimited maps). Large is $30 once (3,499 guides). Medium owners upgrade to Large for $15.
- Prep plans for 3 days, 2 weeks, 3 months or 1 year, sized for the household.
- Available on the App Store in the United States.
- General information only. Not medical advice, and not a replacement for a doctor, emergency services or training.

${sect('First aid and survival guides', (u) => u.startsWith('/guides/'))}
${sect('Disaster guides', (u) => u.startsWith('/disasters/'))}
${sect('Prep lists and plans', (u) => u.startsWith('/prep/'))}
${sect('Situations and skill paths', (u) => u.startsWith('/help/') || u.startsWith('/skills/'))}
${sect('About', (u) => u === '/' || u.startsWith('/privacy') || u.startsWith('/support'))}`);

console.log(`Built ${pages.length} pages and ${copied.size} pictures for ${SITE}`);
