// The phone's address book, for picking people instead of typing them.
// Read only when the person taps "Pick from my contacts" and says yes to the phone's question.
// Names and numbers stay on this phone: they are never sent to us.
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
 * Returns false when this phone can't text (an iPad, or an older app build).
 */
export async function textPeople(
  phones: string[],
  message: string,
  /** An image file to send with the words (the meeting place on a map). */
  picture?: string,
): Promise<boolean> {
  try {
    const sms = require('expo-sms') as Sms;
    if (!(await sms.isAvailableAsync())) return false;
    await sms.sendSMSAsync(
      phones,
      message,
      picture
        ? { attachments: { uri: picture, mimeType: 'image/png', filename: 'meeting-place.png' } }
        : undefined,
    );
    return true;
  } catch {
    return false;
  }
}
