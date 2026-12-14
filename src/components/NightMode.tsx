// Night mode, in two parts:
//   NightWash     - a red wash over the whole app, so every pixel that is lit is red.
//   BatteryPrompt - a pop-up that offers night mode when the battery is getting low.
import { useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { LOW_BATTERY, usePower } from '../lib/battery';
import { setNight, useNight, useTheme } from '../lib/theme';
import { AppIcon, Button, Text } from './ui';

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

// Asked once each time the battery runs low. Charging back up past the line re-arms it.
let askedThisDrain = false;

export function BatteryPrompt() {
  const t = useTheme();
  const night = useNight();
  const { level, charging } = usePower();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (level === null) return;
    if (charging || level > LOW_BATTERY) {
      askedThisDrain = false;
      return;
    }
    if (!night && !askedThisDrain) {
      askedThisDrain = true;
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
              setNight(true);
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
