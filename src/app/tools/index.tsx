import { router } from 'expo-router';
import { ScrollView, StyleSheet, Switch, View } from 'react-native';
import { Card, IconTile, Text, Tile } from '../../components/ui';
import { TOOLS } from '../../lib/tools';
import { setNight, useNight, useTheme } from '../../lib/theme';

// Tools: things the phone itself can do with no signal. One tap each, big targets.
export default function Tools() {
  const t = useTheme();
  const night = useNight();
  return (
    <ScrollView contentContainerStyle={s.wrap}>
      <Text style={{ color: t.text, fontSize: 17, lineHeight: 24 }}>
        Your phone can help even with no signal. These all work offline.
      </Text>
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

      <Card style={s.row}>
        <IconTile name="weather-night" hue="violet" size={44} />
        <View style={{ flex: 1 }}>
          <Text style={{ color: t.text, fontSize: 17, fontWeight: '800' }}>Night mode</Text>
          <Text style={{ color: t.text, fontSize: 15, lineHeight: 21 }}>
            Black screen, dim red words. Saves battery and your night eyes.
          </Text>
        </View>
        <Switch
          value={night}
          onValueChange={setNight}
          accessibilityLabel="Night mode"
          trackColor={{ true: t.accent }}
        />
      </Card>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  wrap: { padding: 18, gap: 14, paddingBottom: 40 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -6, rowGap: 12 },
  half: { width: '50%', paddingHorizontal: 6 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
});
