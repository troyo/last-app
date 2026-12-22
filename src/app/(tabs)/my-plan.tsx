// The React Compiler skips this file: it reads the ticks straight from storage while drawing,
// and the compiler would keep showing the first answer. See docs/react-compiler.md.
'use no memo';

import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect, useScrollToTop } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Heading, PhotoRow, RoundButton, Row, Rows, TabHead, Tiles } from '../../components/blocks';
import { Book, BookPage, useBook } from '../../components/Book';
import { needTitle, nextNeeds, tickNeed, useNeedSheet } from '../../components/NextUp';
import { Box } from '../../components/PowerOut';
import { Button, Card, TAB_PAGE, TabPage, Text, Tile } from '../../components/ui';
import { HAZARD_ART } from '../../lib/art';
import { getChecklists, goalChecklist, progressOf } from '../../lib/checklists';
import { HAZARDS } from '../../lib/hazards';
import { useLibrary } from '../../lib/LibraryContext';
import { getProfile } from '../../lib/place';
import { useTheme } from '../../lib/theme';
import { topicPicture } from '../../lib/topic-pictures';
import { planProgress } from '../../lib/year-plan';

// My plan: who you're getting ready, the next three things to get, and what comes after that.
export default function MyPlan() {
  const t = useTheme();
  const book = useBook();
  const scroller = useRef<React.ComponentRef<typeof ScrollView>>(null);
  useScrollToTop(scroller);
  const [, bump] = useState(0);
  const redraw = useCallback(() => bump((n) => n + 1), []);
  useFocusEffect(redraw); // ticks and answers may have changed on another page
  const { state, downloading } = useLibrary();
  const { sheet, show } = useNeedSheet(redraw);

  const profile = getProfile();
  const list = goalChecklist();
  const lists = getChecklists();
  const after = lists[lists.findIndex((l) => l.id === list.id) + 1];
  const p = progressOf(list);
  const next = nextNeeds(3, list);
  const year = planProgress();
  const hazards = profile ? HAZARDS.filter((h) => profile.hazards.includes(h.id)) : [];
  const who = profile
    ? `${profile.people} ${profile.people === 1 ? 'person' : 'people'}${profile.pets ? `, ${profile.pets} ${profile.pets === 1 ? 'pet' : 'pets'}` : ''}, ${profile.place}`
    : '';

  const first = (
    <>
      <TabHead
        path="/my-plan"
        title="My plan"
        right={
          <RoundButton
            icon="settings-sharp"
            label="Settings"
            onPress={() => router.push('/settings')}
          />
        }
      />
      {profile ? (
        <Card
          onPress={() => router.push('/place?only=home')}
          label={`Getting ready for ${list.title}. ${who}. Change this`}
          style={s.row}
        >
          <View style={{ flex: 1 }}>
            <Text style={{ color: t.text, fontSize: 20, fontWeight: '800', lineHeight: 26 }}>
              Ready for {list.title}
            </Text>
            <Text style={{ color: t.text, fontSize: 16, lineHeight: 22 }}>{who}</Text>
          </View>
          <Text style={{ color: t.accent, fontSize: 17, fontWeight: '800' }}>Edit</Text>
        </Card>
      ) : (
        <PhotoRow
          strong
          picture={topicPicture('disasters')}
          title="Make a plan that fits your home"
          sub="Takes about a minute"
          onPress={() => router.push('/place')}
        />
      )}
      <Heading>{next.length ? 'Do next' : 'All packed'}</Heading>
      <Card style={{ paddingVertical: 4 }}>
        {next.map((need, i) => (
          <View
            key={need.item.id}
            style={[
              s.need,
              i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: t.border },
            ]}
          >
            <Pressable
              onPress={() => tickNeed(need, redraw)}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: false }}
              accessibilityLabel={needTitle(need.item)}
              style={s.tick}
            >
              <Box on={false} />
              <Text
                style={{ color: t.text, fontSize: 17, fontWeight: '700', lineHeight: 23, flex: 1 }}
              >
                {needTitle(need.item)}
              </Text>
            </Pressable>
            {!!need.item.why && (
              <Pressable
                onPress={() => show(need)}
                accessibilityRole="button"
                accessibilityLabel={`Why ${needTitle(need.item)}?`}
                hitSlop={6}
                style={s.why}
              >
                <Text style={{ color: t.accent, fontSize: 16, fontWeight: '800' }}>Why?</Text>
              </Pressable>
            )}
          </View>
        ))}
        {!next.length && (
          <Text style={{ color: t.text, fontSize: 17, lineHeight: 24, paddingVertical: 14 }}>
            You have everything for {list.title}. Check the dates on food and batteries twice a
            year.
          </Text>
        )}
      </Card>
      <View style={{ gap: 8 }}>
        <View style={[s.bar, { backgroundColor: t.border }]}>
          <View
            style={{
              height: '100%',
              borderRadius: 5,
              width: `${p.total ? (p.done / p.total) * 100 : 0}%`,
              backgroundColor: t.accent,
            }}
          />
        </View>
        <Text style={{ color: t.text, fontSize: 16, textAlign: 'center' }}>
          {p.done} of {p.total} ready
        </Text>
      </View>
      <Button
        label="See the whole list"
        kind="secondary"
        onPress={() => router.push(`/checklist/${list.id}`)}
      />
    </>
  );
  const rest = (
    <>
      <Heading>If it lasts longer</Heading>
      <Rows>
        {!!after && (
          <Row
            icon="clipboard-check"
            title={`Checklist for ${after.title}`}
            sub={`${progressOf(after).done} of ${progressOf(after).total} ready`}
            onPress={() => router.push(`/checklist/${after.id}`)}
          />
        )}
        <Row
          icon="calendar-range"
          title="One-year plan"
          sub={year.done ? `${year.done} of ${year.total} done` : 'From the first hour to year two'}
          onPress={() => router.push('/plan')}
        />
        <Row
          icon="account-group"
          title="Living as a group"
          sub="People, food and jobs"
          onPress={() => router.push('/group')}
        />
      </Rows>
      {hazards.length > 0 && (
        <>
          <Heading action="Change" onAction={() => router.push('/place')}>
            Likely where you live
          </Heading>
          <Tiles across={hazards.length % 3 === 0 ? 3 : 2}>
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
          </Tiles>
        </>
      )}
      <Heading>On this phone</Heading>
      <Rows>
        <Row
          icon="bookshelf"
          title="My library"
          sub={
            downloading
              ? 'Saving your guides…'
              : state.pack
                ? 'Guides that work with no signal'
                : 'Get the free guides'
          }
          onPress={() => router.push('/packs')}
        />
      </Rows>
    </>
  );

  if (book)
    return (
      <TabPage tab="my-plan">
        <Book
          left={
            <BookPage ref={scroller} top={TAB_PAGE.top} contentContainerStyle={{ gap: 14 }}>
              {first}
            </BookPage>
          }
          right={
            <BookPage top={TAB_PAGE.top} contentContainerStyle={{ gap: 14 }}>
              {rest}
            </BookPage>
          }
        />
        {sheet}
      </TabPage>
    );
  return (
    <TabPage tab="my-plan">
      <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: t.bg }}>
        <ScrollView
          ref={scroller}
          contentContainerStyle={s.wrap}
          // Leaves room for the floating tab bar, so the last row can scroll clear of it.
          contentInsetAdjustmentBehavior="always"
        >
          {first}
          {rest}
        </ScrollView>
      </SafeAreaView>
      {sheet}
    </TabPage>
  );
}

const s = StyleSheet.create({
  wrap: { paddingHorizontal: 18, paddingTop: 14, gap: 14, paddingBottom: TAB_PAGE.bottom },
  row: { flexDirection: 'row', alignItems: 'center', gap: 13 },
  need: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  tick: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
    minHeight: 60,
    paddingVertical: 10,
  },
  why: { minHeight: 44, paddingLeft: 8, justifyContent: 'center' },
  bar: { height: 10, borderRadius: 5, overflow: 'hidden' },
});
