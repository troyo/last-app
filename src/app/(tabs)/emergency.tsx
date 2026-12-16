import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect, useScrollToTop } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { IconName, IconTile, PageTitle, TAB_PAGE, Text } from '../../components/ui';
import { TabPage } from '../../components/ui';
import { Book, BookPage, useBook, sideSafe } from '../../components/Book';
import { UpgradeNudge } from '../../components/UpgradeCard';
import { cardLocked } from '../../lib/card-tiers';
import { HAZARDS } from '../../lib/hazards';
import { getProfile } from '../../lib/place';
import { useTier } from '../../lib/purchases';
import { helpText, QUICK_HELP, QuickHelp } from '../../lib/quick-help';
import { HUES, useTheme } from '../../lib/theme';
import { HelpCard } from '../help/[id]';

// Every "what do I do right now" card as big tiles you can hit with a shaking
// thumb. Built into the app, so it works with no download, power or signal.
export default sideSafe(Emergency);

function Emergency() {
  const t = useTheme();
  const book = useBook();
  // Open like a book, a card you tap opens on the right page and the list stays on the left.
  const [picked, setPicked] = useState<string | null>(null);
  const open = (id: string) => (book ? setPicked(id) : router.push(`/help/${id}`));
  // Tapping the Emergency tab again jumps back to the top.
  const scroller = useRef<React.ComponentRef<typeof ScrollView>>(null);
  useScrollToTop(scroller);
  const [filter, setFilter] = useState('');
  // Your place may have changed while this tab was out of view.
  const [, refresh] = useState(0);
  useFocusEffect(useCallback(() => refresh((n) => n + 1), []));

  const want = filter.trim().toLowerCase();
  const fits = (...texts: string[]) => !want || texts.join(' ').toLowerCase().includes(want);
  const all = QUICK_HELP.filter((h) => fits(helpText(h)));
  const cards = all.filter((h) => !h.group);
  // Do-it-yourself fixes for life with no power: light, cooking, toilet, food, phone.
  const outage = all.filter((h) => h.group === 'outage');
  // Cars, fuel and bicycles; then batteries, solar, generators and radios.
  // Free cards come first; the ones that need Unlimited follow, marked with a small pill.
  useTier();
  const freeFirst = (list: typeof all) =>
    [...list].sort((a, b) => Number(cardLocked(a.id)) - Number(cardLocked(b.id)));
  // Big emergencies (nuclear, pandemic, riots), babies and pets, then storm clean-up.
  const crisis = freeFirst(all.filter((h) => h.group === 'crisis'));
  const family = freeFirst(all.filter((h) => h.group === 'family'));
  const cleanup = freeFirst(all.filter((h) => h.group === 'cleanup'));
  // Camping with no signal: the start-here card first, then free before Unlimited.
  const camp = freeFirst(all.filter((h) => h.group === 'camp'));
  const vehicle = freeFirst(all.filter((h) => h.group === 'vehicle'));
  const electric = freeFirst(all.filter((h) => h.group === 'electric'));
  // Skills for the weeks and months after: toilets, food, sickness, growing.
  const long = all.filter((h) => h.group === 'long');
  // For the years after: growing, making and running a community.
  const rebuild = all.filter((h) => h.group === 'rebuild');
  // Disasters likely where you live come first; the rest are still one tap away.
  const mine = getProfile()?.hazards ?? [];
  const hazards = HAZARDS.filter((h) => fits(h.title, h.blurb, h.search)).sort(
    (a, b) => Number(mine.includes(b.id)) - Number(mine.includes(a.id)),
  );

  // The life-and-death cards, and everything after them. One page on a phone. Open like a
  // book, the urgent cards own the left page and the rest is on the right.
  const urgent = (
    <>
      <PageTitle>Emergency</PageTitle>
      <Text style={{ color: t.text, fontSize: 16, lineHeight: 22 }}>
        Step-by-step help for when no one is coming.
      </Text>
      <Pressable onPress={() => router.push('/sources')} accessibilityRole="link" hitSlop={6}>
        <Text style={{ color: t.text, fontSize: 15, lineHeight: 21 }}>
          Based on Red Cross, CDC and FEMA guidance. Every card lists its sources.{' '}
          <Text style={{ color: t.accent, fontSize: 15, fontWeight: '800' }}>See sources</Text>
        </Text>
      </Pressable>
      <View style={[s.box, { backgroundColor: t.card, borderColor: t.cardEdge }]}>
        <Ionicons name="search" size={20} color={t.text} />
        <TextInput
          value={filter}
          onChangeText={setFilter}
          placeholder="What’s happening?"
          placeholderTextColor={t.muted}
          autoCorrect={false}
          clearButtonMode="while-editing"
          maxFontSizeMultiplier={1.25}
          style={[s.input, { color: t.text }]}
        />
      </View>

      {cards.length > 0 && (
        <View style={s.grid}>
          {cards.map((h) => (
            <Pressable
              key={h.id}
              onPress={() => open(h.id)}
              accessibilityRole="button"
              accessibilityLabel={`${h.title}. ${h.when}`}
              style={({ pressed }) => [
                s.tile,
                { backgroundColor: t.card, borderColor: t.cardEdge },
                pressed && { opacity: 0.75, transform: [{ scale: 0.98 }] },
              ]}
            >
              <IconTile name={h.icon as IconName} {...HUES[h.hue]} size={48} />
              <Text style={[s.tileText, { color: t.text }]} numberOfLines={2}>
                {h.title}
              </Text>
            </Pressable>
          ))}
        </View>
      )}
    </>
  );
  const more = (
    <>
      {outage.length > 0 && (
        <>
          <Text style={[s.h2, { color: t.text }]}>When the power is out</Text>
          <Text style={{ color: t.text, fontSize: 16, lineHeight: 22 }}>
            Do-it-yourself fixes with what’s in the house.
          </Text>
          <View style={s.grid}>
            {outage.map((h) => (
              <Pressable
                key={h.id}
                onPress={() => open(h.id)}
                accessibilityRole="button"
                accessibilityLabel={`${h.title}. ${h.when}`}
                style={({ pressed }) => [
                  s.tile,
                  { backgroundColor: t.card, borderColor: t.cardEdge },
                  pressed && { opacity: 0.75, transform: [{ scale: 0.98 }] },
                ]}
              >
                <IconTile name={h.icon as IconName} {...HUES[h.hue]} size={48} />
                <Text style={[s.tileText, { color: t.text }]} numberOfLines={2}>
                  {h.title}
                </Text>
              </Pressable>
            ))}
          </View>
        </>
      )}

      <CardSection
        open={open}
        title="Camping with no signal"
        blurb="Out in the wild with no way to call. Everything for the trip, and for living outside if you have to."
        cards={camp}
      />
      <CardSection
        open={open}
        title="Big emergencies"
        blurb="Fallout, a spreading disease, or riots nearby."
        cards={crisis}
      />
      <CardSection
        open={open}
        title="Babies and pets"
        blurb="Feeding, warmth and safety for the ones who need you most."
        cards={family}
      />
      <CardSection
        open={open}
        title="After the storm"
        blurb="Clean up without getting hurt."
        cards={cleanup}
      />

      {vehicle.length > 0 && (
        <>
          <Text style={[s.h2, { color: t.text }]}>Vehicles and fuel</Text>
          <Text style={{ color: t.text, fontSize: 16, lineHeight: 22 }}>
            Keep a car or a bike moving with no mechanic.
          </Text>
          <View style={s.grid}>
            {vehicle.map((h) => (
              <Pressable
                key={h.id}
                onPress={() => open(h.id)}
                accessibilityRole="button"
                accessibilityLabel={`${h.title}. ${h.when}${cardLocked(h.id) ? ' Needs Unlimited.' : ''}`}
                style={({ pressed }) => [
                  s.tile,
                  { backgroundColor: t.card, borderColor: t.cardEdge },
                  pressed && { opacity: 0.75, transform: [{ scale: 0.98 }] },
                ]}
              >
                <IconTile name={h.icon as IconName} {...HUES[h.hue]} size={48} />
                <Text style={[s.tileText, { color: t.text }]} numberOfLines={2}>
                  {h.title}
                </Text>
                {cardLocked(h.id) && (
                  <View style={[s.pill, { backgroundColor: t.sun }]}>
                    <Text style={s.pillText}>Unlimited</Text>
                  </View>
                )}
              </Pressable>
            ))}
          </View>
        </>
      )}

      {electric.length > 0 && (
        <>
          <Text style={[s.h2, { color: t.text }]}>Power, batteries and radio</Text>
          <Text style={{ color: t.text, fontSize: 16, lineHeight: 22 }}>
            Make, store and use power from what’s around you.
          </Text>
          <View style={s.grid}>
            {electric.map((h) => (
              <Pressable
                key={h.id}
                onPress={() => open(h.id)}
                accessibilityRole="button"
                accessibilityLabel={`${h.title}. ${h.when}${cardLocked(h.id) ? ' Needs Unlimited.' : ''}`}
                style={({ pressed }) => [
                  s.tile,
                  { backgroundColor: t.card, borderColor: t.cardEdge },
                  pressed && { opacity: 0.75, transform: [{ scale: 0.98 }] },
                ]}
              >
                <IconTile name={h.icon as IconName} {...HUES[h.hue]} size={48} />
                <Text style={[s.tileText, { color: t.text }]} numberOfLines={2}>
                  {h.title}
                </Text>
                {cardLocked(h.id) && (
                  <View style={[s.pill, { backgroundColor: t.sun }]}>
                    <Text style={s.pillText}>Unlimited</Text>
                  </View>
                )}
              </Pressable>
            ))}
          </View>
        </>
      )}

      {long.length > 0 && (
        <>
          <Text style={[s.h2, { color: t.text }]}>For the long haul</Text>
          <Text style={{ color: t.text, fontSize: 16, lineHeight: 22 }}>
            Skills for the weeks and months with no help.
          </Text>
          <View style={s.grid}>
            {long.map((h) => (
              <Pressable
                key={h.id}
                onPress={() => open(h.id)}
                accessibilityRole="button"
                accessibilityLabel={`${h.title}. ${h.when}`}
                style={({ pressed }) => [
                  s.tile,
                  { backgroundColor: t.card, borderColor: t.cardEdge },
                  pressed && { opacity: 0.75, transform: [{ scale: 0.98 }] },
                ]}
              >
                <IconTile name={h.icon as IconName} {...HUES[h.hue]} size={48} />
                <Text style={[s.tileText, { color: t.text }]} numberOfLines={2}>
                  {h.title}
                </Text>
              </Pressable>
            ))}
          </View>
        </>
      )}

      {rebuild.length > 0 && (
        <>
          <Text style={[s.h2, { color: t.text }]}>Rebuild</Text>
          <Text style={{ color: t.text, fontSize: 16, lineHeight: 22 }}>
            Year two and after: make what you need and pass it on.
          </Text>
          <View style={s.grid}>
            {rebuild.map((h) => (
              <Pressable
                key={h.id}
                onPress={() => open(h.id)}
                accessibilityRole="button"
                accessibilityLabel={`${h.title}. ${h.when}`}
                style={({ pressed }) => [
                  s.tile,
                  { backgroundColor: t.card, borderColor: t.cardEdge },
                  pressed && { opacity: 0.75, transform: [{ scale: 0.98 }] },
                ]}
              >
                <IconTile name={h.icon as IconName} {...HUES[h.hue]} size={48} />
                <Text style={[s.tileText, { color: t.text }]} numberOfLines={2}>
                  {h.title}
                </Text>
              </Pressable>
            ))}
          </View>
        </>
      )}

      {/* Thousands more guides come with the bigger packs. Hidden once you have Large. */}
      {!want && (
        <View style={{ marginTop: 10 }}>
          <UpgradeNudge where="guides" />
        </View>
      )}

      {hazards.length > 0 && (
        <>
          <Text style={[s.h2, { color: t.text }]}>Disasters</Text>
          <Text style={{ color: t.text, fontSize: 16, lineHeight: 22 }}>
            What to do before, during and after.
          </Text>
          <View style={s.grid}>
            {hazards.map((h) => (
              <Pressable
                key={h.id}
                onPress={() => router.push(`/hazard/${h.id}`)}
                accessibilityRole="button"
                style={({ pressed }) => [
                  s.tile,
                  s.tall,
                  { backgroundColor: t.card, borderColor: t.cardEdge },
                  pressed && { opacity: 0.75, transform: [{ scale: 0.98 }] },
                ]}
              >
                <IconTile name={h.icon as IconName} {...HUES[h.hue]} size={48} />
                <Text style={[s.tileText, { color: t.text }]} numberOfLines={2}>
                  {h.title}
                </Text>
                {/* In the flow under the name, so it can never sit on top of the icon. */}
                {mine.includes(h.id) && (
                  <View style={[s.badge, { backgroundColor: t.sun }]}>
                    <Text style={s.badgeText}>Your area</Text>
                  </View>
                )}
              </Pressable>
            ))}
          </View>
        </>
      )}

      {all.length + hazards.length === 0 && (
        <View style={{ gap: 12, paddingTop: 6 }}>
          <Text style={{ color: t.text, fontSize: 17, lineHeight: 24 }}>
            No emergency card matches “{filter.trim()}”. The guides may still cover it.
          </Text>
          <Pressable
            onPress={() => router.push({ pathname: '/search', params: { q: filter.trim() } })}
          >
            <Text style={{ color: t.accent, fontSize: 17, fontWeight: '800' }}>
              Search all guides for it
            </Text>
          </Pressable>
        </View>
      )}
    </>
  );

  if (book)
    return (
      <TabPage>
        <Book
          left={
            <BookPage
              ref={scroller}
              top={TAB_PAGE.top}
              contentContainerStyle={s.page}
              keyboardDismissMode="on-drag"
            >
              {urgent}
              {picked ? more : null}
            </BookPage>
          }
          right={
            picked ? (
              <SafeAreaView edges={['top']} style={{ flex: 1 }}>
                <HelpCard key={picked} id={picked} inPage onClose={() => setPicked(null)} />
              </SafeAreaView>
            ) : (
              <BookPage
                top={TAB_PAGE.top}
                contentContainerStyle={s.page}
                keyboardDismissMode="on-drag"
              >
                {more}
              </BookPage>
            )
          }
        />
      </TabPage>
    );

  return (
    <TabPage>
      <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: t.bg }}>
        <ScrollView
          ref={scroller}
          contentContainerStyle={s.wrap}
          // Leaves room for the floating tab bar, so the last card can scroll clear of it.
          contentInsetAdjustmentBehavior="always"
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
        >
          {urgent}
          {more}
        </ScrollView>
      </SafeAreaView>
    </TabPage>
  );
}

