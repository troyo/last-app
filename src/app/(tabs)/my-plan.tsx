// The React Compiler skips this file: it reads the ticks straight from storage while drawing,
// and the compiler would keep showing the first answer. See docs/react-compiler.md.
'use no memo';

import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect, useScrollToTop } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  guidePicture,
  Heading,
  PhotoRow,
  PhotoTile,
  Picture,
  RoundButton,
  Row,
  Rows,
  TabHead,
  Tiles,
} from '../../components/blocks';
import { Book, BookPage, useBook } from '../../components/Book';
import { needPicture, needTitle, nextNeeds, tickNeed, useNeedSheet } from '../../components/NextUp';
import { Box } from '../../components/PowerOut';
import { Button, Card, ColorIcon, TAB_PAGE, TabPage, Text, Tile } from '../../components/ui';
import { HAZARD_ART } from '../../lib/art';
import { getChecklists, goalChecklist, progressOf } from '../../lib/checklists';
import { HAZARDS } from '../../lib/hazards';
import { useLibrary } from '../../lib/LibraryContext';
import { getProfile } from '../../lib/place';
import { useTheme } from '../../lib/theme';
import { topicPicture } from '../../lib/topic-pictures';

// My plan: who you're getting ready, the next three things to get, and what comes after that.
export default function MyPlan() {
  const t = useTheme();
  const book = useBook();
  const narrow = useWindowDimensions().width < 350;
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
  const hazards = profile ? HAZARDS.filter((h) => profile.hazards.includes(h.id)) : [];
  const who = profile
    ? `${profile.people} ${profile.people === 1 ? 'person' : 'people'}${profile.pets ? `, ${profile.pets} ${profile.pets === 1 ? 'pet' : 'pets'}` : ''}, ${profile.place}`
    : '';

  const first = (
    <>
      {profile ? (
        <Card
          onPress={() => router.push('/place?only=home')}
          label={`Getting ready for ${list.title}. ${p.done} of ${p.total} ready. ${who}. Change this`}
          style={{ gap: 14 }}
        >
          <View style={s.row}>
            <ColorIcon name="family" size={50} />
            <View style={{ flex: 1 }}>
              <Text style={{ color: t.text, fontSize: 19, fontWeight: '800', lineHeight: 25 }}>
                Ready for {list.title}
              </Text>
              <Text style={{ color: t.text, fontSize: 16, lineHeight: 22 }}>{who}</Text>
            </View>
            <Text style={{ color: t.accent, fontSize: 17, fontWeight: '800' }}>Change</Text>
          </View>
          <View style={s.row}>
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
            <Text style={{ color: t.text, fontSize: 16, fontWeight: '700' }}>
              {p.done} of {p.total}
            </Text>
          </View>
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
      {next.map((need) => (
        <Card key={need.item.id} style={s.need}>
          <Pressable
            onPress={() => show(need)}
            accessibilityRole="button"
            accessibilityLabel={`${needTitle(need.item)}. See why it matters`}
            style={({ pressed }) => [s.what, pressed && { opacity: 0.7 }]}
          >
            <Picture
              source={needPicture(need.item.id)}
              style={[s.photo, narrow && { width: 80 }]}
            />
            <Text
              numberOfLines={3}
              style={{ color: t.text, fontSize: 17, fontWeight: '800', lineHeight: 22, flex: 1 }}
            >
              {needTitle(need.item)}
            </Text>
          </Pressable>
          <Pressable
            onPress={() => tickNeed(need, redraw)}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: false }}
            accessibilityLabel={`I have ${needTitle(need.item)}`}
            style={s.tick}
          >
            <Box on={false} />
          </Pressable>
        </Card>
      ))}
      {!next.length && (
        <Card>
          <Text style={{ color: t.text, fontSize: 17, lineHeight: 24 }}>
            You have everything for {list.title}. Check the dates on food and batteries twice a
            year.
          </Text>
        </Card>
      )}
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
      <Tiles across={after ? 3 : 2}>
        {!!after && (
          <PhotoTile
            picture={guidePicture('ration')}
            title={`List for ${after.title}`}
            onPress={() => router.push(`/checklist/${after.id}`)}
          />
        )}
        <PhotoTile
          picture={guidePicture('calendar')}
          title="One-year plan"
          onPress={() => router.push('/plan')}
        />
        <PhotoTile
          picture={guidePicture('meeting')}
          title="Living as a group"
          onPress={() => router.push('/group')}
        />
      </Tiles>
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
          art="books"
          title="My library"
          sub={
            downloading
              ? 'Saving your guides…'
              : state.pack
                ? 'Guides on this phone'
                : 'Get the free guides'
          }
          onPress={() => router.push('/packs')}
        />
      </Rows>
    </>
  );

  const head = (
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
  );

  if (book)
    return (
      <TabPage tab="my-plan">
        <Book
          left={
            <BookPage ref={scroller} top={TAB_PAGE.top} contentContainerStyle={s.page}>
              {head}
              {first}
            </BookPage>
          }
          right={
            <BookPage top={TAB_PAGE.top} contentContainerStyle={s.page}>
              {rest}
            </BookPage>
          }
        />
        {sheet}
      </TabPage>
    );

  return (
    <TabPage tab="my-plan">
      <SafeAreaView edges={['top']} style={{ flex: 1 }}>
        <ScrollView
          ref={scroller}
          contentContainerStyle={s.wrap}
          contentInsetAdjustmentBehavior="always"
        >
          {head}
          {first}
          {rest}
        </ScrollView>
      </SafeAreaView>
      {sheet}
    </TabPage>
  );
}

const s = StyleSheet.create({
  page: { gap: 12 },
  wrap: { paddingHorizontal: 18, paddingTop: 14, gap: 12, paddingBottom: TAB_PAGE.bottom },
  row: { flexDirection: 'row', alignItems: 'center', gap: 13 },
  need: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 0,
    paddingVertical: 0,
    paddingHorizontal: 0,
  },
  what: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 13, padding: 10 },
  photo: { width: 104, height: 76, borderRadius: 14, overflow: 'hidden' },
  tick: { alignSelf: 'stretch', width: 54, alignItems: 'center', justifyContent: 'center' },
  bar: { flex: 1, height: 10, borderRadius: 5, overflow: 'hidden' },
});
