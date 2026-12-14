import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Beacon } from '../components/Beacon';
import { Glass, ON, Scene, SceneButton, SceneDots, sceneType } from '../components/Scene';
import { AppIcon, Button, Card, FadeIn, IconName, Text } from '../components/ui';
import {
  FamilyPlan,
  getFamily,
  hasPlan,
  Member,
  newMember,
  planAsText,
  saveFamily,
} from '../lib/family';
import { loadContacts, Person, textPeople } from '../lib/contacts';
import { APP_LINK, shareSheet } from '../lib/share';
import { useTheme } from '../lib/theme';

// "How we find each other": the family plan for when phones don't work.
// Opened two ways:
//   /family?setup=1  during setup, on the film, three short steps, always skippable.
//   /family          later, from Home or Settings, as one page to read and change.

/** Colors for the form: the film's white-on-dark during setup, the app's own after. */
type Ink = { text: string; soft: string; field: string; edge: string };

export default function Family() {
  const { setup } = useLocalSearchParams<{ setup?: string }>();
  const [plan, setPlan] = useState(getFamily);
  const change = (c: Partial<FamilyPlan>) => setPlan(saveFamily(c));
  const send = () => shareSheet(planAsText(plan, APP_LINK), undefined, 'family_plan');
  return setup ? (
    <Setup plan={plan} change={change} send={send} />
  ) : (
    <Page plan={plan} change={change} send={send} />
  );
}

type Shared = { plan: FamilyPlan; change: (c: Partial<FamilyPlan>) => void; send: () => void };

// Setup runs on the same film as the rest of setup (welcome, your place, "you're all set"),
// with the same white button and glass panels. The one thing of its own is a small red
// beacon at the top of the first page.
const FILM: Ink = { text: ON.text, soft: ON.soft, field: ON.card, edge: ON.edge };

function Setup({ plan, change, send }: Shared) {
  const [step, setStep] = useState(0);
  // Leaving, by finishing or skipping, is remembered so setup never asks twice.
  const leave = () => {
    change({ asked: true });
    router.replace('/');
  };
  const named = plan.members.filter((m) => m.name.trim());
  const phones = named.map((m) => m.phone.trim()).filter(Boolean);
  // Text everyone at once where the phone can; otherwise the usual share sheet.
  const sendToAll = async () => {
    const texted = phones.length > 0 && (await textPeople(phones, planAsText(plan, APP_LINK)));
    if (!texted) send();
    change({ sentAt: Date.now() });
  };
  return (
    <Scene dim={0.62}>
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
              <SceneDots count={3} at={step - 1} />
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
                <Point icon="send" text="Text them the plan" />
              </Glass>
            </FadeIn>
          )}
          {step === 1 && (
            <FadeIn key="who" style={{ gap: 14 }}>
              <Text style={sceneType.title}>Who are your people?</Text>
              <Text style={sceneType.lead}>Pick the ones you’d look for first.</Text>
              <PeoplePicker plan={plan} change={change} />
            </FadeIn>
          )}
          {step === 2 && (
            <FadeIn key="where" style={{ gap: 14 }}>
              <Text style={sceneType.title}>Where will you meet?</Text>
              <Text style={sceneType.lead}>
                One place close to home, and one farther away in case you can’t get home.
              </Text>
              <Places plan={plan} change={change} ink={FILM} />
            </FadeIn>
          )}
          {step === 3 && (
            <FadeIn key="send" style={{ gap: 14 }}>
              <Text style={sceneType.title}>Send everyone the plan</Text>
              <Text style={sceneType.lead}>
                A plan only works if everyone has it. Send it now, while phones still work.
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
              label={named.length ? `Continue with ${named.length}` : 'Pick at least one person'}
              disabled={!named.length}
              onPress={() => setStep(2)}
            />
          )}
          {step === 2 && (
            <SceneButton
              label={hasPlan(plan) ? 'Continue' : 'Add one meeting place'}
              disabled={!hasPlan(plan)}
              onPress={() => setStep(3)}
            />
          )}
          {step === 3 &&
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
          {!(step === 3 && plan.sentAt) && (
            <SceneButton
              kind="quiet"
              label={step === 3 ? 'Not now' : 'Skip for now'}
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
            placeholderTextColor={ON.soft}
            accessibilityLabel="Search your contacts"
            style={[s.input, s.darkField, { color: '#FFFFFF', fontSize: 18 }]}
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
          placeholderTextColor={ON.soft}
          accessibilityLabel="Type a name"
          maxLength={40}
          style={[s.input, s.darkField, { color: '#FFFFFF', fontSize: 18, flex: 1, minWidth: 0 }]}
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

function Page({ plan, change, send }: Shared) {
  const t = useTheme();
  const ink: Ink = { text: t.text, soft: t.text, field: t.card, edge: t.cardEdge };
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

      <Text style={[s.h, { color: t.text }]}>Who is in your plan</Text>
      <People plan={plan} change={change} ink={ink} />

      <Text style={[s.h, { color: t.text }]}>Where you’ll meet</Text>
      <Places plan={plan} change={change} ink={ink} />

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

function Places(props: { plan: FamilyPlan; change: (c: Partial<FamilyPlan>) => void; ink: Ink }) {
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
      <Input
        ink={ink}
        label="2. Farther away"
        hint="Like: Grandma’s house, the library on 5th"
        value={plan.far}
        onChange={(far) => change({ far })}
      />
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
  const people = plan.members.filter((m) => m.name.trim());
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
            .map((m) => `${m.name.trim()}${m.place.trim() ? ` (${m.place.trim()})` : ''}`)
            .join(', ')}
        </Text>
      )}
    </View>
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
        placeholderTextColor={ink.soft}
        keyboardType={props.phone ? 'phone-pad' : 'default'}
        maxLength={80}
        accessibilityLabel={props.label ?? props.hint}
        style={[
          { color: ink.text, fontSize: 18 },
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
  darkField: { backgroundColor: ON.card, borderColor: ON.edge },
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
