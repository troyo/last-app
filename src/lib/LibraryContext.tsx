// Shares "what's installed" and "what's downloading" with every screen.

import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { AppState } from 'react-native';
import type { DownloadTask } from './fs';
import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { trackUse } from './analytics';
import { PackId } from './catalog';
import { unpackFreePack } from './free-pack';
import { initPurchases, needsUnlock } from './purchases';
import { warmSearch } from './search';
import {
  downloadPack,
  LibraryState,
  loadSavedCatalog,
  refreshCatalog,
  Progress,
  readState,
  removeExtras,
  writeState,
} from './library';

type Ctx = {
  state: LibraryState;
  downloading: boolean;
  lastFailed: string[];
  start: (pack: PackId) => void;
  pause: () => void;
  removeAll: () => void;
  version: number; // bumps when files or the catalog change, so screens re-check
  checkForUpdates: () => Promise<boolean>;
};

// How long after launch the built-in free guides start unpacking: after the launch screen
// has gone and the first page is showing.
const FREE_PACK_DELAY_MS = 2500;

// Load the catalog saved on the phone before any screen renders.
loadSavedCatalog();
// Connect to the App Store / Google Play early, so an unfinished purchase is picked up.
initPurchases();

const LibraryContext = createContext<Ctx | null>(null);
// Download progress ticks several times a second. It lives on its own so only
// the progress bars redraw, not every screen that shows guides.
const ProgressContext = createContext<Progress | null>(null);

export function LibraryProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<LibraryState>(() => readState());
  const [downloading, setDownloading] = useState(false);
  const [progress, setProgress] = useState<Progress | null>(null);
  const [lastFailed, setLastFailed] = useState<string[]>([]);
  const [version, setVersion] = useState(0);
  const stopRef = useRef(false);
  const tasksRef = useRef<DownloadTask[]>([]);
  // True while the free guides that ship inside the app are being unpacked (first launch).
  const unpacking = useRef(true);

  // The free pack comes inside the app: put it in place right away, no internet needed.
  // Not during startup, though: unpacking is heavy work on the app's one thread, and on a
  // fresh install it kept the launch screen up for many seconds. Wait until the first
  // screen has been drawn and has had a moment to settle, then do it in small steps.
  useEffect(() => {
    const later = setTimeout(() => {
      unpackFreePack()
        .then((changed) => {
          if (!changed) return;
          setState(readState());
          setVersion((v) => v + 1);
        })
        .finally(() => (unpacking.current = false));
    }, FREE_PACK_DELAY_MS);
    return () => clearTimeout(later);
  }, []);

  const start = useCallback(
    async (pack: PackId) => {
      if (downloading || unpacking.current || needsUnlock(pack)) return; // paid packs need the unlock
      const before = readState();
      const carriedOn = before.pack === pack && !!before.running && !before.complete;
      trackUse('guides_download', { status: carriedOn ? 'carried_on' : 'started', pack });
      // Switching to a smaller pack? Free up the space right away.
      removeExtras(pack);
      stopRef.current = false;
      setDownloading(true);
      setLastFailed([]);
      setState({ pack, complete: false });
      activateKeepAwakeAsync('download').catch(() => {});
      let lastDraw = 0;
      let lastDone = -1;
      try {
        const res = await downloadPack(
          pack,
          (p) => {
            // Byte-by-byte updates arrive very fast. Redraw at most ~4 times a
            // second, and only refresh the guide lists when a file finishes.
            const now = Date.now();
            const fileFinished = p.doneItems !== lastDone;
            if (!fileFinished && now - lastDraw < 250) return;
            lastDraw = now;
            lastDone = p.doneItems;
            setProgress(p);
            if (fileFinished) setVersion((v) => v + 1);
          },
          () => stopRef.current,
          (t) => (tasksRef.current = t),
        );
        setLastFailed(res.failed);
        setState(readState());
        trackUse('guides_download', { status: res.finished ? 'finished' : 'stopped', pack });
      } catch {
        // Never let a download problem take the app down. What's saved stays
        // saved, and tapping download again picks up where it stopped.
        trackUse('guides_download', { status: 'stopped', pack });
        setLastFailed(['The download stopped unexpectedly. Tap to try again.']);
      } finally {
        deactivateKeepAwake('download').catch(() => {});
        setDownloading(false);
        setProgress(null);
        setVersion((v) => v + 1);
      }
    },
    [downloading],
  );

  // When there's internet, quietly fetch the newest catalog.
  const checkForUpdates = useCallback(async () => {
    const changed = await refreshCatalog();
    if (changed) setVersion((v) => v + 1);
    return changed;
  }, []);
  useEffect(() => {
    // Wait until the first screen is up and settled, so this never competes with a tap.
    const timer = setTimeout(checkForUpdates, 4000);
    // Get search ready early too, well before anyone can reach the Search tab and type.
    const warm = setTimeout(warmSearch, 1500);
    return () => {
      clearTimeout(timer);
      clearTimeout(warm);
    };
  }, [checkForUpdates]);

  const pause = useCallback(() => {
    stopRef.current = true;
    tasksRef.current.forEach((t) => t.cancel());
    tasksRef.current = [];
  }, []);

  // A download that was cut off (the app was closed, or the phone stopped it) carries on by
  // itself the next time the app is open, so nobody has to find a button to finish it.
  // Not after a tap on Pause: that's a choice, and it stays paused.
  const startRef = useRef(start);
  startRef.current = start;
  useEffect(() => {
    let first: ReturnType<typeof setTimeout> | undefined;
    const carryOn = () => {
      const s = readState();
      if (!s.pack || !s.running || s.complete) return;
      // The free guides are still being put away: try again in a moment.
      if (unpacking.current) first = setTimeout(carryOn, 2000);
      else startRef.current(s.pack);
    };
    // Same wait as the free guides, so it never competes with the first screen.
    first = setTimeout(carryOn, FREE_PACK_DELAY_MS + 1500);
    const sub = AppState.addEventListener('change', (now) => {
      if (now === 'active') carryOn();
    });
    return () => {
      clearTimeout(first);
      sub.remove();
    };
  }, []);

  const removeAll = useCallback(() => {
    pause();
    removeExtras(null);
    writeState({ pack: null, complete: false });
    setState({ pack: null, complete: false });
    setVersion((v) => v + 1);
  }, [pause]);

  const value = useMemo(
    () => ({ state, downloading, lastFailed, start, pause, removeAll, version, checkForUpdates }),
    [state, downloading, lastFailed, start, pause, removeAll, version, checkForUpdates],
  );
  return (
    <LibraryContext.Provider value={value}>
      <ProgressContext.Provider value={progress}>{children}</ProgressContext.Provider>
    </LibraryContext.Provider>
  );
}

/** How far the current download is. Only for the parts that draw a progress bar. */
export const useProgress = () => useContext(ProgressContext);

export function useLibrary(): Ctx {
  const ctx = useContext(LibraryContext);
  if (!ctx) throw new Error('useLibrary must be used inside LibraryProvider');
  return ctx;
}
