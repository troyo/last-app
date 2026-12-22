// The React Compiler skips this file: it reads the saved count straight from storage while
// drawing, and the compiler would keep showing the first answer. See docs/react-compiler.md.
'use no memo';

import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Book, BookPage, useBook } from '../components/Book';
import { Choice, FLOAT_BAR, FloatBar, Heading, Row, Rows } from '../components/blocks';
import { Button, Card, ColorIcon, Text } from '../components/ui';
import type { Art } from '../lib/art';
import { getProfile } from '../lib/place';
import { daysWords, getCount, HOLDS, perDay, saveCount, waterDaysOf } from '../lib/supplies';
import { useTheme } from '../lib/theme';

// What people really have at home, smallest first, drawn so nobody has to work out ounces.
const BOTTLES: { id: keyof typeof HOLDS; art: Art; title: string; sub: string }[] = [
  { id: 'bottles', art: 'smallbottle', title: 'Small bottle', sub: '16.9 oz' },
  { id: 'cases', art: 'bottlecase', title: 'Case of 24', sub: '16.9 oz bottles' },
  { id: 'liters', art: 'liter', title: 'Big bottle', sub: '1 liter' },
  { id: 'jugs', art: 'gallon', title: 'Gallon jug', sub: '1 gallon' },
  { id: 'big', art: 'jug', title: 'Cooler jug', sub: '5 gallons' },
  { id: 'drums', art: 'drum', title: 'Water drum', sub: '55 gallons' },
];

const FOOD = [
  { days: 0, title: 'Not even a day' },
  { days: 1, title: 'About a day' },
  { days: 3, title: 'About 3 days' },
  { days: 7, title: 'About a week' },
  { days: 14, title: 'About 2 weeks' },
  { days: 30, title: 'A month or more' },
];

/** One kind of bottle: tap the picture to add one, or use the minus and plus. */
function Bottle(props: {
  art: Art;
  title: string;
  sub: string;
  value: number;
  set: (n: number) => void;
}) {
  const t = useTheme();
  const { value, set } = props;
  const none = value === 0;
  const button = (icon: 'remove' | 'add', by: number, label: string) => (
    <Pressable
      onPress={() => set(Math.max(0, Math.min(400, value + by)))}
      disabled={by < 0 && none}
      accessibilityRole="button"
      accessibilityLabel={`${label} ${props.title}`}
      hitSlop={4}
      style={({ pressed }) => [
        s.round,
        { backgroundColor: t.soft },
        (pressed || (by < 0 && none)) && { opacity: 0.45 },
      ]}
    >
      <Ionicons name={icon} size={24} color={t.accent} />
    </Pressable>
  );
  return (
    <Card style={[s.tile, { borderWidth: 2, borderColor: none ? 'transparent' : t.accent }]}>
      <Pressable
        onPress={() => set(Math.min(400, value + 1))}
        accessible={false}
        style={({ pressed }) => [{ alignItems: 'center', gap: 6 }, pressed && { opacity: 0.6 }]}
      >
        <ColorIcon bare name={props.art} size={96} />
        <View style={{ alignItems: 'center' }}>
          <Text style={{ color: t.text, fontSize: 17, fontWeight: '800', lineHeight: 22 }}>
            {props.title}
          </Text>
          <Text style={{ color: t.text, fontSize: 15, lineHeight: 20 }}>{props.sub}</Text>
        </View>
      </Pressable>
      <View style={s.stepper}>
        {button('remove', -1, 'Fewer')}
        <Text accessibilityLiveRegion="polite" style={[s.number, { color: t.text }]}>
          {value}
        </Text>
        {button('add', 1, 'More')}
      </View>
    </Card>
  );
}

// "What do you have right now?" A rough count is fine. Prep turns it into days.
export default function CountPage() {
  const t = useTheme();
  const book = useBook();
  const [c, setC] = useState(getCount);
  const people = Math.max(1, getProfile()?.people ?? 1);
  const days = waterDaysOf(c);
  const use = perDay();
  // An older count can sit between two of the choices: it shows on the one below.
  const food = [...FOOD].reverse().find((f) => c.food >= f.days)?.days ?? 0;
  const note = `Water: ${daysWords(days).toLowerCase()}. Food: ${daysWords(c.food).toLowerCase()}.`;
  const who = people === 1 ? 'One person uses' : `${people} people use`;
  const water = (
    <>
      <Heading>What water do you have?</Heading>
      <Text style={{ color: t.text, fontSize: 17, lineHeight: 24 }}>
        {`${who} about ${use === 1 ? '1 gallon' : `${use} gallons`} a day${use > people ? ' where it’s hot like yours' : ''}, for drinking, cooking and washing.`}
      </Text>
      <View style={s.grid}>
        {BOTTLES.map((b) => (
          <Bottle
            key={b.id}
            art={b.art}
            title={b.title}
            sub={b.sub}
            value={c[b.id]}
            set={(n) => setC({ ...c, [b.id]: n })}
          />
        ))}
      </View>
      <Rows>
        <Row
          art="waterheater"
          title="Your water heater counts too"
          sub="Often 30 to 80 gallons. See how to get it out"
          onPress={() => router.push('/help/store-water')}
        />
      </Rows>
    </>
  );
  const eat = (
    <>
      <Heading>How long would your food last?</Heading>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <ColorIcon bare name="pantry" size={76} />
        <Text style={{ color: t.text, fontSize: 17, lineHeight: 24, flex: 1 }}>
          {`Count what ${people === 1 ? 'you' : `all ${people} of you`} could eat with no power: cans, peanut butter, crackers, cereal.`}
        </Text>
      </View>
      <Rows>
        {FOOD.map((f) => (
          <Choice
            key={f.days}
            title={f.title}
            on={food === f.days}
            onPress={() => setC({ ...c, food: f.days })}
          />
        ))}
      </Rows>
    </>
  );
  const keep = () => {
    saveCount(c);
    router.back();
  };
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
            {eat}
            <Text style={[s.answer, { color: t.accent }]}>{note}</Text>
            <Button label="Save" onPress={keep} />
          </BookPage>
        }
      />
    );
  return (
    <View style={{ flex: 1 }}>
      <ScrollView bounces={false} contentContainerStyle={s.wrap}>
        {water}
        {eat}
      </ScrollView>
      <FloatBar label="Save" note={note} onPress={keep} />
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { paddingHorizontal: 18, paddingBottom: FLOAT_BAR + 40, gap: 12 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  tile: {
    flexBasis: '47%',
    flexGrow: 1,
    paddingHorizontal: 10,
    paddingTop: 14,
    paddingBottom: 12,
    gap: 10,
  },
  stepper: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  number: { fontSize: 22, fontWeight: '800', textAlign: 'center' },
  round: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
  },
  answer: { fontSize: 19, fontWeight: '800', lineHeight: 26 },
});
