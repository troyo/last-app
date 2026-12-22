// The React Compiler skips this file: it reads the saved plan straight from storage while
// drawing, and the compiler would keep showing the first answer. See docs/react-compiler.md.
'use no memo';

import { Ionicons } from '@expo/vector-icons';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { ReactNode, useRef, useState } from 'react';
import {
  Pressable,
  Keyboard,
  ScrollView,
  StyleSheet,
  TextInput,
  TextInputProps,
  useWindowDimensions,
  View,
} from 'react-native';
import { Book, BookPage, useBook } from '../components/Book';
import { KeyboardPage, useBoxInView } from '../components/KeyboardPage';
import { FLOAT_BAR, FloatBar, Rows } from '../components/blocks';
import { Box } from '../components/PowerOut';
import { Button, Card, ColorIcon, Text, Warning } from '../components/ui';
import type { Art } from '../lib/art';
import {
  callable,
  getOurPlan,
  Helped,
  HELPED,
  isSpot,
  OurPlan,
  saveOurPlan,
  Spot,
  SPOTS,
} from '../lib/our-plan';
import { getProfile } from '../lib/place';
import { useTheme } from '../lib/theme';

type Place = 'meet' | 'goTo' | 'goBackup';
type Shutoff = 'water' | 'power' | 'gas';
export type PlanPage = 'meet' | 'go' | 'call' | 'help' | 'off';

const HELP_ART: Record<Helped, Art> = {
  baby: 'bottle',
  older: 'glasses',
  medicine: 'pills',
  walking: 'walker',
};

function Input(props: TextInputProps) {
  const t = useTheme();
  return (
    <TextInput
      placeholderTextColor={t.muted}
      maxLength={120}
      {...props}
      style={[s.input, { color: t.text, borderColor: t.border, backgroundColor: t.solid }]}
    />
  );
}

/** Pick a place, then make it exact right under the one you picked. */
function PickPlace(props: { spots: Spot[]; value: string; set: (value: string) => void }) {
  const t = useTheme();
  const { spots, value, set } = props;
  return (
    <Rows>
      {spots.map((x) => {
        const on = isSpot(value, x.words);
        return (
          <View key={x.words}>
            <Pressable
              onPress={() => set(on ? '' : x.words)}
              accessibilityRole="radio"
              accessibilityState={{ selected: on }}
              accessibilityLabel={`${x.words}. ${x.sub}`}
              style={({ pressed }) => [s.tick, pressed && { opacity: 0.6 }]}
            >
              <ColorIcon name={x.art} size={50} />
              <View style={{ flex: 1 }}>
                <Text style={{ color: t.text, fontSize: 18, lineHeight: 24, fontWeight: '700' }}>
                  {x.words}
                </Text>
                <Text style={{ color: t.text, fontSize: 15, lineHeight: 20 }}>{x.sub}</Text>
              </View>
              <Ionicons
                name={on ? 'checkmark-circle' : 'ellipse-outline'}
                size={30}
                color={on ? t.accent : t.muted}
              />
            </Pressable>
            {on && x.ask && (
              <View style={{ paddingBottom: 14 }}>
                <Input
                  accessibilityLabel={`${x.words}: ${x.ask}`}
                  placeholder={x.ask}
                  value={value.slice(x.words.length + 2)}
                  onChangeText={(v) => set(v ? `${x.words}, ${v}` : x.words)}
                />
              </View>
            )}
            {on && x.closest && (
              <Button
                label="See the closest ones"
                kind="secondary"
                onPress={() => router.push('/closest')}
                style={{ marginBottom: 14 }}
              />
            )}
          </View>
        );
      })}
    </Rows>
  );
}

