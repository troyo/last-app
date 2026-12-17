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
//   offer       what the paywall at the end of setup shows: built from their setup answers
//               (setup), free next to Unlimited with a meter (gap), just a headline, one line and
//               the plans (simple), or the older trial
//               timeline (classic). Only the setup paywall uses it.

import { router } from 'expo-router';
import { trackPopup } from './analytics';
import { PAYWALL_CONFIG_URL } from './config';
import { File, Paths } from './fs';
import { logPopup } from './meta-ads';
import { getPlan, onSale, PlanKey, setSaleTags } from './purchases';

/** Where the paywall was opened from. */
export type PaywallSource =
  | 'onboarding'
  | 'home'
  | 'search'
  | 'topic'
  | 'guide'
  | 'map'
  | 'popup'
  | 'packs'
  | 'more'
  | 'trial';

export const TESTS = {
  lead: ['yearly', 'lifetime'],
  onboarding: ['paywall', 'skip'],
  layout: ['timeline', 'benefits'],
  second: ['on', 'off'],
  look: ['plain', 'cabin'],
  offer: ['setup', 'gap', 'simple', 'classic'],
} as const;
export type TestName = keyof typeof TESTS;
type Odds = Partial<Record<TestName, Record<string, number>>>;

// Used until the phone has read config/paywall.json (keep the two in step).
const DEFAULT_ODDS: Odds = {
  lead: { yearly: 1, lifetime: 1 },
  onboarding: { paywall: 1, skip: 0 },
  layout: { timeline: 1, benefits: 0 },
  second: { on: 1, off: 0 },
  look: { plain: 0, cabin: 1 },
  offer: { setup: 1, gap: 1, simple: 1, classic: 0 },
};

type State = {
  /** The version of each test this phone was dealt. */
  dealt: Partial<Record<TestName, string>>;
  /** The odds last read from GitHub. */
  odds?: Odds;
  /** Features switched on from GitHub (config/paywall.json "features"). Off unless listed. */
  features?: { invites?: boolean };
  /** When the "before you go" second offer last showed. */
  secondAt: number;
  /** Times the paywall has been seen, per source. */
  views: Record<string, number>;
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
    offer: source === 'onboarding' ? variant('offer') : 'none',
    views: st.views[source] ?? 0,
  };
}
function log(event: string, t: Record<string, string | number>) {
  logPopup(event, t);
  trackPopup(event, t);
}

/** Open the paywall. People who already have Unlimited go to their library instead. */
export function openPaywall(source: PaywallSource) {
  if (getPlan().tier === 'large') {
    router.push('/packs');
    return;
  }
  router.push({ pathname: '/paywall', params: { from: source } });
}

/** Should setup end on the paywall for this phone? */
export const onboardingPaywall = () => variant('onboarding') === 'paywall';

export function notePaywallShown(source: PaywallSource) {
  const st = load();
  st.views[source] = (st.views[source] ?? 0) + 1;
  save();
  setSaleTags(tags(source));
  log('paywall_view', tags(source));
}
export function notePlanPicked(source: PaywallSource, plan: string) {
  log('paywall_plan', { ...tags(source), plan });
}
export function noteBuyTapped(source: PaywallSource, plan: string, second = false) {
  log('paywall_cta', { ...tags(source), plan, offer: second ? 'second' : 'first' });
}
export function notePaywallClosed(source: PaywallSource) {
  log('paywall_close', tags(source));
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

// Every fresh sale or trial start, credited to the paywall it came from.
onSale((key: PlanKey, t) => {
  log('paywall_sale', { ...t, plan: key });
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
