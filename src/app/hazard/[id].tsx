import { Ionicons } from '@expo/vector-icons';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { guidePicture, Heading, PhotoRow, Picture } from '../../components/blocks';
import { SourcesCard } from '../../components/SourcesCard';
import { UpgradeNudge } from '../../components/UpgradeCard';
import { Bullets, Card, Steps, Text, TitleBar } from '../../components/ui';
import { lineFor } from '../../lib/card-lines';
import { cardLocked } from '../../lib/card-tiers';
import { findHazard } from '../../lib/hazards';
import { useTier } from '../../lib/purchases';
import { findQuickHelp } from '../../lib/quick-help';
import { readingForRating } from '../../lib/rate';
import { SHOW_ME } from '../../lib/show-me';
import { useTheme } from '../../lib/theme';
import { useHop } from '../../lib/way-back';
import { Book, BookPage, useBook } from '../../components/Book';

// One "what can happen here" guide on one page: what to do if it's happening now comes first,
// because that person can't wait, then the calm days before it and the days after.
export default function HazardScreen() {
  const hop = useHop();
  const t = useTheme();
  const book = useBook();
  const { id } = useLocalSearchParams<{ id: string }>();
  useTier(); // redraw when they unlock
  const h = findHazard(id);
  // Counts toward the star rating question, but never asks here: it may be happening now.
  const known = !!h;
  useEffect(() => {
    if (known) return readingForRating(false);
  }, [id, known]);
  if (!h) return null;
  const show = SHOW_ME[`hazard-${h.id}`];

  // What to do, and beside it what not to do and where it comes from. Open like a book,
  // the steps stay on the left page and the warnings sit on the right.
  const doing = (
    <>
      <Text style={{ color: t.text, fontSize: 17, lineHeight: 24 }}>{h.blurb}</Text>

      <Heading>If it’s happening now</Heading>
      {show && (
        <Pressable
          onPress={() => router.push(`/show/hazard-${h.id}`)}
          accessibilityRole="button"
          accessibilityLabel={`Show me what to do, in ${show.length} pictures, read aloud`}
          style={({ pressed }) => [
            s.show,
            { backgroundColor: t.card, borderColor: t.cardEdge },
            pressed && { opacity: 0.85 },
          ]}
        >
          <View style={s.thumb}>
            <Picture
              source={show[0].pics[0]}
              style={{ borderRadius: 0, width: '100%', height: '100%' }}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ color: t.text, fontSize: 18, fontWeight: '700' }}>
              Show me what to do
            </Text>
            <Text style={{ color: t.text, fontSize: 15, lineHeight: 20 }}>
              {show.length} pictures, read aloud
            </Text>
          </View>
          <View style={[s.play, { backgroundColor: t.accent }]}>
            <Ionicons name="play" size={20} color={t.accentText} style={{ marginLeft: 2 }} />
          </View>
        </Pressable>
      )}
      <Steps steps={h.during} />
      <Card style={{ paddingBottom: 6 }}>
        <Text style={{ color: t.bad, fontSize: 20, fontWeight: '800', lineHeight: 26 }}>Don’t</Text>
        <Bullets items={h.dont} kind="dont" />
      </Card>
    </>
  );
  // The step-by-step cards for this disaster. No upgrade offers here: a card that is part of
  // Unlimited only shows once they have it.
  const cards = h.cards
    .filter((c) => !cardLocked(c))
    .map(findQuickHelp)
    .filter((c) => !!c);
  const around = (
    <>
      <Heading>Step by step for this</Heading>
      {cards.map((c) => (
        <PhotoRow
          key={c.id}
          picture={guidePicture(c.id)}
          title={c.title}
          sub={lineFor(c.id)}
          onPress={() => router.push(`/help/${c.id}`)}
        />
      ))}

      <Heading>Before it comes</Heading>
      <Steps steps={h.before} />
      <Heading>When it’s over</Heading>
      <Steps steps={h.after} />

      <Card
        onPress={() => hop({ pathname: '/search', params: { q: h.search } })}
        style={[s.more, { backgroundColor: t.soft }]}
      >
        <Ionicons name="search" size={20} color={t.accent} />
        <Text style={{ color: t.text, fontSize: 15, fontWeight: '700', flex: 1 }}>
          Find more guides about this
        </Text>
        <Ionicons name="chevron-forward" size={18} color={t.muted} />
      </Card>

      {/* More guides come with the bigger packs. Hidden once you have Large. */}

      <UpgradeNudge where="guides" />

      <SourcesCard id={`hazard:${h.id}`} />

      <Text style={{ color: t.muted, fontSize: 15, lineHeight: 21, textAlign: 'center' }}>
        Steps for when you’re on your own. If officials tell you to leave, leave. General
        information, not professional advice.
      </Text>
    </>
  );

  return (
    <>
      <Stack.Screen
        options={{
          header: () => <TitleBar title={h.title} />,
        }}
      />
      {book ? (
        <Book
          style={{ backgroundColor: t.bg }}
          left={
            <BookPage safe={false} pad={18} top={4} contentContainerStyle={s.page}>
              {doing}
            </BookPage>
          }
          right={
            <BookPage safe={false} pad={18} top={4} contentContainerStyle={s.page}>
              {around}
            </BookPage>
          }
        />
      ) : (
        <ScrollView
          bounces={false}
          style={{ backgroundColor: t.bg }}
          contentContainerStyle={s.wrap}
        >
          {doing}
          {around}
        </ScrollView>
      )}
    </>
  );
}

const s = StyleSheet.create({
  page: { gap: 10 },
  wrap: { paddingHorizontal: 18, paddingTop: 4, gap: 10, paddingBottom: 40 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  title: { fontSize: 26, fontWeight: '800', lineHeight: 31, flex: 1 },
  step: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
  num: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  stepText: { flex: 1, fontSize: 16, lineHeight: 24, paddingTop: 3 },
  show: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 8,
    paddingRight: 12,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
  },
  thumb: {
    width: 84,
    height: 60,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: '#E9EFEC',
  },
  play: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  bullet: { flexDirection: 'row', gap: 8, alignItems: 'flex-start' },
  more: { flexDirection: 'row', alignItems: 'center', gap: 10 },
});
