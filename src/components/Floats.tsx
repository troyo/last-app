// The React Compiler skips this file: the time left is read from the clock while drawing,
// and the compiler would keep showing the first answer. See docs/react-compiler.md.
'use no memo';

// What floats over every page: a timer still running on a page they left, and a short
// message with "Undo" after a tap that changed something.
import { Ionicons } from '@expo/vector-icons';
import { router, usePathname } from 'expo-router';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { AccessibilityInfo, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../lib/theme';
import { clock, secondsLeft, stopTimer, useSecondsLeft, useTimer } from '../lib/timers';
import { AppIcon, Text } from './ui';

type Note = { text: string; undo?: () => void; id: number };
let note: Note | null = null;
let hide: ReturnType<typeof setTimeout> | undefined;
const subs = new Set<() => void>();
const set = (next: Note | null) => {
  note = next;
  subs.forEach((f) => f());
};
const watch = (f: () => void) => {
  subs.add(f);
  return () => subs.delete(f);
};
const read = () => note;

/** Says what just happened, for a few seconds, with a way to take it back. */
export function say(text: string, undo?: () => void) {
  clearTimeout(hide);
  set({ text, undo, id: Date.now() });
  AccessibilityInfo.announceForAccessibility(text);
  hide = setTimeout(() => set(null), undo ? 7000 : 3500);
}

const TABS = ['/', '/search', '/emergency', '/maps', '/my-plan'];
// Full-picture pages: nothing should float over buying, setup or a flashing signal.
const QUIET = ['/paywall', '/gift', '/welcome', '/agree', '/place', '/ready'];

export function Floats() {
  const t = useTheme();
  const path = usePathname();
  const { bottom } = useSafeAreaInsets();
  const timer = useTimer();
  const now = useSyncExternalStore(watch, read, read);
  const [, redraw] = useState(0);
  const away = !!timer && timer.href !== path;
  useSecondsLeft(() => redraw((n) => n + 1), away && !timer?.done);
  // Back on the page it belongs to, the finished timer has done its job there.
  useEffect(() => {
    if (timer?.done && timer.href === path) {
      const id = setTimeout(stopTimer, 60000);
      return () => clearTimeout(id);
    }
  }, [timer, path]);

  if ((!away && !now) || QUIET.includes(path)) return null;
  // Clear of the tab bar on tab pages, and of the Back and Next buttons in a guide.
  const up = Math.max(bottom, 10) + (TABS.includes(path) ? 62 : path.startsWith('/help/') ? 76 : 6);
  return (
    <View pointerEvents="box-none" style={[s.wrap, { bottom: up }]}>
      {now && (
        <View style={[s.bar, { backgroundColor: t.ink }]}>
          <Text style={[s.words, { color: '#FFFFFF' }]}>{now.text}</Text>
          {now.undo && (
            <Pressable
              onPress={() => {
                now.undo?.();
                set(null);
              }}
              accessibilityRole="button"
              hitSlop={12}
              style={s.go}
            >
              <Text style={s.link}>Undo</Text>
            </Pressable>
          )}
        </View>
      )}
      {away && timer && (
        <View style={[s.bar, { backgroundColor: '#0B6B4F' }]}>
          <AppIcon name="timer" size={26} color="#FFFFFF" />
          <Pressable
            onPress={() => router.push(timer.href as never)}
            accessibilityRole="button"
            accessibilityLabel={`${timer.done ? 'Time’s up' : `${clock(secondsLeft(timer))} left`}. ${timer.title}. Go back`}
            style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 }}
          >
            <View style={{ flex: 1 }}>
              <Text style={s.time}>
                {timer.done ? 'Time’s up' : `${clock(secondsLeft(timer))} left`}
              </Text>
              <Text style={{ color: '#FFFFFF', fontSize: 15, lineHeight: 19 }} numberOfLines={1}>
                {timer.title}
              </Text>
            </View>
            <Text style={s.link}>Go back</Text>
          </Pressable>
          <Pressable
            onPress={stopTimer}
            accessibilityRole="button"
            accessibilityLabel="Stop the timer"
            hitSlop={10}
          >
            <Ionicons name="close" size={24} color="#FFFFFF" />
          </Pressable>
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { position: 'absolute', left: 14, right: 14, gap: 8, alignItems: 'center' },
  bar: {
    width: '100%',
    maxWidth: 480,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 56,
    paddingHorizontal: 18,
    paddingVertical: 8,
    borderRadius: 28,
    shadowColor: '#000000',
    shadowOpacity: 0.25,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
  },
  words: { flex: 1, fontSize: 17, fontWeight: '700', lineHeight: 22 },
  time: { color: '#FFFFFF', fontSize: 19, fontWeight: '800', fontVariant: ['tabular-nums'] },
  link: { color: '#FFFFFF', fontSize: 17, fontWeight: '800', textDecorationLine: 'underline' },
  go: { minHeight: 40, justifyContent: 'center' },
});
