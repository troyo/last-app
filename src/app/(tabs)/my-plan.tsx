// The React Compiler skips this file: it reads the ticks straight from storage while drawing,
// and the compiler would keep showing the first answer. See docs/react-compiler.md.
'use no memo';

import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect, useScrollToTop } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Heading, RoundButton, Row, Rows, Sheet, TabHead, Tiles } from '../../components/blocks';
import { Book, BookPage, useBook } from '../../components/Book';
import { say } from '../../components/Floats';
import { ItemPicture, needTitle, nextNeeds, useNeedSheet } from '../../components/NextUp';
import { PlanPicture } from '../../components/PlanParts';
import { Button, Card, ColorIcon, TAB_PAGE, TabPage, Text, Tile } from '../../components/ui';
import type { Art } from '../../lib/art';
import { progressOf } from '../../lib/checklists';
import { setWin, Win, winsLeft } from '../../lib/free-wins';
import { artFor, callable, getOurPlan, hasPlan, sayPlace } from '../../lib/our-plan';
import { getProfile } from '../../lib/place';
import { areasOf, currentStep, unasked } from '../../lib/plan';
import { daysWords, homeLasts } from '../../lib/supplies';
import { useTheme } from '../../lib/theme';
import { useHop } from '../../lib/way-back';

