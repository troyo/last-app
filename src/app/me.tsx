import { ComponentRef, useRef, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { captureRef } from 'react-native-view-shot';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppIcon, Button, Card, Text } from '../components/ui';
import { loadContacts, Person } from '../lib/contacts';
import {
  BLOOD_TYPES,
  cardAsText,
  Contact,
  getMyCard,
  hasMyCard,
  MyCard,
  saveMyCard,
} from '../lib/my-card';
import { shareSheet } from '../lib/share';
import { useTheme } from '../lib/theme';

// "My emergency card". If you are hurt, lost or can't speak, this is what a helper needs:
// who you are, what could hurt you, what keeps you well, and who to find.
// Two looks: the card itself (to show, send or print) and the form to fill it in.
export default function Me() {
  const t = useTheme();
  const [card, setCard] = useState(getMyCard);
  const [editing, setEditing] = useState(() => !hasMyCard());
  const shot = useRef<ComponentRef<typeof View>>(null);
  const bottom = useSafeAreaInsets().bottom;
  // Shown once, right after "Save my card".
  const [justSaved, setJustSaved] = useState(false);
  // The phone's contacts, once the person asks to pick from them.
  const [book, setBook] = useState<Person[] | null>(null);
  const [bookNote, setBookNote] = useState('');
  const openBook = async () => {
    const r = await loadContacts();
    if (r.ok) setBook(r.people);
    else
      setBookNote(
        r.why === 'denied'
          ? 'Contacts are turned off for Last App. You can type people in instead.'
          : 'Contacts aren’t available here. You can type people in instead.',
      );
  };

  const change = (c: Partial<MyCard>) => setCard(saveMyCard(c));
  const setContact = (i: number, c: Partial<Contact>) =>
    change({ contacts: card.contacts.map((k, j) => (j === i ? { ...k, ...c } : k)) });

  // The share sheet is where AirDrop, Messages, Print and "Save Image" all live.
  const send = async () => {
    let file: string | undefined;
    if (Platform.OS !== 'web' && shot.current) {
      try {
        file = await captureRef(shot.current, { format: 'png', quality: 1, result: 'tmpfile' });
      } catch {
        // No picture this time: the words still go.
      }
    }
    await shareSheet(cardAsText(card), file, 'emergency_card');
  };

  if (editing) {
    return (
      <View style={{ flex: 1 }}>
        <ScrollView
          // Room at the bottom so the last field can always be pulled clear of the Save bar,
          // and the page moves itself up when the keyboard opens.
          contentContainerStyle={[s.wrap, { paddingBottom: 40 }]}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          automaticallyAdjustKeyboardInsets
        >
          <Text style={{ color: t.text, fontSize: 17, lineHeight: 24 }}>
            Fill in what you can. Skip what you don’t know. It stays on this phone unless you send
            it to someone.
          </Text>

          <Field label="Your name" value={card.name} onChange={(name) => change({ name })} />
          <Field
            label="Year you were born"
            value={card.born}
            onChange={(born) => change({ born })}
            keyboard="number-pad"
            max={4}
          />

          <Text style={[s.label, { color: t.text }]}>Blood type</Text>
          <View style={s.chips}>
            {BLOOD_TYPES.map((b) => {
              const on = card.blood === b;
              return (
                <Pressable
                  key={b}
                  onPress={() => change({ blood: on ? '' : b })}
                  accessibilityRole="button"
                  accessibilityState={{ selected: on }}
                  style={[
                    s.chip,
                    {
                      backgroundColor: on ? t.accent : t.card,
                      borderColor: on ? t.accent : t.cardEdge,
                    },
                  ]}
                >
                  <Text
                    style={{ color: on ? t.accentText : t.text, fontSize: 17, fontWeight: '700' }}
                  >
                    {b}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Picks
            label="Allergies"
            options={['None', 'Penicillin', 'Peanuts', 'Bee stings', 'Latex', 'Shellfish']}
            value={card.allergies}
            onChange={(allergies) => change({ allergies })}
          />
          <Picks
            label="Health conditions"
            options={[
              'None',
              'Diabetes',
              'Asthma',
              'Heart trouble',
              'High blood pressure',
              'Seizures',
            ]}
            value={card.conditions}
            onChange={(conditions) => change({ conditions })}
          />
          <Field
            label="Medicines you take"
            hint="The name and how much, if you know"
            value={card.medicines}
            onChange={(medicines) => change({ medicines })}
            tall
          />
          <Field
            label="Good to know"
            hint="Like: wears hearing aids, speaks Spanish, dog at home"
            value={card.notes}
            onChange={(notes) => change({ notes })}
            tall
          />

          <Text style={[s.label, { color: t.text }]}>Who to find for you</Text>
          {card.contacts.map((k, i) => (
            <Card key={i} style={{ gap: 8 }}>
              <Field label="Name" value={k.name} onChange={(name) => setContact(i, { name })} />
              <Field
                label="Who they are to you"
                hint="Like: wife, son, neighbor"
                value={k.who}
                onChange={(who) => setContact(i, { who })}
              />
              <Field
                label="Phone"
                value={k.phone}
                onChange={(phone) => setContact(i, { phone })}
                keyboard="phone-pad"
              />
              <Button
                label="Remove"
                kind="danger"
                onPress={() => change({ contacts: card.contacts.filter((_, j) => j !== i) })}
              />
            </Card>
          ))}
          {card.contacts.length < 4 && !book && (
            <Button label="Pick from my contacts" kind="secondary" onPress={openBook} />
          )}
          {!!bookNote && <Text style={{ color: t.text, fontSize: 16 }}>{bookNote}</Text>}
          {book && card.contacts.length < 4 && (
            <Card style={{ gap: 2 }}>
              <Text style={{ color: t.text, fontSize: 16, fontWeight: '700' }}>
                Tap a person to add them
              </Text>
              {book
                .filter((p) => !card.contacts.some((k) => k.phone === p.phone))
                .slice(0, 40)
                .map((p) => (
                  <Pressable
                    key={p.id}
                    onPress={() =>
                      change({
                        contacts: [...card.contacts, { name: p.name, phone: p.phone, who: '' }],
                      })
                    }
                    accessibilityRole="button"
                    style={{ paddingVertical: 10 }}
                  >
                    <Text style={{ color: t.text, fontSize: 18, fontWeight: '700' }}>{p.name}</Text>
                    <Text style={{ color: t.text, fontSize: 16 }}>{p.phone}</Text>
                  </Pressable>
                ))}
            </Card>
          )}
          {card.contacts.length < 4 && (
            <Button
              label="Type a person in"
              kind="secondary"
              onPress={() =>
                change({ contacts: [...card.contacts, { name: '', phone: '', who: '' }] })
              }
            />
          )}
        </ScrollView>
        {/* Always in reach: the Save button never scrolls away and never hides a field. */}
        <View
          style={[
            s.saveBar,
            {
              backgroundColor: t.sheet,
              borderTopColor: t.border,
              paddingBottom: Math.max(bottom, 12),
            },
          ]}
        >
          <Button
            label="Save my card"
            onPress={() => {
              setJustSaved(true);
              setEditing(false);
            }}
          />
        </View>
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={s.wrap}>
      {justSaved && (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <AppIcon name="check-circle" size={22} color={t.good} />
          <Text style={{ color: t.text, fontSize: 17, fontWeight: '700' }}>
            Saved on this phone
          </Text>
        </View>
      )}
      <View ref={shot} collapsable={false}>
        <Paper card={card} />
      </View>
      <Button label="Send or print my card" onPress={send} />
      <Button label="Change my card" kind="secondary" onPress={() => setEditing(true)} />
      <Card style={{ gap: 8 }}>
        <Text style={{ color: t.text, fontSize: 17, fontWeight: '800' }}>Make it findable</Text>
        <Tip text="Send it to your family, so they have it if you’re apart. AirDrop works with no signal when you’re side by side." />
        <Tip text="Print it and keep it in your wallet. Paper never runs out of battery." />
        <Tip text="Save the picture and set it as your lock screen in an emergency, so helpers can read it without your passcode." />
      </Card>
    </ScrollView>
  );
}

// The card itself. Always the same colors (white paper, red band): it ends up printed, or on
// someone else's phone, and has to be read fast by a stranger.
function Paper({ card }: { card: MyCard }) {
  const rows: [string, string][] = [
    ['Allergies', card.allergies],
    ['Health conditions', card.conditions],
    ['Medicines', card.medicines],
    ['Good to know', card.notes],
  ];
  const people = card.contacts.filter((k) => k.name.trim() || k.phone.trim());
  return (
    <View style={p.paper}>
      <View style={p.band}>
        <AppIcon name="medical-bag" size={24} color="#FFFFFF" />
        <Text style={p.bandText}>EMERGENCY CARD</Text>
      </View>
      <View style={p.body}>
        <View style={p.top}>
          <View style={{ flex: 1 }}>
            <Text style={p.name}>{card.name.trim() || 'Your name'}</Text>
            {!!card.born.trim() && <Text style={p.small}>Born {card.born.trim()}</Text>}
          </View>
          {!!card.blood && card.blood !== 'Not sure' && (
            <View style={p.blood}>
              <Text style={p.bloodType}>{card.blood}</Text>
              <Text style={p.bloodLabel}>blood</Text>
            </View>
          )}
        </View>
        {rows
          .filter(([, v]) => v.trim())
          .map(([label, v]) => (
            <View key={label}>
              <Text style={p.label}>{label}</Text>
              <Text style={p.value}>{v.trim()}</Text>
            </View>
          ))}
        {people.length > 0 && (
          <View>
            <Text style={p.label}>Please find</Text>
            {people.map((k, i) => (
              <Text key={i} style={p.value}>
                {k.name.trim()}
                {k.who.trim() ? ` (${k.who.trim()})` : ''}
                {k.phone.trim() ? `\n${k.phone.trim()}` : ''}
              </Text>
            ))}
          </View>
        )}
      </View>
    </View>
  );
}

function Field(props: {
  label: string;
  hint?: string;
  value: string;
  onChange: (v: string) => void;
  tall?: boolean;
  keyboard?: 'number-pad' | 'phone-pad';
  max?: number;
}) {
  const t = useTheme();
  return (
    <View style={{ gap: 4 }}>
      {!!props.label && <Text style={[s.label, { color: t.text }]}>{props.label}</Text>}
      <TextInput
        value={props.value}
        onChangeText={props.onChange}
        placeholder={props.hint}
        placeholderTextColor={t.muted}
        multiline={props.tall}
        keyboardType={props.keyboard}
        maxLength={props.max ?? 200}
        accessibilityLabel={props.label || props.hint}
        style={[
          s.input,
          { color: t.text, backgroundColor: t.card, borderColor: t.cardEdge },
          props.tall && { minHeight: 64, textAlignVertical: 'top' },
        ]}
      />
    </View>
  );
}

/**
 * Tap-to-add answers for the common cases, so most people never have to type.
 * The answer is kept as one line of words ("Penicillin, Latex"); typed extras join the same line.
 */
function Picks(props: {
  label: string;
  options: string[];
  value: string;
  onChange: (v: string) => void;
}) {
  const t = useTheme();
  const parts = props.value
    .split(',')
    .map((x) => x.trim())
    .filter(Boolean);
  const has = (o: string) => parts.some((x) => x.toLowerCase() === o.toLowerCase());
  // What was typed is kept exactly as typed (commas, spaces and all) while the page is open.
  const [typed, setTyped] = useState(() =>
    parts.filter((x) => !props.options.some((o) => o.toLowerCase() === x.toLowerCase())).join(', '),
  );
  const join = (picked: string[], extra: string) =>
    [...picked, extra.trim().replace(/,\s*$/, '')].filter(Boolean).join(', ');
  const picked = props.options.filter(has);
  const toggle = (o: string) => {
    if (has(o))
      return props.onChange(
        join(
          picked.filter((x) => x !== o),
          typed,
        ),
      );
    // "None" clears the rest, and picking anything else clears "None".
    if (o === 'None') {
      setTyped('');
      return props.onChange('None');
    }
    props.onChange(join([...picked.filter((x) => x !== 'None'), o], typed));
  };
  return (
    <View style={{ gap: 6 }}>
      <Text style={[s.label, { color: t.text }]}>{props.label}</Text>
      <View style={s.chips}>
        {props.options.map((o) => {
          const on = has(o);
          return (
            <Pressable
              key={o}
              onPress={() => toggle(o)}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: on }}
              style={[
                s.chip,
                {
                  backgroundColor: on ? t.accent : t.card,
                  borderColor: on ? t.accent : t.cardEdge,
                },
              ]}
            >
              <Text style={{ color: on ? t.accentText : t.text, fontSize: 17, fontWeight: '700' }}>
                {o}
              </Text>
            </Pressable>
          );
        })}
      </View>
      {/* Anything that isn't one of the buttons above is typed here. */}
      <TextInput
        value={typed}
        onChangeText={(v) => {
          setTyped(v);
          props.onChange(
            join(
              picked.filter((x) => x !== 'None' || !v.trim()),
              v,
            ),
          );
        }}
        placeholder="Type any others here"
        placeholderTextColor={t.muted}
        maxLength={160}
        accessibilityLabel={`Other ${props.label.toLowerCase()}`}
        style={[s.input, { color: t.text, backgroundColor: t.card, borderColor: t.cardEdge }]}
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
  wrap: { padding: 18, gap: 12, paddingBottom: 48 },
  label: { fontSize: 16, fontWeight: '700' },
  input: {
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 18,
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  saveBar: { paddingHorizontal: 18, paddingTop: 10, borderTopWidth: 1 },
  chip: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 16, paddingVertical: 10 },
});

const INK = '#111111';
const p = StyleSheet.create({
  paper: {
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.12)',
  },
  band: {
    backgroundColor: '#C62828',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 18,
    paddingVertical: 12,
  },
  bandText: { color: '#FFFFFF', fontSize: 18, fontWeight: '800', letterSpacing: 1 },
  body: { padding: 18, gap: 12 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  name: { color: INK, fontSize: 28, fontWeight: '800', lineHeight: 34 },
  small: { color: INK, fontSize: 16 },
  blood: {
    borderWidth: 3,
    borderColor: '#C62828',
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 6,
    alignItems: 'center',
  },
  bloodType: { color: '#C62828', fontSize: 26, fontWeight: '800', lineHeight: 30 },
  bloodLabel: { color: INK, fontSize: 15 },
  label: { color: '#8E1B1B', fontSize: 15, fontWeight: '800', letterSpacing: 0.4 },
  value: { color: INK, fontSize: 19, lineHeight: 26 },
});