// Making the plan: one question to a page, answered with a tap. Anything can stay
// blank. Every answer is saved right away, so leaving halfway loses nothing.
export default function PlanMake() {
  const t = useTheme();
  const book = useBook();
  const narrow = useWindowDimensions().width < 350;
  const { only } = useLocalSearchParams<{ only?: PlanPage }>();
  const [p, setP] = useState<OurPlan>(getOurPlan);
  const alone = getProfile()?.people === 1;
  const pages: PlanPage[] = only
    ? [only]
    : alone
      ? ['go', 'call', 'help', 'off']
      : ['meet', 'go', 'call', 'help', 'off'];
  const [at, setAt] = useState(0);
  const [persons, setPersons] = useState(Math.max(1, callable(p).length));
  const scroller = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const boxes = useBoxInView(scroller, FLOAT_BAR - 10);
  const page = pages[at];
  const set = (change: Partial<OurPlan>) => {
    setP((old) => ({ ...old, ...change }));
    saveOurPlan(change);
  };
  const go = (to: number) => {
    Keyboard.dismiss();
    setAt(to);
    scroller.current?.scrollTo({ y: 0, animated: false });
  };
  const place = (key: Place, not = '') => (
    <PickPlace
      key={key}
      spots={SPOTS[key].filter((x) => !not || !isSpot(not, x.words))}
      value={p[key]}
      set={(v) => {
        // The backup can't be the place they just picked, or stand alone without a first choice.
        const same = SPOTS.goBackup.some((x) => isSpot(v, x.words) && isSpot(p.goBackup, x.words));
        set(key === 'goTo' && (!v || same) ? { goTo: v, goBackup: '' } : { [key]: v });
      }}
    />
  );
  const person = (i: number) => p.people[i] ?? { name: '', phone: '' };
  const setPerson = (i: number, change: { name?: string; phone?: string }) => {
    const people = [0, 1, 2].map(person);
    people[i] = { ...people[i], ...change };
    set({ people });
  };
  const shutoff = (key: Shutoff, art: Art, name: string, ideas: string[]) => (
    <Card key={key} style={{ gap: 12, paddingVertical: 14 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <ColorIcon name={art} size={50} />
        <Text style={[s.label, { color: t.text, flex: 1 }]}>{name}</Text>
      </View>
      <Input
        accessibilityLabel={`Where the ${name.toLowerCase()} shutoff is`}
        placeholder="Where is it?"
        value={p[key]}
        onChangeText={(v) => set({ [key]: v })}
      />
      {/* Common answers, so most people never have to type. */}
      {!p[key] && (
        <View style={s.ideas}>
          {ideas.map((idea) => (
            <Pressable
              key={idea}
              onPress={() => set({ [key]: idea })}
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
    </Card>
  );

  const PAGES: Record<PlanPage, { title: string; lead: string; body: ReactNode }> = {
    meet: {
      title: 'Phones are down.\nWhere do you all meet?',
      lead: 'You’re in different places and nobody can call. Everyone heads here.',
      body: place('meet'),
    },
    go: {
      title: `Home isn’t safe.\nWhere do you ${alone ? '' : 'all '}go?`,
      lead: 'A flood, a wildfire, or you’re told to leave.',
      body: (
        <>
          {place('goTo')}
          {!!p.goTo && (
            <>
              <Text style={[s.label, { color: t.text, marginTop: 6 }]}>
                And if you can’t get there?
              </Text>
              {place('goBackup', p.goTo)}
            </>
          )}
        </>
      ),
    },
    call: {
      title: 'Who do you call?',
      lead: 'Start with someone out of town. When local calls won’t go through, long distance often does.',
      body: (
        <>
          {Array.from({ length: persons }, (_, i) => (
            <Card key={i} style={{ gap: 10, paddingVertical: 14 }}>
              <Text style={[s.label, { color: t.text }]}>
                {['Someone out of town', 'Someone close by', 'One more'][i]}
              </Text>
              <Input
                accessibilityLabel={`Name, person ${i + 1}`}
                placeholder="Name"
                value={person(i).name}
                onChangeText={(name) => setPerson(i, { name })}
                autoCapitalize="words"
                autoCorrect={false}
              />
              <Input
                accessibilityLabel={`Phone number, person ${i + 1}`}
                placeholder="Phone number"
                value={person(i).phone}
                onChangeText={(phone) => setPerson(i, { phone })}
                keyboardType="phone-pad"
              />
            </Card>
          ))}
          {persons < 3 && (
            <Button
              label="Add another person"
              kind="secondary"
              icon="plus"
              onPress={() => setPersons(persons + 1)}
            />
          )}
        </>
      ),
    },
    help: {
      title: alone ? 'Do you need extra help?' : 'Who needs extra help?',
      lead: 'We’ll add what they need to your grab list. No one? Keep going.',
      body: (
        <>
          <Rows>
            {HELPED.map((h) => {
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
                  style={({ pressed }) => [s.tick, pressed && { opacity: 0.6 }]}
                >
                  <ColorIcon name={HELP_ART[h.id]} size={46} />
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
          </Rows>
          {p.help.includes('medicine') && (
            <View style={{ gap: 8 }}>
              <Text style={[s.label, { color: t.text }]}>Which medicine, and how much?</Text>
              <Input
                accessibilityLabel="Which medicine, and how much?"
                placeholder="Name, dose, how often"
                value={p.medicine}
                onChangeText={(medicine) => set({ medicine })}
              />
            </View>
          )}
        </>
      ),
    },
    off: {
      title: 'How do you shut\nthings off?',
      lead: 'Go and look while it’s calm. A broken pipe can flood a home fast.',
      body: (
        <>
          {shutoff('water', 'valve', 'Water', ['By the street', 'Basement', 'Garage'])}
          {shutoff('power', 'breaker', 'Power', ['Garage', 'Basement', 'Hallway'])}
          {shutoff('gas', 'gasmeter', 'Gas', ['Outside wall', 'Basement', 'No gas here'])}
          <Warning
            title="Smell gas? Get out first"
            why="Shut it off only if you’re told to, or the meter is outside and safe to reach. The gas company turns it back on."
          />
        </>
      ),
    },
  };
  const now = PAGES[page];
  const next = pages[at + 1];
  const finish = () => {
    if (next) go(at + 1);
    else if (only) router.back();
    else router.replace('/our-plan');
  };
  // Nothing here has to be answered, and the button says so.
  const blank =
    (page === 'meet' && !p.meet) ||
    (page === 'go' && !p.goTo) ||
    (page === 'call' && !callable(p).length);
  const label = next ? (blank ? 'Skip for now' : 'Next') : only ? 'Save' : 'See our plan';
  const back = at > 0 ? () => go(at - 1) : undefined;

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
        <Text
          accessibilityRole="header"
          style={[s.title, { color: t.text }, narrow && { fontSize: 23, lineHeight: 29 }]}
        >
          {now.title}
        </Text>
        <Text style={{ color: t.text, fontSize: 17, lineHeight: 24 }}>{now.lead}</Text>
      </View>
      {now.body}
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
              <Button
                label={label}
                kind={next && blank ? 'secondary' : 'primary'}
                onPress={finish}
              />
              {back && <Button label="Go back one" kind="quiet" onPress={back} />}
            </BookPage>
          }
        />
      ) : (
        <KeyboardPage>
          <View ref={boxes.frame} collapsable={false} style={{ flex: 1 }} onFocus={boxes.onFocus}>
            <ScrollView
              ref={scroller}
              onScroll={boxes.onScroll}
              scrollEventThrottle={32}
              contentContainerStyle={s.wrap}
              keyboardShouldPersistTaps="handled"
              keyboardDismissMode="interactive"
            >
              {body}
            </ScrollView>
            <FloatBar label={label} quiet={!!next && blank} onPress={finish} onBack={back} />
          </View>
        </KeyboardPage>
      )}
    </>
  );
}

const s = StyleSheet.create({
  wrap: { paddingHorizontal: 20, paddingTop: 6, paddingBottom: FLOAT_BAR, gap: 18 },
  title: { fontSize: 27, fontWeight: '800', lineHeight: 34, letterSpacing: -0.4 },
  label: { fontSize: 18, fontWeight: '800', lineHeight: 24 },
  bar: { height: 8, borderRadius: 4, overflow: 'hidden' },
  input: { borderWidth: 1.5, borderRadius: 16, minHeight: 56, paddingHorizontal: 16, fontSize: 18 },
  ideas: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  idea: { minHeight: 44, borderRadius: 22, paddingHorizontal: 16, justifyContent: 'center' },
  tick: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 64, paddingVertical: 10 },
});