/** A titled group of card tiles. Cards that need Unlimited get a small pill under the name. */
function CardSection({
  title,
  blurb,
  cards,
  open,
}: {
  title: string;
  blurb: string;
  cards: QuickHelp[];
  open: (id: string) => void;
}) {
  const t = useTheme();
  if (cards.length === 0) return null;
  return (
    <>
      <Text style={[s.h2, { color: t.text }]}>{title}</Text>
      <Text style={{ color: t.text, fontSize: 16, lineHeight: 22 }}>{blurb}</Text>
      <View style={s.grid}>
        {cards.map((h) => (
          <Pressable
            key={h.id}
            onPress={() => open(h.id)}
            accessibilityRole="button"
            accessibilityLabel={`${h.title}. ${h.when}${cardLocked(h.id) ? ' Needs Unlimited.' : ''}`}
            style={({ pressed }) => [
              s.tile,
              { backgroundColor: t.card, borderColor: t.cardEdge },
              pressed && { opacity: 0.75, transform: [{ scale: 0.98 }] },
            ]}
          >
            <IconTile name={h.icon as IconName} {...HUES[h.hue]} size={48} />
            <Text style={[s.tileText, { color: t.text }]} numberOfLines={2}>
              {h.title}
            </Text>
            {cardLocked(h.id) && (
              <View style={[s.pill, { backgroundColor: t.sun }]}>
                <Text style={s.pillText}>Unlimited</Text>
              </View>
            )}
          </Pressable>
        ))}
      </View>
    </>
  );
}

