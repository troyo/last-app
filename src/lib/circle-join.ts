// Someone who was invited may not have the app yet. This finds their invite again on the first
// open: from the link that opened the app, or from the one the web page copied for them.
import * as Clipboard from 'expo-clipboard';

const IN_LINK = /trylastapp\.com\/p\/?(?:\?[^#\s]*)?#([A-Za-z0-9_-]{16})(?![A-Za-z0-9_-])/;
/** The key inside an invite link, or null. The words around it don't matter. */
export const keyIn = (text: string) => IN_LINK.exec(text)?.[1] ?? null;

let key: string | null = null;
let copied = false;

/** An invite was opened before setup was done. It waits here until they've agreed to the terms. */
export const holdInvite = (k: string) => void (key = k);

/**
 * Whether something that looks like a link was copied. iPhone answers this without its "allow
 * paste?" question, and never says what the link is.
 */
export async function lookForInvite() {
  try {
    copied = await Clipboard.hasUrlAsync();
  } catch {
    copied = false;
  }
}

/** Where a new person should go before the rest of setup, once. */
export function inviteWaiting(): string | null {
  if (key) return `/circle/join?first=1&k=${key}`;
  return copied ? '/circle/join?first=1' : null;
}
export function inviteDone() {
  key = null;
  copied = false;
}
