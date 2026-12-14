import { Redirect, router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Beacon } from '../components/Beacon';
import { Glass, ON, Scene, SceneButton, SceneDots, sceneType } from '../components/Scene';
import { AppIcon, Button, Card, FadeIn, IconName, Text } from '../components/ui';
import { hasAgreed } from '../lib/agreement';
import { PLAN_PAGE } from '../lib/config';
import {
  clearJoin,
  decodePlan,
  everyone,
  FamilyPlan,
  getFamily,
  hasPin,
  hasPlan,
  holdJoin,
  joinPlan,
  Member,
  newMember,
  Pin,
  planAsText,
  planLink,
  planPins,
  saveFamily,
  saveSelf,
} from '../lib/family';
import { loadContacts, Person, textPeople } from '../lib/contacts';
import { fetchInvite, getInvite, joinWithCode } from '../lib/invite';
import { locate } from '../lib/locate';
import { getMyCard } from '../lib/my-card';
import { APP_LINK, shareSheet } from '../lib/share';
import { useDark, useTheme } from '../lib/theme';

// "How we find each other": the family plan for when phones don't work.
// Opened three ways:
//   /family?setup=1    during setup, on the film, a few short steps, always skippable.
//   /family            later, from Home or Settings, as one page to read and change.
//   /family?join=DATA  from a plan link someone sent: see their plan, say who you are, add
//                      your home, send it back. No account: the plan rides inside the link.

/** Colors for the form: the film's white-on-dark during setup, the app's own after. */
type Ink = {
  text: string;
  soft: string;
  /** A box you type in, the words typed in it, and its grayed example words. */
  field: string;
  fieldText: string;
  hint: string;
  /** A row you tap (pin my home). */
  panel: string;
  edge: string;
};

/** The message that carries the plan: the words, then the link that opens it in the app. */
const planMessage = () => {
  const f = getFamily();
  return planAsText(f, APP_LINK, planLink(f, PLAN_PAGE, getInvite().code));
};

export default function Family() {
  const { setup, join, code } = useLocalSearchParams<{
    setup?: string;
    join?: string;
    code?: string;
  }>();
  const [plan, setPlan] = useState(getFamily);
  const change = (c: Partial<FamilyPlan>) => setPlan(saveFamily(c));
  const setSelf = (c: Partial<Member>) => setPlan(saveSelf(c));
  const send = () => shareSheet(planMessage(), undefined, 'family_plan');
  // This phone's invite code rides along in the link, so a friend who joins counts for them.
  useEffect(() => {
    fetchInvite().catch(() => {});
  }, []);
  if (join) return <Join data={join} code={code ?? ''} setPlan={setPlan} />;
  return setup ? (
    <Setup plan={plan} change={change} setSelf={setSelf} send={send} />
  ) : (
    <Page plan={plan} change={change} setSelf={setSelf} send={send} />
  );
}

type Shared = {
  plan: FamilyPlan;
  change: (c: Partial<FamilyPlan>) => void;
  setSelf: (c: Partial<Member>) => void;
  send: () => void;
};

// Setup runs on the same film as the rest of setup (welcome, your place, "you're all set"),
// with the same white button and glass panels. The one thing of its own is a small red
// beacon at the top of the first page.
// Boxes you type in are solid white with dark words, like the white button: on a moving
// picture a see-through box is easy to miss.
const FIELD_HINT = '#66756F';
const FILM: Ink = {
  text: ON.text,
  soft: ON.soft,
  field: '#FFFFFF',
  fieldText: ON.ink,
  hint: FIELD_HINT,
  panel: 'rgba(8, 28, 24, 0.78)',
  edge: ON.edge,
};
/** How much the film is darkened: a little behind a headline, a lot behind a form. */
const DIM = { story: 0.62, form: 0.84 };

