// The way back from a tab page someone reached by tapping a button ("I need help now"),
// rather than by tapping the tab itself. A tab has no back button of its own, so the page
// draws one while there is somewhere to go back to.
import { Href, router, useFocusEffect, usePathname } from 'expo-router';
import { useCallback, useSyncExternalStore } from 'react';

type Hop = { to: string; from: string };
const TAB_PATHS = ['/', '/search', '/emergency', '/maps', '/my-plan'];

let trail: readonly Hop[] = [];
// True while a button (not a tab) is moving us, so arriving doesn't wipe the trail.
let hopping = false;
const subs = new Set<() => void>();
const set = (next: readonly Hop[]) => {
  trail = next;
  subs.forEach((f) => f());
};
const watch = (f: () => void) => {
  subs.add(f);
  return () => subs.delete(f);
};

const pathOf = (href: Href) =>
  (typeof href === 'string' ? href : String(href.pathname)).split('?')[0];

/** Opens a tab page from a button, and remembers where from. */
export function useHop(): (href: Href) => void {
  const from = usePathname();
  return useCallback(
    (href: Href) => {
      const to = pathOf(href);
      if (to === from) return;
      hopping = true;
      set([...trail.slice(-5), { to, from }]);
      // From another tab the tabs just switch. From a page on top of them, the tab page opens
      // on top of that page, so going back lands exactly where they were.
      if (TAB_PATHS.includes(from)) router.navigate(href);
      else router.push(href);
    },
    [from],
  );
}

/** The back action for a tab page, or null when it was opened from the tab bar. */
export function useWayBack(path: string): (() => void) | null {
  const now = useSyncExternalStore(
    watch,
    () => trail,
    () => trail,
  );
  useFocusEffect(
    useCallback(() => {
      if (hopping) hopping = false;
      // Got here with the tab bar or a swipe: an old trail would point somewhere confusing.
      else if (trail.length > 0 && trail[trail.length - 1].to !== path) set([]);
    }, [path]),
  );
  const last = now[now.length - 1];
  if (!last || last.to !== path) return null;
  return () => {
    set(trail.slice(0, -1));
    hopping = true;
    if (TAB_PATHS.includes(last.from)) router.navigate(last.from as Href);
    else {
      hopping = false;
      router.dismiss();
    }
  };
}
