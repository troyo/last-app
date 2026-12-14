// Leave mode. A scared person can't hold a list in their head, so this shows one thing at a
// time, in the order that matters, cut to fit the minutes they have. The steps follow
// Ready.gov's evacuation advice and are shaped by the household from setup.
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { TellGroup } from '../components/GroupNow';
import { SourcesCard } from '../components/SourcesCard';
import { Button, FadeIn, IconName, IconTile, Text, TitleBar } from '../components/ui';
import { getFamily } from '../lib/family';
import { getMyCard } from '../lib/my-card';
import { getProfile } from '../lib/place';
import { Hue, HUES, useTheme } from '../lib/theme';

type Step = { icon: IconName; hue: Hue; title: string; text: string };
/** How long they have: 1 = two minutes, 2 = fifteen, 3 = an hour or more. */
type Level = 1 | 2 | 3;

export const LEAVE_TIMES: { level: Level; label: string; sub: string }[] = [
  { level: 1, label: '2 minutes', sub: 'People, pets, phone' },
  { level: 2, label: '15 minutes', sub: 'Plus a packed bag' },
  { level: 3, label: 'An hour or more', sub: 'Plus the car and the house' },
];

function stepsFor(level: Level): Step[] {
  const p = getProfile();
  const people = Math.max(1, p?.people ?? 1);
  const pets = p?.pets ?? 0;
  const meds = getMyCard().medicines.trim();
  const f = getFamily();
  const me = f.self?.name.trim().split(/\s+/)[0] || 'Your name';
  const meet = f.near
    .trim()
    .split(/\s[—-]\s|,/)[0]
    .trim();
  const out: (Step | false)[] = [
    {
      icon: 'shoe-sneaker',
      hue: 'coral',
      title: 'Shoes on. Everyone to the door.',
      text:
        people > 1
          ? `Count heads: ${people} people. Sturdy shoes and a jacket for each one.`
          : 'Sturdy shoes and a jacket. Don’t stop to change.',
    },
    pets > 0 && {
      icon: 'paw',
      hue: 'sun',
      title: pets > 1 ? 'Get your pets.' : 'Get your pet.',
      text: 'Leash or carrier, right now. Scared animals hide, so get them before anything else.',
    },
    {
      icon: 'cellphone-key',
      hue: 'blue',
      title: 'Phone, keys, wallet.',
      text: 'Into your pockets, not a bag. Grab your charger if it’s within reach.',
    },
    {
      icon: 'pill',
      hue: 'red',
      title: 'Medicine and glasses.',
      text: meds
        ? `From your card: ${meds}. Take hearing aids and inhalers too.`
        : 'Anything you take every day. Hearing aids and inhalers too.',
    },
    level >= 2 && {
      icon: 'bag-personal',
      hue: 'green',
      title: 'One bag: water and food.',
      text: `A bottle of water for each person${people > 1 ? ` (${people})` : ''}, and food you can eat without cooking.`,
    },
    level >= 2 && {
      icon: 'battery-charging',
      hue: 'violet',
      title: 'Chargers and a flashlight.',
      text: 'Phone cables, a power bank if you have one, and a flashlight.',
    },
    level >= 2 && {
      icon: 'file-document-multiple',
      hue: 'teal',
      title: 'Papers and cash.',
      text: 'IDs, insurance papers, bank cards and cash. Card machines may be down.',
    },
    level >= 2 && {
      icon: 'hanger',
      hue: 'blue',
      title: 'A warm layer for everyone.',
      text: 'A change of clothes and a blanket if there’s room. Shelters get cold at night.',
    },
    level >= 2 &&
      pets > 0 && {
        icon: 'bowl-mix',
        hue: 'sun',
        title: 'Pet food and a bowl.',
        text: 'A few days of food, their medicine, and water for them too.',
      },
    level >= 3 && {
      icon: 'water',
      hue: 'blue',
      title: 'Three days of water and food.',
      text: `About 1 gallon of water per person per day. For your home that’s ${people * 3} gallons.`,
    },
    level >= 3 && {
      icon: 'car',
      hue: 'coral',
      title: 'Load the car. Point it out.',
      text: 'Bags in now. Park facing the road with the keys in your pocket. Fill the tank if a station is open on your way.',
    },
    level >= 3 && {
      icon: 'power-plug-off',
      hue: 'violet',
      title: 'Unplug the small things.',
      text: 'TVs, computers, toasters. Leave the fridge and freezer plugged in, unless a flood is likely.',
    },
    level >= 3 && {
      icon: 'pipe-valve',
      hue: 'red',
      title: 'Gas, water, power: only if told to.',
      text: 'Shut them off if officials say so. Once the gas is off, only the gas company should turn it back on.',
    },
    level >= 3 && {
      icon: 'camera',
      hue: 'teal',
      title: 'Take pictures of each room.',
      text: 'Ten seconds a room. They help with insurance later.',
    },
    level >= 2 && {
      icon: 'door-closed-lock',
      hue: 'green',
      title: 'Close windows and doors. Lock up.',
      text: 'Close every inside door too as you walk out.',
    },
    level >= 2 && {
      icon: 'note-text',
      hue: 'sun',
      title: 'Leave a note on the door.',
      text: `Who you are, where you went, and the time. Like: “${me}. Gone to ${meet || 'the school gym'}. 3:40 PM.”`,
    },
    level >= 3 && {
      icon: 'home-group',
      hue: 'violet',
      title: 'Knock on a neighbor’s door.',
      text: 'Anyone older, alone or without a car may need a ride.',
    },
  ];
  return out.filter((x): x is Step => !!x);
}

