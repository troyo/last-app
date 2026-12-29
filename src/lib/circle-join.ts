// Someone who was invited may not have the app yet. This finds their invite again on the first
// open: from the link that opened the app, or from the one the web page copied for them.
import * as Clipboard from 'expo-clipboard';
import { File, Paths } from './fs';

const IN_LINK = /trylastapp\.com\/p\/?(?:\?[^#\s]*)?#([A-Za-z0-9_-]{16})(?![A-Za-z0-9_-])/;
/** The key inside an invite link, or null. The words around it don't matter. */
export const keyIn = (text: string) => IN_LINK.exec(text)?.[1] ?? null;

let key: string | null = null;
// Kept on the phone, because the app may be closed partway through setup.
const COPIED = new File(Paths.document, 'maybe-invited.json');
let copied: boolean | null = null;

function setCopied(yes: boolean) {
  copied = yes;
  try {
    if (yes) COPIED.writeSync('{}');
    else if (COPIED.exists) COPIED.delete();
  } catch {
    // worst case they aren't asked, or are asked once more
  }
}

/** An invite was opened before setup was done. It waits here until they've agreed to the terms. */
export const holdInvite = (k: string) => void (key = k);

/**
 * Whether something that looks like a link was copied. iPhone answers this without its "allow
 * paste?" question, and never says what the link is.
 */
export async function lookForInvite() {
  setCopied(await Clipboard.hasUrlAsync().catch(() => false));
}

/** Where someone who opened an invite should go before the rest of setup, once. */
export const inviteWaiting = () => (key ? `/circle/join?first=1&k=${key}` : null);

/**
 * Some link was copied, and it may be an invite. Most new people have one from somewhere else, so
 * they are only asked once setup is over, never on the way through it.
 */
export function maybeInvited(): boolean {
  if (copied === null)
    try {
      copied = COPIED.exists;
    } catch {
      copied = false;
    }
  return copied;
}
export function inviteDone() {
  key = null;
  setCopied(false);
}
