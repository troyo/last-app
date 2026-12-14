import { ComponentRef, useRef, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { captureRef } from 'react-native-view-shot';
import { AppIcon, Button, Card, Text } from '../components/ui';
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
      <ScrollView contentContainerStyle={s.wrap} keyboardShouldPersistTaps="handled">
        <Text style={{ color: t.text, fontSize: 17, lineHeight: 24 }}>
          Fill in what you can. Skip what you don’t know. It stays on this phone unless you send it
          to someone.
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

        <Field
          label="Allergies"
          hint="Like: penicillin, peanuts, bee stings"
          value={card.allergies}
          onChange={(allergies) => change({ allergies })}
          tall
        />
        <Field
          label="Health conditions"
          hint="Like: diabetes, asthma, heart trouble"
          value={card.conditions}
          onChange={(conditions) => change({ conditions })}
          tall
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
        {card.contacts.length < 4 && (
          <Button
            label={card.contacts.length ? 'Add another person' : 'Add a person'}
            kind="secondary"
            onPress={() =>
              change({ contacts: [...card.contacts, { name: '', phone: '', who: '' }] })
            }
          />
        )}

        <Button label="Done" onPress={() => setEditing(false)} style={{ marginTop: 6 }} />
      </ScrollView>
    );
  }

  return (
    <ScrollView contentContainerStyle={s.wrap}>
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
      <Text style={[s.label, { color: t.text }]}>{props.label}</Text>
      <TextInput
        value={props.value}
        onChangeText={props.onChange}
        placeholder={props.hint}
        placeholderTextColor={t.muted}
        multiline={props.tall}
        keyboardType={props.keyboard}
        maxLength={props.max ?? 200}
        accessibilityLabel={props.label}
        style={[
          s.input,
          { color: t.text, backgroundColor: t.card, borderColor: t.cardEdge },
          props.tall && { minHeight: 64, textAlignVertical: 'top' },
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
