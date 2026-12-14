// "Feeling stressed?" One minute of slow breathing. A circle grows for four counts and shrinks
// for six: a long breath out is the simplest way to settle a racing body. No sound, no signal.
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, Card, Text } from '../components/ui';
import { useTheme } from '../lib/theme';

const IN = 4;
const OUT = 6;
const BREATHS = 6;

export default function Calm() {
  const t = useTheme();
  const bottom = useSafeAreaInsets().bottom;
  const size = useRef(new Animated.Value(0)).current;
  // Seconds since the start. Everything on screen is worked out from this one number.
  const [sec, setSec] = useState(0);
  const [round, setRound] = useState(0);
  const total = BREATHS * (IN + OUT);
  const done = sec >= total;

  useEffect(() => {
    setSec(0);
    size.setValue(0);
    const breath = Animated.loop(
      Animated.sequence([
        Animated.timing(size, {
          toValue: 1,
          duration: IN * 1000,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(size, {
          toValue: 0,
          duration: OUT * 1000,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ]),
      { iterations: BREATHS },
    );
    breath.start();
    const tick = setInterval(() => setSec((n) => n + 1), 1000);
    return () => {
      clearInterval(tick);
      breath.stop();
    };
  }, [round, size]);

  const within = sec % (IN + OUT);
  const breathingIn = within < IN;
  const count = breathingIn ? within + 1 : within - IN + 1;
  const breath = Math.min(BREATHS, Math.floor(sec / (IN + OUT)) + 1);

  return (
    <View style={[s.page, { backgroundColor: t.bg, paddingBottom: bottom + 16 }]}>
      <View style={s.middle}>
        <View style={s.stage}>
          <Animated.View
            style={[
              s.ring,
              {
                backgroundColor: t.soft,
                transform: [
                  { scale: size.interpolate({ inputRange: [0, 1], outputRange: [0.55, 1] }) },
                ],
              },
            ]}
          />
          <Animated.View
            style={[
              s.core,
              {
                backgroundColor: t.accent,
                transform: [
                  { scale: size.interpolate({ inputRange: [0, 1], outputRange: [0.5, 1] }) },
                ],
              },
            ]}
          />
          {!done && <Text style={[s.count, { color: t.accentText }]}>{count}</Text>}
        </View>
        <Text style={[s.title, { color: t.text }]} accessibilityLiveRegion="polite">
          {done ? 'Nice. That helps.' : breathingIn ? 'Breathe in' : 'Breathe out, slowly'}
        </Text>
        <Text style={[s.text, { color: t.text }]}>
          {done
            ? 'Now do one small thing. Just the next one.'
            : `Breath ${breath} of ${BREATHS}. In through your nose, out through your mouth.`}
        </Text>
      </View>
      <Card style={{ gap: 4 }}>
        <Text style={{ color: t.text, fontSize: 17, fontWeight: '800' }}>Mind still racing?</Text>
        <Text style={{ color: t.text, fontSize: 16, lineHeight: 23 }}>
          Say out loud: 5 things you can see, 4 you can touch, 3 you can hear. Feeling scared is
          normal. It means you’re paying attention.
        </Text>
      </Card>
      {done ? (
        <View style={{ gap: 8 }}>
          <Button
            label="I’m good"
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
          />
          <Button label="One more minute" kind="secondary" onPress={() => setRound(round + 1)} />
        </View>
      ) : (
        <Button
          label="I’m good"
          kind="secondary"
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
        />
      )}
    </View>
  );
}

const s = StyleSheet.create({
  page: { flex: 1, paddingHorizontal: 20, paddingTop: 8, gap: 14 },
  middle: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10 },
  stage: { width: 250, height: 250, alignItems: 'center', justifyContent: 'center' },
  ring: { position: 'absolute', width: 250, height: 250, borderRadius: 125 },
  core: { position: 'absolute', width: 180, height: 180, borderRadius: 90 },
  count: { fontSize: 44, fontWeight: '800' },
  title: { fontSize: 30, fontWeight: '800', textAlign: 'center', marginTop: 8 },
  text: { fontSize: 17, lineHeight: 24, textAlign: 'center' },
});