export default function Leave() {
  const t = useTheme();
  const bottom = useSafeAreaInsets().bottom;
  const { time } = useLocalSearchParams<{ time?: string }>();
  const level = (time === '1' ? 1 : time === '3' ? 3 : 2) as Level;
  const steps = useMemo(() => stepsFor(level), [level]);
  const [at, setAt] = useState(0);
  const done = at >= steps.length;
  const step = steps[at];
  const label = LEAVE_TIMES.find((x) => x.level === level)?.label ?? '';

  return (
    <>
      <Stack.Screen
        options={{
          header: () => (
            <TitleBar
              title={`Leave in ${label.toLowerCase()}`}
              icon={<IconTile name="exit-run" {...HUES.coral} size={44} />}
            />
          ),
        }}
      />
      {done ? (
        <ScrollView
          style={{ backgroundColor: t.bg }}
          contentContainerStyle={[s.end, { paddingBottom: bottom + 24 }]}
          keyboardDismissMode="on-drag"
        >
          <View style={{ alignItems: 'center', gap: 10, paddingVertical: 8 }}>
            <IconTile name="check-bold" {...HUES.green} size={84} />
            <Text style={[s.title, { color: t.text }]}>You’re ready. Go.</Text>
            <Text style={[s.text, { color: t.text }]}>
              Take roads you know. Never drive or walk through moving water.
            </Text>
          </View>
          <TellGroup why="leave" />
          <Button label="Back to Home" kind="secondary" onPress={() => router.replace('/')} />
          <SourcesCard id="situation:leave" />
        </ScrollView>
      ) : (
        <View style={[s.page, { backgroundColor: t.bg, paddingBottom: bottom + 16 }]}>
          {/* One bar per step, so you can see how little is left. */}
          <View style={s.bars} accessibilityLabel={`Step ${at + 1} of ${steps.length}`}>
            {steps.map((_, i) => (
              <View key={i} style={[s.bar, { backgroundColor: i <= at ? t.accent : t.soft }]} />
            ))}
          </View>
          <FadeIn key={at} style={s.middle}>
            <View style={[s.halo, { backgroundColor: t.soft }]}>
              <View style={[s.halo2, { backgroundColor: t.card, borderColor: t.cardEdge }]}>
                <IconTile name={step.icon} {...HUES[step.hue]} size={120} />
              </View>
            </View>
            <Text style={[s.count, { color: t.accent }]}>
              {at + 1} of {steps.length}
            </Text>
            <Text style={[s.title, { color: t.text }]}>{step.title}</Text>
            <Text style={[s.text, { color: t.text }]}>{step.text}</Text>
          </FadeIn>
          <View style={{ gap: 4 }}>
            <Button
              label={at === steps.length - 1 ? 'Done. I’m ready' : 'Done. Next'}
              onPress={() => setAt(at + 1)}
              style={{ paddingVertical: 20 }}
            />
            <Pressable
              onPress={() => setAt(steps.length)}
              hitSlop={10}
              accessibilityRole="button"
              style={s.links}
            >
              <Text style={[s.link, { color: t.text }]}>Out of time? Go now</Text>
            </Pressable>
          </View>
        </View>
      )}
    </>
  );
}

const s = StyleSheet.create({
  page: { flex: 1, paddingHorizontal: 22, paddingTop: 18, gap: 12 },
  end: { paddingHorizontal: 18, paddingTop: 10, gap: 14 },
  bars: { flexDirection: 'row', gap: 5 },
  bar: { flex: 1, height: 7, borderRadius: 4 },
  middle: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 14 },
  halo: {
    width: 232,
    height: 232,
    borderRadius: 116,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  halo2: {
    width: 180,
    height: 180,
    borderRadius: 90,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  count: { fontSize: 17, fontWeight: '800' },
  title: { fontSize: 38, lineHeight: 44, fontWeight: '800', textAlign: 'center' },
  text: { fontSize: 22, lineHeight: 31, textAlign: 'center' },
  links: { alignItems: 'center', paddingVertical: 12 },
  link: { fontSize: 17, fontWeight: '700', textDecorationLine: 'underline' },
});
