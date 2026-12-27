// The React Compiler skips this file: it reads the saved answers straight from storage while
// drawing, and the compiler would keep showing the first ones. See docs/react-compiler.md.
'use no memo';

import { Ionicons } from '@expo/vector-icons';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { ComponentRef, ReactNode, useRef, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Spread, useBook } from '../../components/Book';
import { Choice, Counter, Heading, Row, Rows } from '../../components/blocks';
import { Button, Card, ColorIcon, Text, Warning } from '../../components/ui';
import type { Art } from '../../lib/art';
import {
  bottlesFor,
  BUYS,
  CalcId,
  CALCS,
  caloriesFor,
  casesFor,
  chargesFrom,
  DAYS_A_CHARGE,
  dropsFor,
  foodFor,
  generatorFor,
  getRunning,
  LENGTHS,
  LOADS,
  MRE,
  MRE_KEEPS,
  mresFor,
  perPerson,
  Running,
  saveRunning,
  waterFor,
} from '../../lib/calc';
import { usePicture } from '../../lib/pictures';
import { getProfile } from '../../lib/place';
import { useTheme } from '../../lib/theme';
import { TypeBox } from '../../components/TypeBox';

// One calculator: the answer on top, big, and under it the few things that change it. It starts
// from what they told us about their home, so it is useful before anything is touched.
export default function Calc() {
  const { id } = useLocalSearchParams<{ id: CalcId }>();
  const calc = [...CALCS, ...BUYS].find((c) => c.id === id);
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

type AnswerProps = { art: Art; big: string; sub: string; children?: ReactNode };

/** The answer. */
function Answer(props: AnswerProps) {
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

/**
 * A calculator: the answer first, then what changes it. Once the answer scrolls off the top, a
 * small copy floats at the bottom, so a tap always shows what it did. On an open folding phone
 * the answer keeps the left page to itself, always in sight.
 */
function Sheet(
  props: AnswerProps & {
    /** The answer in a few words, for the small copy. */
    short: string;
    /** What the answer card holds besides the words. */
    more?: ReactNode;
    /** How many blocks, the answer included, go on the left page. */
    split: number;
  },
) {
  const t = useTheme();
  const book = useBook();
  const { bottom } = useSafeAreaInsets();
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const end = useRef(9999);
  const [away, setAway] = useState(false);
  return (
    <View style={{ flex: 1 }}>
      <Spread
        ref={scroll}
        contentContainerStyle={[s.wrap, !book && { paddingBottom: 130 }]}
        split={props.split}
        automaticallyAdjustKeyboardInsets
        keyboardShouldPersistTaps="handled"
        scrollEventThrottle={32}
        onScroll={(e) => setAway(e.nativeEvent.contentOffset.y > end.current - 60)}
      >
        <View
          onLayout={(e) => (end.current = e.nativeEvent.layout.y + e.nativeEvent.layout.height)}
        >
          <Answer art={props.art} big={props.big} sub={props.sub}>
            {props.more}
          </Answer>
        </View>
        {props.children}
      </Spread>
      {away && !book && (
        <View pointerEvents="box-none" style={[s.barWrap, { paddingBottom: Math.max(bottom, 12) }]}>
          <Pressable
            onPress={() => scroll.current?.scrollTo({ y: 0, animated: true })}
            accessibilityRole="button"
            accessibilityLabel={`${props.big}, ${props.short}`}
            accessibilityHint="Goes back up to the full answer"
            style={({ pressed }) => [
              s.bar,
              { backgroundColor: t.sheet, borderColor: t.cardEdge },
              pressed && { opacity: 0.8 },
            ]}
          >
            <ColorIcon name={props.art} size={46} />
            <View style={{ flex: 1 }} accessibilityLiveRegion="polite">
              <Text style={{ color: t.text, fontSize: 21, fontWeight: '800', lineHeight: 26 }}>
                {props.big}
              </Text>
              <Text style={{ color: t.text, fontSize: 15, lineHeight: 20 }}>{props.short}</Text>
            </View>
          </Pressable>
        </View>
      )}
    </View>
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

const lengthOf = (days: number) =>
  (LENGTHS.find((l) => l.days === days)?.title ?? `${days} days`).toLowerCase();
const GOAL_DAYS = { '3-days': 3, '2-weeks': 14, '3-months': 90, '1-year': 90 } as const;
const startDays = () => GOAL_DAYS[getProfile()?.goal ?? '2-weeks'];

function Water() {
  const p = getProfile();
  const [people, setPeople] = useState(p?.people ?? 2);
  // We know how many pets, not how big: count them as the thirstier kind until they say.
  const [big, setBig] = useState(p?.pets ?? 0);
  const [little, setLittle] = useState(0);
  const [days, setDays] = useState<number>(startDays);
  const gallons = waterFor(people, big, little, days);
  const jugs = Math.ceil(gallons / 5);
  return (
    <Sheet
      art="jug"
      big={plural(gallons, 'gallon')}
      sub={`That’s ${plural(jugs, 'five-gallon jug')}, or ${plural(casesFor(gallons), 'case')} of 24 bottles.`}
      short={`for ${plural(people, 'person', 'people')}, ${lengthOf(days)}`}
      split={3}
    >
      <Heading>Who’s it for?</Heading>
      <Rows>
        <Counter art="family" label="People" value={people} min={1} onChange={setPeople} />
        <Counter art="bigdog" label="Bigger dogs" value={big} onChange={setBig} />
        <Counter art="littlepets" label="Cats and small dogs" value={little} onChange={setLittle} />
      </Rows>
      <HowLong days={days} onChange={setDays} />
      <Note>
        {`${perPerson()} ${perPerson() === 1 ? 'gallon' : 'gallons'} a day for each person${perPerson() > 1 ? ', because it gets hot where you live' : ''}. It covers drinking, cooking and a quick wash. A 60-pound dog drinks about half a gallon, and a cat or small dog 2 to 3 cups.`}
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
    </Sheet>
  );
}

function Food() {
  const t = useTheme();
  const [adults, setAdults] = useState(getProfile()?.people ?? 2);
  const [kids, setKids] = useState(0);
  const [days, setDays] = useState<number>(startDays);
  const short = days <= 3;
  return (
    <Sheet
      art="cans"
      big={LENGTHS.find((l) => l.days === days)?.title ?? `${days} days`}
      sub={
        short
          ? `${caloriesFor(adults, kids, days).toLocaleString()} calories in all, in food that needs no cooking: cans, peanut butter, crackers, bars. The labels show the calories.`
          : `of food for ${plural(adults + kids, 'person', 'people')}, cheap and easy to store:`
      }
      short={
        short
          ? `${caloriesFor(adults, kids, days).toLocaleString()} calories in all`
          : `of food for ${plural(adults + kids, 'person', 'people')}`
      }
      split={3}
      more={
        !short && (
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
        )
      }
    >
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
    </Sheet>
  );
}

function Bleach() {
  const [gallons, setGallons] = useState(1);
  const [strong, setStrong] = useState(false);
  const [cloudy, setCloudy] = useState(false);
  const drops = dropsFor(gallons, strong, cloudy);
  return (
    <Sheet
      art="nowater"
      big={`${drops} drops`}
      sub={`of plain bleach in ${plural(gallons, 'gallon')} of water. Stir, wait 30 minutes, then drink.`}
      short={`of ${strong ? '8.25%' : '6%'} bleach in ${plural(gallons, 'gallon')}`}
      split={3}
    >
      <Warning
        title="Boil it if you can"
        why="Bleach kills germs. It can’t take out fuel, chemicals or salt."
      />
      <Warning
        title="Plain bleach only. Count the drops."
        why="Too much can hurt you. Never use scented, “splashless” or color-safe bleach, or bleach with added cleaners."
      />
      <Heading>How much water?</Heading>
      <Rows>
        <Counter label="Gallons" value={gallons} min={1} max={5} onChange={setGallons} />
        <Choice
          many
          title="The water is cloudy or very cold"
          sub="Cloudy? Strain it through a clean cloth first"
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
        It sounds scary, but the EPA advises these amounts in an emergency. The water should smell a
        little of bleach after 30 minutes. If it doesn’t, add the same drops one more time and wait
        15 more minutes.
      </Note>
      <Rows>
        <Row
          art="nowater"
          title="Every way to clean water"
          onPress={() => router.push('/help/water')}
        />
      </Rows>
    </Sheet>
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
    <Sheet
      art="powerbank"
      big={`About ${plural(days, 'day')}`}
      sub={`${phones === 1 ? 'for one phone' : `for ${phones} phones`} in airplane mode, on top of the charge they have now.`}
      short={phones === 1 ? 'for one phone' : `for ${phones} phones`}
      split={3}
    >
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
    </Sheet>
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
    <Sheet
      art="cook"
      big={plural(bottlesFor(minutes, days), 'bottle')}
      sub="of propane, the green 1-pound kind that screws onto a camp stove."
      short={`of propane for ${lengthOf(days)}`}
      split={4}
    >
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
    </Sheet>
  );
}

const MRE_INSIDE = require('../../../assets/show/ai/mre-inside.webp');
const MRE_LENGTHS = [
  { days: 3, title: '3 days' },
  { days: 7, title: '1 week' },
  { days: 14, title: '2 weeks' },
  { days: 21, title: '3 weeks' },
];
// From the heater's own instructions: the same on every one that comes with an MRE.
const HEAT = [
  'Go outside, or sit by an open window, away from flames.',
  'Tear off the top of the heater bag and slide the sealed food pouch in.',
  'Pour in water up to the lines on the bag. It takes only a splash.',
  'Fold the top over and slide it back in the box. Keep it flat for a minute.',
  'Prop it up at a slant and wait 10 to 15 minutes. Mind your fingers, it’s hot.',
];

function Mres() {
  const t = useTheme();
  const picture = usePicture(MRE_INSIDE);
  const [adults, setAdults] = useState(getProfile()?.people ?? 2);
  const [kids, setKids] = useState(0);
  const [hard, setHard] = useState(false);
  return (
    <Spread contentContainerStyle={s.wrap} split={4}>
      <View style={s.picture}>
        <Image
          source={picture}
          accessibilityLabel="An open MRE: the main dish, crackers, a drink mix, a spoon and a heater bag"
          accessibilityIgnoresInvertColors
          resizeMode="cover"
          style={{ width: '100%', height: '100%' }}
        />
      </View>
      <Text style={{ color: t.text, fontSize: 17, lineHeight: 25 }}>
        An MRE is a “meal, ready to eat”: a main dish, sides, a drink mix and usually a heater, all
        in one tough pouch. Each has about 1,250 calories, and you can eat it cold.
      </Text>
      <Heading>How many do you need?</Heading>
      <Rows>
        <Counter
          art="family"
          label="Adults and older kids"
          value={adults}
          min={1}
          onChange={setAdults}
        />
        <Counter art="bottle" label="Children under 7" value={kids} onChange={setKids} />
        <View style={{ paddingVertical: 8 }}>
          {MRE_LENGTHS.map((l) => {
            const meals = mresFor(adults, kids, l.days, hard);
            return (
              <View key={l.days} accessible style={s.count}>
                <Text style={{ color: t.text, fontSize: 18, fontWeight: '700', flex: 1 }}>
                  {l.title}
                </Text>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={{ color: t.accent, fontSize: 21, fontWeight: '800' }}>
                    {plural(meals, 'MRE')}
                  </Text>
                  <Text style={{ color: t.text, fontSize: 15 }}>
                    {plural(Math.ceil(meals / MRE.inCase), 'case')}
                  </Text>
                </View>
              </View>
            );
          })}
        </View>
        <Choice
          many
          title="Hard work or very cold"
          sub="Counts 3 a day each, not 2"
          on={hard}
          onPress={() => setHard(!hard)}
        />
      </Rows>
      <Note>
        A case holds 12 and weighs about 22 pounds. Three weeks is the longest to live on MREs
        alone, so for longer, add food like rice and cans.
      </Note>
      <Rows>
        <Row art="cans" title="Cheaper food for longer" onPress={() => router.push('/calc/food')} />
        <Row
          art="jug"
          title="Water to go with them"
          sub="They’re salty, so you’ll drink more"
          onPress={() => router.push('/calc/water')}
        />
      </Rows>
      <Heading>How long they keep</Heading>
      <Rows>
        {MRE_KEEPS.map((k) => (
          <View key={k.title} accessible style={s.keep}>
            <ColorIcon name={k.art} size={44} />
            <View style={{ flex: 1 }}>
              <Text style={{ color: t.text, fontSize: 17, fontWeight: '700', lineHeight: 22 }}>
                {k.title}
              </Text>
              <Text style={{ color: t.text, fontSize: 15, lineHeight: 20 }}>{k.sub}</Text>
            </View>
            <Text style={{ color: t.text, fontSize: 17, fontWeight: '800' }}>{k.keeps}</Text>
          </View>
        ))}
      </Rows>
      <Note>
        The cooler the spot, the longer they last. Throw out any pouch that’s swollen or leaking.
      </Note>
      <Heading>How to heat one</Heading>
      <Card style={{ gap: 14 }}>
        {HEAT.map((line, i) => (
          <View key={line} accessible style={{ flexDirection: 'row', gap: 12 }}>
            <View style={[s.step, { backgroundColor: t.accent }]}>
              <Text style={{ color: t.accentText, fontSize: 16, fontWeight: '800' }}>{i + 1}</Text>
            </View>
            <Text style={{ color: t.text, fontSize: 17, lineHeight: 24, flex: 1 }}>{line}</Text>
          </View>
        ))}
      </Card>
      <Warning
        title="Keep it away from fire"
        why="The heater gives off a gas that can burn. Never drink the water from the bag."
      />
      <Heading>What to look for on the box</Heading>
      <Card style={{ gap: 16 }}>
        <Fact title="The date they were packed">
          Newer is better. Skip a box with no date, because you can’t tell what’s left.
        </Fact>
        <Fact title="Calories in each meal">
          Some have far fewer than 1,250. Add them up to about 2,000 a day for an adult.
        </Fact>
        <Fact title="A heater in each pouch">Not every kind comes with one.</Fact>
        <Fact title="Made for the public">
          Army ones are marked not for resale, so nobody can promise how they were stored.
        </Fact>
      </Card>
      <Note>
        Calories, case size and storage from the US Defense Logistics Agency, USDA and US Navy.
        Other kinds can differ, so check the label.
      </Note>
    </Spread>
  );
}

const MOST = 9;
/** One thing to run: a plus to add it, then a minus, the number and a plus. */
function Thing(props: {
  art?: Art;
  title: string;
  run: number;
  start: number;
  wired?: boolean;
  value: number;
  set: (n: number) => void;
}) {
  const t = useTheme();
  const { value, set } = props;
  const button = (icon: 'remove' | 'add', to: number, label: string, off = false) => (
    <Pressable
      onPress={() => set(to)}
      disabled={off}
      accessibilityRole="button"
      accessibilityLabel={`${label} ${props.title}`}
      hitSlop={6}
      style={({ pressed }) => [
        s.round,
        { backgroundColor: t.soft },
        (pressed || off) && { opacity: 0.45 },
      ]}
    >
      <Ionicons name={icon} size={22} color={t.accent} />
    </Pressable>
  );
  return (
    <View style={s.thing}>
      {props.art ? <ColorIcon name={props.art} size={46} /> : <ColorIcon name="plug" size={46} />}
      <View style={{ flex: 1 }}>
        <Text style={{ color: t.text, fontSize: 17, fontWeight: '700', lineHeight: 22 }}>
          {props.title}
        </Text>
        <Text style={{ color: t.text, fontSize: 15, lineHeight: 20 }}>
          {`${props.run.toLocaleString()} watts${props.start > props.run ? `, ${props.start.toLocaleString()} to start` : ''}${props.wired ? '. Wired\u00A0in' : ''}`}
        </Text>
      </View>
      {value > 0 && (
        <>
          {button('remove', value - 1, 'One less')}
          <Text
            accessibilityLiveRegion="polite"
            style={{ color: t.text, fontSize: 20, fontWeight: '800', minWidth: 14 }}
          >
            {value}
          </Text>
        </>
      )}
      {button('add', value + 1, value ? 'One more' : 'Add', value >= MOST)}
    </View>
  );
}

/** Anything not on the list, with the watts off its own label. */
function AddYourOwn(props: { onAdd: (title: string, run: number, motor: boolean) => void }) {
  const t = useTheme();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [watts, setWatts] = useState('');
  const [motor, setMotor] = useState(false);
  const run = Math.min(20000, Number(watts) || 0);
  if (!open)
    return (
      <Rows>
        <Row
          art="plug"
          title="Something not on the list?"
          sub="Add it with the watts from its label"
          onPress={() => setOpen(true)}
        />
      </Rows>
    );
  const field = [s.field, { color: t.text, borderColor: t.border, backgroundColor: t.bg }];
  return (
    <Card style={{ gap: 12 }}>
      <Text style={[s.label, { color: t.text }]}>What is it?</Text>
      <TypeBox
        value={title}
        onChangeText={setTitle}
        maxLength={30}
        placeholder="Like a fish tank"
        placeholderTextColor={t.muted}
        accessibilityLabel="What is it?"
        style={field}
      />
      <Text style={[s.label, { color: t.text }]}>How many watts does it use?</Text>
      <TypeBox
        value={watts}
        onChangeText={(w) => setWatts(w.replace(/\D/g, ''))}
        keyboardType="number-pad"
        maxLength={5}
        placeholder="Like 300"
        returnKeyType="done"
        placeholderTextColor={t.muted}
        accessibilityLabel="How many watts does it use?"
        style={field}
      />
      <Text style={{ color: t.text, fontSize: 16, lineHeight: 22 }}>
        Look at the sticker on the back or bottom. If it only shows amps, multiply them by 120.
      </Text>
      <Choice
        many
        title="It has a motor"
        sub="A pump, fan or compressor. We’ll allow 3 times as much to start it"
        on={motor}
        onPress={() => setMotor(!motor)}
      />
      <Button
        label="Add it"
        disabled={!title.trim() || !run}
        onPress={() => {
          props.onAdd(title.trim(), run, motor);
          setTitle('');
          setWatts('');
          setMotor(false);
          setOpen(false);
        }}
      />
    </Card>
  );
}

function Generator() {
  const t = useTheme();
  const [r, setR] = useState(getRunning);
  const { things, wired, run, start } = generatorFor(r);
  const keep = (next: Running) => {
    setR(next);
    saveRunning(next);
  };
  const set = (id: string) => (n: number) => keep({ ...r, counts: { ...r.counts, [id]: n } });
  // Nothing with a motor or a heating part: a battery does it with no fuel and no fumes.
  const light = start <= 400;
  // More than a portable one can give.
  const huge = run > 12000 || start > 15000;
  return (
    <Sheet
      art={light && things > 0 ? 'powerbank' : 'generator'}
      big={things === 0 ? 'Pick below' : `${start.toLocaleString()} watts`}
      sub={
        things === 0
          ? 'Add what you’d run at the same time.'
          : light
            ? 'A battery power station can do this. It’s quiet, needs no gas and is safe indoors.'
            : `to start, and ${run.toLocaleString()} to keep running. Look for both numbers on the box.`
      }
      short={
        things === 0
          ? 'Add what you’d run at once'
          : light
            ? 'A battery can do this'
            : `to start, ${run.toLocaleString()} to keep running`
      }
      split={2}
    >
      <View style={{ gap: 12 }}>
        <Warning
          title="Only run it outside"
          why="Keep it 20 feet from the house, exhaust pointed away. The fumes can kill, even in a garage with the door open."
        />
        {(wired || huge) && (
          <Card style={{ gap: 14 }}>
            {huge && (
              <Fact title="That’s more than a portable one gives">
                Take turns: turn off the big things you don’t need right then. To run it all, ask an
                electrician about a generator for the whole house.
              </Fact>
            )}
            {wired && (
              <Fact title="Some of this is wired into the house">
                You can’t plug it into a generator. An electrician has to fit a transfer switch
                first.
              </Fact>
            )}
          </Card>
        )}
      </View>
      <Heading>What would you run at once?</Heading>
      <Note>
        Add one for each you have. Taking turns with the big things means a smaller, cheaper
        generator.
      </Note>
      {LOADS.map((g) => (
        <View key={g.title} style={{ gap: 10, marginTop: 6 }}>
          <Text accessibilityRole="header" style={[s.label, { color: t.text }]}>
            {g.title}
          </Text>
          <Rows>
            {g.items.map((l) => (
              <Thing
                key={l.id}
                art={l.art}
                title={l.title}
                run={l.run}
                start={l.start}
                wired={l.wired}
                value={r.counts[l.id] ?? 0}
                set={set(l.id)}
              />
            ))}
          </Rows>
        </View>
      ))}
      <View style={{ gap: 10, marginTop: 6 }}>
        <Text accessibilityRole="header" style={[s.label, { color: t.text }]}>
          Your own
        </Text>
        {r.own.length > 0 && (
          <Rows>
            {r.own.map((l) => (
              <Thing
                key={l.id}
                title={l.title}
                run={l.run}
                start={l.start}
                value={r.counts[l.id] ?? 0}
                // Down to none takes it off the list: they typed it, so nothing else would.
                set={(n) =>
                  keep({
                    counts: { ...r.counts, [l.id]: n },
                    own: n ? r.own : r.own.filter((o) => o.id !== l.id),
                  })
                }
              />
            ))}
          </Rows>
        )}
        <AddYourOwn
          onAdd={(title, watts, motor) => {
            const id = `own-${Date.now()}`;
            keep({
              counts: { ...r.counts, [id]: 1 },
              own: [...r.own, { id, title, run: watts, start: motor ? watts * 3 : watts }],
            });
          }}
        />
      </View>
      <Heading>Before you buy</Heading>
      <Card style={{ gap: 16 }}>
        <Fact title="Get one that shuts itself off">
          Look for a carbon monoxide shutoff on the box. It stops the engine when fumes build up.
        </Fact>
        <Fact title="Get alarms too">
          Put a battery carbon monoxide alarm on each floor and near where people sleep.
        </Fact>
        <Fact title="Never plug it into a wall socket">
          It can kill a line worker or start a fire. Plug things straight into it. To power the
          house, have an electrician fit a transfer switch.
        </Fact>
        <Fact title="Or go with a battery">
          A power station makes no fumes, so it’s safe indoors. It suits lights, phones and small
          things. Then it has to be charged again, from a car or solar panels.
        </Fact>
      </Card>
      <Note>
        A rough guide, from maker, store and utility company charts. Your own things may need more,
        so check the watts on the label. For a medical machine, ask its maker. Safety advice from
        the US Consumer Product Safety Commission.
      </Note>
      <Rows>
        <Row
          art="generator"
          title="Run a generator safely"
          onPress={() => router.push('/help/generator')}
        />
        <Row
          art="powerbank"
          title="Keep phones charged"
          onPress={() => router.push('/calc/phone')}
        />
      </Rows>
    </Sheet>
  );
}

function Fact(props: { title: string; children: string | string[] }) {
  const t = useTheme();
  return (
    <View accessible style={{ gap: 2 }}>
      <Text style={{ color: t.text, fontSize: 17, fontWeight: '700', lineHeight: 23 }}>
        {props.title}
      </Text>
      <Text style={{ color: t.text, fontSize: 16, lineHeight: 23 }}>{props.children}</Text>
    </View>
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
  mre: Mres,
  generator: Generator,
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
  picture: { width: '100%', aspectRatio: 1.7, borderRadius: 22, overflow: 'hidden' },
  count: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8 },
  keep: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 66, paddingVertical: 8 },
  step: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  thing: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 72, paddingVertical: 8 },
  round: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: { fontSize: 18, fontWeight: '800', lineHeight: 24 },
  field: {
    minHeight: 54,
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 16,
    fontSize: 18,
  },
  barWrap: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 12 },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 32,
    borderWidth: StyleSheet.hairlineWidth,
    paddingVertical: 10,
    paddingHorizontal: 14,
    shadowColor: '#06281C',
    shadowOpacity: 0.22,
    shadowRadius: 22,
    shadowOffset: { width: 0, height: 8 },
    elevation: 10,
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
