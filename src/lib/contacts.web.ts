// Browser stand-in for the phone's address book, used ONLY for previewing the app in a web
// browser during development. These people are made up. Phones use contacts.ts.

export type Person = { id: string; name: string; phone: string };
export type ContactsResult =
  | { ok: true; people: Person[] }
  | { ok: false; why: 'denied' | 'unavailable' };

const SAMPLE: Person[] = [
  ['Aunt Carmen', '404-555-0119'],
  ['Daniel Alvarez', '305-555-0142'],
  ['Grandma Rosa', '305-555-0108'],
  ['Marcus (next door)', '305-555-0163'],
  ['Rosa Pineda', '305-555-0177'],
  ['Sofia Alvarez', '305-555-0150'],
  ['Uncle Ben', '786-555-0121'],
  ['Simon', '305-555-0101'],
  ['Nik', '305-555-0102'],
  ['Tony', '305-555-0103'],
  ['Valerie', '305-555-0104'],
  ['Zoe', '305-555-0105'],
].map(([name, phone], i) => ({ id: String(i), name, phone }));

export const loadContacts = async (): Promise<ContactsResult> => ({ ok: true, people: SAMPLE });
// Pretends the text was sent, and keeps what would have gone out so the preview can be checked.
export const textPeople = async (phones: string[], message: string) => {
  const w = globalThis as {
    __texts?: { phones: string[]; message: string }[];
    /** Closes the text without sending it after this many. */
    __close?: number;
  };
  if (w.__close !== undefined && (w.__texts?.length ?? 0) >= w.__close) return false;
  (w.__texts ??= []).push({ phones, message });
  return true;
};
