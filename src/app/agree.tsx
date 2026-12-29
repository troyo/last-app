import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import {
  Glass,
  ON,
  Scene,
  SceneSafe,
  SceneSpread,
  SceneButton,
  sceneType,
} from '../components/Scene';
import { FadeIn, Text } from '../components/ui';
import { hasAgreed, recordAgreement } from '../lib/agreement';
import { lookForInvite } from '../lib/circle-join';
import { askTrackingPermission } from '../lib/meta-ads';

const POINTS = [
  'This is general information, not medical or professional advice.',
  'It doesn’t replace doctors or emergency services. If you can reach them, do that first.',
  'Guides can be incomplete or wrong. You use them at your own risk.',
  'Things change. Check important facts with a second source when you can.',
];

// Shown once after the welcome tour. Nobody gets into the app without ticking the box.
export default function Agree() {
  const [checked, setChecked] = useState(hasAgreed);
  const going = useRef(false);

  const go = async () => {
    if (going.current) return; // a second tap while the tracking question is up
    going.current = true;
    recordAgreement();
    // The iPhone's one-time "allow tracking?" question goes here: the app is open and calm, and
    // the person has just chosen to use it. Meta's SDK starts once it's answered (see meta-ads.ts).
    // If iOS never comes back with an answer, nobody stays trapped on this page: after a
    // minute we move on anyway, and logging still starts whenever the answer does arrive.
    await Promise.race([askTrackingPermission(), new Promise((r) => setTimeout(r, 60_000))]);
    // They may have copied a friend's invite: Home asks once setup is over (see circle-join.ts).
    await lookForInvite();
    router.replace('/');
  };

  return (
    <Scene dim={0.6}>
      <SceneSpread>
        <SceneSafe>
          <ScrollView bounces={false} contentContainerStyle={s.wrap}>
            <FadeIn>
              <Text style={[sceneType.title, { marginTop: 8 }]}>Before you start</Text>
              <Text style={[sceneType.lead, { marginTop: 8 }]}>
                We want you safe, so please read this first.
              </Text>
            </FadeIn>

            <FadeIn delay={120}>
              <Glass style={{ gap: 14 }}>
                {POINTS.map((p) => (
                  <View key={p} style={s.point}>
                    <Ionicons name="shield-checkmark" size={22} color={ON.glow} />
                    <Text style={{ color: ON.text, fontSize: 16, lineHeight: 23, flex: 1 }}>
                      {p}
                    </Text>
                  </View>
                ))}
              </Glass>
            </FadeIn>

            <SceneButton
              label="Read the full terms"
              kind="quiet"
              onPress={() => router.push('/legal')}
            />
          </ScrollView>

          <View style={s.footer}>
            <Pressable
              onPress={() => setChecked((c) => !c)}
              accessibilityRole="checkbox"
              accessibilityState={{ checked }}
              hitSlop={8}
              style={s.checkRow}
            >
              <View style={[s.box, { backgroundColor: checked ? '#FFFFFF' : 'transparent' }]}>
                {checked && <Ionicons name="checkmark" size={20} color={ON.ink} />}
              </View>
              <Text style={{ color: ON.text, fontSize: 15, lineHeight: 21, flex: 1 }}>
                I have read and agree to the terms, and I understand I use Last App at my own risk.
              </Text>
            </Pressable>
            <SceneButton label="Agree and continue" onPress={go} disabled={!checked} />
          </View>
        </SceneSafe>
      </SceneSpread>
    </Scene>
  );
}

const s = StyleSheet.create({
  wrap: { padding: 22, gap: 16 },
  point: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
  footer: { paddingHorizontal: 22, paddingBottom: 12, paddingTop: 8, gap: 14 },
  checkRow: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  box: {
    width: 30,
    height: 30,
    borderRadius: 9,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
