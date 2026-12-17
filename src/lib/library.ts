// Everything that touches the phone's storage lives here:
// where files go, which pack is installed, the catalog, and the download loop.

import {
  Catalog,
  DEMO_CATALOG,
  Download,
  downloadsForPack,
  getCatalog,
  ENGLISH_RULE,
  isValidCatalog,
  Item,
  itemsForPack,
  PackId,
  setCatalog,
} from './catalog';
import { frameBundle, pageFrom } from './bundle-split';
import { CATALOG_URL } from './config';
import type { DownloadTask } from './fs';
import { Platform } from 'react-native';
import { Directory, File, Paths } from './fs';

const ROOT = new Directory(Paths.document, 'library');
const STATE_FILE = new File(Paths.document, 'library-state.json');
const CATALOG_FILE = new File(Paths.document, 'catalog.json');
const CATALOG_TAG = new File(Paths.document, 'catalog.tag');
// Which guides in the saved catalog failed the English check, so it isn't run again on
// every launch (it took most of the time of loading the list). `of` names the exact list
// and rule it was worked out for; anything else and the check simply runs again.
const CATALOG_CHECKED = new File(Paths.document, 'catalog-checked.json');
const checkedKey = (c: Catalog, chars: number) =>
  `${ENGLISH_RULE}:${c.version}:${c.generated ?? ''}:${c.items.length}:${chars}`;
function rememberChecked(of: string, hidden: string[]) {
  try {
    CATALOG_CHECKED.writeSync(JSON.stringify({ of, hidden }));
  } catch {
    // not worth interrupting anyone over: the check just runs again next time
  }
}
function recallChecked(of: string): string[] | undefined {
  try {
    if (!CATALOG_CHECKED.exists) return undefined;
    const saved = JSON.parse(CATALOG_CHECKED.textSync());
    if (saved?.of !== of || !Array.isArray(saved.hidden)) return undefined;
    return saved.hidden.every((id: unknown) => typeof id === 'string') ? saved.hidden : undefined;
  } catch {
    return undefined;
  }
}

export type LibraryState = {
  pack: PackId | null; // the pack the user chose
  complete: boolean; // true once every file in that pack is on the phone
  // True while a download is under way. Still true at launch means the app was closed part
  // way (by the person or by the phone), so it carries on by itself.
  running?: boolean;
};

const EXT: Record<Item['type'], string> = {
  article: 'html',
  pdf: 'pdf',
  video: 'mp4',
};

export function fileFor(item: Item): File {
  return new File(ROOT, `${item.id}.${EXT[item.type]}`);
}

// Asking the phone "is this file there?" thousands of times makes every screen slow, so the
// folder is listed once and remembered. Anything that adds or removes files calls forgetFiles().
let names: Set<string> | null = null;

// Every guide's file name is made of plain letters, numbers and dashes, so its name is known
// without building a File (which is a round trip into the phone's storage code each time).
// Screens ask this for thousands of guides at once: lists, search, counts.
const PLAIN_NAME = /^[A-Za-z0-9_-][A-Za-z0-9._-]*$/;

// Listing the folder as plain addresses is one trip to the phone's storage. (The ordinary
// list() makes a full File object for every one of thousands of guides, just to read its name.)
type Listed = { uri: string };
function listNames(): Set<string> {
  const out = new Set<string>();
  const quick = (ROOT as unknown as { listAsRecords?: () => Listed[] }).listAsRecords;
  if (typeof quick !== 'function') {
    for (const entry of ROOT.list()) out.add(entry.name);
    return out;
  }
  for (const { uri } of quick.call(ROOT)) {
    const tail = uri.slice(uri.lastIndexOf('/') + 1);
    // A plain name is the end of its address. Anything unusual (a folder, odd letters)
    // is read the careful way.
    out.add(tail && PLAIN_NAME.test(tail) ? tail : Paths.basename(uri));
  }
  return out;
}

function hasName(name: string): boolean {
  if (!names) {
    try {
      names = ROOT.exists ? listNames() : new Set();
    } catch {
      // an unreadable folder counts as empty
      names = new Set();
    }
  }
  return names.has(name);
}
const onPhone = (file: File): boolean => hasName(file.name);
/** Call after files are added or removed, so the next check looks at the phone again. */
export function forgetFiles() {
  names = null;
}

export function isDownloaded(item: Item): boolean {
  const name = `${item.id}.${EXT[item.type]}`;
  return PLAIN_NAME.test(name) ? hasName(name) : onPhone(fileFor(item));
}

