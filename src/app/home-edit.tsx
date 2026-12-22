// The React Compiler skips this file: it reads the saved answers straight from storage while
// drawing, and the compiler would keep showing the first ones. See docs/react-compiler.md.
'use no memo';

import { Ionicons } from '@expo/vector-icons';
import { router, Stack, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { Choice, Counter, FLOAT_BAR, FloatBar, Heading, Row, Rows } from '../components/blocks';
import { Text } from '../components/ui';
import { HAZARD_ART } from '../lib/art';
import { HAZARDS } from '../lib/hazards';
import { locate } from '../lib/locate';
import {
  climateFrom,
  CLIMATES,
  getProfile,
  Goal,
  GOALS,
  HOMES,
  HomeType,
  likelyHazards,
  Profile,
  saveProfile,
  STATES,
  statesNear,
  Summer,
  SUMMERS,
  USState,
  Winter,
  WINTERS,
} from '../lib/place';
import { useTheme } from '../lib/theme';

type What = 'place' | 'people' | 'goal' | 'state' | 'weather';
const TITLE: Record<What, string> = {
  place: 'Where I live',
  people: 'Who’s at home',
  goal: 'Getting ready for',
  state: 'Pick your state',
  weather: 'Your weather',
};

// Changing one answer from setup, later on: a plain page for each, opened from a "Change".
export default function HomeEdit() {
  const { what = 'place' } = useLocalSearchParams<{ what?: What }>();
  const profile = getProfile();
  if (!profile) return null;
  return (
    <>
      <Stack.Screen options={{ title: TITLE[what] }} />
      {what === 'people' ? (
        <People p={profile} />
      ) : what === 'goal' ? (
        <GoalPick p={profile} />
      ) : what === 'state' ? (
        <StatePick p={profile} />
      ) : what === 'weather' ? (
        <Weather p={profile} />
      ) : (
        <PlaceNow />
      )}
    </>
  );
}

const leave = () => (router.canGoBack() ? router.back() : router.replace('/'));

function PlaceNow() {
  const [, redraw] = useState(0);
  // The state may have changed on the page we just came back from.
  useFocusEffect(useCallback(() => redraw((n) => n + 1), []));
  const t = useTheme();
  const p = getProfile()!;
  const flip = (id: Profile['hazards'][number]) => {
    const hazards = p.hazards.includes(id) ? p.hazards.filter((x) => x !== id) : [...p.hazards, id];
    saveProfile({ ...p, hazards });
    redraw((n) => n + 1);
  };
  return (
    <View style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={s.wrap}>
        <Rows>
          <Row
            art="where"
            title={`${p.place[0].toUpperCase()}${p.place.slice(1)}`}
            sub={CLIMATES[p.climate].title}
            end={<Text style={{ color: t.accent, fontSize: 16, fontWeight: '800' }}>Change</Text>}
            onPress={() => router.push('/home-edit?what=state')}
          />
        </Rows>
        <Heading>What can happen there?</Heading>
        <Text style={[s.lead, { color: t.text }]}>
          Check what you want to be ready for. You know your area best.
        </Text>
        <Rows>
          {HAZARDS.map((h) => (
            <Choice
              key={h.id}
              many
              art={HAZARD_ART[h.id]}
              title={h.title}
              on={p.hazards.includes(h.id)}
              onPress={() => flip(h.id)}
            />
          ))}
        </Rows>
      </ScrollView>
      <FloatBar label="Done" onPress={leave} />
    </View>
  );
}

function People({ p }: { p: Profile }) {
  const [people, setPeople] = useState(p.people);
  const [pets, setPets] = useState(p.pets);
  const [home, setHome] = useState<HomeType>(p.home);
  return (
    <View style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={s.wrap}>
        <Rows>
          <Counter art="family" label="People" value={people} min={1} onChange={setPeople} />
          <Counter art="pets" label="Pets" value={pets} onChange={setPets} />
        </Rows>
        <Heading>What kind of home?</Heading>
        <Rows>
          {(Object.keys(HOMES) as HomeType[]).map((k) => (
            <Choice
              key={k}
              title={HOMES[k].title}
              sub={HOMES[k].blurb}
              on={home === k}
              onPress={() => setHome(k)}
            />
          ))}
        </Rows>
      </ScrollView>
      <FloatBar
        label="Save"
        onPress={() => {
          saveProfile({ ...p, people, pets, home });
          leave();
        }}
      />
    </View>
  );
}

function GoalPick({ p }: { p: Profile }) {
  const t = useTheme();
  const [goal, setGoal] = useState<Goal | undefined>(p.goal);
  return (
    <View style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={s.wrap}>
        <Text style={[s.lead, { color: t.text }]}>
          How long do you want to be able to manage on your own?
        </Text>
        <Rows>
          {(Object.keys(GOALS) as Goal[]).map((k) => (
            <Choice
              key={k}
              title={GOALS[k].title}
              sub={GOALS[k].blurb}
              on={goal === k}
              onPress={() => setGoal(k)}
            />
          ))}
        </Rows>
      </ScrollView>
      <FloatBar
        label="Save"
        disabled={!goal}
        onPress={() => {
          saveProfile({ ...p, goal });
          leave();
        }}
      />
    </View>
  );
}

function StatePick({ p }: { p: Profile }) {
  const t = useTheme();
  const [filter, setFilter] = useState('');
  const [finding, setFinding] = useState(false);
  const [note, setNote] = useState('');
  const [near, setNear] = useState<USState[]>([]);
  const states = useMemo(() => {
    const want = filter.trim().toLowerCase();
    return [...STATES]
      .sort((a, b) => a.name.localeCompare(b.name))
      .filter(
        (st) => !want || st.name.toLowerCase().includes(want) || st.code.toLowerCase() === want,
      );
  }, [filter]);
  const pick = (st: USState) => {
    saveProfile({
      ...p,
      place: st.name,
      state: st.code,
      climate: st.climate,
      hazards: st.hazards,
    });
    leave();
  };
  const findMe = async () => {
    setFinding(true);
    setNote('');
    const fix = await locate();
    setFinding(false);
    const found = fix ? statesNear(fix.lat, fix.lon).states : [];
    setNear(found);
    if (!fix) setNote('Couldn’t get your location. No problem, pick your state below.');
    else if (!found.length) setNote('Looks like you’re outside the US. Tap “Somewhere else”.');
  };
  const list = (rows: USState[]) => (
    <Rows>
      {rows.map((st) => (
        <Pressable
          key={st.code}
          onPress={() => pick(st)}
          accessibilityRole="button"
          style={({ pressed }) => [s.state, pressed && { opacity: 0.6 }]}
        >
          <Text style={{ color: t.text, fontSize: 17, fontWeight: '700', flex: 1 }}>{st.name}</Text>
          {p.state === st.code && <Ionicons name="checkmark" size={22} color={t.accent} />}
        </Pressable>
      ))}
    </Rows>
  );
  return (
    <ScrollView
      contentContainerStyle={[s.wrap, { paddingBottom: 40 }]}
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets
    >
      <Rows>
        <Row
          art="compass"
          title={finding ? 'Finding you…' : 'Find me'}
          sub={finding ? 'This can take a moment' : 'Works with no signal'}
          onPress={finding ? undefined : findMe}
        />
        <Row
          art="map"
          title="Somewhere else"
          sub="Two quick questions about your weather"
          onPress={() => router.push('/home-edit?what=weather')}
        />
      </Rows>
      {!!note && <Text style={{ color: t.text, fontSize: 17, lineHeight: 24 }}>{note}</Text>}
      {near.length > 0 && (
        <>
          <Heading>Which one do you live in?</Heading>
          {list(near)}
        </>
      )}
      <Heading>All states</Heading>
      <View style={[s.find, { backgroundColor: t.card, borderColor: t.cardEdge }]}>
        <Ionicons name="search" size={20} color={t.text} />
        <TextInput
          value={filter}
          onChangeText={setFilter}
          placeholder="Type your state"
          placeholderTextColor={t.muted}
          autoCorrect={false}
          clearButtonMode="while-editing"
          accessibilityLabel="Type your state"
          style={{ flex: 1, height: 54, fontSize: 17, color: t.text }}
        />
      </View>
      {states.length ? (
        list(states)
      ) : (
        <Text style={{ color: t.text, fontSize: 17, lineHeight: 24 }}>
          No state by that name. Check the spelling.
        </Text>
      )}
    </ScrollView>
  );
}

function Weather({ p }: { p: Profile }) {
  const [winter, setWinter] = useState<Winter | null>(null);
  const [summer, setSummer] = useState<Summer | null>(null);
  return (
    <View style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={s.wrap}>
        <Heading>What are your winters like?</Heading>
        <Rows>
          {(Object.keys(WINTERS) as Winter[]).map((k) => (
            <Choice key={k} title={WINTERS[k]} on={winter === k} onPress={() => setWinter(k)} />
          ))}
        </Rows>
        <Heading>And your summers?</Heading>
        <Rows>
          {(Object.keys(SUMMERS) as Summer[]).map((k) => (
            <Choice key={k} title={SUMMERS[k]} on={summer === k} onPress={() => setSummer(k)} />
          ))}
        </Rows>
      </ScrollView>
      <FloatBar
        label="Save"
        disabled={!winter || !summer}
        onPress={() => {
          if (!winter || !summer) return;
          const climate = climateFrom(winter, summer);
          saveProfile({
            ...p,
            place: 'your area',
            state: undefined,
            climate,
            hazards: likelyHazards(climate),
          });
          router.dismissTo('/home-edit?what=place');
        }}
      />
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { paddingHorizontal: 18, paddingTop: 10, gap: 12, paddingBottom: FLOAT_BAR + 20 },
  lead: { fontSize: 17, lineHeight: 24 },
  state: { flexDirection: 'row', alignItems: 'center', minHeight: 54, paddingVertical: 8 },
  find: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
  },
});
