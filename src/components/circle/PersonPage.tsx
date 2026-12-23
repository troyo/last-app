// One person: where they are, how to get there or reach them, and how to take them out.
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CircleMap } from './CircleMap';
import { FarMap, onOutline } from './FarMap';
import { Face, MapPage, Quiet, Says, Second, Title } from './parts';
import { showWay } from './way';
import { goBack } from '../ScenePage';
import { Button } from '../ui';
import {
  changePerson,
  checkingIn,
  checkWords,
  DRIVE_MILES,
  firstName,
  milesTo,
  recent,
  timeWords,
  useCircle,
  WALK_MILES,
  walkWords,
  whereIs,
} from '../../lib/circle';
import { invitePeople } from '../../lib/circle-text';
import { textPeople } from '../../lib/contacts';
import { formatMiles } from '../../lib/places-db';
import { useCircleTheme } from '../../lib/theme';

export function PersonPage(props: {
  id: string;
  /** When someone needs help this page stands in for the circle's own, with a way on to it. */
  onEveryone?: () => void;
}) {
  const t = useCircleTheme();
  const { id, onEveryone } = props;
  const c = useCircle();
  const insets = useSafeAreaInsets();
  const p = c.people.find((x) => x.id === id);
  const [busy, setBusy] = useState(false);
  const [adding, setAdding] = useState(false);
  const [phone, setPhone] = useState('');
  useEffect(() => {
    if (!p) goBack(); // removed, here or by them
  }, [p]);
  if (!p) return null;

  const name = firstName(p.name);
  const remove = onEveryone ? (
    <Quiet label="See everyone" onPress={onEveryone} />
  ) : (
    <Quiet
      label="Remove from my circle"
      onPress={() => router.push({ pathname: '/circle/remove', params: { id: p.id } })}
    />
  );

  if (adding)
    return (
      <MapPage
        footer={
          <>
            <Button
              label="Save the number"
              disabled={phone.replace(/\D/g, '').length < 7}
              onPress={() => {
                changePerson(p.id, { phone: phone.trim() });
                setAdding(false);
              }}
            />
            <Quiet label="Never mind" onPress={() => setAdding(false)} />
          </>
        }
      >
        <Title>{`What’s ${name}’s number?`}</Title>
        <TextInput
          value={phone}
          onChangeText={setPhone}
          autoFocus
          maxLength={20}
          keyboardType="phone-pad"
          placeholder="Phone number"
          placeholderTextColor={t.muted}
          accessibilityLabel={`${name}’s phone number`}
          style={[s.field, { color: t.text, borderColor: t.accent, backgroundColor: t.card }]}
        />
      </MapPage>
    );

  if (p.state !== 'in') {
    const again = p.state === 'sent';
    const invite = async () => {
      setBusy(true);
      const { sent, why } = await invitePeople([p.id]);
      setBusy(false);
      if (sent.length) goBack();
      else if (why === 'offline')
        Alert.alert('No internet right now', `${name} is saved. Try again when you’re online.`);
    };
    return (
      <MapPage
        middle
        footer={
          <>
            {p.phone ? (
              <Button
                label={
                  busy ? 'Getting it ready…' : again ? 'Send the invite again' : `Invite ${name}`
                }
                disabled={busy}
                onPress={invite}
              />
            ) : (
              <Button label="Add their number" onPress={() => setAdding(true)} />
            )}
            {remove}
          </>
        }
      >
        <View style={{ alignItems: 'center', gap: 12 }}>
          <Face person={p} size={112} style={s.ring} />
          <Title>{name}</Title>
          <Says>
            {again
              ? 'Invited, but hasn’t joined yet.'
              : 'Saved on your phone, but not invited yet.'}
          </Says>
        </View>
      </MapPage>
    );
  }

  const at = whereIs(p.card);
  const miles = milesTo(c.home, at);
  const far = miles !== null && miles > DRIVE_MILES;
  const check = recent(p.card?.check);
  const asking = check?.kind === 'help';
  const quiet = !check && checkingIn(c);
  const text = () => {
    if (!p.phone) return setAdding(true);
    textPeople([p.phone], '');
  };
  const way = () => at && showWay(`circle-${p.id}`, at);
  const textLabel = p.phone ? `Text ${name}` : `Add ${name}’s number`;
  const outline = far && c.home && at && onOutline(c.home) && onOutline(at);

  return (
    <MapPage
      fill
      middle={!at}
      home={!!onEveryone}
      map={
        at
          ? (width, height) =>
              outline ? (
                <FarMap
                  you={c.home!}
                  person={p}
                  at={at}
                  width={width}
                  height={height}
                  top={insets.top}
                />
              ) : (
                <CircleMap
                  circle={c}
                  only={[p]}
                  lines
                  meet={false}
                  width={width}
                  height={height}
                  top={insets.top}
                />
              )
          : undefined
      }
      footer={
        <>
          {at && !far ? (
            <>
              <Button label="Show me the way" onPress={way} />
              <Second label={textLabel} onPress={text} />
            </>
          ) : (
            <Button label={textLabel} onPress={text} />
          )}
          {remove}
        </>
      }
    >
      <Title>{asking ? `${name} needs help` : quiet ? `No word from ${name}` : name}</Title>
      <Says strong>
        {!at
          ? 'No home shared yet.'
          : miles === null
            ? at.town || 'Add your home to see how far it is.'
            : miles < 0.03
              ? 'Same place as you'
              : miles <= WALK_MILES
                ? `${walkWords(miles)}${asking ? ' from your home' : ''}`
                : `${formatMiles(miles)} away`}
      </Says>
      {asking ? (
        <Says>
          {[check.spot?.label && `At ${check.spot.label}.`, `Asked ${timeWords(check.at)}.`]
            .filter(Boolean)
            .join(' ')}
        </Says>
      ) : check ? (
        <Says>{`${checkWords(check)}`}</Says>
      ) : (
        !!at?.label && <Says>{[at.label, far && at.town].filter(Boolean).join(', ')}</Says>
      )}
      {quiet && <Says>{`${name}’s phone may just have no signal.`}</Says>}
      {far && !asking && (
        <Says>{'If local lines are jammed, a text\nthis far may still get through.'}</Says>
      )}
    </MapPage>
  );
}

const s = StyleSheet.create({
  ring: { borderWidth: 4, borderColor: '#FFFFFF' },
  field: {
    height: 58,
    borderRadius: 18,
    borderWidth: 2,
    paddingHorizontal: 18,
    marginTop: 8,
    fontSize: 20,
  },
});
