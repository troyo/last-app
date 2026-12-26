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
import { CircleCard, useCircleEmpty } from '../../components/circle/HomeCard';
import { say } from '../../components/Floats';
import { ItemPicture, needTitle, nextNeeds, useNeedSheet } from '../../components/NextUp';
import { PlanPicture } from '../../components/PlanParts';
import { Button, Card, ColorIcon, TAB_PAGE, TabPage, Text, Tile } from '../../components/ui';
import { Art, HAZARD_ART } from '../../lib/art';
import { BUYS, CALCS } from '../../lib/calc';
import { progressOf } from '../../lib/checklists';
import { setWin, Win, winsLeft } from '../../lib/free-wins';
import { HAZARDS } from '../../lib/hazards';
import { planAsked } from '../../lib/our-plan';
import { getProfile } from '../../lib/place';
import { areasOf, currentStep, unasked } from '../../lib/plan';
import { daysWords, homeLasts } from '../../lib/supplies';
import { useTextScale } from '../../lib/text-scale';
import { useTheme } from '../../lib/theme';
import { useHop } from '../../lib/way-back';

// Prep: everything to do before anything happens. How long would we last, how much do we need, what
// to buy (one step at a time: 3 days, 2 weeks, 3 months, a year, so it never looks like a
// mountain), what's free, and what to think through. The route is still called my-plan.
export default function Prep() {
  const t = useTheme();
  const book = useBook();
  const big = useTextScale() > 1.3;
  const narrow = useWindowDimensions().width < 350 || big;
  const scroller = useRef<React.ComponentRef<typeof ScrollView>>(null);
  useScrollToTop(scroller);
  const [, bump] = useState(0);
  const redraw = useCallback(() => bump((n) => n + 1), []);
  useFocusEffect(redraw); // ticks and answers may have changed on another page
  const { sheet, show } = useNeedSheet(redraw);
  const hop = useHop();
  const noCircle = useCircleEmpty();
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
  const stat = (name: string, days: number, art: Art) => (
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
  );
  const first = (
    <>
      <Card style={s.hero}>
        <PlanPicture />
        <View style={s.heroWords}>
          <Text accessibilityRole="header" style={[s.big, { color: t.text }]}>
            {lasts.counted ? 'How long you’d last' : 'How long would you last?'}
          </Text>
          {lasts.counted ? (
            <>
              <View style={{ flexDirection: 'row', gap: 12, paddingVertical: 4 }}>
                {stat('Water', lasts.water, 'jug')}
                {stat('Food', lasts.food, 'cans')}
              </View>
              {!!lasts.mark && (
                <Text style={{ color: t.text, fontSize: 17, fontWeight: '600', lineHeight: 24 }}>
                  {lasts.short === 'water'
                    ? `Water runs out first. ${lasts.gallons} more ${lasts.gallons === 1 ? 'gallon' : 'gallons'} gets you to ${daysWords(lasts.mark).toLowerCase()}.`
                    : `Food runs out first. Aim for ${daysWords(lasts.mark).toLowerCase()} next.`}
                </Text>
              )}
            </>
          ) : (
            <Text style={{ color: t.text, fontSize: 17, lineHeight: 24 }}>
              Count your water and food once, and we’ll turn it into days.
            </Text>
          )}
          <Button
            label={lasts.counted ? 'Count again' : 'Count what I have'}
            kind={lasts.counted ? 'secondary' : 'primary'}
            onPress={() => router.push('/count')}
            style={{ marginTop: 6 }}
          />
        </View>
      </Card>
      <Heading>How much do you need?</Heading>
      <Tiles>
        {CALCS.map((c) => (
          <Tile
            key={c.id}
            small
            art={c.art}
            title={c.short}
            label={c.title}
            onPress={() => router.push(`/calc/${c.id}`)}
          />
        ))}
        <Tile
          small
          art="calendar"
          title="How long I’d last"
          onPress={() => router.push('/count')}
        />
      </Tiles>
      {noCircle && (
        <>
          <Heading>Who would you look for?</Heading>
          <CircleCard title="Build your trusted circle" sub="Works with no signal" />
        </>
      )}
      <Heading>{left ? `What to buy for ${step.title}` : 'Ready for a year'}</Heading>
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
    </>
  );
  const buys = (
    <>
      <Heading>Bigger things to buy</Heading>
      <Rows>
        {BUYS.map((b) => (
          <Row
            key={b.id}
            art={b.art}
            title={b.title}
            sub={b.sub}
            onPress={() => router.push(`/calc/${b.id}`)}
          />
        ))}
      </Rows>
    </>
  );
  const hazards = HAZARDS.filter((h) => profile?.hazards.includes(h.id));
  const rest = (
    <>
      {buys}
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
      {hazards.length > 0 && profile && (
        <>
          <Heading action="Change" onAction={() => router.push('/home-edit?what=place')}>
            {profile.state ? `What can happen in ${profile.place}` : 'What can happen near you'}
          </Heading>
          <Tiles across={hazards.length === 2 || hazards.length === 4 ? 2 : 3}>
            {hazards.map((h) => (
              <Tile
                key={h.id}
                small
                art={HAZARD_ART[h.id]}
                title={h.title}
                onPress={() => router.push(`/hazard/${h.id}`)}
              />
            ))}
          </Tiles>
          {!!local && (
            <Rows>
              <Row
                art="where"
                title={`Extra things for ${profile.place}`}
                sub={toGet(local.left)}
                onPress={() => openArea('place')}
              />
            </Rows>
          )}
        </>
      )}
      <Heading>Think it through now</Heading>
      <Rows>
        <Row
          art="leave"
          title="Stay or leave?"
          sub="How to decide, and what to grab"
          onPress={() => router.push('/our-plan')}
        />
        <Row
          art="valve"
          title="Where do things shut off?"
          sub={planAsked('off') ? 'Water, power and gas. Saved' : 'Water, power and gas'}
          end={word(planAsked('off') ? 'Change' : 'Add')}
          onPress={() => router.push('/plan-make?only=off')}
        />
        <Row
          art="bottle"
          title="Who needs extra help?"
          sub="Babies, older people, medicine"
          end={word(planAsked('help') ? 'Change' : 'Add')}
          onPress={() => router.push('/plan-make?only=help')}
        />
        <Row
          art="family"
          title={profile ? who : 'Who lives with you?'}
          sub={profile ? 'Amounts fit your home' : 'So the amounts fit your home'}
          end={word(profile ? 'Change' : 'Add')}
          onPress={() => router.push(profile ? '/home-edit?what=people' : '/place')}
        />
        {!!profile?.pets && (
          <Row
            art="pets"
            title="Get your pets ready"
            sub="Food, water and a way to carry them"
            onPress={() => router.push('/help/pets')}
          />
        )}
      </Rows>
      <Heading>If it lasts for months</Heading>
      <Rows>
        <Row
          art="calendar"
          title="If it all goes down"
          sub="What to do from hour 1 to year 1"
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
      title="Prep"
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
          bounces={false}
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
