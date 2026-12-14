// "How we find each other": the family plan for when phones don't work.
// Who is in it, where each person usually is, and two places to meet. On this phone only.
import { File, Paths } from './fs';

export type Member = {
  id: string;
  name: string;
  /** Where they usually are in the day: "Lincoln Elementary", "work, 120 Main St". */
  place: string;
  phone: string;
  /** Their home, in words: "88 Pine St, the blue house". Each person fills in their own. */
  home?: string;
  /** Their home as a pin for the offline map, set by them standing at home. */
  lat?: number;
  lon?: number;
  /** When this person last changed their own details (ms). Newer wins when plans are joined. */
  at?: number;
  /** They opened the plan on their own phone and sent their details back. */
  joined?: boolean;
  /** When this phone last sent them their invite (ms). Kept on this phone only. */
  invited?: number;
};

/** A spot on the map. */
export type Pin = { lat: number; lon: number };

export type FamilyPlan = {
  members: Member[];
  /** Meeting place 1: a short walk from home, for a fire or a quick exit. */
  near: string;
  /** Meeting place 2: outside the neighborhood, for when home can't be reached. */
  far: string;
  /** Someone in another town everyone can report to: far lines often work when local ones don't. */
  awayName: string;
  awayPhone: string;
  /** Setup has offered the plan once (made or skipped). */
  asked: boolean;
  /** The Home reminder was closed. */
  hidden: boolean;
  /** When the plan was last sent to the people in it (ms). */
  sentAt?: number;
  /** The same on every phone that shares this plan, so a link knows which plan it updates. */
  id?: string;
  /** The person holding this phone. Travels with the plan as one of its people. */
  self?: Member;
  /** Pins for the two meeting places, set by someone standing there. */
  nearPin?: Pin;
  farPin?: Pin;
  /** When the meeting places last changed (ms). */
  placesAt?: number;
  /** Who sent this plan to this phone, if it came from someone else. */
  from?: string;
  /** The person who started the group (their id). They can add and remove people. */
  owner?: string;
  /** People taken out of the group, so an old link can't bring them back. */
  gone?: string[];
  /** What the group is called ("The Alvarez family"). An admin picks it. */
  name?: string;
  /** Other people (ids) the admins have made admins too. */
  admins?: string[];
  /** When the name or the admins last changed (ms). */
  metaAt?: number;
};

const BLANK: FamilyPlan = {
  members: [],
  near: '',
  far: '',
  awayName: '',
  awayPhone: '',
  asked: false,
  hidden: false,
};

const FILE = new File(Paths.document, 'family-plan.json');
let cache: FamilyPlan | null = null;

export function getFamily(): FamilyPlan {
  if (cache) return cache;
  try {
    cache = FILE.exists
      ? { ...BLANK, ...(JSON.parse(FILE.textSync()) as Partial<FamilyPlan>) }
      : BLANK;
  } catch {
    cache = BLANK;
  }
  return cache;
}

const PLACE_KEYS = ['near', 'far', 'awayName', 'awayPhone', 'nearPin', 'farPin'] as const;

export function saveFamily(change: Partial<FamilyPlan>): FamilyPlan {
  const was = getFamily();
  // A change to the meeting places is stamped, so the newer places win when plans are joined.
  const moved =
    change.placesAt === undefined && PLACE_KEYS.some((k) => k in change && change[k] !== was[k]);
  cache = {
    ...was,
    ...change,
    ...(moved ? { placesAt: Date.now() } : {}),
    id: change.id ?? was.id ?? newMember().id,
  };
  try {
    FILE.writeSync(JSON.stringify(cache));
  } catch {
    // keep going with what is in memory
  }
  return cache;
}

// A plan link opened before setup is finished waits here until the person has agreed to the
// terms, then setup shows it in place of "make your own plan".
const WAITING = new File(Paths.document, 'family-join.json');

export function holdJoin(data: string, code = '', me = '') {
  try {
    WAITING.writeSync(JSON.stringify({ data, code, me }));
  } catch {
    // they can tap the link again
  }
}

export function heldJoin(): { data: string; code: string; me: string } | null {
  try {
    if (!WAITING.exists) return null;
    const j = JSON.parse(WAITING.textSync()) as { data?: string; code?: string; me?: string };
    return j.data ? { data: j.data, code: j.code ?? '', me: j.me ?? '' } : null;
  } catch {
    return null;
  }
}

export function clearJoin() {
  try {
    if (WAITING.exists) WAITING.delete();
  } catch {
    // harmless
  }
}

