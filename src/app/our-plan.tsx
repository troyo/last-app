// The React Compiler skips this file: it reads the saved plan straight from storage while
// drawing, and the compiler would keep showing the first answer. See docs/react-compiler.md.
'use no memo';

import { Ionicons } from '@expo/vector-icons';
import { Href, router, Stack, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, Share, StyleSheet, View } from 'react-native';
import { Book, BookPage, useBook } from '../components/Book';
import { Heading, Row, Rows } from '../components/blocks';
import { Box } from '../components/PowerOut';
import { Button, Card, Text } from '../components/ui';
import type { Art } from '../lib/art';
import {
  daysAfter,
  firstHour,
  forYourPeople,
  getOurPlan,
  grabList,
  LEAVE_IF,
  PlanPage,
  planText,
  Step,
} from '../lib/our-plan';
import { useTheme } from '../lib/theme';

// What to do if the grid goes down, in the order to do it. It's ready before anyone fills anything
// in, needs no phones, and is written to be read with shaking hands: short lines, one per job.
export default function OurPlanPage() {
  const t = useTheme();
  const book = useBook();
  const [, bump] = useState(0);
  useFocusEffect(useCallback(() => bump((n) => n + 1), []));
  // Ticks for this time only: next time the bag has to be packed again.
  const [packed, setPacked] = useState<string[]>([]);
  const p = getOurPlan();
  const change = (only: PlanPage) => () => router.push(`/plan-make?only=${only}`);
  const steps = (list: Step[]) => (
    <Rows>
      {list.map((x) => (
        <Row
          key={x.title}
          art={x.art}
          title={x.title}
          sub={x.sub}
          onPress={() => router.push(x.path as Href)}
        />
      ))}
    </Rows>
  );
  const shut = (art: Art, name: string, where: string, when: string) => (
    <Row
      key={name}
      art={art}
      title={where ? `${name}: ${where[0].toLowerCase()}${where.slice(1)}` : name}
      sub={when}
      end={<Text style={[s.add, { color: t.accent }]}>{where ? 'Change' : 'Add'}</Text>}
      onPress={change('off')}
    />
  );
  const people = forYourPeople(p);

  const choose = (
    <>
      <Heading>First, is anyone hurt?</Heading>
      <Rows>
        <Row
          art="firstaid"
          title="Help them first"
          sub="Bleeding, not breathing, burns"
          onPress={() => router.navigate('/emergency')}
        />
      </Rows>
      <Heading>Then decide</Heading>
      <Card style={{ gap: 10, paddingVertical: 16 }}>
        <Text style={[s.ask, { color: t.text }]}>Leave now if</Text>
        {LEAVE_IF.map((line) => (
          <View key={line} style={s.line}>
            <Ionicons name="arrow-forward-circle" size={24} color={t.bad} />
            <Text style={[s.lineText, { color: t.text }]}>{line}</Text>
          </View>
        ))}
        <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: t.border }} />
        <View style={s.line}>
          <Ionicons name="home" size={24} color={t.accent} />
          <Text style={[s.lineText, { color: t.text }]}>
            None of these? Staying put is usually safest.
          </Text>
        </View>
      </Card>
      <Heading>If you stay and the power’s out</Heading>
      {steps(firstHour())}
      <Heading>Every day after</Heading>
      {steps(daysAfter())}
    </>
  );
  const rest = (
    <>
      <Heading action="Change" onAction={change('help')}>
        If you leave: grab these
      </Heading>
      <Card style={{ paddingVertical: 2 }}>
        {grabList(p).map((line, i) => {
          const on = packed.includes(line);
          return (
            <Pressable
              key={line}
              onPress={() => setPacked(on ? packed.filter((x) => x !== line) : [...packed, line])}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: on }}
              accessibilityLabel={line}
              style={({ pressed }) => [
                s.tick,
                i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: t.border },
                pressed && { opacity: 0.6 },
              ]}
            >
              <Text
                style={{ color: t.text, fontSize: 17, lineHeight: 23, fontWeight: '700', flex: 1 }}
              >
                {line}
              </Text>
              <Box on={on} />
            </Pressable>
          );
        })}
      </Card>
      <Rows>
        <Row
          art="list"
          title="Leave a note on the door"
          sub="Who is with you, where you’re heading, and when you left"
          end={<View />}
        />
        <Row
          art="compass"
          title="Follow an arrow to help"
          sub="The closest shelter or hospital"
          onPress={() => router.push('/closest')}
        />
      </Rows>
      {people.length > 0 && (
        <>
          <Heading action="Change" onAction={change('help')}>
            For the ones who need you
          </Heading>
          {steps(people)}
        </>
      )}
      <Heading>Where things shut off</Heading>
      <Rows>
        {shut('valve', 'Water', p.water, 'If a pipe breaks')}
        {shut('breaker', 'Power', p.power, 'Before water gets in')}
        {shut('gasmeter', 'Gas', p.gas, 'If you smell gas, get out first')}
      </Rows>
      <Button
        label="Send a copy to my people"
        icon="share-variant"
        style={{ marginTop: 14 }}
        onPress={() => Share.share({ message: planText(p) }).catch(() => {})}
      />
      <Text style={{ color: t.text, fontSize: 16, lineHeight: 22, textAlign: 'center' }}>
        Do it now, while phones work. Your medicine is never included.
      </Text>
    </>
  );

  return (
    <>
      <Stack.Screen options={{ title: 'Stay or leave?' }} />
      {book ? (
        <Book
          left={
            <BookPage safe={false} pad={22} top={0} contentContainerStyle={{ gap: 12 }}>
              {choose}
            </BookPage>
          }
          right={
            <BookPage safe={false} pad={22} top={0} contentContainerStyle={{ gap: 12 }}>
              {rest}
            </BookPage>
          }
        />
      ) : (
        <ScrollView
          bounces={false}
          contentContainerStyle={s.wrap}
          contentInsetAdjustmentBehavior="automatic"
        >
          {choose}
          {rest}
        </ScrollView>
      )}
    </>
  );
}

const s = StyleSheet.create({
  wrap: { paddingHorizontal: 18, paddingBottom: 40, gap: 12 },
  ask: { fontSize: 19, fontWeight: '800', lineHeight: 25 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  lineText: { fontSize: 18, fontWeight: '600', lineHeight: 25, flex: 1 },
  add: { fontSize: 17, fontWeight: '800' },
  tick: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 60, paddingVertical: 10 },
});
