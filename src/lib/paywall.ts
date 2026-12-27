// The paywall: where it opens from, what it says for each of those places, the A/B tests it
// runs, and the measuring.
//
// One paywall screen (src/app/paywall.tsx) is used everywhere someone can upgrade. What
// changes is the headline, which matches what the person was just doing: saving a second
// map, opening a locked guide, finishing setup. openPaywall('map') and so on.
//
// A/B tests (Troy: "set up AB tested paywalls"):
// - Each test has two or more versions. A phone is dealt one version per test, once, and
//   keeps it, so the same person always sees the same paywall.
// - The odds live in config/paywall.json in the GitHub repo. The app reads that file when it
//   has internet, so a test can be started, stopped or settled with no app update. A version
//   with odds of 0 is switched off; phones holding it are dealt again.
// - We don't have the traffic to run several tests at once and learn anything, so the file
//   keeps ONE test live (two versions with odds) and the rest pinned to one version.
// - Every paywall view, plan tap, button tap, close and sale is logged to Meta and Google
//   Analytics, tagged with where it opened from and which versions this phone has. Judge a
//   test on money per install after about 30 days, not on taps.
//
// The tests:
//   lead        which plan is picked when the paywall opens: yearly or lifetime
//   onboarding  show the paywall at the end of setup (paywall) or not (skip)
//   layout      explain the free trial as a timeline, or show a plain list of what you get
//   second      offer the other plan once when someone closes the paywall (on / off)
//   look        the small library badge on top (plain), or the cabin picture from the welcome film
//   copy        which words the "trial" paywall uses (a, b, c), set in the file's "text" part
//   offer       "trial" is the one paywall everyone gets now (free trial first, Yearly picked,
//               words read from GitHub). The older setup-only versions stay switched off: built from their setup answers
//               (setup), free next to Unlimited with a meter (gap), just a headline, one line and
//               the plans (simple), or the older trial
//               timeline (classic). Only the setup paywall uses it.
//               "plan" (Dec 2026) is being tested evenly against "trial": their own next
//               emergency and goal, free next to Unlimited by topic, both plans side by side.
//               "camp" (Dec 24 2026, from 1.0.10) joins that test as the third page: the family by
//               the fire, what you get with pictures, both plans. Apps before 1.0.10 don't know it
//               and never deal it, so compare the three only on phones that began on 1.0.10 or later.
//
// Some moments have a screen of their own, whatever version the phone was dealt: a second map
// (the map they just picked), a locked guide (that guide's steps), backing out of Apple's
// payment sheet (the other plan, once), and right after starting (what to save first).

import { router } from 'expo-router';
import { trackPopup } from './analytics';
import { guideCount } from './card-tiers';
import { PAYWALL_CONFIG_URL } from './config';
import { File, Paths } from './fs';
import { agreedAt } from './agreement';
import { logPaywallView, logPopup, metaAnonymousId } from './meta-ads';
import { getProfile, GOALS, nextEmergency } from './place';
import { getPlan, onSale, PlanKey, setSaleTags } from './purchases';
import { linkMetaId, tagCustomer } from './store-iap';
import { PAID_TOOLS } from './tools';

/** Where the paywall was opened from. */
export type PaywallSource =
  | 'onboarding'
  | 'home'
  | 'search'
  | 'topic'
  | 'guide'
  | 'map'
  | 'tools'
  | 'popup'
  | 'packs'
  | 'more'
  | 'trial'
  | 'comeback';

export const TESTS = {
  lead: ['yearly', 'lifetime'],
  onboarding: ['paywall', 'skip'],
  layout: ['timeline', 'benefits'],
  second: ['on', 'off'],
  look: ['plain', 'cabin'],
  offer: ['trial', 'setup', 'gap', 'simple', 'classic', 'plan', 'camp'],
  // d and e only exist from PR 86 on: older app code never deals them, so their words may use
  // newer blanks like {next} without old phones showing the raw blank.
  copy: ['a', 'b', 'c', 'd', 'e'],
  // How Lifetime is offered on the lean paywall: a quiet text link under Yearly, or both plans
  // as full rows (Yearly still picked first). New in 1.0.9; older apps never deal it.
  plans: ['link', 'rows'],
} as const;
export type TestName = keyof typeof TESTS;
type Odds = Partial<Record<TestName, Record<string, number>>>;

