import { Ionicons } from '@expo/vector-icons';
import { Image, ScrollView, StyleSheet, View } from 'react-native';
import { Card, Text } from '../components/ui';
import { useTheme } from '../lib/theme';
import { Spread } from '../components/Book';

const STEPS = [
  {
    icon: 'cloud-download-outline',
    title: 'Save a pack',
    body: 'Pick a pack while you have internet. It downloads straight onto your phone.',
  },
  {
    icon: 'airplane-outline',
    title: 'Go anywhere',
    body: 'Everything you saved opens with no signal, no Wi-Fi and no account.',
  },
  {
    icon: 'search-outline',
    title: 'Find it fast',
    body: 'Browse by topic or search for what’s happening, like “burn” or “water”.',
  },
] as const;

const PROMISES = [
  {
    icon: 'lock-closed-outline',
    text: 'Private. No account, and nothing you read, save or set up ever leaves your phone.',
  },
  {
    icon: 'library-outline',
    text: 'From sources you can check: US government guides, Wikipedia and Wikibooks. Every page says where it came from.',
  },
  {
    icon: 'gift-outline',
    text: 'The Small pack is free forever. Unlimited opens the whole library: by the year, or pay once and own it for life. What you save as a paying member stays on your phone even if you cancel.',
  },
] as const;

// The explainer: what this app is, how it works, and why you can trust it.
export default function About() {
  const t = useTheme();
  return (
    <Spread split={2} style={{ flex: 1, backgroundColor: t.bg }} contentContainerStyle={s.wrap}>
      <Image
        source={require('../../assets/illustrations/offline.png')}
        style={{ width: '100%', height: 200 }}
        resizeMode="contain"
      />
      <Text style={{ color: t.text, fontSize: 17, lineHeight: 25 }}>
        Last App is a calm, practical guide that lives on your phone. It’s there for the moments
        when you can’t look things up: the power is out, the signal is gone, or you’re far from
        help.
      </Text>

      <Text style={[s.h2, { color: t.text }]}>How it works</Text>
      {STEPS.map((step, i) => (
        <Card key={step.title} style={s.row}>
          <View style={[s.icon, { backgroundColor: t.soft }]}>
            <Ionicons name={step.icon} size={22} color={t.accent} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ color: t.text, fontSize: 17, fontWeight: '700' }}>
              {i + 1}. {step.title}
            </Text>
            <Text
              style={{
                color: t.muted,
                fontSize: 15,
                lineHeight: 21,
                marginTop: 2,
              }}
            >
              {step.body}
            </Text>
          </View>
        </Card>
      ))}

      <Text style={[s.h2, { color: t.text }]}>Our promises</Text>
      <Card style={{ gap: 14 }}>
        {PROMISES.map((p) => (
          <View key={p.text} style={s.row}>
            <Ionicons name={p.icon} size={22} color={t.accent} />
            <Text style={{ color: t.text, fontSize: 15, lineHeight: 22, flex: 1 }}>{p.text}</Text>
          </View>
        ))}
      </Card>

      <Card style={{ backgroundColor: t.soft, borderColor: t.soft }}>
        <Text style={{ color: t.text, fontSize: 15, lineHeight: 22 }}>
          These guides are general information for when help can’t reach you. They are not a
          replacement for a doctor or emergency services, and you use them at your own risk.
        </Text>
      </Card>
    </Spread>
  );
}

const s = StyleSheet.create({
  wrap: { padding: 18, gap: 12, paddingBottom: 32 },
  h2: { fontSize: 20, fontWeight: '800', marginTop: 6 },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  icon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
