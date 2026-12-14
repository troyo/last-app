import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { AppIcon, Card, Gradient, IconTile, Text } from '../../components/ui';
import { findState, getProfile } from '../../lib/place';
import { clock, spanWords, sunTimes } from '../../lib/sun';
import { TOOLS } from '../../lib/tools';
import { useTheme } from '../../lib/theme';

// Tools: things the phone itself can do with no signal.
// SOS is the one that can't wait, so it is the big red button on top. The rest are tiles,
// and a tile shows a live answer when it has one (how long until dark, right on the tile).
export default function Tools() {
  const t = useTheme();
  const daylight = useDaylightLine();
  return (
    <ScrollView contentContainerStyle={s.wrap}>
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
            <Card onPress={() => router.push(`/tools/${tool.id}`)} style={s.tile}>
              <IconTile name={tool.icon} hue={tool.hue} size={52} />
              <Text style={[s.tileTitle, { color: t.text }]}>{tool.title}</Text>
              <Text style={[s.tileSub, { color: t.text }]} numberOfLines={2}>
                {tool.id === 'daylight' && daylight ? daylight : tool.sub}
              </Text>
            </Card>
          </View>
        ))}
        {/* Fills the sixth spot: a plain reminder of why these are here. */}
        <View style={s.half}>
          <View style={[s.tile, s.note, { borderColor: t.border }]}>
            <AppIcon name="signal-off" size={30} color={t.text} />
            <Text style={[s.tileSub, { color: t.text }]}>All of these work with no signal</Text>
          </View>
        </View>
      </View>
    </ScrollView>
  );
}

/** "2 hours 10 minutes left" or "Sunrise at 7:02 AM", from the state picked in setup. */
function useDaylightLine(): string | null {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 60000);
    return () => clearInterval(id);
  }, []);
  const home = findState(getProfile()?.state);
  if (!home) return null;
  const { rise, set } = sunTimes(home.lat, home.lon, now);
  if (!rise || !set) return null;
  if (now >= rise && now < set) return `About ${spanWords(set.getTime() - now.getTime())} left`;
  const next =
    now < rise ? rise : sunTimes(home.lat, home.lon, new Date(now.getTime() + 864e5)).rise;
  return next ? `Sunrise about ${clock(next)}` : null;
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
  tile: { alignItems: 'center', gap: 6, minHeight: 156, justifyContent: 'center' },
  tileTitle: { fontSize: 18, fontWeight: '700', textAlign: 'center', marginTop: 4 },
  tileSub: { fontSize: 15, lineHeight: 20, textAlign: 'center' },
  note: { borderWidth: 1.5, borderStyle: 'dashed', borderRadius: 24, padding: 14 },
});
