import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect, useScrollToTop } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Heading, Row, Rows, TabHead, Tiles } from '../../components/blocks';
import { PickUp } from '../../components/PickUp';
import { usePowerOut } from '../../components/PowerOut';
import { AppIcon, IconName, TAB_PAGE, TabPage, Text, Tile } from '../../components/ui';
import { Book, BookPage, useBook } from '../../components/Book';
import {
  ALONE,
  DISASTER_CARDS,
  EmergencyTile,
  FAMILY,
  HURT,
  URGENT,
} from '../../lib/emergency-tiles';
import { CARD_ART, HAZARD_ART } from '../../lib/art';
import { HAZARDS } from '../../lib/hazards';
import { getProfile } from '../../lib/place';
import { useLeftOff } from '../../lib/left-off';
import { findQuickHelp } from '../../lib/quick-help';
import { useTheme } from '../../lib/theme';
import { useHop } from '../../lib/way-back';
import { HelpCard } from '../help/[id]';

const iconOf = (c: EmergencyTile): IconName => c.icon ?? findQuickHelp(c.id)?.icon ?? 'medical-bag';

// "What's happening?" One page to answer it with a shaking thumb: three red buttons for what
// can't wait, what is going wrong around you, then everything else further down. Built into
// the app, so it works with no download, power or signal.
export default function Emergency() {
  const t = useTheme();
  const book = useBook();
  const powerOut = usePowerOut().ask;
  const hop = useHop();
  const left = useLeftOff();
  // Open like a book, a guide you tap opens on the right page and this list stays on the left.
  const [picked, setPicked] = useState<string | null>(null);
  const open = (id: string) => (book ? setPicked(id) : router.push(`/help/${id}`));
  // Tapping the Emergency tab again jumps back to the top.
  const scroller = useRef<React.ComponentRef<typeof ScrollView>>(null);
  useScrollToTop(scroller);
  // Your place may have changed while this tab was out of view.
  const [, refresh] = useState(0);
  useFocusEffect(useCallback(() => refresh((n) => n + 1), []));

  // Disasters likely where you live come first; the rest are right after them.
  const mine = getProfile()?.hazards ?? [];
  const hazards = [...HAZARDS].sort(
    (a, b) => Number(mine.includes(b.id)) - Number(mine.includes(a.id)),
  );

  const tiles = (list: EmergencyTile[], alarm = false) =>
    list.map((c) => (
      <Tile
        key={c.id}
        small
        alarm={alarm}
        icon={iconOf(c)}
        art={alarm ? undefined : CARD_ART[c.id]}
        title={c.title}
        label={`${c.title}. ${findQuickHelp(c.id)?.when ?? ''}`}
        onPress={() => open(c.id)}
      />
    ));
  const rows = (list: EmergencyTile[]) =>
    list.map((c) => (
      <Row key={c.id} icon={iconOf(c)} title={c.title} onPress={() => open(c.id)} />
    ));
  const sit = (id: string) => () => router.push(`/situation/${id}`);

  const now = (
    <>
      <TabHead path="/emergency" title="What’s happening?" />
      <PickUp left={left} onPress={open} />
      <Tiles>{tiles(URGENT, true)}</Tiles>
      <Pressable
        onPress={sit('hurt')}
        accessibilityRole="button"
        accessibilityLabel="Not sure what’s wrong? Answer 3 quick questions"
        style={({ pressed }) => [
          s.unsure,
          { backgroundColor: t.dangerTint },
          pressed && { opacity: 0.7 },
        ]}
      >
        <AppIcon name="question" size={24} color={t.bad} />
        <Text style={{ color: t.bad, fontSize: 18, fontWeight: '800', flex: 1 }}>
          Not sure what’s wrong?
        </Text>
        <Ionicons name="chevron-forward" size={20} color={t.bad} />
      </Pressable>
      <Heading>Something’s wrong around you</Heading>
      <Tiles>
        <Tile small art="bulb" title="Power’s out" onPress={powerOut} />
        <Tile small art="nowater" title="No water" onPress={sit('water')} />
        <Tile
          small
          art="storm"
          title="Storm coming"
          onPress={sit('storm')}
        />
        <Tile small art="leave" title="Need to leave" onPress={sit('leave')} />
        <Tile
          small
          art="hotcold"
          title="Too hot or too cold"
          onPress={sit('temp')}
        />
        <Tile small art="lost" title="Lost outdoors" onPress={() => open('lost')} />
      </Tiles>
      <Text
        style={{
          color: t.text,
          fontSize: 16,
          fontWeight: '600',
          lineHeight: 22,
          textAlign: 'center',
          marginTop: 4,
        }}
      >
        If your phone works, call for help first.
      </Text>
      <Heading>Hurt or sick</Heading>
      <Tiles>{tiles(HURT)}</Tiles>
    </>
  );
  const more = (
    <>
      <Heading>Disasters</Heading>
      <Tiles>
        {hazards.map((h) => (
          <Tile
            key={h.id}
            small
            icon={h.icon}
            art={HAZARD_ART[h.id]}
            title={h.title.replace(' and deep cold', '')}
            onPress={() => router.push(`/hazard/${h.id}`)}
          />
        ))}
        {tiles(DISASTER_CARDS)}
      </Tiles>
      <Heading>Get found or get to help</Heading>
      <Rows>
        <Row
          icon="bullhorn"
          title="Signal for help"
          sub="When phones don’t work"
          onPress={() => open('signal')}
        />
        <Row
          icon="hospital-box"
          title="Closest hospital or shelter"
          sub="Works with no signal"
          onPress={() => router.push('/closest')}
        />
        <Row
          icon="sos"
          title="Flash SOS"
          sub="Uses your screen"
          onPress={() => router.push('/tools/sos')}
        />
      </Rows>
      <Heading>Babies, older people and pets</Heading>
      <Rows>{rows(FAMILY)}</Rows>
      <Heading>If no one is coming for a while</Heading>
      <Rows>{rows(ALONE)}</Rows>
      <Pressable
        onPress={() => hop({ pathname: '/search', params: { focus: '1' } })}
        accessibilityRole="button"
        style={({ pressed }) => [
          s.find,
          { backgroundColor: t.card, borderColor: t.accent },
          pressed && { opacity: 0.7 },
        ]}
      >
        <AppIcon name="search" size={24} color={t.accent} />
        <Text style={{ color: t.text, fontSize: 18, fontWeight: '700' }}>
          Can’t find it? Search
        </Text>
      </Pressable>
      {/* Health and safety advice must show where it comes from, right where it is offered. */}
      <Pressable
        onPress={() => router.push('/sources')}
        accessibilityRole="link"
        hitSlop={6}
        style={{ marginTop: 4 }}
      >
        <Text style={{ color: t.text, fontSize: 15, lineHeight: 21, textAlign: 'center' }}>
          Based on Red Cross, CDC and FEMA guidance. Every guide lists its sources.{' '}
          <Text style={{ color: t.accent, fontSize: 15, fontWeight: '800' }}>See sources</Text>
        </Text>
      </Pressable>
    </>
  );

  if (book)
    return (
      <TabPage tab="emergency">
        <Book
          left={
            <BookPage ref={scroller} top={TAB_PAGE.top} contentContainerStyle={s.page}>
              {now}
              {picked ? more : null}
            </BookPage>
          }
          right={
            picked ? (
              <SafeAreaView edges={['top']} style={{ flex: 1 }}>
                <HelpCard key={picked} id={picked} inPage onClose={() => setPicked(null)} />
              </SafeAreaView>
            ) : (
              <BookPage top={TAB_PAGE.top} contentContainerStyle={s.page}>
                {more}
              </BookPage>
            )
          }
        />
      </TabPage>
    );

  return (
    <TabPage tab="emergency">
      <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: t.bg }}>
        <ScrollView
          ref={scroller}
          contentContainerStyle={s.wrap}
          // Leaves room for the floating tab bar, so the last row can scroll clear of it.
          contentInsetAdjustmentBehavior="always"
        >
          {now}
          {more}
        </ScrollView>
      </SafeAreaView>
    </TabPage>
  );
}

const s = StyleSheet.create({
  page: { gap: 12 },
  wrap: { paddingHorizontal: 18, paddingTop: 14, gap: 12, paddingBottom: TAB_PAGE.bottom },
  unsure: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 56,
    paddingHorizontal: 18,
    borderRadius: 28,
  },
  find: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 58,
    paddingHorizontal: 20,
    borderRadius: 29,
    borderWidth: 2,
    marginTop: 14,
  },
});
