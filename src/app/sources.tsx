import { Ionicons } from '@expo/vector-icons';
import { useMemo, useState } from 'react';
import { Linking, Pressable, StyleSheet, View } from 'react-native';
import { Heading, Rows } from '../components/blocks';
import { Spread } from '../components/Book';
import { Card, Text } from '../components/ui';
import { allCardSources, Source } from '../lib/card-sources';
import { getCatalog } from '../lib/catalog';
import { useLibrary } from '../lib/LibraryContext';
import { useTheme } from '../lib/theme';

/** How many publishers show before "See all". */
const FIRST = 8;

/** One publisher. Tap it for the pages we used, each a link. */
function Publisher(props: { by: string; items: Source[]; open: boolean; onPress: () => void }) {
  const t = useTheme();
  const { open } = props;
  const n = props.items.length;
  return (
    <View>
      <Pressable
        onPress={props.onPress}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        style={({ pressed }) => [s.row, pressed && { opacity: 0.6 }]}
      >
        <View style={{ flex: 1 }}>
          <Text style={[s.name, { color: t.text }]}>{props.by}</Text>
          <Text style={{ color: t.muted, fontSize: 15, lineHeight: 20 }}>
            {n} {n === 1 ? 'page' : 'pages'}
          </Text>
        </View>
        <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={22} color={t.accent} />
      </Pressable>
      {open &&
        props.items.map((src) => (
          <Pressable
            key={src.title + src.url}
            onPress={() => Linking.openURL(src.url).catch(() => {})}
            accessibilityRole="link"
            accessibilityLabel={`${src.title}. Opens in your browser.`}
            style={({ pressed }) => [s.link, pressed && { opacity: 0.6 }]}
          >
            <Text style={{ color: t.accent, fontSize: 16, lineHeight: 22, flex: 1 }}>
              {src.title}
            </Text>
            <Ionicons name="open-outline" size={20} color={t.accent} />
          </Pressable>
        ))}
    </View>
  );
}

// Credits every source, as the licenses require (CC BY-SA asks for attribution). The ones used
// most come first; the rest are one tap away.
export default function Sources() {
  const t = useTheme();
  const { version } = useLibrary();
  const [allCards, setAllCards] = useState(false);
  // One open at a time: opening the next closes the last.
  const [open, setOpen] = useState('');
  const [allGuides, setAllGuides] = useState(false);
  const groups = useMemo(() => {
    const m = new Map<string, { source: string; license: string; count: number }>();
    for (const i of getCatalog().items) {
      const g = m.get(i.source) ?? { source: i.source, license: i.license, count: 0 };
      // The same publisher can appear with slightly different wording; keep the fuller one.
      if (i.license.length > g.license.length) g.license = i.license;
      g.count++;
      m.set(i.source, g);
    }
    return [...m.values()].sort((a, b) => b.count - a.count);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [version]);
  const publishers = useMemo(
    () => allCardSources().sort((a, b) => b.items.length - a.items.length),
    [],
  );
  const more = (total: number, onPress: () => void) => (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [s.row, pressed && { opacity: 0.6 }]}
    >
      <Text style={{ color: t.accent, fontSize: 17, fontWeight: '800' }}>See all {total}</Text>
    </Pressable>
  );

  return (
    <Spread split={3} contentContainerStyle={{ paddingHorizontal: 18, gap: 12, paddingBottom: 40 }}>
      <Heading>First aid and emergencies</Heading>
      <Text style={{ color: t.text, fontSize: 17, lineHeight: 24 }}>
        Every step follows advice from these groups. Tap one to see the pages. Each guide lists its
        own at the bottom too.
      </Text>
      <Rows>
        {(allCards ? publishers : publishers.slice(0, FIRST)).map((g) => (
          <Publisher
            key={g.by}
            by={g.by}
            items={g.items}
            open={open === g.by}
            onPress={() => setOpen(open === g.by ? '' : g.by)}
          />
        ))}
        {!allCards && more(publishers.length, () => setAllCards(true))}
      </Rows>
      <Heading>Guides you save</Heading>
      <Text style={{ color: t.text, fontSize: 17, lineHeight: 24 }}>
        Free to share: public domain, or under an open license.
      </Text>
      <Rows>
        {(allGuides ? groups : groups.slice(0, FIRST)).map((g) => (
          <View key={g.source} style={[s.row, { minHeight: 0 }]}>
            <View style={{ flex: 1 }}>
              <Text style={[s.name, { color: t.text }]}>{g.source}</Text>
              <Text style={{ color: t.muted, fontSize: 15, lineHeight: 20 }}>
                {g.count.toLocaleString()} {g.count === 1 ? 'guide' : 'guides'} · {g.license}
              </Text>
            </View>
          </View>
        ))}
        {!allGuides && groups.length > FIRST && more(groups.length, () => setAllGuides(true))}
      </Rows>
      <Card>
        <Text style={{ color: t.text, fontSize: 16, lineHeight: 23 }}>
          This is general information, not medical advice. If you can reach a doctor or emergency
          services, do that first.
        </Text>
      </Card>
    </Spread>
  );
}

const s = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 60,
    paddingVertical: 10,
  },
  name: { fontSize: 17, fontWeight: '700', lineHeight: 22 },
  link: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 },
});
