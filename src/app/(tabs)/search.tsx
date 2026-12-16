import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useDeferredValue, useEffect, useMemo, useState } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { UpgradeNudge } from '../../components/UpgradeCard';
import { openPaywall } from '../../lib/paywall';
import { needsUnlock } from '../../lib/purchases';
import { AppIcon, Card, IconName, IconTile, TAB_PAGE, Text } from '../../components/ui';
import { TabPage } from '../../components/ui';
import { findTopic, getCatalog } from '../../lib/catalog';
import { cardsForTopic, plainTitle } from '../../lib/guide-rows';
import { Hazard } from '../../lib/hazards';
import { isDownloaded } from '../../lib/library';
import { useLibrary } from '../../lib/LibraryContext';
import { QuickHelp } from '../../lib/quick-help';
import {
  GuideHit,
  recentSearches,
  rememberSearch,
  search,
  SUGGESTED,
  warmSearch,
} from '../../lib/search';
import { HUES, TOPIC_LOOK, useTheme } from '../../lib/theme';
import { Book, BookPage, useBook } from '../../components/Book';

// The rest of the common searches, shown after tapping "More".
const MORE_SEARCHES = ['CPR', 'burns', 'snake bite', 'broken bone', 'fever', 'canning', 'garden'];

type Row =
  | { kind: 'help'; help: QuickHelp }
  | { kind: 'hazard'; hazard: Hazard }
  | { kind: 'guide'; hit: GuideHit }
  | { kind: 'locked'; count: number }
  | { kind: 'more' };
const PACK_NAME = { small: 'Small', medium: 'Medium', large: 'Large' } as const;

