// The React Compiler skips this file: it reads the saved place straight from storage while
// drawing, and the compiler would keep showing the first answer. See docs/react-compiler.md.
'use no memo';

import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import {
  Glass,
  ON,
  Scene,
  SceneSafe,
  SceneSpread,
  SceneButton,
  SceneDots,
  SceneOption,
  sceneType,
} from '../components/Scene';
import { AppIcon, FadeIn, IconName, Text } from '../components/ui';
import { trackUse } from '../lib/analytics';
import { HAZARDS } from '../lib/hazards';
import { locate } from '../lib/locate';
import {
  Climate,
  climateFrom,
  CLIMATES,
  findState,
  getProfile,
  Goal,
  GOALS,
  HazardId,
  HOMES,
  HomeType,
  likelyHazards,
  saveProfile,
  skipPlace,
  STATES,
  statesNear,
  Summer,
  SUMMERS,
  USState,
  Winter,
  WINTERS,
} from '../lib/place';

const GOAL_TITLES = Object.fromEntries(
  (Object.keys(GOALS) as Goal[]).map((k) => [k, GOALS[k].title]),
) as Record<Goal, string>;

type Step = 'where' | 'near' | 'states' | 'quiz' | 'risks' | 'goal' | 'home';

// The question counted last, so opening the page twice in a row counts once.
let lastQuestion = '';

