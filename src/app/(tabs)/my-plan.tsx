// The React Compiler skips this file: it reads the ticks straight from storage while drawing,
// and the compiler would keep showing the first answer. See docs/react-compiler.md.
'use no memo';

import { router, useFocusEffect, useScrollToTop } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Heading, RoundButton, Row, Rows, TabHead, Tiles } from '../../components/blocks';
import { Book, BookPage, useBook } from '../../components/Book';
import { ItemPicture, needTitle, nextNeeds, tickNeed, useNeedSheet } from '../../components/NextUp';
import { FamilyPicture, Trail } from '../../components/PlanParts';
import { Button, Card, TAB_PAGE, TabPage, Text, Tile } from '../../components/ui';
import { getChecklists, progressOf } from '../../lib/checklists';
import { getProfile } from '../../lib/place';
import { areasOf, currentStep, unasked } from '../../lib/plan';
import { useTheme } from '../../lib/theme';

// My plan answers two questions: how long could our home last, and what do we get next? It takes
// one step at a time (3 days, then 2 weeks, 3 months, a year) so it never looks like a mountain.
export default function MyPlan() {
  const t = useTheme();
  const book = useBook();
  const narrow = useWindowDimensions().width < 350;
  const scroller = useRef<React.ComponentRef<typeof ScrollView>>(null);
  useScrollToTop(scroller);
  const [, bump] = useState(0);
  const redraw = useCallback(() => bump((n) => n + 1), []);
  useFocusEffect(redraw); // ticks and answers may have changed on another page
  const { sheet, show } = useNeedSheet(redraw);

  const profile = getProfile();
  const lists = getChecklists();
  const step = currentStep();
  const p = progressOf(step);
  const left = p.total - p.done;
  const at = lists.indexOf(step);
  const before = lists[at - 1];
  const areas = areasOf(step);
  const local = areas.find((a) => a.id === 'place');
  const grid = areas.filter((a) => a.id !== 'place');
  const toAsk = unasked(step).length;
  const next = toAsk ? undefined : nextNeeds(1, step)[0];
  const openArea = (id: string) => router.push(`/checklist/${step.id}?area=${id}`);
  // Before the check nobody knows what's missing yet, so it only says how many there are.
  const toGet = (n: number) =>
    !n ? 'All set' : toAsk ? `${n} ${n === 1 ? 'thing' : 'things'}` : `${n} to get`;
  const who = profile
    ? `${profile.people} ${profile.people === 1 ? 'person' : 'people'}${profile.pets ? `, ${profile.pets} ${profile.pets === 1 ? 'pet' : 'pets'}` : ''}`
    : '';

  const trail = <Trail lists={lists} step={step} finished={!left} />;
  const title = (words: string) => (
    <Text accessibilityRole="header" style={[s.big, { color: t.text }]}>
      {words}
    </Text>
  );

  const first = (
    <>
      {toAsk > 0 ? (
        // Not checked yet: one question they can answer, instead of a list of boxes.
        <Card style={s.hero}>
          <FamilyPicture />
          <View style={s.heroWords}>
            {title(`Could your home\nlast ${step.title}?`)}
            <Text style={{ color: t.text, fontSize: 17, lineHeight: 24 }}>
              {toAsk < p.total - p.done
                ? `${toAsk} more to check. You’ll see what you have and what to get.`
                : before
                  ? `You’re ready for ${before.title}. See what the next step takes.`
                  : 'No power, no water, no shops. See what you already have in about 2 minutes.'}
            </Text>
            <Button
              label={toAsk < p.total - p.done ? 'Carry on' : 'Check my home'}
              onPress={() => router.push(`/plan-check?step=${step.id}`)}
              style={{ marginVertical: 8 }}
            />
            {trail}
          </View>
        </Card>
      ) : next ? (
        <>
          <Card style={{ gap: 18, paddingVertical: 20 }}>
            {title(
              left === 1
                ? `One thing to get\nto last ${step.title}`
                : `${left} things to get\nto last ${step.title}`,
            )}
            {trail}
          </Card>
          <Heading>Get this next</Heading>
          <Card style={s.hero}>
            <Pressable
              onPress={() => show(next)}
              accessibilityRole="button"
              accessibilityLabel={`${needTitle(next.item)}. See why it matters`}
              style={({ pressed }) => [s.next, pressed && { opacity: 0.7 }]}
            >
              <ItemPicture
                id={next.item.id}
                size={narrow ? 78 : 104}
                style={[s.nextPicture, narrow && { width: 96, height: 96 }]}
              />
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={{ color: t.text, fontSize: 21, fontWeight: '800', lineHeight: 27 }}>
                  {needTitle(next.item)}
                </Text>
                {!!next.item.why && (
                  <Text style={{ color: t.accent, fontSize: 16, fontWeight: '800' }}>
                    Why it matters
                  </Text>
                )}
              </View>
            </Pressable>
            <Button
              label="I have it"
              onPress={() => tickNeed(next, redraw)}
              style={{ marginHorizontal: 14, marginBottom: 14 }}
            />
          </Card>
          <Rows>
            <Row
              art="list"
              title="Shopping list"
              sub={`${left} ${left === 1 ? 'thing' : 'things'} to get`}
              onPress={() => router.push(`/checklist/${step.id}?left=1`)}
            />
          </Rows>
        </>
      ) : (
        <Card style={s.hero}>
          <FamilyPicture />
          <View style={s.heroWords}>
            {title('Your home can\nlast a year')}
            <Text style={{ color: t.text, fontSize: 17, lineHeight: 24, marginBottom: 8 }}>
              Check the dates on food and batteries twice a year.
            </Text>
            {trail}
          </View>
        </Card>
      )}
    </>
  );
  const rest = (
    <>
      <Heading>{left ? `What ${step.title} takes` : 'What you have'}</Heading>
      <Tiles across={grid.length % 3 === 0 ? 3 : 2}>
        {grid.map((a) => (
          <Tile
            key={a.id}
            small
            art={a.art}
            title={a.short}
            sub={toGet(a.left)}
            label={`${a.title}. ${toGet(a.left)}`}
            onPress={() => openArea(a.id)}
          />
        ))}
      </Tiles>
      <Rows>
        {local && profile && (
          <Row
            art="where"
            title={`Extra for ${profile.place}`}
            sub={toGet(local.left)}
            onPress={() => openArea('place')}
          />
        )}
        <Row
          art="family"
          title={profile ? who : 'Who lives with you?'}
          sub={profile ? 'Amounts fit your home' : 'So the amounts fit your home'}
          end={
            <Text style={{ color: t.accent, fontSize: 16, fontWeight: '800' }}>
              {profile ? 'Change' : 'Add'}
            </Text>
          }
          onPress={() => router.push(profile ? '/place?only=home' : '/place')}
        />
      </Rows>
      <Heading>If it lasts for months</Heading>
      <Rows>
        <Row
          art="calendar"
          title="One-year plan"
          sub="What to do, season by season"
          onPress={() => router.push('/plan')}
        />
        <Row
          art="cabin"
          title="Living as a group"
          sub="Share work, keep watch"
          onPress={() => router.push('/group')}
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
  hero: { padding: 0, paddingVertical: 0, paddingHorizontal: 0, overflow: 'hidden' },
  heroWords: { padding: 18, gap: 8 },
  big: { fontSize: 26, fontWeight: '800', lineHeight: 32, letterSpacing: -0.4 },
  next: { flexDirection: 'row', alignItems: 'center', gap: 16, padding: 14 },
  nextPicture: { width: 132, height: 132, aspectRatio: undefined, borderRadius: 20 },
});