/** A plan worth the name: at least one meeting place. */
export const hasPlan = (f = getFamily()) => !!(f.near.trim() || f.far.trim());

/** Setup offers the plan once. Never traps anyone: a read error counts as asked. */
export function familyAsked(): boolean {
  try {
    return getFamily().asked;
  } catch {
    return true;
  }
}

/** Home shows its reminder until there is a plan or the reminder is closed. */
export const showFamilyReminder = (f = getFamily()) => !hasPlan(f) && !f.hidden;

export const newMember = (): Member => ({
  id: `${Date.now().toString(36)}${Math.round(Math.random() * 1e4).toString(36)}`,
  name: '',
  place: '',
  phone: '',
});

/** Everyone in the plan, the person holding this phone first. */
export function everyone(f: FamilyPlan): Member[] {
  const named = f.members.filter((m) => m.name.trim());
  return f.self?.name.trim() ? [f.self, ...named] : named;
}

export const hasPin = (m?: { lat?: number; lon?: number }): m is Pin =>
  !!m && Number.isFinite(m.lat) && Number.isFinite(m.lon);

/** Every pin the plan puts on the offline map: the meeting places and each home that has one. */
export function planPins(
  f = getFamily(),
): { id: string; name: string; kind: 'meet' | 'home'; lat: number; lon: number }[] {
  const out: { id: string; name: string; kind: 'meet' | 'home'; lat: number; lon: number }[] = [];
  if (hasPin(f.nearPin))
    out.push({ id: 'near', name: 'Meet here first', kind: 'meet', ...f.nearPin });
  if (hasPin(f.farPin)) out.push({ id: 'far', name: 'Meeting place 2', kind: 'meet', ...f.farPin });
  for (const m of everyone(f))
    if (hasPin(m))
      out.push({
        id: m.id,
        name: m.id === f.self?.id ? 'My home' : `${m.name.trim()}’s home`,
        kind: 'home',
        lat: m.lat,
        lon: m.lon,
      });
  return out;
}

/** Change the person holding this phone, and stamp the change so it wins on other phones. */
export function saveSelf(change: Partial<Member>): FamilyPlan {
  const f = getFamily();
  const self = { ...(f.self ?? newMember()), ...change, at: Date.now() };
  // Whoever starts a plan on their own phone runs the group.
  const owner = f.owner ?? (f.from ? undefined : self.id);
  return saveFamily({ self, id: f.id ?? newMember().id, ...(owner ? { owner } : {}) });
}

/** Whether a person can invite, edit and remove people: whoever started it, and anyone they chose. */
export const adminId = (f: FamilyPlan, id?: string) =>
  !!id && (f.owner === id || (f.admins ?? []).includes(id));

/** This phone's person is an admin (or nobody else is in charge of the group). */
export const isAdmin = (f = getFamily()) => !f.owner || adminId(f, f.self?.id);

/** Name the group. */
export const nameGroup = (name: string) =>
  saveFamily({ name: name.slice(0, 40), metaAt: Date.now() });

/** Make someone an admin, or take that away. Whoever started the group always stays one. */
export function setAdmin(id: string, on: boolean): FamilyPlan {
  const f = getFamily();
  const rest = (f.admins ?? []).filter((x) => x !== id);
  return saveFamily({ admins: on ? [...rest, id].slice(-12) : rest, metaAt: Date.now() });
}

/** Take someone out of the group, and remember it so an old link can't bring them back. */
export function removeMember(id: string): FamilyPlan {
  const f = getFamily();
  return saveFamily({
    members: f.members.filter((m) => m.id !== id),
    gone: [...(f.gone ?? []), id].slice(-30),
  });
}

/** Leave a group someone else started: this phone forgets it. Your own name and home stay. */
export function leaveGroup(): FamilyPlan {
  const f = getFamily();
  const self = f.self ? { ...f.self, id: newMember().id, joined: false } : undefined;
  cache = { ...BLANK, asked: true, hidden: true, id: newMember().id, self, owner: self?.id };
  return saveFamily({});
}

/** How many people have the plan on their own phone, out of everyone in it. */
export function joinedCount(f = getFamily()): { joined: number; all: number } {
  const all = everyone(f);
  return { joined: all.filter((m) => m.joined || m.id === f.self?.id).length, all: all.length };
}