// A small marker file says "this download finished and was unpacked".
//
// The marker is named after the file's fingerprint, not just its name. When the library is
// rebuilt, a bundle can keep its name but hold new guides; a marker by name alone would call
// that "already saved" and the new guides would never arrive.
const markerName = (d: Download) =>
  d.sha256 ? `${d.id}.${d.sha256.slice(0, 12)}.done` : `${d.id}.done`;
const markerFor = (d: Download) => new File(ROOT, markerName(d));
// Markers written before fingerprints were used.
const oldMarkerName = (d: Download) => `${d.id}.done`;
const oldMarkerFor = (d: Download) => new File(ROOT, oldMarkerName(d));
/** Is this marker on the phone? Looked up by name when the name is plain (see isDownloaded). */
const hasMarker = (name: string, file: (d: Download) => File, d: Download) =>
  PLAIN_NAME.test(name) ? hasName(name) : onPhone(file(d));

let byDownload: { of: Catalog; map: Map<string, Item[]> } | null = null;
function itemsIn(d: Download): Item[] {
  const cat = getCatalog();
  if (!byDownload || byDownload.of !== cat) {
    const map = new Map<string, Item[]>();
    for (const i of cat.items) {
      const list = map.get(i.download);
      if (list) list.push(i);
      else map.set(i.download, [i]);
    }
    byDownload = { of: cat, map };
  }
  return byDownload.map.get(d.id) ?? [];
}

function isDownloadDone(d: Download): boolean {
  if (hasMarker(markerName(d), markerFor, d)) return true;
  // An older marker only counts if every guide it should hold is really on the phone.
  return hasMarker(oldMarkerName(d), oldMarkerFor, d) && itemsIn(d).every(isDownloaded);
}

// ---------- Saved state ----------

export function readState(): LibraryState {
  try {
    if (STATE_FILE.exists) return JSON.parse(STATE_FILE.textSync());
  } catch {
    // corrupted state file: fall through to the default
  }
  return { pack: null, complete: false };
}

export function writeState(state: LibraryState) {
  STATE_FILE.writeSync(JSON.stringify(state));
}

// ---------- Catalog ----------

/** Use the catalog saved on the phone (if any). Call once at startup. */
export function loadSavedCatalog(): Catalog {
  try {
    if (CATALOG_FILE.exists) {
      const text = CATALOG_FILE.textSync();
      const c = JSON.parse(text);
      if (isValidCatalog(c)) {
        const of = checkedKey(c, text.length);
        const known = recallChecked(of);
        const hidden = setCatalog(c, known);
        if (!known) rememberChecked(of, hidden);
      }
    }
  } catch {
    // ignore: keep the built-in demo catalog
  }
  return getCatalog();
}

/**
 * Try to get the newest published catalog. Needs internet; quietly does
 * nothing without it. Returns true if a newer catalog was saved.
 */
export async function refreshCatalog(): Promise<boolean> {
  try {
    const cur = getCatalog();
    // The list is big (over 1 MB). Tell the server which copy we hold, so it
    // only sends the list again when there is a newer one.
    let tag = '';
    try {
      if (cur !== DEMO_CATALOG && CATALOG_TAG.exists) tag = CATALOG_TAG.textSync();
    } catch {}
    const res = await fetch(CATALOG_URL, {
      cache: 'no-store',
      headers: tag ? { 'If-None-Match': tag } : undefined,
    });
    if (res.status === 304) return false; // nothing new
    if (!res.ok) return false;
    const c = await res.json();
    if (!isValidCatalog(c)) return false;
    try {
      const fresh = res.headers.get('etag');
      if (fresh) CATALOG_TAG.writeSync(fresh);
    } catch {}
    if (cur !== DEMO_CATALOG && cur.generated && c.generated && c.generated <= cur.generated) {
      return false; // already have this one
    }
    const text = JSON.stringify(c);
    CATALOG_FILE.writeSync(text);
    rememberChecked(checkedKey(c, text.length), setCatalog(c));
    return true;
  } catch {
    return false;
  }
}

// ---------- Space ----------

export function freeSpaceBytes(): number {
  try {
    return Number(Paths.availableDiskSpace); // may be a BigInt on iOS
  } catch {
    return Number.POSITIVE_INFINITY; // not available on web
  }
}

/** How many bytes still need downloading to finish this pack. */
export function remainingBytes(pack: PackId): number {
  return downloadsForPack(pack)
    .filter((d) => !isDownloadDone(d))
    .reduce((s, d) => s + d.bytes, 0);
}

