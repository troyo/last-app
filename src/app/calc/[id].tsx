// The React Compiler skips this file: it reads the saved answers straight from storage while
// drawing, and the compiler would keep showing the first ones. See docs/react-compiler.md.
'use no memo';

import { router, Stack, useLocalSearchParams } from 'expo-router';
import { ReactNode, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Spread } from '../../components/Book';
import { Choice, Counter, Heading, Row, Rows } from '../../components/blocks';
import { Card, ColorIcon, Text, Warning } from '../../components/ui';
import type { Art } from '../../lib/art';
import {
  bottlesFor,
  CalcId,
  CALCS,
  caloriesFor,
  casesFor,
  chargesFrom,
  DAYS_A_CHARGE,
  dropsFor,
  foodFor,
  LENGTHS,
  perPerson,
  waterFor,
} from '../../lib/calc';
import { getProfile } from '../../lib/place';
import { useTheme } from '../../lib/theme';

// One calculator: the answer on top, big, and under it the few things that change it. It starts
// from what they told us about their home, so it is useful before anything is touched.
export default function Calc() {
  const { id } = useLocalSearchParams<{ id: CalcId }>();
  const calc = CALCS.find((c) => c.id === id);
  const Page = calc && PAGES[calc.id];
  if (!calc || !Page) return null;
  return (
    <>
      <Stack.Screen options={{ title: calc.title }} />
      <Page />
    </>
  );
}

const plural = (n: number, one: string, many = `${one}s`) =>
  `${n.toLocaleString()} ${n === 1 ? one : many}`;

/** The answer. */
function Answer(props: { art: Art; big: string; sub: string; children?: ReactNode }) {
  const t = useTheme();
  return (
    <Card style={{ gap: 14 }}>
      <View accessible accessibilityLiveRegion="polite" style={s.answer}>
        <ColorIcon name={props.art} size={72} />
        <View style={{ flex: 1 }}>
          <Text style={{ color: t.text, fontSize: 32, fontWeight: '800', lineHeight: 38 }}>
            {props.big}
          </Text>
          <Text style={{ color: t.text, fontSize: 17, lineHeight: 23 }}>{props.sub}</Text>
        </View>
      </View>
      {props.children}
    </Card>
  );
}