/** A short ask to one person: join, or check your details. */
export function nudgeText(m: Member, link: string): string {
  const first = m.name.trim().split(/\s+/)[0];
  return m.joined
    ? `${first}, can you check your home is still right in our emergency plan? Tap to update it:\n${link}`
    : `${first}, I added you to our emergency plan: where we meet if phones go down. Tap to join and add your home:\n${link}`;
}

// ---- The plan inside a link -------------------------------------------------------------
// There is no server and no account. The whole plan rides in the link itself, after the "#",
// which browsers never send to a website. Each phone that opens the link keeps its own copy,
// adds its own home, and can send a link back; joining two copies keeps the newer details.

const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';

function toBytes(text: string): number[] {
  const out: number[] = [];
  const esc = encodeURIComponent(text);
  for (let i = 0; i < esc.length; i++) {
    if (esc[i] === '%') {
      out.push(parseInt(esc.slice(i + 1, i + 3), 16));
      i += 2;
    } else out.push(esc.charCodeAt(i));
  }
  return out;
}

function pack(text: string): string {
  const b = toBytes(text);
  let out = '';
  for (let i = 0; i < b.length; i += 3) {
    const n = (b[i] << 16) | ((b[i + 1] ?? 0) << 8) | (b[i + 2] ?? 0);
    out += B64[(n >> 18) & 63] + B64[(n >> 12) & 63];
    if (i + 1 < b.length) out += B64[(n >> 6) & 63];
    if (i + 2 < b.length) out += B64[n & 63];
  }
  return out;
}

function unpack(data: string): string {
  let esc = '';
  const v = [...data].map((c) => B64.indexOf(c));
  if (v.some((x) => x < 0)) throw new Error('bad link');
  for (let i = 0; i < v.length; i += 4) {
    const n = (v[i] << 18) | ((v[i + 1] ?? 0) << 12) | ((v[i + 2] ?? 0) << 6) | (v[i + 3] ?? 0);
    const bytes = [(n >> 16) & 255, (n >> 8) & 255, n & 255].slice(
      0,
      Math.max(0, v.length - i - 1),
    );
    for (const x of bytes.slice(0, 3)) esc += '%' + x.toString(16).padStart(2, '0');
  }
  return decodeURIComponent(esc);
}

const round = (n: number) => Math.round(n * 1e5) / 1e5; // about a yard
const clip = (s: unknown, max = 80) => String(s ?? '').slice(0, max);

/** What travels in a link: short keys, no phone numbers of the people in it. */
type Wire = {
  v: 1;
  i: string;
  f: string; // who is sending
  n: string;
  r: string;
  an: string;
  ap: string;
  np?: [number, number];
  rp?: [number, number];
  pa: number;
  o?: string;
  x?: string[];
  g?: string;
  ad?: string[];
  ma?: number;
  p: { i: string; n: string; h?: string; l?: [number, number]; a?: number; j?: 1 }[];
};

/** The plan as link data. The sender goes in as one of the people. */
export function encodePlan(f: FamilyPlan): string {
  const w: Wire = {
    v: 1,
    i: f.id ?? '',
    f: f.self?.name.trim() ?? '',
    n: f.near.trim(),
    r: f.far.trim(),
    an: f.awayName.trim(),
    ap: f.awayPhone.trim(),
    pa: f.placesAt ?? 0,
    ...(f.owner || f.self ? { o: f.owner ?? f.self?.id } : {}),
    ...(f.gone?.length ? { x: f.gone.slice(-20) } : {}),
    ...(f.name?.trim() ? { g: f.name.trim() } : {}),
    ...(f.admins?.length ? { ad: f.admins.slice(-12) } : {}),
    ...(f.metaAt ? { ma: f.metaAt } : {}),
    p: everyone(f)
      .slice(0, 12)
      .map((m) => ({
        i: m.id,
        n: m.name.trim(),
        ...(m.home?.trim() ? { h: m.home.trim() } : {}),
        ...(hasPin(m) ? { l: [round(m.lat), round(m.lon)] as [number, number] } : {}),
        ...(m.at ? { a: m.at } : {}),
        ...(m.joined || m.id === f.self?.id ? { j: 1 as const } : {}),
      })),
  };
  if (hasPin(f.nearPin)) w.np = [round(f.nearPin.lat), round(f.nearPin.lon)];
  if (hasPin(f.farPin)) w.rp = [round(f.farPin.lat), round(f.farPin.lon)];
  return pack(JSON.stringify(w));
}

