// "How we find each other": the family plan for when phones don't work.
// Who is in it, where each person usually is, and two places to meet. On this phone only.
import { deflateSync, inflateSync } from 'fflate';
import { nearName } from './area-names';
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
  /**
   * The short invite link's two halves (see plan-share.ts): the code the locked copy sits under
   * on our server, and the key that opens it. The key never leaves the phones in the group.
   */
  share?: { code: string; key: string };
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
      ? named({ ...BLANK, ...(JSON.parse(FILE.textSync()) as Partial<FamilyPlan>) })
      : BLANK;
  } catch {
    cache = BLANK;
  }
  return cache;
}

/**
 * Earlier builds called any place pinned from GPS "Pinned spot", which told nobody anything.
 * Those get the name of the nearest town instead. Only the words change, never the pin.
 */
const OLD_NAME = 'Pinned spot';
function named(f: FamilyPlan): FamilyPlan {
  const fix = (text: string | undefined, pin?: { lat?: number; lon?: number }) =>
    text?.trim() === OLD_NAME && hasPin(pin) ? nearName(pin.lat, pin.lon) : text;
  const person = (m: Member): Member => ({ ...m, id: safeId(m.id), home: fix(m.home, m) });
  const ids = (list?: string[]) => list?.map(safeId);
  return {
    ...f,
    ...(f.owner ? { owner: safeId(f.owner) } : {}),
    ...(f.gone ? { gone: ids(f.gone) } : {}),
    ...(f.admins ? { admins: ids(f.admins) } : {}),
    near: fix(f.near, f.nearPin) ?? '',
    far: fix(f.far, f.farPin) ?? '',
    self: f.self ? person(f.self) : f.self,
    members: f.members.map(person),
  };
}

const PLACE_KEYS = ['near', 'far', 'awayName', 'awayPhone', 'nearPin', 'farPin'] as const;