function HowLong(props: { days: number; onChange: (days: number) => void }) {
  const t = useTheme();
  return (
    <>
      <Heading>For how long?</Heading>
      <View style={s.pills}>
        {LENGTHS.map((l) => {
          const on = l.days === props.days;
          return (
            <Pressable
              key={l.days}
              onPress={() => props.onChange(l.days)}
              accessibilityRole="radio"
              accessibilityState={{ selected: on }}
              style={({ pressed }) => [
                s.pill,
                { backgroundColor: on ? t.accent : t.card, borderColor: on ? t.accent : t.border },
                pressed && { opacity: 0.6 },
              ]}
            >
              <Text style={{ color: on ? t.accentText : t.text, fontSize: 17, fontWeight: '700' }}>
                {l.title}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </>
  );
}

const GOAL_DAYS = { '3-days': 3, '2-weeks': 14, '3-months': 90, '1-year': 90 } as const;
const startDays = () => GOAL_DAYS[getProfile()?.goal ?? '2-weeks'];

function Water() {
  const p = getProfile();
  const [people, setPeople] = useState(p?.people ?? 2);
  const [pets, setPets] = useState(p?.pets ?? 0);
  const [days, setDays] = useState<number>(startDays);
  const gallons = waterFor(people, pets, days);
  const jugs = Math.ceil(gallons / 5);
  return (
    <Spread contentContainerStyle={s.wrap} split={3}>
      <Answer
        art="jug"
        big={plural(gallons, 'gallon')}
        sub={`That’s ${plural(jugs, 'five-gallon jug')}, or ${plural(casesFor(gallons), 'case')} of 24 bottles.`}
      />
      <Heading>Who’s it for?</Heading>
      <Rows>
        <Counter art="family" label="People" value={people} min={1} onChange={setPeople} />
        <Counter art="pets" label="Pets" value={pets} onChange={setPets} />
      </Rows>
      <HowLong days={days} onChange={setDays} />
      <Note>
        {`${perPerson()} ${perPerson() === 1 ? 'gallon' : 'gallons'} a day for each person${perPerson() > 1 ? ', because it gets hot where you live' : ''}, and half a gallon for a pet. It covers drinking, cooking and a quick wash.`}
      </Note>
      <Rows>
        <Row
          art="jug"
          title="Store it so it stays good"
          onPress={() => router.push('/help/store-water')}
        />
        <Row
          art="nowater"
          title="Find more when it runs out"
          onPress={() => router.push('/help/find-water')}
        />
      </Rows>
    </Spread>
  );
}

function Food() {
  const t = useTheme();
  const [adults, setAdults] = useState(getProfile()?.people ?? 2);
  const [kids, setKids] = useState(0);
  const [days, setDays] = useState<number>(startDays);
  const short = days <= 3;
  return (
    <Spread contentContainerStyle={s.wrap} split={3}>
      <Answer
        art="cans"
        big={LENGTHS.find((l) => l.days === days)?.title ?? `${days} days`}
        sub={
          short
            ? `${caloriesFor(adults, kids, days).toLocaleString()} calories in all, in food that needs no cooking: cans, peanut butter, crackers, bars. The labels show the calories.`
            : `of food for ${plural(adults + kids, 'person', 'people')}, cheap and easy to store:`
        }
      >
        {!short && (
          <View>
            {foodFor(adults, kids, days).map((f) => (
              <View key={f.name} style={[s.line, { borderTopColor: t.border }]}>
                <Text style={{ color: t.text, fontSize: 17, lineHeight: 23, flex: 1 }}>
                  {f.name}
                </Text>
                <Text style={{ color: t.text, fontSize: 17, lineHeight: 23, fontWeight: '800' }}>
                  {f.amount}
                </Text>
              </View>
            ))}
          </View>
        )}
      </Answer>
      <Heading>Who’s it for?</Heading>
      <Rows>
        <Counter
          art="family"
          label="Adults and older kids"
          value={adults}
          min={1}
          onChange={setAdults}
        />
        <Counter art="bottle" label="Children under 7" value={kids} onChange={setKids} />
      </Rows>
      <HowLong days={days} onChange={setDays} />
      <Note>
        About 2,000 calories a day for an adult, and half that for a small child. Add canned meat,
        fruit and vegetables, or every meal tastes the same.
      </Note>
      <Rows>
        <Row
          art="cans"
          title="Keep food without a fridge"
          onPress={() => router.push('/help/keep-food')}
        />
        <Row art="list" title="Make food last" onPress={() => router.push('/help/ration')} />
      </Rows>
    </Spread>
  );
}

function Bleach() {
  const [gallons, setGallons] = useState(1);
  const [strong, setStrong] = useState(false);
  const [cloudy, setCloudy] = useState(false);
  const drops = dropsFor(gallons, strong, cloudy);
  return (
    <Spread contentContainerStyle={s.wrap} split={4}>
      <Answer
        art="nowater"
        big={`${drops} drops`}
        sub={`of plain bleach in ${plural(gallons, 'gallon')} of water. Stir, wait 30 minutes, then drink.`}
      />
      <Warning
        title="Boil it if you can"
        why="Bleach kills germs. It can’t take out fuel, chemicals or salt."
      />
      <Heading>How much water?</Heading>
      <Rows>
        <Counter label="Gallons" value={gallons} min={1} max={5} onChange={setGallons} />
        <Choice
          many
          title="The water is cloudy"
          sub="Strain it through a clean cloth first"
          on={cloudy}
          onPress={() => setCloudy(!cloudy)}
        />
      </Rows>
      <Heading>What does the bleach label say?</Heading>
      <Rows>
        <Choice title="6%" on={!strong} onPress={() => setStrong(false)} />
        <Choice title="8.25%" on={strong} onPress={() => setStrong(true)} />
      </Rows>
      <Note>
        Use plain bleach only, never scented or “splashless”. It should smell a little of bleach
        after 30 minutes. If it doesn’t, add the same drops again and wait 15 more. From the EPA.
      </Note>
      <Rows>
        <Row
          art="nowater"
          title="Every way to clean water"
          onPress={() => router.push('/help/water')}
        />
      </Rows>
    </Spread>
  );
}

const chargeWords = (mah: number) => {
  const n = Math.round(chargesFrom(mah) * 2) / 2;
  return n < 1 ? 'Less than one full charge' : `About ${plural(n, 'full charge')}`;
};

const BANKS = [5000, 10000, 20000, 30000];

function Phone() {
  const [mah, setMah] = useState(10000);
  const [phones, setPhones] = useState(() => Math.min(getProfile()?.people ?? 1, 6));
  const charges = chargesFrom(mah);
  const days = Math.max(1, Math.round((charges * DAYS_A_CHARGE) / phones));
  return (
    <Spread contentContainerStyle={s.wrap} split={3}>
      <Answer
        art="powerbank"
        big={`About ${plural(days, 'day')}`}
        sub={`${phones === 1 ? 'for one phone' : `for ${phones} phones`} in airplane mode, on top of the charge they have now.`}
      />
      <Heading>How many phones?</Heading>
      <Rows>
        <Counter art="phone" label="Phones" value={phones} min={1} max={10} onChange={setPhones} />
      </Rows>
      <Heading>How big is your power bank?</Heading>
      <Rows>
        {BANKS.map((b) => (
          <Choice
            key={b}
            title={`${b.toLocaleString()} mAh`}
            sub={chargeWords(b)}
            on={mah === b}
            onPress={() => setMah(b)}
          />
        ))}
      </Rows>
      <Note>
        A rough guide. The number is printed on the power bank. Cold weather and a bright screen
        drain a phone faster. Top the bank up every 3 months.
      </Note>
      <Rows>
        <Row art="phone" title="Make your phone last" onPress={() => router.push('/help/phone')} />
        <Row
          art="daylight"
          title="Charge it from the sun"
          onPress={() => router.push('/help/solar-phone')}
        />
      </Rows>
    </Spread>
  );
}

const COOKING = [
  { minutes: 20, title: 'Hot drinks and cans', sub: 'About 20 minutes a day' },
  { minutes: 45, title: 'One cooked meal a day', sub: 'About 45 minutes a day' },
  { minutes: 90, title: 'Boil drinking water too', sub: 'About an hour and a half a day' },
];

function Fuel() {
  const [minutes, setMinutes] = useState(45);
  const [days, setDays] = useState<number>(() => Math.min(startDays(), 30));
  return (
    <Spread contentContainerStyle={s.wrap} split={4}>
      <Answer
        art="cook"
        big={plural(bottlesFor(minutes, days), 'bottle')}
        sub="of propane, the green 1-pound kind that screws onto a camp stove."
      />
      <Warning
        title="Cook outside, always"
        why="Camp stoves and grills make a gas you can’t smell. Indoors it kills."
      />
      <Heading>What will you cook?</Heading>
      <Rows>
        {COOKING.map((c) => (
          <Choice
            key={c.minutes}
            title={c.title}
            sub={c.sub}
            on={minutes === c.minutes}
            onPress={() => setMinutes(c.minutes)}
          />
        ))}
      </Rows>
      <HowLong days={days} onChange={setDays} />
      <Note>
        A rough guide: one bottle runs one burner on high for about 2 hours. Cold and wind use more.
        Store bottles outside, upright and in the shade.
      </Note>
      <Rows>
        <Row art="cook" title="Cook with no power" onPress={() => router.push('/help/cook')} />
      </Rows>
    </Spread>
  );
}

function Note(props: { children: string | string[] }) {
  const t = useTheme();
  return (
    <Text style={{ color: t.text, fontSize: 16, lineHeight: 23, marginTop: 4 }}>
      {props.children}
    </Text>
  );
}

const PAGES: Record<CalcId, () => ReactNode> = {
  water: Water,
  food: Food,
  bleach: Bleach,
  phone: Phone,
  fuel: Fuel,
};

const s = StyleSheet.create({
  wrap: { paddingHorizontal: 18, paddingTop: 10, gap: 12, paddingBottom: 40 },
  answer: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  line: {
    flexDirection: 'row',
    gap: 12,
    paddingVertical: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  pills: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  pill: {
    minHeight: 48,
    justifyContent: 'center',
    paddingHorizontal: 18,
    borderRadius: 24,
    borderWidth: 1,
  },
});