// Used until the phone has read config/paywall.json (keep the two in step).
const DEFAULT_ODDS: Odds = {
  lead: { yearly: 1, lifetime: 0 },
  onboarding: { paywall: 1, skip: 0 },
  layout: { timeline: 1, benefits: 0 },
  second: { on: 0, off: 1 },
  look: { plain: 0, cabin: 1 },
  // "camp" waits: "plan" against "trial" is still running (Dec 27 2026).
  offer: { trial: 1, setup: 0, gap: 0, simple: 0, classic: 0, plan: 1, camp: 0 },
  copy: { a: 1, b: 0, c: 0, d: 0, e: 0 },
  // Paused while "plan" against "trial" runs: one test at a time.
  plans: { link: 1, rows: 0 },
};

type State = {
  /** The version of each test this phone was dealt. */
  dealt: Partial<Record<TestName, string>>;
  /** The odds last read from GitHub. */
  odds?: Odds;
  /** Features switched on from GitHub (config/paywall.json "features"). Off unless listed. */
  features?: { invites?: boolean };
  /** Words and layout for the paywall, last read from GitHub (config/paywall.json "text"). */
  text?: RemoteText;
  /** When the paywall was last closed without buying, for the one come-back offer. */
  closedAt?: number;
  /** The come-back offer has been shown. It only ever shows once. */
  backShown?: boolean;
  /** When the "before you go" second offer last showed. */
  secondAt: number;
  /** When the "you weren't charged" sheet last showed. */
  cancelAt?: number;
  /** When we last asked them to upgrade in any way, so nothing else asks in the same visit. */
  askedAt?: number;
  /** Times the paywall has been seen, per source. */
  views: Record<string, number>;
  /** Where in the app this phone saw the paywall the very first time. */
  firstSource?: string;
};
const START: State = { dealt: {}, secondAt: 0, views: {} };
const FILE = new File(Paths.document, 'paywall.json');
let state: State | null = null;

function load(): State {
  if (state) return state;
  try {
    state = FILE.exists ? { ...START, ...JSON.parse(FILE.textSync()) } : { ...START };
  } catch {
    state = { ...START };
  }
  return state!;
}
function save() {
  try {
    FILE.writeSync(JSON.stringify(state));
  } catch {
    // Can't save: it still holds until the app closes.
  }
}

/** Pick one version by its odds. `roll` is a number from 0 to 1. */
export function deal(versions: readonly string[], odds: Record<string, number>, roll: number) {
  const weights = versions.map((v) => Math.max(0, Number(odds[v]) || 0));
  const total = weights.reduce((a, b) => a + b, 0);
  if (total <= 0) return versions[0];
  let at = 0;
  for (let i = 0; i < versions.length; i++) {
    at += weights[i] / total;
    if (roll < at) return versions[i];
  }
  return versions[versions.length - 1];
}

/** The version of a test this phone has. Dealt once and kept. */
export function variant<T extends TestName>(test: T): (typeof TESTS)[T][number] {
  const st = load();
  const odds = { ...DEFAULT_ODDS[test], ...st.odds?.[test] } as Record<string, number>;
  const versions = TESTS[test] as readonly string[];
  const have = st.dealt[test];
  // Keep what was dealt unless that version has been switched off.
  if (have && versions.includes(have) && (Number(odds[have]) || 0) > 0)
    return have as (typeof TESTS)[T][number];
  const next = deal(versions, odds, Math.random());
  st.dealt[test] = next;
  save();
  return next as (typeof TESTS)[T][number];
}

