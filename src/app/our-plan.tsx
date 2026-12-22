// The React Compiler skips this file: it reads the saved plan straight from storage while
// drawing, and the compiler would keep showing the first answer. See docs/react-compiler.md.
'use no memo';

import { Ionicons } from '@expo/vector-icons';
import { router, Stack, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Linking, Pressable, ScrollView, Share, StyleSheet, View } from 'react-native';
import { Book, BookPage, useBook } from '../components/Book';
import { Heading, Row, Rows } from '../components/blocks';
import { Box } from '../components/PowerOut';
import { Button, Card, Text } from '../components/ui';
import type { Art } from '../lib/art';
import { callable, getOurPlan, grabList, planText } from '../lib/our-plan';
import { getProfile } from '../lib/place';
import { useTheme } from '../lib/theme';
import type { PlanPage } from './plan-make';

// The plan, ready to follow: stay or leave, where to go, who to call, what to grab. Written to be
// read with shaking hands, so the answers are big and what they answer is small.
export default function OurPlanPage() {
  const t = useTheme();
  const book = useBook();
  const [, bump] = useState(0);
  useFocusEffect(useCallback(() => bump((n) => n + 1), []));
  // Ticks for this time only: next time the bag has to be packed again.
  const [packed, setPacked] = useState<string[]>([]);
  const p = getOurPlan();
  const alone = getProfile()?.people === 1;
  const change = (only: PlanPage) => () => router.push(`/plan-make?only=${only}`);
  const answer = (art: Art, value: string, what: string, only: PlanPage) => (
    <Row
      key={what}
      art={art}
      title={value || what}
      sub={value ? what : 'Not picked yet'}
      end={value ? <View /> : <Text style={[s.add, { color: t.accent }]}>Add</Text>}
      onPress={value ? undefined : change(only)}
    />
  );
  const people = callable(p);

  const choose = (
    <>
      <Heading>Stay or leave?</Heading>
      <Card style={{ gap: 10, paddingVertical: 16 }}>
        <Text style={[s.ask, { color: t.text }]}>Leave now if</Text>
        {[
          'Officials tell you to go',
          'You see fire or smell gas',
          'Water is rising toward your home',
          'The building is cracked or leaning',
        ].map((line) => (
          <View key={line} style={s.line}>
            <Ionicons name="arrow-forward-circle" size={24} color={t.bad} />
            <Text style={[s.lineText, { color: t.text }]}>{line}</Text>
          </View>
        ))}
        <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: t.border }} />
        <View style={s.line}>
          <Ionicons name="home" size={24} color={t.accent} />
          <Text style={[s.lineText, { color: t.text }]}>
            None of these? Staying home is usually safest.
          </Text>
        </View>
      </Card>
      {!alone && (
        <>
          <Heading action="Change" onAction={change('meet')}>
            Meet here
          </Heading>
          <Rows>
            {answer('meet', p.meetNear, 'Right by home', 'meet')}
            {answer('where', p.meetFar, 'If you can’t get home', 'meet')}
          </Rows>
        </>
      )}
      <Heading action="Change" onAction={change('go')}>
        If you leave, go here
      </Heading>
      <Rows>
        {answer('leave', p.goTo, 'First choice', 'go')}
        {answer('shelter', p.goBackup, 'If you can’t get there', 'go')}
      </Rows>
    </>
  );
  const rest = (
    <>
      <Heading action="Change" onAction={change('call')}>
        Call or text
      </Heading>
      <Rows>
        {people.length
          ? people.map((x, i) => (
              <Row
                key={i}
                art="phone"
                title={x.name.trim() || x.phone.trim()}
                sub={x.name.trim() ? x.phone.trim() || 'No number yet' : undefined}
                end={
                  x.phone.trim() ? <Text style={[s.add, { color: t.accent }]}>Call</Text> : <View />
                }
                onPress={
                  x.phone.trim()
                    ? () => Linking.openURL(`tel:${x.phone.replace(/[^\d+]/g, '')}`).catch(() => {})
                    : undefined
                }
              />
            ))
          : answer('phone', '', 'Someone out of town', 'call')}
      </Rows>
      <Heading action="Change" onAction={change('help')}>
        Grab before you go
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
      <Heading action="Change" onAction={change('off')}>
        Shut these off
      </Heading>
      <Rows>
        {answer('nowater', p.water, 'Water, if a pipe breaks', 'off')}
        {answer('bulb', p.power, 'Power, before water gets in', 'off')}
        {answer('gas', p.gas, 'Gas, only if it’s safe to reach', 'off')}
      </Rows>
      <Button
        label={alone ? 'Send it to someone I trust' : 'Send it to my family'}
        icon="share-variant"
        style={{ marginTop: 14 }}
        onPress={() => Share.share({ message: planText(p) }).catch(() => {})}
      />
      <Text style={{ color: t.text, fontSize: 16, lineHeight: 22, textAlign: 'center' }}>
        This stays on your phone unless you send it. Medicine is never included.
      </Text>
    </>
  );

  return (
    <>
      <Stack.Screen options={{ title: alone ? 'My emergency plan' : 'Our plan' }} />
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
        <ScrollView contentContainerStyle={s.wrap} contentInsetAdjustmentBehavior="automatic">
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
