// One-tap invites (Troy, 2026-12-20: "one-click tap to invite your friends without ever having
// to actually send the text yourself"). Our server texts each person their own invite from
// Last App's number, with the sender's first name in it (server/api/text.js).
//
// It is an extra, never the only way: when texting isn't set up, there is no internet, a number
// isn't one the server can text, or a limit is hit, the app opens the phone's own Messages for
// that person exactly as before. The server decides the words; this only sends two first names,
// the phone number and the link.

import { PLAN_SHORT_PAGE, PLAN_TEXT_URL } from './config';
import { getFamily, Member } from './family';
import { installId } from './friend-codes';
import { linkMaker } from './plan-share';

const WAIT_MS = 15000;
let on = false;
let asked = 0;

/** What this phone last heard: can the server text invites right now? */
export const textingOn = () => on;

/** Ask the server whether one-tap invites are set up. Quiet; at most every 10 minutes. */
export async function checkTexting(): Promise<boolean> {
  if (Date.now() - asked < 10 * 60 * 1000) return on;
  asked = Date.now();
  try {
    const res = await fetch(PLAN_TEXT_URL);
    on = res.ok && (await res.json())?.on === true;
  } catch {
    on = false;
  }
  return on;
}

/**
 * Have the server text these people their invites. Returns the ids of the people it texted.
 * Everyone else (and everyone, if this comes back empty) still needs the phone's own Messages.
 */
export async function textInvites(members: Member[]): Promise<string[]> {
  const f = getFamily();
  const from = f.self?.name.trim() ?? '';
  const people = members.filter((m) => m.name.trim() && m.phone.trim()).slice(0, 12);
  if (!on || !from || !people.length) return [];
  try {
    const link = await linkMaker();
    // Only the short link can go this way: the server checks it against the parked plan.
    if (!link().startsWith(`${PLAN_SHORT_PAGE}#`)) return [];
    const stop = new AbortController();
    const timer = setTimeout(() => stop.abort(), WAIT_MS);
    try {
      const res = await fetch(PLAN_TEXT_URL, {
        method: 'POST',
        signal: stop.signal,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: installId(),
          from,
          to: people.map((m) => ({ n: m.name.trim(), p: m.phone.trim(), l: link(m.id) })),
        }),
      });
      if (res.status === 503) on = false;
      if (!res.ok) return [];
      const j = (await res.json()) as { results?: { ok?: boolean }[] };
      return people.filter((_, i) => j.results?.[i]?.ok === true).map((m) => m.id);
    } finally {
      clearTimeout(timer);
    }
  } catch {
    return [];
  }
}
