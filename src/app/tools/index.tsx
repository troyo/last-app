// The React Compiler skips this file: the trial comes from the store, not from props or state.
'use no memo';

import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { Heading, Tiles } from '../../components/blocks';
import { Spread } from '../../components/Book';
import { AppIcon, Card, ColorIcon, Gradient, Text, Tile } from '../../components/ui';
import { openPaywall } from '../../lib/paywall';
import { trialDays, usePlan } from '../../lib/purchases';
import { useTextScale } from '../../lib/text-scale';
import { useTheme } from '../../lib/theme';
import { PAID_TOOLS, TOOL_GROUPS } from '../../lib/tools';

// Tools: things the phone itself can do with no signal. SOS is the one that can't wait, so it is
// the big red button on top. The rest are the same tiles as everywhere else in the app: a
// picture and a name, nothing more. Open like a book, the ones in Unlimited are the right page.
export default function Tools() {
  const plan = usePlan();
  const open = plan.tier === 'large' || plan.keeps;
  return (
    <Spread contentContainerStyle={s.wrap} split={1 + TOOL_GROUPS.length}>
      <Pressable
        onPress={() => router.push('/tools/sos')}
        accessibilityRole="button"
        accessibilityLabel="SOS signal. Bright flash and loud alarm"
        style={({ pressed }) => [s.sos, pressed && { opacity: 0.9, transform: [{ scale: 0.98 }] }]}
      >
        <Gradient hue="red" radius={26} />
        <View>
          <AppIcon name="alarm-light" size={40} color="#FFFFFF" />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={s.sosTitle}>SOS signal</Text>
          <Text style={s.sosSub}>Bright flash and loud alarm</Text>
        </View>
        <Ionicons name="chevron-forward" size={24} color="#FFFFFF" />
      </Pressable>
      {TOOL_GROUPS.map((g) => (
        <View key={g.title} style={s.group}>
          <Heading>{g.title}</Heading>
          <Tiles>
            {g.tools.map((tool) => (
              <Tile
                key={tool.title}
                small
                art={tool.art}
                title={tool.title}
                onPress={() => router.push(tool.href)}
              />
            ))}
          </Tiles>
        </View>
      ))}
      {open ? (
        <View style={s.group}>
          <Heading>For the long run</Heading>
          <Tiles across={2}>
            {PAID_TOOLS.map((tool) => (
              <Tile
                key={tool.id}
                small
                art={tool.art}
                title={tool.title}
                onPress={() => router.push(`/tools/${tool.id}`)}
              />
            ))}
          </Tiles>
        </View>
      ) : (
        <More />
      )}
    </Spread>
  );
}

/** The tools in Unlimited, for someone who doesn't have it. Each opens a page that explains it. */
function More() {
  const t = useTheme();
  const big = useTextScale() > 1.2;
  return (
    <Card style={{ padding: 16, gap: 16, marginTop: 6 }}>
      <View style={{ flexDirection: big ? 'column' : 'row', alignItems: 'center', gap: 10 }}>
        <View style={big ? undefined : { flex: 1 }}>
          <Text accessibilityRole="header" style={[s.more, { color: t.text }]}>
            More with Unlimited
          </Text>
          <Text style={{ color: t.muted, fontSize: 15, lineHeight: 20 }}>
            {`${PAID_TOOLS.length} tools for the long run`}
          </Text>
        </View>
        <Pressable
          onPress={() => openPaywall('tools')}
          accessibilityRole="button"
          hitSlop={8}
          style={({ pressed }) => [
            s.pill,
            { backgroundColor: t.accent },
            pressed && { opacity: 0.8 },
          ]}
        >
          <Text style={{ color: t.accentText, fontSize: 15, fontWeight: '800' }}>
            {trialDays() > 0 ? 'Try for free' : 'Unlock'}
          </Text>
        </Pressable>
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 16 }}>
        {PAID_TOOLS.map((tool) => (
          <Pressable
            key={tool.id}
            onPress={() => router.push(`/tools/${tool.id}`)}
            accessibilityRole="button"
            accessibilityLabel={`${tool.title}. Part of Unlimited`}
            style={({ pressed }) => [s.half, pressed && { opacity: 0.6 }]}
          >
            <View>
              <ColorIcon name={tool.art} size={54} bare />
              <View style={[s.lock, { backgroundColor: t.solid, borderColor: t.border }]}>
                <Ionicons name="lock-closed" size={13} color={t.accent} />
              </View>
            </View>
            <Text style={[s.name, { color: t.text }]}>{tool.title}</Text>
          </Pressable>
        ))}
      </View>
    </Card>
  );
}

const s = StyleSheet.create({
  wrap: { padding: 18, gap: 14, paddingBottom: 40 },
  sos: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    borderRadius: 26,
    paddingHorizontal: 20,
    paddingVertical: 14,
    minHeight: 88,
    overflow: 'hidden',
  },
  sosTitle: { color: '#FFFFFF', fontSize: 26, fontWeight: '800', lineHeight: 31 },
  sosSub: { color: '#FFFFFF', fontSize: 17, lineHeight: 23 },
  group: { gap: 6, marginTop: 6 },
  more: { fontSize: 20, lineHeight: 26, fontWeight: '800', letterSpacing: -0.4 },
  pill: { borderRadius: 99, paddingHorizontal: 14, paddingVertical: 9 },
  half: { width: '50%', alignItems: 'center', gap: 6, paddingHorizontal: 2 },
  name: { fontSize: 15, lineHeight: 19, fontWeight: '700', textAlign: 'center' },
  lock: {
    position: 'absolute',
    right: -9,
    bottom: -4,
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