/** Delete every file not in the given pack (or everything, if null). */
export function removeExtras(keep: PackId | null) {
  const keepNames = new Set<string>();
  if (keep) {
    for (const i of itemsForPack(keep)) keepNames.add(fileFor(i).name);
    for (const d of downloadsForPack(keep)) {
      keepNames.add(markerFor(d).name);
      keepNames.add(oldMarkerFor(d).name);
    }
  }
  if (!ROOT.exists) return;
  for (const entry of ROOT.list()) {
    if (entry instanceof File && !keepNames.has(entry.name)) entry.delete();
  }
  forgetFiles();
}

// ---------- Downloading ----------

export type Progress = {
  doneItems: number; // finished downloads
  totalItems: number; // downloads in the pack
  currentTitle: string | null;
  currentBytes: number; // bytes of the current file
  currentTotal: number;
  doneBytes: number; // size of the finished downloads
  totalBytes: number; // size of the whole pack
  failed: string[]; // downloads that failed this run (will retry next time)
};

/** Web pages expect to load styles and images online. Strip those so the
 *  saved page is small, private, and renders cleanly with no internet. */
function cleanArticleHtml(html: string): string {
  // Keep only what's inside <body>; the app adds its own page wrapper.
  const body = html.match(/<body[^>]*>([\s\S]*)<\/body>/i);
  return (body ? body[1] : html)
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<link[^>]*>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<img[^>]*>/gi, '')
    .replace(/<figure[\s\S]*?<\/figure>/gi, '');
}

/**
 * Put one finished download in place: split a bundle into one file per guide, or move a PDF
 * to its name. `fromApp` files ship inside the app itself, so they are read and copied, never
 * moved or deleted.
 */
/** Hand the thread back for a moment so the screen can redraw and taps are heard. */
export const breathe = () => new Promise<void>((done) => setTimeout(done, 0));

/**
 * Breathes only when some real work has been done since the last breath (about half a
 * frame), so thousands of small steps don't each wait for the next frame.
 */
function takeBreaths(everyMs = 8) {
  let last = Date.now();
  return async () => {
    if (Date.now() - last < everyMs) return;
    await breathe();
    last = Date.now();
  };
}

async function unpack(d: Download, src: File, mine: Item[], fromApp: boolean) {
  if (d.kind === 'bundle') {
    // One JSON file holding many cleaned articles: split it into one
    // file per article so reading never has to load the whole bundle.
    const text = await src.text();
    await breathe();
    // Take the guides out one at a time, so the app never freezes on one giant read. If the
    // file isn't shaped the way we expect, read it whole, the way it always was.
    let page: (id: string) => string | undefined;
    const rest = takeBreaths();
    try {
      const frames = await frameBundle(text, rest);
      page = (id) => pageFrom(text, frames, id);
    } catch {
      const bundle: Record<string, string> = JSON.parse(text);
      page = (id) => bundle[id];
    }
    for (const item of mine) {
      const html = page(item.id);
      if (html !== undefined) await fileFor(item).write(html);
      // Reading and writing guides holds the app's one thread. Let the screen draw and taps
      // land whenever a little work has been done, so the app never looks frozen.
      await rest();
    }
    if (!fromApp) src.delete();
  } else if (d.kind === 'html') {
    await fileFor(mine[0]).write(cleanArticleHtml(await src.text()));
    if (!fromApp) src.delete();
  } else {
    const dest = fileFor(mine[0]);
    if (dest.exists) dest.delete();
    if (fromApp) await src.copy(dest);
    else await src.move(dest);
  }
  markerFor(d).writeSync('ok');
  forgetFiles();
}

/** True once this download is on the phone and unpacked. */
export const isSaved = (d: Download) => isDownloadDone(d);

/** Unpack a download that shipped inside the app (the free pack), as if it had been fetched. */
export async function unpackFromApp(d: Download, src: File) {
  if (!ROOT.exists) ROOT.create({ intermediates: true });
  await unpack(d, src, itemsIn(d), true);
}

/** Use a catalog that shipped inside the app, unless the phone already has a newer one. */
export function adoptCatalog(c: Catalog): boolean {
  const cur = getCatalog();
  if (!isValidCatalog(c)) return false;
  if (cur !== DEMO_CATALOG && cur.generated && c.generated && cur.generated >= c.generated) {
    return false;
  }
  try {
    CATALOG_FILE.writeSync(JSON.stringify(c));
  } catch {
    // still use it for this run
  }
  setCatalog(c);
  return true;
}

/** A friendly name for the progress bar. */
function labelFor(d: Download, items: Item[]): string {
  const inside = items.filter((i) => i.download === d.id);
  if (d.kind === 'bundle') return `${inside.length} guides`;
  return inside[0]?.title ?? d.id;
}