/** Reads the latest odds from GitHub when there's internet. Quietly does nothing offline. */
export async function refreshPaywallConfig() {
  try {
    const res = await fetch(PAYWALL_CONFIG_URL, { headers: { 'Cache-Control': 'no-cache' } });
    if (!res.ok) return;
    const json = await res.json();
    if (!json || typeof json.tests !== 'object') return;
    const odds: Odds = {};
    for (const name of Object.keys(TESTS) as TestName[])
      if (json.tests[name] && typeof json.tests[name] === 'object') odds[name] = json.tests[name];
    load().odds = odds;
    // Switches for features that ship turned off. Anything missing or not plainly on stays off.
    const f = json.features && typeof json.features === 'object' ? json.features : {};
    load().features = { invites: f.invites === true || f.invites === 1 };
    // The paywall's words and layout. A missing or broken part falls back to the built-in one.
    load().text = json.text && typeof json.text === 'object' ? json.text : undefined;
    save();
  } catch {
    // offline or a bad file: keep the odds we have
  }
}

/**
 * Is "invite a friend, get a free month" switched on? It ships OFF (Troy paused it on
 * 2026-12-16). To turn it on with no app update, set "features": { "invites": 1 } in
 * config/paywall.json on GitHub: phones pick it up the next time they open with internet.
 */
export const invitesOn = (): boolean => load().features?.invites === true;

/** What gets attached to every logged event, so results can be split by place and version. */
function tags(source: PaywallSource): Record<string, string | number> {
  const st = load();
  return {
    source,
    tier: getPlan().tier,
    lead: variant('lead'),
    layout: variant('layout'),
    onboarding: variant('onboarding'),
    second: variant('second'),
    look: variant('look'),
    offer: variant('offer'),
    copy: variant('copy'),
    plans: variant('plans'),
    views: st.views[source] ?? 0,
    seen_total: Object.values(st.views).reduce((a, b) => a + b, 0),
    first_source: st.firstSource ?? source,
    days_in_app: daysInApp(),
  };
}

/** Whole days since this phone accepted the terms (-1 when unknown). */
function daysInApp(): number {
  const at = Date.parse(agreedAt());
  return Number.isFinite(at) ? Math.max(0, Math.floor((Date.now() - at) / 86400000)) : -1;
}

/** Copy the paywall tags onto the customer in RevenueCat, so each trial or sale shows them. */
function tagInRevenueCat(t: Record<string, string | number>, prefix = 'paywall_') {
  tagCustomer(
    Object.fromEntries(
      ['source', 'offer', 'copy', 'look', 'lead', 'seen_total', 'first_source', 'days_in_app']
        .filter((k) => t[k] !== undefined)
        .map((k) => [prefix + k, t[k]]),
    ),
  );
}
function log(event: string, t: Record<string, string | number>) {
  logPopup(event, t);
  trackPopup(event, t);
}

/** What they were doing when the paywall opened, so it can show that very thing. */
export type PaywallAbout = {
  /** The locked guide or card they opened. */
  guide?: string;
  /** The map they picked and couldn't save yet (see map-limit.ts). */
  map?: { bounds: readonly number[]; title: string; name: string; walk: boolean };
};

/** Open the paywall. People who already have Unlimited go to their library instead. */
export function openPaywall(source: PaywallSource, about: PaywallAbout = {}) {
  if (getPlan().tier === 'large') {
    router.push('/packs');
    return;
  }
  const { guide, map } = about;
  router.push({
    pathname: '/paywall',
    params: {
      from: source,
      ...(guide && { guide }),
      ...(map && {
        area: map.bounds.join(','),
        place: map.title,
        name: map.name,
        walk: map.walk ? '1' : '0',
      }),
    },
  });
}

/** Should setup end on the paywall for this phone? */
export const onboardingPaywall = () => variant('onboarding') === 'paywall';

export function notePaywallShown(source: PaywallSource) {
  const st = load();
  st.views[source] = (st.views[source] ?? 0) + 1;
  if (!st.firstSource) st.firstSource = source;
  st.askedAt = Date.now();
  save();
  const t = tags(source);
  setSaleTags(t);
  log('paywall_view', t);
  logPaywallView(source);
  tagInRevenueCat(t, 'last_paywall_');
  metaAnonymousId().then(linkMetaId);
}
export function notePlanPicked(source: PaywallSource, plan: string) {
  log('paywall_plan', { ...tags(source), plan });
}
/** Which button started a purchase: the main one, or one of the follow-up offers. */
export type BuyStep = 'first' | 'second' | 'after_cancel';
export function noteBuyTapped(source: PaywallSource, plan: string, step: BuyStep = 'first') {
  // Not called "offer": that tag says which paywall version they saw.
  log('paywall_cta', { ...tags(source), plan, step });
}
/** They closed Apple's (or Google's) payment sheet without paying. */
export function noteBuyCancelled(source: PaywallSource, plan: string, step: BuyStep) {
  log('paywall_pay_cancelled', { ...tags(source), plan, step });
}
export function notePaywallClosed(source: PaywallSource) {
  // Remember the close, so the come-back offer can show once on a later visit.
  const st = load();
  if (!st.backShown) {
    st.closedAt = Date.now();
    save();
  }
  log('paywall_close', tags(source));
}