function Setup({ plan, change, setSelf, send }: Shared) {
  const [step, setStep] = useState(0);
  // Start with the name from their emergency card, if they made one.
  useEffect(() => {
    if (!plan.self?.name && getMyCard().name.trim()) setSelf({ name: getMyCard().name.trim() });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // Leaving, by finishing or skipping, is remembered so setup never asks twice.
  const leave = () => {
    change({ asked: true });
    router.replace('/');
  };
  const named = plan.members.filter((m) => m.name.trim());
  const phones = named.map((m) => m.phone.trim()).filter(Boolean);
  // Text everyone at once where the phone can; otherwise the usual share sheet.
  const sendToAll = async () => {
    const texted = phones.length > 0 && (await textPeople(phones, planMessage()));
    if (!texted) send();
    change({ sentAt: Date.now() });
  };
  return (
    <Scene dim={step === 0 || step === 4 ? DIM.story : DIM.form}>
      {/* Setup draws its own top: no back arrow and title from the app. */}
      <Stack.Screen options={{ header: () => null, gestureEnabled: false }} />
      <SafeAreaView style={{ flex: 1 }}>
        <View style={s.top}>
          {step > 0 && (
            <>
              <Pressable
                onPress={() => setStep(step - 1)}
                accessibilityRole="button"
                accessibilityLabel="Back"
                hitSlop={12}
                style={s.backBtn}
              >
                <AppIcon name="chevron-left" size={30} color="#FFFFFF" />
              </Pressable>
              <SceneDots count={4} at={step - 1} />
            </>
          )}
        </View>
        <ScrollView
          contentContainerStyle={s.film}
          keyboardShouldPersistTaps="handled"
          automaticallyAdjustKeyboardInsets
        >
          {step === 0 && (
            <FadeIn key="why" style={{ gap: 14 }}>
              <View style={{ alignItems: 'center' }}>
                <Beacon size={120} />
              </View>
              <Text style={[sceneType.title, { textAlign: 'center' }]}>
                If phones go down, how will you find each other?
              </Text>
              <Text style={[sceneType.lead, { textAlign: 'center' }]}>
                After big storms, families have gone days with no way to call. Make a plan now and
                everyone knows where to go.
              </Text>
              <Glass style={{ gap: 12 }}>
                <Point icon="account-group" text="Pick your people" />
                <Point icon="map-marker" text="Choose two places to meet" />
                <Point icon="send" text="Send it. They add their homes to your map" />
              </Glass>
            </FadeIn>
          )}
          {step === 1 && (
            <FadeIn key="you" style={{ gap: 14 }}>
              <Text style={sceneType.title}>First, you</Text>
              <Text style={sceneType.lead}>
                Your people will see your name and where home is, so they know where to find you.
              </Text>
              <HomeFields
                ink={FILM}
                name={plan.self?.name ?? ''}
                onName={(name) => setSelf({ name })}
                home={plan.self?.home ?? ''}
                onHome={(home) => setSelf({ home })}
                pin={hasPin(plan.self) ? plan.self : undefined}
                onPin={(pin) => setSelf(pin)}
              />
            </FadeIn>
          )}
          {step === 2 && (
            <FadeIn key="who" style={{ gap: 14 }}>
              <Text style={sceneType.title}>Who are your people?</Text>
              <Text style={sceneType.lead}>Pick the ones you’d look for first.</Text>
              <PeoplePicker plan={plan} change={change} />
            </FadeIn>
          )}
          {step === 3 && (
            <FadeIn key="where" style={{ gap: 14 }}>
              <Text style={sceneType.title}>Where will you meet?</Text>
              <Text style={sceneType.lead}>
                One place close to home, and one farther away in case you can’t get home.
              </Text>
              <Places plan={plan} change={change} ink={FILM} />
            </FadeIn>
          )}
          {step === 4 && (
            <FadeIn key="send" style={{ gap: 14 }}>
              <Text style={sceneType.title}>Send everyone the plan</Text>
              <Text style={sceneType.lead}>
                A plan only works if everyone has it. They tap the link, add their home, and you can
                all find each other on the map with no signal.
              </Text>
              <Glass>
                <Summary plan={plan} ink={FILM} />
              </Glass>
              {!!plan.sentAt && (
                <Text style={[sceneType.lead, { color: ON.text, fontWeight: '700' }]}>
                  Sent. You can change or resend it any time from Home.
                </Text>
              )}
            </FadeIn>
          )}
        </ScrollView>
        <View style={s.footer}>
          {step === 0 && <SceneButton label="Make our plan" onPress={() => setStep(1)} />}
          {step === 1 && (
            <SceneButton
              label={plan.self?.name.trim() ? 'Continue' : 'Add your name'}
              disabled={!plan.self?.name.trim()}
              onPress={() => setStep(2)}
            />
          )}
          {step === 2 && (
            <SceneButton
              label={named.length ? `Continue with ${named.length}` : 'Pick at least one person'}
              disabled={!named.length}
              onPress={() => setStep(3)}
            />
          )}
          {step === 3 && (
            <SceneButton
              label={hasPlan(plan) ? 'Continue' : 'Add one meeting place'}
              disabled={!hasPlan(plan)}
              onPress={() => setStep(4)}
            />
          )}
          {step === 4 &&
            (plan.sentAt ? (
              <SceneButton label="Done" onPress={leave} />
            ) : (
              <SceneButton
                label={
                  phones.length
                    ? `Text it to ${phones.length} ${phones.length === 1 ? 'person' : 'people'}`
                    : 'Send the plan'
                }
                onPress={sendToAll}
              />
            ))}
          {!(step === 4 && plan.sentAt) && (
            <SceneButton
              kind="quiet"
              label={step === 4 ? 'Not now' : 'Skip for now'}
              onPress={leave}
            />
          )}
        </View>
      </SafeAreaView>
    </Scene>
  );
}

function Point(p: { icon: IconName; text: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <View style={s.pointIcon}>
        <AppIcon name={p.icon} size={20} color={ON.glow} />
      </View>
      <Text style={{ color: ON.text, fontSize: 17, lineHeight: 24, flex: 1 }}>{p.text}</Text>
    </View>
  );
}

/**
 * Pick people from the phone's contacts (after its own permission question), or type a name.
 * Whoever is picked shows as a row on top, so it is always clear who is in the plan.
 */
function PeoplePicker({ plan, change }: Pick<Shared, 'plan' | 'change'>) {
  const [book, setBook] = useState<Person[] | null>(null);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [find, setFind] = useState('');
  const [typed, setTyped] = useState('');
  const members = plan.members;
  const has = (p: Person) => members.some((m) => m.id === `c-${p.id}`);
  const toggle = (p: Person) =>
    change({
      members: has(p)
        ? members.filter((m) => m.id !== `c-${p.id}`)
        : [...members, { id: `c-${p.id}`, name: p.name, phone: p.phone, place: '' }],
    });
  const open = async () => {
    setBusy(true);
    const r = await loadContacts();
    setBusy(false);
    if (r.ok) {
      setBook(r.people);
      setNote(r.people.length ? '' : 'No contacts with a phone number were found.');
    } else {
      setNote(
        r.why === 'denied'
          ? 'Contacts are turned off for Last App. You can type names below, or turn contacts on in your phone’s Settings.'
          : 'Contacts aren’t available here. You can type names below.',
      );
    }
  };
  const addTyped = () => {
    const name = typed.trim();
    if (!name) return;
    change({ members: [...members, { ...newMember(), name }] });
    setTyped('');
  };
  const want = find.trim().toLowerCase();
  const shown = (book ?? []).filter((p) => !want || p.name.toLowerCase().includes(want));
  return (
    <View style={{ gap: 12 }}>
      {members.length > 0 && (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {members.map((m) => (
            <Pressable
              key={m.id}
              onPress={() => change({ members: members.filter((x) => x.id !== m.id) })}
              accessibilityRole="button"
              accessibilityLabel={`Remove ${m.name}`}
              style={s.chip}
            >
              <Text style={{ color: '#FFFFFF', fontSize: 17, fontWeight: '700' }}>{m.name}</Text>
              <AppIcon name="close" size={18} color="#FFFFFF" />
            </Pressable>
          ))}
        </View>
      )}

      {!book ? (
        <>
          <Pressable
            onPress={open}
            disabled={busy}
            accessibilityRole="button"
            style={({ pressed }) => [s.pick, pressed && { opacity: 0.85 }]}
          >
            <View style={s.optionIcon}>
              <AppIcon name="account-group" size={24} color="#FFFFFF" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ color: '#FFFFFF', fontSize: 19, fontWeight: '800' }}>
                {busy ? 'Opening…' : 'Pick from my contacts'}
              </Text>
              <Text style={{ color: ON.soft, fontSize: 16, lineHeight: 22 }}>
                The fastest way. Names stay on your phone.
              </Text>
            </View>
            <AppIcon name="chevron-right" size={26} color="#FFFFFF" />
          </Pressable>
          {!!note && <Text style={{ color: '#FFFFFF', fontSize: 16, lineHeight: 23 }}>{note}</Text>}
        </>
      ) : (
        <View style={s.book}>
          <TextInput
            value={find}
            onChangeText={setFind}
            placeholder="Search your contacts"
            placeholderTextColor={FIELD_HINT}
            accessibilityLabel="Search your contacts"
            style={[s.input, s.whiteField, { fontSize: 18 }]}
          />
          {!!note && <Text style={{ color: '#FFFFFF', fontSize: 16 }}>{note}</Text>}
          {shown.slice(0, 60).map((p) => {
            const on = has(p);
            return (
              <Pressable
                key={p.id}
                onPress={() => toggle(p)}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: on }}
                style={s.contact}
              >
                <View
                  style={[s.tick, on && { backgroundColor: '#FFFFFF', borderColor: '#FFFFFF' }]}
                >
                  {on && <AppIcon name="check" size={18} color={ON.ink} />}
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: '#FFFFFF', fontSize: 18, fontWeight: '700' }}>
                    {p.name}
                  </Text>
                  <Text style={{ color: ON.soft, fontSize: 16 }}>{p.phone}</Text>
                </View>
              </Pressable>
            );
          })}
        </View>
      )}

      <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
        <TextInput
          value={typed}
          onChangeText={setTyped}
          onSubmitEditing={addTyped}
          returnKeyType="done"
          placeholder="Or type a name"
          placeholderTextColor={FIELD_HINT}
          accessibilityLabel="Type a name"
          maxLength={40}
          style={[s.input, s.whiteField, { fontSize: 18, flex: 1, minWidth: 0 }]}
        />
        <Pressable
          onPress={addTyped}
          disabled={!typed.trim()}
          accessibilityRole="button"
          accessibilityLabel="Add this name"
          style={[s.add, !typed.trim() && { opacity: 0.4 }]}
        >
          <AppIcon name="plus" size={26} color="#FFFFFF" />
        </Pressable>
      </View>
    </View>
  );
}

