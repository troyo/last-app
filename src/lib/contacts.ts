// The phone's address book, for picking people instead of typing them.
// Read only after they say yes to the phone's question. The list stays on this phone. Only the
// people someone picks go any further: a first name and a number, to text them their invite.
// Loaded carefully, so an app build from before this was added reports "not available".

export type Person = { id: string; name: string; phone: string };

type Legacy = typeof import('expo-contacts/legacy');
let mod: Legacy | null | undefined;
function contacts(): Legacy | null {
  if (mod === undefined) {
    try {
      mod = require('expo-contacts/legacy') as Legacy;
    } catch {
      mod = null;
    }
  }
  return mod;
}

export type ContactsResult =
  | { ok: true; people: Person[] }
  | { ok: false; why: 'denied' | 'unavailable' };

/** Asks the phone's permission question (the first time), then lists everyone with a number. */
export async function loadContacts(): Promise<ContactsResult> {
  const c = contacts();
  if (!c) return { ok: false, why: 'unavailable' };
  try {
    const perm = await c.requestPermissionsAsync();
    if (!perm.granted) return { ok: false, why: 'denied' };
    const { data } = await c.getContactsAsync({ fields: [c.Fields.PhoneNumbers] });
    const people: Person[] = [];
    for (const k of data) {
      const phone = k.phoneNumbers?.find((p) => p.number)?.number?.trim();
      const name = (k.name ?? '').trim();
      if (name && phone) people.push({ id: String(k.id ?? `${name}${phone}`), name, phone });
    }
    people.sort((a, b) => a.name.localeCompare(b.name));
    return { ok: true, people };
  } catch {
    return { ok: false, why: 'unavailable' };
  }
}

type Sms = typeof import('expo-sms');

/**
 * Opens the phone's own Messages screen, addressed to these numbers with the words filled in.
 * The person still taps Send: phones do not let an app send texts on its own.
 * False when they closed it without sending, or this phone can't text.
 */
export async function textPeople(phones: string[], message: string): Promise<boolean> {
  try {
    const sms = require('expo-sms') as Sms;
    if (!(await sms.isAvailableAsync())) return false;
    // Android can't tell whether it was sent, and says "unknown".
    return (await sms.sendSMSAsync(phones, message)).result !== 'cancelled';
  } catch {
    return false;
  }
}