// The come-back sheet: "Good to see you back", shown ONE time, when the app is opened on a
// later day than the one they closed the paywall on. It leads to the paywall.
const OPENED_AT = Date.now();
export function comeBackDue(): boolean {
  const st = load();
  if (st.backShown || !st.closedAt) return false;
  if (getPlan().tier !== 'free') return false;
  // Not in the same visit they closed it in, and not on the same day.
  return (
    st.closedAt < OPENED_AT && new Date(st.closedAt).toDateString() !== new Date().toDateString()
  );
}
export function noteComeBackShown() {
  load().backShown = true;
  load().askedAt = Date.now();
  save();
  setSaleTags(tags('comeback'));
  log('paywall_comeback_view', tags('comeback'));
}
export function noteComeBackTapped() {
  log('paywall_comeback_tap', tags('comeback'));
}
export function noteComeBackClosed() {
  log('paywall_comeback_close', tags('comeback'));
}

const SECOND_GAP_MS = 14 * 24 * 3600 * 1000;
/** The "before you go" offer: once per close, and at most once every two weeks. */
export function shouldOfferSecond(now = Date.now()): boolean {
  if (variant('second') !== 'on') return false;
  return now - load().secondAt > SECOND_GAP_MS;
}
export function noteSecondShown(source: PaywallSource, now = Date.now()) {
  load().secondAt = now;
  save();
  log('paywall_second_view', tags(source));
}

// "You weren't charged": right after someone backs out of the payment sheet they see the other
// plan once, and not again for two weeks.
export const cancelOfferDue = (now = Date.now()): boolean =>
  now - (load().cancelAt ?? 0) > SECOND_GAP_MS;
export function noteCancelOfferShown(source: PaywallSource, now = Date.now()) {
  load().cancelAt = now;
  save();
  log('paywall_cancel_view', tags(source));
}

/** On the second map's paywall they chose to swap their one free map instead. */
export function noteMapReplaced() {
  log('paywall_map_replaced', tags('map'));
}

const VISIT_MS = 2 * 3600 * 1000;
/** Asked in the last couple of hours, so pop-ups leave them alone for the rest of this visit. */
export const askedThisVisit = (now = Date.now()): boolean => now - (load().askedAt ?? 0) < VISIT_MS;

// Every fresh sale or trial start, credited to the paywall it came from.
onSale((key: PlanKey, t) => {
  log('paywall_sale', { ...t, plan: key });
  tagInRevenueCat(t, 'sale_');
});

/** For testing: forget the dealt versions and counts. `force` pins versions for a preview. */
export function resetPaywallForTesting(force: Partial<Record<TestName, string>> = {}) {
  state = { ...START, dealt: { ...force }, views: {} };
  // Pin the forced versions so they aren't dealt again when their odds are 0.
  state.odds = Object.fromEntries(
    Object.entries(force).map(([k, v]) => [k, { [v as string]: 1 }]),
  ) as Odds;
  save();
}

// ---------------------------------------------------------------------------
// The words. One headline per place, so the paywall always answers "why am I seeing this?"

export type PaywallCopy = { title: string; lead: string };