export function saveFamily(change: Partial<FamilyPlan>): FamilyPlan {
  const was = getFamily();
  // A change to the meeting places is stamped, so the newer places win when plans are joined.
  const moved =
    change.placesAt === undefined && PLACE_KEYS.some((k) => k in change && change[k] !== was[k]);
  // A plan joined from an older build can still carry the old name: fix it on the way in.
  cache = named({
    ...was,
    ...change,
    ...(moved ? { placesAt: Date.now() } : {}),
    id: change.id ?? was.id ?? newMember().id,
  });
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

export function holdJoin(data: string, code = '', me = '', share?: { code: string; key: string }) {
  try {
    WAITING.writeSync(JSON.stringify({ data, code, me, k: share?.code, s: share?.key }));
  } catch {
    // they can tap the link again
  }
}

/** `k` and `s` are a short link's code and key, when that is what was opened. */
export function heldJoin(): {
  data: string;
  code: string;
  me: string;
  k: string;
  s: string;
} | null {
  try {
    if (!WAITING.exists) return null;
    const j = JSON.parse(WAITING.textSync()) as Record<string, string | undefined>;
    return j.data
      ? { data: j.data, code: j.code ?? '', me: j.me ?? '', k: j.k ?? '', s: j.s ?? '' }
      : null;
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

/**
 * A short id for someone picked from the phone's contacts. The contact's own id is long and
 * has characters a link can't carry, and it should never leave this phone: this is a
 * scrambled, link-safe stand-in that is the same every time for the same contact.
 */
export function contactMemberId(contactId: string): string {
  let a = 0x811c9dc5;
  let b = 0x1b873593;
  for (let i = 0; i < contactId.length; i++) {
    const c = contactId.charCodeAt(i);
    a = Math.imul(a ^ c, 0x01000193) >>> 0;
    b = Math.imul(b ^ c, 0x85ebca6b) >>> 0;
  }
  return `c${a.toString(36)}${(b % 1296).toString(36)}`;
}

const SAFE_ID = /^[A-Za-z0-9_-]{1,24}$/;
/** Any id made before ids were kept link-safe is swapped for a safe one. */
const safeId = (id: string) =>
  SAFE_ID.test(id) ? id : contactMemberId(id.startsWith('c-') ? id.slice(2) : id);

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
/**
 * Deletes the whole group from this phone: people, homes, meeting places, the lot. There is
 * no server, so it can't reach into other phones; theirs keep their own copy until they
 * delete it too. Nothing here can be brought back.
 */
export function deleteGroup(): FamilyPlan {
  cache = { ...BLANK, asked: true, id: newMember().id };
  return saveFamily({});
}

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
    ? `${first}, I updated our emergency plan on Last App. Tap to see the latest and check your home is right:\n${link}`
    : `${first}, ${INVITE_WORDS}${link}`;
}

// The words of a text never carry the plan itself (Troy, 2026-12-14): no homes, no list of
// people. They say what Last App is, why it helps, and how to join; the plan opens in the app.
// What does go along is a picture of the meeting place pinned on a map (Troy, 2026-12-16),
// added where the text is sent (components/PlanPicture.tsx).
const INVITE_WORDS =
  'I added you to our emergency plan on Last App, an emergency app that works with no signal. If phones go down, it shows us where to find each other. Tap to join:\n';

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

const clip = (s: unknown, max = 80) => String(s ?? '').slice(0, max);

// The link has to stay short: a long one gets cut by Messages and then nobody can join.
// So the plan is written as a bare list (no key names), times are whole minutes, pins are
// whole numbers, long addresses are trimmed when a pin already says where, and the result is
// squeezed (deflate) before it becomes link letters. A squeezed link starts with "2".
// Links made before that ("v1", readable JSON) still open.

/** What a v1 link carried. Read only. */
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

const MIN = 60000;
const mins = (ms?: number) => (ms ? Math.floor(ms / MIN) : 0);
const E5 = (n: number) => Math.round(n * 1e5); // about a yard
const E4 = (n: number) => Math.round(n * 1e4); // about a house
/** With a pin saying where, the words only need the first part: "88 Pine St", not the zip. */
const brief = (text: string | undefined, pinned: boolean, parts = 1) => {
  const t = (text ?? '').trim();
  if (!pinned || t.startsWith('Near ')) return t.slice(0, 80);
  return t.split(',').slice(0, parts).join(',').trim().slice(0, 48);
};

export function bytesToLink(b: Uint8Array): string {
  let out = '';
  for (let i = 0; i < b.length; i += 3) {
    const n = (b[i] << 16) | ((b[i + 1] ?? 0) << 8) | (b[i + 2] ?? 0);
    out += B64[(n >> 18) & 63] + B64[(n >> 12) & 63];
    if (i + 1 < b.length) out += B64[(n >> 6) & 63];
    if (i + 2 < b.length) out += B64[n & 63];
  }
  return out;
}

export function linkToBytes(data: string): Uint8Array {
  const v = [...data].map((c) => B64.indexOf(c));
  if (v.some((x) => x < 0)) throw new Error('bad link');
  const out: number[] = [];
  for (let i = 0; i < v.length; i += 4) {
    const n = (v[i] << 18) | ((v[i + 1] ?? 0) << 12) | ((v[i + 2] ?? 0) << 6) | (v[i + 3] ?? 0);
    out.push(...[(n >> 16) & 255, (n >> 8) & 255, n & 255].slice(0, Math.max(0, v.length - i - 1)));
  }
  return Uint8Array.from(out);
}

/** The plan as link data. The sender goes in as one of the people. No phone numbers of theirs. */
export function encodePlan(f: FamilyPlan): string {
  const np = hasPin(f.nearPin) ? [E5(f.nearPin.lat), E5(f.nearPin.lon)] : 0;
  const rp = hasPin(f.farPin) ? [E5(f.farPin.lat), E5(f.farPin.lon)] : 0;
  const list = [
    f.id ?? '',
    f.self?.name.trim() ?? '',
    f.name?.trim() ?? '',
    brief(f.near, !!np, 2),
    brief(f.far, !!rp, 2),
    f.awayName.trim(),
    f.awayPhone.trim(),
    np,
    rp,
    mins(f.placesAt),
    f.owner ?? f.self?.id ?? '',
    (f.gone ?? []).slice(-8),
    (f.admins ?? []).slice(-12),
    mins(f.metaAt),
    everyone(f)
      .slice(0, 12)
      .map((m) => [
        m.id,
        m.name.trim(),
        brief(m.home, hasPin(m)),
        hasPin(m) ? [E4(m.lat), E4(m.lon)] : 0,
        mins(m.at),
        m.joined || m.id === f.self?.id ? 1 : 0,
      ]),
  ];
  return (
    '2' + bytesToLink(deflateSync(Uint8Array.from(toBytes(JSON.stringify(list))), { level: 9 }))
  );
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

const asPin = (l: unknown, scale = 1): Pin | undefined => {
  if (!Array.isArray(l)) return undefined;
  const lat = Number(l[0]) / scale;
  const lon = Number(l[1]) / scale;
  return Number.isFinite(lat) && Number.isFinite(lon) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180
    ? { lat, lon }
    : undefined;
};

/** A squeezed (v2) link, opened back into the shape a v1 link had. */
function openV2(data: string): Partial<Wire> & { scaled: true } {
  const raw = inflateSync(linkToBytes(data.slice(1)));
  if (raw.length > 20000) throw new Error('too big');
  let esc = '';
  for (const x of raw) esc += '%' + x.toString(16).padStart(2, '0');
  const l = JSON.parse(decodeURIComponent(esc)) as unknown[];
  if (!Array.isArray(l) || !Array.isArray(l[14])) throw new Error('bad link');
  const pin = (v: unknown, s: number) => {
    const p = asPin(v, s);
    return p ? ([p.lat, p.lon] as [number, number]) : undefined;
  };
  return {
    scaled: true,
    v: 1,
    i: String(l[0] ?? ''),
    f: String(l[1] ?? ''),
    g: String(l[2] ?? ''),
    n: String(l[3] ?? ''),
    r: String(l[4] ?? ''),
    an: String(l[5] ?? ''),
    ap: String(l[6] ?? ''),
    np: pin(l[7], 1e5),
    rp: pin(l[8], 1e5),
    pa: (Number(l[9]) || 0) * MIN,
    o: String(l[10] ?? ''),
    x: Array.isArray(l[11]) ? l[11].map(String) : [],
    ad: Array.isArray(l[12]) ? l[12].map(String) : [],
    ma: (Number(l[13]) || 0) * MIN,
    p: (l[14] as unknown[]).filter(Array.isArray).map((p) => ({
      i: p[0] as string,
      n: p[1] as string,
      h: String(p[2] ?? ''),
      l: pin(p[3], 1e4),
      a: (Number(p[4]) || 0) * MIN,
      ...(p[5] === 1 ? { j: 1 as const } : {}),
    })),
  };
}

/** Read link data. Null for anything that isn't a plan; never throws. Trusts nothing in it. */
export function decodePlan(data: string): Incoming | null {
  try {
    const d = data.trim();
    const w = d.startsWith('2') ? openV2(d) : (JSON.parse(unpack(d)) as Partial<Wire>);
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
      awayName: clip(w.an, 200),
      awayPhone: clip(w.ap, 200),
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
    // A different plan has its own short link: the old plan's code and key must not follow it.
    ...(same ? {} : { share: undefined }),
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

/**
 * The text that carries a plan link. It never lists the plan (meeting places, homes, people):
 * only what the app is, why it helps and how to join. `update` is for people already in it.
 */
export function planAsText(appLink: string, link = '', update = false): string {
  if (!link)
    return `Our emergency plan is on Last App, an emergency app that works with no signal. Get it here: ${appLink}`;
  return update
    ? `I updated our emergency plan on Last App. Tap to get the latest on your phone:\n${link}`
    : `${INVITE_WORDS}${link}`;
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
  /** The link that opens the group's plan in the app. */
  planLink?: string;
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
    'I’ll turn my phone on at the top of every hour to look for you.' +
    (p.planLink ? `\nOur plan, in Last App: ${p.planLink}` : '')
  );
}
