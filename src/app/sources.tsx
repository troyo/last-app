import { useMemo } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SourceRow } from '../components/SourcesCard';
import { Text } from '../components/ui';
import { allCardSources } from '../lib/card-sources';
import { getCatalog } from '../lib/catalog';
import { useLibrary } from '../lib/LibraryContext';
import { useTheme } from '../lib/theme';
import { Spread } from '../components/Book';

// Credits every source, as the licenses require (CC BY-SA asks for attribution).
export default function Sources() {
  const t = useTheme();
  const { version } = useLibrary();
  const groups = useMemo(() => {
    const m = new Map<string, { source: string; license: string; count: number }>();
    for (const i of getCatalog().items) {
      const g = m.get(i.source) ?? {
        source: i.source,
        license: i.license,
        count: 0,
      };
      // The same publisher can appear with slightly different wording; keep the fuller one.
      if (i.license.length > g.license.length) g.license = i.license;
      g.count++;
      m.set(i.source, g);
    }
    return [...m.values()].sort((a, b) => b.count - a.count);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [version]);

  const cardSources = useMemo(() => allCardSources(), []);

  return (
    <Spread style={{ backgroundColor: t.bg }} contentContainerStyle={s.wrap}>
      <Text style={[s.h2, { color: t.text }]}>First aid and emergency cards</Text>
      <Text style={{ color: t.text, fontSize: 16, lineHeight: 22 }}>
        The built-in cards for injuries, illness, power cuts and disasters follow guidance from the
        organizations below. Each card also lists its own sources at the bottom. Tap any source to
        read it in your browser when you have internet.
      </Text>
      {cardSources.map((g) => (
        <View key={g.by} style={[s.card, { backgroundColor: t.card, borderColor: t.cardEdge }]}>
          {g.items.map((src) => (
            <SourceRow key={src.title} source={src} />
          ))}
        </View>
      ))}
      <Text style={{ color: t.text, fontSize: 16, lineHeight: 22 }}>
        This is general information, not medical advice. If you can reach emergency services or a
        medical professional, do that first.
      </Text>

      <Text style={[s.h2, { color: t.text, marginTop: 14 }]}>Guides</Text>
      <Text style={{ color: t.text, fontSize: 16, lineHeight: 22 }}>
        Every guide you download is public domain or shared under an open license. Each guide also
        shows its source at the bottom of the page.
      </Text>
      {groups.map((g) => (
        <View key={g.source} style={[s.card, { backgroundColor: t.card, borderColor: t.cardEdge }]}>
          <Text style={{ color: t.text, fontWeight: '800', fontSize: 17 }}>{g.source}</Text>
          <Text style={{ color: t.text, fontSize: 15, lineHeight: 21 }}>
            {g.license} · {g.count.toLocaleString()} {g.count === 1 ? 'item' : 'items'}
          </Text>
        </View>
      ))}
    </Spread>
  );
}

const s = StyleSheet.create({
  wrap: { padding: 20, gap: 10, paddingBottom: 40 },
  h2: { fontSize: 22, fontWeight: '800', lineHeight: 27 },
  card: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    gap: 4,
  },
});
