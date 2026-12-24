// "Power's out" mode. Say when the lights went off and get a short list of what to do
// right now (app/power-out), with a clock on the food in the fridge. Kept on the phone, so closing the
// app or a dead battery doesn't lose the time it started.
import { useEffect, useState, useSyncExternalStore } from 'react';
import { File, Paths } from './fs';
import { getProfile } from './place';

export type Outage = { since: number; done: string[] };

const FILE = new File(Paths.document, 'power-out.json');
let now: Outage | null | undefined;
const subs = new Set<() => void>();

function load(): Outage | null {
  if (now === undefined) {
    try {
      const saved = FILE.exists ? (JSON.parse(FILE.textSync()) as Partial<Outage>) : {};
      now = typeof saved.since === 'number' ? { since: saved.since, done: saved.done ?? [] } : null;
    } catch {
      now = null;
    }
  }
  return now ?? null;
}

function save(next: Outage | null) {
  now = next;
  try {
    FILE.writeSync(JSON.stringify(next ?? {}));
  } catch {
    // still works until the app closes
  }
  subs.forEach((f) => f());
}

export const startOutage = (hoursAgo: number) =>
  save({ since: Date.now() - hoursAgo * 3600000, done: [] });
/** They picked the wrong time: fix it and keep what is ticked. */
export const moveOutage = (hoursAgo: number) =>
  save({ since: Date.now() - hoursAgo * 3600000, done: load()?.done ?? [] });
/** Returns what it ended, so "It's back on" can be taken back. */
export function endOutage(): Outage | null {
  const was = load();
  save(null);
  return was;
}
export const resumeOutage = (o: Outage) => save(o);
export function toggleTask(id: string) {
  const o = load();
  if (!o) return;
  save({
    ...o,
    done: o.done.includes(id) ? o.done.filter((d) => d !== id) : [...o.done, id],
  });
}

const watch = (f: () => void) => {
  subs.add(f);
  return () => subs.delete(f);
};
/** The same, for code that isn't drawing anything. */
export const outageNow = load;
/** The blackout going on right now, or null. */
export const useOutage = () => useSyncExternalStore(watch, load, load);

/** Redraws once a minute, so "safe until" turns over by itself. */
export function useMinute(on: boolean): number {
  const [at, setAt] = useState(Date.now);
  useEffect(() => {
    if (!on) return;
    setAt(Date.now());
    const timer = setInterval(() => setAt(Date.now()), 60000);
    return () => clearInterval(timer);
  }, [on]);
  return at;
}

// Ready.gov and USDA: a shut fridge keeps food safe about 4 hours, a full shut freezer
// about 48 hours (24 if it is only half full).
export const FRIDGE_HOURS = 4;
export const FREEZER_HOURS = 48;

/** `card` is the guide behind "Show me how". */
export type Task = { id: string; card: string; title: string; why: string };

/** The first things to do, in order. The last one depends on the season. */
export function outageTasks(date = new Date()): Task[] {
  const climate = getProfile()?.climate;
  const month = date.getMonth();
  const cold = (month >= 10 || month <= 2) && climate !== 'humid' && climate !== 'dry';
  return [
    {
      id: 'water',
      card: 'store-water',
      title: 'Fill pots and the bathtub with water',
      why: 'Do it while the taps still work.',
    },
    {
      id: 'fridge',
      card: 'food-cold',
      title: 'Keep the fridge and freezer shut',
      why: 'Your food stays cold for hours.',
    },
    {
      id: 'light',
      card: 'light',
      title: 'Get a flashlight out',
      why: 'It’s safer than candles.',
    },
    {
      id: 'unplug',
      card: 'power',
      title: 'Unplug TVs and computers',
      why: 'So they don’t break when the power returns.',
    },
    {
      id: 'phone',
      card: 'phone',
      title: 'Save your phone battery',
      why: 'Turn on Low Power Mode and dim the screen.',
    },
    cold
      ? {
          id: 'warm',
          card: 'warm',
          title: 'Keep the house warm',
          why: 'Pick one room, close the doors and layer up.',
        }
      : {
          id: 'cool',
          card: 'cool',
          title: 'Keep the house cool',
          why: 'Close the curtains and drink water.',
        },
  ];
}
