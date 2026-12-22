// The React Compiler skips this file: it reads the saved count straight from storage while
// drawing, and the compiler would keep showing the first answer. See docs/react-compiler.md.
'use no memo';

import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Book, BookPage, useBook } from '../components/Book';
import { Heading, Row, Rows } from '../components/blocks';
import { Button, ColorIcon, Text } from '../components/ui';
import type { Art } from '../lib/art';
import { getProfile } from '../lib/place';
import { daysWords, getCount, saveCount, waterDaysOf } from '../lib/supplies';
import { useTheme } from '../lib/theme';

/** One thing to count, with a minus and a plus big enough for any thumb. */
function Counter(props: {
  art?: Art;
  title: string;
  value: number;
  step?: number;
  set: (n: number) => void;
}) {
  const t = useTheme();
  const by = props.step ?? 1;
  const button = (icon: 'remove' | 'add', to: number, label: string) => (
    <Pressable
      onPress={() => props.set(Math.max(0, Math.min(400, to)))}
      disabled={icon === 'remove' && props.value === 0}
      accessibilityRole="button"
      accessibilityLabel={`${label} ${props.title}`}
      hitSlop={6}
      style={({ pressed }) => [
        s.round,
        { backgroundColor: t.soft },
        (pressed || (icon === 'remove' && props.value === 0)) && { opacity: 0.45 },
      ]}
    >
      <Ionicons name={icon} size={24} color={t.accent} />
    </Pressable>
  );
  return (
    <View style={s.row}>
      {props.art && <ColorIcon name={props.art} size={42} />}
      <Text style={{ color: t.text, fontSize: 17, fontWeight: '700', lineHeight: 22, flex: 1 }}>
        {props.title}
      </Text>
      {button('remove', props.value - by, 'Fewer')}
      <Text
        style={{
          color: t.text,
          fontSize: 21,
          fontWeight: '800',
          minWidth: 30,
          textAlign: 'center',
        }}
      >
        {props.value}
      </Text>
      {button('add', props.value + by, 'More')}
    </View>
  );
}

// "What do you have right now?" A rough count is fine. My plan turns it into days.
export default function CountPage() {
  const t = useTheme();
  const book = useBook();
  const [c, setC] = useState(getCount);
  const people = getProfile()?.people ?? 1;
  const all = people === 1 ? 'you' : `${people} people`;
  const days = waterDaysOf(c);
  const answer = (words: string) => (
    <Text accessibilityLiveRegion="polite" style={[s.answer, { color: t.accent }]}>
      {words}
    </Text>
  );
  const water = (
    <>
      <Heading>How much water do you have?</Heading>
      <Rows>
        <Counter title="1-gallon jugs" value={c.jugs} set={(jugs) => setC({ ...c, jugs })} />
        <Counter
          title="Cases of 24 small bottles"
          value={c.cases}
          set={(cases) => setC({ ...c, cases })}
        />
        <Counter title="5-gallon jugs" value={c.big} set={(big) => setC({ ...c, big })} />
      </Rows>
      {answer(
        c.jugs + c.cases + c.big ? `That’s ${daysWords(days).toLowerCase()} for ${all}` : ' ',
      )}
    </>
  );
  const food = (
    <>
      <Heading>How long would your food last?</Heading>
      <Text style={{ color: t.text, fontSize: 17, lineHeight: 24 }}>
        Count food you can eat with no power: cans, peanut butter, crackers, cereal.
      </Text>
      <Rows>
        <Counter
          title={people === 1 ? 'Days of food' : `Days of food for ${people} people`}
          value={c.food}
          set={(n) => setC({ ...c, food: n })}
        />
      </Rows>
      <Rows>
        <Row
          art="nowater"
          title="There’s more in your water heater"
          sub="Often 30 to 80 gallons. See how to get it"
          onPress={() => router.push('/help/store-water')}
        />
      </Rows>
    </>
  );
  const save = (
    <Button
      label="Save"
      onPress={() => {
        saveCount(c);
        router.back();
      }}
    />
  );
  if (book)
    return (
      <Book
        left={
          <BookPage safe={false} pad={22} top={10} contentContainerStyle={{ gap: 14 }}>
            {water}
          </BookPage>
        }
        right={
          <BookPage safe={false} pad={22} top={10} contentContainerStyle={{ gap: 14 }}>
            {food}
            {save}
          </BookPage>
        }
      />
    );
  return (
    <SafeAreaView edges={['bottom']} style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={s.wrap}>
        {water}
        {food}
      </ScrollView>
      <View style={s.foot}>{save}</View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  wrap: { paddingHorizontal: 20, paddingBottom: 16, gap: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 72, paddingVertical: 10 },
  round: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  answer: { fontSize: 19, fontWeight: '800', lineHeight: 26 },
  foot: { paddingHorizontal: 20, paddingVertical: 8 },
});
