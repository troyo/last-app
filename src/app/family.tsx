import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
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

function Setup({ plan, change, send }: Shared) {
  const [step, setStep] = useState(0);
  const ink: Ink = { text: ON.text, soft: ON.soft, field: 'rgba(8, 28, 24, 0.6)', edge: ON.edge };
  // Leaving, by finishing or skipping, is remembered so setup never asks twice.
  const leave = () => {
    change({ asked: true });
    router.replace('/');
  };
  const named = plan.members.some((m) => m.name.trim());
  return (
    <Scene dim={0.62}>
      <SafeAreaView style={{ flex: 1 }}>
        <View style={s.top}>{step > 0 && <SceneDots count={3} at={step - 1} />}</View>
        <ScrollView contentContainerStyle={s.film} keyboardShouldPersistTaps="handled">
          {step === 0 && (
            <FadeIn key="why" style={{ gap: 14 }}>
              <Text style={sceneType.title}>
                If phones stop working, how will you find each other?
              </Text>
              <Text style={sceneType.lead}>
                After big storms, families have gone days with no way to call. A plan made today
                fixes that. It takes one minute.
              </Text>
              <Glass style={{ gap: 12 }}>
                <Point icon="account-group" text="Who is in your plan" />
                <Point icon="map-marker" text="Two places to meet" />
                <Point icon="send" text="Send it to everyone, so they have it too" />
              </Glass>
            </FadeIn>
          )}
          {step === 1 && (
            <FadeIn key="who" style={{ gap: 12 }}>
              <Text style={sceneType.title}>Who is in your plan?</Text>
              <Text style={sceneType.lead}>
                Add the people you’d look for first, and where each one usually is in the day.
              </Text>
              <People plan={plan} change={change} ink={ink} film />
            </FadeIn>
          )}
          {step === 2 && (
            <FadeIn key="where" style={{ gap: 12 }}>
              <Text style={sceneType.title}>Pick two places to meet</Text>
              <Text style={sceneType.lead}>
                One close to home. One farther away, in case you can’t get home.
              </Text>
              <Places plan={plan} change={change} ink={ink} />
            </FadeIn>
          )}
          {step === 3 && (
            <FadeIn key="send" style={{ gap: 12 }}>
              <Text style={sceneType.title}>Now give everyone the plan</Text>
              <Text style={sceneType.lead}>
                A plan only works if everyone knows it. Send it now, while phones still work.
              </Text>
              <Glass>
                <Summary plan={plan} ink={ink} />
              </Glass>
            </FadeIn>
          )}
        </ScrollView>
        <View style={s.footer}>
          {step === 0 && <SceneButton label="Make our plan" onPress={() => setStep(1)} />}
          {step === 1 && (
            <SceneButton label="Continue" disabled={!named} onPress={() => setStep(2)} />
          )}
          {step === 2 && (
            <SceneButton label="Continue" disabled={!hasPlan(plan)} onPress={() => setStep(3)} />
          )}
          {step === 3 && <SceneButton label="Send the plan" onPress={send} />}
          <SceneButton kind="quiet" label={step === 3 ? 'Done' : 'Skip for now'} onPress={leave} />
        </View>
      </SafeAreaView>
    </Scene>
  );
}

function Page({ plan, change, send }: Shared) {
  const t = useTheme();
  const ink: Ink = { text: t.text, soft: t.text, field: t.card, edge: t.cardEdge };
  return (
    <ScrollView contentContainerStyle={s.page} keyboardShouldPersistTaps="handled">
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

function People(props: {
  plan: FamilyPlan;
  change: (c: Partial<FamilyPlan>) => void;
  ink: Ink;
  film?: boolean;
}) {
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
      {members.length < 8 &&
        (props.film ? (
          <SceneButton
            kind="quiet"
            label={members.length ? '+ Add another person' : '+ Add a person'}
            onPress={() => change({ members: [...members, newMember()] })}
            style={{ borderWidth: 1, borderColor: ink.edge }}
          />
        ) : (
          <Button
            kind="secondary"
            label={members.length ? 'Add another person' : 'Add a person'}
            onPress={() => change({ members: [...members, newMember()] })}
          />
        ))}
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
  film: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: 24, paddingVertical: 12 },
  footer: { paddingHorizontal: 24, paddingTop: 12, paddingBottom: 12, gap: 4 },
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
  pointIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(123, 227, 180, 0.16)',
  },
});