function Page({ plan, change, setSelf, send }: Shared) {
  const t = useTheme();
  const dark = useDark();
  const ink: Ink = {
    text: t.text,
    soft: t.text,
    field: t.card,
    fieldText: t.text,
    hint: dark ? 'rgba(255,255,255,0.6)' : FIELD_HINT,
    panel: t.card,
    edge: t.cardEdge,
  };
  const pins = planPins(plan);
  return (
    <ScrollView
      contentContainerStyle={s.page}
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets
    >
      <Text style={{ color: t.text, fontSize: 17, lineHeight: 24 }}>
        If phones stop working, this is how your family finds each other. Fill it in, then send it
        to everyone in it.
      </Text>
      {hasPlan(plan) && (
        <Card>
          <Summary plan={plan} ink={ink} />
        </Card>
      )}
      {hasPlan(plan) && <Button label="Send the plan to my family" onPress={send} />}
      {hasPlan(plan) && (
        <Text style={{ color: t.text, fontSize: 16, lineHeight: 23 }}>
          They tap the link, add their home, and send it back. When you open what they send, their
          home lands on your map.
        </Text>
      )}
      {pins.length > 0 && (
        <Button
          kind="secondary"
          label={`See ${pins.length === 1 ? 'the pin' : `all ${pins.length} pins`} on the map`}
          onPress={() =>
            router.push({
              pathname: '/map-view',
              params: { lat: String(pins[0].lat), lon: String(pins[0].lon) },
            })
          }
        />
      )}

      <Text style={[s.h, { color: t.text }]}>You</Text>
      <HomeFields
        ink={ink}
        name={plan.self?.name ?? ''}
        onName={(name) => setSelf({ name })}
        home={plan.self?.home ?? ''}
        onHome={(home) => setSelf({ home })}
        pin={hasPin(plan.self) ? plan.self : undefined}
        onPin={(pin) => setSelf(pin)}
      />

      <Text style={[s.h, { color: t.text }]}>Who is in your plan</Text>
      <People plan={plan} change={change} ink={ink} />

      <Text style={[s.h, { color: t.text }]}>Where you’ll meet</Text>
      <Places plan={plan} change={change} ink={ink} pins />

      <Card style={{ gap: 8 }}>
        <Text style={{ color: t.text, fontSize: 17, fontWeight: '800' }}>
          If you miss each other
        </Text>
        <Tip text="Leave a note on your front door: who you are, where you went, and the time." />
        <Tip text="Check the meeting place at the same time each day, like noon." />
        <Tip text="A text often gets through when a call won’t. Keep it short." />
      </Card>
    </ScrollView>
  );
}

