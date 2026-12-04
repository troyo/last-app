import { Ionicons } from '@expo/vector-icons';
import { Linking, Pressable, StyleSheet, View } from 'react-native';
import { Source, sourcesFor } from '../lib/card-sources';
import { useTheme } from '../lib/theme';
import { Card, Text } from './ui';

/** Short names for the one-line "Sources" pointer at the top of a card. */
export function sourceNames(id: string): string {
  const names = [
    ...new Set(sourcesFor(id).map((s) => s.by.replace(/ \(.*\)$/, '').replace(/,.*$/, ''))),
  ];
  return names.length > 2 ? `${names.slice(0, 2).join(', ')} and more` : names.join(' and ');
}

export function SourceRow({ source }: { source: Source }) {
  const t = useTheme();
  return (
    <Pressable
      onPress={() => Linking.openURL(source.url).catch(() => {})}
      accessibilityRole="link"
      accessibilityLabel={`${source.by}: ${source.title}. Opens in your browser.`}
      style={({ pressed }) => [s.row, pressed && { opacity: 0.7 }]}
    >
      <View style={{ flex: 1 }}>
        <Text
          style={{
            color: t.text,
            fontSize: 16,
            fontWeight: '700',
            lineHeight: 22,
          }}
        >
          {source.by}
        </Text>
        <Text style={{ color: t.accent, fontSize: 16, lineHeight: 22 }}>{source.title}</Text>
      </View>
      <Ionicons name="open-outline" size={20} color={t.accent} />
    </Pressable>
  );
}

/**
 * Where this page's advice comes from, with links. Shown on every built-in
 * card, situation and disaster page.
 */
export function SourcesCard({ id }: { id: string }) {
  const t = useTheme();
  return (
    <Card style={{ paddingBottom: 8 }}>
      <Text style={[s.label, { color: t.accent }]}>Sources</Text>
      <Text style={{ color: t.text, fontSize: 16, lineHeight: 22, marginTop: 6 }}>
        These steps are based on guidance from:
      </Text>
      {sourcesFor(id).map((src) => (
        <SourceRow key={src.by + src.title} source={src} />
      ))}
      <Text style={{ color: t.text, fontSize: 15, lineHeight: 21, marginTop: 4 }}>
        Links open in your browser when you have internet.
      </Text>
    </Card>
  );
}

const s = StyleSheet.create({
  label: {
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
  },
});
