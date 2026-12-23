// Night mode, in two parts:
//   NightWash     - a red wash over the whole app, so every pixel that is lit is red.
//   BatteryPrompt - a pop-up that offers night mode when the battery is getting low.
//   NightBar      - a strip along the bottom, on every page, with a button to turn it off.
import { useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { trackUse } from '../lib/analytics';
import { LOW_BATTERY, usePower } from '../lib/battery';
import { File, Paths } from '../lib/fs';
import { setNight, useNight, useTheme } from '../lib/theme';
import { AppIcon, Button, Text } from './ui';

/** Turn night mode on or off, and count it. */
export function switchNight(on: boolean) {
  setNight(on);
  trackUse('setting_change', { setting: 'night_mode', choice: on ? 'on' : 'off' });
}

/** Draw last, over everything. Touches pass straight through it. */
export function NightWash() {
  const on = useNight();
  if (!on) return null;
  return (
    <View
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, { backgroundColor: '#E0220E', mixBlendMode: 'multiply' }]}
    />
  );
}

/**
 * While night mode is on, a strip sits under every page: what is going on, and one button out.
 * Nobody should have to hunt through Settings to get their normal screen back.
 */
export function NightBar() {
  const on = useNight();
  const bottom = useSafeAreaInsets().bottom;
  if (!on) return null;
  return (
    <View style={[s.bar, { paddingBottom: Math.max(bottom, 8) }]}>
      <AppIcon name="weather-night" size={20} color="#FFFFFF" />
      <Text style={{ color: '#FFFFFF', fontSize: 16, fontWeight: '700', flex: 1 }}>
        Night mode is on
      </Text>
      <Pressable
        onPress={() => switchNight(false)}
        accessibilityRole="button"
        accessibilityLabel="Turn off night mode"
        hitSlop={10}
        style={({ pressed }) => [s.off, pressed && { opacity: 0.8 }]}
      >
        <Text style={{ color: '#000000', fontSize: 16, fontWeight: '800' }}>Turn off</Text>
      </Pressable>
    </View>
  );
}

// Asked once each time the battery runs low, and remembered on the phone so that closing the
// app, or turning night mode off again, does not bring the question straight back.
// Charging back up past the line re-arms it.
const ASKED = new File(Paths.document, 'battery-asked.json');
let asked: boolean | null = null;
function wasAsked(): boolean {
  if (asked === null) {
    try {
      asked = ASKED.exists && !!JSON.parse(ASKED.textSync()).asked;
    } catch {
      asked = false;
    }
  }
  return asked;
}
function setAsked(v: boolean) {
  if (wasAsked() === v) return;
  asked = v;
  try {
    ASKED.writeSync(JSON.stringify({ asked: v }));
  } catch {
    // remembered for this session at least
  }
}

export function BatteryPrompt() {
  const t = useTheme();
  const night = useNight();
  const { level, charging } = usePower();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (level === null) return;
    if (charging || level > LOW_BATTERY) {
      setAsked(false);
      return;
    }
    // Already in night mode counts as answered: turning it off later is the person's call.
    if (night) return setAsked(true);
    if (!wasAsked()) {
      setAsked(true);
      setOpen(true);
    }
  }, [level, charging, night]);

  if (!open || level === null) return null;
  const pct = Math.round(level * 100);
  const close = () => setOpen(false);
  return (
    <Modal transparent animationType="fade" onRequestClose={close}>
      <Pressable style={s.dim} onPress={close} accessibilityLabel="Close">
        {/* Taps on the card itself must not close it. */}
        <Pressable style={[s.card, { backgroundColor: t.sheet }]} onPress={() => {}}>
          <View style={s.moon}>
            <AppIcon name="weather-night" size={34} color="#FF6A55" />
          </View>
          <Text style={{ color: t.text, fontSize: 23, fontWeight: '800', textAlign: 'center' }}>
            Battery is at {pct}%
          </Text>
          <Text style={{ color: t.text, fontSize: 17, lineHeight: 24, textAlign: 'center' }}>
            Night mode turns the screen black with dim red words. Your battery lasts longer and your
            eyes stay used to the dark.
          </Text>
          <Button
            label="Turn on night mode"
            onPress={() => {
              switchNight(true);
              close();
            }}
            style={{ alignSelf: 'stretch', marginTop: 4 }}
          />
          <Button label="Not now" kind="quiet" onPress={close} />
          <Text style={{ color: t.muted, fontSize: 15, textAlign: 'center' }}>
            You can switch it any time in Settings.
          </Text>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const s = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 18,
    paddingTop: 8,
    backgroundColor: '#000000',
    borderTopWidth: 1,
    borderTopColor: '#3A3A3C',
  },
  off: {
    backgroundColor: '#E6E6E6',
    borderRadius: 999,
    paddingHorizontal: 18,
    minHeight: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dim: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  card: {
    alignSelf: 'stretch',
    borderRadius: 28,
    padding: 22,
    gap: 10,
    alignItems: 'center',
    maxWidth: 420,
  },
  moon: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: '#1A0B09',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
});