function People(props: { plan: FamilyPlan; change: (c: Partial<FamilyPlan>) => void; ink: Ink }) {
  const { plan, change, ink } = props;
  const members = plan.members;
  const set = (id: string, c: Partial<Member>) =>
    change({ members: members.map((m) => (m.id === id ? { ...m, ...c } : m)) });
  return (
    <View style={{ gap: 10 }}>
      {members.map((m) => (
        <View key={m.id} style={[s.person, { backgroundColor: ink.field, borderColor: ink.edge }]}>
          <View style={{ flex: 1, gap: 6 }}>
            <Input
              ink={ink}
              bare
              value={m.name}
              hint="Name"
              onChange={(name) => set(m.id, { name })}
            />
            <Input
              ink={ink}
              bare
              value={m.place}
              hint="Usually at: school, work, home…"
              onChange={(place) => set(m.id, { place })}
            />
            <Input
              ink={ink}
              bare
              phone
              value={m.phone}
              hint="Phone number"
              onChange={(phone) => set(m.id, { phone })}
            />
            <Text style={{ color: ink.text, fontSize: 16, lineHeight: 22, fontWeight: '700' }}>
              {m.home?.trim()
                ? `Home: ${m.home.trim()}${hasPin(m) ? ' (pinned on your map)' : ''}`
                : hasPin(m)
                  ? 'Home is pinned on your map'
                  : m.joined
                    ? 'Joined the plan'
                    : 'Hasn’t added their home yet'}
            </Text>
          </View>
          <Pressable
            onPress={() => change({ members: members.filter((x) => x.id !== m.id) })}
            accessibilityRole="button"
            accessibilityLabel={`Remove ${m.name || 'this person'}`}
            hitSlop={10}
          >
            <AppIcon name="close-circle" size={26} color={ink.soft} />
          </Pressable>
        </View>
      ))}
      {members.length < 8 && (
        <Button
          kind="secondary"
          label={members.length ? 'Add another person' : 'Add a person'}
          onPress={() => change({ members: [...members, newMember()] })}
        />
      )}
    </View>
  );
}

