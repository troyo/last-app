// The React Compiler skips this file: it reads the saved plan straight from storage while
// drawing, and the compiler would keep showing the first answer. See docs/react-compiler.md.
'use no memo';

import { router, Stack, useLocalSearchParams } from 'expo-router';
import { ReactNode, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, TextInputProps, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Book, BookPage, useBook } from '../components/Book';
import { Box } from '../components/PowerOut';
import { Button, Card, Text } from '../components/ui';
import { getOurPlan, HELPED, OurPlan, saveOurPlan } from '../lib/our-plan';
import { getProfile } from '../lib/place';
import { useTheme } from '../lib/theme';

type Place = 'meetNear' | 'meetFar' | 'goTo' | 'goBackup' | 'water' | 'gas' | 'power';
export type PlanPage = 'meet' | 'go' | 'call' | 'help' | 'off';

function Field(props: { label: string; ideas?: string[] } & TextInputProps) {
  const t = useTheme();
  const { label, ideas, ...input } = props;
  return (
    <View style={{ gap: 8 }}>
      <Text style={{ color: t.text, fontSize: 18, fontWeight: '800', lineHeight: 24 }}>
        {label}
      </Text>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={t.muted}
        maxLength={120}
        {...input}
        style={[s.input, { color: t.text, borderColor: t.border, backgroundColor: t.solid }]}
      />
      {/* Common answers, so most people never have to type. */}
      {!!ideas && !input.value && (
        <View style={s.ideas}>
          {ideas.map((idea) => (
            <Pressable
              key={idea}
              onPress={() => input.onChangeText?.(idea)}
              accessibilityRole="button"
              style={({ pressed }) => [
                s.idea,
                { backgroundColor: t.soft },
                pressed && { opacity: 0.6 },
              ]}
            >
              <Text style={{ color: t.text, fontSize: 16, fontWeight: '700' }}>{idea}</Text>
            </Pressable>
          ))}
        </View>
      )}
    </View>
  );
}