/**
 * How many files download at once. On iPhone every file is handed to the system's background
 * downloader up front: iOS keeps fetching them while the app is in the background (switching
 * apps, locking the phone), and the app just puts them away when it's back. Android runs the
 * downloads itself, so a few at a time is plenty.
 */
const AT_ONCE = Platform.OS === 'ios' ? Infinity : 3;

/**
 * Download everything in a pack that isn't on the phone yet.
 * Safe to stop and start again: finished downloads are skipped.
 */
export async function downloadPack(
  pack: PackId,
  onProgress: (p: Progress) => void,
  shouldStop: () => boolean,
  onTasks?: (tasks: DownloadTask[]) => void,
): Promise<{ finished: boolean; failed: string[] }> {
  if (!ROOT.exists) ROOT.create({ intermediates: true });
  writeState({ pack, complete: false, running: true });
  forgetFiles();

  const downloads = downloadsForPack(pack);
  const items = itemsForPack(pack);
  const failed: string[] = [];
  const todo = downloads.filter((d) => !isDownloadDone(d));
  let done = downloads.length - todo.length;
  let doneBytes = downloads.filter(isDownloadDone).reduce((n, d) => n + d.bytes, 0);
  const totalBytes = downloads.reduce((n, d) => n + d.bytes, 0);
  // Bytes so far of each file still coming down, and the newest file to show by name.
  const inFlight = new Map<string, number>();
  const active = new Set<DownloadTask>();
  let title: string | null = null;
  const report = () => {
    let cur = 0;
    inFlight.forEach((n) => (cur += n));
    onProgress({
      doneItems: done,
      totalItems: downloads.length,
      currentTitle: title,
      currentBytes: cur,
      currentTotal: 0,
      doneBytes,
      totalBytes,
      failed: [...failed],
    });
  };
  report();

  // Files arrive in any order, but are unpacked one at a time so the phone never has to
  // hold two big ones in memory at once.
  let unpacking: Promise<void> = Promise.resolve();
  const putAway = (d: Download, partial: File) =>
    (unpacking = unpacking
      .catch(() => {}) // one bad file must not block the rest
      .then(async () => {
        if (d.sha256) {
          const hash = await partial.digest('SHA-256');
          if (hash.toLowerCase() !== d.sha256.toLowerCase()) {
            throw new Error('File check failed (download was damaged)');
          }
        }
        await unpack(
          d,
          partial,
          items.filter((i) => i.download === d.id),
          false,
        );
      }));

  async function one(d: Download) {
    const label = labelFor(d, items);
    // Download to a temporary name first so a half-finished file is never
    // mistaken for a finished one.
    const partial = new File(ROOT, `${d.id}.part`);
    let task: DownloadTask | null = null;
    try {
      if (partial.exists) partial.delete();
      inFlight.set(d.id, 0);
      task = File.createDownloadTask(d.url, partial, {
        sessionType: 'background',
        onProgress: ({ bytesWritten }) => {
          try {
            // On iOS these arrive as BigInt, which crashes ordinary maths
            // (Math.round etc.), so turn them into plain numbers first.
            inFlight.set(d.id, Math.min(Number(bytesWritten), d.bytes));
            title = label;
            report();
          } catch {
            // a progress hiccup must never stop the download
          }
        },
      });
      active.add(task);
      onTasks?.([...active]);
      const result = await task.downloadAsync();
      active.delete(task);
      onTasks?.([...active]);
      if (!result || shouldStop()) {
        // cancelled because the user tapped Pause
        inFlight.delete(d.id);
        if (partial.exists) partial.delete();
        return;
      }
      await putAway(d, partial);
      inFlight.delete(d.id);
      done++;
      doneBytes += d.bytes;
      title = label;
      report();
    } catch {
      if (task) active.delete(task);
      onTasks?.([...active]);
      inFlight.delete(d.id);
      if (partial.exists) partial.delete();
      if (!shouldStop()) failed.push(label);
      report();
    }
  }

  // Start up to AT_ONCE downloads; each worker takes the next file when it finishes one.
  const queue = [...todo];
  const worker = async () => {
    for (let d = queue.shift(); d; d = queue.shift()) {
      if (shouldStop()) return;
      await one(d);
    }
  };
  await Promise.all(Array.from({ length: Math.min(AT_ONCE, queue.length) }, worker));
  await unpacking.catch(() => {});
  onTasks?.([]);

  forgetFiles();
  if (shouldStop()) {
    writeState({ pack, complete: false });
    return { finished: false, failed };
  }
  const finished = failed.length === 0 && downloads.every(isDownloadDone);
  writeState({ pack, complete: finished });
  return { finished, failed };
}
