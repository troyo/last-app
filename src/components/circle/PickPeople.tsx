// "Who's in your trusted circle?": everyone in the phone's contacts, with a check on each person
// picked. Someone who isn't in there can be typed in.
import { Ionicons } from '@expo/vector-icons';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, Linking, Pressable, StyleSheet, View } from 'react-native';
import { getCircle, MOST_PEOPLE } from '../../lib/circle';
import { checkTexting } from '../../lib/circle-text';
import { ContactsResult, loadContacts, Person as Contact } from '../../lib/contacts';
import { ON, SceneButton, sceneType } from '../Scene';
import { Text } from '../ui';
import { Face, NightPage } from './parts';
import { TypeBox } from '../TypeBox';

const COLORS = ['#C94F12', '#2F62C8', '#A03E8C', '#9A6A00', '#1F7F8C', '#7A4FC0', '#B23A4C'];
const digits = (p = '') => p.replace(/\D/g, '').slice(-10);

export function PickPeople(props: {
  onBack: () => void;
  busy: boolean;
  onInvite: (people: Contact[]) => void;
  onLater: (people: Contact[]) => void;
}) {
  const [got, setGot] = useState<ContactsResult | null>(null);
  const [q, setQ] = useState('');
  const [picked, setPicked] = useState<Contact[]>([]);
  const [typed, setTyped] = useState<Contact[]>([]);
  const [typing, setTyping] = useState(false);
  const [byUs, setByUs] = useState(false);
  useEffect(() => {
    loadContacts().then(setGot);
    checkTexting().then(setByUs);
  }, []);

  const [had] = useState(
    () =>
      new Set(
        getCircle()
          .people.map((p) => digits(p.phone))
          .filter(Boolean),
      ),
  );
  const room = MOST_PEOPLE - getCircle().people.length;
  const people = got?.ok ? got.people : null;
  const all = useMemo(
    () => [...typed, ...(people ?? []).filter((p) => !had.has(digits(p.phone)))],
    [typed, people, had],
  );
  const shown = useMemo(() => {
    const want = q.trim().toLowerCase();
    return want ? all.filter((p) => p.name.toLowerCase().includes(want)) : all;
  }, [all, q]);
  const flip = (p: Contact) =>
    setPicked((was) =>
      was.some((x) => x.id === p.id)
        ? was.filter((x) => x.id !== p.id)
        : was.length < room
          ? [...was, p]
          : was,
    );
  const n = picked.length;

  if (typing)
    return (
      <TypePerson
        start={q}
        onBack={() => setTyping(false)}
        onDone={(p) => {
          setTyped((was) => [p, ...was]);
          setPicked((was) => (was.length < room ? [...was, p] : was));
          setQ('');
          setTyping(false);
        }}
      />
    );

  return (
    <NightPage
      list
      title={'Who’s in your\ntrusted circle?'}
      onBack={props.onBack}
      footer={
        <>
          {n > 0 && (
            <Text style={{ color: ON.text, fontSize: 16, lineHeight: 22, textAlign: 'center' }}>
              {n >= room
                ? `That’s everyone who fits. A circle holds ${MOST_PEOPLE} people.`
                : byUs
                  ? 'We’ll text them. It says it’s from you.'
                  : n > 1
                    ? 'Each text is ready to go. Just tap Send.'
                    : 'The text is ready to go. Just tap Send.'}
            </Text>
          )}
          <SceneButton
            label={
              props.busy
                ? 'Getting invites ready…'
                : n > 1
                  ? `Invite ${n} people`
                  : n
                    ? 'Invite 1 person'
                    : 'Pick your people'
            }
            disabled={!n || props.busy}
            onPress={() => props.onInvite(picked)}
          />
          <SceneButton
            label={n ? 'Invite them later' : 'Not now'}
            kind="quiet"
            disabled={props.busy}
            onPress={() => props.onLater(picked)}
          />
        </>
      }
    >
      {!got ? (
        <ActivityIndicator color="#FFFFFF" style={{ marginTop: 40 }} />
      ) : (
        <>
          {all.length > 0 && (
            <View style={s.box}>
              <Ionicons name="search" size={22} color={ON.ink} />
              <TypeBox
                value={q}
                onChangeText={setQ}
                placeholder="Search your contacts"
                placeholderTextColor="#4A5B54"
                autoCorrect={false}
                clearButtonMode="while-editing"
                accessibilityLabel="Search your contacts"
                style={s.input}
              />
            </View>
          )}
          {!got.ok && (
            <Text style={sceneType.lead}>
              {got.why === 'denied'
                ? 'Last App can’t see your contacts. Turn them on in Settings, or type a name and number.'
                : 'Type each person’s name and number.'}
            </Text>
          )}
          {!got.ok && got.why === 'denied' && (
            <SceneButton
              label="Open Settings"
              kind="quiet"
              style={s.outline}
              onPress={() => Linking.openSettings()}
            />
          )}
          <FlatList
            data={shown}
            keyExtractor={(p) => p.id}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            style={{ flex: 1 }}
            bounces={false}
            initialNumToRender={14}
            renderItem={({ item, index }) => {
              const on = picked.some((p) => p.id === item.id);
              return (
                <Pressable
                  onPress={() => flip(item)}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: on }}
                  accessibilityLabel={item.name}
                  style={({ pressed }) => [s.row, pressed && { opacity: 0.7 }]}
                >
                  <Face
                    letters={item.name.charAt(0).toUpperCase()}
                    color={COLORS[index % COLORS.length]}
                    size={44}
                  />
                  <Text
                    numberOfLines={1}
                    style={{ flex: 1, color: ON.text, fontSize: 18, fontWeight: '700' }}
                  >
                    {item.name}
                  </Text>
                  <View style={[s.check, on && { backgroundColor: ON.glow, borderColor: ON.glow }]}>
                    {on && <Ionicons name="checkmark" size={20} color={ON.ink} />}
                  </View>
                </Pressable>
              );
            }}
            ListFooterComponent={
              <Pressable
                onPress={() => setTyping(true)}
                accessibilityRole="button"
                style={({ pressed }) => [s.row, pressed && { opacity: 0.7 }]}
              >
                <View style={s.plus}>
                  <Ionicons name="add" size={26} color="#FFFFFF" />
                </View>
                <Text style={{ flex: 1, color: ON.text, fontSize: 18, fontWeight: '700' }}>
                  Type a name and number
                </Text>
              </Pressable>
            }
          />
        </>
      )}
    </NightPage>
  );
}