// Search everything: emergency cards first, then every guide in every pack.
// Guides that aren't on the phone yet still show up, marked with their pack.
export default function Search() {
  const t = useTheme();
  const book = useBook();
  const { version } = useLibrary();
  // How many guides of each topic are on this phone, so no topic is a surprise dead end.
  const savedCount = useMemo(() => {
    const n: Record<string, number> = {};
    for (const item of getCatalog().items)
      if (isDownloaded(item)) n[item.topic] = (n[item.topic] ?? 0) + 1;
    return n;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [version]);
  const [query, setQuery] = useState('');
  // "More" under the common searches shows the full list in place.
  const [allChips, setAllChips] = useState(false);
  // The box keeps its own letters, so fast typing is never lost while the list
  // catches up. `seed` only changes when the words come from somewhere else
  // (a chip, another screen), and then the box starts again from them.
  const [seed, setSeed] = useState({ text: '', n: 0 });
  const fill = (text: string) => {
    setSeed((cur) => ({ text, n: cur.n + 1 }));
    setQuery(text);
  };
  useEffect(() => {
    const timer = setTimeout(warmSearch, 300);
    return () => clearTimeout(timer);
  }, [version]);
  const [, bump] = useState(0);
  // Other screens can open Search with words already typed in.
  const { q } = useLocalSearchParams<{ q?: string }>();
  useEffect(() => {
    if (q) fill(q);
  }, [q]);

  // The letters show up at once; the list catches up a beat later.
  const asked = useDeferredValue(query);
  const results = useMemo(
    () => search(asked),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [asked, version],
  );
  const rows: Row[] = [
    ...results.help.map((help) => ({ kind: 'help', help }) as Row),
    ...results.hazards.map((hazard) => ({ kind: 'hazard', hazard }) as Row),
  ];
  // The follow-up question sits under the best two emergency cards, never above them:
  // the steps that can save a life stay at the very top.
  const sentence = asked.trim().split(/\s+/).length >= 3;
  if (results.more || (sentence && results.total + rows.length > 0))
    rows.splice(Math.min(results.help.length, 2), 0, { kind: 'more' });
  // Guides on the phone come first; the ones in packs not saved yet sit under their own heading.
  const mine = results.guides.filter((hit) => isDownloaded(hit.item));
  const locked = results.guides.filter((hit) => !isDownloaded(hit.item));
  rows.push(...mine.map((hit) => ({ kind: 'guide', hit }) as Row));
  if (locked.length > 0) {
    rows.push({ kind: 'locked', count: locked.length });
    rows.push(...locked.map((hit) => ({ kind: 'guide', hit }) as Row));
  }
  const typing = query.trim().length > 1;
  const found = results.total + results.help.length + results.hazards.length;
  const recent = recentSearches();

  const open = (go: () => void) => {
    rememberSearch(query);
    bump((n) => n + 1);
    go();
  };

  const chip = (label: string) => (
    <Pressable
      key={label}
      onPress={() => fill(label)}
      style={({ pressed }) => [
        s.chip,
        { backgroundColor: t.card, borderColor: t.cardEdge, borderWidth: 1 },
        pressed && { opacity: 0.7 },
      ]}
    >
      <Text style={{ color: t.text, fontSize: 15, fontWeight: '600' }}>{label}</Text>
    </Pressable>
  );

  const top = (
    <View style={s.top}>
      <Text style={[s.h1, { color: t.text }]}>Search</Text>
      <View style={[s.box, { backgroundColor: t.card, borderColor: t.cardEdge }]}>
        <Ionicons name="search" size={20} color={t.muted} />
        <TextInput
          key={seed.n}
          defaultValue={seed.text}
          onChangeText={setQuery}
          placeholder="Try “cut”, “no water” or “knots”"
          placeholderTextColor={t.muted}
          maxFontSizeMultiplier={1.25}
          style={[s.input, { color: t.text }]}
          clearButtonMode="while-editing"
          returnKeyType="search"
          autoCorrect={false}
          onSubmitEditing={() => rememberSearch(query)}
        />
      </View>
    </View>
  );
  const quick = (
    <>
      {recent.length > 0 && (
        <>
          <Text style={[s.label, { color: t.muted }]}>Recent</Text>
          <View style={s.chips}>{recent.slice(0, 4).map(chip)}</View>
        </>
      )}
      <Text style={[s.label, { color: t.muted }]}>People often look for</Text>
      {/* Two rows of the most common searches; "More" opens the rest right here. */}
      <View style={s.chips}>
        {(allChips ? [...SUGGESTED, ...MORE_SEARCHES] : SUGGESTED.slice(0, 4)).map(chip)}
        <Pressable
          onPress={() => setAllChips((v) => !v)}
          accessibilityRole="button"
          accessibilityLabel={allChips ? 'Show fewer searches' : 'Show more searches'}
          style={({ pressed }) => [
            s.chip,
            s.moreChip,
            { borderColor: t.accent },
            pressed && { opacity: 0.7 },
          ]}
        >
          <Text style={{ color: t.accent, fontSize: 15, fontWeight: '800' }}>
            {allChips ? 'Less' : 'More'}
          </Text>
          <Ionicons name={allChips ? 'chevron-up' : 'chevron-down'} size={16} color={t.accent} />
        </Pressable>
      </View>
      {/* Search finds guides by a word. Ask answers a whole question. Offer both here. */}
      <Pressable
        onPress={() => router.push('/ask')}
        accessibilityRole="button"
        accessibilityLabel="Ask anything. Type a question in your own words. Works offline"
        style={({ pressed }) => [
          s.ask,
          { backgroundColor: t.card, borderColor: t.cardEdge },
          pressed && { opacity: 0.9, transform: [{ scale: 0.98 }] },
        ]}
      >
        <View style={s.askHead}>
          <IconTile name="forum" hue="green" size={48} />
          <View style={{ flex: 1 }}>
            <Text style={{ color: t.text, fontSize: 21, fontWeight: '800' }}>Ask anything</Text>
            <Text style={{ color: t.text, fontSize: 15, lineHeight: 21 }}>
              Get an answer, not a list.
            </Text>
          </View>
        </View>
        {/* Looks like the box you type in, so it is plain what happens next. */}
        <View style={[s.askField, { backgroundColor: t.soft }]}>
          <Text style={{ color: t.muted, fontSize: 16, flex: 1 }} numberOfLines={1}>
            How do I make water safe to drink?
          </Text>
          <View style={[s.askGo, { backgroundColor: t.accent }]}>
            <Ionicons name="arrow-up" size={20} color={t.accentText} />
          </View>
        </View>
      </Pressable>
      <View style={{ marginTop: 14 }}>
        <UpgradeNudge where="guides" from="search" />
      </View>
    </>
  );
  const topics = (
    <>
      <Text style={[s.label, { color: t.muted }]}>Or browse a topic</Text>
      <View style={s.topics}>
        {getCatalog().topics.map((topic) => {
          const look = TOPIC_LOOK[topic.id] ?? { icon: 'book-open-variant', hue: 'teal' };
          return (
            <Pressable
              key={topic.id}
              onPress={() => router.push(`/topic/${topic.id}`)}
              style={({ pressed }) => [
                s.topic,
                { backgroundColor: t.card, borderColor: t.cardEdge, borderWidth: 1 },
                pressed && { opacity: 0.7 },
              ]}
            >
              <IconTile name={look.icon as IconName} {...HUES[look.hue]} size={40} />
              <View style={{ flex: 1 }}>
                <Text style={{ color: t.text, fontSize: 17, fontWeight: '800' }} numberOfLines={1}>
                  {topic.title}
                </Text>
                <Text style={{ color: t.text, fontSize: 15 }} numberOfLines={1}>
                  {savedCount[topic.id]
                    ? `${savedCount[topic.id].toLocaleString()} ${savedCount[topic.id] === 1 ? 'guide' : 'guides'} on this phone`
                    : cardsForTopic(topic.id).length > 0
                      ? `${cardsForTopic(topic.id).length} step-by-step guides`
                      : Object.keys(savedCount).length === 0
                        ? 'Not saved yet'
                        : 'In Unlimited'}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={t.text} />
            </Pressable>
          );
        })}
      </View>
    </>
  );
  // Someone hurt or sick typed something vague ("my leg is hurting"): ask one short
  // question so the right guide is one tap away. Otherwise offer a few nearby searches.
  const more = results.more;
  const followUp = (
    <View style={{ gap: 10, marginVertical: 2 }}>
      {more?.question && (
        <View style={[s.more, { backgroundColor: t.card, borderColor: t.accent }]}>
          <View style={s.moreHead}>
            <View style={[s.moreBadge, { backgroundColor: t.accent }]}>
              <Ionicons name="help" size={18} color={t.accentText} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ color: t.text, fontSize: 20, fontWeight: '800', lineHeight: 25 }}>
                {more.title}
              </Text>
              <Text style={{ color: t.accent, fontSize: 15, fontWeight: '700' }}>
                Tap the one that fits
              </Text>
            </View>
          </View>
          {/* Each answer is its own green button, so it reads as something to press. */}
          {more.options.map((o) => (
            <Pressable
              key={o.label}
              onPress={() => fill(o.query)}
              accessibilityRole="button"
              style={({ pressed }) => [
                s.moreRow,
                { backgroundColor: t.soft },
                pressed && { opacity: 0.6, transform: [{ scale: 0.98 }] },
              ]}
            >
              <Text
                style={{
                  color: t.accent,
                  fontSize: 17,
                  fontWeight: '700',
                  lineHeight: 22,
                  flex: 1,
                }}
              >
                {o.label}
              </Text>
              <View style={[s.moreGo, { backgroundColor: t.accent }]}>
                <Ionicons name="arrow-forward" size={16} color={t.accentText} />
              </View>
            </Pressable>
          ))}
        </View>
      )}
      {more && !more.question && (
        <View style={{ gap: 8 }}>
          <Text style={{ color: t.text, fontSize: 17, fontWeight: '800' }}>Or search for</Text>
          <View style={[s.chips, { marginBottom: 0 }]}>
            {more.options.map((o) => (
              <Pressable
                key={o.label}
                onPress={() => fill(o.query)}
                accessibilityRole="button"
                accessibilityLabel={`Search for ${o.label}`}
                style={({ pressed }) => [
                  s.alsoChip,
                  { backgroundColor: t.soft },
                  pressed && { opacity: 0.6 },
                ]}
              >
                <Ionicons name="search" size={15} color={t.accent} />
                <Text style={{ color: t.accent, fontSize: 16, fontWeight: '700' }}>{o.label}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      )}
      {/* A whole sentence is a question: Ask can answer it, not just list guides. */}
      {sentence && (
        <Pressable
          onPress={() => open(() => router.push({ pathname: '/ask', params: { q: asked.trim() } }))}
          accessibilityRole="button"
          accessibilityLabel={`Get an answer to: ${asked.trim()}`}
          style={({ pressed }) => [
            s.askRow,
            { backgroundColor: t.card, borderColor: t.cardEdge },
            pressed && { opacity: 0.7 },
          ]}
        >
          <IconTile name="forum" hue="green" size={42} />
          <View style={{ flex: 1 }}>
            <Text style={{ color: t.text, fontSize: 18, fontWeight: '800' }}>Get an answer</Text>
            <Text style={{ color: t.text, fontSize: 15, lineHeight: 21 }} numberOfLines={1}>
              Ask “{asked.trim()}”
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={t.accent} />
        </Pressable>
      )}
    </View>
  );
  const hits = (
    <FlatList
      contentInsetAdjustmentBehavior="always"
      data={rows}
      keyExtractor={(r) =>
        r.kind === 'help'
          ? `h-${r.help.id}`
          : r.kind === 'hazard'
            ? `z-${r.hazard.id}`
            : r.kind === 'locked'
              ? 'locked'
              : r.kind === 'more'
                ? 'more'
                : r.hit.item.id
      }
      contentContainerStyle={s.list}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      ListHeaderComponent={
        <Text style={{ color: t.muted, fontSize: 15, marginBottom: 2 }}>
          {found === 0 ? '' : `${found.toLocaleString()} ${found === 1 ? 'result' : 'results'}`}
        </Text>
      }
      ListEmptyComponent={
        <Text style={{ color: t.muted, fontSize: 16, lineHeight: 23, paddingTop: 8 }}>
          Nothing matches “{query.trim()}”. Try a simpler word, like “burn”, “water” or “fire”.
        </Text>
      }
      renderItem={({ item: row }) => {
        if (row.kind === 'help') {
          const h = row.help;
          return (
            <Card onPress={() => open(() => router.push(`/help/${h.id}`))} style={s.row}>
              <IconTile name={h.icon as IconName} {...HUES[h.hue]} size={42} />
              <View style={{ flex: 1 }}>
                <Text style={[s.title, { color: t.text }]}>{h.title}</Text>
                <Text
                  style={{
                    color: h.group ? t.accent : t.bad,
                    fontSize: 15,
                    fontWeight: '700',
                  }}
                >
                  {h.group ? 'Step-by-step guide' : 'Emergency steps'}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={t.muted} />
            </Card>
          );
        }
        if (row.kind === 'hazard') {
          const h = row.hazard;
          return (
            <Card onPress={() => open(() => router.push(`/hazard/${h.id}`))} style={s.row}>
              <IconTile name={h.icon as IconName} {...HUES[h.hue]} size={42} />
              <View style={{ flex: 1 }}>
                <Text style={[s.title, { color: t.text }]}>{h.title}</Text>
                <Text style={{ color: t.accent, fontSize: 15, fontWeight: '700' }}>
                  Before, during and after
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={t.muted} />
            </Card>
          );
        }
        if (row.kind === 'more') return followUp;
        if (row.kind === 'locked')
          return (
            <View style={{ paddingTop: 10, gap: 2 }}>
              <Text style={{ color: t.text, fontSize: 18, fontWeight: '800' }}>
                In packs you haven’t saved
              </Text>
              <Text style={{ color: t.text, fontSize: 15, lineHeight: 21 }}>
                {mine.length === 0 && results.help.length + results.hazards.length === 0
                  ? 'Nothing on this phone matches yet. '
                  : ''}
                Tap one to get its pack.
              </Text>
            </View>
          );
        const { item, easy } = row.hit;
        const saved = isDownloaded(item);
        const look = TOPIC_LOOK[item.topic] ?? { icon: 'book-open-variant', hue: 'teal' };
        // Keep a topic name like "First aid & health" from breaking after the "&".
        const topicName = (findTopic(item.topic)?.title ?? '').replace(/ & /g, ' &\u00A0');
        return (
          <Card
            onPress={() =>
              open(() =>
                saved
                  ? router.push(`/item/${item.id}`)
                  : needsUnlock(item.tier)
                    ? openPaywall('search')
                    : router.push('/packs'),
              )
            }
            style={s.row}
          >
            <IconTile name={look.icon as IconName} {...HUES[look.hue]} size={42} />
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={[s.title, { color: t.text }]} numberOfLines={2}>
                {plainTitle(item)}
              </Text>
              {/* Manuals come with a line we wrote; article openings read like a dictionary. */}
              {item.type === 'pdf' && !!item.summary && (
                <Text style={{ color: t.text, fontSize: 15, lineHeight: 21 }} numberOfLines={2}>
                  {item.summary}
                </Text>
              )}
              <Text style={{ color: t.text, fontSize: 15, lineHeight: 21 }}>
                {item.type === 'pdf' ? 'Full manual · ' : ''}
                {topicName}
              </Text>
              {!saved && (
                <Text style={{ color: t.warn, fontSize: 15, fontWeight: '700', lineHeight: 21 }}>
                  {needsUnlock(item.tier) ? 'In Unlimited' : `In the ${PACK_NAME[item.tier]} pack`}
                </Text>
              )}
            </View>
            {saved && easy ? (
              <Pressable
                onPress={() => open(() => router.push(`/item/${easy.id}`))}
                accessibilityRole="button"
                accessibilityLabel={`${plainTitle(item)}, short version in simple words`}
                hitSlop={8}
                style={[s.easy, { backgroundColor: t.soft }]}
              >
                <Text style={{ color: t.accent, fontSize: 15, fontWeight: '800' }}>
                  Short version
                </Text>
              </Pressable>
            ) : (
              <Ionicons name="chevron-forward" size={18} color={t.text} />
            )}
          </Card>
        );
      }}
    />
  );

  // Open like a book: you type and pick on the left page, and what you find (or the topics
  // to browse) fills the right page, so answers show up without the keyboard hiding them.
  if (book)
    return (
      <TabPage>
        <Book
          left={
            <SafeAreaView edges={['top']} style={{ flex: 1 }}>
              {top}
              <BookPage safe={false} pad={18} contentContainerStyle={{ paddingTop: 18 }}>
                {quick}
              </BookPage>
            </SafeAreaView>
          }
          right={
            typing ? (
              <SafeAreaView edges={['top']} style={{ flex: 1 }}>
                {hits}
              </SafeAreaView>
            ) : (
              <BookPage pad={18} top={18} contentContainerStyle={{ gap: 0 }}>
                {topics}
              </BookPage>
            )
          }
        />
      </TabPage>
    );

  return (
    <TabPage>
      <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: t.bg }}>
        {top}

        {!typing ? (
          <ScrollView
            contentContainerStyle={s.idle}
            keyboardShouldPersistTaps="handled"
            contentInsetAdjustmentBehavior="always"
          >
            {quick}
            {topics}
          </ScrollView>
        ) : (
          hits
        )}
      </SafeAreaView>
    </TabPage>
  );
}