export type Incoming = {
  id: string;
  from: string;
  near: string;
  far: string;
  awayName: string;
  awayPhone: string;
  nearPin?: Pin;
  farPin?: Pin;
  placesAt: number;
  owner?: string;
  gone: string[];
  name: string;
  admins: string[];
  metaAt: number;
  people: Member[];
};

const asPin = (l: unknown): Pin | undefined => {
  if (!Array.isArray(l)) return undefined;
  const lat = Number(l[0]);
  const lon = Number(l[1]);
  return Number.isFinite(lat) && Number.isFinite(lon) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180
    ? { lat, lon }
    : undefined;
};

/** Read link data. Null for anything that isn't a plan; never throws. Trusts nothing in it. */
export function decodePlan(data: string): Incoming | null {
  try {
    const w = JSON.parse(unpack(data.trim())) as Partial<Wire>;
    if (w.v !== 1 || !w.i || !Array.isArray(w.p)) return null;
    const people: Member[] = w.p
      .slice(0, 12)
      .filter((p) => p && typeof p.i === 'string' && clip(p.n, 40).trim())
      .map((p) => ({
        id: clip(p.i, 40),
        name: clip(p.n, 40).trim(),
        place: '',
        phone: '',
        home: clip(p.h),
        ...(asPin(p.l) ?? {}),
        at: Number(p.a) || 0,
        joined: p.j === 1,
      }));
    return {
      id: clip(w.i, 40),
      from: clip(w.f, 40),
      near: clip(w.n),
      far: clip(w.r),
      awayName: clip(w.an),
      awayPhone: clip(w.ap, 30),
      nearPin: asPin(w.np),
      farPin: asPin(w.rp),
      placesAt: Number(w.pa) || 0,
      // Older links don't say who started the group: it is whoever already had the plan.
      owner: w.o ? clip(w.o, 40) : people.find((x) => x.joined)?.id,
      gone: Array.isArray(w.x) ? w.x.slice(0, 30).map((x) => clip(x, 40)) : [],
      name: clip(w.g, 40).trim(),
      admins: Array.isArray(w.ad) ? w.ad.slice(0, 12).map((x) => clip(x, 40)) : [],
      metaAt: Number(w.ma) || 0,
      people,
    };
  } catch {
    return null;
  }
}

/**
 * Join a plan that arrived in a link with the one on this phone.
 * `meId` is which of its people holds this phone (first time only).
 * Same plan: each person's newer details win, and nobody is ever dropped. The person holding
 * this phone is never changed by a link: only they change their own details.
 * A different plan replaces this phone's plan (the screen asks first).
 */
export function joinPlan(inc: Incoming, meId?: string, meName?: string): FamilyPlan {
  const mine = getFamily();
  const same = mine.id === inc.id;
  let self = same ? mine.self : undefined;
  if (!self) {
    const picked = inc.people.find((p) => p.id === meId);
    self = picked
      ? {
          ...picked,
          home: mine.self?.home ?? picked.home,
          lat: mine.self?.lat,
          lon: mine.self?.lon,
        }
      : { ...newMember(), name: (meName ?? mine.self?.name ?? '').trim(), home: mine.self?.home };
    if (!hasPin(self)) {
      delete self.lat;
      delete self.lon;
    }
  }
  const selfId = self.id;
  const gone = [...new Set([...(same ? (mine.gone ?? []) : []), ...inc.gone])].slice(-30);
  const old = same ? mine.members : [];
  const members: Member[] = old.filter((m) => !gone.includes(m.id)).map((m) => ({ ...m }));
  for (const p of inc.people) {
    if (p.id === selfId || gone.includes(p.id)) continue;
    const k = members.findIndex((m) => m.id === p.id);
    if (k < 0) members.push(p);
    else if ((p.at ?? 0) > (members[k].at ?? 0))
      members[k] = { ...members[k], ...p, phone: members[k].phone, place: members[k].place };
    else if (p.joined) members[k].joined = true;
  }
  const newer = !same || inc.placesAt > (mine.placesAt ?? 0);
  return saveFamily({
    id: inc.id,
    self,
    members,
    gone,
    owner: (same ? mine.owner : undefined) ?? inc.owner,
    ...(!same || inc.metaAt > (mine.metaAt ?? 0)
      ? { name: inc.name, admins: inc.admins, metaAt: inc.metaAt }
      : {}),
    ...(newer
      ? {
          near: inc.near,
          far: inc.far,
          awayName: inc.awayName,
          awayPhone: inc.awayPhone,
          nearPin: inc.nearPin,
          farPin: inc.farPin,
          placesAt: inc.placesAt,
        }
      : {}),
    from: same ? mine.from : inc.from,
    asked: true,
  });
}