export function copyFor(source: PaywallSource, n: { extra: number; medium: boolean }): PaywallCopy {
  const more = n.extra.toLocaleString();
  // Short on purpose (Troy: nobody reads much): a headline and one line under it.
  switch (source) {
    case 'map':
      return { title: 'Save more maps', lead: 'Unlimited lets you keep as many as you like.' };
    case 'guide':
      return { title: 'Unlock this guide', lead: `It’s in Unlimited, with ${more} more.` };
    case 'search':
      return { title: 'Find more answers', lead: `Unlimited opens ${more} more guides.` };
    case 'topic':
      return { title: 'There’s more on this', lead: `Unlimited opens ${more} more guides.` };
    case 'onboarding':
      return { title: 'Be ready for anything', lead: `${more} more guides for the long haul.` };
    case 'trial':
      return { title: 'Keep your full library', lead: 'Stay a member, or pay once and own it.' };
    default:
      return {
        title: 'Get the whole library',
        lead: n.medium
          ? `${more} more guides, and every new one.`
          : `${more} more guides, saved on your phone.`,
      };
  }
}

// ---------------------------------------------------------------------------
// Words and layout that can change with no app update (Troy: "update paywalls on the fly").
//
// The "trial" paywall reads everything below from config/paywall.json on GitHub, under "text".
// Edit that file and phones show the new words the next time they open with internet.
// Anything left out of the file uses the built-in words here, so a half-written file is safe.
//
// To A/B test words: put the second version under "text": { "variants": { "b": { ... } } }
// and give the "copy" test odds for "b" (and "c"). Only the keys you list change.
//
// Blanks you can use in any line: {total} guides in Unlimited, {more} guides Unlimited adds,
// {days} trial days, {remind} the reminder day, {yearly} and {lifetime} prices,
// {next} their next likely emergency ("hurricane in Florida", or "big emergency"),
// {goal} how long they said they are planning for ("a few weeks"), {have} guides in Free,
// {tools} the number of tools only Unlimited has.

type Pair = [string, string];
export type PaywallText = {
  title: string;
  lead: string;
  /** Three or so things you get: a bold start and the rest of the line. */
  lines: Pair[];
  /** The note on the Yearly row. */
  yearlyNote: string;
  /** The steps of the free trial: a day and what happens. */
  timeline: Pair[];
  /** The question in front of the Lifetime link. */
  lifetime: string;
  /** The main button while Yearly with a free trial is picked. */
  cta: string;
  /** The line under the button. Must name the yearly price (an Apple rule). */
  under: string;
  /** Which parts show between the headline and the links, top to bottom. */
  blocks: ('lines' | 'plan' | 'timeline' | 'lifetime')[];
  /** The "plan" version: the headline and the line over the free next to Unlimited table. */
  setup: { title: string; lead: string };
  /** The "camp" version: its headline, and three things you get (a title and a line each). */
  camp: { title: string; lines: Pair[] };
  /** The come-back sheet on a later day. No price on it (Troy: no prices on pop-ups). */
  again: { title: string; lead: string; cta: string };
};
type RemoteText = Partial<PaywallText> & {
  /** Different headline and line for one place the paywall opens from. */
  bySource?: Record<string, { title?: string; lead?: string }>;
  variants?: Record<string, Partial<PaywallText>>;
};

const DEFAULT_TEXT: PaywallText = {
  title: 'Works with no signal',
  lead: 'Maps, guides and tools\nwhen the grid goes down.',
  lines: [
    ['All {total} guides', 'saved on your phone'],
    ['Offline maps', 'with walking directions'],
    ['First aid steps', 'you can do yourself'],
  ],
  yearlyNote: 'Nothing to pay today.',
  timeline: [
    ['Today', 'Full access, free'],
    ['Day {days}', '{yearly} a year starts'],
  ],
  lifetime: 'Rather pay once?',
  cta: 'Start {days}-day free trial',
  under: 'Then {yearly} a year. Cancel anytime.',
  blocks: ['lines', 'plan', 'lifetime'],
  setup: {
    title: 'Before the next\n{next}',
    lead: 'You’re planning for {goal}.\nHere’s what you’d have.',
  },
  camp: {
    title: 'Take all of it with you',
    lines: [
      ['All {total} guides', 'First aid, water, food and shelter'],
      ['Maps that need no signal', 'Save as many as you want'],
      ['{tools} more tools', 'Find your way back, make food last'],
    ],
  },
  again: {
    title: 'Good to see you back',
    lead: 'You have {have} guides saved. The other {more} can only be saved while you have internet.',
    cta: 'See what you’d get',
  },
};
const BLOCKS = ['lines', 'plan', 'timeline', 'lifetime'];