function Places(props: {
  plan: FamilyPlan;
  change: (c: Partial<FamilyPlan>) => void;
  ink: Ink;
  /** Offer to pin each meeting place (left out of setup, which happens on the couch). */
  pins?: boolean;
}) {
  const { plan, change, ink } = props;
  return (
    <View style={{ gap: 12 }}>
      <Input
        ink={ink}
        label="1. Close to home"
        hint="Like: the big oak at the end of our street"
        value={plan.near}
        onChange={(near) => change({ near })}
      />
      {props.pins && !!plan.near.trim() && (
        <PinButton
          ink={ink}
          label="Pin this place: I’m there now"
          pin={plan.nearPin}
          onPin={(nearPin) => change({ nearPin })}
        />
      )}
      <Input
        ink={ink}
        label="2. Farther away"
        hint="Like: Grandma’s house, the library on 5th"
        value={plan.far}
        onChange={(far) => change({ far })}
      />
      {props.pins && !!plan.far.trim() && (
        <PinButton
          ink={ink}
          label="Pin this place: I’m there now"
          pin={plan.farPin}
          onPin={(farPin) => change({ farPin })}
        />
      )}
      <Input
        ink={ink}
        label="Someone out of town to check in with"
        hint="Name"
        value={plan.awayName}
        onChange={(awayName) => change({ awayName })}
      />
      <Input
        ink={ink}
        hint="Their phone number"
        value={plan.awayPhone}
        onChange={(awayPhone) => change({ awayPhone })}
        phone
      />
      <Text style={{ color: ink.soft, fontSize: 15, lineHeight: 21 }}>
        Far-away calls often work when local ones don’t. Everyone tells this person they’re OK.
      </Text>
    </View>
  );
}

function Summary({ plan, ink }: { plan: FamilyPlan; ink: Ink }) {
  const people = everyone(plan);
  const Row = (p: { n: string; title: string; text: string }) => (
    <View style={{ flexDirection: 'row', gap: 12 }}>
      <Text style={{ color: ink.text, fontSize: 24, fontWeight: '800', width: 22 }}>{p.n}</Text>
      <View style={{ flex: 1 }}>
        <Text style={{ color: ink.soft, fontSize: 15, fontWeight: '700' }}>{p.title}</Text>
        <Text style={{ color: ink.text, fontSize: 18, lineHeight: 25, fontWeight: '700' }}>
          {p.text}
        </Text>
      </View>
    </View>
  );
  return (
    <View style={{ gap: 12 }}>
      {!!plan.near.trim() && <Row n="1" title="Meet here first" text={plan.near.trim()} />}
      {!!plan.far.trim() && <Row n="2" title="If we can’t get there" text={plan.far.trim()} />}
      {!!plan.awayName.trim() && (
        <Row
          n="3"
          title="Everyone checks in with"
          text={`${plan.awayName.trim()}${plan.awayPhone.trim() ? `\n${plan.awayPhone.trim()}` : ''}`}
        />
      )}
      {people.length > 0 && (
        <Text style={{ color: ink.text, fontSize: 16, lineHeight: 23 }}>
          {people
            .map((m) => {
              const where = m.home?.trim() || m.place.trim();
              return `${m.name.trim()}${where ? ` (${where})` : ''}`;
            })
            .join(', ')}
        </Text>
      )}
    </View>
  );
}

