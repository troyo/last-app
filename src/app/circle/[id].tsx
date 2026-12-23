// One person: where they are, how to get there, and how to take them out.
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, StyleSheet, TextInput } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CircleMap } from '../../components/circle/CircleMap';
import { FarMap, onOutline } from '../../components/circle/FarMap';
import { Face, MapPage, Quiet, Says, Title } from '../../components/circle/parts';
import { Blank, TwoHomes } from '../../components/circle/TwoHomes';
import { showWay } from '../../components/circle/way';
import { SceneButton } from '../../components/Scene';
import { goBack } from '../../components/ScenePage';
import { Button } from '../../components/ui';
import {
  changePerson,
  DRIVE_MILES,
  firstName,
  milesTo,
  useCircle,
  WALK_MILES,
  walkWords,
} from '../../lib/circle';
import { invitePeople } from '../../lib/circle-text';
import { formatMiles } from '../../lib/places-db';
import { useCircleTheme } from '../../lib/theme';

export default function CirclePerson() {
  const t = useCircleTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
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
  const toRemove = () => router.push({ pathname: '/circle/remove', params: { id: p.id } });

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
    const addHome = () => router.push('/circle/start?at=home');
    return (
      <TwoHomes
        title={again ? `Waiting for ${name}` : `${name} still needs\nan invite`}
        lead={
          again
            ? `When ${name} joins, you’ll see\ntheir home on your map.`
            : 'Then you can find each other\nif phones go down.'
        }
        onBack={goBack}
        lit={c.home ? 'yours' : 'none'}
        line={again && !!c.home}
        them={<Face person={p} size={60} style={s.ring} />}
        you={
          c.home ? (
            <Face letters="You" size={60} style={s.ring} />
          ) : (
            <Blank icon="add" label="Add my home" onPress={addHome} />
          )
        }
        footer={
          <>
            {p.phone ? (
              <SceneButton
                label={
                  busy ? 'Getting it ready…' : again ? 'Send the invite again' : `Invite ${name}`
                }
                disabled={busy}
                onPress={invite}
              />
            ) : (
              <SceneButton label="Add their number" onPress={() => setAdding(true)} />
            )}
            <SceneButton label="Remove from my circle" kind="quiet" onPress={toRemove} />
          </>
        }
      />
    );
  }

  const at = p.card?.home ?? null;
  const miles = milesTo(c.home, at);
  const far = miles !== null && miles > DRIVE_MILES;
  const way = () => at && showWay(`circle-${p.id}`, at);
  const outline = far && c.home && at && onOutline(c.home) && onOutline(at);

  return (
    <MapPage
      fill
      middle={!at}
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
          {at && !far && <Button label="Show me the way" onPress={way} />}
          <Quiet label="Remove from my circle" onPress={toRemove} />
        </>
      }
    >
      <Title>{name}</Title>
      <Says strong>
        {!at
          ? 'No home shared yet.'
          : miles === null
            ? at.town || 'Add your home to see how far it is.'
            : miles < 0.03
              ? 'Same place as you'
              : miles <= WALK_MILES
                ? walkWords(miles)
                : `${formatMiles(miles)} away`}
      </Says>
      {!!at?.label && <Says>{[at.label, far && at.town].filter(Boolean).join(', ')}</Says>}
      {far && <Says>{'If local lines are jammed, a text\nthis far may still get through.'}</Says>}
    </MapPage>
  );
}

const s = StyleSheet.create({
  ring: { borderWidth: 3, borderColor: '#FFFFFF' },
  field: {
    height: 58,
    borderRadius: 18,
    borderWidth: 2,
    paddingHorizontal: 18,
    marginTop: 8,
    fontSize: 20,
  },
});