// My plan, most useful first: what would we do, how long would we last, what can we do today for
// free, and only then what to buy. Buying goes one step at a time (3 days, 2 weeks, 3 months, a
// year) so it never looks like a mountain.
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
  const hop = useHop();
  // The free thing being shown. It stays while the panel slides away.
  const [winShown, setWinShown] = useState<Win | null>(null);
  const [winOpen, setWinOpen] = useState(false);

  const profile = getProfile();
  const step = currentStep();
  const p = progressOf(step);
  const left = p.total - p.done;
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

  const plan = getOurPlan();
  const made = hasPlan(plan);
  const alone = profile?.people === 1;
  const call = callable(plan)[0];
  const lasts = homeLasts();
  const wins = winsLeft().slice(0, 3);
  const winDone = (w: Win) => {
    setWinOpen(false);
    setWin(w.id, true);
    redraw();
    say('Done. That’s one less thing to worry about.', () => {
      setWin(w.id, false);
      redraw();
    });
  };
  const word = (words: string) => (
    <Text style={{ color: t.accent, fontSize: 16, fontWeight: '800' }}>{words}</Text>
  );
  const answer = (art: Art, value: string, what: string) => (
    <Row
      art={art}
      title={sayPlace(value) || what}
      sub={value ? what : 'Not picked yet'}
      end={<View />}
      onPress={() => router.push('/our-plan')}
    />
  );

  const first = (
    <>
      {made ? (
        <>
          <Heading action="Change" onAction={() => router.push('/plan-make')}>
            If something happens
          </Heading>
          <Rows style={{ paddingBottom: 14 }}>
            {!alone &&
              answer(
                artFor(plan.meetNear || plan.meetFar, 'meet'),
                plan.meetNear || plan.meetFar,
                'Meet here',
              )}
            {answer(
              artFor(plan.goTo || plan.goBackup, 'leave'),
              plan.goTo || plan.goBackup,
              'Go here if home isn’t safe',
            )}
            {answer('phone', call?.name.trim() || call?.phone.trim() || '', 'Call or text')}
            <Button
              label="Open the full plan"
              onPress={() => router.push('/our-plan')}
              style={{ marginTop: 12 }}
            />
          </Rows>
        </>
      ) : (
        <Card style={s.hero}>
          <PlanPicture />
          <View style={s.heroWords}>
            <Text accessibilityRole="header" style={[s.big, { color: t.text }]}>
              {'If disaster hit tonight,\nwhat would you do?'}
            </Text>
            <Text style={{ color: t.text, fontSize: 17, lineHeight: 24 }}>
              {alone
                ? 'Pick where to go and who to call. It’s free, and it opens with no signal.'
                : 'Pick where to meet, where to go and who to call. It’s free, and it opens with no signal.'}
            </Text>
            <Button
              label={alone ? 'Make my plan' : 'Make our plan'}
              onPress={() => router.push('/plan-make')}
              style={{ marginTop: 8 }}
            />
          </View>
        </Card>
      )}

      <Heading action={lasts.counted ? 'Change' : undefined} onAction={() => router.push('/count')}>
        {lasts.counted ? 'How long you’d last' : 'How long would you last?'}
      </Heading>
      {lasts.counted ? (
        <Card onPress={() => router.push('/count')} style={{ gap: 14, paddingVertical: 16 }}>
          <View style={{ flexDirection: 'row', gap: 12 }}>
            {(
              [
                ['Water', lasts.water, 'jug'],
                ['Food', lasts.food, 'cans'],
              ] as [string, number, Art][]
            ).map(([name, days, art]) => (
              <View key={name} accessible style={s.stat}>
                {!narrow && <ColorIcon name={art} size={50} />}
                <View style={{ flex: 1 }}>
                  <Text
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    style={{ color: t.text, fontSize: 24, fontWeight: '800', lineHeight: 30 }}
                  >
                    {days ? daysWords(days) : 'None'}
                  </Text>
                  <Text style={{ color: t.text, fontSize: 16, lineHeight: 21 }}>{name}</Text>
                </View>
              </View>
            ))}
          </View>
          {!!lasts.mark && (
            <Text style={{ color: t.text, fontSize: 17, fontWeight: '600', lineHeight: 24 }}>
              {lasts.short === 'water'
                ? `Water runs out first. ${lasts.gallons} more ${lasts.gallons === 1 ? 'gallon' : 'gallons'} gets you to ${daysWords(lasts.mark).toLowerCase()}.`
                : `Food runs out first. Aim for ${daysWords(lasts.mark).toLowerCase()} next.`}
            </Text>
          )}
        </Card>
      ) : (
        <Rows>
          <Row
            art="jug"
            title="Count your water and food"
            sub="A rough guess is fine. 1 minute"
            onPress={() => router.push('/count')}
          />
        </Rows>
      )}

      {wins.length > 0 && (
        <>
          <Heading>Free, and done in minutes</Heading>
          <Rows>
            {wins.map((w) => (
              <Row
                key={w.id}
                art={w.art}
                title={w.title}
                sub={w.time}
                onPress={() => {
                  setWinShown(w);
                  setWinOpen(true);
                }}
              />
            ))}
          </Rows>
        </>
      )}
    </>
  );
  const rest = (
    <>
      <Heading>{left ? `Get ready for ${step.title}` : 'Ready for a year'}</Heading>
      {toAsk > 0 ? (
        <Rows>
          <Row
            art="list"
            title={toAsk < p.total - p.done ? 'Finish checking your home' : 'Check what you have'}
            sub={
              toAsk < p.total - p.done
                ? `${toAsk} more to look at`
                : 'Then we’ll make your shopping list'
            }
            onPress={() => router.push(`/plan-check?step=${step.id}`)}
          />
        </Rows>
      ) : next ? (
        <Rows>
          <Pressable
            onPress={() => show(next)}
            accessibilityRole="button"
            accessibilityLabel={`Get this next: ${needTitle(next.item)}`}
            style={({ pressed }) => [s.next, pressed && { opacity: 0.7 }]}
          >
            <ItemPicture id={next.item.id} size={48} style={s.nextPicture} />
            <View style={{ flex: 1 }}>
              <Text style={{ color: t.text, fontSize: 17, fontWeight: '700', lineHeight: 22 }}>
                {needTitle(next.item)}
              </Text>
              <Text style={{ color: t.muted, fontSize: 15, lineHeight: 20 }}>Get this next</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={t.muted} />
          </Pressable>
          <Row
            art="list"
            title="Shopping list"
            sub={`${left} ${left === 1 ? 'thing' : 'things'} to get`}
            onPress={() => router.push(`/checklist/${step.id}?left=1`)}
          />
        </Rows>
      ) : (
        <Text style={{ color: t.text, fontSize: 17, lineHeight: 24 }}>
          You have everything on the list. Check the dates on food and batteries twice a year.
        </Text>
      )}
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
          end={word(profile ? 'Change' : 'Add')}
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
  const winSheet = (
    <Sheet open={winOpen} onClose={() => setWinOpen(false)}>
      {winShown && (
        <>
          <ColorIcon name={winShown.art} size={84} />
          <Text style={{ color: t.text, fontSize: 25, fontWeight: '800', lineHeight: 31 }}>
            {winShown.title}
          </Text>
          <Text style={{ color: t.text, fontSize: 18, lineHeight: 26 }}>{winShown.how}</Text>
          <Button label="Done" style={{ marginTop: 6 }} onPress={() => winDone(winShown)} />
          {winShown.go && (
            <Button
              label={winShown.go.label}
              kind="quiet"
              onPress={() => {
                const to = winShown.go!.path;
                setWinOpen(false);
                if (to === '/maps') hop(to);
                else router.push(to);
              }}
            />
          )}
        </>
      )}
    </Sheet>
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
        {winSheet}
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
      {winSheet}
    </TabPage>
  );
}

const s = StyleSheet.create({
  page: { gap: 12 },
  wrap: { paddingHorizontal: 18, paddingTop: 14, gap: 12, paddingBottom: TAB_PAGE.bottom },
  hero: { padding: 0, paddingVertical: 0, paddingHorizontal: 0, overflow: 'hidden' },
  heroWords: { padding: 18, gap: 8 },
  big: { fontSize: 26, fontWeight: '800', lineHeight: 32, letterSpacing: -0.4 },
  stat: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
  next: { flexDirection: 'row', alignItems: 'center', gap: 13, paddingVertical: 9 },
  nextPicture: { width: 46, height: 46, aspectRatio: undefined, borderRadius: 12 },
});