// Making the plan: a few short questions, one kind at a time. Anything can stay blank. Every
// answer is saved as it's typed, so leaving halfway loses nothing.
export default function PlanMake() {
  const t = useTheme();
  const book = useBook();
  const { only } = useLocalSearchParams<{ only?: PlanPage }>();
  const [p, setP] = useState<OurPlan>(getOurPlan);
  const alone = getProfile()?.people === 1;
  const pages: PlanPage[] = only
    ? [only]
    : alone
      ? ['go', 'call', 'help', 'off']
      : ['meet', 'go', 'call', 'help', 'off'];
  const [at, setAt] = useState(0);
  const scroller = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const page = pages[at];
  const set = (change: Partial<OurPlan>) => {
    setP((old) => ({ ...old, ...change }));
    saveOurPlan(change);
  };
  const go = (to: number) => {
    setAt(to);
    scroller.current?.scrollTo({ y: 0, animated: false });
  };
  const place = (key: Place, label: string, placeholder: string, ideas: string[]) => (
    <Field
      key={key}
      label={label}
      placeholder={placeholder}
      ideas={ideas}
      value={p[key]}
      onChangeText={(v) => set({ [key]: v })}
    />
  );
  const person = (i: number) => p.people[i] ?? { name: '', phone: '' };
  const setPerson = (i: number, change: { name?: string; phone?: string }) => {
    const people = [0, 1, 2].map(person);
    people[i] = { ...people[i], ...change };
    set({ people });
  };

  const PAGES: Record<PlanPage, { title: string; lead: string; body: ReactNode }> = {
    meet: {
      title: 'Where will you meet?',
      lead: 'If phones are down, everyone goes here without being told.',
      body: (
        <>
          {place('meetNear', 'Right by home', 'A spot everyone knows', [
            'The mailbox',
            'Neighbor’s driveway',
            'The street corner',
          ])}
          {place('meetFar', 'If you can’t get home', 'Outside your neighborhood', [
            'The library',
            'The school',
            'Our church',
          ])}
        </>
      ),
    },
    go: {
      title: 'Where would you go?',
      lead: 'For when home isn’t safe. Pick somewhere outside the danger, and ask them now.',
      body: (
        <>
          {place('goTo', 'First choice', 'Name and address', [
            'Family out of town',
            'A friend’s home',
          ])}
          {place('goBackup', 'If you can’t get there', 'Name and address', [
            'A public shelter',
            'A hotel inland',
          ])}
        </>
      ),
    },
    call: {
      title: 'Who will you call?',
      lead: 'Make one of them someone out of town. When local calls won’t go through, long distance often does.',
      body: [0, 1, 2].map((i) => (
        <View key={i} style={{ gap: 8 }}>
          <Text style={{ color: t.text, fontSize: 18, fontWeight: '800', lineHeight: 24 }}>
            {['Someone out of town', 'Someone close by', 'One more'][i]}
          </Text>
          <TextInput
            accessibilityLabel={`Name, person ${i + 1}`}
            placeholder="Name"
            placeholderTextColor={t.muted}
            value={person(i).name}
            onChangeText={(name) => setPerson(i, { name })}
            autoCapitalize="words"
            autoCorrect={false}
            maxLength={60}
            style={[s.input, { color: t.text, borderColor: t.border, backgroundColor: t.solid }]}
          />
          <TextInput
            accessibilityLabel={`Phone number, person ${i + 1}`}
            placeholder="Phone number"
            placeholderTextColor={t.muted}
            value={person(i).phone}
            onChangeText={(phone) => setPerson(i, { phone })}
            keyboardType="phone-pad"
            maxLength={30}
            style={[s.input, { color: t.text, borderColor: t.border, backgroundColor: t.solid }]}
          />
        </View>
      )),
    },
    help: {
      title: alone ? 'Do you need extra help?' : 'Who needs extra help?',
      lead: 'We’ll add what they need to your grab list. If no one does, keep going.',
      body: (
        <>
          <Card style={{ paddingVertical: 2 }}>
            {HELPED.map((h, i) => {
              const on = p.help.includes(h.id);
              return (
                <Pressable
                  key={h.id}
                  onPress={() =>
                    set({ help: on ? p.help.filter((x) => x !== h.id) : [...p.help, h.id] })
                  }
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: on }}
                  accessibilityLabel={h.title}
                  style={({ pressed }) => [
                    s.tick,
                    i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: t.border },
                    pressed && { opacity: 0.6 },
                  ]}
                >
                  <Text
                    style={{
                      color: t.text,
                      fontSize: 17,
                      lineHeight: 23,
                      fontWeight: '700',
                      flex: 1,
                    }}
                  >
                    {h.title}
                  </Text>
                  <Box on={on} />
                </Pressable>
              );
            })}
          </Card>
          {p.help.includes('medicine') && (
            <Field
              label="Which medicine, and how much?"
              placeholder="Name, dose, how often"
              value={p.medicine}
              onChangeText={(medicine) => set({ medicine })}
            />
          )}
        </>
      ),
    },
    off: {
      title: 'Where are the shutoffs?',
      lead: 'Go and look while it’s calm. A broken pipe can flood a home fast.',
      body: (
        <>
          {place('water', 'Water', 'Where the valve is', ['By the street', 'Basement', 'Garage'])}
          {place('power', 'Power', 'Where the breaker box is', ['Garage', 'Basement', 'Hallway'])}
          {place('gas', 'Gas', 'Where the meter is', ['Outside wall', 'Basement', 'No gas here'])}
          <Text style={{ color: t.text, fontSize: 17, lineHeight: 24 }}>
            Smell gas? Get out first. Only shut it off if you’re told to, or the meter is outside
            and safe to reach. The gas company has to turn it back on.
          </Text>
        </>
      ),
    },
  };
  const now = PAGES[page];
  const next = pages[at + 1];
  const NEXT: Record<PlanPage, string> = {
    meet: 'where to meet',
    go: 'where to go',
    call: 'who to call',
    help: 'who needs help',
    off: 'shutoffs',
  };

  const body = (
    <>
      {pages.length > 1 && (
        <View
          accessible
          accessibilityLabel={`Page ${at + 1} of ${pages.length}`}
          style={[s.bar, { backgroundColor: t.border }]}
        >
          <View
            style={{
              height: '100%',
              borderRadius: 4,
              width: `${((at + 1) / pages.length) * 100}%`,
              backgroundColor: t.accent,
            }}
          />
        </View>
      )}
      <View style={{ gap: 6 }}>
        <Text accessibilityRole="header" style={[s.title, { color: t.text }]}>
          {now.title}
        </Text>
        <Text style={{ color: t.text, fontSize: 17, lineHeight: 24 }}>{now.lead}</Text>
      </View>
      {now.body}
    </>
  );
  const buttons = (
    <>
      <Button
        label={next ? `Next: ${NEXT[next]}` : only ? 'Save' : 'See our plan'}
        onPress={() => (next ? go(at + 1) : only ? router.back() : router.replace('/our-plan'))}
      />
      {at > 0 && <Button label="Go back one" kind="quiet" onPress={() => go(at - 1)} />}
    </>
  );

  return (
    <>
      <Stack.Screen options={{ title: alone ? 'My emergency plan' : 'Our plan' }} />
      {book ? (
        <Book
          left={
            <BookPage safe={false} pad={22} top={10} contentContainerStyle={{ gap: 20 }}>
              {body}
            </BookPage>
          }
          right={
            <BookPage safe={false} pad={22} top={40} contentContainerStyle={{ gap: 12 }}>
              {buttons}
            </BookPage>
          }
        />
      ) : (
        <SafeAreaView edges={['bottom']} style={{ flex: 1 }}>
          <ScrollView
            ref={scroller}
            contentContainerStyle={s.wrap}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="interactive"
            automaticallyAdjustKeyboardInsets
          >
            {body}
          </ScrollView>
          <View style={s.foot}>{buttons}</View>
        </SafeAreaView>
      )}
    </>
  );
}

const s = StyleSheet.create({
  wrap: { paddingHorizontal: 20, paddingTop: 6, paddingBottom: 24, gap: 22 },
  title: { fontSize: 27, fontWeight: '800', lineHeight: 34, letterSpacing: -0.4 },
  bar: { height: 8, borderRadius: 4, overflow: 'hidden' },
  input: { borderWidth: 1.5, borderRadius: 16, minHeight: 56, paddingHorizontal: 16, fontSize: 18 },
  ideas: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  idea: { minHeight: 44, borderRadius: 22, paddingHorizontal: 16, justifyContent: 'center' },
  tick: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 64, paddingVertical: 10 },
  foot: { paddingHorizontal: 20, paddingVertical: 8, gap: 10 },
});