/** The link that opens this plan: on the website for anyone, which hands it to the app. */
export function planLink(f: FamilyPlan, page: string, inviteCode = '', forId = ''): string {
  // `m` says who this link was made for, so their phone doesn't have to ask which person they are.
  const q = [inviteCode ? `c=${inviteCode}` : '', forId ? `m=${encodeURIComponent(forId)}` : '']
    .filter(Boolean)
    .join('&');
  return `${page}${q ? `?${q}` : ''}#${encodePlan(f)}`;
}

/** The plan as a message to send to everyone in it, with the app link so they can keep it too. */
export function planAsText(f: FamilyPlan, appLink: string, link = ''): string {
  const people = everyone(f)
    .map(
      (m) =>
        `- ${m.name.trim()}${m.home?.trim() ? `: home is ${m.home.trim()}` : m.place.trim() ? `: usually at ${m.place.trim()}` : ''}`,
    )
    .join('\n');
  return (
    `OUR PLAN if phones stop working\n\n` +
    (f.near.trim() ? `1. Meet here first: ${f.near.trim()}\n` : '') +
    (f.far.trim() ? `2. If we can't get there: ${f.far.trim()}\n` : '') +
    (f.awayName.trim()
      ? `3. Everyone calls or texts ${f.awayName.trim()}${f.awayPhone.trim() ? ` (${f.awayPhone.trim()})` : ''} to say they're OK\n`
      : '') +
    (people ? `\n${people}\n` : '') +
    (link
      ? `\nTap to add your home and keep our plan on your phone, even with no signal:\n${link}`
      : `\nKeep this where you'll find it with no signal. I use Last App, it works offline: ${appLink}`)
  );
}

// ---- When it is happening ------------------------------------------------------------------

/**
 * The check-in rule. It is the same on every phone with the app, so a group has it agreed
 * without anyone having to set it: phones stay off to save battery, and everyone looks at the
 * same moment.
 */
export const CHECK_IN = 'Phones on at the top of every hour, for 5 minutes.';

/** The people in the plan this phone can text: everyone but the person holding it. */
export function groupPhones(f = getFamily()): string[] {
  return f.members.map((m) => m.phone.trim()).filter(Boolean);
}

const clock = (d: Date) => {
  const h = d.getHours();
  const m = d.getMinutes();
  return `${h % 12 || 12}:${m < 10 ? '0' : ''}${m} ${h < 12 ? 'AM' : 'PM'}`;
};

/**
 * One short text for the whole group: I'm OK, the time, where I'm headed, and a map link to
 * where I am now. The time is written out because a text can arrive hours after it was sent.
 */
export function tellText(p: {
  f?: FamilyPlan;
  why: 'leave' | 'no-signal';
  /** Where they are going, in words. Empty means staying where they are. */
  to: string;
  /** The pin of the place they are going, when it has one. */
  toPin?: Pin;
  here?: Pin;
  at?: Date;
}): string {
  const f = p.f ?? getFamily();
  const first = f.self?.name.trim().split(/\s+/)[0] ?? '';
  const time = clock(p.at ?? new Date());
  const to = p.to.trim();
  const move =
    p.why === 'leave'
      ? `I’m leaving home now${to ? ` and heading to ${to}` : ''}.`
      : to
        ? `Signal is bad here, so I may not answer. I’m heading to ${to}.`
        : 'Signal is bad here, so I may not answer. I’m staying where I am.';
  // Each spot goes as plain numbers and as a link. The numbers need no data to read, work in
  // any map, and can be read out loud on a call.
  const nums = (pin: Pin) => `${pin.lat.toFixed(5)}, ${pin.lon.toFixed(5)}`;
  const link = (pin: Pin, name: string) =>
    `https://maps.apple.com/?ll=${pin.lat.toFixed(5)},${pin.lon.toFixed(5)}&q=${encodeURIComponent(name)}`;
  const goal = to && p.toPin ? `\nWhere I’m going (${nums(p.toPin)}): ${link(p.toPin, to)}` : '';
  const spot = p.here
    ? `\nWhere I am right now (${nums(p.here)}): ${link(p.here, first || 'Here')}`
    : '';
  return (
    `${first ? `This is ${first}. ` : ''}I’m OK. It’s ${time}. ${move}${goal}${spot}\n` +
    'I’ll turn my phone on at the top of every hour to look for you.'
  );
}