function TypePerson(props: { start: string; onBack: () => void; onDone: (p: Contact) => void }) {
  const [name, setName] = useState(props.start);
  const [phone, setPhone] = useState('');
  const good = !!name.trim() && digits(phone).length >= 7;
  return (
    <NightPage
      title="Who are you adding?"
      onBack={props.onBack}
      footer={
        <SceneButton
          label={name.trim() ? `Add ${name.trim()}` : 'Add them'}
          disabled={!good}
          onPress={() => props.onDone({ id: `typed-${Date.now()}`, name: name.trim(), phone })}
        />
      }
    >
      <TypeBox
        value={name}
        onChangeText={setName}
        autoFocus={!props.start}
        maxLength={40}
        placeholder="Their name"
        placeholderTextColor="#4A5B54"
        autoCorrect={false}
        accessibilityLabel="Their name"
        style={[s.field, { marginTop: 14 }]}
      />
      <TypeBox
        value={phone}
        onChangeText={setPhone}
        autoFocus={!!props.start}
        maxLength={20}
        keyboardType="phone-pad"
        placeholder="Their phone number"
        placeholderTextColor="#4A5B54"
        accessibilityLabel="Their phone number"
        style={s.field}
      />
    </NightPage>
  );
}

const s = StyleSheet.create({
  outline: { borderWidth: 2, borderColor: 'rgba(255,255,255,0.7)' },
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    height: 54,
    borderRadius: 18,
    paddingHorizontal: 16,
    backgroundColor: '#FFFFFF',
  },
  input: { flex: 1, height: 54, fontSize: 18, color: '#0B1A15' },
  field: {
    height: 58,
    borderRadius: 18,
    paddingHorizontal: 18,
    fontSize: 20,
    color: '#0B1A15',
    backgroundColor: '#FFFFFF',
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 60 },
  check: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.75)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  plus: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.75)',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