const s = StyleSheet.create({
  // Room at the bottom so the last tiles clear the floating tab bar.
  page: { gap: 12 },
  wrap: { paddingHorizontal: 20, paddingTop: 14, gap: 12, paddingBottom: TAB_PAGE.bottom },
  h2: { fontSize: 22, fontWeight: '800', marginTop: 14, letterSpacing: -0.4 },
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    borderRadius: 999,
    borderWidth: 1,
    height: 52,
  },
  input: { flex: 1, fontSize: 17, paddingVertical: 0 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10 },
  // Marks a card that needs Unlimited. Sits under the title so it never covers the icon.
  pill: { paddingHorizontal: 9, paddingVertical: 1, borderRadius: 999 },
  pillText: { color: '#3A2A00', fontSize: 15, fontWeight: '700' },
  tile: {
    // Two to a row, always. An odd one out stays the same size instead of stretching.
    width: '48.5%',
    // The same height for every tile in a row; a tile with an Unlimited pill grows and its row follows.
    minHeight: 132,
    paddingBottom: 14,
    borderRadius: 24,
    borderWidth: 1,
    alignItems: 'center',
    // Icons sit at the same height in every tile of a row, names start right under them.
    justifyContent: 'flex-start',
    paddingTop: 20,
    gap: 10,
    paddingHorizontal: 10,
    shadowColor: '#0B1A15',
    shadowOpacity: 0.06,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
  },
  tileText: { fontSize: 17, fontWeight: '700', lineHeight: 21, textAlign: 'center' },
  tall: { height: 160, paddingBottom: 14 },
  badge: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 999 },
  badgeText: { fontSize: 14, fontWeight: '800', color: '#3D2A00' },
});