const str = (v: unknown, fallback: string) => (typeof v === 'string' && v.trim() ? v : fallback);
const pairs = (v: unknown, fallback: Pair[]): Pair[] => {
  if (!Array.isArray(v)) return fallback;
  const ok = v.filter(
    (x) => Array.isArray(x) && typeof x[0] === 'string' && typeof x[1] === 'string',
  ) as Pair[];
  return ok.length ? ok.slice(0, 5) : fallback;
};

/** Drops a set line break when a line is too long for it ("winter storm in Massachusetts"). */
const twoLines = (title: string) =>
  title.split('\n').some((line) => line.length > 26) ? title.replaceAll('\n', ' ') : title;

/** The words for the "trial" paywall, with the blanks filled in. */
export function paywallText(
  source: PaywallSource,
  n: { total: number; extra: number; days: number; yearly: string; lifetime: string },
  // The headline for places with their own reason to be here (a locked guide, the map limit).
  own?: PaywallCopy,
): PaywallText {
  const remote = load().text ?? {};
  const version = variant('copy');
  const r: Partial<PaywallText> = { ...remote, ...(remote.variants?.[version] ?? {}) };
  const here = remote.bySource?.[source] ?? {};
  const picked = getProfile()?.goal;
  const goal = picked ? GOALS[picked].title.toLowerCase() : 'the unexpected';
  const fill = (line: string) =>
    line
      .replaceAll('{total}', n.total.toLocaleString())
      .replaceAll('{more}', n.extra.toLocaleString())
      .replaceAll('{days}', String(n.days))
      .replaceAll('{remind}', String(Math.max(n.days - 2, 1)))
      .replaceAll('{yearly}', n.yearly)
      .replaceAll('{lifetime}', n.lifetime)
      .replaceAll('{tools}', String(PAID_TOOLS.length))
      .replaceAll('{next}', nextEmergency())
      .replaceAll('{goal}', goal)
      .replaceAll('{have}', guideCount('small').toLocaleString());
  const fillPairs = (list: Pair[]) => list.map(([a, b]) => [fill(a), fill(b)] as Pair);
  const d = DEFAULT_TEXT;
  // The price after the trial has to sit by the button. A line that drops it is ignored.
  const under = str(r.under, d.under);
  const blocks = Array.isArray(r.blocks)
    ? (r.blocks.filter((b) => BLOCKS.includes(b as string)) as PaywallText['blocks'])
    : d.blocks;
  const setup = (r.setup ?? {}) as Partial<PaywallText['setup']>;
  const camp = (r.camp ?? {}) as Partial<PaywallText['camp']>;
  const again = (r.again ?? {}) as Partial<PaywallText['again']>;
  return {
    title: fill(str(here.title, own?.title ?? str(r.title, d.title))),
    lead: fill(str(here.lead, own?.lead ?? str(r.lead, d.lead))),
    lines: fillPairs(pairs(r.lines, d.lines)),
    yearlyNote: fill(str(r.yearlyNote, d.yearlyNote)),
    timeline: fillPairs(pairs(r.timeline, d.timeline)).slice(0, 3),
    lifetime: fill(str(r.lifetime, d.lifetime)),
    cta: fill(str(r.cta, d.cta)),
    under: fill(under.includes('{yearly}') ? under : d.under),
    // The Yearly row always shows: it carries the price.
    blocks: blocks.includes('plan') ? blocks : [...blocks, 'plan'],
    setup: {
      title: twoLines(fill(str(here.title, own?.title ?? str(setup.title, d.setup.title)))),
      lead: fill(str(here.lead, own?.lead ?? str(setup.lead, d.setup.lead))),
    },
    camp: {
      title: twoLines(fill(str(here.title, own?.title ?? str(camp.title, d.camp.title)))),
      lines: fillPairs(pairs(camp.lines, d.camp.lines)).slice(0, 3),
    },
    again: {
      title: fill(str(again.title, d.again.title)),
      lead: fill(str(again.lead, d.again.lead)),
      cta: fill(str(again.cta, d.again.cta)),
    },
  };
}
