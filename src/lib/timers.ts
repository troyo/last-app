// The countdown for steps like "keep pressing for 10 minutes". It lives here, not on the page,
// so it keeps counting when someone goes back to look at something else.
import { useEffect, useSyncExternalStore } from 'react';
import { Vibration } from 'react-native';

export type Running = {
  /** Which step it belongs to: the page and the minutes. */
  key: string;
  endsAt: number;
  minutes: number;
  /** The page to go back to, and what to call it. */
  href: string;
  title: string;
  done?: boolean;
};

let now: Running | null = null;
let buzz: ReturnType<typeof setTimeout> | undefined;
const subs = new Set<() => void>();

function set(next: Running | null) {
  now = next;
  clearTimeout(buzz);
  if (next && !next.done)
    buzz = setTimeout(
      () => {
        Vibration.vibrate([0, 600, 300, 600]);
        set({ ...next, done: true });
      },
      Math.max(0, next.endsAt - Date.now()),
    );
  subs.forEach((f) => f());
}

/** Only one at a time: starting another replaces it, the way a kitchen timer would. */
export const startTimer = (t: Omit<Running, 'endsAt' | 'done'>) =>
  set({ ...t, endsAt: Date.now() + t.minutes * 60000 });
export const stopTimer = () => set(null);

const watch = (f: () => void) => {
  subs.add(f);
  return () => subs.delete(f);
};
const read = () => now;
export const useTimer = () => useSyncExternalStore(watch, read, read);

/** Seconds left, redrawn while it runs. */
export function useSecondsLeft(redraw: () => void, on: boolean) {
  useEffect(() => {
    if (!on) return;
    const id = setInterval(redraw, 500);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [on]);
}

export const secondsLeft = (t: Running) =>
  t.done ? 0 : Math.max(0, Math.round((t.endsAt - Date.now()) / 1000));
export const clock = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
