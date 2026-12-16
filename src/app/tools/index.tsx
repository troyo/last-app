import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { Spread } from '../../components/Book';
import { AppIcon, Gradient, Text, Tile } from '../../components/ui';
import { TOOLS } from '../../lib/tools';

// Tools: things the phone itself can do with no signal. Open like a book, SOS is the left
// page and the other tools are the right page.
// SOS is the one that can't wait, so it is the big red button on top. The rest are the same
// tiles as everywhere else in the app: a picture and a name, nothing more.
export default function Tools() {
  return (
    <Spread contentContainerStyle={s.wrap} split={1}>
      <Pressable
        onPress={() => router.push('/tools/sos')}
        accessibilityRole="button"
        accessibilityLabel="SOS signal. Flash your screen for help"
        style={({ pressed }) => [s.sos, pressed && { opacity: 0.9, transform: [{ scale: 0.98 }] }]}
      >
        <Gradient hue="red" radius={26} />
        <View>
          <AppIcon name="alarm-light" size={40} color="#FFFFFF" />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={s.sosTitle}>SOS signal</Text>
          <Text style={s.sosSub}>Flash your screen for help</Text>
        </View>
        <Ionicons name="chevron-forward" size={24} color="#FFFFFF" />
      </Pressable>

      <View style={s.grid}>
        {TOOLS.map((tool) => (
          <View key={tool.id} style={s.half}>
            <Tile
              icon={tool.icon}
              hue={tool.hue}
              title={tool.title}
              onPress={() => router.push(`/tools/${tool.id}`)}
            />
          </View>
        ))}
      </View>
    </Spread>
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
    minHeight: 104,
    overflow: 'hidden',
  },
  sosTitle: { color: '#FFFFFF', fontSize: 26, fontWeight: '800', lineHeight: 31 },
  sosSub: { color: '#FFFFFF', fontSize: 17, lineHeight: 23 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -6, rowGap: 12 },
  half: { width: '50%', paddingHorizontal: 6 },
});
