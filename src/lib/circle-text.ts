// Getting an invite to someone. If our server can text it for you, one tap sends them all
// (server/api/text.js). It is an extra, never the only way: when texting isn't set up, or a number
// isn't one it can text, the phone's own Messages opens with the words filled in.
import { trackUse } from './analytics';
import { Person, changePerson, firstName, getCircle } from './circle';
import { makeInvites } from './circle-share';
import { CIRCLE_TEXT_URL } from './config';
import { textPeople } from './contacts';
import { installId } from './friend-codes';

const WAIT_MS = 15000;
let on = false;
let asked = 0;

/** Asks the server whether it can text invites right now. Quiet; at most every 10 minutes. */
export async function checkTexting(): Promise<boolean> {
  if (Date.now() - asked < 10 * 60 * 1000) return on;
  asked = Date.now();
  try {
    const res = await fetch(CIRCLE_TEXT_URL);
    on = res.ok && (await res.json())?.on === true;
  } catch {
    on = false;
  }
  return on;
}
export const textingOn = () => on;

/** The words for the phone's own Messages. */
export const inviteWords = (to: string, link: string) =>
  `${firstName(to)}, join my trusted circle. If phones go down, we can still find each other: ${link}`;

type Ready = { person: Person; link: string };

/** Has the server text these. Returns the ids of the people it texted. */
async function byServer(list: Ready[]): Promise<Set<string>> {
  const able = list.filter((r) => r.person.phone);
  if (!on || !able.length) return new Set();
  const stop = new AbortController();
  const timer = setTimeout(() => stop.abort(), WAIT_MS);
  try {
    const res = await fetch(CIRCLE_TEXT_URL, {
      method: 'POST',
      signal: stop.signal,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: installId(),
        from: firstName(getCircle().name),
        to: able.map((r) => ({ n: firstName(r.person.name), p: r.person.phone, l: r.link })),
      }),
    });
    if (res.status === 503) on = false;
    if (!res.ok) return new Set();
    const { results } = (await res.json()) as { results?: { ok?: boolean }[] };
    return new Set(able.filter((_, i) => results?.[i]?.ok === true).map((r) => r.person.id));
  } catch {
    return new Set();
  } finally {
    clearTimeout(timer);
  }
}

export type Sent = { sent: Person[]; left: Person[]; why?: 'offline' };

/**
 * Invites these people, one text each. Whoever isn't sent one stays in the circle as "not invited
 * yet". `onEach` says whose text is up next, when they open one at a time in Messages.
 */
export async function invitePeople(ids: string[]): Promise<Sent> {
  const all = ids.map((id) => getCircle().people.find((p) => p.id === id)).filter((p) => !!p);
  await checkTexting();
  // The server takes 12 at a time, and so does this.
  const ready: Ready[] = [];
  for (let i = 0; i < ids.length; i += 12) ready.push(...(await makeInvites(ids.slice(i, i + 12))));
  if (!ready.length) return { sent: [], left: all, why: 'offline' };
  const done = new Set<string>();
  for (let i = 0; i < ready.length; i += 12)
    (await byServer(ready.slice(i, i + 12))).forEach((id) => done.add(id));
  for (const { person, link } of ready) {
    if (done.has(person.id) || !person.phone) continue;
    if (await textPeople([person.phone], inviteWords(person.name, link))) done.add(person.id);
    // They closed the text without sending: don't push the next one at them.
    else break;
  }
  for (const id of done) {
    changePerson(id, { state: 'sent' });
    trackUse('circle_invite_sent', {});
  }
  return { sent: all.filter((p) => done.has(p.id)), left: all.filter((p) => !done.has(p.id)) };
}