/** Name (optional), home in words, and a button that pins home where the phone is now. */
function HomeFields(p: {
  ink: Ink;
  name?: string;
  onName?: (v: string) => void;
  home: string;
  onHome: (v: string) => void;
  pin?: Pin;
  onPin: (pin: Pin) => void;
}) {
  return (
    <View style={{ gap: 12 }}>
      {p.onName && (
        <Input
          ink={p.ink}
          label="Your name"
          hint="What your people call you"
          value={p.name ?? ''}
          onChange={p.onName}
        />
      )}
      <Input
        ink={p.ink}
        label="Your home"
        hint="Like: 88 Pine St, the blue house"
        value={p.home}
        onChange={p.onHome}
      />
      <PinButton ink={p.ink} label="Pin my home: I’m home now" pin={p.pin} onPin={p.onPin} />
    </View>
  );
}

/** Saves where the phone is right now as a pin. GPS needs no signal, only a view of the sky. */
function PinButton(p: { ink: Ink; label: string; pin?: Pin; onPin: (pin: Pin) => void }) {
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');
  const press = async () => {
    setBusy(true);
    setNote('');
    const fix = await locate();
    setBusy(false);
    if (fix) p.onPin({ lat: fix.lat, lon: fix.lon });
    else setNote('Couldn’t find you. Step outside for a clear view of the sky and try again.');
  };
  return (
    <View style={{ gap: 6 }}>
      <Pressable
        onPress={press}
        disabled={busy}
        accessibilityRole="button"
        style={({ pressed }) => [
          s.pin,
          { backgroundColor: p.ink.panel, borderColor: p.ink.edge },
          pressed && { opacity: 0.85 },
        ]}
      >
        <AppIcon name={p.pin ? 'check-circle' : 'map-marker'} size={26} color={p.ink.text} />
        <View style={{ flex: 1 }}>
          <Text style={{ color: p.ink.text, fontSize: 18, fontWeight: '800' }}>
            {busy ? 'Finding you…' : p.pin ? 'Pinned on the map' : p.label}
          </Text>
          <Text style={{ color: p.ink.soft, fontSize: 15, lineHeight: 21 }}>
            {p.pin
              ? 'Tap to pin again from where you are now.'
              : 'Only tap while you’re standing there. Works with no signal.'}
          </Text>
        </View>
      </Pressable>
      {!!note && <Text style={{ color: p.ink.text, fontSize: 16, lineHeight: 22 }}>{note}</Text>}
    </View>
  );
}