const s = StyleSheet.create({
  ask: { borderRadius: 26, borderWidth: 1, padding: 16, gap: 14, marginTop: 16, marginBottom: 4 },
  askHead: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  askField: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    height: 52,
    borderRadius: 26,
    paddingLeft: 18,
    paddingRight: 6,
  },
  askGo: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  more: { borderRadius: 24, borderWidth: 1.5, padding: 14, gap: 8 },
  moreHead: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 4 },
  moreBadge: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  moreRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 50,
    paddingVertical: 10,
    paddingLeft: 16,
    paddingRight: 10,
    borderRadius: 16,
  },
  moreGo: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  alsoChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 999,
  },
  askRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 22,
    borderWidth: 1,
    padding: 12,
  },
  top: { paddingHorizontal: 18, paddingTop: 18, gap: 12 },
  h1: { fontSize: 36, fontWeight: '800', lineHeight: 42, letterSpacing: -1 },
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    borderRadius: 999,
    borderWidth: 1,
    height: 50,
  },
  input: { flex: 1, fontSize: 16, paddingVertical: 0 },
  idle: { padding: 18, gap: 10, paddingBottom: TAB_PAGE.bottom },
  label: { fontSize: 15, fontWeight: '800', textTransform: 'uppercase', letterSpacing: 0.5 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 6 },
  moreChip: { flexDirection: 'row', alignItems: 'center', gap: 4, borderWidth: 1.5 },
  chip: { paddingHorizontal: 13, paddingVertical: 7, borderRadius: 999 },
  // One per row, so no topic name has to break onto two lines.
  topics: { gap: 8 },
  topic: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
    paddingLeft: 12,
    paddingRight: 14,
    minHeight: 62,
    borderRadius: 18,
  },
  list: { padding: 18, gap: 10, paddingBottom: TAB_PAGE.bottom },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  title: { fontSize: 17, fontWeight: '800', lineHeight: 22 },
  easy: { paddingHorizontal: 12, minHeight: 36, borderRadius: 18, justifyContent: 'center' },
});