// "Make it fit where you live." Three ways in: let the phone find you, pick a
// state, or answer two questions about your weather. Then confirm what can
// happen there, say how long you're getting ready for, and who lives with you.
export default function Place() {
  const old = getProfile();
  // Home and More can open one answer on its own ("2 people", "2 weeks") to change it fast.
  const { only: asked } = useLocalSearchParams<{ only?: string }>();
  const only = old && (asked === 'home' || asked === 'goal') ? asked : undefined;
  const [step, setStep] = useState<Step>(only ?? (old ? 'risks' : 'where'));
  const [trail, setTrail] = useState<Step[]>([]);
  const [finding, setFinding] = useState(false);
  const [note, setNote] = useState('');
  const [near, setNear] = useState<USState[]>([]);
  // True when GPS put them inside the first state, not just close to it.
  const [inside, setInside] = useState(false);
  const [filter, setFilter] = useState('');
  const shownStates = useMemo(() => {
    const want = filter.trim().toLowerCase();
    return [...STATES]
      .sort((a, b) => a.name.localeCompare(b.name))
      .filter(
        (st) => !want || st.name.toLowerCase().includes(want) || st.code.toLowerCase() === want,
      );
  }, [filter]);

  const [place, setPlace] = useState(old?.place ?? '');
  const [state, setState] = useState<string | undefined>(old?.state);
  const [climate, setClimate] = useState<Climate>(old?.climate ?? 'mixed');
  const [hazards, setHazards] = useState<HazardId[]>(old?.hazards ?? []);
  const [winter, setWinter] = useState<Winter | null>(null);
  const [summer, setSummer] = useState<Summer | null>(null);
  const [home, setHome] = useState<HomeType>(old?.home ?? 'house');
  const [people, setPeople] = useState(old?.people ?? 2);
  const [pets, setPets] = useState(old?.pets ?? 0);
  const [goal, setGoal] = useState<Goal | undefined>(old?.goal);

  // First setup only: which of the four questions people reach, so we can see where they give
  // up. Never the answers, and not how they told us where they live.
  const question = step === 'risks' || step === 'goal' || step === 'home' ? step : 'place';
  const settingUp = !old;
  useEffect(() => {
    if (settingUp && question !== lastQuestion) trackUse('setup_step', { step: question });
    lastQuestion = question;
    // `settingUp` turns off once the answers are saved, which isn't a new step.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [question]);

  const go = (next: Step) => {
    setTrail((tr) => [...tr, step]);
    setStep(next);
  };
  const leave = () => (router.canGoBack() ? router.back() : router.replace('/'));
  const back = () => {
    if (trail.length === 0) return leave();
    setStep(trail[trail.length - 1]);
    setTrail((tr) => tr.slice(0, -1));
  };

  const findMe = async () => {
    setFinding(true);
    setNote('');
    const fix = await locate();
    setFinding(false);
    if (!fix) {
      setNote('Couldn’t get your location. No problem, pick your state below instead.');
      return;
    }
    const found = statesNear(fix.lat, fix.lon);
    if (found.states.length === 0) {
      setNote('Looks like you’re outside the US. Two quick questions will do it.');
      go('quiz');
      return;
    }
    setNear(found.states);
    setInside(found.inside);
    go('near');
  };

  const chooseState = (st: USState) => {
    setPlace(st.name);
    setState(st.code);
    setClimate(st.climate);
    setHazards(st.hazards);
    go('risks');
  };

  const finishQuiz = () => {
    if (!winter || !summer) return;
    const c = climateFrom(winter, summer);
    setPlace('your area');
    setState(undefined);
    setClimate(c);
    setHazards(likelyHazards(c));
    go('risks');
  };

  const flip = (id: HazardId) =>
    setHazards((h) => (h.includes(id) ? h.filter((x) => x !== id) : [...h, id]));

  const done = () => {
    saveProfile({ place, state, climate, hazards, home, people, pets, goal });
    // First time through, Home sends people on to the last two pages of setup (ready.tsx).
    leave();
  };

  const Chips = <T extends string>(p: {
    options: Record<T, string>;
    value: T | null;
    onChange: (v: T) => void;
  }) => (
    <View style={{ gap: 8 }}>
      {(Object.keys(p.options) as T[]).map((k) => {
        const on = p.value === k;
        return (
          <Pressable
            key={k}
            onPress={() => p.onChange(k)}
            accessibilityRole="radio"
            accessibilityState={{ selected: on }}
            style={[s.chip, on && { backgroundColor: '#FFFFFF', borderColor: '#FFFFFF' }]}
          >
            <Text style={{ color: on ? ON.ink : ON.text, fontSize: 16, fontWeight: '700' }}>
              {p.options[k]}
            </Text>
            {on && <Ionicons name="checkmark" size={20} color={ON.ink} />}
          </Pressable>
        );
      })}
    </View>
  );

  const Stepper = (p: { label: string; value: number; min: number; set: (n: number) => void }) => (
    <View style={s.stepRow}>
      <Text style={{ color: ON.text, fontSize: 17, fontWeight: '700', flex: 1 }}>{p.label}</Text>
      <Pressable
        onPress={() => p.set(Math.max(p.min, p.value - 1))}
        accessibilityLabel={`Fewer ${p.label}`}
        hitSlop={6}
        style={s.round}
      >
        <Ionicons name="remove" size={22} color="#FFFFFF" />
      </Pressable>
      <Text style={s.count}>{p.value}</Text>
      <Pressable
        onPress={() => p.set(Math.min(20, p.value + 1))}
        accessibilityLabel={`More ${p.label}`}
        hitSlop={6}
        style={s.round}
      >
        <Ionicons name="add" size={22} color="#FFFFFF" />
      </Pressable>
    </View>
  );

  const stepNo = step === 'home' ? 3 : step === 'goal' ? 2 : step === 'risks' ? 1 : 0;

  return (
    <Scene dim={0.6}>
      <SceneSpread>
        <SceneSafe>
          <View style={s.top}>
            <Pressable onPress={back} hitSlop={10} accessibilityLabel="Back" style={s.backBtn}>
              <Ionicons name="chevron-back" size={26} color="#FFFFFF" />
            </Pressable>
            {/* Changing one answer later is a single page, so there is nothing to count. */}
            {only ? <View /> : <SceneDots count={4} at={stepNo} />}
            {old ? (
              <View style={s.backBtn} />
            ) : (
              <Pressable
                onPress={() => {
                  skipPlace();
                  leave();
                }}
                hitSlop={10}
              >
                <Text style={{ color: ON.text, fontSize: 16, fontWeight: '700' }}>Later</Text>
              </Pressable>
            )}
          </View>

          <ScrollView contentContainerStyle={s.wrap} keyboardShouldPersistTaps="handled">
            {/* Each step drifts in, like the words on the first page. */}
            <FadeIn key={step} style={{ gap: 12 }}>
              {step === 'where' && (
                <>
                  <Text style={sceneType.title}>Where do you live?</Text>
                  <Text style={sceneType.lead}>
                    Getting ready in Florida is nothing like getting ready in Minnesota. Tell us
                    roughly where you are and everything here will fit your home.
                  </Text>
                  <SceneOption
                    icon="crosshairs-gps"
                    title={finding ? 'Finding you…' : 'Find me'}
                    sub={
                      finding
                        ? 'This can take a moment. Step outside if you can.'
                        : 'Uses your phone’s GPS. Works with no signal.'
                    }
                    onPress={finding ? () => {} : findMe}
                  />
                  <SceneOption
                    icon="map-marker"
                    title="Pick my state"
                    sub="For anywhere in the United States"
                    onPress={() => go('states')}
                  />
                  <SceneOption
                    icon="earth"
                    title="Somewhere else, or not sure"
                    sub="Answer two quick questions about your weather"
                    onPress={() => go('quiz')}
                  />
                  {!!note && (
                    <Text style={{ color: '#FFD9A0', fontSize: 16, lineHeight: 22 }}>{note}</Text>
                  )}
                  <Text style={{ color: ON.soft, fontSize: 15, lineHeight: 21 }}>
                    Your answers stay on this phone. Nothing is sent anywhere.
                  </Text>
                </>
              )}

              {step === 'near' && (
                <>
                  <Text style={sceneType.title}>
                    {inside ? `Found you in ${near[0].name}` : 'Found you. Which one is it?'}
                  </Text>
                  <Text style={sceneType.lead}>
                    {inside
                      ? near.length > 1
                        ? 'Tap it to keep going. You’re close to a border, so the next state over is here too.'
                        : 'Tap it to keep going.'
                      : 'You’re close to these. Tap the one you live in.'}
                  </Text>
                  {near.map((st, i) => (
                    <SceneOption
                      key={st.code}
                      icon="map-marker"
                      title={st.name}
                      sub={inside && i === 0 ? 'You’re here' : CLIMATES[st.climate].title}
                      onPress={() => chooseState(st)}
                    />
                  ))}
                  <SceneButton label="None of these" kind="quiet" onPress={() => go('states')} />
                </>
              )}

              {step === 'states' && (
                <>
                  <Text style={sceneType.title}>Pick your state</Text>
                  <View style={s.find}>
                    <Ionicons name="search" size={20} color="#FFFFFF" />
                    <TextInput
                      value={filter}
                      onChangeText={setFilter}
                      placeholder="Type your state"
                      placeholderTextColor="rgba(255,255,255,0.7)"
                      autoCorrect={false}
                      clearButtonMode="while-editing"
                      keyboardAppearance="dark"
                      style={s.findInput}
                    />
                  </View>
                  {shownStates.length === 0 && (
                    <Text style={sceneType.lead}>
                      No state by that name. Check the spelling, or go back and pick “Somewhere
                      else”.
                    </Text>
                  )}
                  {shownStates.length > 0 && (
                    <Glass style={{ paddingVertical: 4 }}>
                      {shownStates.map((st, i) => (
                        <Pressable
                          key={st.code}
                          onPress={() => chooseState(st)}
                          style={({ pressed }) => [
                            s.stateRow,
                            i > 0 && {
                              borderTopWidth: StyleSheet.hairlineWidth,
                              borderTopColor: ON.line,
                            },
                            pressed && { opacity: 0.7 },
                          ]}
                        >
                          <Text
                            style={{ color: ON.text, fontSize: 17, fontWeight: '600', flex: 1 }}
                          >
                            {st.name}
                          </Text>
                          <Ionicons name="chevron-forward" size={18} color="#FFFFFF" />
                        </Pressable>
                      ))}
                    </Glass>
                  )}
                </>
              )}

              {step === 'quiz' && (
                <>
                  <Text style={sceneType.title}>Let’s figure it out</Text>
                  {!!note && <Text style={sceneType.lead}>{note}</Text>}
                  <Text style={sceneType.q}>What are your winters like?</Text>
                  <Chips options={WINTERS} value={winter} onChange={setWinter} />
                  <Text style={sceneType.q}>And your summers?</Text>
                  <Chips options={SUMMERS} value={summer} onChange={setSummer} />
                </>
              )}

              {step === 'risks' && (
                <>
                  <Text style={sceneType.title}>
                    {state ? `Getting ready in ${place}` : 'Here’s what we worked out'}
                  </Text>
                  <Glass style={s.climate}>
                    <View style={s.sun}>
                      <AppIcon
                        name={CLIMATES[climate].icon as IconName}
                        size={26}
                        color="#FFD36B"
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={{ color: ON.text, fontSize: 17, fontWeight: '800' }}>
                        {CLIMATES[climate].title}
                      </Text>
                      <Text style={{ color: ON.soft, fontSize: 15, lineHeight: 21 }}>
                        {CLIMATES[climate].blurb}
                      </Text>
                    </View>
                  </Glass>
                  <Text style={sceneType.q}>What can happen where you live?</Text>
                  <Text style={{ color: ON.soft, fontSize: 16, lineHeight: 22, marginTop: -6 }}>
                    We ticked the likely ones{state ? ` for ${findState(state)?.name}` : ''}. Add or
                    remove any. You know your area best.
                  </Text>
                  {HAZARDS.map((h) => (
                    <SceneOption
                      key={h.id}
                      icon={h.icon as IconName}
                      title={h.title}
                      on={hazards.includes(h.id)}
                      onPress={() => flip(h.id)}
                    />
                  ))}
                  <SceneButton
                    label="Start over with a different place"
                    kind="quiet"
                    onPress={() => {
                      setTrail([]);
                      setStep('where');
                    }}
                  />
                </>
              )}

              {step === 'goal' && (
                <>
                  <Text style={sceneType.title}>How long are you prepping for?</Text>
                  <Text style={sceneType.lead}>You can change this answer later if needed.</Text>
                  {(Object.keys(GOALS) as Goal[]).map((k) => (
                    <SceneOption
                      key={k}
                      icon={GOALS[k].icon as IconName}
                      title={GOALS[k].title}
                      sub={GOALS[k].blurb}
                      on={goal === k}
                      onPress={() => setGoal(k)}
                    />
                  ))}
                  {!only && (
                    <SceneButton
                      label="Not sure yet"
                      kind="quiet"
                      onPress={() => {
                        // Everyone starts with a few days: the base the longer lists build on.
                        setGoal('3-days');
                        go('home');
                      }}
                    />
                  )}
                </>
              )}

              {step === 'home' && (
                <>
                  <Text style={sceneType.title}>Who are we getting ready?</Text>
                  <Text style={sceneType.lead}>
                    So the lists can tell you real amounts, like how much water to store.
                  </Text>
                  <Glass style={{ gap: 14 }}>
                    <Stepper label="People" value={people} min={1} set={setPeople} />
                    <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: ON.line }} />
                    <Stepper label="Pets" value={pets} min={0} set={setPets} />
                  </Glass>
                  <Text style={sceneType.q}>What kind of home?</Text>
                  {(Object.keys(HOMES) as HomeType[]).map((k) => (
                    <SceneOption
                      key={k}
                      icon={HOMES[k].icon as IconName}
                      title={HOMES[k].title}
                      sub={HOMES[k].blurb}
                      on={home === k}
                      onPress={() => setHome(k)}
                    />
                  ))}
                  {/* Opened from Home's "Change": the prep length is right here too. */}
                  {only && (
                    <>
                      <Text style={sceneType.q}>How long are you prepping for?</Text>
                      <Chips options={GOAL_TITLES} value={goal ?? null} onChange={setGoal} />
                    </>
                  )}
                </>
              )}
            </FadeIn>
          </ScrollView>

          {(step === 'quiz' || step === 'risks' || step === 'goal' || step === 'home') && (
            <View style={s.footer}>
              {step === 'quiz' && (
                <SceneButton label="Next" onPress={finishQuiz} disabled={!winter || !summer} />
              )}
              {step === 'risks' && <SceneButton label="Looks right" onPress={() => go('goal')} />}
              {step === 'goal' &&
                (only ? (
                  <SceneButton label="Save" onPress={done} disabled={!goal} />
                ) : (
                  <SceneButton label="Next" onPress={() => go('home')} disabled={!goal} />
                ))}
              {step === 'home' && (
                <SceneButton label={only ? 'Save' : 'Make it fit my home'} onPress={done} />
              )}
            </View>
          )}
        </SceneSafe>
      </SceneSpread>
    </Scene>
  );
}

const s = StyleSheet.create({
  top: {
    height: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
  },
  backBtn: { width: 44, height: 44, justifyContent: 'center' },
  wrap: { paddingHorizontal: 22, paddingTop: 10, paddingBottom: 28 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    minHeight: 54,
    borderRadius: 18,
    borderWidth: 1.5,
    backgroundColor: ON.card,
    borderColor: ON.edge,
  },
  climate: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  sun: {
    width: 46,
    height: 46,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 211, 107, 0.18)',
  },
  find: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    height: 54,
    borderRadius: 18,
    borderWidth: 1.5,
    backgroundColor: ON.card,
    borderColor: ON.edge,
  },
  findInput: { flex: 1, fontSize: 17, height: 54, color: '#FFFFFF' },
  stateRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 14 },
  stepRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  round: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: ON.chip,
  },
  count: { color: '#FFFFFF', fontSize: 22, fontWeight: '800', minWidth: 30, textAlign: 'center' },
  footer: { paddingHorizontal: 22, paddingTop: 10, paddingBottom: 12 },
});