// A plan someone sent. Four short pages on the film: their plan, which person you are, where
// your home is, and sending your home back so it lands on everyone's map.
function Join(props: { data: string; code: string; setPlan: (f: FamilyPlan) => void }) {
  const inc = useMemo(() => decodePlan(props.data), [props.data]);
  const mine = useMemo(getFamily, []);
  // A link for the plan this phone is already in just brings newer details.
  const same = !!inc && mine.id === inc.id && !!mine.self;
  const [step, setStep] = useState(0);
  const [meId, setMeId] = useState('');
  const [name, setName] = useState('');
  const [home, setHome] = useState(mine.self?.home ?? '');
  const [pin, setPin] = useState<Pin | undefined>(
    hasPin(mine.self) ? { lat: mine.self.lat, lon: mine.self.lon } : undefined,
  );
  const [now, setNow] = useState<FamilyPlan | null>(null);
  const [sent, setSent] = useState(false);
  const agreed = hasAgreed();
  useEffect(() => {
    if (!agreed) return;
    clearJoin();
    if (same && inc) {
      const f = joinPlan(inc);
      setNow(f);
      props.setPlan(f);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Opened before setup: keep the link, finish the first pages, and setup brings them back.
  if (!agreed) {
    if (inc) holdJoin(props.data, props.code);
    return <Redirect href="/" />;
  }
  const leave = () => router.replace('/');
  const from = inc?.from.trim() || 'Someone';
  const others = (inc?.people ?? []).filter((p) => !p.joined);
  const who = meId ? (inc?.people.find((p) => p.id === meId)?.name ?? '') : name.trim();
  const save = () => {
    if (!inc) return;
    joinPlan(inc, meId || undefined, name);
    const f = saveSelf({ home: home.trim(), ...(pin ?? {}), joined: true });
    setNow(f);
    props.setPlan(f);
    // Their friend's invite: counted quietly, and only matters once Unlimited starts.
    if (props.code) joinWithCode(props.code).catch(() => {});
    setStep(3);
  };
  const sendBack = async () => {
    const phones = getFamily()
      .members.map((m) => m.phone.trim())
      .filter(Boolean);
    const texted = phones.length > 0 && (await textPeople(phones, planMessage()));
    if (texted || (await shareSheet(planMessage(), undefined, 'family_plan'))) setSent(true);
  };

  let body: React.ReactNode;
  let foot: React.ReactNode;
  if (!inc) {
    body = (
      <FadeIn key="bad" style={{ gap: 14 }}>
        <Text style={sceneType.title}>This plan link doesn’t look right</Text>
        <Text style={sceneType.lead}>
          Part of it may be missing. Ask them to send the plan again.
        </Text>
      </FadeIn>
    );
    foot = <SceneButton label="Close" onPress={leave} />;
  } else if (same) {
    const f = now ?? mine;
    body = (
      <FadeIn key="same" style={{ gap: 14 }}>
        <View style={{ alignItems: 'center' }}>
          <Beacon size={96} />
        </View>
        <Text style={[sceneType.title, { textAlign: 'center' }]}>Your plan is up to date</Text>
        <Text style={[sceneType.lead, { textAlign: 'center' }]}>
          {inc.from.trim() ? `${inc.from.trim()} sent the latest.` : 'Here is the latest.'} Homes
          with a pin are on your map.
        </Text>
        <Glass>
          <Summary plan={f} ink={FILM} />
        </Glass>
      </FadeIn>
    );
    foot = <SceneButton label="Done" onPress={() => router.replace('/family')} />;
  } else if (step === 0) {
    body = (
      <FadeIn key="plan" style={{ gap: 14 }}>
        <View style={{ alignItems: 'center' }}>
          <Beacon size={96} />
        </View>
        <Text style={[sceneType.title, { textAlign: 'center' }]}>{from} added you to a plan</Text>
        <Text style={[sceneType.lead, { textAlign: 'center' }]}>
          If phones go down, this is how you find each other.
        </Text>
        <Glass>
          <Summary plan={{ ...mine, ...inc, members: inc.people, self: undefined }} ink={FILM} />
        </Glass>
        {hasPlan(mine) && (
          <Text style={[sceneType.lead, { color: ON.text, fontWeight: '700' }]}>
            Joining replaces the plan you made on this phone.
          </Text>
        )}
      </FadeIn>
    );
    foot = (
      <>
        <SceneButton label="Join the plan" onPress={() => setStep(1)} />
        <SceneButton kind="quiet" label="Not now" onPress={leave} />
      </>
    );
  } else if (step === 1) {
    body = (
      <FadeIn key="me" style={{ gap: 12 }}>
        <Text style={sceneType.title}>Which one is you?</Text>
        {others.map((p) => (
          <Pressable
            key={p.id}
            onPress={() => {
              setMeId(p.id);
              setName('');
            }}
            accessibilityRole="radio"
            accessibilityState={{ checked: meId === p.id }}
            style={s.pick}
          >
            <View
              style={[
                s.tick,
                meId === p.id && { backgroundColor: '#FFFFFF', borderColor: '#FFFFFF' },
              ]}
            >
              {meId === p.id && <AppIcon name="check" size={18} color={ON.ink} />}
            </View>
            <Text style={{ color: '#FFFFFF', fontSize: 19, fontWeight: '800', flex: 1 }}>
              {p.name}
            </Text>
          </Pressable>
        ))}
        <TextInput
          value={name}
          onChangeText={(v) => {
            setName(v);
            if (v) setMeId('');
          }}
          placeholder={others.length ? 'Not on the list? Type your name' : 'Your name'}
          placeholderTextColor={FIELD_HINT}
          accessibilityLabel="Type your name"
          maxLength={40}
          style={[s.input, s.whiteField, { fontSize: 18 }]}
        />
      </FadeIn>
    );
    foot = (
      <SceneButton
        label={who ? `I’m ${who}` : 'Pick your name'}
        disabled={!who}
        onPress={() => setStep(2)}
      />
    );
  } else if (step === 2) {
    body = (
      <FadeIn key="home" style={{ gap: 14 }}>
        <Text style={sceneType.title}>Where’s home, {who}?</Text>
        <Text style={sceneType.lead}>
          {from} and the others will see it, so they know where to look for you. It stays on your
          phones.
        </Text>
        <HomeFields ink={FILM} home={home} onHome={setHome} pin={pin} onPin={setPin} />
      </FadeIn>
    );
    foot = (
      <>
        <SceneButton label={home.trim() || pin ? 'Save my home' : 'Continue'} onPress={save} />
      </>
    );
  } else {
    body = (
      <FadeIn key="in" style={{ gap: 14 }}>
        <View style={{ alignItems: 'center' }}>
          <Beacon size={96} />
        </View>
        <Text style={[sceneType.title, { textAlign: 'center' }]}>You’re in the plan</Text>
        <Text style={[sceneType.lead, { textAlign: 'center' }]}>
          {sent
            ? 'Sent. The plan is saved on this phone and works with no signal.'
            : `One last thing: send your home back, so it lands on ${from}’s map too.`}
        </Text>
        <Glass>
          <Summary plan={now ?? mine} ink={FILM} />
        </Glass>
      </FadeIn>
    );
    foot = sent ? (
      <SceneButton label="Done" onPress={leave} />
    ) : (
      <>
        <SceneButton label={`Send my home to ${from}`} onPress={sendBack} />
        <SceneButton kind="quiet" label="Not now" onPress={leave} />
      </>
    );
  }
  return (
    <Scene dim={!!inc && !same && (step === 1 || step === 2) ? DIM.form : DIM.story}>
      <Stack.Screen options={{ header: () => null, gestureEnabled: false }} />
      <SafeAreaView style={{ flex: 1 }}>
        <View style={s.top}>
          {!!inc && !same && step > 0 && step < 3 && (
            <>
              <Pressable
                onPress={() => setStep(step - 1)}
                accessibilityRole="button"
                accessibilityLabel="Back"
                hitSlop={12}
                style={s.backBtn}
              >
                <AppIcon name="chevron-left" size={30} color="#FFFFFF" />
              </Pressable>
              <SceneDots count={3} at={step - 1} />
            </>
          )}
        </View>
        <ScrollView
          contentContainerStyle={s.film}
          keyboardShouldPersistTaps="handled"
          automaticallyAdjustKeyboardInsets
        >
          {body}
        </ScrollView>
        <View style={s.footer}>{foot}</View>
      </SafeAreaView>
    </Scene>
  );
}

function Input(props: {
  ink: Ink;
  label?: string;
  hint: string;
  value: string;
  onChange: (v: string) => void;
  phone?: boolean;
  /** No box of its own: it sits inside a person's row. */
  bare?: boolean;
}) {
  const { ink } = props;
  return (
    <View style={{ gap: 4 }}>
      {!!props.label && (
        <Text style={{ color: ink.text, fontSize: 16, fontWeight: '700' }}>{props.label}</Text>
      )}
      <TextInput
        value={props.value}
        onChangeText={props.onChange}
        placeholder={props.hint}
        placeholderTextColor={ink.hint}
        keyboardType={props.phone ? 'phone-pad' : 'default'}
        maxLength={80}
        accessibilityLabel={props.label ?? props.hint}
        style={[
          { color: props.bare ? ink.text : ink.fieldText, fontSize: 18 },
          props.bare
            ? { paddingVertical: 4 }
            : [s.input, { backgroundColor: ink.field, borderColor: ink.edge }],
        ]}
      />
    </View>
  );
}

function Tip({ text }: { text: string }) {
  const t = useTheme();
  return (
    <View style={{ flexDirection: 'row', gap: 10 }}>
      <Text style={{ color: t.accent, fontSize: 17, fontWeight: '800' }}>•</Text>
      <Text style={{ color: t.text, fontSize: 17, lineHeight: 24, flex: 1 }}>{text}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  top: { height: 48, justifyContent: 'center', alignItems: 'center' },
  backBtn: { position: 'absolute', left: 14, top: 8 },
  // Starts at the top like the other setup pages, so short pages don't sink to the bottom.
  film: { flexGrow: 1, paddingHorizontal: 24, paddingTop: 12, paddingBottom: 20 },
  footer: { paddingHorizontal: 24, paddingTop: 14, paddingBottom: 12, gap: 4 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: ON.chip,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  pick: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: ON.card,
    borderColor: ON.edge,
    borderWidth: 1.5,
    borderRadius: 22,
    padding: 14,
  },
  optionIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.16)',
  },
  pointIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(123, 227, 180, 0.16)',
  },
  book: { gap: 4 },
  contact: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 10 },
  tick: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  add: {
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: ON.chip,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pin: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1.5,
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  whiteField: { backgroundColor: '#FFFFFF', borderColor: '#FFFFFF', color: ON.ink },
  page: { padding: 18, gap: 12, paddingBottom: 48 },
  h: { fontSize: 20, fontWeight: '800', marginTop: 8 },
  person: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  input: { borderWidth: 1, borderRadius: 16, paddingHorizontal: 14, paddingVertical: 12 },
});
